// Plays the opening from the real New Game button: walks to each spot, presses the visible buttons.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve();let browser;try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[],shots=process.env.SHOTS;page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
await page.waitForSelector('#loading',{state:'detached',timeout:90000});await page.getByRole('button',{name:/new game/i}).first().click();await page.locator('#cityLiveCinematic').click();
await page.waitForFunction(()=>window.__city?.s?.ks?.step==='release',null,{timeout:60000});
const st=()=>page.evaluate(()=>window.__city.s.ks.step);
const goto=(x,z)=>page.evaluate(([x,z])=>window.__city.hero.position.set(x,0,z),[x,z]);
const press=async re=>{await page.waitForFunction(r=>{const b=document.getElementById('act');return !b.hidden&&new RegExp(r,'i').test(b.textContent)},re,{timeout:40000}).catch(async e=>{console.log('press failed',re,await page.evaluate(()=>{const G=window.__city,b=document.getElementById('act');return {ks:G.s.ks,h:G.hero.position.toArray(),btn:b.textContent,hidden:b.hidden,sa:G.storyAction?.label,scene:G.chapterOne.scene,playing:G.playing,cine:!!G.cine,panel:!document.getElementById('panel').hidden,live:G.jobs.story.live}}));throw e});await page.click('#act')};
const talk=async()=>{for(let i=0;i<30&&await page.locator('#ksBox').isVisible();i++){await page.locator('#ksBox').click({position:{x:20,y:12}});await page.waitForTimeout(250)}};
const choose=async re=>{await page.locator('#panel button',{hasText:re}).click({timeout:120000})};
const snap=async n=>{if(shots)await page.screenshot({path:shots+'/ks-'+n+'.png'})};
await page.waitForTimeout(2000);await snap('1-release');
for(const [dx,name] of [[-.5,'Old phone'],[0,'keys'],[.5,'Wallet']]){const p=await page.evaluate(dx=>window.__city.chapterOne.belongingsPoint(dx),dx);await goto(p.x,p.z+1);await press(name)}
await page.waitForTimeout(1500);await snap('2-clerk');await talk();if(await page.locator('#panel button',{hasText:'Thank the clerk'}).isVisible())await choose(/Thank the clerk/i);
await press('Call Tay');await talk();assert.equal(await st(),'wait');
// Save, reload, Continue: the mission resumes at the same beat with its cast rebuilt.
await page.evaluate(()=>window.__city.writeSaveSlot(1));await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'detached',timeout:90000});await page.getByRole('button',{name:/continue/i}).first().click();await page.waitForFunction(()=>window.__city?.chapterOne?.ride,null,{timeout:60000});assert.equal(await st(),'wait');
await page.waitForFunction(()=>{const G=window.__city;return G.traffic.parking.state(G.chapterOne.ride)?.phase==='parked'},null,{timeout:120000});const pickup=await page.evaluate(()=>window.__city.chapterOne.ride.g.position.toArray());await goto(pickup[0]+2,pickup[2]);await press('Get in');await talk();await page.waitForTimeout(1500);await snap('3-ride');
await choose(/sorry/i);await talk();
for(let i=0;i<200&&await st()==='ride';i++){await talk();await page.waitForTimeout(500)}
assert.equal(await st(),'arrive');await talk();
const door=await page.evaluate(()=>({x:-88+0,z:0}));
await page.evaluate(async()=>{const m=await import('/city3d.js?v=316');const d=m.PLACES.home.door;window.__city.hero.position.set(d.x,0,d.z+2)});
await press('Go inside');await page.waitForFunction(()=>{const G=window.__city;return G.cityLandmarks.insideLandmark('home')&&!G.cityLandmarks.busy},null,{timeout:120000});
if(await page.evaluate(()=>!!window.__city.homeApartment)){
 assert.equal(await page.evaluate(()=>window.__city.chapterOne.homeInside()),false,'building lobby is not the family apartment');
 const walk=async inside=>page.evaluate(async inside=>{const G=window.__city,{move}=await import('/city3d.js?v=316'),q=inside?G.homeApartment.room.homeUnit.inside:G.homeApartment.entry(),h=G.hero.position;for(let i=0;i<160;i++){const dx=q.x-h.x,dz=q.z-h.z,d=Math.hypot(dx,dz);if(d<.14)return;move(h,dx/d*Math.min(.2,d),dz/d*Math.min(.2,d),.4)}throw Error('Home corridor blocked')},inside);
 await walk(false);await press('Open apartment door');await walk(true);
}
await page.waitForFunction(()=>window.__city.chapterOne.homeInside()&&window.__city.chapterOne.scene,null,{timeout:120000});await page.waitForTimeout(2000);await snap('4-reunion');await talk();
await choose(/groceries/i);await talk();assert.equal(await st(),'explore');
for(const [x,z] of [[-4,-3],[-.5,-3.8],[2.4,.8]]){const p=await page.evaluate(([x,z])=>window.__city.chapterOne.homePoint(x,z),[x,z]);await goto(p.x,p.z);await press('bed|closet|Sit');await page.waitForTimeout(600);if(x>0)await snap('5-table');await talk()}
await page.waitForTimeout(1000);await talk();
await page.waitForFunction(()=>window.__city.s.mission>=1,null,{timeout:30000});await page.waitForTimeout(1500);await snap('6-done');
const end=await page.evaluate(()=>({mission:window.__city.s.mission,reply:window.__city.s.ks.reply,help:window.__city.s.ks.help,contacts:window.__city.s.contacts,chapter:window.__city.s.chapter,cash:window.__city.s.cash}));
console.log(end,errors);assert.equal(end.reply,'sorry');assert.equal(end.help,'groceries');assert.equal(end.chapter,2);assert.ok(end.contacts.includes('Mama'));assert.equal(errors.length,0);
console.log('PASS opening mission played through with real buttons');
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
