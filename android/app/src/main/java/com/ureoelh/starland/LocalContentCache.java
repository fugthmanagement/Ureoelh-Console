package com.ureoelh.starland;

import android.content.ContentResolver;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** Optional user-selected SAF folder. Only official-manifest hash-matched bytes enter the game store. */
final class LocalContentCache {
    private final ContentResolver resolver;
    private final Uri tree;
    private Map<String,Uri> documents;

    LocalContentCache(ContentResolver resolver, Uri tree) { this.resolver=resolver; this.tree=tree; }

    private Uri parent() { return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree)); }
    private Map<String,Uri> list() throws IOException {
        if (documents != null) return documents;
        Map<String,Uri> found = new HashMap<>();
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        try (Cursor c = resolver.query(children,new String[]{Document.COLUMN_DISPLAY_NAME,Document.COLUMN_DOCUMENT_ID,Document.COLUMN_MIME_TYPE},null,null,null)) {
            if (c == null) throw new IOException("Could not access cache folder");
            while (c.moveToNext()) {
                String name=c.getString(0), id=c.getString(1), mime=c.getString(2);
                if (name != null && name.matches("[a-f0-9]{64}\\.blob") && id != null && !Document.MIME_TYPE_DIR.equals(mime))
                    found.put(name, DocumentsContract.buildDocumentUriUsingTree(tree,id));
            }
        } catch (RuntimeException ex) { throw new IOException("Cache folder permission unavailable", ex); }
        documents=found;
        return found;
    }

    /** The manifest is always from the official sync source, never from the chosen folder. */
    boolean reuse(SiteStore store, SiteSnapshot.Entry entry) {
        try {
            Uri doc=list().get(entry.sha256+".blob");
            if (doc==null) return false;
            try(InputStream in=resolver.openInputStream(doc)) {
                if(in==null)return false;
                store.stage(in,entry); // exact size + SHA-256 before activation
                return true;
            }
        } catch(Exception e) { return false; }
    }

    /** Writes only a new hash-named document; never overwrites unknown user files. */
    boolean mirror(SiteStore store, SiteSnapshot.Entry entry) throws IOException {
        Uri created=null;
        try {
            String name=entry.sha256+".blob";
            if(list().containsKey(name))return false;
            created=DocumentsContract.createDocument(resolver,parent(),"application/octet-stream",name);
            if(created==null)throw new IOException("Could not create cache file");
            try(InputStream in=store.openObject(entry); OutputStream out=resolver.openOutputStream(created,"w")) {
                if(out==null)throw new IOException("Could not write cache file");
                SiteSnapshot.copyVerified(in,out,entry);
            }
            documents.put(name,created);
            return true;
        } catch(Exception e) {
            if(created!=null)try{DocumentsContract.deleteDocument(resolver,created);}catch(Exception ignored){}
            if(e instanceof IOException)throw (IOException)e;
            throw new IOException("Cache folder unavailable",e);
        }
    }
}
