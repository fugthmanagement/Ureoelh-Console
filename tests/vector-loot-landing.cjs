/* Checks: drop ends when the player touches down, and primary weapons can be taken from loot. Run: node tests/vector-loot-landing.cjs */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve,root}=require('./vector-browser.cjs');
async function openStage(browser,port,mode){const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:require('node:path').join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 await page.goto('http://127.0.0.1:'+port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__vs,null,{timeout:30000});
 await page.evaluate(m=>{document.getElementById('mode').value=m;document.getElementById('deploy').click()},mode);
 await page.waitForFunction(()=>['air','match'].includes(window.__vs.stage),null,{timeout:30000});
 return {page,errors}}
(async()=>{
 const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  // 1. Battle Royale drop: jump out, fall, and confirm the match resumes on touchdown
  const {page,errors}=await openStage(browser,port,'Battle Royale');
  await page.evaluate(()=>window.__vs.action('jump'));
  const landed=await page.evaluate(()=>{const v=window.__vs;let i=0;while(v.stage==='air'&&i<4000){v.update(.05);i++}return {stage:v.stage,i,chute:v.p.parachute,y:v.p.pos.y,ground:v.p.pos.y}});
  assert.equal(landed.stage,'match','drop did not end on touchdown after '+landed.i+' steps');
  assert.equal(landed.chute,false,'parachute still set after landing');
  console.log('landing ok after',landed.i,'steps');
  // Battle Royale bots drop across the whole map, not only on the outer ring (uniform spawns put ~20% inside half radius)
  const spread=await page.evaluate(()=>{const v=window.__vs;const inner=v.bots.filter(b=>Math.hypot(b.pos.x,b.pos.z)<v.limit*.5).length;return {inner,total:v.bots.length}});
  assert.ok(spread.inner>=8,'bots are not spread across the map: '+JSON.stringify(spread));
  console.log('bot spread ok', JSON.stringify(spread));

  await page.evaluate(()=>{window.__vs.stage;});
  // 2. Primary weapon can be taken from a crate with the Replace primary button
  const pick=await page.evaluate(()=>{const v=window.__vs;v.update(.05);const before=v.matchSlots[0];const crate=v.addLoot(v.p.pos.clone().add(v.V(1,0,0)),1,true,[v.weaponItem(3)],'Test crate');v.openLoot(crate);
   const btn=[...document.querySelectorAll('#lootItems button')].find(b=>b.textContent==='Replace primary');
   if(!btn)return {before,error:'no Replace primary button'};btn.click();
   return {before,after:v.matchSlots[0],left:crate.items.length}});
  assert.equal(pick.error,undefined,pick.error);
  assert.equal(pick.after,3,'primary weapon was not equipped: '+JSON.stringify(pick));
  console.log('primary pickup ok', JSON.stringify(pick));
  console.log('page errors',errors.slice(0,3));
  assert.equal(errors.length,0,'page errors: '+errors.join(' | '));
  console.log('PASS');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
