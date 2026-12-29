package com.ureoelh.starland;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

/** Immutable, content-addressed lookup plan. Independent of Android for JVM regression tests. */
final class SiteSnapshot {
    enum Source { BUNDLE, OBJECT, MISSING }
    static final class Entry {
        final String path, sha256;
        final long size;
        Entry(String path, String sha256, long size) {
            if (!isSafe(path) || sha256 == null || !sha256.matches("[a-f0-9]{64}") || size < 0)
                throw new IllegalArgumentException("Invalid manifest file");
            this.path = path;
            this.sha256 = sha256;
            this.size = size;
        }
        boolean same(Entry other) {
            return other != null && sha256.equals(other.sha256) && size == other.size;
        }
    }

    final String version;
    final Map<String, Entry> files;

    SiteSnapshot(String version, Iterable<Entry> entries) {
        if (version == null || version.trim().isEmpty()) throw new IllegalArgumentException("Missing version");
        this.version = version;
        Map<String, Entry> map = new LinkedHashMap<>();
        for (Entry entry : entries) {
            if (map.put(entry.path, entry) != null) throw new IllegalArgumentException("Duplicate manifest path");
        }
        if (map.isEmpty()) throw new IllegalArgumentException("Empty manifest");
        files = Collections.unmodifiableMap(map);
    }

    static boolean isSafe(String relPath) {
        if (relPath == null || relPath.isEmpty() || relPath.startsWith("/") || relPath.indexOf('\\') >= 0 || relPath.indexOf('\0') >= 0) return false;
        for (String seg : relPath.split("/", -1)) {
            if (seg.isEmpty() || seg.equals("..") || seg.equals(".")) return false;
        }
        return true;
    }

    Source source(String path, SiteSnapshot bundle, Predicate<Entry> hasObject) {
        Entry wanted = files.get(path);
        if (wanted == null) return Source.MISSING;
        if (bundle != null && wanted.same(bundle.files.get(path))) return Source.BUNDLE;
        return hasObject.test(wanted) ? Source.OBJECT : Source.MISSING;
    }

    List<Entry> missing(SiteSnapshot bundle, Predicate<Entry> hasObject) {
        List<Entry> out = new ArrayList<>();
        for (Entry entry : files.values()) {
            if (source(entry.path, bundle, hasObject) == Source.MISSING) out.add(entry);
        }
        return out;
    }

    /** Copy with a hard size cap and digest validation; the caller publishes only after success. */
    static void copyVerified(InputStream in, OutputStream out, Entry expected) throws IOException {
        MessageDigest md;
        try { md = MessageDigest.getInstance("SHA-256"); }
        catch (NoSuchAlgorithmException e) { throw new IOException(e); }
        byte[] buf = new byte[64 * 1024];
        long count = 0;
        int n;
        while ((n = in.read(buf)) != -1) {
            if (n == 0) continue;
            if (n > expected.size - count) throw new IOException("Unexpected size for " + expected.path);
            out.write(buf, 0, n);
            md.update(buf, 0, n);
            count += n;
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : md.digest()) hex.append(String.format("%02x", b & 0xff));
        if (count != expected.size || !expected.sha256.equals(hex.toString()))
            throw new IOException("Checksum or size mismatch for " + expected.path);
    }
}
