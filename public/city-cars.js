// Cars and motorcycles you can take, police, wanted stars, busted -> County, and the chop shop.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel,save} from './city3d.js?v=23';
import './city-traffic.js?v=4';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],unit=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.42,.42,.3,10);
const mesh=(p,geo,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.5}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const KINDS=[{name:'Sedan',price:60,max:22},{name:'Lowrider',price:90,max:21},{name:'Sports car',price:160,max:32,auto:true},{name:'Motorcycle',price:70,max:30,bike:true}];
function build(k,color){const g=new T.Group();if(k.bike){mesh(g,unit,color,0,.8,0,.35,.4,1.5);for(const z of [-.8,.8])mesh(g,wheel,'#111',0,.42,z).rotation.z=Math.PI/2;mesh(g,unit,'#bbb',0,1.15,.6,.9,.08,.08)}
 else{const low=k.name!=='Sedan'?-.12:0;mesh(g,unit,color,0,.8+low,0,2,.7,4.2);mesh(g,unit,'#1a2233',0,1.38+low,-.3,1.8,.55,2);for(const x of [-.95,.95])for(const z of [-1.35,1.35])mesh(g,wheel,'#111',x,.42,z).rotation.z=Math.PI/2;for(const x of [-.65,.65]){mesh(g,unit,'#fff6c0',x,.85+low,2.12,.45,.2,.05);mesh(g,unit,'#ff2a3c',x,.85+low,-2.12,.45,.2,.05)}}
 G.scene.add(g);return g}
function seated(shirt){const p=person(shirt);p.legs[0].rotation.x=p.legs[1].rotation.x=-1.4;p.arms[0].rotation.x=p.arms[1].rotation.x=-1.1;return p}
export const cars=Array.from({length:30},(_,i)=>{const taxi=i%8===0,kind=KINDS[i%7===3?2:i%4===1?3:i%5===2?1:0],g=build(kind,taxi?'#e4bd35':pick(['#c4323f','#2f6fd0','#e0b030','#1f9b8b','#7a3fa0','#d8d8e0','#222831'])),vertical=i%2===0,dir=i%4<2?1:-1,road=(i>=18&&vertical?198+(i%6)*44:(i%7-4)*44+22)+dir*3,p=i>=18&&!vertical?rnd(176,405):rnd(-150,150);if(taxi){mesh(g,unit,'#fff2b2',0,1.82,0,.8,.16,.55);mesh(g,unit,'#111',0,1.94,0,.34,.08,.3)}
 const c={g,kind,kindIndex:KINDS.indexOf(kind),vertical,dir,road,baseRoad:road,p,speed:rnd(9,15),v:0,hp:100,driver:null,hot:false,taxi,parked:i>=26,trafficId:'civilian-car-'+i};
 if(c.parked)c.registeredOwnerId=26+i;
 if(!c.parked){c.driver=seated(pick(['#ffad72','#76d9ff','#74d6a0','#e8e8f0']));g.add(c.driver);c.driver.position.set(kind.bike?0:-.4,kind.bike?.25:-.7,0)}
 place(c);return c});
