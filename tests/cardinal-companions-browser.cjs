/* Real game pages exercising Cardinal adapters through native command/assignment controllers. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,open,root}=require('./vector-browser.cjs')
const path=require('node:path');
(async()=>{
 const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio','--disable-dev-shm-usage']});
 const selected=process.env.CARDINAL_GAME||'all';
 async function pageFor(file){const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));await p.goto('http://127.0.0.1:'+port+'/'+file,{waitUntil:'domcontentloaded'});return {p,errors}}
 try {
  if(['all','vector'].includes(selected)){const {page:p,errors}=await open(browser,port,'Frontline');try{
   const result=await p.evaluate(()=>{const v=window.__vs;v.action('mission');const first=VectorCardinal.snapshot();v.action('hold');for(let i=0;i<30;i++)v.update(.06);const second=VectorCardinal.snapshot();
    return {mission:first.mission.active,completed:first.mission.completed,decisions:second.companion.decisions,hold:v.bots.filter(b=>b.alive&&b.team===0).some(b=>b.order?.kind==='hold')}});
   assert.equal(result.mission,1);assert.equal(result.completed,0);assert.equal(result.decisions,2);assert.equal(result.hold,true);assert.deepEqual(errors,[]);console.log('PASS real Vector Strike match command and hold override',result);
  }finally{await p.close()}}
  if(['all','qicube'].includes(selected)){const {p,errors}=await pageFor('qicube.html?debug');try{
   await p.waitForFunction(()=>QI?.world?.cardinalCompanions&&QI.world.everyone,null,{timeout:45000});await p.locator('#new').tap();await p.locator('#skip').tap();await p.waitForFunction(()=>QI.mode==='play'&&QI.world?.S?.recs?.length);
   const out=await p.evaluate(()=>{
    const Q=QI,W=Q.world,R=W.cardinalCompanions,s=W.S;const n=Q.folk.find(n=>n.hp>0&&!n.down);
    Q.state.lore=Q.state.lore||{skills:[],flags:{},cult:[]};Q.state.lore.cult=[n.name];
    // Group orders use the real faction-wide native state.
    const follow=R.issue('follow'),hold=R.issue('hold'),guard=s.all;
    const site=Object.entries(s.sites).find(([id,s])=>s.status==='active'&&s.kind!=='village');
    const order=R.issue('mission',{actorIds:['f:'+n.name],plan:CardinalCompanions.plans.qicube('test-scout','scout'),args:{type:'scout',site:site[0]}});
    const trip=s.trips?.at(-1);return {follow:follow.ok,hold:hold.ok,guard,order:order.ok,active:order.status,away:!!n.away,actualTrip:trip?.type==='scout',intel:!!site[1].intel,missionComplete:R.snapshot().mission.completed,orderId:order.id}
   });assert.ok(out.follow&&out.hold&&out.order&&out.actualTrip&&out.away);assert.equal(out.guard,'guard');assert.equal(out.active,'active');assert.equal(out.missionComplete,0);
   const arrived=await p.evaluate(id=>{
     const Q=QI,W=Q.world,R=W.cardinalCompanions,trip=W.S.trips.at(-1),site=W.S.sites[trip.site];
     // Advance the two actual simulation leg deadlines (not the reward/result state).
     const advance=()=>{for(const f of Q.EX.tick)f(1.6)};
     trip.t=0;advance();const mid=R.task(id)?.status,scouted=!!site.intel;
     trip.t=0;advance();const final=R.task(id)?.status;
     return {mid,scouted,final,remaining:W.S.trips.includes(trip),returned:trip.cardinalReturned};
   },out.orderId);
   assert.equal(arrived.mid,'active');assert.equal(arrived.scouted,true);assert.equal(arrived.final,'completed');assert.equal(arrived.remaining,false);assert.equal(arrived.returned,true);assert.deepEqual(errors,[]);console.log('PASS real QiCube faction and expedition controllers',out,arrived);
  }finally{await p.close()}}
  if(['all','city'].includes(selected)){const {p,errors}=await pageFor('city.html?debug');try{
   await p.waitForSelector('#loading',{state:'detached',timeout:45000});await p.locator('#gs [data-a=new]').tap();await p.evaluate(()=>{[...document.body.children].find(e=>e.style.zIndex==='18'&&!e.hidden)?.click()});await p.waitForFunction(()=>__city?.playing&&__city?.jobs?.story?.list[0]?.name==='The Keys Still Fit'&&__city?.people?.length>50,null,{timeout:45000});
   const out=await p.evaluate(()=>{
     const G=__city;const free=G.people.find(n=>!n.down&&!n.angry&&!n.cop&&!n.vehicle&&!n.crew&&!n.squat&&!n.activityOverride);G.s.contacts=[free.name];G.jobs.callCrew();const R=G.jobs.cardinalCompanions;
     if(G.jobs.story.live<0){G.jobs.story.mark(0);const o=G.objective;if(o&&Number.isFinite(o.x)&&Number.isFinite(o.z)){G.hero.position.set(o.x,0,o.z);G.jobs.story.begin(0)}}
     const started=G.jobs.story.live>=0;
     const r=R.issue('mission',{plan:CardinalCompanions.plans.city('story-'+G.jobs.story.live)});
     return {started,crew:G.jobs.crew.members.length,registered:R.snapshot().companion.agents,order:G.jobs.crew.order,accepted:r.ok,reason:r.reason,success:R.snapshot().mission.completed}
   });assert.ok(out.crew>0&&out.registered>0);assert.equal(out.success,0);assert.equal(out.started,true);assert.equal(out.accepted,true);assert.equal(out.order,'mission');assert.deepEqual(errors,[]);console.log('PASS real City crew controller and actual mission gating',out);
  }finally{await p.close()}}
  if(['all','murim'].includes(selected)){const {p,errors}=await pageFor('murim.html');try{
   await p.locator('#newGame').tap();await p.locator('#saveSlots button').first().tap();await p.waitForFunction(()=>window.__starlandState()?.npcs?.length>100,null,{timeout:90000});
   if(await p.locator('#storySkip').isVisible())await p.locator('#storySkip').tap();
   const result=await p.evaluate(()=>{
    const s=__starlandState(),C=MurimCore,S=MurimSociety,fol=s.npcs.find(n=>C.living(n)&&!n.injury?.down&&n.native),issuer=s.npcs.find(n=>C.living(n)&&n.native&&n.id!==fol.id);s.followers.push(fol.id);
    const m=S.mission(s,issuer,'Protection'),order=S.command(s,'mission',fol.id,m.id),initial=S.cardinal(s).task(order.id),double=S.command(s,'mission',fol.id,m.id);
    let before=s.silver;fol.xp=(fol.xp||0)+m.target;S.tick(s,1.6);const after=s.silver;S.tick(s,1.6);
    return {order:order.ok,initial:initial?.status,duplicate:double.ok,native:m.status,reward:after-before,expected:m.reward,noDuplicate:s.silver===after,cardinal:S.cardinal(s).task(order.id)?.status}
   });
   assert.ok(result.order&&result.noDuplicate);assert.equal(result.initial,'active');assert.equal(result.duplicate,false);assert.equal(result.native,'Completed');assert.equal(result.reward,result.expected);assert.equal(result.cardinal,'completed');assert.deepEqual(errors,[]);console.log('PASS real Starland faction assign/XP predicate/reward',result);
  }finally{await p.close()}}
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
