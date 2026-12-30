const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'detached',timeout:120000});await page.locator('#gs [data-a=new]').tap();await page.waitForFunction(()=>window.__city?.playing&&window.__city.homeLife&&window.__city.habitatFloors?.unitsFor);
const result=await page.evaluate(async()=>{
 const G=window.__city;G.endCine();G.paused=true;G.homeLife.onSave(G.s);G.s.clock=330;const {setTask}=await import('./cardinal-actor-tasks.js?v=3'),ready=n=>n.record?.role==='civilian'&&!n.down&&!n.crew&&!n.angry&&!n.calling&&!n.squat&&!n.activityOverride;
 const moduleLoop=G.hooks.find(f=>f.toString().includes('for(const [n,v] of [...visits])update(n,v'));
 const floors=G.hooks.find(f=>f.toString().includes('G.floorAction=null'));
 const buildings=G.hooks.find(f=>f.toString().includes('scanT-=dt'));
 if(!moduleLoop||!floors||!buildings)throw Error('No residential engine');
 const home=G.residentAI.active.find(n=>ready(n)&&G.homeLife.homeTarget(n));
 const target=G.homeLife.homeTarget(home);G.hero.position.set(target.x,0,target.z+3);home.g.position.set(target.x,0,target.z);
 const m=G.population.memory(home.rid),task=setTask(m,home.rid,{key:'test-home',kind:'home',scope:'routine',target},G.s.clock);home.activityOverride=null;home.taskId=task.id;
 if(!G.homeLife.arrival(home,task))throw Error('Could not begin actual doorway arrival');
 const started=G.homeLife.active.get(home)?.phase;let tt=0,phases=[];const tick=()=>{for(const f of [floors,buildings,moduleLoop])f(.1,tt+=.1);const v=G.homeLife.active.get(home);if(v&&phases.at(-1)!==v.phase)phases.push(v.phase)};
 for(let i=0;i<750&&G.homeLife.active.get(home)?.phase!=='room';i++)tick();
 const stage=G.homeLife.active.get(home),inside={phase:stage?.phase,position:home.g.position.toArray(),visible:home.g.visible,task:task.phase,last:m.lastResidence,phases,buildingId:target.buildingId,floor:target.floor,room:target.unitId,started};
 if(stage?.phase!=='room')throw Error('Home route failed '+JSON.stringify({...inside,state:stage&&{...stage,path:stage.path?.slice(0,5)}}));
 // A resident genuinely occupies its own floor; reveal it in the actual occupied floor.
 const e=G.habitatFloors.registered.get(target.buildingId)||G.habitatFloors.register(G.buildings.find(b=>b.id===target.buildingId),G.buildingInteriors.stream(G.buildings.find(b=>b.id===target.buildingId)));
 G.habitatFloors.setFloor(target.buildingId,target.floor);tick();inside.visibleOnFloor=home.g.visible;inside.heroFloor=G.habitatFloors.active?.floor;
 inside.unitBounds=G.habitatFloors.active?.units.find(u=>u.id===target.unitId)?.bounds;
 const saved=JSON.parse(JSON.stringify(m.homeVisit));inside.saved=saved;G.writeSaveSlot(1);
 // Reconstruct the actual persisted room visit with no new request or teleport
 // within a live traversal.
 G.homeLife.onSave({});G.homeLife.onSave(G.s);home.g.position.set(target.x,0,target.z);m.homeVisit=saved;inside.restored=G.homeLife.restore(home,m);inside.restoredPosition=home.g.position.toArray();
 // Use the actual gas shop panel, pocket inventory, then NPC dialogue.
 G.habitatFloors.setFloor(target.buildingId,0);G.hero.position.set(308,0,58);G.s.cash=25;G.s.items=[];
 const shopLoop=G.hooks.find(f=>f.toString().includes("label:'Gas station'"));shopLoop(.1,tt);if(G.action?.label!=='Gas station')throw Error('Gas station action not available');G.action.run();
 const button=label=>[...document.querySelectorAll('#panel button')].find(x=>x.textContent.includes(label));const lighter=button('Lighter');if(!lighter)throw Error('No lighter at gas station');lighter.click();
 const bought={cash:G.s.cash,count:G.lighter.count(),item:G.s.items[0]};
 G.inventory.open();const pocket=document.getElementById('cityUnifiedWheel').textContent.includes('Lighter × 1');G.inventory.close();
 const friend=G.residentAI.active.find(n=>n!==home&&ready(n));G.hero.position.set(22,0,22);friend.g.position.set(22.9,0,22);G.lighter.request(friend);G.talk(friend);
 const gift=button('Give lighter');if(!gift)throw Error('No lighter dialogue');gift.click();
 const gifted={count:G.lighter.count(),received:G.population.memory(friend.rid).lightersReceived,pocket};
 // Select a home meetup through the same public API used by the Talk menu.
 G.s.clock=5*40+960;home.squat=true;let visitor=null,meet=null;
 for(const n of G.residentAI.active)delete G.population.memory(n.rid).homeMeetup;
 for(const n of G.residentAI.active.filter(n=>n!==home&&ready(n)&&n.record.shiftEnd<21)){const q=G.homeLife.schedule(n,'home');if(q){visitor=n;meet=q;break}}if(!meet)throw Error('No eligible friend for controlled meetup '+JSON.stringify(G.residentAI.active.slice(0,10).map(n=>({rid:n.rid,squat:n.squat,activity:n.activityOverride,role:n.record?.role,hazard:n.hazard,position:n.g.position.toArray()}))));
 const host=G.residentAI.active.find(n=>n.rid===meet.host),dest={...meet.target,meetupId:meet.id,meetupHost:meet.host,meetupVisitor:meet.visitor,meetupLocation:'home'};
 G.hero.position.set(dest.x,0,dest.z+3);
 for(const [n,offset] of [[visitor,.20],[host,-.20]]){
  n.g.position.set(dest.x+offset,0,dest.z);n.activityOverride=null;n.wait=0;
  const t=setTask(G.population.memory(n.rid),n.rid,{key:'test-'+meet.id,kind:'social',scope:'activity',target:dest},G.s.clock);n.taskId=t.id;
  if(!G.homeLife.arrival(n,t))throw Error('Could not start meetup traversal for '+n.rid)
 }
 for(let i=0;i<1200&&(!G.population.memory(visitor.rid).lastCompletedMeetup||!G.population.memory(host.rid).lastCompletedMeetup);i++)tick();
 const meeting={id:meet.id,visitor:G.population.memory(visitor.rid).lastCompletedMeetup,host:G.population.memory(host.rid).lastCompletedMeetup,visitorPhase:G.homeLife.active.get(visitor)?.phase,hostPhase:G.homeLife.active.get(host)?.phase,visitorAt:visitor.g.position.toArray(),hostAt:host.g.position.toArray(),sameUnit:G.homeLife.active.get(visitor)?.target.unitId===G.homeLife.active.get(host)?.target.unitId};
 return {inside,bought,gifted,meeting}
}).catch(e=>{console.error('PAGE ERRORS',errors);throw e});
console.log(JSON.stringify({result,errors},null,2));assert.equal(result.inside.started,'entry');assert.equal(result.inside.phase,'room');assert.equal(result.inside.task,'completed');assert.equal(result.inside.last.unitId,result.inside.room);assert.ok(result.inside.position[1]>0);assert.equal(result.inside.visible,false);assert.equal(result.inside.visibleOnFloor,true);assert.equal(result.inside.restored,true);assert.ok(Math.abs(result.inside.restoredPosition[1]-result.inside.position[1])<.011);assert.equal(result.bought.cash,22);assert.equal(result.bought.count,1);assert.equal(result.gifted.count,0);assert.equal(result.gifted.received,1);assert.equal(result.gifted.pocket,true);assert.equal(result.meeting.visitor,result.meeting.id);assert.equal(result.meeting.host,result.meeting.id);assert.equal(result.meeting.sameUnit,true);assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