function place(c){c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road);c.g.rotation.y=c.vertical?(c.dir>0?0:Math.PI):c.dir*Math.PI/2}
/* ---------- police ---------- */
export const cops=Array.from({length:9},(_,i)=>{const g=build(KINDS[0],'#101418');mesh(g,unit,'#e8ecf4',0,.82,0,2.03,.4,1.6);const l=mesh(g,unit,'#ff2a3c',0,1.75,-.3,1.2,.18,.4);const driver=seated('#24344a');driver.position.set(-.4,-.7,0);g.add(driver);g.visible=false;return {g,light:l,out:false,responding:false,driver,trafficId:'police-car-'+i,preferredDriverId:100+i}});
let heatT=0,caught=0,flee=[];
// Persist the live search independently of world time, using plain values only.
const validZone=z=>z&&Number.isFinite(z.x)&&Number.isFinite(z.z)&&Number.isFinite(z.r)&&z.r>0?{x:z.x,z:z.z,r:z.r}:null;
G.captureLawState=()=>({wanted:Math.max(0,Math.min(3,Number(G.wanted)||0)),zone:validZone(G.zone),heatElapsed:Math.max(0,Math.min(22,heatT)),violentRemaining:Math.max(0,Math.min(12000,(G.deadlyForceUntil||0)-Date.now()))});
G.restoreLawState=law=>{
 // Older saves did not store live stars. Only infer an active confirmed incident.
 const legacy=(G.s.card?.dispatch?.missions||[]).filter(m=>m.kind==='crime'&&m.actorId==='player'&&m.identified&&!['incident','resolved','expired','cancelled'].includes(m.state)),last=legacy.at(-1);
 G.wanted=Math.max(0,Math.min(3,Number(law?.wanted??Math.max(0,...legacy.map(m=>m.stars||0)))||0));
 G.zone=validZone(law?.zone)||(G.wanted&&last?{...last.position,r:34+11*G.wanted}:null);
 heatT=G.wanted?Math.max(0,Math.min(22,Number(law?.heatElapsed)||0)):0;
 G.deadlyForceUntil=G.wanted?Date.now()+Math.max(0,Math.min(12000,Number(law?.violentRemaining)||0)):0;
 caught=0;G.held=false;G.handsUp=false;
};
function clearSearch(){G.wanted=0;G.zone=null;G.deadlyForceUntil=0;heatT=0;caught=0;}
const rc=document.createElement('canvas');rc.width=rc.height=80;rc.style.cssText='position:fixed;right:12px;top:150px;width:54px;height:54px;pointer-events:none';document.body.append(rc);const rg=rc.getContext('2d');
function ring(stars,c){rg.clearRect(0,0,80,80);const unknown=!!G.zone&&!G.dispatch?.identified,units=G.dispatch?.assigned?.size||0,arrived=G.dispatch?.arrived||0;rc.hidden=!stars&&!unknown&&!units;if(rc.hidden)return;const col=unknown?'#ffd23c':G.isViolent?.()?'#ff2a3c':'#ff8a2a';rg.lineWidth=8;rg.strokeStyle='#000a';rg.beginPath();rg.arc(40,40,33,0,7);rg.stroke();rg.strokeStyle=col;rg.beginPath();rg.arc(40,40,33,-1.57,-1.57+Math.max(c,units?arrived/units:stars/3)*6.283);rg.stroke();rg.fillStyle='#07121c';rg.beginPath();rg.arc(40,40,27,0,7);rg.fill();rg.textAlign='center';rg.fillStyle=col;rg.font='bold 23px system-ui';rg.fillText(unknown?'?':stars?'★'.repeat(Math.min(stars,3)):'!',40,38);rg.font='bold 11px system-ui';rg.fillStyle='#fff';rg.fillText(units?arrived+'/'+units+' units':unknown?'Report':'Search',40,53)}
// line of sight: walls block bullets and eyes
G.los=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/1.2);for(let i=1;i<n;i++)if(G.blocked(a.x+dx*i/n,a.z+dz*i/n,.1))return false;return true};
G.crime=(stars,why,violent=false,at=(G.car?.g||G.ride?.g||G.hero).position)=>{G.wanted=Math.min(3,Math.max(G.wanted||0,Math.ceil(stars)));G.s.heat++;heatT=0;if(violent)G.deadlyForceUntil=Date.now()+12000;G.zone={x:at.x,z:at.z,r:34+G.wanted*11};if(why)say(why+' Police are looking for you.')};
// Deadly force is a behavior flag, never a wanted-star threshold. Minor crimes alone cannot authorize gunfire.
G.deadlyForceUntil=0;
G.isViolent=()=>Date.now()<(G.deadlyForceUntil||0);G.lethal=()=>G.isViolent()&&!!G.aiming&&!(G.joy&&Math.hypot(G.joy.x||0,G.joy.y||0)>.25)&&!G.keys?.w&&!G.keys?.a&&!G.keys?.s&&!G.keys?.d&&!G.keys?.shift;
// Arrests have distinct fictional bookings, preserve the mission, and play a scene at the actual
// stop before showing the County release. The saved state is already safely released.
const clearArrestScene=()=>{const a=G.arrestScene;if(!a)return;clearInterval(a.timer);G.scene.remove(a.actor);G.arrestScene=null};
const oldEndCine=G.endCine;G.endCine=()=>{clearArrestScene();oldEndCine?.()};
G.busted=(why='BUSTED.',detail={})=>{
 if(G.arrestScene)return;
 const loc=(G.car?.g||G.ride?.g||G.hero).position.clone(),j=G.police?.jurisdictionAt(loc)||{department:'central',precinct:'Downtown',name:'Maverick City Police'};
 const charge=detail.charge||G.dispatch?.lastCharge||'Public-order offence',type=detail.type==='surrender'?'surrender':detail.type==='warrant'||/warrant/i.test(charge)?'warrant':detail.type==='vehicle'||/carjack|vehicle taken|hit.and.run/i.test(charge)?'vehicle':detail.type||(/assault|shots|robbery|invasion/i.test(charge)?'violent':'pursuit');
 if(G.ride)leaveRide();leave(true);
 const actor=G.hero.clone(true);actor.visible=true;actor.userData.isPlayer=false;actor.position.copy(G.hero.position);
 if(type==='surrender'&&G.hero.arms){const ids=G.hero.arms.map(a=>G.hero.children.indexOf(a));for(const i of ids)if(i>=0&&actor.children[i])actor.children[i].rotation.x=-2.8}
 G.scene.add(actor);clearSearch();G.handsUp=false;G.dispatch?.resolvePlayerSearch('arrest-closed',detail.missionId);
 const lost=Math.min(G.s.cash,Math.ceil(G.s.cash*(type==='warrant'?.15:type==='surrender'?.2:.3)));G.s.cash-=lost;G.s.hp=100;G.s.weapon='Fists';G.s.owned=['Fists'];G.s.ammo=0;
 if(type==='warrant'||/warrant/i.test(charge)){const c=G.court?.cases.find(c=>(!detail.caseId||c.id===detail.caseId)&&c.actorId==='player'&&c.status==='warrant');if(c&&c.status==='warrant'){c.status='scheduled';c.warrant=false;c.hearingAt=(G.s.clock||0)+80;}}
 const record={type,charge,department:detail.department||j.department,precinct:detail.precinct||j.precinct,at:G.s.clock||0,position:{x:loc.x,z:loc.z}};const a=G.s.arrests??=[];a.push(record);if(a.length>30)a.shift();G.events?.emit('player-arrested',record);
 G.hero.position.set(PLACES.prison.door.x,0,PLACES.prison.door.z+2);
 const scripts={surrender:['Officer: Hands where I can see them. Thank you for cooperating.','You surrendered peacefully · '+charge],vehicle:['Officer: Step out of the vehicle and keep your hands visible.','Roadside detention · '+charge],warrant:['Officer: A court warrant is on record.','Court intake · hearing rescheduled'],violent:['Officer: You are being detained for a serious offence.','County intake · '+charge],pursuit:['Officer: Stop! You are under arrest.','Street apprehension · '+charge]};
 const lines=[...(scripts[type]||scripts.pursuit),j.name+' · '+record.precinct+' booking',`Released from County · $${lost} processing loss. Your mission continues.`];
 say(why+' Booked and processed.',4);save();G.cutscene?.(lines,loc.x,loc.z);
 if(G.cine){G.cine.focusHero=false;const cine=G.cine;const timer=setInterval(()=>{if(G.cine!==cine){clearArrestScene();return}if(cine.t>=6.1){cine.focusHero=true;clearInterval(timer);G.scene.remove(actor)}},80);G.arrestScene={actor,timer,type}}else G.scene.remove(actor);
};
G.hospital=why=>{if(G.ride)leaveRide();leave(true);clearSearch();const bill=Math.min(G.s.cash,25);G.s.cash-=bill;G.s.hp=100;const d=PLACES.hospital.door;G.hero.position.set(d.x,0,d.z+12);save();G.cutscene?.([why,`Doctors patched you up. Bill: $${bill}.`,'Back on your feet.'],d.x,d.z+10)};
/* ---------- getting in and out ---------- */
const drive=document.getElementById('drive'),stick=document.getElementById('stick'),run=document.getElementById('run'),act=document.getElementById('act');
const exitBtn=document.createElement('button');exitBtn.id='exitBtn';exitBtn.textContent='Get out';exitBtn.hidden=true;document.getElementById('acts').prepend(exitBtn);
for(const b of drive.children){const k=b.dataset.k;b.onpointerdown=()=>G.keys[k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>G.keys[k]=0}
let gas=0,brake=0;const neutralInput=()=>{gas=brake=0;for(const k of ['w','s','a','d',' '])if(G.keys)G.keys[k]=0};window.addEventListener('blur',neutralInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)neutralInput()});const hold=(el,set)=>{el.addEventListener('pointerdown',()=>set(1));for(const e of ['pointerup','pointerleave','pointercancel','lostpointercapture'])el.addEventListener(e,()=>set(0))};hold(act,v=>gas=v);hold(run,v=>brake=v);
let oldRun='';
function ui(on){drive.hidden=!on;stick.hidden=on;exitBtn.hidden=!on;if(on){oldRun=run.textContent;run.textContent='Brake';act.textContent='Gas'}else run.textContent=oldRun||'Run';gas=brake=0;G.keys.a=G.keys.d=0}
let spawnSeq=cars.length;
export function spawnCar(i,color,x,z){const kind=KINDS[i]||KINDS[0],g=build(kind,color);g.position.set(x,0,z);const c={g,kind,kindIndex:i,vertical:true,dir:1,road:x,p:z,speed:0,v:0,hp:100,driver:null,hot:false,parked:true,trafficId:'spawn-car-'+spawnSeq++};cars.push(c);return c}
export function enter(c){if(c.driver){bindDriver(c);const d=c.driver;c.g.remove(d);G.scene.add(d);d.position.copy(c.g.position);d.position.x+=2;d.legs[0].rotation.x=d.legs[1].rotation.x=0;d.arms[0].rotation.x=d.arms[1].rotation.x=0;flee.push({g:d,t:6,record:c.driverRecord});c.driver=null;c.driverRecord=null;c.hot=true;G.everyone?.register?.();say(pick(['Driver: HEY! That is my ride!','Driver: Somebody call the police!','Driver: You picked the wrong one!']));G.crime(1,'Carjacking.',false,c.g.position)}
 else if(!c.mine){c.hot=true;G.crime(1,'Vehicle taken.',false,c.g.position)}
 c.mine=true;c.v=0;G.resetMovement?.();G.car=c;G.hero.visible=true;c.g.add(G.hero);G.hero.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0);G.hero.rotation.set(0,0,0);G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=-1.4;ui(true)}
