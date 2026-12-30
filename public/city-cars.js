// Cars and motorcycles you can take, police, wanted stars, busted -> County, and the chop shop.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel,save} from './city3d.js?v=303';
import './city-traffic.js?v=303';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],unit=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.42,.42,.3,10);
const mesh=(p,geo,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.5}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const KINDS=[{name:'Sedan',price:60,max:22},{name:'Lowrider',price:90,max:21},{name:'Sports car',price:160,max:32,auto:true},{name:'Motorcycle',price:70,max:30,bike:true}];
function build(k,color){const g=new T.Group();if(k.bike){mesh(g,unit,color,0,.8,0,.35,.4,1.5);for(const z of [-.8,.8])mesh(g,wheel,'#111',0,.42,z).rotation.z=Math.PI/2;mesh(g,unit,'#bbb',0,1.15,.6,.9,.08,.08)}
 else{const low=k.name!=='Sedan'?-.12:0;mesh(g,unit,color,0,.8+low,0,2,.7,4.2);mesh(g,unit,'#1a2233',0,1.38+low,-.3,1.8,.55,2);for(const x of [-.95,.95])for(const z of [-1.35,1.35])mesh(g,wheel,'#111',x,.42,z).rotation.z=Math.PI/2;for(const x of [-.65,.65]){mesh(g,unit,'#fff6c0',x,.85+low,2.12,.45,.2,.05);mesh(g,unit,'#ff2a3c',x,.85+low,-2.12,.45,.2,.05)}}
 G.scene.add(g);return g}
function seated(shirt){const p=person(shirt);p.legs[0].rotation.x=p.legs[1].rotation.x=-1.4;p.arms[0].rotation.x=p.arms[1].rotation.x=-1.1;return p}
const PAINT=['#c4323f','#2f6fd0','#e0b030','#1f9b8b','#7a3fa0','#d8d8e0','#222831','#d5d5d6','#397479','#646b78'];
const SHIRTS=['#ffad72','#76d9ff','#74d6a0','#e8e8f0'];
function seatedDriver(c){if(!c.driver){c.driver=seated(pick(SHIRTS));c.g.add(c.driver)}c.driver.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0);c.driver.rotation.set(0,0,0);c.driver.legs.forEach(l=>l.rotation.x=-1.4);c.driver.arms.forEach(a=>a.rotation.x=-1.1);return c.driver}
function newCivilian(i,ambient=false){const taxi=i%8===0,kind=KINDS[taxi?0:i%7===3?2:i%4===1?3:i%5===2?1:0],g=build(kind,taxi?'#e4bd35':PAINT[i%PAINT.length]),vertical=i%2===0,dir=i%4<2?1:-1,road=(i>=18&&vertical?198+(i%6)*44:(i%7-4)*44+22)+dir*3,p=i>=18&&!vertical?rnd(176,405):rnd(-150,150);if(taxi){mesh(g,unit,'#fff2b2',0,1.82,0,.8,.16,.55);mesh(g,unit,'#111',0,1.94,0,.34,.08,.3)}
 const speed=rnd(9,15),c={g,kind,kindIndex:KINDS.indexOf(kind),vertical,dir,road,baseRoad:road,p,speed,speed0:speed,v:0,hp:100,driver:null,hot:false,taxi,parked:!ambient&&i>=26,ambient,trafficId:(ambient?'ambient-car-':'civilian-car-')+i};
 if(c.parked)c.registeredOwnerId=26+i;else seatedDriver(c);
 if(ambient)g.visible=false;else place(c);return c}
export const cars=Array.from({length:30},(_,i)=>newCivilian(i));
function place(c){c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road);c.g.rotation.y=c.vertical?(c.dir>0?0:Math.PI):c.dir*Math.PI/2}
/* ---------- police ---------- */
export const cops=Array.from({length:9},(_,i)=>{const g=build(KINDS[0],'#101418');mesh(g,unit,'#e8ecf4',0,.82,0,2.03,.4,1.6);const l=mesh(g,unit,'#ff2a3c',0,1.75,-.3,1.2,.18,.4);const driver=seated('#24344a');driver.position.set(-.4,-.7,0);g.add(driver);g.visible=false;return {g,kind:KINDS[0],hp:100,light:l,out:false,responding:false,driver,trafficId:'police-car-'+i,preferredDriverId:100+i}});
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
const rc=document.createElement('canvas');rc.width=rc.height=80;rc.style.cssText='width:46px;height:46px';const policeHud=document.createElement('div'),policeText=document.createElement('span');policeHud.id='policeHud';policeHud.append(rc,policeText);document.body.append(policeHud);const rg=rc.getContext('2d');
function ring(stars,c){rg.clearRect(0,0,80,80);const unknown=!!G.zone&&!G.dispatch?.identified,units=G.dispatch?.assigned?.size||0,arrived=G.dispatch?.arrived||0;rc.hidden=!G.playing||!!G.cine||!stars&&!unknown&&!units;policeHud.hidden=rc.hidden;if(rc.hidden)return;policeText.textContent=G.dispatch?.status||'';const col=unknown?'#ffd23c':G.isViolent?.()?'#ff2a3c':'#ff8a2a';rg.lineWidth=8;rg.strokeStyle='#000a';rg.beginPath();rg.arc(40,40,33,0,7);rg.stroke();rg.strokeStyle=col;rg.beginPath();rg.arc(40,40,33,-1.57,-1.57+Math.max(c,units?arrived/units:stars/3)*6.283);rg.stroke();rg.fillStyle='#07121c';rg.beginPath();rg.arc(40,40,27,0,7);rg.fill();rg.textAlign='center';rg.fillStyle=col;rg.font='bold 23px system-ui';rg.fillText(unknown?'?':stars?'★'.repeat(Math.min(stars,3)):'!',40,38);rg.font='bold 11px system-ui';rg.fillStyle='#fff';rg.fillText(units?arrived+'/'+units+' units':unknown?'Report':'Search',40,53)}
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
export function spawnCar(i,color,x,z){const kind=KINDS[i]||KINDS[0],g=build(kind,color);g.position.set(x,0,z);const c={g,kind,kindIndex:i,vertical:true,dir:1,road:x,p:z,speed:0,speed0:0,v:0,hp:100,driver:null,hot:false,parked:true,trafficId:'spawn-car-'+spawnSeq++};cars.push(c);return c}
function roadside(c,g,offset=2.5){const a=c.g.rotation.y,x=c.g.position.x,z=c.g.position.z;G.scene.add(g);g.position.set(x,0,z);for(const d of [offset,-offset,offset+1,-offset-1]){const nx=x+Math.cos(a)*d,nz=z-Math.sin(a)*d;if(!G.blocked(nx,nz)){g.position.set(nx,0,nz);break}}g.rotation.set(0,a,0);g.legs?.forEach(l=>l.rotation.set(0,0,0));g.arms?.forEach(l=>l.rotation.set(0,0,0));g.visible=true}
G.abandonDriver=c=>{if(!c?.driver||c.partnerDriver)return false;bindDriver(c,'civilian',true);const d=c.driver,record=c.driverRecord;roadside(c,d);flee.push({g:d,t:7,record,yaw:c.g.rotation.y+Math.PI/2});c.driver=null;c.driverRecord=null;c.parked=true;c.v=c.roll=0;c.trafficPath=null;c.trafficRetained=true;G.everyone?.register?.();return true};
export function enter(c){if(c.dead||c.sinking||c.sunk)return say('This vehicle is unusable.',2);if(c.driver){G.abandonDriver(c);c.hot=true;say(pick(['Driver: HEY! That is my ride!','Driver: Somebody call the police!','Driver: You picked the wrong one!']));G.crime(1,'Carjacking.',false,c.g.position)}
 else if(!c.mine){c.hot=true;G.crime(1,'Vehicle taken.',false,c.g.position)}
 c.mine=true;c.trafficRetained=true;c.v=0;G.resetMovement?.();G.car=c;G.ride=null;G.hero.visible=true;c.g.add(G.hero);G.hero.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0);G.hero.rotation.set(0,0,0);G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=-1.4;G.side?.vehicleChanged?.(c);ui(true)}
