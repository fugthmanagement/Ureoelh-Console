/* Live game browser acceptance. Run with Playwright browser installed, or set CHROMIUM_PATH. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {serve}=require('./vector-browser.cjs'); /* requires this test and existing helper share a real checkout */
(async()=>{const server=await serve(),port=server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const p=await b.newPage({viewport:{width:1000,height:660}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.goto('http://127.0.0.1:'+port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__vs&&window.VS&&window.VS.PW,null,{timeout:45000});
 const lobby=await p.evaluate(()=>{const v=window.VS,c=v.career;c.variants??={};c.finishes??={};c.variants[1]='sentinel';c.finishes[1]='arctic';c.gear[1]={'Quick swap magazine':true,'Compact stock':true};document.getElementById('weapon').value='1';v.refresh();return {name:v.PW(1).name,cap:v.capacity(1),profile:v.weaponProfile(1),bars:v.weaponBars(1)}});assert.equal(lobby.name,'Sentinel Patrol');assert.ok(lobby.cap>=32);assert.ok(lobby.bars.length>=7);
 await p.evaluate(()=>{document.getElementById('mode').value='Frontline';document.getElementById('mode').dispatchEvent(new Event('change'));document.getElementById('map').value='Mid-City';document.getElementById('deploy').click()});
 await p.waitForFunction(()=>window.__vs.stage==='match',null,{timeout:60000});await p.evaluate(()=>window.__vs.snd?.skip());
 await p.waitForFunction(()=>!window.__vs.inputState().paused,null,{timeout:45000});
 const combat=await p.evaluate(()=>{const v=window.__vs;for(let i=0;i<12;i++)v.update(.1);v.cool=0;let before=v.ammo;v.shoot();let after=v.ammo;const reserve=v.reserve;v.action('reload');let time=v.reloadDuration;for(let i=0;i<40;i++)v.update(.1);return {before,after,reloaded:v.ammo,reserve,afterReserve:v.reserve,weapon:v.weapon,time,custom:!v.gun.userData.glbModel,profile:v.profile}});
 assert.equal(combat.weapon,1);assert.equal(combat.before-combat.after,1);assert.equal(combat.reloaded,combat.before);assert.equal(combat.afterReserve,combat.reserve-1);assert.equal(combat.custom,true);assert.ok(combat.time>0&&combat.time<1.5);
 const ads=await p.evaluate(()=>{const v=window.__vs;v.action('scope');v.update(.06);const enter=v.aimBlend;v.update(.15);const settled=v.aimBlend;v.action('scope');v.update(.2);return {enter,settled,exit:v.aimBlend}});assert.ok(ads.enter>0&&ads.enter<1&&ads.settled>ads.enter&&ads.exit<ads.settled);assert.deepEqual(errors,[]);
 console.log('PASS browser custom armory to match, game firing, timed reload and finite reserve',combat);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
