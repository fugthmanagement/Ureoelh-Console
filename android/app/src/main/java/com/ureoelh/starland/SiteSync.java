package com.ureoelh.starland;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Live sync. Fetches offline-manifest.json from the published site, compares each file's
 * SHA-256 with what is installed, downloads only the files that are new or changed, verifies
 * each one, then removes files the site no longer ships. Callbacks run on the main thread.
 */
public final class SiteSync {

    public interface Listener {
        void onProgress(int done, int total, String detail);
        void onDone(int downloaded, int total, String version);
        void onError(String message);
    }

    private final SiteStore store;
    private final String baseUrl;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean running = false;

    public SiteSync(SiteStore store, String baseUrl) {
        this.store = store;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    }

    public boolean isRunning() {
        return running;
    }

    public void start(Listener listener) {
        if (running) return;
        running = true;
        worker.execute(() -> {
            try {
                Result r = sync(listener);
                running = false;
                main.post(() -> listener.onDone(r.downloaded, r.total, r.version));
            } catch (Exception e) {
                running = false;
                String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
                main.post(() -> listener.onError(msg));
            }
        });
    }

    private static final class Result {
        int downloaded, total;
        String version;
    }

    private Result sync(Listener listener) throws Exception {
        JSONObject remote = new JSONObject(readText(baseUrl + "offline-manifest.json"));
        JSONArray remoteFiles = remote.getJSONArray("files");
        Map<String, String> installed = readInstalled();

        // Work out what needs downloading.
        Map<String, String> wanted = new HashMap<>();
        for (int i = 0; i < remoteFiles.length(); i++) {
            JSONObject f = remoteFiles.getJSONObject(i);
            wanted.put(f.getString("path"), f.getString("sha256"));
        }
        Set<String> toFetch = new HashSet<>();
        for (Map.Entry<String, String> e : wanted.entrySet()) {
            boolean same = e.getValue().equals(installed.get(e.getKey()))
                    && store.downloadedFile(e.getKey()).isFile();
            if (!same) toFetch.add(e.getKey());
        }

        // Download, verify, and move each file into place.
        int done = 0;
        int total = toFetch.size();
        for (String path : toFetch) {
            String expected = wanted.get(path);
            File target = store.downloadedFile(path);
            File part = new File(target.getParentFile(), target.getName() + ".part");
            target.getParentFile().mkdirs();
            String actual = download(baseUrl + encodePath(path), part);
            if (!expected.equals(actual)) {
                part.delete();
                throw new IOException("Checksum mismatch for " + path);
            }
            if (target.exists()) target.delete();
            if (!part.renameTo(target)) throw new IOException("Could not save " + path);
            installed.put(path, expected);
            done++;
            final int d = done, t = total;
            final String name = path;
            main.post(() -> listener.onProgress(d, t, name));
        }

        // Remove files the site no longer ships.
        Iterator<Map.Entry<String, String>> it = installed.entrySet().iterator();
        while (it.hasNext()) {
            String path = it.next().getKey();
            if (!wanted.containsKey(path)) {
                store.downloadedFile(path).delete();
                it.remove();
            }
        }

        writeInstalled(installed, remote.getString("version"));
        Result r = new Result();
        r.downloaded = done;
        r.total = wanted.size();
        r.version = remote.getString("version");
        return r;
    }

    private String download(String url, File dest) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(60000);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code + " for " + url);
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(dest)) {
                byte[] buf = new byte[64 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    md.update(buf, 0, n);
                }
            }
            return hex(md.digest());
        } finally {
            c.disconnect();
        }
    }

    private String readText(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url + (url.contains("?") ? "&" : "?") + "t=" + System.currentTimeMillis()).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        c.setRequestProperty("Cache-Control", "no-cache");
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code + " for " + url);
            try (InputStream in = c.getInputStream()) {
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[16 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                return bo.toString("UTF-8");
            }
        } finally {
            c.disconnect();
        }
    }

    private Map<String, String> readInstalled() {
        Map<String, String> out = new HashMap<>();
        File f = store.manifestFile();
        if (!f.isFile()) return out;
        try {
            JSONObject o = new JSONObject(readFile(f));
            JSONObject files = o.getJSONObject("files");
            Iterator<String> keys = files.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                out.put(k, files.getString(k));
            }
        } catch (Exception ignored) {
            // Corrupt index: treat as nothing installed, so everything is re-verified.
        }
        return out;
    }

    private void writeInstalled(Map<String, String> installed, String version) throws Exception {
        JSONObject files = new JSONObject();
        for (Map.Entry<String, String> e : installed.entrySet()) files.put(e.getKey(), e.getValue());
        JSONObject o = new JSONObject();
        o.put("version", version);
        o.put("files", files);
        File tmp = new File(store.manifestFile().getParentFile(), "installed-manifest.tmp");
        try (OutputStream out = new FileOutputStream(tmp)) {
            out.write(o.toString().getBytes("UTF-8"));
        }
        if (store.manifestFile().exists()) store.manifestFile().delete();
        if (!tmp.renameTo(store.manifestFile())) throw new IOException("Could not save sync index");
    }

    /** The installed version string, or null when nothing has been synced yet. */
    public String installedVersion() {
        File f = store.manifestFile();
        if (!f.isFile()) return null;
        try {
            return new JSONObject(readFile(f)).optString("version", null);
        } catch (Exception e) {
            return null;
        }
    }

    private static String readFile(File f) throws IOException {
        try (InputStream in = new java.io.FileInputStream(f)) {
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            return bo.toString("UTF-8");
        }
    }

    static String encodePath(String path) throws IOException {
        StringBuilder sb = new StringBuilder();
        for (String seg : path.split("/")) {
            if (sb.length() > 0) sb.append('/');
            sb.append(URLEncoder.encode(seg, "UTF-8").replace("+", "%20"));
        }
        return sb.toString();
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
