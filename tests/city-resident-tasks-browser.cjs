// Actual City entry, route adapter, persisted save slots and native cart path.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
async function restoreSlot(page,slot){
 const marker=String(Math.random());await page.evaluate(marker=>window.__residentTestDocument=marker,marker);
 const benign=e=>/ERR_ABORTED|Execution context was destroyed|frame was detached|navigation/i.test(e.message);
 const nav=page.waitForNavigation({waitUntil:'domcontentloaded',timeout:60000}).catch(e=>{if(!benign(e))throw e});
 await page.evaluate(slot=>window.__city.loadSaveSlot(slot),slot).catch(e=>{if(!benign(e))throw e});
 await nav;
 await page.waitForFunction(marker=>window.__residentTestDocument!==marker&&window.__city?.playing&&window.__city.residentAI,marker,{timeout:60000});
}

(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:844,height:390},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#loading',{state:'detached',timeout:60000});await p.locator('#gs [data-a=new]').click();await p.waitForFunction(()=>window.__city?.playing&&window.__city.residentAI);
 const before=await p.evaluate(()=>{const G=window.__city;G.endCine();G.paused=true;
  const loop=G.hooks.find(f=>f.toString().includes('const w=weather(G.s.clock)')),off=G.hooks.find(f=>f.toString().includes('populationHour=stamp'));
  if(!loop||!off)throw Error('Resident hooks missing');
  const n=G.residentAI.active.find(n=>G.businessDirectory.operatorShop.has(n.rid)&&n.record.job!=='unemployed'&&n.record.job!=='retired');
  if(!n)throw Error('No active resident business operator');
  G.s.clock=((n.record.shiftStart+1-16+24)%24)*40+1920;n.replanPending=true;n.activity=null;n.activityTarget=null;n.squat=false;n.activityOverride=null;n.wait=0;
  for(let j=0;j<35;j++)loop(.03,j*.03);
  const m=G.population.memory(n.rid),t=G.residentAI.getTask(n.rid);
  if(!t||t.kind!=='work'||!t.target.businessId)throw Error('No actual work task '+JSON.stringify(t));
  const oldId=t.id,oldTarget={...t.target};G.s.clock+=41;for(let j=0;j<35;j++)loop(.03,j*.03);
  const continued=G.residentAI.getTask(n.rid)?.id===oldId;
  // Offscreen deferred goals must not teleport or transact merely due to time.
  off();const r=G.population.records.find(r=>r.role==='civilian'&&!G.population.active.has(r.id)&&r.job!=='judge');
  const mem=G.population.memory(r.id),offBefore={loc:{...mem.location},cash:mem.cash,task:mem.actorTask?.id,phase:mem.actorTask?.phase};
  G.s.clock+=40;off();const offAfter={loc:{...mem.location},cash:mem.cash,phase:mem.actorTask?.phase};
  const work={rid:n.rid,id:t.id,target:oldTarget,cash:m.cash??n.record.cash,location:{...m.location},continued,offBefore,offAfter};
  G.writeSaveSlot(1);return work
 });
 assert.equal(before.continued,true);assert.equal(before.offBefore.phase,'deferred');assert.equal(before.offAfter.phase,'deferred');assert.deepEqual(before.offBefore.loc,before.offAfter.loc);assert.equal(before.offBefore.cash,before.offAfter.cash);
 await restoreSlot(p,1);
 await p.waitForFunction(rid=>window.__city.residentAI.active.some(n=>n.rid===rid&&n.taskId===window.__city.residentAI.getTask(rid)?.id),before.rid,{timeout:60000});
 const work=await p.evaluate(before=>{const G=window.__city;G.endCine();G.paused=true;const n=G.residentAI.active.find(a=>a.rid===before.rid),m=G.population.memory(n.rid),t=G.residentAI.getTask(n.rid),loop=G.hooks.find(f=>f.toString().includes('const w=weather(G.s.clock)'));
  const restored={id:t.id,target:{...t.target},position:{x:n.g.position.x,z:n.g.position.z},cash:m.cash??n.record.cash};let count=0;G.events.on('resident-work',e=>{if(e.actorId===n.rid)count++});
  // Advance actual scene actor to its assigned destination; real loop owns settlement.
  n.g.position.set(t.target.x,0,t.target.z);n.route=[t.target];n.routeIndex=0;n.tx=t.target.x;n.tz=t.target.z;n.wait=0;n.replanPending=false;n.squat=false;n.activityOverride=null;
  for(let j=0;j<20;j++)loop(.1,j*.1);const complete=G.residentAI.getTask(n.rid),paid=m.cash;
  for(let j=0;j<20;j++){n.wait=0;loop(.1,j*.1)}
  const after=m.cash;
  // Save a completed work record to verify it remains terminal on Continue.
  G.writeSaveSlot(2);return{restored,outcome:complete.outcome,phase:complete.phase,count,paid,after}
 },before);
 assert.equal(work.restored.id,before.id);assert.deepEqual(work.restored.target,before.target);assert.equal(work.restored.cash,before.cash);assert.ok(Math.hypot(work.restored.position.x-before.location.x,work.restored.position.z-before.location.z)<6,'restore keeps saved observed scene position');assert.equal(work.phase,'completed');assert.equal(work.outcome,'work-credited');assert.equal(work.count,1);assert.ok(work.paid>before.cash);assert.equal(work.after,work.paid);
 await restoreSlot(p,2);
 const final=await p.evaluate(before=>{const G=window.__city;G.endCine();G.paused=true;const n=G.residentAI.active.find(a=>a.rid===before.rid),m=G.population.memory(n.rid),t=G.residentAI.getTask(n.rid);
  const shopper=G.residentAI.active.find(a=>a.rid!==n.rid&&!a.down&&!a.crew&&!a.cop),sm=G.population.memory(shopper.rid),door=G.places.store.door,loop=G.hooks.find(f=>f.toString().includes('sessions.size>=4'));sm.cash=30;shopper.activity='shopping';shopper.goal='errands';shopper.activityOverride=null;shopper.squat=false;shopper.shoppingCompleteUntil=0;sm.shoppingCompleteUntil=0;shopper.g.position.set(door.x,0,door.z);
  loop(.1,0);const session=G.shoppingSessions.get(shopper);if(!session)throw Error('No actual cart session');
  const shoppingTask=G.residentAI.getTask(shopper.rid);let purchases=0;G.events.on('shopping',e=>{if(e.actorId===shopper.rid)purchases++});
  // Advance cart through each native target and checkout, not the task settlement API.
  for(let i=0;i<20&&G.shoppingSessions.has(shopper);i++){const s=G.shoppingSessions.get(shopper),q=s.targets[s.index];shopper.g.position.set(q.x,0,q.z);loop(1.2,i*1.2)}
  const spent=sm.cash,outcome=G.residentAI.getTask(shopper.rid)?.outcome;
  shopper.g.position.set(door.x,0,door.z);shopper.shoppingCompleteUntil=0;for(let i=0;i<5;i++)loop(.1,i*.1);
  G.writeSaveSlot(3);return{work:{id:t.id,phase:t.phase,cash:m.cash},shop:{rid:shopper.rid,id:shoppingTask.id,outcome,remaining:spent,after:sm.cash,purchases,session:G.shoppingSessions.has(shopper)}}
 },before);
 assert.deepEqual(final.work,{id:before.id,phase:'completed',cash:work.paid});assert.equal(final.shop.outcome,'purchase');assert.equal(final.shop.purchases,1);assert.ok(final.shop.remaining<30);assert.equal(final.shop.after,final.shop.remaining);assert.equal(final.shop.session,false);
 await restoreSlot(p,3);
 const cartReload=await p.evaluate(shop=>{const G=window.__city;G.endCine();G.paused=true;const n=G.residentAI.active.find(a=>a.rid===shop.rid),m=G.population.memory(n.rid),door=G.places.store.door,loop=G.hooks.find(f=>f.toString().includes('sessions.size>=4'));
 const saved=G.residentAI.getTask(n.rid),receipt=saved?.id===shop.id?saved:m.lastActorTask;
 // Try to restart via existing physical grocery door after a new JS instance.
 n.activity='shopping';n.goal='errands';n.squat=false;n.activityOverride=null;n.shoppingCompleteUntil=0;n.g.position.set(door.x,0,door.z);
 for(let i=0;i<6;i++)loop(.1,i*.1);
 return {cash:m.cash,receipt:{id:receipt?.id,phase:receipt?.phase,outcome:receipt?.outcome},hasCart:G.shoppingSessions.has(n),actualCooldown:(m.shoppingCompleteUntil||0)>G.s.clock};
 },final.shop);
 assert.equal(cartReload.cash,final.shop.remaining);assert.deepEqual(cartReload.receipt,{id:final.shop.id,phase:'completed',outcome:'purchase'});assert.equal(cartReload.hasCart,false);assert.equal(cartReload.actualCooldown,true);
 assert.deepEqual(errors,[]);console.log('PASS actual City resident Save/Continue, durable target/position, deferred offscreen, once-only work and native cart checkout',before,work,final,cartReload);
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