export function leave(quiet){const c=G.car;if(!c)return;G.rideApp?.stop(c);if(!c.driver)c.parked=true;c.g.rotation.x=c.g.rotation.z=0;c.vh=undefined;c.st=0;G.car=null;G.scene.add(G.hero);const a=c.g.rotation.y,x=c.g.position.x,z=c.g.position.z;G.hero.position.set(x,0,z);for(const s of [2.2,-2.2]){const nx=x+Math.cos(a)*s,nz=z-Math.sin(a)*s;if(!G.blocked(nx,nz)){G.hero.position.set(nx,0,nz);break}}G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=0;ui(false)}
exitBtn.onclick=()=>G.ride?G.leaveRide?.():leave();
function sell(c){if(G.wanted>0)return say('Chop shop: You are too hot. Lose the police first.');const value=Math.round(c.kind.price*(c.hp/100)*(c.hot?.6:1));
 panel('Chop Shop',`${c.kind.name}, ${Math.round(c.hp)}% condition${c.hot?', reported stolen (pays less)':''}.`,[['📝 Register to me — $20',()=>G.register?.(c)],[`Sell for $${value}`,()=>{if(c.reg!=null)return say('That one is registered to you. It is not for sale.');leave();G.s.cash+=value;c.mine=c.hot=false;c.registeredOwnerId=60+(cars.indexOf(c)%30);c.hp=100;c.parked=true;c.g.position.set(rnd(-150,150),0,(Math.random()<.5?-1:1)*(44*(1+Math.random()*2|0))+19);say('Sold: +$'+value)}]])}
