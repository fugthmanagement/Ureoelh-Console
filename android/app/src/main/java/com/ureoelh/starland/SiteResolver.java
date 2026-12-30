package com.ureoelh.starland;

import android.net.Uri;
import android.os.Build;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Serves the whole site from SiteStore under the fake origin https://ureoelh.local/.
 * Using a real https origin (instead of file://) keeps fetch, modules, storage and
 * the site's own service worker behaving the same as on the web.
 */
public final class SiteResolver {
    public static final String HOST = "ureoelh.local";
    public static final String START_URL = "https://" + HOST + "/index.html";

    private final SiteStore store;
    private volatile SiteSnapshot pinned;

    public SiteResolver(SiteStore store) {
        this.store = store;
    }

    /** Keep a playing game on one complete release until it returns to the native menu. */
    public synchronized void pin() {
        unpin();
        pinned = store.pin();
    }

    /** Keep the native backup utility on its APK-bundled, known-good code. */
    public synchronized void pinBundled() {
        unpin();
        pinned = store.pinBundled();
    }

    public synchronized void unpin() {
        SiteSnapshot old = pinned;
        pinned = null;
        store.unpin(old);
    }

    /** Returns null if the request is not for our site (so WebView handles it normally). */
    public WebResourceResponse resolve(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (uri == null || !HOST.equals(uri.getHost())) return null;
        return resolvePath(uri.getPath());
    }

    public WebResourceResponse resolvePath(String rawPath) {
        String path = rawPath == null || rawPath.isEmpty() || rawPath.equals("/") ? "/index.html" : rawPath;
        String rel = Uri.decode(path.substring(1));
        if (!SiteStore.isSafe(rel)) return notFound();
        try {
            SiteSnapshot snapshot = pinned;
            InputStream in = snapshot == null ? store.open(rel) : store.open(rel, snapshot);
            String mime = mimeFor(rel);
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-cache");
            String encoding = (mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json")) ? "utf-8" : null;
            return new WebResourceResponse(mime, encoding, 200, "OK", headers, in);
        } catch (IOException e) {
            return notFound();
        }
    }

    private static WebResourceResponse notFound() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers,
                new ByteArrayInputStream(new byte[0]));
    }

    static String mimeFor(String rel) {
        String lower = rel.toLowerCase(Locale.ROOT);
        int dot = lower.lastIndexOf('.');
        String ext = dot >= 0 ? lower.substring(dot + 1) : "";
        switch (ext) {
            case "js": case "mjs": return "application/javascript";
            case "wasm": return "application/wasm";
            case "json": case "webmanifest": return "application/json";
            case "html": case "htm": return "text/html";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            default:
                String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                return m != null ? m : "application/octet-stream";
        }
    }
}