export function leave(quiet){const c=G.car;if(!c)return;G.rideApp?.stop(c);if(!c.driver)c.parked=true;c.g.rotation.x=c.g.rotation.z=0;c.vh=undefined;c.st=0;c.v=c.roll=0;G.car=null;roadside(c,G.hero,2.2);G.side?.vehicleChanged?.(null,c);ui(false)}
exitBtn.onclick=()=>G.ride?G.leaveRide?.():leave();
function sell(c){if(G.wanted>0)return say('Chop shop: You are too hot. Lose the police first.');const value=Math.round(c.kind.price*(c.hp/100)*(c.hot?.6:1));
 panel('Chop Shop',`${c.kind.name}, ${Math.round(c.hp)}% condition${c.hot?', reported stolen (pays less)':''}.`,[['📝 Register to me — $20',()=>G.register?.(c)],[`Sell for $${value}`,()=>{if(c.reg!=null)return say('That one is registered to you. It is not for sale.');leave();G.s.cash+=value;c.mine=c.hot=false;c.registeredOwnerId=60+(cars.indexOf(c)%30);c.hp=100;c.parked=true;c.g.position.set(rnd(-150,150),0,(Math.random()<.5?-1:1)*(44*(1+Math.random()*2|0))+19);say('Sold: +$'+value)}]])}
let chopAsked=false,lastRideOffer=null;
function leaveRide(){const c=G.ride;if(!c)return;G.rideApp?.stop(c);G.ride=null;c.parked=!c.driver||c.cab;c.trafficPath=null;c.flowAnchor=null;c.v=c.roll=0;roadside(c,G.hero,2.4);G.side?.vehicleChanged?.(null,c);ui(false);say('Ride ended. Thanks for the lift.',2);save()}
G.leaveRide=leaveRide;
function bindDriver(c,role='civilian',force=false){if(!c.driver||!c.g?.parent||!G.population?.claim)return c.driverRecord;if(c.ambient&&!force&&!c.driverRecord&&!c.partnerDriver)return null;const bound=G.population.forMesh(c.driver);if(bound){c.driverRecord=bound;if(c.reg==null&&c.registeredOwnerId==null)c.registeredOwnerId=bound.id;return bound}if(!force&&c.driverBindAfter>G.traffic.time)return c.driverRecord;c.driverBindAfter=G.traffic.time+2;
 c.driverRecord=G.population.claim(c.driver,{role,job:role==='police'?'officer':'driver',preferredId:c.driverRecord?.id??c.preferredDriverId,key:c.trafficId});if(c.driverRecord){c.driver.userData.rid=c.driverRecord.id;if(role==='civilian'&&c.reg==null&&c.registeredOwnerId==null)c.registeredOwnerId=c.driverRecord.id}return c.driverRecord}