let chopAsked=false,lastRideOffer=null;
function leaveRide(){const c=G.ride;if(!c)return;G.rideApp?.stop(c);G.ride=null;c.parked=!c.driver||c.cab;c.trafficPath=null;G.scene.add(G.hero);const a=c.g.rotation.y;G.hero.position.set(c.g.position.x,0,c.g.position.z);for(const d of [2.4,-2.4,3.8,-3.8]){const x=c.g.position.x+Math.cos(a)*d,z=c.g.position.z-Math.sin(a)*d;if(!G.blocked(x,z)){G.hero.position.set(x,0,z);break}}G.hero.visible=true;G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=0;ui(false);say('Ride ended. Thanks for the lift.',2);save()}
G.leaveRide=leaveRide;
function bindDriver(c,role='civilian'){if(c.driver&&c.g?.parent&&G.population?.claim){const bound=G.population.forMesh(c.driver);c.driverRecord=G.population.claim(c.driver,{role,job:role==='police'?'officer':'driver',preferredId:bound?.id??c.driverRecord?.id??c.preferredDriverId,key:c.trafficId});if(c.driverRecord){c.driver.userData.rid=c.driverRecord.id;if(role==='civilian'&&c.reg==null&&c.registeredOwnerId==null)c.registeredOwnerId=c.driverRecord.id}}return c.driverRecord}
export function ensureDriver(c){if(!c.driver){c.driver=seated('#76d9ff');c.g.add(c.driver);c.driver.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0)}bindDriver(c);return c.driver}
export function boardRide(c){ensureDriver(c);G.resetMovement?.();G.ride=c;G.car=null;c.v=0;G.joy.x=G.joy.y=0;for(const k of ['a','d','w','s',' '])G.keys[k]=0;G.scene.remove(G.hero);c.g.add(G.hero);G.hero.position.set(c.kind.bike?0:.48,c.kind.bike?.45:-.7,-.3);G.hero.rotation.set(0,0,0);G.hero.visible=true;G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=-1.4;ui(false);stick.hidden=true;exitBtn.hidden=false}

