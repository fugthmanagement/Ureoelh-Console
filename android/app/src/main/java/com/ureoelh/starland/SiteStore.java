package com.ureoelh.starland;

import android.content.Context;
import android.util.AtomicFile;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** The APK is the baseline. Verified blobs are immutable; a single atomic index activates a release. */
public final class SiteStore {
    private static SiteStore instance;
    private final Context appContext;
    private final File root, objects, legacyFiles;
    private final AtomicFile activeIndex;
    private final SiteSnapshot bundled;
    private volatile SiteSnapshot active;
    private final Map<SiteSnapshot, Integer> pinned = new HashMap<>();
    final Object syncLock = new Object();

    public static synchronized SiteStore get(Context context) {
        if (instance == null) instance = new SiteStore(context);
        return instance;
    }

    private SiteStore(Context context) {
        appContext = context.getApplicationContext();
        root = new File(appContext.getFilesDir(), "site");
        objects = new File(root, "objects");
        legacyFiles = new File(root, "files");
        objects.mkdirs();
        activeIndex = new AtomicFile(new File(root, "active-v2.json"));
        SiteSnapshot baseline = null;
        try (InputStream in = appContext.getAssets().open("site/offline-manifest.json")) {
            baseline = parseManifest(new JSONObject(readText(in)));
        } catch (Exception ignored) {
            // The built-in site is still readable, but live synchronization is disabled.
        }
        bundled = baseline;
        active = bundled;
        try (InputStream in = activeIndex.openRead()) {
            SiteSnapshot saved = parseManifest(new JSONObject(readText(in)));
            if (bundled != null && saved.missing(bundled, this::hasObject).isEmpty()) active = saved;
        } catch (Exception ignored) {
            // A damaged or old index cannot make a mixture of versions active.
        }
        File[] abandoned = objects.listFiles((dir, name) -> name.endsWith(".part"));
        if (abandoned != null) for (File f : abandoned) f.delete();
    }

    static boolean isSafe(String relPath) { return SiteSnapshot.isSafe(relPath); }

    static SiteSnapshot parseManifest(JSONObject json) throws Exception {
        JSONArray array = json.getJSONArray("files");
        List<SiteSnapshot.Entry> entries = new ArrayList<>();
        long bytes = 0;
        for (int i = 0; i < array.length(); i++) {
            JSONObject f = array.getJSONObject(i);
            SiteSnapshot.Entry entry = new SiteSnapshot.Entry(f.getString("path"), f.getString("sha256"), f.getLong("size"));
            if (entry.size > Long.MAX_VALUE - bytes) throw new IOException("Invalid manifest size");
            bytes += entry.size;
            entries.add(entry);
        }
        SiteSnapshot snapshot = new SiteSnapshot(json.getString("version"), entries);
        if (json.getInt("count") != entries.size() || json.getLong("bytes") != bytes
                || !snapshot.files.containsKey("index.html") || !snapshot.files.containsKey("games.json"))
            throw new IOException("Incomplete manifest");
        return snapshot;
    }

    static String readText(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16 * 1024];
        int n;
        while ((n = in.read(buf)) != -1) {
            if (n > 8 * 1024 * 1024 - out.size()) throw new IOException("Manifest too large");
            out.write(buf, 0, n);
        }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    SiteSnapshot bundled() { return bundled; }
    String installedVersion() { return active == null || active == bundled ? null : active.version; }
    private File objectFile(SiteSnapshot.Entry entry) { return new File(objects, entry.sha256); }

    InputStream openObject(SiteSnapshot.Entry entry) throws IOException {
        if (!hasObject(entry)) throw new FileNotFoundException(entry.path);
        return new FileInputStream(objectFile(entry));
    }

    boolean hasObject(SiteSnapshot.Entry entry) {
        File f = objectFile(entry);
        return f.isFile() && f.length() == entry.size;
    }

