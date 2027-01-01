#!/usr/bin/env node
// Writes public/offline-manifest.json: every shipped file with its size and SHA-256.
// The Android app compares this against its local copy and downloads only what changed.
// Usage: node tools/make-offline-manifest.js [publicDir]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'public'));
// Union of the City and Vector Strike committed game-art packs. Include
// every playable Vector variant so the native content updater can load them offline.
const GAME_WEAPONS = new Set(['pistol.glb','pistol-2.glb','pistol-3.glb','pistol-4.glb','revolver.glb','revolver-2.glb','revolver-3.glb','assault-rifle.glb','assault-rifle-2.glb','assault-rifle-3.glb','bullpup.glb','sniper-rifle.glb','sniper-rifle-2.glb','sniper-rifle-3.glb','sniper-rifle-4.glb','submachine-gun.glb','submachine-gun-2.glb','shotgun.glb','shotgun-2.glb','shotgun-sawed-off.glb','shotgun-short-stock.glb']);
const SKIP_FILES = new Set(['offline-manifest.json', '.DS_Store', 'Thumbs.db']);

function walk(dir, base, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const abs = path.join(dir, ent.name);
    const rel = path.posix.join(base, ent.name);
    if (/^assets\/models\/(women|farm|fish|survival)$/.test(rel)) continue; // library only: not used in a game yet
    if (rel.startsWith('assets/models/guns/') && !GAME_WEAPONS.has(ent.name)) continue; // shipped game art only
    if (ent.isDirectory()) walk(abs, rel, out);
    else if (ent.isFile() && !SKIP_FILES.has(ent.name)) out.push({ abs, rel });
  }
  return out;
}

// Build the Android home catalog from the same game registration modules as the web.
try {
  const vm = require('node:vm');
  const context = vm.createContext({window: {}});
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].map(m=>m[1].split('?')[0]);
  const catalogModules = new Set(['games.js','tycoon.js','casual.js','advanced-games.js','world-rpg.js','harvest-empire.js','vector-operations.js','modern-arcade.js','city-breakout.js']);
  for (const file of scripts.filter(x=>catalogModules.has(x))) {
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file,timeout:2000});
  }
  const catalog = context.window.Ureoelh?.catalog;
  if (!Array.isArray(catalog) || catalog.length < 20) throw Error('Web catalog incomplete');
  const games = [...new Map(catalog.map(g=>[g.id,g])).values()].map(({id,title,genre,color,description}) => ({id,title,genre,color,description}));
  fs.writeFileSync(path.join(root,'games.json'),JSON.stringify(games,null,1)+'\n');
} catch (e) {
  console.error('games.json not generated: '+e.message);
  process.exit(1);
}

const entries = walk(root, '', []).sort((a, b) => (a.rel < b.rel ? -1 : 1));
const files = entries.map(({ abs, rel }) => {
  const buf = fs.readFileSync(abs);
  return { path: rel, size: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
});

// Version = patch number plus a digest of every file hash, so any content change makes a new version.
let patch = 'dev';
try { patch = JSON.parse(fs.readFileSync(path.join(root, 'patch.json'), 'utf8')).patch || patch; } catch (e) {}
const digest = crypto.createHash('sha256').update(files.map(f => f.path + f.sha256).join('\n')).digest('hex');
const manifest = {
  version: `${patch}+${digest.slice(0, 12)}`,
  count: files.length,
  bytes: files.reduce((n, f) => n + f.size, 0),
  files,
};
fs.writeFileSync(path.join(root, 'offline-manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`offline-manifest: ${files.length} files, ${(manifest.bytes / 1048576).toFixed(1)} MB, version ${manifest.version}`);