export function ensureDriver(c){if(!c.driver)seatedDriver(c);bindDriver(c,'civilian',true);return c.driver}
function passengerSeat(c,g){c.g.add(g);g.position.set(c.kind.bike?0:.48,c.kind.bike?.45:-.7,-.3);g.rotation.set(0,0,0);g.visible=true;g.legs?.forEach(l=>l.rotation.x=-1.4)}
function driverSeat(c,g){c.g.add(g);g.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0);g.rotation.set(0,0,0);g.visible=true;g.legs?.forEach(l=>l.rotation.x=-1.4);g.arms?.forEach(a=>a.rotation.x=-1.1)}
export function boardRide(c){if(c.dead||c.sinking||c.sunk)return false;ensureDriver(c);c.trafficRetained=true;G.resetMovement?.();G.ride=c;G.car=null;c.v=0;G.joy.x=G.joy.y=0;for(const k of ['a','d','w','s',' '])G.keys[k]=0;passengerSeat(c,G.hero);G.side?.vehicleChanged?.(c);ui(false);stick.hidden=true;exitBtn.hidden=false;return true}
G.transferDriver=(c,n)=>{if(!c||G.car!==c||!n?.g||c.dead||c.sinking||c.driver)return false;G.rideApp?.stop(c);G.resetMovement?.();c.v=c.roll=0;c.partnerDriver=n;c.driver=n.g;c.driverRecord=n.record||G.population?.forMesh(n.g)||null;n.vehicle=c;driverSeat(c,n.g);passengerSeat(c,G.hero);G.car=null;G.ride=c;c.parked=false;ui(false);stick.hidden=true;exitBtn.hidden=false;return true};
G.takeWheel=c=>{if(!c||G.ride!==c||!c.partnerDriver||c.dead||c.sinking)return false;const n=c.partnerDriver;G.rideApp?.stop(c);c.v=c.roll=0;c.partnerDriver=null;c.driver=null;c.driverRecord=null;G.ride=null;G.car=c;c.g.add(n.g);n.g.position.set(c.kind.bike?0:.45,c.kind.bike?.45:-.65,c.kind.bike?-.75:-.9);n.vehicle=c;driverSeat(c,G.hero);ui(true);return true};
function requestRide(c){const taxi=!!c.taxi,fee=taxi?15:0;if(taxi&&G.wanted)return say('Cabby cannot accept your ride during an active search.',3);if(c.booking&&G.acceptBookedRide?.(c))return;panel(taxi?'Cabby taxi service':'Ask for a ride',taxi?'Need a lift? A local taxi will take you across town for $15.':'Ask the driver if they can give you a lift.',[['Ask for a ride'+(fee?' — $15':''),()=>{if(taxi&&G.wanted)return say('Cabby will not pick you up while police are searching.',3);if(G.s.cash<fee)return say('You need $15 for the taxi.');if(!taxi&&Math.random()>.38)return say(pick(['Nah, I do not know you like that.','Sorry, I am already late.','Not today, boss.']),3);if(taxi&&Math.random()>.92)return say('Taxi is off duty. Try another one.');G.s.cash-=fee;if(taxi)c.rideService='cabby';boardRide(c);if(G.s.way)G.rideApp?.destination(c,G.s.way);else G.rideApp?.cruise(c);G.ridePanel?.();say(taxi?'Taxi driver: Where to?':'Driver: Hop in.',3);save()}],['Never mind',()=>{}]])}

// Movable ambient traffic is simulated independently of the named pedestrian roster.
// NPC vehicles near the player stay put: only unseen, unowned ambient vehicles may be recycled.
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ambient=[],activeVehicle=c=>c.g?.parent&&c.g.visible&&!c.dead&&!c.sunk&&!c.sinking;
const trafficDensity=()=>Math.max(0,Math.min(100,Number.isFinite(Number(G.s.settings?.trafficDensity))?Number(G.s.settings.trafficDensity):55));
const availableFlow=c=>activeVehicle(c)&&!c.parked&&!c.driverDisabled&&!!c.driver;
const focus=()=>{const p=(G.car?.g||G.ride?.g||G.hero).position;return p.x<500?p:(G.s.lastOutside||PLACES.home.door)};
const localCount=(p,r=100)=>cars.filter(c=>availableFlow(c)&&planar(c.g.position,p)<r).length;
const retained=c=>c.mine||c.hot||c.reg!=null||c.cab||c.booking||c.partnerDriver||c.trafficRetained||c.driverDisabled||c===G.car||c===G.ride||c===G.rideApp?.trip?.c||G.dispatch?.missions?.some(m=>m.vehicleId===c.trafficId&&!['resolved','expired','cancelled'].includes(m.state));
function lanePoints(a,b){const d=planar(a,b)||1,dx=(b.x-a.x)/d,dz=(b.z-a.z)/d,ox=-dz*2.3,oz=dx*2.3,gap=Math.min(3,d/3);return{start:{x:a.x+dx*gap+ox,z:a.z+dz*gap+oz},end:{x:b.x-dx*gap+ox,z:b.z-dz*gap+oz},dx,dz}}
let edgeSource=null,flowEdges=[];
function availableEdges(){const n=G.traffic.net();if(edgeSource!==n){edgeSource=n;flowEdges=n.edges.filter(([a,b])=>planar(a,b)>=20&&G.traffic.dry(a.x,a.z)&&G.traffic.dry(b.x,b.z));}return flowEdges}
function roadSpawn(c,p,local){const all=availableEdges(),near=local?all.filter(([a,b])=>Math.hypot((a.x+b.x)/2-p.x,(a.z+b.z)/2-p.z)<110):all;if(!near.length)return false;
 for(let i=0;i<Math.min(120,near.length*4);i++){let [a,b]=pick(near);if(Math.random()<.5)[a,b]=[b,a];const d=planar(a,b),k=.27+Math.random()*.46,l=lanePoints(a,b),x=a.x+(b.x-a.x)*k-l.dz*2.3,z=a.z+(b.z-a.z)*k+l.dx*2.3,gap=planar(p,{x,z});
  if(local&&(gap<18||gap>94)||!local&&gap<120||!G.traffic.dry(x,z)||G.blocked(x,z,1.2)||!G.traffic.free({x,z},l.end)||[...cars,...cops].some(v=>v!==c&&activeVehicle(v)&&planar(v.g.position,{x,z})<8))continue;
  if(c.driverRecord&&c.driver)G.population?.release?.(c.driver);c.driverRecord=null;c.registeredOwnerId=null;c.driverBindAfter=0;
  if(!c.driver)seatedDriver(c);c.g.visible=true;c.g.position.set(x,G.landHeight?.(x,z)||0,z);c.g.rotation.set(0,Math.atan2(l.dx,l.dz),0);c.flowPrev=a;c.flowAnchor=b;c.trafficPath=[l.end];c.v=0;c.roll=0;c.hp=100;c.dead=0;c.sinking=0;c.sunk=false;c.parked=false;c.trafficRetained=false;c.wait=0;c.blockedT=0;c.policeHold=0;c.flowTimer=0;c.flowAge=0;c.speed=c.speed0;c.driverDisabled=false;c.damageActorId=c.damageSource=null;return true;
 }return false}
