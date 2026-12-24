/* NPC feuds: the world keeps moving and fighting, including while the player is a soul. Run: node tests/murim-aggro.cjs */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve,root}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),port=server.address().port;
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:require('node:path').join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
  await page.goto('http://127.0.0.1:'+port+'/murim.html',{waitUntil:'load'});
  await page.waitForFunction(()=>window.__starlandState,null,{timeout:45000});
  if(!await page.evaluate(()=>!!window.__starlandState()))await page.evaluate(()=>document.getElementById('start').click());
  await page.waitForFunction(()=>window.__starlandState()?.npcs?.[0]?.genesis,null,{timeout:45000});
  // Drive the NPC simulation directly so the check does not depend on frame rate
  const out=await page.evaluate(TICKS=>{const s=window.__starlandState();s.soul=true;
   const G=Genesis.open('starland',s);const before=s.npcs.filter(MurimCore.living).map(n=>({id:n.id,x:n.x,z:n.z}));
   let fights=0;const seen=new Set();
   for(let i=0;i<+TICKS;i++){G.tick(.1);if(i%10===0)for(const n of s.npcs)if(MurimCore.living(n)&&n.genesis.swing!=null&&!seen.has(n.id+':'+n.genesis.swing)){seen.add(n.id+':'+n.genesis.swing);fights++}}
   const live=s.npcs.filter(n=>MurimCore.living(n)&&n.arrived);const moved=before.filter(b=>{const n=s.npcs.find(q=>q.id===b.id);return Math.hypot(n.x-b.x,n.z-b.z)>2}).length;
   return {fighters:new Set([...seen].map(k=>k.split(":")[0])).size,npcs:before.length,arrived:live.length,moved,swings:fights,dead:before.length-s.npcs.filter(MurimCore.living).length,feuds:s.npcs.filter(n=>n.genesis?.feud).length,wars:Object.values(G.data.feuds||{}).filter(v=>v>=20).length}},+(process.env.TICKS||1200));
  console.log(JSON.stringify(out),'errors',errors.slice(0,3));
  if(!process.env.BASELINE){assert.ok(out.swings>=40,'NPCs barely fight each other');assert.ok(out.moved>out.npcs*.5,'most NPCs never moved');assert.ok(out.dead<out.npcs*.5,'fighting wipes out the population');}
  assert.equal(errors.length,0,errors.join(' | '));console.log('PASS');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
