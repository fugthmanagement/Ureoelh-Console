/* Existing Android previews update from the manifest rather than downloading another APK. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../public'),manifest=JSON.parse(fs.readFileSync(path.join(root,'offline-manifest.json')));
const files=new Map(manifest.files.map(x=>[x.path,x]));
const glb=fs.readFileSync(path.join(root,'vector-glb-weapons.js'),'utf8');
const paths=[...new Set([...glb.matchAll(/'([\w-]+\.glb)'/g)].map(m=>'assets/models/guns/'+m[1]))];
assert.ok(paths.length>=21);
for(const f of paths){assert(files.has(f),f+' missing from Android offline update');assert(fs.existsSync(path.join(root,f)),f+' missing from repository');}
const assets=['vector-weapon-feel.js','vector-ai.js','vector3d.html','vector3d.js','vector-guns.js','vector-environment.js','vector3d-lobby.js'];
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
for(const f of assets){assert(files.has(f),f+' missing from Android manifest');assert(sw.includes('./'+f),f+' missing from service-worker precache');}
console.log('PASS Vector Strike offline assets: '+paths.length+' committed models, '+assets.length+' core modules');
