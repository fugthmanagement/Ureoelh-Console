/* A real WebGL map toggle plus bounded scene/audio/clock regression. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__vs&&!!document.getElementById('vsx'));
 await page.locator('[data-a=menu][data-v=setup]').click();assert(await page.locator('#worldTheme').isVisible());assert(await page.locator('#worldTime').isVisible());
 await page.selectOption('#worldTheme','winter');await page.selectOption('#worldTime','day');
 await page.evaluate(()=>{const m=document.getElementById('mode');m.value='Frontline';m.dispatchEvent(new Event('change'));document.getElementById('map').value='Neighborhood';document.getElementById('deploy').click()});
 await page.waitForFunction(()=>__vs.stage==='match');await page.evaluate(()=>{__vs.snd.skip();__vs.p.pos.set(-14,0,0);__vs.p.g.position.copy(__vs.p.pos);__vs.setLook(0,0)});
 const day=await page.evaluate(()=>{const e=__vs.environment,s=e.season;return{...s.stats(),surface:e.surfaceAt(__vs.p.pos),puddles:e.getPuddles(),sight:s.sightScale({skill:.6}),themeSaved:JSON.parse(localStorage.getItem('vs-world-environment-v1')).theme}});
 assert(day.theme==='winter'&&day.start==='day'&&day.daylight>.95&&day.surface==='snow'&&day.puddles===0&&day.themeSaved==='winter'&&day.draws<=14,JSON.stringify(day));
 await page.waitForTimeout(700);if(process.env.SEASON_SCREENSHOTS)await page.screenshot({path:'/tmp/vector38-winter/snow-day.png'});
 await page.evaluate(()=>{const v=__vs,s=v.environment.season;s.setHour(1);s.update(.6,v.p,v.bots)});
 const nightBefore=await page.evaluate(()=>{const v=__vs,s=v.environment.season,optic=v.bots.find(b=>b.npcNightVision),plain=v.bots.find(b=>!b.npcNightVision);return{base:s.stats(),sight:s.sightScale({skill:.6}),nightLight:v.scene.children.find(x=>x.isHemisphereLight).intensity,opticSight:s.sightScale(optic),plainSight:s.sightScale(plain),opticOn:optic?.npcNightVisionActive&&optic.npcNightOptics?.visible===true,locked:document.getElementById('nightVision').querySelector('[value=ice]').disabled}});
 await page.locator('#pause').click();await page.locator('#pauseSettings').click();assert(await page.locator('#nightVision').isVisible());await page.selectOption('#nightVision','green');
 const night={...nightBefore,...await page.evaluate(()=>{const s=__vs.environment.season;return{green:s.stats(),lit:__vs.scene.children.find(x=>x.isHemisphereLight).intensity,sightAfter:s.sightScale({skill:.6})}})};night.sameSight=night.sightAfter===night.sight;
 await page.locator('#settingsClose').click();await page.locator('#resume').click();
 assert(night.base.daylight<.05&&night.base.moon&&night.sight<day.sight&&night.lit>night.nightLight&&night.green.vision==='green'&&night.sameSight&&night.locked&&night.opticOn&&night.opticSight>night.plainSight,JSON.stringify(night));
 await page.waitForTimeout(350);if(process.env.SEASON_SCREENSHOTS)await page.screenshot({path:'/tmp/vector38-winter/snow-nv.png'});
 const contact=await page.evaluate(()=>{const v=__vs,e=v.environment,s=e.season,p=v.p,b=v.bots[0];const before=s.stats();e.update(.2,p);p.pos.x+=1.8;e.update(.2,p);b.pos.set(p.pos.x+2,p.pos.y,p.pos.z);s.update(.2,p,[b]);b.pos.x+=1.8;s.update(.2,p,[b]);const after=s.stats();s.setHour(23.99);s.update(.6,p,[]);return{before,after,wrap:s.stats().hour}});
 assert(contact.after.snowSteps>contact.before.snowSteps&&contact.after.npcSnowSteps>contact.before.npcSnowSteps&&contact.wrap<.1,JSON.stringify(contact));
 const reset=await page.evaluate(()=>{const sel=document.getElementById('worldTheme');sel.value='normal';sel.dispatchEvent(new Event('change'));document.getElementById('worldTime').value='night';document.getElementById('nightVision').value='off';document.getElementById('nightVision').dispatchEvent(new Event('change'));document.getElementById('deploy').click();const v=__vs,e=v.environment,s=e.season;return{...s.stats(),surface:e.surfaceAt(v.p.pos),winterMeshes:s.root.children.filter(x=>x.name.startsWith('vector-winter-')).length}});
 assert(reset.theme==='normal'&&reset.start==='night'&&reset.daylight<.05&&reset.vision==='off'&&reset.winterMeshes===0&&reset.surface!=='snow',JSON.stringify(reset));
 assert.deepEqual(errors,[]);console.log('PASS winter toggle, snow contact for player and NPC, level gate, ambient-based sight, day/night cycle, bounded draws and normal reset',JSON.stringify({day,night,contact,reset}));
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
