const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
const page=await browser.newPage({viewport:{width:900,height:500},hasTouch:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
await page.addInitScript(()=>localStorage.setItem('ureoelh-citybreakout3d',JSON.stringify({savedAt:Date.now(),x:22,z:22,clock:50,chapter:2,mission:5,cash:25,bank:0,rep:0,phone:true,contacts:['Mama','Tay','Tasha','Dad'],owned:['Fists'],weapon:'Fists',ks:{step:'done',got:[],seen:[]},hp:100})));
await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:180000});await page.waitForSelector('#loading',{state:'detached',timeout:180000});await page.evaluate(()=>document.querySelector('#gs [data-a=cont]').click());await page.waitForFunction(()=>window.__city?.playing&&window.__city?.season&&window.__city?.people?.length>10,null,{timeout:120000});
const out=await page.evaluate(async()=>{const G=__city,$=id=>document.getElementById(id);G.s.settings.pauseOnFocus=false;G.setRenderQuality(.5);let t=1;
function tick(n=3){for(let i=0;i<n;i++){G.action=null;for(const f of G.hooks)f(.08,t+=.08)}}
function button(re){const b=[...$('panel').querySelectorAll('button')].find(x=>re.test(x.textContent));if(!b)throw Error('Missing button '+re+' '+$('panel').textContent);b.click();tick()}
function close(){if(!$('missionComplete').hidden)$('missionComplete').click();tick()}
function go(p){if(!p)throw Error('missing destination');G.hero.position.set(p.x,G.landHeight(p.x,p.z),p.z);tick(4)}
function action(re){tick();const a=G.seasonAction;if(!re.test(a?.label||''))throw Error('No action '+re+'; season '+a?.label+' G.action '+G.action?.label+' phase '+JSON.stringify(G.season.active)+' point '+JSON.stringify(G.season.point('home'))+' hero '+G.hero.position.toArray());a.run();tick()}
function meet(){action(/Talk to/);if(!G.cinematicQuestion.active)throw Error('not cinematic');button(/Alright/)}
function resolve(){action(/Speak to|Hand over|Show verified/);button(/./);close()}
const module=await import('/city-season-core.js'+new URL(document.querySelector('script[src^="city3d.js"]').src).search);
const data=G.season.definitions;
const uniquePlaces=[...new Set([...data.slice(5),...G.season.misc].flatMap(m=>[m.from,m.to]))];for(const id of uniquePlaces){const p=G.season.point(id);if(!p||!Number.isFinite(p.x+p.z))throw Error('Missing map point '+id)}
G.missionMenu();const journal=$('panel').textContent;if(!journal.includes('5/69')||!journal.includes('0/33')||!journal.includes('5/23'))throw Error('Journal counts '+journal);button(/Chapter 1/);if(!$('panel').textContent.includes('06 · The Number Still Works'))throw Error('mission 6 not listed');button(/06 ·/);button(/Start mission/);
const home=G.places.home.door;G.hero.position.set(home.x,0,home.z);G.shop.enter('home');tick(45);if(!G.cityLandmarks.insideLandmark('home'))throw Error('home entry failed');const H=G.homeApartment,m=G.cityLandmarks.roomById('home'),P=globalThis.CityFloorPlan,{move}=await import(document.querySelector('script[src^="city3d.js"]').src);
function stepTo(x,z){const p=G.hero.position;for(let i=0;i<220&&Math.hypot(p.x-x,p.z-z)>.1;i++){const dx=x-p.x,dz=z-p.z,k=Math.min(.20,Math.hypot(dx,dz))/Math.hypot(dx,dz);move(p,dx*k,dz*k,.4)}return Math.hypot(p.x-x,p.z-z)<.2}
function route(q){const path=P.route([m.x-m.w,m.z-m.d,m.x+m.w,m.z+m.d],m.solids,G.hero.position,q,.4,.3);if(!path.length||!path.every(p=>stepTo(p.x,p.z)))throw Error('Cannot follow home route');tick(2)}
route(H.entry());H.openUnit();const inside=m.homeUnit.inside;if(!stepTo(inside.x,inside.z))throw Error('unit crossing failed');route(H.point(2.4,.8));tick(3);meet();
if(G.season.active.phase!=='meet')throw Error('not advanced');
G.cityLandmarks.exit?.();go(G.season.point('diner'));resolve();if(!G.season.state().done['main-6'])throw Error('mission 6 failed');
// Controlled progression fixture skips story slots 7-9 only to test physical mission 10 + real work receipt.
for(const n of [7,8,9])G.season.state().done['main-'+n]={choice:'care',evidence:{type:'fixture'}};
G.season.start('main-10');go(G.season.point('store'));meet();action(/Pick up Replacement shop sign/);if(G.season.active.cargo?.item!=='Replacement shop sign'||!G.season.prop.visible)throw Error('physical carry failed');if(!G.writeSaveSlot(1)||G.saveSlots.load(1)?.season.active?.cargo?.item!=='Replacement shop sign')throw Error('carry missing in manual save');
go(G.season.point('court'));resolve();if(!G.season.state().done['main-10'])throw Error('mission 10 failed');
const before=G.s.cash;G.season.start('misc-2');go(G.season.point('hospital'));meet();action(/Pick up/);if(!G.season.active.cargo)throw Error('misc carry missing');if(!G.season.drop())throw Error('drop failed');
if(G.s.cash!==before)throw Error('drop rewarded');G.season.start('misc-4');go(G.season.point('chop'));meet();action(/Pick up/);go(G.season.point('diner'));resolve();if(!G.season.state().done['misc-4']||G.s.cash-before!==65)throw Error('misc payout wrong '+G.s.cash+' '+before);
// A live travel episode requires accumulated continuous movement and a visible companion.
for(const n of [11,12,13,14,15])G.season.state().done['main-'+n]={choice:'care',evidence:{type:'fixture'}};
G.season.start('main-16');go(G.season.point('diner'));meet();
if(G.season.active.phase!=='travel'||!G.season.traveler?.parent)throw Error('journey companion missing');
const {spawnCar,enter,leave}=await import(document.querySelector('script[src^="city3d.js"]').src.replace('city3d.js','city-cars.js'));const h=G.hero.position,c=spawnCar(0,'#294653',h.x+1,h.z);enter(c);tick(4);
if(G.season.traveler?.parent!==c.g||!G.season.traveler.userData.cityVehicleSeat)throw Error('journey rider not seated');
for(let i=0;i<30;i++){c.g.position.x+=.6;tick(1)}
if((G.season.active.traveled||0)<12)throw Error('distance not recorded '+G.season.active.traveled);
const q=G.season.point('store');c.g.position.set(q.x,0,q.z);tick(4);leave(true);go(q);resolve();
if(G.season.state().done['main-16']?.evidence?.type!=='journey')throw Error('journey evidence missing');
return {counts:G.season.counts(),done:Object.keys(G.season.state().done),cash:G.s.cash,places:uniquePlaces.length,duplicate:!G.season.start('misc-4')};
});console.log(out,errors);assert.equal(out.counts.main,16);assert.equal(out.counts.misc,1);assert.equal(out.cash,90);assert.equal(out.duplicate,true);assert.deepEqual(errors,[]);console.log('PASS live mission journal, cinematic question, actual home navigation, physical carrying, save slot, optional payout/drop and duplicate protection');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
