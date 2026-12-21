package com.ureoelh.starland;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;

/**
 * One APK that runs the whole Ureoelh site inside a WebView.
 *
 * Slider (top bar):
 *   Offline  - no network at all. Runs entirely from the cached copy.
 *   Live     - when released past halfway, syncs with the published site (downloads only what
 *              changed), then reloads on the fresh copy with network allowed.
 */
public class MainActivity extends Activity {

    private static final String PREFS = "ureoelh";
    private static final String KEY_LIVE = "live";

    private WebView webView;
    private SeekBar slider;
    private TextView label;
    private TextView status;
    private SiteStore store;
    private SiteResolver resolver;
    private SiteSync sync;
    private SharedPreferences prefs;
    private boolean live;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        live = prefs.getBoolean(KEY_LIVE, false);

        store = new SiteStore(this);
        resolver = new SiteResolver(store);
        sync = new SiteSync(store, BuildConfig.SITE_URL);

        setContentView(buildLayout());
        setupWebView();
        setupServiceWorkerRouting();

        applyMode();
        webView.loadUrl(SiteResolver.START_URL);
        if (live) setLive(true); // Live was left on: sync now, the page reloads when it finishes
    }

    private View buildLayout() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#080b12"));

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.VERTICAL);
        bar.setPadding(dp(12), dp(6), dp(12), dp(6));
        bar.setBackgroundColor(Color.parseColor("#0d1220"));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);

        TextView off = makeText("Offline", 12);
        slider = new SeekBar(this);
        slider.setMax(100);
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int p, boolean fromUser) { }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) {
                setLive(s.getProgress() >= 50);
            }
        });
        TextView on = makeText("Live", 12);

        row.addView(off);
        row.addView(slider, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        row.addView(on);

        label = makeText("", 13);
        label.setGravity(Gravity.CENTER);
        status = makeText("", 11);
        status.setAlpha(0.7f);
        status.setGravity(Gravity.CENTER);

        bar.addView(row);
        bar.addView(label);
        bar.addView(status);

        webView = new WebView(this);
        root.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(webView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        return root;
    }

    private void setupWebView() {
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // Several games open pages with target=_blank; keep them in this WebView.
        s.setSupportMultipleWindows(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return resolver.resolve(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (SiteResolver.HOST.equals(uri.getHost())) return false;
                // Outside links open in the system browser, not inside the game.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) { }
                return true;
            }
        });
    }

    /** Serve service-worker traffic from the same local copy, so the site's sw.js cannot serve stale files. */
    private void setupServiceWorkerRouting() {
        if (Build.VERSION.SDK_INT >= 24) {
            ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                    return resolver.resolve(request);
                }
            });
        }
    }

    private void setLive(boolean wantLive) {
        if (wantLive) {
            if (sync.isRunning()) return;
            live = true;
            prefs.edit().putBoolean(KEY_LIVE, true).apply();
            applyMode();
            status.setText("Syncing with the live site…");
            sync.start(new SiteSync.Listener() {
                @Override
                public void onProgress(int done, int total, String detail) {
                    status.setText("Downloading " + done + " / " + total + " · " + detail);
                }

                @Override
                public void onDone(int downloaded, int total, String version) {
                    status.setText("Up to date · " + downloaded + " file(s) updated · v" + version);
                    webView.reload();
                }

                @Override
                public void onError(String message) {
                    // Nothing downloaded is lost; the cached copy keeps working.
                    status.setText("Sync failed, using cached copy: " + message);
                }
            });
        } else {
            live = false;
            prefs.edit().putBoolean(KEY_LIVE, false).apply();
            applyMode();
            status.setText(sync.installedVersion() == null
                    ? "Offline · built-in copy"
                    : "Offline · cached v" + sync.installedVersion());
        }
    }

    /** Applies the network rule for the current mode, and updates the slider label. */
    private void applyMode() {
        label.setText(live ? "LIVE" : "OFFLINE");
        // Offline = the WebView may not touch the network at all.
        webView.getSettings().setBlockNetworkLoads(!live);
        slider.setProgress(live ? 100 : 0);
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    private TextView makeText(String text, int sp) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextColor(Color.parseColor("#eef4ff"));
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setPadding(dp(6), 0, dp(6), 0);
        return t;
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }
}
