package com.ureoelh.starland;

import android.content.Context;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Where the game files live. Lookup order for every path:
 *   1. the downloaded copy in filesDir/site/files (written by SiteSync),
 *   2. the copy bundled inside the APK (assets/site, written by the build).
 * So the app works offline from the first launch, and a sync only has to fetch what changed.
 */
public final class SiteStore {
    private final Context appContext;
    private final File root;     // filesDir/site
    private final File files;    // filesDir/site/files

    public SiteStore(Context context) {
        this.appContext = context.getApplicationContext();
        this.root = new File(context.getFilesDir(), "site");
        this.files = new File(root, "files");
        files.mkdirs();
    }

    public File downloadedFile(String relPath) {
        return new File(files, relPath);
    }

    public File manifestFile() {
        return new File(root, "installed-manifest.json");
    }

    public InputStream open(String relPath) throws IOException {
        File f = downloadedFile(relPath);
        if (f.isFile()) return new FileInputStream(f);
        return appContext.getAssets().open("site/" + relPath);
    }

    /** True only for safe relative paths: no empty segments, no "..", no absolute paths. */
    public static boolean isSafe(String relPath) {
        if (relPath == null || relPath.isEmpty() || relPath.startsWith("/")) return false;
        for (String seg : relPath.split("/", -1)) {
            if (seg.isEmpty() || seg.equals("..") || seg.equals(".")) return false;
        }
        return true;
    }
}
