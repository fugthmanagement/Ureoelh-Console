const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});try{
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__city?.dispatch&&window.__city?.inbox&&window.__city?.police);
const x=await page.evaluate(async()=>{const G=window.__city,{spawnCar,boardRide,leave,enter}=await import('/city-cars.js?v=320');G.playing=true;G.s.card={};G.s.messages=[];G.s.cash=1000;G.hero.position.set(22,0,22);const tick=(n=1)=>{for(let i=0;i<n;i++)G.hooks.forEach(f=>f(.1,i*.1))};tick(3);
 const s=G.traffic.signals.get('22,22'),s2=G.traffic.signals.get('66,22'),s3=G.traffic.signals.get('110,22');if(!s||!s2||!s3)throw Error('signal not loaded');s.phase='ns';s2.phase='ns';s3.phase='yellow';s3.next='ns';
 const player=spawnCar(0,'#444444',12,24);player.reg=0;player.registeredOwnerId='player';player.mine=true;enter(player);player.g.position.set(12,0,24);
 // Approaching and braking before the painted stop line are not violations.
 const legalStop=G.traffic.manualCrossing(player,{x:11,z:24},{x:14,z:24})===null&&G.traffic.manualCrossing(player,{x:14,z:24},{x:14,z:24})===null&&G.traffic.manualCrossing(player,{x:14,z:24},{x:10,z:24})===null;
 const before=G.court.cases.length,beforeMissions=G.dispatch.missions.length;player.g.position.set(17,0,24);const event=G.traffic.manualCrossing(player,{x:15,z:24},{x:17,z:24});
 const playerCase=G.court.cases.find(c=>c.actorId==='player'&&c.source==='camera');
 const oneNotice=G.court.cases.length===before+1&&G.inbox.messages.length===1&&G.inbox.unread()===1&&G.dispatch.missions.length===beforeMissions&&G.wanted===0;
 // Explicit duplicate delivery of the same event cannot charge twice.
 G.dispatch.onTraffic({...event,vehicle:player});
 const noDuplicate=G.court.cases.length===before+1&&G.inbox.messages.length===1;
 leave(true);const passenger=spawnCar(0,'#666666',56,24);boardRide(passenger);passenger.g.position.set(61,0,24);
 const npcId=passenger.driverRecord.id;const npcOwner=passenger.registeredOwnerId;G.traffic.manualCrossing(passenger,{x:59,z:24},{x:61,z:24});G.leaveRide();
 const npcFine=G.court.cases.find(c=>c.source==='camera'&&c.actorId===npcOwner);
 const noPassengerCitation=G.inbox.messages.length===1&&G.court.cases.filter(c=>c.actorId==='player').length===1&&G.wanted===0;
 const permissive=G.traffic.manualCrossing(player,{x:103,z:24},{x:105,z:24})===null;
 const paid=G.court.pay(playerCase)&&playerCase.status==='closed'&&G.s.cash===920;const noCourt=playerCase.hearingAt===null&&playerCase.room===null;
 // A player driving a nonregistered NPC car triggers an owner notice, not a wanted level.
 const borrowed=spawnCar(0,'#666666',12,24);borrowed.registeredOwnerId=15;borrowed.mine=true;enter(borrowed);borrowed.g.position.set(17,0,24);G.traffic.manualCrossing(borrowed,{x:15,z:24},{x:17,z:24});leave(true);
 const ownerFine=G.court.cases.some(c=>c.actorId===15&&c.source==='camera');const noNewPlayer=G.court.cases.filter(c=>c.actorId==='player').length===1;
 // Actual manual drive hook: brake before the stop line, then drive across it on red.
 const manual=spawnCar(0,'#555555',12,24);manual.mine=true;G.register(manual);enter(manual);manual.g.rotation.y=Math.PI/2;manual.vh=Math.PI/2;
 const others=[...G.cars,...G.trafficPolice].filter(v=>v!==manual).map(v=>[v,v.g.visible]);for(const [v] of others)v.g.visible=false;
 const residents=G.people;G.people=[];const driveHook=G.hooks.find(f=>f.toString().includes('Every NPC drives along the shared graph'));if(!driveHook)throw Error('actual vehicle simulation hook unavailable');const driveTick=n=>{for(let i=0;i<n;i++)driveHook(.1,i*.1)};s.phase='ns';s.left=50;s.elapsed=0;manual.v=2;G.keys.s=1;G.keys.w=0;const cameraCount=G.court.cases.filter(c=>c.source==='camera').length;driveTick(3);
 const realStop=G.court.cases.filter(c=>c.source==='camera').length===cameraCount&&manual.g.position.x<16;
 G.keys.s=0;G.keys.w=1;driveTick(20);G.keys.w=0;const realCrossDetail={x:manual.g.position.x,z:manual.g.position.z,cameraCount,countNow:G.court.cases.filter(c=>c.source==='camera').length,messages:G.inbox.messages.length,wanted:G.wanted,known:G.dispatch.missions.filter(m=>m.actorId==='player').map(m=>({charge:m.charge,state:m.state})),caseForCar:G.court.cases.find(c=>c.source==='camera'&&c.vehicleId===manual.trafficId)};const realCross=manual.g.position.x>16&&G.court.cases.filter(c=>c.source==='camera').length===cameraCount+1&&G.inbox.messages.length===2&&G.wanted===0&&realCrossDetail.caseForCar?.actorId==='player';
 leave(true);G.people=residents;for(const[v,on]of others)v.g.visible=on;
 const savedMessages=G.writeSaveSlot(3)&&G.saveSlots.load(3).messages.length===2;
 // Existing local departments own local missions; confirmed visual pursuit transfers only on crossing.
 G.hero.position.set(160,0,22);const central=G.police.roster.find(o=>o.department==='central'&&o.g.visible&&!o.down),east=G.police.roster.find(o=>o.department==='east'&&o.g.visible&&!o.down);
 if(!central||!east)throw Error('missing active local units');central.g.position.set(158,0,22);east.g.position.set(168,0,22);
 G.crime(2,'County chase test',false,G.hero.position);tick(3);const mission=G.dispatch.missions.find(m=>m.charge==='County chase test');
 const local=mission.department==='central'&&mission.unitDepartment==='central';const agent=G.police.roster.find(o=>'officer-'+o.rid===mission.unitId)||G.trafficPolice.find((_,i)=>'cruiser-'+i===mission.unitId);agent.g.position.set(161,0,22);G.hero.position.set(170,0,22);tick(4);
 const handed=mission.handoffs?.some(h=>h.from==='central'&&h.to==='east')&&mission.department==='east'&&mission.unitDepartment==='east';
 const eastAgent=G.police.roster.find(o=>'officer-'+o.rid===mission.unitId)||G.trafficPolice.find((_,i)=>'cruiser-'+i===mission.unitId);const start=eastAgent.g.position.clone();G.hero.position.set(177,0,22);tick(8);
 const pursued=eastAgent.g.position.distanceTo(start)>.5;
 const east2=G.police.roster.find(o=>'officer-'+o.rid===mission.unitId)||G.trafficPolice.find((_,i)=>'cruiser-'+i===mission.unitId);east2.g.position.copy(G.hero.position);G.handsUp=true;tick(8);
 const arrest=G.s.arrests?.at(-1),surrendered=G.wanted===0&&mission.state==='resolved'&&arrest?.type==='surrender'&&arrest.department==='east'&&G.arrestScene?.type==='surrender';G.endCine?.();for(let step=0;step<3;step++)G.station?.tick(10);
 G.busted('Roadside test',{type:'vehicle',charge:'Reported stolen vehicle',department:'central',precinct:'Downtown'});const road=G.arrestScene?.type==='vehicle'&&G.s.arrests.at(-1).type==='vehicle';G.endCine?.();
 return {legalStop,oneNotice,noDuplicate,npcId,npcOwner,npcFine:!!npcFine,noPassengerCitation,permissive,paid,noCourt,ownerFine,noNewPlayer,realStop,realCross,realCrossDetail,savedMessages,local,handed,pursued,surrendered,road,arrest,missions:G.dispatch.missions.map(m=>({id:m.id,department:m.department,state:m.state,history:m.history.map(h=>h.state)})),departments:G.police.departments.map(d=>d.id)};
});
console.log(x,errors);for(const k of ['legalStop','oneNotice','noDuplicate','npcFine','noPassengerCitation','permissive','paid','noCourt','ownerFine','noNewPlayer','realStop','realCross','savedMessages','local','handed','pursued','surrendered','road'])assert.equal(x[k],true,k);assert.equal(x.npcId,x.npcOwner);assert.equal(x.departments.length,3);assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
