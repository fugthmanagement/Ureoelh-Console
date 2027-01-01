'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {serve,root}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
  await page.goto('http://127.0.0.1:'+port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.VS&&document.querySelector('.vsxGo')&&document.getElementById('loading').hidden);
  await page.locator('#vsx [data-a=menu][data-v=mp]').tap();
  assert.equal(await page.locator('#mode').inputValue(),'Frontline');
  await page.locator('#vsx [data-a=maps]').tap();
  const map=page.locator('#vsxSheet [data-k=map]').first(),chosen=await map.getAttribute('data-v');await map.tap();assert.equal(await page.locator('#map').inputValue(),chosen);
  await page.locator('#vsx [data-a=pick][data-v=lethal]').tap();await page.locator('#vsxSheet [data-k=lethal][data-v=sticky]').tap();assert.equal(await page.locator('#lethalType').inputValue(),'sticky');
  await page.locator('#vsx [data-a=menu][data-v=setup]').tap();
  await page.locator('#botDifficulty').selectOption('veteran');assert.equal(await page.evaluate(()=>localStorage.getItem('vector-bot-difficulty')),'veteran');
  await page.locator('#vsxSetupClose').tap();
  await page.locator('#vsx [data-a=menu][data-v=controls]').tap();
  assert(await page.locator('#vsAimAssistSetting').isVisible(),'aim assist is reachable in Settings');
  await page.locator('#pref-leftFire').check();
  await page.locator('#settingsClose').tap();
  await page.locator('#vsx [data-a=play]').tap();
  await page.waitForFunction(()=>window.__vs.stage==='match',null,{timeout:45000});
  await page.evaluate(()=>{window.__vs.snd?.skip();window.__vs.update(.05);window.__vs.snd?.skip();document.getElementById('briefGo')?.click()});
  await page.waitForFunction(()=>document.getElementById('briefing').hidden&&document.getElementById('streakDock')&&!document.getElementById('streakDock').hidden);
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
  for(const [w,h] of [[844,390],[667,375],[390,844],[360,740],[1280,720]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(220);
   const controls=await page.evaluate(()=>[...document.querySelectorAll('#radar,#topBar,#viewToggle,#squadToggle,#pause,#stick,#posture,#hip,#weaponDock>#primarySlot,#weaponDock>#secondarySlot,#vsKitQuick,#vsSupportQuick,#actions button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const b=e.getBoundingClientRect();return{key:e.id||e.dataset.act||e.dataset.streak,top:b.top,bottom:b.bottom,left:b.left,right:b.right}}));
   const names=controls.map(x=>x.key);for(const required of ['radar','topBar','viewToggle','pause','stick','posture','hip','primarySlot','secondarySlot','fire','scope','slide','jump','vsKitQuick','vsSupportQuick'])assert(names.includes(required),`Missing ${required} at ${w}x${h}`);
   for(const c of controls)assert(c.left>=-1&&c.right<=w+1&&c.top>=-1&&c.bottom<=h+1,`${c.key} outside screen at ${w}x${h}: ${JSON.stringify(c)}`);
   for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++)assert(!overlap(controls[i],controls[j]),`${controls[i].key} / ${controls[j].key} overlap at ${w}x${h}`);
   const misHit=await page.evaluate(()=>[...document.querySelectorAll('#radar,#viewToggle,#pause,#stick,#posture,#hip,#primarySlot,#secondarySlot,#vsKitQuick,#vsSupportQuick,#actions button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').flatMap(e=>{const r=e.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===top||e.contains(top)?[]:[e.id||e.dataset.act||e.dataset.streak,top?.id||top?.tagName]}));
   assert.deepEqual(misHit,[],`Hit testing at ${w}x${h}`);assert(controls.length<=16,'HUD has excess controls');assert.deepEqual(await page.locator('#actions .vsContext:not([hidden])').count()<=1,true);assert(controls.find(c=>c.key==='fire').right-controls.find(c=>c.key==='fire').left>=70,'large fire button');
   assert(!await page.locator('#vsKitTray').isVisible()&&!await page.locator('#vsSupportTray').isVisible(),'drawers closed by default');
   await page.locator('#vsKitQuick').tap();assert(await page.locator('#vsKitTray').isVisible());
   for(const sel of ['#lethalButton','#tacticalButton','#vsKitManual [data-manual=reload]','#vsKitManual [data-manual=use]','#vsKitManual [data-manual=heal]','#vsKitManual [data-manual=melee]'])assert(await page.locator(sel).isVisible(),sel+' accessible');
   await page.locator('#vsKitTray header button').tap();await page.locator('#vsSupportQuick').tap();assert(await page.locator('#vsSupportTray').isVisible());assert.equal(await page.locator('#streakDock button:visible').count(),3);
   await page.locator('#vsSupportTray header button').tap();
   console.log('HUD visible, non-overlapping and tappable:',w,h,controls.length,'controls plus kit/support');
  }
  await page.setViewportSize({width:844,height:390});
  // Actual touch: stance cycling and tactical equipment keep their original engine handlers.
  await page.locator('#posture').tap();assert.equal(await page.evaluate(()=>window.__vs.stance),1);await page.locator('#posture').tap();assert.equal(await page.evaluate(()=>window.__vs.stance),2);await page.locator('#posture').tap();assert.equal(await page.evaluate(()=>window.__vs.stance),0);
  const tac=await page.evaluate(()=>window.VS.mobileHudContext().tactical);await page.locator('#vsKitQuick').tap();await page.locator('#tacticalButton').tap();assert.equal(await page.evaluate(()=>window.VS.mobileHudContext().tactical),tac-1);
  await page.evaluate(()=>{const v=window.__vs;v.p.hp=42;v.p.alive=true;v.p.downed=false});const hp=await page.evaluate(()=>window.__vs.p.hp);await page.locator('#vsKitQuick').tap();await page.locator('#vsKitManual [data-manual=heal]').tap();assert((await page.evaluate(()=>window.__vs.p.hp))>hp);
  // Spawn a loot fixture at the player's position, and use the visible context action.
  await page.evaluate(()=>{const v=window.__vs;v.addLoot(v.p.pos.clone(),0,false,[v.weaponItem(0)],'HUD TEST CRATE');for(let i=0;i<8;i++)v.update(.05)});
  await page.waitForFunction(()=>document.getElementById('hud').dataset.vsContext==='use',null,{timeout:5000});await page.locator('#actions [data-act=use]').tap();
  await page.locator('#lootPanel:not([hidden])').waitFor();await page.locator('#lootClose').tap();
  await page.locator('#radar').tap();await page.locator('#tacticalMap:not([hidden])').waitFor();await page.locator('#mapClose').tap();
  const camera=await page.locator('#viewToggle').textContent();await page.locator('#viewToggle').tap();await page.waitForFunction(t=>document.getElementById('viewToggle').textContent!==t,camera);
  await page.locator('#pause').tap();await page.locator('#overlay:not([hidden])').waitFor();await page.locator('#pauseSettings').tap();await page.locator('#hudLayoutOpen').tap();await page.locator('#vsHudEditor').waitFor();
  await page.locator('#vsHudControl').selectOption('#radar');await page.locator('#vsHudItemScale').evaluate(e=>{e.value='.85';e.dispatchEvent(new Event('input'))});
  await page.locator('#vsHudEditor [data-save]').tap();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('vector-hud-layout-v1')).items['#radar'].scale),.85);
  await page.locator('#vsHudEditor [data-close]').tap();await page.locator('#settingsClose').tap();await page.locator('#resume').tap();assert(await page.locator('#overlay').isHidden());
  assert.deepEqual(errors,[]);console.log('PASS fluid lobby mode/map, equipment, bot difficulty, aim/left-fire settings, map/camera, pause and HUD save.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
