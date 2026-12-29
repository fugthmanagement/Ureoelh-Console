// Resume a partially looted heist and concurrent story + side journal without
// duplicating payment, dropping the route, or losing the shared checkpoint.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
try{const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];
page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
await page.addInitScript(()=>{if(sessionStorage.getItem('heist-seed'))return;sessionStorage.setItem('heist-seed','1');localStorage.setItem('ureoelh-citybreakout3d',JSON.stringify({savedAt:Date.now(),x:22,z:22,clock:0,chapter:2,mission:3,cash:600,bank:0,rep:5,phone:true,contacts:[],owned:['Fists','Bat'],weapon:'Bat',hp:100}))});
const url='http://127.0.0.1:'+server.address().port+'/city.html?debug';
async function resume(){await page.waitForSelector('#loading',{state:'detached',timeout:45000});await page.locator('#gs [data-a=cont]').tap();await page.waitForFunction(()=>window.__city?.playing&&window.__city?.people?.length>50)}
const helper=()=>{const G=window.__city,S=()=>G.s,$=id=>document.getElementById(id),check=(v,m)=>{if(!v)throw Error(m)};let t=0;const tick=(n=1,dt=.08)=>{for(let i=0;i<n;i++){if(!G.playing||G.cine||G.minigameActive)break;t+=dt;S().clock+=dt;G.action=null;G.hooks.forEach(f=>f(dt,t))}};
 const click=(sel,r)=>{const b=[...document.querySelectorAll(sel+' button')].find(b=>!b.hidden&&r.test(b.textContent.trim()));check(!!b,'Missing '+r+' in '+sel);b.click();tick()};
 const panel=r=>click('#panel',r);
 const phone=()=>{tick();if($('citySmartphone'))return;$('moreBtn').click();const b=[...$('tray').querySelectorAll('button')].find(x=>x.textContent.trim()==='📱');b.click();tick()};
 const journal=()=>{phone();click('#citySmartphone',/Missions$/)};
 const travel=p=>{G.hero.position.set(p.x,0,p.z);G.resetMovement?.();tick(2)};
 const place=k=>travel(G.places[k].door);
 const action=r=>{tick(2);check(r.test(G.action?.label||''),'Expected '+r+' got '+G.action?.label+' · '+G.hero.position.x+','+G.hero.position.z);check(!$('act').hidden,'Action hidden');$('act').click();tick(9)};
 const dismiss=()=>{if(!$('missionComplete').hidden)$('missionComplete').click();for(let i=0;i<20&&!$('talkBox').hidden;i++)$('talkBox').click();if(G.cine){const reel=[...document.body.children].find(e=>e.style.zIndex==='18'&&!e.hidden);reel?.click()}tick(2)};
 const heat=()=>{if(G.storyHeatClear())return;travel({x:-286,z:110});for(let i=0;i<6&&!G.storyHeatClear();i++)tick(90,.35);check(G.storyHeatClear(),'Police search did not naturally end')};
 return {G,S,$,check,tick,click,panel,phone,journal,travel,place,action,dismiss,heat}
};
const src=helper.toString();
await page.goto(url,{waitUntil:'domcontentloaded'});await resume();
const before=await page.evaluate(src=>{const {G,S,check,journal,panel,travel,action,dismiss}=(0,eval)('('+src+')')();
 journal();panel(/Ice Box/);travel(G.objective);action(/Start Ice Box/);dismiss();travel(G.jobs.story.list[3].to());action(/^Enter/);const x=G.hero.position.x;travel({x:x-8,z:-6});action(/Cut alarm/);travel({x:x-6,z:-1.6});action(/Smash case/);check(S().jobInterior?.job?.looted.length===1&&S().jobInterior.job.off,'Heist snapshot missing');return {x,cash:S().cash,code:S().jobInterior.job.code,checkpointOwner:S().checkpointOwner};
},src);assert.equal(before.checkpointOwner,'story');
await page.reload({waitUntil:'domcontentloaded'});await resume();
const intermediate=await page.evaluate(({src,before})=>{const {G,S,check,tick,travel,place,action,dismiss,heat,journal,panel}=(0,eval)('('+src+')')();
 check(Math.abs(G.hero.position.x-before.x)<10&&S().jobInterior?.job?.off,'Continue lost interior/alarm');check(S().jobInterior.job.code===before.code,'Code regenerated');travel({x:before.x-6,z:-1.6});action(/Smash case/);check(S().cash===before.cash,'Reload enabled duplicate loot');travel({x:before.x,z:-1.6});action(/Smash case/);check(S().cash>before.cash,'Unlooted case no longer pays');travel({x:before.x,z:7.4});action(/^Exit/);check(!S().jobInterior&&G.hero.position.x<500,'Exit did not clear snapshot');dismiss();heat();tick(5);dismiss();check(S().mp?.phase===1,'Story did not advance after exit');travel(S().mp.meet);action(/^Meet /);panel(/Keep it quiet/);check(S().mp.phase===2,'Story choice missing');
 journal();panel(/^Lost Backpack ·/);place('court');action(/^Meet /);panel(/Accept objective/);check(G.journal.active?.step===1,'Journal step not registered');check(S().checkpointOwner==='story','Concurrent journal replaced story checkpoint');return {cash:S().cash,owner:S().checkpointOwner,step:G.journal.active.step,mainPhase:S().mp.phase};
},{src,before});assert.equal(intermediate.step,1);assert.equal(intermediate.mainPhase,2);
await page.reload({waitUntil:'domcontentloaded'});await resume();
const result=await page.evaluate(({src,intermediate})=>{const {G,S,check,place,action,panel,dismiss}=(0,eval)('('+src+')')();
 check(G.journal.active?.id==='backpack'&&G.journal.active.step===1&&S().mp.phase===2,'Continue lost main/journal stage');check(S().cash===intermediate.cash,'Continue changed cash');check(S().checkpointOwner==='story'&&G.saveSlots.getCheckpoint(),'Checkpoint missing');place('store');action(/^Meet /);panel(/Confirm collection/);place('court');action(/^Meet /);panel(/Deliver \/ complete/);check(S().cash===intermediate.cash+40&&!G.journal.active,'Journal did not pay once');dismiss();check(S().checkpointOwner==='story'&&G.saveSlots.getCheckpoint(),'Side completion cleared main checkpoint');place('home');action(/^Finish Ice Box/);check(S().mission===4&&S().cash===intermediate.cash+40+300,'Main story payout mismatch after Continue');dismiss();check(!G.saveSlots.getCheckpoint()&&!S().checkpointOwner,'Completed story retained checkpoint');return {mission:S().mission,cash:S().cash,journal:G.journal.completed.map(j=>j.name),checkpoint:!!G.saveSlots.getCheckpoint()};
},{src,intermediate});console.log('Mission resume result',before,intermediate,result,errors);assert.equal(result.mission,4);assert.deepEqual(result.journal,['Lost Backpack']);assert.equal(result.checkpoint,false);assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