let flowRefresh=0,spawnCounter=0;
function refreshDensity(eager=false){const p=focus();if(!p||p.x>=500||!Number.isFinite(p.x+p.z))return;const density=trafficDensity(),desired=Math.round(density*.82),targetLocal=density>0?Math.round(4+density*.27):0,total=ambient.filter(c=>availableFlow(c)).length;
 let surplus=Math.max(0,total-desired),missing=Math.max(0,desired-total),needLocal=Math.max(0,targetLocal-localCount(p,95)),budget=eager?18:7;
 // Free distant vehicles first if density falls or the player moves to another district.
 const distant=ambient.filter(c=>availableFlow(c)&&!retained(c)&&planar(c.g.position,p)>65).sort((a,b)=>planar(b.g.position,p)-planar(a.g.position,p));
 for(const c of distant){if(budget<=0)break;if(surplus>0){c.g.visible=false;c.parked=true;c.roll=0;surplus--;budget--;continue}if(needLocal>0&&planar(c.g.position,p)>150){if(roadSpawn(c,p,true)){needLocal--;budget--}}}
 for(;missing>0&&budget>0;budget--){let c=ambient.find(c=>!c.g.visible&&!retained(c)&&!c.sinking);if(!c){if(ambient.length>=120)break;c=newCivilian(spawnCounter++,true);ambient.push(c);cars.push(c)}if(roadSpawn(c,p,needLocal>0)){missing--;needLocal=Math.max(0,needLocal-1)}else if(roadSpawn(c,p,false))missing--;else break}
}
function continueFlow(c){const traffic=G.traffic,p=c.g.position,n=traffic.net();if(!c.flowAnchor||!n.dict.has(c.flowAnchor.x+','+c.flowAnchor.z)){
 const e=traffic.nearest(p,true);if(!e)return false;let {a,b}=e;const fx=Math.sin(c.g.rotation.y),fz=Math.cos(c.g.rotation.y);if((b.x-a.x)*fx+(b.z-a.z)*fz<0)[a,b]=[b,a];const l=lanePoints(a,b);if(!traffic.free(p,l.end))return false;c.flowPrev=a;c.flowAnchor=b;c.trafficPath=[l.end];return true}
 const a=c.flowAnchor,prev=c.flowPrev,links=n.links.get(a.x+','+a.z)||[],out=links.filter(b=>b.x!==prev?.x||b.z!==prev?.z),opts=(out.length?out:links).filter(b=>traffic.dry(b.x,b.z)&&traffic.edgeClear(a,b)).sort((b,d)=>{const straight=q=>prev&&(q.x-a.x)*(a.x-prev.x)+(q.z-a.z)*(a.z-prev.z)>0?0:1;return straight(b)-straight(d)});
 if(opts.length>1&&Math.random()<.38)opts.unshift(opts.splice(Math.floor(Math.random()*opts.length),1)[0]);
 for(const b of opts){const l=lanePoints(a,b);if(traffic.free(p,l.start)&&traffic.free(l.start,l.end)){c.flowPrev=a;c.flowAnchor=b;c.trafficPath=[l.start,l.end].filter(q=>planar(q,p)>.3);return !!c.trafficPath.length}}c.flowAnchor=null;return false}
G.traffic.setDensity=value=>{(G.s.settings??={}).trafficDensity=Math.max(0,Math.min(100,Number(value)||0));refreshDensity(true);save();return trafficDensity()};
G.traffic.densityStats=()=>{const p=focus(),a=cars.filter(availableFlow);return {density:trafficDensity(),desired:Math.round(trafficDensity()*.82),active:a.length,moving:a.filter(c=>Math.abs(c.roll||0)>1).length,local:a.filter(c=>planar(c.g.position,p)<110).length,available:ambient.length,ambientActive:ambient.filter(availableFlow).length,localMoving:a.filter(c=>planar(c.g.position,p)<110&&Math.abs(c.roll||0)>1).length,within70:a.filter(c=>planar(c.g.position,p)<70).length}};
G.traffic.refreshDensity=()=>refreshDensity(true);
// Water entry ejects occupants, halts AI/booking, and makes the body physically sink.
function detachRider(c,g,n=null){if(!g)return;roadside(c,g,2.1);if(n){n.vehicle=null;n.activityOverride=null;n.squat=false;n.replanPending=true;n.down=2.4;n.hp=Math.max(1,(n.hp??80)-22)}return g}
function ejectBike(c,impact=12,yaw=c.g.rotation.y){if(!c?.kind?.bike||impact<8||c.ejectCooldown>0||c.sinking||c.sunk)return false;c.ejectCooldown=3;
 const hero=G.car===c||G.ride===c,driver=c.driver,partner=c.partnerDriver,driverYaw=c.g.rotation.y;
 if(G.car===c)leave(true);else if(G.ride===c)leaveRide();
 const record=c.driverRecord||G.population?.forMesh(driver)||null;
 if(driver){const n=partner||(G.people||[]).find(q=>q.g===driver);detachRider(c,driver,n);c.driver=null;c.partnerDriver=null;c.driverRecord=null;G.everyone?.register?.();const resident=n||(G.people||[]).find(q=>q.g===driver);if(resident){resident.down=2.6;resident.hp=Math.max(1,(resident.hp??80)-Math.min(55,impact*2));resident.vehicle=null}G.ragdoll?.launch?.(driver,{speed:Math.min(19,impact*.85),yaw,seconds:2.6});if(!partner)G.reactions?.ejected(c,driver,record);}
 // Other mission passengers are not left suspended on the fallen motorcycle.
 for(const g of [...c.g.children])if(g.legs&&g.arms&&g!==G.hero){const n=(G.people||[]).find(q=>q.g===g);detachRider(c,g,n);G.ragdoll?.launch?.(g,{speed:Math.min(18,impact*.7),yaw,seconds:2.5});}
 if(hero){G.s.hp=Math.max(1,(G.s.hp??100)-Math.min(52,impact*2));G.ragdoll?.launch?.(G.hero,{speed:Math.min(20,impact),yaw,seconds:2.6});say('Thrown from the motorcycle!',3);save()}
 c.g.rotation.z=(Math.cos(yaw-driverYaw)>=0?1:-1)*1.28;c.v=c.roll=0;c.parked=true;c.driverDisabled=false;c.trafficRetained=true;return true}
