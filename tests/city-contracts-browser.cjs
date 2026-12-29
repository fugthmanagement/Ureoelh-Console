// Actual phone UI, stage markers, reload, inventory handover, and real activity entrance/table routes.
// A deterministic seeded local test save supplies an existing customer and legitimate stock only;
// no completion status or payout is preset. Travel jumps are test-only ferrying.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
try{const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.text().startsWith('CONTRACT TEST:'))console.log(e.text())});await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
await page.addInitScript(()=>{if(sessionStorage.getItem('contract-seeded'))return;sessionStorage.setItem('contract-seeded','1');localStorage.setItem('ureoelh-citybreakout3d',JSON.stringify({savedAt:Date.now(),x:22,z:22,clock:0,chapter:2,cash:500,bank:0,rep:5,contacts:['Repeat Customer','Reliable Friend'],contactProfiles:{'Repeat Customer':{type:'customer',risk:'low',trust:35},'Reliable Friend':{type:'friend',risk:'low',trust:25}},customers:[{name:'Repeat Customer',purchases:2,total:80,loyalty:35}],phone:true,owned:['Fists'],weapon:'Fists',hp:100,hustle:{g:0,bags:8,size:3,debt:0,who:null,left:0,cut:[]}}))});
const url='http://127.0.0.1:'+server.address().port+'/city.html?debug';
async function resume(){await page.waitForSelector('#loading',{state:'detached',timeout:45000});await page.locator('#gs [data-a=cont]').tap();await page.waitForFunction(()=>window.__city?.playing&&window.__city?.people?.length>50)}
const helper=()=>{const G=window.__city,S=()=>G.s,$=id=>document.getElementById(id),check=(v,m)=>{if(!v)throw Error(m)},out=x=>console.log('CONTRACT TEST: '+x);let t=0;
 const tick=(n=1,dt=.08)=>{for(let i=0;i<n;i++){if(!G.playing||G.cine||G.minigameActive)break;t+=dt;S().clock+=dt;G.action=null;G.hooks.forEach(f=>f(dt,t))}};
 const click=(sel,regex)=>{const b=[...document.querySelectorAll(sel+' button')].find(b=>!b.hidden&&regex.test(b.textContent.trim()));check(!!b,'Missing '+regex+' in '+sel+' · '+document.querySelector(sel)?.textContent.slice(0,240));b.click();tick(1)};
 const panel=r=>{check(!$('panel').hidden,'Panel is closed for '+r);click('#panel',r)};
 const phone=()=>{tick(1);if($('citySmartphone'))return;$('moreBtn').click();const b=[...$('tray').querySelectorAll('button')].find(x=>x.textContent.trim()==='📱');check(!!b&&!b.hidden,'Phone unavailable');b.click();tick(1)};
 const contacts=()=>{phone();click('#citySmartphone',/Contacts$/);check(!$('panel').hidden&&!G.phoneOpen,'Contacts left phone stuck open')};
 const travel=p=>{check(Number.isFinite(p?.x+p?.z),'Invalid destination');G.hero.position.set(p.x,0,p.z);G.resetMovement?.();tick(2)};
 const place=k=>travel(G.places[k].door);
 const action=(regex)=>{tick(2);check(regex.test(G.action?.label||''),'Expected '+regex+' got '+G.action?.label+' at '+G.hero.position.x+','+G.hero.position.z);check(!$('act').hidden,'Hidden Action');$('act').click();tick(9)};
 const dismiss=()=>{if(!$('missionComplete').hidden)$('missionComplete').click();tick(2)};
 const journal=()=>{phone();click('#citySmartphone',/Missions$/)};
 return {G,S,$,check,out,tick,click,panel,phone,contacts,travel,place,action,dismiss,journal}
};
await page.goto(url,{waitUntil:'domcontentloaded'});await resume();
const setup=await page.evaluate(({src})=>{const h=(0,eval)('('+src+')')(),{G,S,check,contacts,panel,place,action}=h;
 contacts();panel(/^Repeat Customer$/);panel(/^Call$/);panel(/Offer a return order/);panel(/Accept contract/);check(G.contracts.active?.stage==='briefing','Return contract not accepted');const id=G.contracts.active.id;
 place('store');action(/Read briefing/);panel(/Accept delivery objective/);check(G.contracts.active.stage==='delivery','No delivery stage');return {id,pay:G.contracts.active.pay,cash:S().cash,bags:S().hustle.bags,purchases:S().customers[0].purchases,marker:G.side.list().some(m=>m.missionKey===id)}
},{src:helper.toString()});console.log('Contract before Continue',setup);assert.ok(setup.marker);
await page.reload({waitUntil:'domcontentloaded'});await resume();
const result=await page.evaluate(({src,setup})=>{const {G,S,$,check,out,tick,click,panel,phone,contacts,travel,place,action,dismiss,journal}=(0,eval)('('+src+')')();
 check(G.contracts.active?.id===setup.id&&G.contracts.active.stage==='delivery','Resume lost contract stage');check(S().cash===setup.cash,'Reload changed cash');place('diner');action(/^Deliver/);panel(/Hand it over/);check(S().cash===setup.cash+setup.pay&&S().hustle.bags===setup.bags-1,'Reopened contract did not pay and consume once');check(S().customers[0].purchases===setup.purchases+1,'Customer history missing');check(!G.contracts.active&&!G.side.list().some(m=>m.missionKey===setup.id),'Contract marker not cleared');check(S().cityContracts.find(c=>c.id===setup.id)?.status==='completed','Canonical contract history not updated after reload');dismiss();out('repeat contract after Continue');
 // Real friend job, actual scouting gems gathered, then separate parcel handover.
 contacts();panel(/^Reliable Friend$/);panel(/^Call$/);panel(/Ask about a job/);panel(/Accept contract/);const j=G.contracts.active;place('chop');action(/Read briefing/);panel(/Scout it first/);const cash=S().cash;
 const gems=G.scene.children.filter(m=>m.visible&&m.geometry?.type==='OctahedronGeometry');check(gems.length===3,'Scout gems missing');for(const m of gems)travel({x:m.position.x,z:m.position.z});check(S().cash===cash+120&&j.scouted,'Scouting not paid once');place('chop');action(/Read briefing/);check(!$('panel').textContent.includes('Scout it first'),'Scout reward repeatable');panel(/Accept delivery objective/);place('phone');action(/^Deliver/);panel(/Hand it over/);check(j.status==='completed'&&!G.contracts.active,'Friend delivery not resolved');dismiss();out('friend job and scouting');
 // Legacy repeat delivery via phone app: no payment until actual handover and enough stock.
 phone();click('#citySmartphone',/Licks & Buyers$/);panel(/Repeat Customer.*bought/);const o=S().repeatOrder;check(!!o,'Repeat order missing');const cash2=S().cash,bags=S().hustle.bags,n=S().customers[0].purchases;travel(o);action(/Hand it over/);check(S().cash===cash2,'Automatic payout on arrival');panel(/Confirm handover/);check(!S().repeatOrder&&S().cash===cash2+o.price&&S().hustle.bags===bags-o.units&&S().customers[0].purchases===n+1,'Repeat delivery transaction incorrect');check(!G.side.list().some(m=>m.missionKey===o.id),'Repeat marker still active');out('repeat buyer delivery');
 // Journal routes open actual named interiors and expose genuine game table actions.
 const activity=[];
 for(const [label,k,expected] of [['Dice Alley','dice',['Play dice']],['Five-card draw','cards',['Play poker','Play roulette','Play pool']]]){journal();panel(new RegExp('^'+label+'$'));place(k);check(!G.side.list().some(h=>h.type==='activity'),'Navigation-only marker still active at destination');action(/Open|Enter/);const r=G.cityOverhaul.namedRooms.get(k);check(Math.abs(G.hero.position.x-r.x)<r.w,'Activity door did not open real interior');
 for(const label of expected){const spot=r.spots.find(s=>s.label===label);check(!!spot,'Missing table '+label);travel(spot);check(G.action?.label===label,'Table action was shadowed: '+label+' by '+G.action?.label);activity.push(label)}
 const exit=r.spots.find(s=>/Exit building/.test(s.label));travel(exit);action(/^Exit building/)}
 out('activity table routes '+activity.join(', '));
 return {cash:S().cash,bags:S().hustle.bags,purchases:S().customers[0].purchases,contracts:S().cityContracts.map(c=>({kind:c.kind,status:c.status,stage:c.stage})),scouted:Object.keys(S().scoutedContracts||{}).length,activity};
},{src:helper.toString(),setup});
console.log('Contract result',result,errors);assert.equal(result.contracts.filter(c=>c.status==='completed').length,2);assert.equal(result.scouted,1);assert.equal(result.activity.length,4);assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
