package com.ureoelh.starland;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class SiteSnapshotTest {
    private static final Set<String> objects = new HashSet<>();
    private static byte[] bytes(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    private static SiteSnapshot.Entry entry(String path, String content) throws Exception {
        byte[] data = bytes(content);
        StringBuilder hash = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(data)) hash.append(String.format("%02x", b & 0xff));
        return new SiteSnapshot.Entry(path, hash.toString(), data.length);
    }
    private static void check(boolean value, String message) { if (!value) throw new AssertionError(message); }
    private static boolean exists(SiteSnapshot.Entry entry) { return objects.contains(entry.sha256); }
    private static void stage(SiteSnapshot.Entry entry, String data) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        SiteSnapshot.copyVerified(new ByteArrayInputStream(bytes(data)), output, entry);
        objects.add(entry.sha256);
    }
    public static void main(String[] args) throws Exception {
        var a1 = entry("A.js", "version1A");
        var b1 = entry("B.js", "version1B");
        var old = entry("old.js", "removed");
        var a2 = entry("A.js", "version2A");
        var b2 = entry("B.js", "version2B");
        var bundle = new SiteSnapshot("v1", List.of(a1,b1,old));
        var active = bundle;
        var next = new SiteSnapshot("v2", List.of(a2,b2));

        check(bundle.missing(bundle, SiteSnapshotTest::exists).isEmpty(), "Identical package needs no blobs");
        check(next.missing(bundle, SiteSnapshotTest::exists).size() == 2, "Exactly two changed files");
        stage(a2, "version2A");
        try { stage(b2, "corrupted"); throw new AssertionError("Corrupt content accepted"); }
        catch (IOException expected) { /* staging did not publish the blob */ }
        check(next.missing(bundle, SiteSnapshotTest::exists).size() == 1, "Partial update still incomplete");
        check(active.source("A.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.BUNDLE, "Failed sync must not override A");
        check(active.source("B.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.BUNDLE, "Failed sync must not override B");
        check(active.source("old.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.BUNDLE, "Failed sync retains old release");
        // A retry after process restart can reuse the already-verified A object.
        check(next.missing(bundle, SiteSnapshotTest::exists).get(0).path.equals("B.js"), "Retry fetches only B");
        stage(b2, "version2B");
        check(next.missing(bundle, SiteSnapshotTest::exists).isEmpty(), "All required content ready");
        var pinned = active;
        active = next; // the actual Android implementation switches the durable AtomicFile index here
        check(active.source("A.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.OBJECT, "v2 A selected");
        check(active.source("B.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.OBJECT, "v2 B selected");
        check(active.source("old.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.MISSING, "Deleted tracked file is absent");
        check(pinned.source("A.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.BUNDLE, "Existing gameplay remains pinned to v1");
        check(bundle.missing(bundle, SiteSnapshotTest::exists).isEmpty(), "Switching back fetches no bundled files");
        active = bundle;
        check(active.source("A.js", bundle, SiteSnapshotTest::exists) == SiteSnapshot.Source.BUNDLE, "v1 must ignore staged v2 A");
        check(!SiteSnapshot.isSafe("../escape") && !SiteSnapshot.isSafe("a/../b") && !SiteSnapshot.isSafe("/absolute") && !SiteSnapshot.isSafe("a\\b"), "Unsafe path accepted");
        try { new SiteSnapshot("bad", List.of(a1,a2)); throw new AssertionError("Duplicate path accepted"); }
        catch (IllegalArgumentException expected) { }
        try { stage(entry("over", "x"), "too long"); throw new AssertionError("Oversize accepted"); }
        catch (IOException expected) { }
        if (args.length > 0) {
            List<SiteSnapshot.Entry> real = new ArrayList<>();
            long size = 0;
            for (String line : Files.readAllLines(Path.of(args[0]))) {
                String[] f = line.split("\t", -1);
                var e = new SiteSnapshot.Entry(f[0], f[1], Long.parseLong(f[2]));
                real.add(e); size += e.size;
            }
            var shipped = new SiteSnapshot("shipped", real);
            check(shipped.missing(shipped, e -> false).isEmpty(), "Real manifest would trigger unnecessary download");
            System.out.println("Same-version real manifest: " + real.size() + " files, " + size + " bytes already bundled, zero content downloads.");
        }
        System.out.println("PASS: bundled baseline, verified retry, incomplete update, pinned gameplay, rollback, deletion and unsafe manifest validation.");
    }
}
