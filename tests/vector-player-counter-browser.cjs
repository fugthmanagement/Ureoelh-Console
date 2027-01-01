const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,root}=require('./vector-browser.cjs'),path=require('node:path');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));await page.goto('http://127.0.0.1:'+server.address().port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#vsx [data-a=pick][data-v=aircounter]',{state:'attached'});await page.evaluate(()=>{window.VS.career.level=1;document.querySelector('#vsx [data-v=aircounter]').click();document.querySelector('#vsxSheet [data-k=aircounter][data-v=phase]').click()});
 assert.notEqual(await page.evaluate(()=>VS.career.presets[VS.career.activePreset].airCounter),'phase');
 await page.evaluate(()=>{VS.career.level=12;document.querySelector('#vsx [data-v=aircounter]').click();document.querySelector('#vsxSheet [data-k=aircounter][data-v=phase]').click()});
 assert.equal(await page.evaluate(()=>VS.career.presets[VS.career.activePreset].airCounter),'phase');
 await page.evaluate(()=>{const mode=document.getElementById('mode');mode.value='Frontline';mode.dispatchEvent(new Event('change'));document.getElementById('map').value='Mid-City';document.getElementById('deploy').click()});
 await page.waitForFunction(()=>__vs.stage==='match');await page.evaluate(()=>{__vs.snd.skip();__vs.p.guardUntil=1e9;__vs.X.reset();const foe=__vs.bots.find(a=>a.team===1);__vs.X.call('heli',1,foe,'offense');const h=__vs.X.support.helis[0],p=__vs.p;p.pos.x=h.g.position.x;p.pos.z=h.g.position.z;});
 await page.waitForFunction(()=>!document.getElementById('airCounterAction')?.hidden);
 const before=await page.evaluate(()=>__vs.X.support.helis[0].hp);
 await page.locator('#airCounterAction').click({force:true});
 const info=await page.evaluate(()=>({hp:__vs.X.support.helis[0].hp,shields:__vs.X.support.helis[0].shields,air:__vs.X.playerCounterStatus()}));
 assert.ok(info.hp<before&&info.shields===3);assert.equal(info.air.id,'phase');assert.equal(info.air.charges,2);assert.ok(info.air.cooldown>0);assert.deepEqual(errors,[]);
 console.log('PASS player lobby counter locked/unlocked selection and live HUD support button',JSON.stringify(info));
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
