// Regenerates per-game entries in public/patch.json from git history.
// Run: node tools/patch-notes.cjs   (keeps the hand-written "patch"/"notes" for the console)
const {execSync}=require('child_process'),fs=require('fs');
const files={murim:['murim*.js','murim.html','murim.css','genesis*.js'],fps:['vector3d.js','vector3d.html','vector3d.css','vector-models'],circuit:['games.js'],snake:['games.js'],soccer:['sports*.js','sports.html'],hoops:['sports*.js'],football:['sports*.js'],tennis:['sports*.js'],rpg:['world-rpg.js'],rush:['tycoon.js'],blocks:['casual.js'],match:['casual.js']};
const p=JSON.parse(fs.readFileSync('public/patch.json','utf8')),git=a=>execSync('git '+a,{encoding:'utf8'}).trim();
p.games={};
for(const [id,f] of Object.entries(files)){const spec=f.map(x=>`'public/${x}'`).join(' ');
 const log=git(`log --format=%aI%x09%s -- ${spec}`).split('\n').filter(Boolean).map(l=>l.split('\t'));
 if(!log.length)continue;
 p.games[id]={version:log.length,updated:log[0][0],notes:log.slice(0,4).map(l=>l[1].replace(/\s*\(#\d+\)$/,'').slice(0,160))}}
fs.writeFileSync('public/patch.json',JSON.stringify(p,null,2)+'\n');console.log(Object.entries(p.games).map(([k,v])=>k+' v'+v.version+' '+v.updated).join('\n'));
