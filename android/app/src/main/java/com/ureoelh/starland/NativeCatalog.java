package com.ureoelh.starland;

import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** One validated native catalog parsed from the same bundled catalog/release as the website. */
final class NativeCatalog {
    final List<Game> games = new ArrayList<>();
    String version = "Bundled";
    String updated = "";

    static final class Game {
        final String id, title, genre, color, description, path;
        final List<String> notes = new ArrayList<>();
        String version = "", updated = "", summary = "", controls = "";
        final List<String> highlights = new ArrayList<>();
        Game(JSONObject data) throws Exception {
            id = data.getString("id");
            if (!id.matches("[a-z0-9_-]{1,48}")) throw new IllegalArgumentException("Invalid game ID");
            title = data.getString("title");
            genre = data.optString("genre", "Game");
            String accent = data.optString("color", "#55BFF7");
            color = accent.matches("#[0-9a-fA-F]{6}") ? accent : "#55BFF7";
            description = data.optString("description", "An original Ureoelh game.");
            path = gamePath(id);
        }
        private static String gamePath(String id) {
            switch (id) {
                case "murim": case "qicube": case "kids": return id + ".html";
                case "citybreakout": return "city.html";
                case "fps": return "vector3d.html";
                case "soccer": case "hoops": case "football": case "tennis": return "sports.html?game=" + id;
                default: return "play.html?game=" + Uri.encode(id);
            }
        }
    }

    static NativeCatalog read(SiteStore store) throws Exception {
        NativeCatalog result = new NativeCatalog();
        // Hold one release while reading game descriptions and patch notes together.
        SiteSnapshot snapshot = store.pin();
        try {
            JSONObject patch = new JSONObject();
            try (InputStream in = store.open("patch.json", snapshot)) {
                patch = new JSONObject(SiteStore.readText(in));
            } catch (Exception ignored) {}
            result.version = patch.optString("patch", "Bundled");
            result.updated = patch.optString("updated", "");
            JSONObject perGame = patch.optJSONObject("games");
            Set<String> seen = new LinkedHashSet<>();
            try (InputStream in = store.open("games.json", snapshot)) {
                JSONArray games = new JSONArray(SiteStore.readText(in));
                for (int i = 0; i < games.length(); i++) {
                    Game game = new Game(games.getJSONObject(i));
                    if (seen.add(game.id)) result.games.add(game);
                }
            }
            if (seen.add("kids")) result.games.add(new Game(new JSONObject().put("id", "kids")
                    .put("title", "Little Explorers").put("genre", "Kids").put("color", "#ffdb9d")
                    .put("description", "Toddler-friendly games and activities.")));
            if (perGame != null) for (Game game : result.games) {
                JSONObject info = perGame.optJSONObject(game.id);
                if (info == null) continue;
                game.version = info.optString("version", "");
                game.updated = info.optString("updated", "");
                JSONArray notes = info.optJSONArray("notes");
                if (notes != null) for (int i = 0; i < Math.min(80, notes.length()); i++) {
                    String note = notes.optString(i, "").trim();
                    if (!note.isEmpty()) game.notes.add(note);
                }
            }
            try (InputStream in=store.open("launcher-info.json", snapshot)) {
                JSONObject info=new JSONObject(SiteStore.readText(in));
                for(Game game:result.games){JSONObject d=info.optJSONObject(game.id);if(d==null)continue;game.summary=d.optString("summary","");game.controls=d.optString("controls","");JSONArray lines=d.optJSONArray("highlights");if(lines!=null)for(int i=0;i<Math.min(12,lines.length());i++){String s=lines.optString(i,"").trim();if(!s.isEmpty())game.highlights.add(s);}}
            } catch(Exception ignored) { /* The catalog is useful even without enhanced details. */ }
            return result;
        } finally { store.unpin(snapshot); }
    }

    Game get(String id) {
        if (id != null) for (Game game : games) if (id.equals(game.id)) return game;
        return null;
    }
}