function beginSink(c){if(c.sinking||c.sunk||!c.g?.parent)return false;c.sinking=.001;c.sinkFrom=c.g.position.y;c.sinkYaw=c.g.rotation.y;c.sinkV=Math.max(Math.abs(c.v||0),Math.abs(c.roll||0));c.v=c.roll=0;c.parked=true;c.trafficPath=null;c.path=null;G.rideApp?.stop(c);
 const hero=G.car===c||G.ride===c;if(G.car===c)leave(true);else if(G.ride===c)leaveRide();if(hero){G.hero.position.x=c.g.position.x+Math.cos(c.sinkYaw)*2.2;G.hero.position.z=c.g.position.z-Math.sin(c.sinkYaw)*2.2;G.s.hp=Math.max(1,(G.s.hp??100)-8);say('Vehicle entering water! Swim to the shore.',4)}
 if(c.driver&&c.driver.parent===c.g){const g=c.driver,n=c.partnerDriver||(G.people||[]).find(q=>q.g===g);detachRider(c,g,n);if(cops.includes(c)){c.out=true;c.footAgent={g,rid:c.driverRecord?.id,name:c.driverRecord?.name||'Patrol officer',home:c.home,department:c.department,cool:0,down:0,hp:70};}else{c.driver=null;c.partnerDriver=null;c.driverRecord=null;G.everyone?.register?.();flee.push({g,t:8,record:null,yaw:c.sinkYaw+Math.PI/2,shore:true});}}
 for(const g of [...c.g.children])if(g.legs&&g.arms&&g!==G.hero)detachRider(c,g,(G.people||[]).find(q=>q.g===g));if(hero)save();return true}
function waterPhysics(c,dt,t){if(!c.g?.parent||c.sunk||c.dead&&!c.sinking)return;if(!c.sinking&&c.g.visible&&G.isWater?.(c.g.position.x,c.g.position.z))beginSink(c);if(!c.sinking)return;c.sinking+=dt;const p=c.g.position,depth=Math.max(2,G.waterDepth?.(p.x,p.z)||2),k=Math.min(1,c.sinking/4);p.y=c.sinkFrom-(depth+1.6)*k;c.g.rotation.x=Math.sin(c.sinking*.7)*.18+k*.42;c.g.rotation.z=k*.2;
 if(c.sinkV>0){const v=c.sinkV*Math.exp(-c.sinking*1.7);p.x+=Math.sin(c.sinkYaw)*v*dt*.35;p.z+=Math.cos(c.sinkYaw)*v*dt*.35}if(c.sinking>=4){c.sinking=0;c.sunk=true;c.g.visible=false;c.dead=999999;c.hp=0;if(!retained(c))c.trafficRetained=false}}
// The oriented bumper/body is solid for street pedestrians (including the player).
// Handle low-speed separation as well as genuine fast impacts, so a vehicle cannot clip
// through a person during a turn even when their centers aren't directly in its path.
const impactClock=new WeakMap();
function bodyOverlap(c,p){const q=c.g.position,dx=p.x-q.x,dz=p.z-q.z,a=c.g.rotation.y,cs=Math.cos(a),sn=Math.sin(a),x=dx*cs-dz*sn,z=dx*sn+dz*cs,w=c.kind?.bike?.78:1.43,l=c.kind?.bike?1.46:2.47;if(Math.abs(x)>=w||Math.abs(z)>=l||p.y-q.y>1.7)return null;return{x,z,w,l,cs,sn}}
function separateBody(c,g,hit){const {x,z,w,l,cs,sn}=hit,p=g.position,px=w-Math.abs(x)+.08,pz=l-Math.abs(z)+.08,sx=x<0?-1:1,sz=z<0?-1:1,side={x:cs*sx*px,z:-sn*sx*px},end={x:sn*sz*pz,z:cs*sz*pz};for(const d of px<pz?[side,end]:[end,side]){const nx=p.x+d.x,nz=p.z+d.z;if(!G.blocked(nx,nz,.4)){move(p,d.x,d.z,.4);return}}}
function pedestrianContacts(vehicles,dt){const at=focus();if(!at||at.x>=500)return;const locals=vehicles.filter(c=>activeVehicle(c)&&planar(c.g.position,at)<100),people=(G.people||[]).filter(n=>!n.vehicle&&!n.down&&n.g?.parent===G.scene&&n.g.visible!==false&&planar(n.g.position,at)<104);const isHero=g=>g===G.hero;
 for(const c of locals){const q=c.g.position,speed=Math.max(Math.abs(c.roll||0),Math.abs(c.v||0),Math.abs(c.impactV||0));const check=(g,n)=>{if(!g||g.parent!==G.scene||planar(g.position,q)>3.4)return;const hit=bodyOverlap(c,g.position);if(!hit)return;separateBody(c,g,hit);if(c===G.car||speed<5.5||G.traffic.time-(impactClock.get(g)??-100)<2)return;impactClock.set(g,G.traffic.time);
  const damage=Math.min(42,speed*2.2),direction=Math.atan2(g.position.x-q.x,g.position.z-q.z);if(isHero(g)){G.traffic.incident('pedestrian-collision',c,null,{speed,victimId:'player'});G.s.hp=Math.max(0,(G.s.hp??100)-damage);if(speed>=9)G.ragdoll?.launch?.(g,{speed:Math.min(16,speed*.8),yaw:direction,seconds:2.1});say('A vehicle hit you!',2);if(G.s.hp<=0)G.hospital?.('Hit by a vehicle.')}
  else if(n){n.damageSource='npc';n.damageActorId=c.driverRecord?.id??null;n.hp=Math.max(1,(n.hp??80)-damage);n.down=speed>=9?2.2:1.25;n.callInterrupted=true;n.replanPending=true;G.population?.remember?.(n.rid,'traffic-impact');if(speed>=9)G.ragdoll?.launch?.(g,{speed:Math.min(16,speed*.8),yaw:direction,seconds:2.2});G.traffic.incident('pedestrian-collision',c,n,{speed})}
 };if(!G.car&&!G.ride&&!G.swim&&G.hero.parent===G.scene)check(G.hero,null);for(const n of people)if(!n.down)check(n.g,n)}
}
G.vehiclePhysics={ejectBike,beginSink,waterPhysics,bodyOverlap,pedestrianContacts};