    /** Import an older overlay only after verifying its actual bytes, not its old index. */
    boolean importLegacy(SiteSnapshot.Entry entry) {
        File legacy = new File(legacyFiles, entry.path);
        if (!legacy.isFile() || legacy.length() != entry.size) return false;
        try (InputStream in = new FileInputStream(legacy)) {
            stage(in, entry);
            return true;
        } catch (IOException ignored) {
            return false;
        }
    }

    void stage(InputStream in, SiteSnapshot.Entry entry) throws IOException {
        if (hasObject(entry)) return;
        File part = File.createTempFile("incoming-", ".part", objects);
        try {
            try (FileOutputStream out = new FileOutputStream(part)) {
                SiteSnapshot.copyVerified(in, out, entry);
                out.getFD().sync();
            }
            if (!part.renameTo(objectFile(entry))) throw new IOException("Could not stage " + entry.path);
        } finally {
            part.delete();
        }
    }

    /** All required bytes exist before the new index is visible, including across process death. */
    synchronized void activate(JSONObject json, SiteSnapshot next) throws IOException {
        if (bundled == null || !next.missing(bundled, this::hasObject).isEmpty())
            throw new IOException("Cannot activate an incomplete release");
        SiteSnapshot previous = active;
        FileOutputStream out = null;
        try {
            out = activeIndex.startWrite();
            String expected = json.toString();
            out.write(expected.getBytes(StandardCharsets.UTF_8));
            activeIndex.finishWrite(out);
            out = null;
            try (InputStream committed = activeIndex.openRead()) {
                if (!expected.equals(readText(committed))) throw new IOException("Release index did not commit");
            }
        } catch (Exception error) {
            if (out != null) activeIndex.failWrite(out);
            throw new IOException("Could not commit release", error);
        }
        active = next;
        // Preserve the previous release and any in-flight game's pinned snapshot.
        prune(previous);
    }

    synchronized SiteSnapshot pin() {
        SiteSnapshot s = active;
        if (s != null) pinned.put(s, pinned.getOrDefault(s, 0) + 1);
        return s;
    }

    synchronized SiteSnapshot pinBundled() {
        if (bundled != null) pinned.put(bundled, pinned.getOrDefault(bundled, 0) + 1);
        return bundled;
    }

    synchronized void unpin(SiteSnapshot s) {
        if (s == null) return;
        int n = pinned.getOrDefault(s, 0) - 1;
        if (n <= 0) pinned.remove(s); else pinned.put(s, n);
    }

    private void prune(SiteSnapshot previous) {
        Set<String> keep = new HashSet<>();
        List<SiteSnapshot> snapshots = new ArrayList<>(pinned.keySet());
        snapshots.add(active);
        snapshots.add(previous);
        for (SiteSnapshot s : snapshots) if (s != null)
            for (SiteSnapshot.Entry entry : s.files.values()) keep.add(entry.sha256);
        File[] all = objects.listFiles();
        if (all != null) for (File f : all) {
            if (f.getName().matches("[a-f0-9]{64}") && !keep.contains(f.getName())) f.delete();
        }
    }

    public synchronized InputStream open(String relPath) throws IOException { return open(relPath, active); }

    synchronized InputStream open(String relPath, SiteSnapshot snapshot) throws IOException {
        if (!isSafe(relPath)) throw new FileNotFoundException("Invalid path");
        if (snapshot == null) return appContext.getAssets().open("site/" + relPath);
        SiteSnapshot.Source source = snapshot.source(relPath, bundled, this::hasObject);
        if (source == SiteSnapshot.Source.OBJECT) return new FileInputStream(objectFile(snapshot.files.get(relPath)));
        if (source == SiteSnapshot.Source.BUNDLE) return appContext.getAssets().open("site/" + relPath);
        // Preserve packaged-only assets excluded by the manifest builder. Never fall back for a
        // tracked file removed by a new version or whose expected downloaded hash is missing.
        if (!snapshot.files.containsKey(relPath) && bundled != null && !bundled.files.containsKey(relPath))
            return appContext.getAssets().open("site/" + relPath);
        throw new FileNotFoundException(relPath);
    }
}
