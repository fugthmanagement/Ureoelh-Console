package com.ureoelh.starland;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.widget.HorizontalScrollView;
import com.caverock.androidsvg.SVG;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;

/**
 * Native home screen (game list, search, Live switch, sync progress, settings).
 * A chosen game runs full screen in a WebView; the back gesture returns home.
 */
public class MainActivity extends Activity {

    private static final String PREFS = "ureoelh";
    private static final String KEY_LIVE = "live";
    private static final String KEY_GITHUB_SOURCE = "github_source";
    private static final String BASE = "https://" + SiteResolver.HOST + "/";

    private SiteStore store;
    private SiteResolver resolver;
    private SiteSync sync;
    private SharedPreferences prefs;
    private boolean live;
    private boolean githubSource = true;

    private WebView webView;
    private ScrollView home;
    private LinearLayout list;
    private String activeShelf = "store";
    private String selectedGenre = "All";
    private EditText search;
    private Switch liveSwitch;
    private Switch sourceSwitch;
    private ProgressBar progress;
    private TextView status;
    private boolean playing;
    private boolean clearHistory;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(color("#080b12")));
        prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        live = prefs.getBoolean(KEY_LIVE, false);
        githubSource = prefs.getBoolean(KEY_GITHUB_SOURCE, true);
        store = SiteStore.get(this);
        resolver = new SiteResolver(store);
        sync = new SiteSync(store, selectedSourceUrl());

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(color("#080b12"));
        webView = new WebView(this);
        webView.setVisibility(View.GONE);
        home = buildHome();
        root.addView(webView);
        root.addView(home);
        setContentView(root);

        setupWebView();
        applyMode();
        fillList();
        if (live) startSync();
    }

    // ---- native home ----

    private ScrollView buildHome() {
        LinearLayout page = column();
        page.setPadding(dp(16), dp(16), dp(16), dp(24));

        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.ic_logo);
        header.addView(logo, new LinearLayout.LayoutParams(dp(48), dp(48)));
        TextView title = text("UREOELH", 24, "#eef4ff");
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setPadding(dp(12), 0, 0, 0);
        header.addView(title, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView settings = text("⚙", 26, "#eef4ff");
        settings.setPadding(dp(12), dp(8), dp(4), dp(8));
        settings.setContentDescription("Settings");
        settings.setOnClickListener(v -> showSettings());
        header.addView(settings);
        page.addView(header);

        LinearLayout syncCard = column();
        syncCard.setBackground(box("#111a2b", 16));
        syncCard.setPadding(dp(16), dp(10), dp(16), dp(12));
        liveSwitch = new Switch(this);
        liveSwitch.setTextColor(color("#eef4ff"));
        liveSwitch.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        liveSwitch.setOnCheckedChangeListener((b, on) -> { if (on != live) setLive(on); });
        syncCard.addView(liveSwitch, new LinearLayout.LayoutParams(-1, dp(44)));
        sourceSwitch = new Switch(this);
        sourceSwitch.setTextColor(color("#eef4ff"));
        sourceSwitch.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        sourceSwitch.setOnCheckedChangeListener((b, on) -> { if (on != githubSource) setSource(on); });
        syncCard.addView(sourceSwitch, new LinearLayout.LayoutParams(-1, dp(42)));
        status = text("", 12, "#93a4bd");
        syncCard.addView(status);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setVisibility(View.GONE);
        syncCard.addView(progress);
        page.addView(syncCard, spaced());

        search = new EditText(this);
        search.setHint("Search games");
        search.setSingleLine(true);
        search.setTextColor(color("#eef4ff"));
        search.setHintTextColor(color("#66758f"));
        search.setBackground(box("#111a2b", 24));
        search.setPadding(dp(18), dp(12), dp(18), dp(12));
        search.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { fillList(); }
            @Override public void afterTextChanged(Editable s) { }
        });
        page.addView(search, spaced());

        LinearLayout shelves = new LinearLayout(this);
        TextView storeTab = text("GAME STORE",13,"#071018");
        TextView libraryTab = text("MY LIBRARY",13,"#dce9f7");
        storeTab.setGravity(Gravity.CENTER); libraryTab.setGravity(Gravity.CENTER);
        storeTab.setTypeface(Typeface.DEFAULT_BOLD); libraryTab.setTypeface(Typeface.DEFAULT_BOLD);
        storeTab.setPadding(dp(16),dp(12),dp(16),dp(12)); libraryTab.setPadding(dp(16),dp(12),dp(16),dp(12));
        storeTab.setBackground(box("#8bd8ff",22)); libraryTab.setBackground(box("#1b2a40",22));
        storeTab.setOnClickListener(v -> { activeShelf="store"; fillList(); });
        libraryTab.setOnClickListener(v -> { activeShelf="library"; fillList(); });
        shelves.addView(storeTab,new LinearLayout.LayoutParams(0,-2,1f)); shelves.addView(libraryTab,new LinearLayout.LayoutParams(0,-2,1f)); page.addView(shelves,spaced());
        LinearLayout categoryRow = new LinearLayout(this);
        for (String genre : new String[]{"All","RPG","Action","Racing","Arcade","Sports","Puzzle","Simulation"}) {
            TextView chip=text(genre,12,selectedGenre.equals(genre)?"#071018":"#dce9f7"); chip.setTypeface(Typeface.DEFAULT_BOLD); chip.setPadding(dp(13),dp(9),dp(13),dp(9)); chip.setBackground(box(selectedGenre.equals(genre)?"#8bd8ff":"#1b2a40",20));
            LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(-2,-2); cp.rightMargin=dp(7); categoryRow.addView(chip,cp);
            chip.setOnClickListener(v->{selectedGenre=genre;fillList();});
        }
        HorizontalScrollView categoryScroll=new HorizontalScrollView(this); categoryScroll.setHorizontalScrollBarEnabled(false); categoryScroll.addView(categoryRow); page.addView(categoryScroll,spaced());
        list = column(); page.addView(list);

        ScrollView scroll = new ScrollView(this);
        scroll.addView(page);
        return scroll;
    }

    private void fillList() {
        list.removeAllViews();
        String q = search.getText().toString().trim().toLowerCase(Locale.ROOT);
        try (InputStream in = store.open("games.json")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            JSONArray games = new JSONArray(out.toString("UTF-8"));
            for (int i = 0; i < games.length(); i++) {
                JSONObject g = games.getJSONObject(i);
                String id = g.getString("id");
                boolean owned = prefs.getStringSet("owned_games", java.util.Collections.emptySet()).contains(id);
                if (activeShelf.equals("library") && !owned) continue;
                String path;
                if (id.equals("murim")) path = "murim.html";
                else if (id.equals("qicube")) path = "qicube.html";
                else if (id.equals("citybreakout")) path = "city.html";
                else if (id.equals("fps")) path = "vector3d.html";
                else if (id.equals("soccer") || id.equals("hoops") || id.equals("football") || id.equals("tennis"))
                    path = "sports.html?game=" + id;
                else path = "play.html?game=" + Uri.encode(id);
                if (!selectedGenre.equals("All") && !selectedGenre.equals(g.getString("genre"))) continue;
                addCard(id, q, g.getString("title"), g.getString("genre"), g.getString("description"), g.getString("color"), path);
            }
        } catch (Exception e) {
            list.addView(text("Could not read the game list: " + e.getMessage(), 13, "#ff8a8a"));
        }
        addCard("kids", q, "Little Explorers", "Kids", "Toddler activities.", "#ffdb9d", "kids.html");
        addCard("web", q, "Full web console", "More", "Records, favorites, account and everything else.", "#a7ff54", "index.html");
    }

    private void addCard(String id, String query, String title, String genre, String description, String accent, String path) {
        if (!query.isEmpty() && !(title + " " + genre).toLowerCase(Locale.ROOT).contains(query)) return;
        java.util.Set<String> owned = prefs.getStringSet("owned_games", java.util.Collections.emptySet());
        boolean has = owned.contains(id) || path.equals("kids.html") || path.equals("index.html");
        LinearLayout card = new LinearLayout(this); card.setBackground(box("#111a2b",18)); card.setPadding(dp(12),dp(12),dp(12),dp(12)); card.setGravity(Gravity.CENTER_VERTICAL);
        ImageView art = new ImageView(this); art.setScaleType(ImageView.ScaleType.CENTER_CROP);
        try (InputStream svgIn = store.open("thumbs/" + id + ".svg")) {
            SVG svg = SVG.getFromInputStream(svgIn); int w=dp(100), h=dp(72);
            Bitmap bitmap=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888); svg.setDocumentWidth(w); svg.setDocumentHeight(h); svg.renderToCanvas(new Canvas(bitmap)); art.setImageBitmap(bitmap);
        } catch (Exception ex) { TextView badge=text(title.substring(0,1),24,"#071018"); badge.setTypeface(Typeface.DEFAULT_BOLD); badge.setGravity(Gravity.CENTER); badge.setBackground(box(accent,16)); card.addView(badge,new LinearLayout.LayoutParams(dp(72),dp(72))); }
        if (art.getDrawable()!=null) card.addView(art,new LinearLayout.LayoutParams(dp(100),dp(72)));
        LinearLayout words=column(); words.setPadding(dp(14),0,0,0);
        TextView name=text(title,17,"#eef4ff"); name.setTypeface(Typeface.DEFAULT_BOLD); words.addView(name);
        words.addView(text(genre.toUpperCase(Locale.ROOT)+"  ·  $0.00",11,accent));
        words.addView(text(description,12,"#93a4bd"));
        TextView action=text(has?"PLAY NOW":"GET FREE",12,has?"#071018":"#dff5ff"); action.setTypeface(Typeface.DEFAULT_BOLD); action.setGravity(Gravity.CENTER); action.setTextSize(12); action.setPadding(dp(12),dp(9),dp(12),dp(9)); action.setTextColor(color(has?"#071018":"#dff5ff")); action.setBackground(box(has?"#8bd8ff":"#263d59",18));
        LinearLayout.LayoutParams ap=new LinearLayout.LayoutParams(-1,-2); ap.topMargin=dp(8); words.addView(action,ap);
        card.addView(words,new LinearLayout.LayoutParams(0,-2,1f));
        card.setOnClickListener(v -> { if (!has) new AlertDialog.Builder(this).setTitle("Add to your library").setMessage(title+" is free. Add it for $0.00?").setNegativeButton("Not now",null).setPositiveButton("Get game",(d,w)->{ java.util.Set<String> next=new java.util.HashSet<>(prefs.getStringSet("owned_games",java.util.Collections.emptySet())); next.add(id); prefs.edit().putStringSet("owned_games",next).apply(); fillList(); }).show(); else openPage(path); });
        list.addView(card,spaced());
    }
    private String gameIdForTitle(String title, String path) {
        if (path.equals("city.html")) return "citybreakout";
        if (path.equals("qicube.html")) return "qicube";
        if (path.equals("murim.html")) return "murim";
        if (path.equals("vector3d.html")) return "fps";
        try (InputStream in=store.open("games.json")) {
            ByteArrayOutputStream out=new ByteArrayOutputStream(); byte[] b=new byte[4096]; int n;
            while((n=in.read(b))>0) out.write(b,0,n);
            JSONArray arr=new JSONArray(out.toString("UTF-8"));
            for(int i=0;i<arr.length();i++) if(arr.getJSONObject(i).optString("title").equals(title)) return arr.getJSONObject(i).optString("id");
        } catch(Exception ignored) { }
        return title.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+","");
    }
    private void showSettings() {
        String version = sync.installedVersion();
        new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
                .setTitle("Settings")
                .setMessage("App " + BuildConfig.VERSION_NAME + "\nUpdate source: "
                        + (githubSource ? "GitHub" : "Vercel") + "\nSynced content: "
                        + (version == null ? "built-in copy" : version) + "\n\nDo not uninstall your current app to bypass an APK update error; local saves may be lost.")
                .setPositiveButton("Android update notes", (d, w) -> openExternal(Uri.parse("https://github.com/fugthmanagement/Ureoelh-Console/releases/tag/apk-latest")))
                .setNeutralButton("Sync now", (d, w) -> { live = false; setLive(true); })
                .setNegativeButton("Close", null)
                .show();
    }

    // ---- full-screen game ----

    private void openPage(String path) {
        resolver.pin();
        playing = true;
        clearHistory = true;
        home.setVisibility(View.GONE);
        webView.setVisibility(View.VISIBLE);
        webView.onResume();
        webView.loadUrl(BASE + path);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_USER);
        immersive();
        webView.requestFocus();
    }

    private void showHome() {
        playing = false;
        webView.loadUrl("about:blank"); // stops audio and game loops; the page saves on pagehide
        resolver.unpin();
        webView.setVisibility(View.GONE);
        home.setVisibility(View.VISIBLE);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && playing) immersive();
    }

    private void setupWebView() {
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return resolver.resolve(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (SiteResolver.HOST.equals(uri.getHost())) return false;
                openExternal(uri);
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (clearHistory && !"about:blank".equals(url)) {
                    view.clearHistory();
                    clearHistory = false;
                }
            }
        });

        // Service-worker requests come from the same local copy, so sw.js cannot serve stale files.
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return resolver.resolve(request);
            }
        });
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) { }
    }

    // ---- live / offline ----

    private String selectedSourceUrl() {
        return githubSource ? BuildConfig.GITHUB_RAW_SITE_URL : BuildConfig.VERCEL_SITE_URL;
    }

    private void setSource(boolean useGithub) {
        if (sync.isRunning()) {
            sourceSwitch.setChecked(githubSource);
            status.setText("Wait for the current sync to finish before changing source.");
            return;
        }
        githubSource = useGithub;
        prefs.edit().putBoolean(KEY_GITHUB_SOURCE, githubSource).apply();
        sync = new SiteSync(store, selectedSourceUrl());
        applyMode();
        if (live) startSync();
        else status.setText("Source set to " + (githubSource ? "GitHub" : "Vercel") + " · turn Live on to sync.");
    }

    private void setLive(boolean wantLive) {
        if (wantLive == live) return;
        live = wantLive;
        prefs.edit().putBoolean(KEY_LIVE, live).apply();
        applyMode();
        if (live) startSync();
    }

    private void applyMode() {
        // Offline = the WebView may not touch the network at all.
        webView.getSettings().setBlockNetworkLoads(!live);
        liveSwitch.setChecked(live);
        liveSwitch.setText(live ? "Live · network on" : "Offline · local copy");
        sourceSwitch.setChecked(githubSource);
        sourceSwitch.setText("Update source: " + (githubSource ? "GitHub" : "Vercel"));
        status.setText(live ? "Online features on · " + (githubSource ? "GitHub" : "Vercel") : "Playing from this phone. Turn Live on to sync.");
    }

    private void startSync() {
        if (sync.isRunning()) return;
        status.setText("Checking " + (githubSource ? "GitHub" : "Vercel") + " for updates…");
        sourceSwitch.setEnabled(false);
        progress.setIndeterminate(true);
        progress.setVisibility(View.VISIBLE);
        sync.start(new SiteSync.Listener() {
            @Override
            public void onProgress(int done, int total, String detail) {
                progress.setIndeterminate(false);
                progress.setMax(total);
                progress.setProgress(done);
                status.setText("Preparing " + done + " / " + total + " · " + detail);
            }

            @Override
            public void onDone(int downloaded, int total, String version) {
                progress.setVisibility(View.GONE);
                sourceSwitch.setEnabled(true);
                status.setText("Up to date from " + (githubSource ? "GitHub" : "Vercel") + " · " + downloaded + " file(s) downloaded");
                fillList();
            }

            @Override
            public void onError(String message) {
                progress.setVisibility(View.GONE);
                sourceSwitch.setEnabled(true);
                status.setText((githubSource ? "GitHub" : "Vercel") + " sync failed, using the copy on this phone: " + message);
            }
        });
    }

    @Override
    public void onBackPressed() {
        if (!playing) super.onBackPressed();
        else if (webView.canGoBack()) webView.goBack();
        else showHome();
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

    @Override
    protected void onDestroy() {
        if (resolver != null) resolver.unpin();
        super.onDestroy();
    }

    // ---- view helpers ----

    private LinearLayout column() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    private TextView text(String value, int sp, String hex) {
        TextView t = new TextView(this);
        t.setText(value);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color(hex));
        return t;
    }

    private GradientDrawable box(String hex, int radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color(hex));
        g.setCornerRadius(dp(radius));
        return g;
    }

    private static int color(String hex) {
        return Color.parseColor(hex);
    }

    private LinearLayout.LayoutParams spaced() {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(12);
        return p;
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }
}
