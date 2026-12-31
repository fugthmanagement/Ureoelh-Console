package com.ureoelh.starland;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.provider.DocumentsContract;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.LruCache;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.*;
import com.caverock.androidsvg.SVG;

import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Native store/library/detail/settings shell; only an explicitly chosen game opens its local engine. */
public class MainActivity extends Activity {
    private static final String PREFS="ureoelh", BASE="https://"+SiteResolver.HOST+"/";
    private static final String BG="#0B1625", BAR="#15283F", CARD="#1C344D", CARD2="#14263A", WHITE="#E8F0FA", MUTED="#91AFC8", BLUE="#55BFF7", SELECT="#75D8FF";
    private static final String OWN="owned_games", FAVORITE="favorite_games", RECENT="recent_games_v1";
    private static final String SAVE_FOLDER="save_folder_uri_v1", CACHE_FOLDER="content_cache_uri_v1";
    private static final int TREE_SAVE=120, TREE_CACHE=121, FILE_SAVE=122, FILE_OPEN=123;
    private static final int MAX_SAVE_BYTES=16*1024*1024;
    private final ExecutorService files=Executors.newSingleThreadExecutor();
    private final LruCache<String,Bitmap> artCache=new LruCache<String,Bitmap>(10*1024*1024) {
        @Override protected int sizeOf(String key, Bitmap value){return value.getByteCount();}
    };
    private SiteStore store;
    private SiteResolver resolver;
    private SiteSync sync;
    private SharedPreferences prefs;
    private NativeCatalog catalog;
    private String catalogIssue="";
    private WebView web;
    private LocalCityVoice cityVoice;
    private String cityVoiceNonce="";
    private boolean cityVoiceForeground;
    private LinearLayout shell, webShell, webBar, content, gameList, nav, body;
    private ScrollView scroll;
    private TextView topStatus, syncStatus;
    private ProgressBar progress;
    private Switch liveSwitch, sourceSwitch;
    private String tab="store", genre="All", filter="All", query="", detailId=null, syncMessage="";
    private boolean live, githubSource, playing, backup, clearHistory, returning, busyFile;
    private int scopeScroll=0;
    private String openPath="", launchNonce="", pendingWrite=null;
    private int syncDone=0, syncTotal=0;
    private boolean syncProgress=false;

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(c(BG)));
        getWindow().setStatusBarColor(c(BAR));
        getWindow().setNavigationBarColor(c(BAR));
        prefs=getSharedPreferences(PREFS,MODE_PRIVATE);
        live=prefs.getBoolean("live",false);
        githubSource=prefs.getBoolean("github_source",true);
        store=SiteStore.get(this); resolver=new SiteResolver(store); sync=newSync();
        FrameLayout root=new FrameLayout(this); root.setBackgroundColor(c(BG));
        webShell=column(); webShell.setBackgroundColor(c(BG));
        webBar=new LinearLayout(this); webBar.setGravity(Gravity.CENTER_VERTICAL); webBar.setBackgroundColor(c(BAR)); webBar.setPadding(dp(10),dp(4),dp(10),dp(4));
        TextView back=action("‹ Settings",false,()->returnToShell(true)); webBar.addView(back);
        TextView title=text("LOCAL SAVES",14,WHITE,true); title.setGravity(Gravity.CENTER); webBar.addView(title,new LinearLayout.LayoutParams(0,dp(44),1));
        webBar.addView(action("Export",false,()->requestExport()));
        webBar.addView(action("Import",false,()->requestImport()));
        webShell.addView(webBar,new LinearLayout.LayoutParams(-1,dp(54)));
        web=new WebView(this); webShell.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        webShell.setVisibility(View.GONE); root.addView(webShell,new FrameLayout.LayoutParams(-1,-1));
        shell=column(); shell.setBackgroundColor(c(BG)); root.addView(shell,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root); setupWeb(); readCatalog(); render(); applyNetwork();
        // Updates are explicit; every game can launch from its installed local content.
    }

    private void readCatalog(){
        try{catalog=NativeCatalog.read(store);catalogIssue="";}
        catch(Exception e){catalogIssue=e.getMessage()==null?"Could not open catalog":e.getMessage();if(catalog==null)catalog=new NativeCatalog();}
    }
    private void render(){
        shell.removeAllViews(); topStatus=null;syncStatus=null;progress=null;liveSwitch=null;sourceSwitch=null;
        LinearLayout header=row();header.setPadding(dp(14),dp(10),dp(14),dp(8));header.setGravity(Gravity.CENTER_VERTICAL);header.setBackgroundColor(c(BAR));
        ImageView mark=new ImageView(this);mark.setImageResource(R.drawable.ic_logo);header.addView(mark,new LinearLayout.LayoutParams(dp(36),dp(36)));
        LinearLayout brand=column();brand.setPadding(dp(10),0,0,0);brand.addView(text(BuildConfig.APPLICATION_ID.endsWith(".preview")?"UREOELH • PREVIEW":"UREOELH",19,WHITE,true));brand.addView(text("ORIGINAL GAME CONSOLE",9,MUTED,true));
        header.addView(brand,new LinearLayout.LayoutParams(0,-2,1));
        topStatus=text(live?"● LIVE":"● OFFLINE",11,live?SELECT:MUTED,true);topStatus.setPadding(dp(9),dp(8),dp(9),dp(8));topStatus.setBackground(box(BG,10));topStatus.setOnClickListener(v->navigate("settings"));header.addView(topStatus);
        shell.addView(header,new LinearLayout.LayoutParams(-1,-2));
        scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setClipToPadding(false);
        content=column();content.setPadding(dp(16),dp(14),dp(16),dp(20));scroll.addView(content,new ScrollView.LayoutParams(-1,-2));shell.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
        if(detailId!=null&&catalog.get(detailId)!=null)renderDetail(catalog.get(detailId));
        else if(tab.equals("settings"))renderSettings();
        else renderBrowse();
        nav=row();nav.setGravity(Gravity.CENTER);nav.setPadding(dp(3),dp(3),dp(3),dp(4));nav.setBackgroundColor(c(BAR));
        for(String key:new String[]{"store","library","search","settings"}){
            String icon=key.equals("store")?"▣":key.equals("library")?"▤":key.equals("search")?"⌕":"⚙";
            LinearLayout cell=column();cell.setGravity(Gravity.CENTER);cell.setPadding(dp(2),dp(5),dp(2),dp(5));
            boolean active=key.equals(tab);cell.addView(text(icon,21,active?BLUE:MUTED,true));cell.addView(text(cap(key),11,active?WHITE:MUTED,true));if(active)cell.setBackground(box(CARD,8));
            cell.setContentDescription(cap(key));cell.setSelected(active);cell.setOnClickListener(v->navigate(key));nav.addView(cell,new LinearLayout.LayoutParams(0,dp(56),1));
        }
        shell.addView(nav,new LinearLayout.LayoutParams(-1,dp(64)));
        if(detailId==null&&scopeScroll>0)scroll.post(()->scroll.scrollTo(0,scopeScroll));
    }
    private void navigate(String next){tab=next;detailId=null;scopeScroll=0;genre="All";filter="All";if(!next.equals("search"))query="";render();}

    private void renderBrowse(){
        String title=tab.equals("library")?"Your library":tab.equals("search")?"Search":"Discover";
        content.addView(text(title,29,WHITE,true));
        content.addView(text(tab.equals("library")?"Your collection, ready to play on this device.":tab.equals("search")?"Search original games by title, genre or description.":"Explore the marketplace of free original games.",13,MUTED,false));
        spacer(content,12);
        if(!catalogIssue.isEmpty()){content.addView(text(catalogIssue,13,"#ff8a8a",false));}
        if(tab.equals("store")){
            NativeCatalog.Game feature=catalog.get("citybreakout");
            if(feature==null&&!catalog.games.isEmpty())feature=catalog.games.get(0);
            if(feature!=null){final NativeCatalog.Game game=feature;
                LinearLayout hero=card(CARD,14);hero.addView(art(game,360,150),new LinearLayout.LayoutParams(-1,dp(158)));
                LinearLayout words=column();words.setPadding(dp(13),dp(12),dp(13),dp(14));words.addView(text("FEATURED • UREOELH ORIGINAL",10,BLUE,true));words.addView(text(game.title,24,WHITE,true));words.addView(text(game.description,13,MUTED,false));spacer(words,9);words.addView(action("View game",true,()->detail(game)));hero.addView(words);hero.setOnClickListener(v->detail(game));content.addView(hero);spacer(content,14);}
            content.addView(text("All games • "+catalog.games.size(),18,WHITE,true));
        }else if(tab.equals("library")){
            int count=0;for(NativeCatalog.Game g:catalog.games)if(owned(g))count++;
            TextView stats=text(count+" in library  ·  "+readSet(FAVORITE).size()+" favorites",14,MUTED,false);content.addView(stats);spacer(content,8);
            content.addView(chips(Arrays.asList("All","Favorites","Recent"),filter,v->{filter=v;scopeScroll=0;render();}));
        }
        if(tab.equals("search")){
            EditText search=new EditText(this);search.setSingleLine(true);search.setHint("Search games…");search.setText(query);search.setTextColor(c(WHITE));search.setHintTextColor(c(MUTED));search.setPadding(dp(14),dp(10),dp(14),dp(10));search.setBackground(box(CARD2,10));content.addView(search,new LinearLayout.LayoutParams(-1,dp(52)));search.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int a,int b,int cc){}public void onTextChanged(CharSequence s,int a,int b,int cc){query=s.toString();fillGames();}public void afterTextChanged(Editable e){}});
        }
        LinkedHashSet<String> genres=new LinkedHashSet<>();genres.add("All");for(NativeCatalog.Game g:catalog.games)genres.add(g.genre);
        content.addView(chips(new ArrayList<>(genres),genre,v->{genre=v;scopeScroll=0;render();}));spacer(content,7);
        gameList=column();content.addView(gameList); fillGames();
    }
    private interface ValueAction{void run(String v);}
    private HorizontalScrollView chips(List<String> values,String selected,ValueAction callback){
        HorizontalScrollView wrap=new HorizontalScrollView(this);wrap.setHorizontalScrollBarEnabled(false);LinearLayout r=row();
        for(String value:values){TextView t=action(value,value.equals(selected),()->callback.run(value));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-2,dp(44));p.rightMargin=dp(6);r.addView(t,p);}wrap.addView(r,new HorizontalScrollView.LayoutParams(-2,-2));return wrap;
    }
    private void fillGames(){
        if(gameList==null)return;gameList.removeAllViews();String q=query.trim().toLowerCase(Locale.ROOT);
        List<NativeCatalog.Game> games=new ArrayList<>(catalog.games);
        if(tab.equals("library")&&filter.equals("Recent")){List<String> ids=recent();games.clear();for(String id:ids){NativeCatalog.Game g=catalog.get(id);if(g!=null)games.add(g);}}
        int matched=0;
        for(NativeCatalog.Game g:games){
            if(tab.equals("library")&&(!owned(g)||filter.equals("Favorites")&&!readSet(FAVORITE).contains(g.id)))continue;
            if(!genre.equals("All")&&!genre.equals(g.genre))continue;
            if(!q.isEmpty()&&!(g.title+" "+g.genre+" "+g.description).toLowerCase(Locale.ROOT).contains(q))continue;
            matched++;LinearLayout item=row();item.setGravity(Gravity.CENTER_VERTICAL);item.setBackground(box(CARD2,12));item.setPadding(dp(8),dp(8),dp(10),dp(8));item.addView(art(g,128,84),new LinearLayout.LayoutParams(dp(114),dp(82)));
            LinearLayout info=column();info.setPadding(dp(12),dp(4),dp(2),dp(4));info.addView(text(g.title,16,WHITE,true));info.addView(text(g.genre+"  •  "+(owned(g)?"IN LIBRARY":"FREE"),11,owned(g)?SELECT:MUTED,true));TextView desc=text(g.description,11,MUTED,false);desc.setMaxLines(2);desc.setEllipsize(android.text.TextUtils.TruncateAt.END);info.addView(desc);item.addView(info,new LinearLayout.LayoutParams(0,-2,1));
            TextView arrow=text("›",25,BLUE,true);arrow.setGravity(Gravity.CENTER);item.addView(arrow,new LinearLayout.LayoutParams(dp(24),dp(48)));item.setContentDescription("View "+g.title);item.setOnClickListener(v->detail(g));gameList.addView(item,gap(8));
        }
        if(matched==0){LinearLayout empty=card(CARD2,14);empty.setPadding(dp(16),dp(18),dp(16),dp(18));empty.addView(text(tab.equals("library")?"No games here yet":"No matching games",19,WHITE,true));empty.addView(text(tab.equals("library")?"Add a free game from Store; saved progress remains on this device.":"Try another title or genre.",13,MUTED,false));if(tab.equals("library")){spacer(empty,9);empty.addView(action("Browse Store",true,()->navigate("store")));}gameList.addView(empty);}
    }
    private void detail(NativeCatalog.Game g){scopeScroll=scroll.getScrollY();detailId=g.id;render();}
    private void renderDetail(NativeCatalog.Game g){
        LinearLayout back=row();back.setGravity(Gravity.CENTER_VERTICAL);back.addView(action("‹ "+cap(tab),false,()->{detailId=null;render();}),new LinearLayout.LayoutParams(0,dp(44),1));
        int index=catalog.games.indexOf(g),count=catalog.games.size();
        back.addView(action("‹",false,()->{detailId=catalog.games.get((index-1+count)%count).id;render();}),new LinearLayout.LayoutParams(dp(48),dp(44)));back.addView(action("›",false,()->{detailId=catalog.games.get((index+1)%count).id;render();}),new LinearLayout.LayoutParams(dp(48),dp(44)));
        content.addView(back);spacer(content,10);content.addView(art(g,420,192),new LinearLayout.LayoutParams(-1,dp(184)));spacer(content,12);
        content.addView(text("UREOELH ORIGINAL  •  "+g.genre.toUpperCase(Locale.ROOT),11,BLUE,true));content.addView(text(g.title,29,WHITE,true));content.addView(text(g.description,15,MUTED,false));spacer(content,14);
        LinearLayout actions=row();actions.addView(action(owned(g)?"▶ Play locally":"＋ Add free to library",true,()->{if(owned(g)){markRecent(g.id);openPage(g.path,false);}else{toggleSet(OWN,g.id,true);render();toast(g.title+" added to your library");}}),new LinearLayout.LayoutParams(0,dp(52),1));
        TextView fav=action(readSet(FAVORITE).contains(g.id)?"★":"☆",false,()->{toggleSet(FAVORITE,g.id,!readSet(FAVORITE).contains(g.id));render();});fav.setContentDescription(readSet(FAVORITE).contains(g.id)?"Remove favorite":"Add favorite");actions.addView(fav,new LinearLayout.LayoutParams(dp(58),dp(52)));content.addView(actions);spacer(content,10);
        LinearLayout meta=card(CARD2,12);meta.setPadding(dp(13),dp(12),dp(13),dp(12));meta.addView(text("FREE  •  LOCAL GAME FILES  •  "+(owned(g)?"OWNED":"AVAILABLE"),12,SELECT,true));meta.addView(text("Playable from the bundled or verified synced content. Online features may require internet.",13,MUTED,false));if(!g.version.isEmpty())meta.addView(text("Game build "+g.version+"   •   Console "+catalog.version,13,WHITE,true));content.addView(meta);spacer(content,17);
        content.addView(text("About this game",20,WHITE,true));content.addView(text(g.summary.isEmpty()?g.description:g.summary,14,MUTED,false));
        for(String h:g.highlights){spacer(content,6);content.addView(text("• "+h,13,WHITE,false));}
        if(!g.controls.isEmpty()){spacer(content,9);content.addView(text("Controls",17,WHITE,true));content.addView(text(g.controls,13,MUTED,false));}
        spacer(content,18);content.addView(text("What's new",20,WHITE,true));if(!g.updated.isEmpty())content.addView(text("Updated "+friendly(g.updated),12,MUTED,false));
        if(g.notes.isEmpty())content.addView(text("No game-specific patch notes in this local release.",13,MUTED,false));else for(String note:g.notes){spacer(content,7);content.addView(text("• "+note,13,WHITE,false));}
        spacer(content,18);content.addView(action("Local save manager",false,()->openPage("save-manager.html",true)));
    }
    private String friendly(String t){return t.length()>=10?t.substring(0,10):t;}
    private ImageView art(NativeCatalog.Game game,int width,int height){
        ImageView view=new ImageView(this);view.setScaleType(ImageView.ScaleType.FIT_CENTER);view.setBackground(box(game.color,10));String key=game.id+":"+width+":"+height;Bitmap bitmap=artCache.get(key);
        if(bitmap==null)try(InputStream in=store.open("thumbs/"+game.id+".svg")){SVG svg=SVG.getFromInputStream(in);int w=dp(width),h=dp(height);bitmap=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);svg.setDocumentWidth(w);svg.setDocumentHeight(h);svg.renderToCanvas(new Canvas(bitmap));artCache.put(key,bitmap);}catch(Exception ignored){}
        if(bitmap!=null)view.setImageBitmap(bitmap);else view.setImageResource(R.drawable.ic_logo);view.setContentDescription(game.title+" artwork");return view;
    }
    private boolean owned(NativeCatalog.Game g){return g.id.equals("kids")||readSet(OWN).contains(g.id);}
    private Set<String> readSet(String key){return new HashSet<>(prefs.getStringSet(key,Collections.emptySet()));}
    private void toggleSet(String key,String value,boolean add){Set<String> set=readSet(key);if(add)set.add(value);else set.remove(value);prefs.edit().putStringSet(key,set).apply();}
    private List<String> recent(){List<String> list=new ArrayList<>();try{JSONArray a=new JSONArray(prefs.getString(RECENT,"[]"));for(int i=0;i<a.length();i++){String id=a.optString(i);if(!list.contains(id)&&catalog.get(id)!=null)list.add(id);}}catch(Exception ignored){}return list;}
    private void markRecent(String id){List<String> list=recent();list.remove(id);list.add(0,id);prefs.edit().putString(RECENT,new JSONArray(list).toString()).apply();}

    private void renderSettings(){
        content.addView(text("Settings",29,WHITE,true));content.addView(text("Native app preferences, offline content and portable save files.",13,MUTED,false));spacer(content,13);
        if(BuildConfig.APPLICATION_ID.endsWith(".preview")){
            LinearLayout warning=section("Separate preview installation");warning.addView(text("This preview uses its own Android package and storage. Do not uninstall your existing game to switch versions; export its saves first.",13,"#FFD18A",false));
        }
        LinearLayout network=section("Game files & updates");
        liveSwitch=toggle(live?"Live • network enabled":"Offline • bundled games",live,on->setLive(on));network.addView(liveSwitch);
        sourceSwitch=toggle(githubSource?"GitHub source":"Vercel source",githubSource,on->setSource(on));sourceSwitch.setEnabled(!sync.isRunning());network.addView(sourceSwitch);
        syncStatus=text(syncMessage.isEmpty()?(live?"Online features enabled.":"Offline content is ready."):syncMessage,12,MUTED,false);network.addView(syncStatus);progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);network.addView(progress,new LinearLayout.LayoutParams(-1,dp(8)));updateSyncUi();
        network.addView(action("Check for updates",true,()->{if(!live)setLive(true);startSync();}));spacer(network,7);network.addView(text("Console "+catalog.version+" • "+(sync.installedVersion()==null?"APK-bundled content":"Verified local update "+sync.installedVersion()),12,WHITE,false));
        LinearLayout controls=section("Game display & native controls");
        controls.addView(text("Orientation",13,MUTED,true));controls.addView(chips(Arrays.asList("Auto","Landscape","Portrait"),prefs.getString("orientation","Auto"),value->{prefs.edit().putString("orientation",value).apply();render();}));
        controls.addView(toggle("Immersive fullscreen",prefs.getBoolean("fullscreen",true),v->prefs.edit().putBoolean("fullscreen",v).apply()));
        controls.addView(toggle("Keep screen awake while playing",prefs.getBoolean("keep_awake",true),v->prefs.edit().putBoolean("keep_awake",v).apply()));
        controls.addView(text("Each local game still has its own game controls. Android Back returns to the native details/library.",12,MUTED,false));
        LinearLayout saves=section("Save & load from Files");
        saves.addView(text("Game progress stays on this device. Open the local manager to export a portable JSON backup, or preview and restore a selected file. It never exports login credentials.",13,MUTED,false));spacer(saves,8);
        saves.addView(action("Open local save manager",true,()->openPage("save-manager.html",true)));spacer(saves,7);
        saves.addView(text("Backup destination: "+folderLabel(SAVE_FOLDER,"Ask me for each file"),12,WHITE,true));
        saves.addView(action("Choose a backup folder",false,()->chooseTree(TREE_SAVE)));if(uri(SAVE_FOLDER)!=null)saves.addView(action("Clear folder selection",false,()->clearFolder(SAVE_FOLDER)));
        LinearLayout cache=section("Reuse downloaded game files");
        cache.addView(text("Bundled files and verified internal files are reused automatically. Choose an optional portable cache folder to copy downloaded files and reuse matching SHA-256 content on later official updates. The app never runs a folder's own scripts.",13,MUTED,false));spacer(cache,7);
        cache.addView(text("Content cache: "+folderLabel(CACHE_FOLDER,"Internal verified cache only"),12,WHITE,true));
        cache.addView(action("Choose content-cache folder",false,()->chooseTree(TREE_CACHE)));if(uri(CACHE_FOLDER)!=null){cache.addView(action("Copy active downloaded cache",false,this::exportCache));cache.addView(action("Clear folder selection",false,()->clearFolder(CACHE_FOLDER)));}
        LinearLayout about=section("About");
        about.addView(text("Native launcher "+BuildConfig.VERSION_NAME,14,WHITE,true));
        about.addView(text("All original games are free. The local game engines run from verified app content, including when offline. Never uninstall an existing release to bypass a signing error.",13,MUTED,false));
        about.addView(action("Open full local web console",false,()->openPage("index.html",false)));spacer(about,7);
        about.addView(action("Android release notes",false,()->external(Uri.parse("https://github.com/fugthmanagement/Ureoelh-Console/releases/tag/apk-latest"))));
    }
    private LinearLayout section(String title){LinearLayout panel=card(CARD2,12);panel.setPadding(dp(14),dp(13),dp(14),dp(13));panel.addView(text(title,17,WHITE,true));spacer(panel,8);content.addView(panel,gap(13));return panel;}
    private interface BoolAction{void run(boolean value);}
    private Switch toggle(String label,boolean checked,BoolAction option){Switch s=new Switch(this);s.setText(label);s.setTextSize(14);s.setTextColor(c(WHITE));s.setPadding(0,dp(5),0,dp(5));s.setMinHeight(dp(52));s.setChecked(checked);s.setOnCheckedChangeListener((b,v)->option.run(v));return s;}
    private String folderLabel(String key,String fallback){Uri u=uri(key);if(u==null)return fallback;try{String path=DocumentsContract.getTreeDocumentId(u);int slash=path.lastIndexOf('/');if(slash>=0)return path.substring(slash+1);int colon=path.lastIndexOf(':');return colon>=0&&colon+1<path.length()?path.substring(colon+1):path;}catch(Exception ignored){}return "Previously selected folder (permission may need renewal)";}
    private Uri uri(String key){String s=prefs.getString(key,"");return s.isEmpty()?null:Uri.parse(s);}
    private void chooseTree(int request){if(request==TREE_CACHE&&sync.isRunning()){toast("Wait until the current update finishes.");return;}Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);pick.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);Uri chosen=uri(request==TREE_CACHE?CACHE_FOLDER:SAVE_FOLDER);if(Build.VERSION.SDK_INT>=26&&chosen!=null)pick.putExtra(DocumentsContract.EXTRA_INITIAL_URI,chosen);try{startActivityForResult(pick,request);}catch(Exception e){toast("Files picker unavailable");}}
    private void clearFolder(String key){if(key.equals(CACHE_FOLDER)&&sync.isRunning()){toast("Wait until the current update finishes.");return;}Uri old=uri(key);prefs.edit().remove(key).apply();Uri other=uri(key.equals(CACHE_FOLDER)?SAVE_FOLDER:CACHE_FOLDER);if(old!=null&&!old.equals(other))try{getContentResolver().releasePersistableUriPermission(old,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);}catch(Exception ignored){}if(key.equals(CACHE_FOLDER))sync=newSync();render();}
    private void exportCache(){Uri dir=uri(CACHE_FOLDER);if(dir==null||sync.isRunning()||busyFile){toast("Choose a folder and wait for current work.");return;}busyFile=true;toast("Copying verified downloaded files; the built-in APK is already local.");files.execute(()->{
        int count=0;String error="";SiteSnapshot pinned=store.pin();try{if(pinned==null)throw new IOException("Installed manifest unavailable");LocalContentCache cache=new LocalContentCache(getContentResolver(),dir);synchronized(store.syncLock){for(SiteSnapshot.Entry entry:pinned.files.values())if(store.hasObject(entry)&&cache.mirror(store,entry))count++;}}catch(Exception e){error=e.getMessage();}finally{store.unpin(pinned);}int saved=count;String issue=error;runOnUiThread(()->{busyFile=false;toast(issue.isEmpty()?saved+" verified cache files copied":saved+" copied; "+issue);});});}

    private SiteSync newSync(){Uri folder=uri(CACHE_FOLDER);return new SiteSync(store,githubSource?BuildConfig.GITHUB_RAW_SITE_URL:BuildConfig.VERCEL_SITE_URL,folder==null?null:new LocalContentCache(getContentResolver(),folder));}
    private void setLive(boolean value){if(value==live)return;live=value;prefs.edit().putBoolean("live",value).apply();applyNetwork();syncMessage=value?"Live enabled. Check for updates when needed.":sync.isRunning()?"Offline gameplay; current content sync finishing.":"Playing from local files.";render();}
    private void setSource(boolean value){if(sync.isRunning()){toast("Wait for the current update to finish.");render();return;}githubSource=value;prefs.edit().putBoolean("github_source",value).apply();sync=newSync();syncMessage="Source set to "+sourceName()+". Check for updates when needed.";render();}
    private String sourceName(){return githubSource?"GitHub":"Vercel";}
    private void applyNetwork(){web.getSettings().setBlockNetworkLoads(!live||backup);ServiceWorkerController.getInstance().getServiceWorkerWebSettings().setBlockNetworkLoads(!live||backup);if(topStatus!=null)topStatus.setText(live?"● LIVE":"● OFFLINE");}
    private void startSync(){if(sync.isRunning()||busyFile){toast("Wait for current file operation.");return;}syncMessage="Checking "+sourceName()+" for updates…"; syncProgress=true;syncDone=syncTotal=0;updateSyncUi();sync.start(new SiteSync.Listener(){
        @Override public void onProgress(int done,int total,String file){syncDone=done;syncTotal=total;syncMessage="Preparing "+done+" / "+total+" • "+file;updateSyncUi();}
        @Override public void onDone(int downloaded,int total,String version){syncProgress=false;syncMessage="Up to date • "+downloaded+" file(s) downloaded";artCache.evictAll();readCatalog();render();}
        @Override public void onError(String error){syncProgress=false;syncMessage="Update failed; previous local copy retained. "+error;updateSyncUi();}
    });}
    private void updateSyncUi(){if(syncStatus!=null)syncStatus.setText(syncMessage);if(sourceSwitch!=null)sourceSwitch.setEnabled(!sync.isRunning()&&!syncProgress);if(progress!=null){progress.setVisibility(syncProgress?View.VISIBLE:View.GONE);progress.setIndeterminate(syncTotal==0);if(syncTotal>0){progress.setMax(syncTotal);progress.setProgress(syncDone);}}}

    private void openPage(String path,boolean saving){if(playing||!SiteStore.isSafe(path.split("\\?",2)[0]))return;playing=true;backup=saving;returning=false;openPath=path;launchNonce=UUID.randomUUID().toString();if(saving)resolver.pinBundled();else resolver.pin();clearHistory=true;shell.setVisibility(View.GONE);webBar.setVisibility(saving?View.VISIBLE:View.GONE);webShell.setVisibility(View.VISIBLE);applyNetwork();web.onResume();web.loadUrl(BASE+path);
        if(!saving&&prefs.getBoolean("keep_awake",true))getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        String orientation=prefs.getString("orientation","Auto");setRequestedOrientation(saving?ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED:orientation.equals("Landscape")?ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:orientation.equals("Portrait")?ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT:ActivityInfo.SCREEN_ORIENTATION_FULL_USER);applyImmersive();web.requestFocus();}
    private void returnToShell(boolean settings){if(!playing||returning)return;returning=true;boolean isBackup=backup||"index.html".equals(openPath);if(isBackup&&sameOrigin(web.getUrl())){web.evaluateJavascript("JSON.stringify({owned:localStorage.getItem('ureoelh-library-v1'),favorites:localStorage.getItem('ureoelh-launcher-favorites-v1'),native:localStorage.getItem('ureoelh-native-launcher-v1')})",value->{if(returning){mergeLauncher(value);finishReturn(settings);}});new Handler(getMainLooper()).postDelayed(()->{if(returning)finishReturn(settings);},1200);}else finishReturn(settings);}
    private void finishReturn(boolean settings){stopCityVoice();cityVoiceNonce="";returning=false;playing=false;backup=false;openPath="";web.loadUrl("about:blank");resolver.unpin();webShell.setVisibility(View.GONE);shell.setVisibility(View.VISIBLE);getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);applyImmersive();applyNetwork();if(settings){tab="settings";detailId=null;scopeScroll=0;}render();}
    private void applyImmersive(){getWindow().getDecorView().setSystemUiVisibility(playing&&!backup&&prefs.getBoolean("fullscreen",true)?View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION:View.SYSTEM_UI_FLAG_VISIBLE);}
    @Override public void onWindowFocusChanged(boolean has){super.onWindowFocusChanged(has);if(has)applyImmersive();}
    private static boolean sameOrigin(String raw){if(raw==null)return false;Uri u=Uri.parse(raw);return "https".equals(u.getScheme())&&SiteResolver.HOST.equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
    private boolean isSavePage(){return playing&&backup&&sameOrigin(web.getUrl())&&"/save-manager.html".equals(Uri.parse(web.getUrl()).getPath())&&!returning;}
    private boolean isCityVoicePage(){return cityVoiceForeground&&playing&&!backup&&!returning&&sameOrigin(web.getUrl())&&"/city.html".equals(Uri.parse(web.getUrl()).getPath());}
    private void stopCityVoice(){if(cityVoice!=null)cityVoice.stop(null);}
    private static float voiceNumber(String value,float min,float max,float fallback){try{float n=Float.parseFloat(value);return Float.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;}catch(Exception ignored){return fallback;}}
    private void cityVoiceResult(String nonce,String id,String status){if(!isCityVoicePage()||!cityVoiceNonce.equals(nonce))return;web.evaluateJavascript("(function(){if(typeof window.__ureoelhCityVoiceResult==='function')window.__ureoelhCityVoiceResult("+JSONObject.quote(id)+","+JSONObject.quote(status)+");})()",null);}
    private void handleCityVoice(Uri u){
        String id=u.getQueryParameter("id"),nonce=u.getQueryParameter("nonce");
        if(id==null||!id.matches("voice-[0-9]{1,10}")||nonce==null||!cityVoiceNonce.equals(nonce))return;
        if("stop".equals(u.getHost())){if(cityVoice!=null)cityVoice.stop(id);return;}
        if(!"speak".equals(u.getHost())||u.toString().length()>8500)return;
        String text=u.getQueryParameter("text");if(text==null||text.trim().isEmpty()||text.length()>600){cityVoiceResult(nonce,id,"unavailable");return;}
        long seed=0;try{seed=Long.parseLong(u.getQueryParameter("seed"));}catch(Exception ignored){}
        if(seed<0||seed>4294967295L)seed=0;
        if(cityVoice==null)cityVoice=new LocalCityVoice(this);
        cityVoice.speak(id,text,seed,voiceNumber(u.getQueryParameter("pitch"),.75f,1.25f,1f),voiceNumber(u.getQueryParameter("rate"),.85f,1.2f,1f),voiceNumber(u.getQueryParameter("volume"),0f,1f,0f),(token,status)->cityVoiceResult(nonce,token,status));
    }
    private void installCityVoice(){
        if(!isCityVoicePage()||cityVoiceNonce.isEmpty())return;
        // Scoped, nonce-bound main-frame custom navigation; no JavascriptInterface,
        // no callable native capabilities on other local pages or external origins.
        String nonce=JSONObject.quote(cityVoiceNonce);
        web.evaluateJavascript("(function(){var k="+nonce+";function url(action,params){var s='ureoelh-city-voice://'+action+'?nonce='+encodeURIComponent(k);for(var p in params)s+='&'+p+'='+encodeURIComponent(params[p]);location.href=s;}window.UreoelhCityVoice=Object.freeze({speak:function(id,text,seed,pitch,rate,volume){url('speak',{id:id,text:text,seed:seed,pitch:pitch,rate:rate,volume:volume});},stop:function(id){url('stop',{id:id});}});})()",null);
    }
    private void setupWeb(){
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setDatabaseEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setSupportMultipleWindows(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return resolver.resolve(r);}
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                Uri u=r.getUrl();if("ureoelh-city-voice".equals(u.getScheme())){if(r.isForMainFrame()&&isCityVoicePage()&&cityVoiceNonce.equals(u.getQueryParameter("nonce")))handleCityVoice(u);return true;}if("ureoelh-native".equals(u.getScheme())){
                    if(r.isForMainFrame()&&isSavePage()&&launchNonce.equals(u.getQueryParameter("nonce"))){if("export".equals(u.getHost()))requestExport();else if("import".equals(u.getHost()))requestImport();}
                    return true;
                }
                if(sameOrigin(u.toString()))return false;
                if(r.isForMainFrame()&&r.hasGesture()&&"https".equals(u.getScheme()))external(u);
                return true;
            }
            @Override public void onPageStarted(WebView v,String url,Bitmap favicon){stopCityVoice();cityVoiceNonce=sameOrigin(url)&&"/city.html".equals(Uri.parse(url).getPath())?UUID.randomUUID().toString():"";}
            @Override public void onPageFinished(WebView v,String url){if(isCityVoicePage())installCityVoice();if(clearHistory&&sameOrigin(url)){v.clearHistory();clearHistory=false;}if(isSavePage()){
                // No JavascriptInterface: only a nonce-bound main-frame navigation on this bundled save utility.
                String nonce=JSONObject.quote(launchNonce);v.evaluateJavascript("(function(){var k="+nonce+";window.UreoelhNative={requestExport:function(){location.href='ureoelh-native://export?nonce='+k;},requestImport:function(){location.href='ureoelh-native://import?nonce='+k;}};})()",null);writeLauncherToWeb();
            }}
        });
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient(){@Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest req){return resolver.resolve(req);}});
    }
    private void writeLauncherToWeb(){if(!isSavePage())return;try{JSONObject metadata=new JSONObject().put("owned",new JSONArray(readSet(OWN))).put("favorites",new JSONArray(readSet(FAVORITE))).put("recent",new JSONArray(recent()));web.evaluateJavascript("(function(){var n="+metadata.toString()+";function m(k,v){var a=[];try{a=JSON.parse(localStorage.getItem(k)||'[]');if(!Array.isArray(a))a=[];}catch(e){}localStorage.setItem(k,JSON.stringify(Array.from(new Set(a.concat(v)))));}m('ureoelh-library-v1',n.owned);m('ureoelh-launcher-favorites-v1',n.favorites);localStorage.setItem('ureoelh-native-launcher-v1',JSON.stringify(n));})()",null);}catch(Exception ignored){}}
    private void mergeLauncher(String result){try{Object decoded=new JSONTokener(result).nextValue();if(!(decoded instanceof String))return;JSONObject data=new JSONObject((String)decoded);JSONArray ow=new JSONArray(data.optString("owned","[]")), fa=new JSONArray(data.optString("favorites","[]"));Set<String> owned=readSet(OWN),favorites=readSet(FAVORITE);mergeIds(owned,ow);mergeIds(favorites,fa);List<String> recent=recent();JSONObject nat=null;try{nat=new JSONObject(data.optString("native","{}"));}catch(Exception ignored){}if(nat!=null){mergeIds(owned,nat.optJSONArray("owned"));mergeIds(favorites,nat.optJSONArray("favorites"));Set<String> ordered=new LinkedHashSet<>(recent);mergeIds(ordered,nat.optJSONArray("recent"));recent=new ArrayList<>(ordered);}prefs.edit().putStringSet(OWN,owned).putStringSet(FAVORITE,favorites).putString(RECENT,new JSONArray(recent).toString()).apply();}catch(Exception ignored){}}
    private void mergeIds(Set<String> out,JSONArray list){if(list!=null)for(int i=0;i<Math.min(list.length(),100);i++){String id=list.optString(i);if(catalog.get(id)!=null)out.add(id);}}
    private static final int JS_CHUNK=48*1024;
    private String jsString(String encoded)throws Exception {Object decoded=new JSONTokener(encoded==null?"null":encoded).nextValue();if(!(decoded instanceof String))throw new IOException("Save manager not ready");return (String)decoded;}
    private void clearJsBuffer(String name){if(isSavePage())web.evaluateJavascript("delete window."+name,null);}
    private void exportError(Exception error){clearJsBuffer("__nativeSaveExport");pendingWrite=null;busyFile=false;toast("Export unavailable: "+error.getMessage());}
    private void requestExport(){
        if(!isSavePage()||busyFile){toast("Open the local save manager and wait for it to load.");return;}
        busyFile=true;
        web.evaluateJavascript("(function(){var m=window.UREOELH_SAVE_MANAGER;if(!m)return -1;window.__nativeSaveExport=m.exportJson();return typeof window.__nativeSaveExport==='string'?window.__nativeSaveExport.length:-1;})()",value->{
            if(!isSavePage()){busyFile=false;return;}
            try{int size=Integer.parseInt(value);if(size<0||size>MAX_SAVE_BYTES)throw new IOException("Save manager not ready or backup is too large");readExportChunk(size,0,new StringBuilder(size));}catch(Exception error){exportError(error);}
        });
    }
    private void readExportChunk(int size,int offset,StringBuilder out){
        if(!isSavePage()){busyFile=false;return;}
        if(offset>=size){clearJsBuffer("__nativeSaveExport");try{String json=out.toString();validateEnvelope(json);pendingWrite=json;Uri folder=uri(SAVE_FOLDER);if(folder!=null)files.execute(()->writeFolder(folder,json));else{Intent create=new Intent(Intent.ACTION_CREATE_DOCUMENT);create.addCategory(Intent.CATEGORY_OPENABLE);create.setType("application/json");create.putExtra(Intent.EXTRA_TITLE,backupName());startActivityForResult(create,FILE_SAVE);}}catch(Exception error){exportError(error);}return;}
        int end=Math.min(offset+JS_CHUNK,size);
        web.evaluateJavascript("(function(){var s=window.__nativeSaveExport,e="+end+";if(e<s.length&&s.charCodeAt(e-1)>=0xD800&&s.charCodeAt(e-1)<=0xDBFF)e--;return s.slice("+offset+",e);})()",encoded->{try{String chunk=jsString(encoded);int n=chunk.length();if(n<=0||n>end-offset||n<end-offset-1)throw new IOException("Incomplete save export");out.append(chunk);readExportChunk(size,offset+n,out);}catch(Exception error){exportError(error);}});
    }
    private void stageImportChunk(String json,int offset){
        if(!isSavePage()){busyFile=false;toast("Reopen the local save manager to restore.");return;}
        if(offset>=json.length()){
            web.evaluateJavascript("(function(){try{return window.UREOELH_SAVE_MANAGER.stageImport(window.__nativeSaveImport.join(''));}finally{delete window.__nativeSaveImport;}})()",ignored->{busyFile=false;});
            return;
        }
        int end=Math.min(offset+JS_CHUNK,json.length());if(end<json.length()&&Character.isHighSurrogate(json.charAt(end-1)))end--;
        final int next=end;
        web.evaluateJavascript("window.__nativeSaveImport.push("+JSONObject.quote(json.substring(offset,next))+")",ignored->stageImportChunk(json,next));
    }
    private void requestImport(){if(!isSavePage()||busyFile){toast("Open the save manager and wait for it to load.");return;}Intent open=new Intent(Intent.ACTION_OPEN_DOCUMENT);open.addCategory(Intent.CATEGORY_OPENABLE);open.setType("*/*");open.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});open.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);Uri folder=uri(SAVE_FOLDER);if(Build.VERSION.SDK_INT>=26&&folder!=null)open.putExtra(DocumentsContract.EXTRA_INITIAL_URI,folder);try{busyFile=true;startActivityForResult(open,FILE_OPEN);}catch(Exception e){busyFile=false;toast("Files picker unavailable");}}
    private String backupName(){return "Ureoelh-Saves-"+new SimpleDateFormat("yyyyMMdd-HHmmss-SSS",Locale.US).format(new Date())+".json";}
    private void validateEnvelope(String json)throws Exception{if(json==null||json.getBytes(StandardCharsets.UTF_8).length>MAX_SAVE_BYTES)throw new IOException("Backup exceeds 16 MiB");JSONObject o=new JSONObject(json);JSONObject entries=o.optJSONObject("entries");if(!"ureoelh-saves-v1".equals(o.optString("format"))||o.optInt("version")!=1||entries==null)throw new IOException("Not a Ureoelh save backup");if(entries.length()>512)throw new IOException("Too many save entries");Iterator<String> keys=entries.keys();while(keys.hasNext()){String key=keys.next();Object value=entries.get(key);if(!(value instanceof String)||((String)value).getBytes(StandardCharsets.UTF_8).length>6*1024*1024)throw new IOException("Invalid or oversized save entry");}}
    private void writeFolder(Uri folder,String json){String error="";Uri created=null;try{Uri root=DocumentsContract.buildDocumentUriUsingTree(folder,DocumentsContract.getTreeDocumentId(folder));created=DocumentsContract.createDocument(getContentResolver(),root,"application/json",backupName());if(created==null)throw new IOException("Could not create file");writeUri(created,json);}catch(Exception e){error=e.getMessage();if(created!=null)try{DocumentsContract.deleteDocument(getContentResolver(),created);}catch(Exception ignored){}}String issue=error;runOnUiThread(()->{busyFile=false;pendingWrite=null;toast(issue.isEmpty()?"Backup saved to selected folder":"Export failed: "+issue);});}
    private void writeUri(Uri dest,String json)throws IOException{try(OutputStream out=getContentResolver().openOutputStream(dest,"w")){if(out==null)throw new IOException("Cannot write selected file");out.write(json.getBytes(StandardCharsets.UTF_8));}}
    private String readFile(Uri from)throws IOException{try(InputStream in=getContentResolver().openInputStream(from)){if(in==null)throw new IOException("Cannot open selected file");ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[16384];int n;while((n=in.read(b))!=-1){if(n>MAX_SAVE_BYTES-out.size())throw new IOException("Backup exceeds 16 MiB");out.write(b,0,n);}return new String(out.toByteArray(),StandardCharsets.UTF_8);}}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(result!=RESULT_OK||data==null||data.getData()==null){if(request==FILE_OPEN||request==FILE_SAVE){busyFile=false;pendingWrite=null;}return;}Uri chosen=data.getData();
        if(request==TREE_SAVE||request==TREE_CACHE){try{int flags=data.getFlags()&(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);getContentResolver().takePersistableUriPermission(chosen,flags);if((flags&Intent.FLAG_GRANT_WRITE_URI_PERMISSION)==0)throw new IOException("Select a writable folder");String key=request==TREE_SAVE?SAVE_FOLDER:CACHE_FOLDER;Uri old=uri(key);prefs.edit().putString(key,chosen.toString()).apply();Uri other=uri(key.equals(CACHE_FOLDER)?SAVE_FOLDER:CACHE_FOLDER);if(old!=null&&!old.equals(chosen)&&!old.equals(other))try{getContentResolver().releasePersistableUriPermission(old,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);}catch(Exception ignored){}if(request==TREE_CACHE)sync=newSync();render();toast("Folder selected");}catch(Exception e){toast("Folder permission unavailable: "+e.getMessage());}return;}
        if(request==FILE_SAVE){String json=pendingWrite;pendingWrite=null;if(json==null){busyFile=false;toast("Export expired; open save manager and retry.");return;}files.execute(()->{String issue="";try{writeUri(chosen,json);}catch(Exception e){issue=e.getMessage();}String error=issue;runOnUiThread(()->{busyFile=false;toast(error.isEmpty()?"Backup exported":"Export failed: "+error);});});}
        else if(request==FILE_OPEN){files.execute(()->{try{String json=readFile(chosen);validateEnvelope(json);runOnUiThread(()->{if(!isSavePage()){busyFile=false;toast("Reopen the local save manager to restore.");return;}web.evaluateJavascript("window.__nativeSaveImport=[];!!window.UREOELH_SAVE_MANAGER",ready->{if("true".equals(ready))stageImportChunk(json,0);else{busyFile=false;toast("Save manager is not ready. Try again.");}});});}catch(Exception e){String msg=e.getMessage();runOnUiThread(()->{busyFile=false;toast("File rejected: "+msg);});}});}
    }
    private void external(Uri uri){try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(Exception ignored){toast("No app can open this link");}}
    @Override public void onBackPressed(){if(playing){if(!backup&&web.canGoBack())web.goBack();else returnToShell(backup);}else if(detailId!=null){detailId=null;render();}else if(!tab.equals("store"))navigate("store");else super.onBackPressed();}
    @Override protected void onPause(){cityVoiceForeground=false;stopCityVoice();super.onPause();if(web!=null)web.onPause();}
    @Override protected void onResume(){super.onResume();cityVoiceForeground=true;if(web!=null){web.onResume();if(isCityVoicePage())installCityVoice();}}
    @Override protected void onDestroy(){cityVoiceForeground=false;if(cityVoice!=null)cityVoice.destroy();if(resolver!=null)resolver.unpin();if(web!=null)web.destroy();files.shutdown();super.onDestroy();}

    private void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private LinearLayout column(){LinearLayout v=new LinearLayout(this);v.setOrientation(LinearLayout.VERTICAL);return v;}
    private LinearLayout row(){return new LinearLayout(this);}
    private LinearLayout card(String shade,int radius){LinearLayout v=column();v.setBackground(box(shade,radius));v.setClipToOutline(true);return v;}
    private TextView text(String value,int size,String color,boolean bold){TextView t=new TextView(this);t.setText(value);t.setTextSize(TypedValue.COMPLEX_UNIT_SP,size);t.setTextColor(c(color));if(bold)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);t.setLineSpacing(dp(1),1);return t;}
    private TextView action(String title,boolean primary,Runnable run){TextView b=text(title,14,primary?BG:WHITE,true);b.setGravity(Gravity.CENTER);b.setPadding(dp(12),dp(6),dp(12),dp(6));b.setMinHeight(dp(44));b.setBackground(box(primary?BLUE:CARD,9));b.setClickable(true);b.setFocusable(true);b.setOnClickListener(v->run.run());return b;}
    private GradientDrawable box(String color,int round){GradientDrawable g=new GradientDrawable();g.setColor(c(color));g.setCornerRadius(dp(round));return g;}
    private LinearLayout.LayoutParams gap(int top){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=dp(top);return p;}
    private void spacer(LinearLayout l,int h){l.addView(new View(this),new LinearLayout.LayoutParams(1,dp(h)));}
    private int dp(int v){return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP,v,getResources().getDisplayMetrics()));}
    private static int c(String s){return Color.parseColor(s);}
    private static String cap(String s){return s.substring(0,1).toUpperCase(Locale.ROOT)+s.substring(1);}
}
