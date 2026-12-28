/* Vector Strike: the Guardian Dog loads, follows the player, and bites infected that come near. Run: node tests/vector-dog.cjs */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.join(__dirname,'..','public'),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.glb':'model/gltf-binary','.webmanifest':'application/json'};
const serve=()=>new Promise(r=>{const s=http.createServer((q,res)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(0,()=>r(s))});
(async()=>{const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
  await page.goto(`http://127.0.0.1:${port}/vector3d.html?debug`,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__vs,null,{timeout:30000});
  await page.evaluate(()=>{const sel=document.getElementById('mode');sel.value='Frontline';sel.dispatchEvent(new Event('change'));document.getElementById('deploy').click()});
  await page.waitForFunction(()=>window.__vs.stage==='match',null,{timeout:30000});
  await page.evaluate(()=>{window.__vs.snd?.skip();window.__vs.update(.05);window.__vs.snd?.skip()});
  await page.waitForFunction(()=>{window.__vs.update(.05);return window.__vs.DOG.ready},null,{timeout:60000});
  const r=await page.evaluate(()=>{const v=window.__vs,D=v.DOG,p=v.p;p.alive=true;for(let i=0;i<40;i++)v.update(.05);
   const near=D.actor.pos.distanceTo(p.pos);
   // the dog comes to the player from far away
   D.actor.pos.set(p.pos.x+30,p.pos.y,p.pos.z);const far=D.actor.pos.distanceTo(p.pos);for(let i=0;i<200;i++)v.update(.05);const back=D.actor.pos.distanceTo(p.pos);
   // and bites an enemy that gets close
   const e=v.bots.find(b=>b.team!==p.team&&b.alive);e.pos.set(p.pos.x+6,p.pos.y,p.pos.z+2);e.g.position.copy(e.pos);e.hp=100;e.armor=0;e.target=null;const hp0=e.hp;
   for(let i=0;i<120;i++){e.pos.set(p.pos.x+6,p.pos.y,p.pos.z+2);v.update(.05)}
   return {near,far,back,hp0,hp:e.hp,kills:D.actor.kills}});
  console.log(JSON.stringify(r));assert.ok(r.near<8,'dog stays near player');assert.ok(r.back<r.far*.5,'dog runs back to the player');assert.ok(r.hp<r.hp0,'dog bit the enemy');
  assert.deepEqual(errors,[],'page errors');console.log('PASS vector-dog');
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