G.hooks.push((dt,t)=>{G.policeAction=null;const h=G.ride?G.ride.g.position:G.hero.position,me=G.car?G.car.g.position:h;
 // Every NPC drives along the shared graph; density is persisted. Cold districts use coarse updates.
 if((flowRefresh-=dt)<=0){flowRefresh=.75;refreshDensity()}
 const traffic=G.traffic,vehicles=[...cars,...cops];let civilianRouteBudget=5,policeRouteBudget=2;for(const v of vehicles){v.policeHold=Math.max(0,(v.policeHold||0)-dt);v.ejectCooldown=Math.max(0,(v.ejectCooldown||0)-dt);waterPhysics(v,dt,t);if(v.impactV>.2&&!v.dead&&!v.sinking&&!v.sunk){const p=v.g.position,force=v.impactV*dt;move(p,Math.sin(v.impactYaw)*force,Math.cos(v.impactYaw)*force,v.kind?.bike?.75:1.1);v.impactV*=Math.exp(-dt*8);waterPhysics(v,0,t)}}traffic.update(dt,vehicles);for(const k of cops)bindDriver(k,'police');
 for(const c of cars){bindDriver(c);if(!c.g.parent||c.dead||c.sunk||c.sinking||c===G.car||c===G.ride||G.rideApp?.trip?.c===c||c.parked||c.driverDisabled||!c.driver||!c.g.visible)continue;const p=c.g.position,near=planar(p,me)<155;
  c.flowAge=(c.flowAge||0)+dt;let step=dt;if(!near){c.flowTimer=(c.flowTimer||0)+dt;if(c.flowTimer<.19)continue;step=Math.min(.25,c.flowTimer);c.flowTimer=0}else c.flowTimer=0;
  if(!c.trafficPath?.length){if(civilianRouteBudget<=0){c.roll=0;continue}civilianRouteBudget--;if(!continueFlow(c)){c.roll=0;c.flowAnchor=null;c.flowFail=(c.flowFail||0)+step;if(c.ambient&&!retained(c)&&!near&&c.flowFail>4)roadSpawn(c,focus(),false);continue}c.flowFail=0}
  const target=c.trafficPath[0],before={x:p.x,z:p.z};const result=traffic.stepVehicle(c,target,step,c.speed||12);
  if(result==='arrived'){c.trafficPath.shift();c.blockedT=0;}
  else if(result==='blocked'){if((c.blockedT=(c.blockedT||0)+step)>2){c.trafficPath=null;c.flowAnchor=null;c.blockedT=0}}
  else if(result==='waiting'||result==='obstacle'){c.wait=(c.wait||0)+step;if(c.wait>12&&result==='obstacle'||c.wait>32&&result==='waiting'){const avoid=traffic.parkedObstaclesNear(p,35,c),go=c.flowAnchor||c.trafficPath?.at(-1);if(avoid.length&&go&&civilianRouteBudget>0){civilianRouteBudget--;const alternate=traffic.laneRoute(p,go,{avoid});if(alternate.length)c.trafficPath=alternate;else if(c.ambient&&!retained(c)&&!near)roadSpawn(c,focus(),false);else {c.trafficPath=null;c.flowAnchor=null}}else{c.trafficPath=null;c.flowAnchor=null;if(c.ambient&&!retained(c)&&!near)roadSpawn(c,focus(),false)}c.wait=0}if(c.wait>4&&c.wait-step<=4&&planar(p,me)<12)say('🚗 HONK! HONK!',1.2)}
  else{c.wait=0;c.blockedT=0;const land=G.landHeight?.(p.x,p.z);if(Number.isFinite(land))p.y=land}
  // Actual overlaps still have consequences, never attributed to someone riding as passenger.
  if(result==='moving')for(const o of vehicles){if(o===c||!activeVehicle(o))continue;const q=o.g.position;if(planar(p,q)<(c.kind.bike||o.kind?.bike?1.9:2.2)){p.x=before.x;p.z=before.z;const impact=Math.max(c.roll,Math.abs(o.v||o.roll||0));c.roll=0;c.policeHold=Math.max(c.policeHold||0,2);if(o!==G.car)o.policeHold=Math.max(o.policeHold||0,2);c.damageSource=o.damageSource='npc';c.damageActorId=o.damageActorId=c.driverRecord?.id;c.hp=Math.max(0,c.hp-Math.max(1,impact*.6));o.hp=Math.max(0,(o.hp??100)-Math.max(1,impact*.3));traffic.incident('collision',c,o,{speed:impact});if(impact>=8){const yaw=c.g.rotation.y;ejectBike(c,impact,yaw);ejectBike(o,impact,yaw);if(o!==G.car){o.impactV=Math.min(8,impact*.4);o.impactYaw=yaw}}break}}
 }
 for(const f of flee){const p=f.g.position,n=(G.people||[]).find(q=>q.g===f.g);if(n?.down>0||G.ragdoll?.bodies?.has?.(f.g))continue;f.t-=dt;const bx=p.x,bz=p.z;if(G.isWater?.(p.x,p.z)&&G.shorePoint){const q=G.shorePoint(p.x,p.z);f.yaw=Math.atan2(q.x-p.x,q.z-p.z)}else if(!Number.isFinite(f.yaw))f.yaw=1.1;
  const v=G.isWater?.(p.x,p.z)?2.8:5.8;move(p,Math.sin(f.yaw)*v*dt,Math.cos(f.yaw)*v*dt);if(planar(p,{x:bx,z:bz})<.04){f.yaw+=.8+(Math.random()*.7);if(n)n.replanPending=true}f.g.rotation.y=f.yaw;walk(f.g,true,t);
  if(f.t<=0&&(planar(p,me)>70||planar(p,me)>24&&!G.los(p,me))){const record=G.population?.forMesh(f.g)||f.record;if(record&&Number.isInteger(record.id))G.population.memory(record.id).location={x:p.x,z:p.z};G.scene.remove(f.g);G.population?.release?.(f.g);f.done=true}}
 flee=flee.filter(f=>!f.done);
 const c=G.car;
 if(c&&G.rideApp?.trip?.c!==c){c.roll=0;const modal=!document.getElementById('panel').hidden||G.phoneOpen||G.wheelOpen||G.paused||G.minigameActive;if(modal)neutralInput();const k=G.keys,throttle=modal?(c.v>0?-1:c.v<0?1:0):c.policeHold>0?(c.v>0?-1:0):(gas||k.w||k[' '])?1:(brake||k.s)?-1:0,steer=modal?0:(k.a?1:0)-(k.d?1:0);c.v+=throttle*(throttle<0&&c.v>0?17:c.kind.bike?11:8)*dt;c.v*=1-dt*(throttle?.22:.55);c.v=Math.max(-8,Math.min(c.kind.max,c.v));if(modal&&Math.abs(c.v)<2)c.v=0;if(c.policeHold>0)c.v=Math.max(0,c.v);c.st=(c.st||0)+(steer-(c.st||0))*Math.min(1,dt*(c.kind.bike?7:3.5));c.g.rotation.order='YXZ';c.g.rotation.y+=c.st*dt*(c.kind.bike?2.3:1.65)*Math.max(-1,Math.min(1,c.v/7))*(1-Math.min(.45,Math.abs(c.v)/70));
  /* weight: the body leans out of turns and dips when braking; the car keeps sliding the way it was going */
  c.lean=(c.lean||0)+((c.kind.bike?.012:-.0042)*c.st*c.v-(c.lean||0))*Math.min(1,dt*4);c.pitch=(c.pitch||0)+((c.v>1?-throttle*(throttle<0?-.04:.022):0)-(c.pitch||0))*Math.min(1,dt*5);c.g.rotation.z=c.lean;c.g.rotation.x=c.pitch;
  const a=c.g.rotation.y,p=c.g.position,bx=p.x,bz=p.z,_old={x:bx,z:bz};if(c.vh===undefined||Math.abs(c.v)<3)c.vh=a;c.vh+=Math.atan2(Math.sin(a-c.vh),Math.cos(a-c.vh))*Math.min(1,dt*(c.kind.bike?9:4.2));move(p,Math.sin(c.vh)*c.v*dt,Math.cos(c.vh)*c.v*dt,c.kind.bike?.85:1.1);if(Math.hypot(p.x-bx,p.z-bz)<Math.abs(c.v)*dt*.6){const impact=Math.abs(c.v);if(impact>10){c.damageSource='player';c.damageActorId='player';c.hp=Math.max(0,c.hp-impact*.6);G.traffic.incident('collision',c,null,{speed:impact,object:'building'});say('Crash!',1.5);ejectBike(c,impact,c.vh)}c.v*=.3}if(G.car===c)waterPhysics(c,0,t);
  G.traffic.manualCrossing(c,_old,p);
  for(const o of [...cars,...cops]){if(G.car!==c||o===c||!activeVehicle(o))continue;const q=o.g.position,dx=p.x-q.x,dz=p.z-q.z,gap=Math.hypot(dx,dz),radius=c.kind.bike||o.kind?.bike?2.2:3.25,segX=p.x-_old.x,segZ=p.z-_old.z,len=segX*segX+segZ*segZ,k=len?Math.max(0,Math.min(1,((q.x-_old.x)*segX+(q.z-_old.z)*segZ)/len)):0,swept=Math.hypot(q.x-_old.x-segX*k,q.z-_old.z-segZ*k);if(swept<radius){const impact=Math.max(Math.abs(c.v),Math.abs(o.roll||0));if(gap<radius&&gap>.05)move(p,dx/gap*(radius-gap),dz/gap*(radius-gap),c.kind.bike?.85:1.1);else if(k<1){p.x=_old.x+segX*Math.max(0,k-.1);p.z=_old.z+segZ*Math.max(0,k-.1)}if(impact>8){c.damageSource=o.damageSource='player';c.damageActorId=o.damageActorId='player';c.hp=Math.max(0,c.hp-impact*.45);o.hp=Math.max(0,(o.hp??100)-impact*.4);if(o!==G.car)o.policeHold=Math.max(o.policeHold||0,2);G.traffic.incident('collision',c,o,{speed:impact});say('You hit a car!',1.2);const yaw=Math.atan2(q.x-p.x,q.z-p.z);o.impactV=Math.min(12,impact*.55);o.impactYaw=yaw;ejectBike(o,impact,yaw);ejectBike(c,impact,c.vh)}c.v*=-.25;break}}
  if(G.car===c){c.g.rotation.z=c.lean||0;const y=G.landHeight?.(p.x,p.z);if(Number.isFinite(y))p.y=y;}
  for(const n of G.people||[])if(G.car===c&&!n.down&&!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&Math.abs(c.v)>6&&n.g.position.distanceTo(p)<2){G.hurt(n,100,true);G.traffic.incident('pedestrian-collision',c,n,{speed:Math.abs(c.v)});c.v*=.7}
  if(G.car===c)G.action={label:'Gas',run(){}};
  const d=PLACES.chop.door,inShop=G.car===c&&Math.hypot(p.x-d.x,p.z-d.z)<9&&Math.abs(c.v)<3;if(inShop&&!chopAsked)sell(c);chopAsked=inShop}
 else if(!c&&!G.ride){let best=null,bd=3.6;for(const v of [...cars,...cops]){if(v.dead||v.sinking||v.sunk||!v.g.visible)continue;const q=v.g.position.distanceTo(h);if(q<bd){bd=q;best=v}}if(best&&cops.includes(best)){G.action={label:'Police cruiser',detail:best.precinct||'Patrol',run:()=>G.police?.interactCruiser?.(best)};lastRideOffer=null}else if(best){const name=best.taxi?'Taxi':best.kind?.name||'vehicle';G.action=best.driver&&!best.driverDisabled?{label:best.taxi?'Taxi':'Ride',detail:best.taxi?'':name,run:()=>requestRide(best)}:{label:'Drive',detail:name,run:()=>enter(best)};if(lastRideOffer!==best){lastRideOffer=best;say(best.taxi?'🚕 Taxi nearby · tap TAXI to request a ride.':'🚗 Driver nearby · tap RIDE to ask for a lift.',2.2)}}else lastRideOffer=null}
 // Persistent cruisers: dispatch assigns existing route units, never creates units at the player.
 const stars=Math.ceil(G.wanted||0);let seen=false;
 cops.forEach((k,i)=>{
   const p=k.g.position,posts=[[-286,-110],[-506,-374],[-110,-110],[-374,-286],[22,-110],[22,66],[110,-22],[242,-66],[330,-374]],base=posts[i]||posts[4],route=k.route??=[{x:base[0],z:base[1]},{x:base[0]+44,z:base[1]},{x:base[0]+44,z:base[1]+44},{x:base[0],z:base[1]+44}];
   if(k.sinking||k.sunk){if(k.out&&k.driver?.parent===G.scene){const d=k.driver.position,q=G.shorePoint?.(d.x,d.z)||k.home;if(q&&G.isWater?.(d.x,d.z)){G.police?.moveToward(k.footAgent,q.x,q.z,3,dt);walk(k.driver,true,t)}else walk(k.driver,false,t)}return}
   if(!k.init){k.home={...route[0]};const j=G.police?.jurisdictionAt(k.home);k.department=j?.department;k.precinct=j?.precinct;p.set(route[0].x,0,route[0].z);k.init=true;k.g.visible=true;k.routeIndex=1}
   const mission=G.dispatch?.missionFor?.(k);k.responding=!!mission;k.contactHold=Math.max(0,(k.contactHold||0)-dt);if(k.contactHold>0&&!k.responding&&!k.out){k.roll=0;k.light.visible=false;return}
   const known=k.responding&&mission.actorId==='player'&&mission.kind==='crime'&&mission.identified;
   const officerPoint=k.out?k.driver.position:p,visible=known&&officerPoint.distanceTo(me)<30&&G.los(officerPoint,me);
   if(visible){seen=true;G.zone={x:me.x,z:me.z,r:34+stars*11}}
   const goal=k.responding?(G.dispatch.targetFor(k)||mission.position):route[k.routeIndex],roadGoal=G.isWater?.(goal.x,goal.z)?(G.shorePoint?.(goal.x,goal.z)||goal):goal;
   // A cruiser stops and its EXISTING driver dismounts for an on-foot pursuit, no duplicate officer.
   const gap=Math.hypot(p.x-goal.x,p.z-goal.z),onFootTarget=k.responding&&!(mission.kind==='traffic')&&!(mission.actorId==='player'&&(G.car||G.ride));
   if(!k.responding){k.stall=0;k.halt=0;k.routeRetry=0}
   // Park and walk when close, when the road ends short of the scene, or when the car cannot get any nearer.
   const wantsFoot=onFootTarget&&(gap<15||gap<60&&!k.path?.length&&k.routeGoal!=null||(k.halt||0)>10);
   if(wantsFoot&&!k.out){const d=k.driver;k.g.remove(d);G.scene.add(d);d.position.copy(p);d.position.x+=1.8;d.position.y=0;d.legs.forEach(l=>l.rotation.x=0);d.arms.forEach(a=>a.rotation.x=0);k.out=true;k.footAgent={g:d,rid:k.driverRecord?.id,name:k.driverRecord?.name||'Patrol officer',home:k.home,department:k.department,cool:0,down:0,hp:70};k.roll=0;}
   if(k.out){const d=k.driver;if(k.footAgent.down>0){k.footAgent.down=Math.max(0,k.footAgent.down-dt);if(k.footAgent.down>0)return;k.footAgent.hp=70;d.rotation.x=d.rotation.z=0;d.position.y=0}
    if(k.responding&&onFootTarget){G.police?.footResponse(k.footAgent,goal,dt,t,mission);k.light.visible=true;return}
    if(d.position.distanceTo(p)>2.8){G.police?.moveToward(k.footAgent,p.x,p.z,5,dt);walk(d,true,t);k.light.visible=k.responding;return}
    G.scene.remove(d);k.g.add(d);d.position.set(-.4,-.7,0);d.rotation.set(0,0,0);d.legs.forEach(l=>l.rotation.x=-1.4);d.arms.forEach(a=>a.rotation.x=-1.1);k.out=false;k.footAgent=null;k.routeGoal=null;
   }
   const goalKey=k.responding?Math.round(goal.x/8)+','+Math.round(goal.z/8):goal.x+','+goal.z;
   if(k.responding&&!k.path?.length&&(k.routeRetry=(k.routeRetry||0)+dt)>2){k.routeGoal=null;k.routeRetry=0}
   if(k.routeGoal!==goalKey&&policeRouteBudget>0){policeRouteBudget--;k.routeGoal=goalKey;const avoid=(k.stall||0)>4?G.traffic.parkedObstaclesNear(p,35,k):[];k.path=G.traffic.laneRoute(p,roadGoal,{avoid})}
   if(k.path?.length){const result=G.traffic.stepVehicle(k,k.path[0],dt,k.responding?12:7,{emergency:k.responding});if(result==='arrived'){k.path.shift();k.stall=0}else if(result==='blocked'||result==='obstacle'){k.stall=(k.stall||0)+dt;if(k.stall>6){k.routeGoal=null;k.stall=5}}else{k.stall=0}}
   if(k.responding){const q=k.haltAt??=p.clone();if(p.distanceTo(q)>1.5){q.copy(p);k.halt=0}else k.halt=(k.halt||0)+dt}else k.haltAt=null;
   if(!k.path?.length&&!k.responding)k.routeIndex=(k.routeIndex+1)%route.length;
   k.light.visible=k.responding;

 });
 pedestrianContacts(vehicles,dt);
 if(stars){heatT+=dt; if(G.held&&G.dispatch?.identified&&(!G.car||Math.abs(G.car.v)<2))caught=Math.min(1,caught+dt*.3);else caught=Math.max(0,caught-dt*.5);G.held=false;seen=seen||(G.police?.squad||[]).some(o=>!o.down&&o.g.visible&&o.g.position.distanceTo(me)<30&&G.los(o.g.position,me));
 const z=G.zone;if(z){if(seen||G.dispatch?.enroute)heatT=0;if(heatT>22){G.wanted=0;G.zone=null;say('Search ended.')}}}
 else{caught=0;if(!G.dispatch?.assigned?.size)G.zone=null}
 ring(stars,caught);
 G.blips=cops.filter(k=>k.g.visible&&!k.sinking&&!k.sunk).map(k=>({x:k.g.position.x,z:k.g.position.z,c:'#2f6fff'}))});
G.cars=cars;G.trafficPolice=cops;
