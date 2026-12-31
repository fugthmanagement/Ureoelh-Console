// End-to-end mission campaign through city.html. Use controlled positioning only to
// avoid spending hours walking the map; all start, dialogue, pickups, sales, jobs,
// heist interactions, law timers, handovers and reward transactions run real controls.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.text().startsWith('MISSION TEST:'))console.log(e.text())});await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'detached',timeout:45000});
 await page.locator('#gs [data-a=new]').tap();await page.evaluate(()=>{window.__city.endCine?.()});await page.waitForFunction(()=>window.__city?.playing&&window.__city?.people?.length>50);
 const result=await page.evaluate(async()=>{
  const {move}=await import('/city3d.js?v=315');
  const G=window.__city,S=()=>G.s,$=id=>document.getElementById(id),log=(x)=>console.log('MISSION TEST: '+x),check=(b,msg)=>{if(!b)throw Error(msg)},re=(s)=>typeof s==='string'?new RegExp(s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&'),'i'):s;
  let t=0;const tick=(n=1,dt=.08)=>{for(let i=0;i<n;i++){if(!G.playing||G.cine||G.minigameActive)break;t+=dt;S().clock+=dt*(S().settings?.mods?.fastClock?8:1);G.action=null;for(const f of G.hooks)f(dt,t)}};
  function skipArc(){for(let i=0;i<10&&G.authoredStory?.scene;i++){const b=[...$('cityStoryScene').querySelectorAll('button')].find(x=>x.textContent==='Skip scene');check(b,'Authored story skip missing');b.click();tick(3)}}
  function dismiss(){skipArc();if(!$('missionComplete').hidden)$('missionComplete').click();for(let i=0;i<20&&!$('talkBox').hidden;i++)$('talkBox').click();if(G.cine){const reel=$('cityLiveCinematic');check(!!reel,'cinematic reel missing');reel.click()}tick(2)}
  function clickIn(sel,label){const pattern=re(label),btn=[...document.querySelectorAll(sel+' button')].find(b=>!b.hidden&&pattern.test(b.textContent.trim()));check(!!btn,'Missing button '+label+' in '+sel+' · '+document.querySelector(sel)?.textContent.slice(0,220));btn.click();tick(1)}
  function panel(label){check(!$('panel').hidden,'Expected panel for '+label+' · '+G.action?.label);clickIn('#panel',label)}
  function dismissPanel(){if(!$('panel').hidden)panel(/^Close$/)}
  function travel(p){check(Number.isFinite(p?.x+p?.z),'Invalid travel target');G.hero.position.set(p.x,p.y||0,p.z);G.resetMovement?.();tick(2)}
  function place(k){travel(G.places[k].door)}
  function walkTo(p){for(let i=0;i<160;i++){const h=G.hero.position,dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz);if(d<.14)return;move(h,dx/d*Math.min(.20,d),dz/d*Math.min(.20,d),.4);tick(1,.06)}throw Error('Physical home route blocked at '+G.hero.position.toArray()+' to '+JSON.stringify(p))}
  function enterHome(){travel(G.places.home.door);action(/Go inside|Enter/);for(let i=0;i<60&&G.cityLandmarks.busy;i++)tick(3,.1);check(G.cityLandmarks.insideLandmark('home'),'Exterior home door did not enter');if(G.homeApartment&&!G.homeApartment.contains()){const entry=G.homeApartment.entry();check(!G.chapterOne.homeInside(),'Lobby incorrectly counted as apartment');walkTo(entry);action(/Open apartment door/);walkTo(G.homeApartment.room.homeUnit.inside)}tick(3);check(G.chapterOne.homeInside(),'Actual family unit not entered')}
  function exitHome(){if(G.homeApartment?.contains()){travel(G.homeApartment.room.homeUnit.inside);action(/Open apartment door/);walkTo(G.homeApartment.entry());walkTo(G.homeApartment.lobby())}else{const room=G.shop.rooms.home;travel(G.chapterOne.homePoint(0,room.d/(room.scaleZ||1)-1))}action(/^Exit/);for(let i=0;i<60&&G.cityLandmarks.busy;i++)tick(3,.1);check(!G.cityLandmarks.insideLandmark('home'),'Home exit did not finish')}

  function action(label,{settle=true}={}){tick(2);check(!!G.action&&re(label).test(G.action.label),'Expected Action '+label+' got '+(G.action?.label||'none')+' at '+G.hero.position.x+','+G.hero.position.z);check(!$('act').hidden,'Action is hidden: '+G.action.label);$('act').click();if(settle)tick(9,.08)}
  function phone(){tick(1);if($('citySmartphone'))return;$('moreBtn').click();const b=[...$('tray').querySelectorAll('button')].find(x=>x.textContent.trim()==='📱');check(!!b&&!b.hidden,'Phone button missing');b.click();tick(1)}
  function journal(){phone();if($('citySmartphone'))clickIn('#citySmartphone',/^🎬Missions$/);else panel(/Mission journal/i);check($('panel').textContent.includes('Mission journal'),'Journal did not open')}
  function startMain(n){journal();panel(new RegExp(G.jobs.story.list[n].name));const p=G.objective;travel(p);action(new RegExp('Start '+G.jobs.story.list[n].name),{settle:false});tick(4);dismiss();check(G.jobs.story.live===n,'Story did not start '+n);log('started '+G.jobs.story.list[n].name)}
  function clearHeat(){if(G.storyHeatClear())return;travel({x:-286,z:110});for(let i=0;i<6&&!G.storyHeatClear();i++)tick(90,.35);check(G.storyHeatClear(),'Police search did not end through simulated time')}
  const C=()=>S().storyArc,main=[];function finishMain(n){clearHeat();if(n>1){check(C()?.stage==='handover','First objective did not advance: '+C()?.stage);travel(G.objective);action(/^Meet /);skipArc();panel(n===2?/Settle the mission inventory/:/Resolve it quietly/);tick(3)}
   check(C().stage==='return','Final return did not unlock');if(n===1){enterHome();travel(G.chapterOne.homePoint(2.4,.8))}else travel(G.objective);action(/Talk to family/);skipArc();if(n===1){panel(/Pay the \$2500 rent/);if(G.gamePayments)panel(/Pay from Cash/)};skipArc();tick(7);check(S().mission===n+1,'Story completion mismatch '+n);check(!$('missionComplete').hidden,'Completion not shown');main.push(G.jobs.story.list[n].name);dismiss();if(n===1)exitHome();log('completed '+main.at(-1)+' · cash '+S().cash)}
  const roomPoint=(r,x,z)=>G.cityLandmarks?.pointIn?.(r,x,z)||{x:r.x+x,z:r.z+z};
  const enterHall=id=>{travel(G.jobs.story.list[C().n].to());action(/^Enter/);for(let i=0;i<50&&(!G.jobs.inStoryRoom(id)||G.cityLandmarks?.busy);i++)tick(4,.1);check(G.jobs.inStoryRoom(id),'Actual '+id+' entrance not reached')};
  const exitHall=id=>{const r=G.jobs.storyRooms[id];travel(roomPoint(r,0,7.4));action(/^Exit/);for(let i=0;i<50&&(G.jobs.inStoryRoom(id)||G.cityLandmarks?.busy);i++)tick(4,.1);check(!G.jobs.inStoryRoom(id),'Actual '+id+' exit did not finish')};
  // Chapter one: the scripted opening, already running on a new game. Every beat uses its real control.
  const KS=()=>S().ks,talk=()=>{for(let i=0;i<40&&G.chapterOne.scene;i++)G.chapterOne.next();tick(2)};
  tick(3);check(G.jobs.story.live===0&&KS()?.step==='release','Opening did not start on a new game');
  for(const [dx,name] of [[-.5,'Old phone'],[0,'keys'],[.5,'Wallet']]){const p=G.chapterOne.belongingsPoint(dx);travel({x:p.x,z:p.z+1});action(new RegExp(name,'i'),{settle:false});tick(2)}talk();if(!$('panel').hidden&&$('panel').textContent.includes('Thank the clerk'))panel(/Thank the clerk/i);
  action(/Call Tay/,{settle:false});talk();check(KS().step==='wait','Tay call did not advance');
  for(let i=0;i<1000&&G.traffic.parking.state(G.chapterOne.ride)?.phase!=='parked';i++)tick(1,.08);const pickup=G.chapterOne.ride?.g.position;travel({x:pickup.x+2,z:pickup.z});action(/Get in/,{settle:false});talk();
  for(let i=0;i<900&&KS().step==='ride';i++){talk();if(!$('panel').hidden)panel(/sorry/i);tick(3,.1)}
  check(KS().step==='arrive','Ride did not arrive: '+KS().step);talk();enterHome();check(S().chapter>1&&G.chapterOne.homeInside(),'Actual apartment entry did not advance the chapter');
  tick(2);talk();panel(/groceries/i);talk();check(KS().step==='explore','Reunion did not reach exploring');
  const room=G.shop.rooms.home;for(const [x,z] of [[-4,-3],[-.5,-3.8],[2.4,.8]]){travel(G.chapterOne.homePoint(x,z));action(/bed|closet|Sit/i,{settle:false});talk()}
  tick(3);talk();tick(9);check(S().mission===1&&KS().step==='done','Opening did not complete');main.push(G.jobs.story.list[0].name);dismiss();log('completed '+main[0]+' · cash '+S().cash);exitHome();
  // Chapter two: physically collect and deliver each supply crate, then pay the rent.
  startMain(1);panel(/court supply shift/);let shifts=0;const moneyBefore=S().cash;
  let earned=0;for(const q of C().tasks){travel(q.from);action(/Pick up crate/);check(S().cash===moneyBefore+earned,'Pickup falsely paid');travel(q.to);action(/Deliver crate/);earned+=q.pay;check(S().cash===moneyBefore+earned,'Delivery did not pay once');shifts++}
  check(C().earned===2500,'Work was not earned');finishMain(1);
  // Chapter three: actually complete three new transactions through the native game app.
  startMain(2);panel(/Big Ru.s fictional inventory/);check(S().hustle.bags>=4,'Mission inventory not supplied');let sales=[];
  for(let i=0;i<3;i++){const candidates=G.people.filter(n=>n.g?.visible&&!n.cop&&!n.down&&!n.angry&&!n.vehicle&&!n.activityOverride&&n.g.position.x<500&&!sales.includes(n.rid)&&G.hustle.profile(n).type==='buyer');const n=candidates.find(n=>!G.blocked(n.g.position.x,n.g.position.z,.4));check(!!n,'Buyer unavailable');travel({x:n.g.position.x,z:n.g.position.z});check(!$('sellBtn').hidden,'Sell button missing');$('sellBtn').click();panel(/^Deal$/);check(C().saleKeys.length===i+1,'Sale did not register once');sales.push(n.rid)}
  check(new Set(sales).size===3,'Duplicate buyer');finishMain(2);
  // Play every authored side/contact quest in the journal, one step at a time.
  const side=[];for(const [id,j] of Object.entries(G.journal.jobs)){journal();panel(new RegExp('^'+j.name+' ·'));check(G.journal.active?.id===id,'Journal did not start '+id);const cash=S().cash,rep=S().rep;
    for(let i=0;i<j.steps.length;i++){place(j.steps[i][0]);action(/^Meet /);const before=S().cash;if(id==='cousin'&&i===1)panel(/Take the \$60 he offers/);else panel(i===j.steps.length-1?/Deliver \/ complete/:i===0?/Accept objective/:/Confirm collection/);if(i<j.steps.length-1){check(S().cash===before,'Premature cash reward '+id);check(G.journal.active?.step===i+1,'Step not advanced '+id)}}
    check(!G.journal.active,'Quest not cleared '+id);check(S().cash===cash+(id==='cousin'?60:j.pay),'Incorrect journal reward '+id);check(S().rep===rep+j.rep,'Incorrect journal rep '+id);check(!G.side.list().some(h=>h.missionKey===id),'Stale marker '+id);side.push(j.name);dismiss();log('journal completed '+j.name)}
  // Request, accept and explicitly check in all three real incoming favors.
  const favors=[];
  for(let i=0;i<G.journal.random.length;i++){journal();panel(/Request a city favor/);const h=G.side.list().find(q=>q.type==='favor');check(!!h,'No favor offer');clickIn('#sideRing',/I.m in/);const cash=S().cash;travel(h);action(/Check in/);check(S().cash===cash,'Favor paid without confirmation');panel(/Check in · collect/);check(S().cash===cash+h.pay&&!G.side.list().includes(h),'Favor payout missing or duplicate');favors.push(h.title);log('favor completed '+h.title)}
  // Buy actual equipment using the real interior and clerk panel.
  place('guns');action(/Open|Go in|Shop|Enter/);for(let i=0;i<50&&G.cityLandmarks?.busy;i++)tick(4,.1);const ammo=G.cityOverhaul.namedRooms.get('guns');check(Math.abs(G.hero.position.x-ammo.x)<ammo.w,'Ammo interior not entered');let clerk=ammo.spots.find(s=>/ammo clerk/i.test(s.label));travel(clerk);action(/ammo clerk|Counter/);panel(/Pistol.*24 rounds/);check(S().owned.includes('Pistol'),'Pistol purchase missing');if(S().weapon!=='Pistol'){if(!$('weaponBtn').hidden)$('weaponBtn').click();const b=[...document.querySelectorAll('button')].find(b=>!b.hidden&&/Pistol/.test(b.textContent));b?.click();tick(2)}check(S().weapon==='Pistol','Pistol is not equipped');let exit=ammo.spots.find(s=>/Exit/.test(s.label));travel(exit);action(/^Exit/);for(let i=0;i<50&&G.cityLandmarks?.busy;i++)tick(4,.1);
  // Chapter four: take the original fictional score, use the native store controls.
  startMain(3);panel(/original Ice Box score/);enterHall('jewels');let r=G.jobs.storyRooms.jewels;
  travel(roomPoint(r,-8,-6));action(/Cut alarm/);const lootBefore=S().cash;
  for(const x of [-6,0,6]){travel(roomPoint(r,x,-1.6));action(/Smash case/)}check(S().cash>lootBefore&&S().did.jewels,'No jewelry reward');let prev=S().cash;travel(roomPoint(r,6,-1.6));action(/Smash case/);check(S().cash===prev,'Jewelry paid twice');exitHall('jewels');clearHeat();finishMain(3);
  // Chapter five: complete the native bank operation, law and ending choices.
  startMain(4);panel(/original First City score/);enterHall('bank');r=G.jobs.storyRooms.bank;
  travel(roomPoint(r,-4,2.6));action(/Manager desk/,{settle:false});const code=$('say').textContent.match(/safe code\s+(\d+)/i)?.[1];check(!!code,'Safe code not shown');
  travel(roomPoint(r,-8,-6));action(/Cut alarm/);travel(roomPoint(r,6.5,-5.6));action(/^Vault/);panel(new RegExp('^'+code+'$'));check(S().did.bank,'Vault did not register loot');exitHall('bank');clearHeat();tick(3);finishMain(4);
  return {main,side,favors,shifts,sales,completed:S().mission,cash:S().cash,rep:S().rep,history:G.journal.completed.length,customerCount:S().customers?.length||0};
 });
 console.log('Campaign result',result,errors);assert.equal(result.main.length,5);assert.equal(result.side.length,17);assert.equal(result.favors.length,3);assert.equal(result.completed,5);assert.equal(result.history,17);assert.ok(result.shifts>0);assert.equal(result.sales.length,3);assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
