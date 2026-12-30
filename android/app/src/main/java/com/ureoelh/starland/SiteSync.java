package com.ureoelh.starland;

import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Downloads only absent hashes. Nothing is visible until the complete manifest is committed. */
public final class SiteSync {
    public interface Listener {
        void onProgress(int done, int total, String detail);
        void onDone(int downloaded, int total, String version);
        void onError(String message);
    }

    private final SiteStore store;
    private final String baseUrl;
    private final LocalContentCache localCache;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean running = false;

    public SiteSync(SiteStore store, String baseUrl) { this(store,baseUrl,null); }

    SiteSync(SiteStore store, String baseUrl, LocalContentCache localCache) {
        this.store = store;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
        this.localCache = localCache;
    }

    public boolean isRunning() { return running; }

    public synchronized void start(Listener listener) {
        if (running) return;
        running = true;
        worker.execute(() -> {
            try {
                Result r;
                synchronized (store.syncLock) { r = sync(listener); }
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
        if (store.bundled() == null) throw new IOException("Built-in manifest unavailable");
        JSONObject remote = new JSONObject(readManifest());
        SiteSnapshot wanted = SiteStore.parseManifest(remote);
        List<SiteSnapshot.Entry> missing = wanted.missing(store.bundled(), store::hasObject);
        int processed = 0, downloaded = 0;
        for (SiteSnapshot.Entry entry : missing) {
            // Reuse an already verified hash, even if staged before a previous failed sync.
            if (!store.hasObject(entry) && !store.importLegacy(entry) && (localCache == null || !localCache.reuse(store,entry))) {
                download(entry);
                downloaded++;
            }
            if (localCache != null) {
                try { localCache.mirror(store,entry); } catch (IOException ignored) { /* safe internal copy remains */ }
            }
            final int d = ++processed;
            main.post(() -> listener.onProgress(d, missing.size(), entry.path));
        }

        // Atomic publication is the only operation that changes the resolver's active snapshot.
        store.activate(remote, wanted);
        Result r = new Result();
        r.downloaded = downloaded;
        r.total = wanted.files.size();
        r.version = wanted.version;
        return r;
    }

    private HttpURLConnection connection(String url, int readTimeout) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(readTimeout);
        c.setUseCaches(false);
        c.setRequestProperty("Cache-Control", "no-cache");
        return c;
    }

    private void download(SiteSnapshot.Entry entry) throws Exception {
        HttpURLConnection c = connection(baseUrl + encodePath(entry.path), 60000);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code + " for " + entry.path);
            try (InputStream in = c.getInputStream()) { store.stage(in, entry); }
        } finally { c.disconnect(); }
    }

    private String readManifest() throws Exception {
        HttpURLConnection c = connection(baseUrl + "offline-manifest.json?t=" + System.currentTimeMillis(), 30000);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("Manifest HTTP " + code);
            try (InputStream in = c.getInputStream()) { return SiteStore.readText(in); }
        } finally { c.disconnect(); }
    }

    public String installedVersion() { return store.installedVersion(); }

    static String encodePath(String path) throws IOException {
        if (!SiteStore.isSafe(path)) throw new IOException("Invalid path");
        StringBuilder sb = new StringBuilder();
        for (String seg : path.split("/")) {
            if (sb.length() > 0) sb.append('/');
            sb.append(URLEncoder.encode(seg, "UTF-8").replace("+", "%20"));
        }
        return sb.toString();
    }
}