function requestRide(c){const taxi=!!c.taxi,fee=taxi?15:0;if(c.booking&&G.acceptBookedRide?.(c))return;panel(taxi?'Taxi service':'Ask for a ride',taxi?'Need a lift? A local taxi will take you across town for $15.':'Ask the driver if they can give you a lift.',[['Ask for a ride'+(fee?' — $15':''),()=>{if(G.s.cash<fee)return say('You need $15 for the taxi.');if(!taxi&&Math.random()>.38)return say(pick(['Nah, I do not know you like that.','Sorry, I am already late.','Not today, boss.']),3);if(taxi&&Math.random()>.92)return say('Taxi is off duty. Try another one.');G.s.cash-=fee;boardRide(c);if(G.s.way)G.rideApp?.destination(c,G.s.way);else G.rideApp?.cruise(c);G.ridePanel?.();say(taxi?'Taxi driver: Where to?':'Driver: Hop in.',3);save()}],['Never mind',()=>{}]])}

G.hooks.push((dt,t)=>{G.policeAction=null;const h=G.ride?G.ride.g.position:G.hero.position,me=G.car?G.car.g.position:h;
 // Every NPC drives along the shared graph, stops at its own light, and avoids occupied lanes.
 const traffic=G.traffic,vehicles=[...cars,...cops];let civilianRouteBudget=4,policeRouteBudget=2;for(const v of vehicles)v.policeHold=Math.max(0,(v.policeHold||0)-dt);traffic.update(dt,vehicles);for(const k of cops)bindDriver(k,'police');
 for(const c of cars){bindDriver(c);if(!c.g.parent||c.dead||c===G.car||c===G.ride||G.rideApp?.trip?.c===c||c.parked||c.driverDisabled||!c.driver||!c.g.visible)continue;const p=c.g.position;
  if(!c.trafficPath?.length){if(civilianRouteBudget<=0){c.roll=0;continue}civilianRouteBudget--;const nodes=traffic.net().nodes.filter(q=>q.x>154||p.x<154),goal=nodes[(Math.random()*nodes.length)|0];c.trafficPath=goal?traffic.laneRoute(p,goal):[];if(!c.trafficPath.length){c.roll=0;continue}}
  const target=c.trafficPath[0],before={x:p.x,z:p.z};const result=traffic.stepVehicle(c,target,dt,c.speed);
  if(result==='arrived'){c.trafficPath.shift();c.blockedT=0}
  else if(result==='blocked'){if((c.blockedT=(c.blockedT||0)+dt)>2){c.trafficPath=null;c.blockedT=0}}
  else if(result==='waiting'||result==='obstacle'){c.wait=(c.wait||0)+dt;if(c.wait>12&&result==='obstacle'||c.wait>35&&result==='waiting'){const avoid=traffic.parkedObstaclesNear(p,35,c),goal=c.trafficPath?.at(-1);if(avoid.length&&goal&&civilianRouteBudget>0){civilianRouteBudget--;c.trafficPath=traffic.laneRoute(p,goal,{avoid})}else c.trafficPath=null;c.wait=0}if(c.wait>3&&c.wait-dt<=3&&p.distanceTo(me)<12)say('🚗 HONK! HONK!',1.2)}
  else{c.wait=0;c.blockedT=0}
  // Actual overlaps still have consequences, never attributed to someone riding as passenger.
  if(result==='moving')for(const o of vehicles){if(o===c||!o.g.parent||!o.g.visible||o.dead)continue;const q=o.g.position;if(Math.hypot(p.x-q.x,p.z-q.z)<2.2){p.x=before.x;p.z=before.z;const impact=c.roll;c.roll=0;c.policeHold=Math.max(c.policeHold||0,4);if(o!==G.car)o.policeHold=Math.max(o.policeHold||0,4);c.damageSource=o.damageSource='npc';c.damageActorId=o.damageActorId=c.driverRecord?.id;c.hp=Math.max(0,c.hp-Math.max(1,impact*.6));o.hp=Math.max(0,(o.hp??100)-Math.max(1,impact*.3));traffic.incident('collision',c,o,{speed:impact});break}}
 }
 for(const f of flee){f.t-=dt;move(f.g.position,6*dt,3*dt);f.g.rotation.y=1.1;walk(f.g,true,t);if(f.t<0){G.scene.remove(f.g);G.population?.release?.(f.g)}}flee=flee.filter(f=>f.t>0);
 const c=G.car;
 if(c&&G.rideApp?.trip?.c!==c){c.roll=0;const modal=!document.getElementById('panel').hidden||G.phoneOpen||G.wheelOpen||G.paused||G.minigameActive;if(modal)neutralInput();const k=G.keys,throttle=modal?(c.v>0?-1:c.v<0?1:0):c.policeHold>0?(c.v>0?-1:0):(gas||k.w||k[' '])?1:(brake||k.s)?-1:0,steer=modal?0:(k.a?1:0)-(k.d?1:0);c.v+=throttle*(throttle<0&&c.v>0?17:c.kind.bike?11:8)*dt;c.v*=1-dt*(throttle?.22:.55);c.v=Math.max(-8,Math.min(c.kind.max,c.v));if(modal&&Math.abs(c.v)<2)c.v=0;if(c.policeHold>0)c.v=Math.max(0,c.v);c.st=(c.st||0)+(steer-(c.st||0))*Math.min(1,dt*(c.kind.bike?7:3.5));c.g.rotation.order='YXZ';c.g.rotation.y+=c.st*dt*(c.kind.bike?2.3:1.65)*Math.max(-1,Math.min(1,c.v/7))*(1-Math.min(.45,Math.abs(c.v)/70));
  /* weight: the body leans out of turns and dips when braking; the car keeps sliding the way it was going */
  c.lean=(c.lean||0)+((c.kind.bike?.012:-.0042)*c.st*c.v-(c.lean||0))*Math.min(1,dt*4);c.pitch=(c.pitch||0)+((c.v>1?-throttle*(throttle<0?-.04:.022):0)-(c.pitch||0))*Math.min(1,dt*5);c.g.rotation.z=c.lean;c.g.rotation.x=c.pitch;
  const a=c.g.rotation.y,p=c.g.position,bx=p.x,bz=p.z,_old={x:bx,z:bz};if(c.vh===undefined||Math.abs(c.v)<3)c.vh=a;c.vh+=Math.atan2(Math.sin(a-c.vh),Math.cos(a-c.vh))*Math.min(1,dt*(c.kind.bike?9:4.2));move(p,Math.sin(c.vh)*c.v*dt,Math.cos(c.vh)*c.v*dt,c.kind.bike?.85:1.1);if(Math.hypot(p.x-bx,p.z-bz)<Math.abs(c.v)*dt*.6){if(Math.abs(c.v)>10){c.damageSource='player';c.damageActorId='player';c.hp=Math.max(0,c.hp-Math.abs(c.v)*.6);G.traffic.incident('collision',c,null,{speed:Math.abs(c.v),object:'building'});say('Crash!',1.5)}c.v*=.3}
  G.traffic.manualCrossing(c,_old,p);
  for(const o of [...cars,...cops]){if(o===c||!o.g.parent||!o.g.visible||o.dead)continue;const q=o.g.position,dx=p.x-q.x,dz=p.z-q.z,gap=Math.hypot(dx,dz);if(gap<3.4&&gap>0){move(p,dx/gap*(3.4-gap),dz/gap*(3.4-gap),c.kind.bike?.85:1.1);if(Math.abs(c.v)>8){c.damageSource=o.damageSource='player';c.damageActorId=o.damageActorId='player';c.hp=Math.max(0,c.hp-6);o.hp=Math.max(0,(o.hp??100)-4);if(o!==G.car)o.policeHold=Math.max(o.policeHold||0,4);G.traffic.incident('collision',c,o,{speed:Math.abs(c.v)});say('You hit a car!',1.2)}c.v*=-.25}}
  c.g.rotation.z=c.kind.bike?-steer*Math.min(.35,c.v/60):0;
  for(const n of G.people||[])if(!n.down&&!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&Math.abs(c.v)>6&&n.g.position.distanceTo(p)<2){G.hurt(n,100,true);G.traffic.incident('pedestrian-collision',c,n,{speed:Math.abs(c.v)});c.v*=.7}
  G.action={label:'Gas',run(){}};
  const d=PLACES.chop.door,inShop=Math.hypot(p.x-d.x,p.z-d.z)<9&&Math.abs(c.v)<3;if(inShop&&!chopAsked)sell(c);chopAsked=inShop}
 else if(!c&&!G.ride){let best=null,bd=3.6;for(const v of cars){if(v.dead||!v.g.visible)continue;const q=v.g.position.distanceTo(h);if(q<bd){bd=q;best=v}}if(best){G.action=best.driver&&!best.driverDisabled?{label:best.taxi?'Taxi':'Ride',run:()=>requestRide(best)}:{label:'Drive',run:()=>enter(best)};if(lastRideOffer!==best){lastRideOffer=best;say(best.taxi?'🚕 Taxi nearby · tap TAXI to request a ride.':'🚗 Driver nearby · tap RIDE to ask for a lift.',2.2)}}else lastRideOffer=null}
 // Persistent cruisers: dispatch assigns existing route units, never creates units at the player.
 const stars=Math.ceil(G.wanted||0);let seen=false;
 cops.forEach((k,i)=>{
   const p=k.g.position,posts=[[-286,-110],[-242,66],[-110,-110],[-110,66],[22,-110],[22,66],[110,-22],[242,-66],[330,66]],base=posts[i]||posts[4],route=k.route??=[{x:base[0],z:base[1]},{x:base[0]+44,z:base[1]},{x:base[0]+44,z:base[1]+44},{x:base[0],z:base[1]+44}];
   if(!k.init){k.home={...route[0]};const j=G.police?.jurisdictionAt(k.home);k.department=j?.department;k.precinct=j?.precinct;p.set(route[0].x,0,route[0].z);k.init=true;k.g.visible=true;k.routeIndex=1}
   const mission=G.dispatch?.missionFor?.(k);k.responding=!!mission;
   const known=k.responding&&mission.actorId==='player'&&mission.kind==='crime'&&mission.identified;
   const officerPoint=k.out?k.driver.position:p,visible=known&&officerPoint.distanceTo(me)<30&&G.los(officerPoint,me);
   if(visible){seen=true;G.zone={x:me.x,z:me.z,r:34+stars*11}}
   const goal=k.responding?(G.dispatch.targetFor(k)||mission.position):route[k.routeIndex];
   // A cruiser stops and its EXISTING driver dismounts for an on-foot pursuit, no duplicate officer.
   const wantsFoot=known&&!G.car&&!G.ride&&Math.hypot(p.x-goal.x,p.z-goal.z)<15;
   if(wantsFoot&&!k.out){const d=k.driver;k.g.remove(d);G.scene.add(d);d.position.copy(p);d.position.x+=1.8;d.position.y=0;d.legs.forEach(l=>l.rotation.x=0);d.arms.forEach(a=>a.rotation.x=0);k.out=true;k.footAgent={g:d,rid:k.driverRecord?.id,name:k.driverRecord?.name||'Patrol officer',home:k.home,department:k.department,cool:0,down:0,hp:70};k.roll=0;}
   if(k.out){const d=k.driver;if(k.footAgent.down>0){k.footAgent.down=Math.max(0,k.footAgent.down-dt);if(k.footAgent.down>0)return;k.footAgent.hp=70;d.rotation.x=d.rotation.z=0;d.position.y=0}
    if(known&&!G.car&&!G.ride){G.police?.footResponse(k.footAgent,goal,dt,t,mission);k.light.visible=true;return}
    if(d.position.distanceTo(p)>2.8){G.police?.moveToward(k.footAgent,p.x,p.z,5,dt);walk(d,true,t);k.light.visible=k.responding;return}
    G.scene.remove(d);k.g.add(d);d.position.set(-.4,-.7,0);d.rotation.set(0,0,0);d.legs.forEach(l=>l.rotation.x=-1.4);d.arms.forEach(a=>a.rotation.x=-1.1);k.out=false;k.footAgent=null;k.routeGoal=null;
   }
   const goalKey=k.responding?Math.round(goal.x/8)+','+Math.round(goal.z/8):goal.x+','+goal.z;
   if(k.routeGoal!==goalKey&&(k.responding||policeRouteBudget>0)){policeRouteBudget--;k.routeGoal=goalKey;const avoid=(k.stall||0)>4?G.traffic.parkedObstaclesNear(p,35,k):[];k.path=G.traffic.laneRoute(p,goal,{avoid})}
   if(k.path?.length){const result=G.traffic.stepVehicle(k,k.path[0],dt,k.responding?12:7,{emergency:k.responding});if(result==='arrived'){k.path.shift();k.stall=0}else if(result==='blocked'||result==='obstacle'){k.stall=(k.stall||0)+dt;if(k.stall>6){k.routeGoal=null;k.stall=5}}else{k.stall=0}}
   else if(!k.responding)k.routeIndex=(k.routeIndex+1)%route.length;
   k.light.visible=k.responding;

 });
 if(stars){heatT+=dt; if(G.held&&G.dispatch?.identified&&(!G.car||Math.abs(G.car.v)<2))caught=Math.min(1,caught+dt*.3);else caught=Math.max(0,caught-dt*.5);G.held=false;seen=seen||(G.police?.squad||[]).some(o=>!o.down&&o.g.visible&&o.g.position.distanceTo(me)<30&&G.los(o.g.position,me));
 const z=G.zone;if(z){if(seen)heatT=0;if(heatT>22){G.wanted=0;G.zone=null;say('Search ended.')}}}
 else{caught=0;if(!G.dispatch?.assigned?.size)G.zone=null}
 ring(stars,caught);
 G.blips=cops.filter(k=>k.g.visible).map(k=>({x:k.g.position.x,z:k.g.position.z,c:'#2f6fff'}))});
G.cars=cars;G.trafficPolice=cops;
