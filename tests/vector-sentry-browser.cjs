const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {serve,root}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/vector3d.html?debug');await page.waitForFunction(()=>window.VSPack&&window.VS&&document.getElementById('vsx'));
 await page.waitForTimeout(1100);if(await page.locator('#vsRewards').isVisible())await page.locator('#vsRewards [data-close]').first().click();
 // The lobby selection must be a two-step operation and respect career locks.
 await page.evaluate(()=>{window.VS.career.level=5;window.VS.career.cash=0;window.VS.career.unlocked={}});
 await page.locator('[data-a=pick][data-v=streak2]').click();await page.locator('[data-k=streak2][data-v=sentry]').click();
 assert.equal(await page.locator('[data-a=sentry-model]').count(),10);assert.match(await page.locator('#vsxSheet').innerText(),/SELECT SENTRY PLATFORM/);
 await page.locator('[data-a=sentry-model][data-v=hive]').click();assert.notEqual(await page.evaluate(()=>window.VSPack.sentrySkin()),'hive');assert(await page.locator('#vsxSheet').isVisible(),'unaffordable platform cannot close picker or equip');
 await page.locator('[data-a=sentry-model][data-v=rail-gun]').click();assert.equal(await page.evaluate(()=>window.VSPack.sentrySkin()),'rail-gun');assert.equal(await page.evaluate(()=>window.VS.career.presets[window.VS.career.activePreset].streaks[2]),'sentry');assert(!await page.locator('#vsxSheet').isVisible());
 await page.evaluate(()=>{const c=window.VS.career;c.activePreset=1;assertS=window.VSPack.sentrySkin();c.activePreset=0;window.otherPreset=assertS});assert.equal(await page.evaluate(()=>window.otherPreset),'gun-cannon','each preset owns its own sentry selection');
 await page.evaluate(()=>{const s=document.getElementById('mode');s.value='Frontline';s.dispatchEvent(new Event('change'));document.getElementById('map').value='Green Valley';document.getElementById('deploy').click()});
 await page.waitForFunction(()=>window.__vs.stage==='match');if(await page.locator('#briefGo').isVisible())await page.locator('#briefGo').click();await page.evaluate(()=>{window.__vs.snd.skip();window.__vs.update(.05);window.__vs.snd.skip()});
 await page.waitForFunction(()=>!window.__vsRuntime.state.paused);
 await page.evaluate(()=>{const v=window.__vs;v.X.setLoadout(['hardline','stopping','vengeance']);v.p.perks=['hardline','stopping','vengeance'];v.X.spawn(v.p);v.p.alive=true;v.p.hp=100;const foe=v.bots.find(b=>b.team!==v.p.team&&b.alive);v.damage(foe,999,v.p);});
 // HUD must never invoke a picker, regardless of current streak points.
 await page.waitForFunction(()=>document.querySelector('#streakDock [data-streak=sentry]'));await page.locator('#vsSupportQuick').click();await page.locator('#streakDock [data-streak=sentry]').click();assert.equal(await page.locator('#vsSentryPicker').count(),0);
 // A successful direct arena call sees the exact saved rail model (not a second module's default).
 const result=await page.evaluate(()=>{const v=window.__vs,p=v.p;const q=v.X.support.sentries.find(s=>s.owner===p);return {variant:q?.variant,damage:q?.stats.damage,profile:q?.stats.effect,profiles:Object.values(window.VSPack.SENTRY_STATS).map(s=>s.effect)}});
 assert.equal(result.variant,'rail-gun');assert.equal(result.profile,'beam');assert.equal(new Set(result.profiles).size,10);assert.deepEqual(errors,[]);
 console.log('PASS ten model picker, locked selection, saved preset, direct HUD deployment',JSON.stringify(result));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
