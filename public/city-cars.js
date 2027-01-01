// Cars and motorcycles you can take, police, wanted stars, busted -> County, and the chop shop.
import * as T from './vendor/three.module.js';
import {SERVICE_HUBS} from './city-county-towns-core.js?v=325';
import {PATROL_LIMIT,curbPlan,canSchedule} from './city-patrol-core.js?v=325';
import {G,PLACES,person,walk,move,say,panel,save} from './city3d.js?v=325';
import './city-traffic.js?v=325';
import {installCabWork} from './city-cab-work.js?v=325';
import {installVehicleLights} from './city-vehicle-lights.js?v=325';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],unit=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.42,.42,.3,10);
const mesh=(p,geo,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.5}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const KINDS=[{name:'Sedan',price:60,max:22},{name:'Lowrider',price:90,max:21},{name:'Sports car',price:160,max:32,auto:true},{name:'Motorcycle',price:70,max:30,bike:true}];
function build(k,color){const g=new T.Group();if(k.bike){mesh(g,unit,color,0,.72,0,.35,.4,1.5);for(const z of [-.8,.8])mesh(g,wheel,'#111',0,.42,z).rotation.z=Math.PI/2;mesh(g,unit,'#bbb',0,.86,.42,.76,.08,.08)}
 else{const low=k.name!=='Sedan'?-.12:0;mesh(g,unit,color,0,.8+low,0,2,.7,4.2);mesh(g,unit,'#1a2233',0,1.38+low,-.3,1.8,.55,2);for(const x of [-.95,.95])for(const z of [-1.35,1.35])mesh(g,wheel,'#111',x,.42,z).rotation.z=Math.PI/2;for(const x of [-.65,.65]){mesh(g,unit,'#fff6c0',x,.85+low,2.12,.45,.2,.05);mesh(g,unit,'#ff2a3c',x,.85+low,-2.12,.45,.2,.05)}}
 G.scene.add(g);return g}
function seated(shirt){const p=person(shirt);p.legs[0].rotation.x=p.legs[1].rotation.x=-1.4;p.arms[0].rotation.x=p.arms[1].rotation.x=-1.1;return p}
const PAINT=['#c4323f','#2f6fd0','#e0b030','#1f9b8b','#7a3fa0','#d8d8e0','#222831','#d5d5d6','#397479','#646b78'];
const SHIRTS=['#ffad72','#76d9ff','#74d6a0','#e8e8f0'];
// A seat is an actual cabin-relative pose. H7 rigs are taller than the small
// vehicle model; a seated-only visual scale and hips/limb placement fit the
// glass cabin geometrically instead of exposing the original standing body.
const seatStates=new Map();
function releaseSeat(g){const old=seatStates.get(g);if(!old)return;g.scale.copy(old.scale);if(g.userData.cityVehicleSeat?.bike){g.rotation.x=g.rotation.z=0;for(const l of g.legs||[])l.rotation.z=0}delete g.userData.cityVehicleSeat;seatStates.delete(g)}
function fitSeat(c,g,role='driver',index=0){if(!c?.g||!g?.legs||!g?.arms)return false;
 let state=seatStates.get(g);if(!state){state={scale:g.scale.clone(),vehicle:c};seatStates.set(g,state)}state.vehicle=c;
 const bike=!!c.kind?.bike,back=role==='rear',driver=role==='driver',factor=bike?.79:.70,pitch=bike?(driver?.72:.18):0;
 const x=bike?0:driver?-.34:back?(index%2?.32:-.32):.34;
 const y=bike?.84-.91*state.scale.y*factor*Math.cos(pitch):c.tank?-.45:Math.min(-.48,Number.isFinite(c.citySeatY)?c.citySeatY+.46:-.48);
 const z=bike?(driver?-.22:-.67)-.91*state.scale.z*factor*Math.sin(pitch):back?-.72:driver?.12:.08;
 if(state.role===role&&state.index===index&&Math.abs(g.position.x-x)+Math.abs(g.position.y-y)+Math.abs(g.position.z-z)<.002&&Math.abs(g.scale.x-state.scale.x*factor)<.002){if(bike){g.rotation.set(pitch,0,0);g.userData.cityVehicleSeat.bike=true}return true;}
 state.role=role;state.index=index;g.scale.copy(state.scale).multiplyScalar(factor);g.position.set(x,y,z);g.rotation.set(pitch,0,0);g.visible=true;g.userData.cityVehicleSeat={role,vehicleId:c.trafficId,bike};
 for(let i=0;i<2;i++){g.legs[i].rotation.set(bike?-1.03:-1.4,0,bike?(i?1:-1)*.44:0);g.arms[i].rotation.set(driver?-1.1:-.12,0,0);if(g.h7){g.h7.legs[i].knee.rotation.x=bike?1.68:1.42;g.h7.legs[i].ankle.rotation.x=bike?-.60:-.2;g.h7.arms[i].elbow.rotation.x=driver?-.46:0}}
 return true
}
function syncSeats(c){if(!c?.g?.parent||c.carjack)return;let i=0;for(const g of c.g.children){if(!g.legs||!g.arms)continue;const driver=c.driver===g||G.car===c&&G.hero===g,front=G.ride===c&&G.hero===g;fitSeat(c,g,driver?'driver':front?'front':'rear',i);if(!driver&&!front)i++}}
G.vehicleSeats={sync:syncSeats,fit:fitSeat,release:releaseSeat};
function seatedDriver(c){if(!c.driver){c.driver=seated(pick(SHIRTS));c.g.add(c.driver)}fitSeat(c,c.driver);return c.driver}
function newCivilian(i,ambient=false){const taxi=i%8===0,kind=KINDS[taxi?0:i%7===3?2:i%4===1?3:i%5===2?1:0],g=build(kind,taxi?'#e4bd35':PAINT[i%PAINT.length]),vertical=i%2===0,dir=i%4<2?1:-1,road=(i>=18&&vertical?198+(i%6)*44:(i%7-4)*44+22)+dir*3,p=i>=18&&!vertical?rnd(176,405):rnd(-150,150);if(taxi){mesh(g,unit,'#fff2b2',0,1.82,0,.8,.16,.55);mesh(g,unit,'#111',0,1.94,0,.34,.08,.3)}
 const speed=rnd(9,15),c={g,kind,kindIndex:KINDS.indexOf(kind),vertical,dir,road,baseRoad:road,p,speed,speed0:speed,v:0,hp:100,driver:null,hot:false,taxi,parked:!ambient&&i>=26,ambient,trafficId:(ambient?'ambient-car-':'civilian-car-')+i};
 if(c.parked)c.registeredOwnerId=26+i;else seatedDriver(c);
 if(ambient)g.visible=false;else place(c);return c}
export const cars=Array.from({length:30},(_,i)=>newCivilian(i));
function place(c){c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road);c.g.rotation.y=c.vertical?(c.dir>0?0:Math.PI):c.dir*Math.PI/2}
/* ---------- police ---------- */
export const cops=Array.from({length:11},(_,i)=>{const g=build(KINDS[0],'#101418');mesh(g,unit,'#e8ecf4',0,.82,0,2.03,.4,1.6);const l=mesh(g,unit,'#ff2a3c',0,1.75,-.3,1.2,.18,.4);const driver=seated('#24344a');g.add(driver);g.visible=false;const c={g,kind:KINDS[0],hp:100,light:l,out:false,responding:false,driver,trafficId:'police-car-'+i,preferredDriverId:100+i};fitSeat(c,driver);return c});
let heatT=0,caught=0,flee=[];
// Persist the live search independently of world time, using plain values only.
const validZone=z=>z&&Number.isFinite(z.x)&&Number.isFinite(z.z)&&Number.isFinite(z.r)&&z.r>0?{x:z.x,z:z.z,r:z.r}:null;
G.captureLawState=()=>({wanted:Math.max(0,Math.min(5,Number(G.wanted)||0)),zone:validZone(G.zone),heatElapsed:Math.max(0,Math.min(22,heatT)),violentRemaining:Math.max(0,Math.min(12000,(G.deadlyForceUntil||0)-Date.now()))});
G.restoreLawState=law=>{
 // Older saves did not store live stars. Only infer an active confirmed incident.
 const legacy=(G.s.card?.dispatch?.missions||[]).filter(m=>m.kind==='crime'&&m.actorId==='player'&&m.identified&&!['incident','resolved','expired','cancelled'].includes(m.state)),last=legacy.at(-1);
 G.wanted=Math.max(0,Math.min(5,Number(law?.wanted??Math.max(0,...legacy.map(m=>m.stars||0)))||0));
 G.zone=validZone(law?.zone)||(G.wanted&&last?{...last.position,r:34+11*G.wanted}:null);
 heatT=G.wanted?Math.max(0,Math.min(22,Number(law?.heatElapsed)||0)):0;
 G.deadlyForceUntil=G.wanted?Date.now()+Math.max(0,Math.min(12000,Number(law?.violentRemaining)||0)):0;
 caught=0;G.held=false;G.handsUp=false;
};
function clearSearch(){G.wanted=0;G.zone=null;G.deadlyForceUntil=0;heatT=0;caught=0;}
const rc=document.createElement('canvas');rc.width=rc.height=80;rc.style.cssText='width:46px;height:46px';const policeHud=document.createElement('div'),policeText=document.createElement('span');policeHud.id='policeHud';policeHud.append(rc,policeText);document.body.append(policeHud);const rg=rc.getContext('2d');
function ring(stars,c){rg.clearRect(0,0,80,80);const unknown=!!G.zone&&!G.dispatch?.identified,units=G.dispatch?.assigned?.size||0,arrived=G.dispatch?.arrived||0;rc.hidden=!G.playing||!!G.cine||!stars&&!unknown&&!units;policeHud.hidden=rc.hidden;if(rc.hidden)return;policeText.textContent=G.dispatch?.status||'';const col=unknown?'#ffd23c':G.isViolent?.()?'#ff2a3c':'#ff8a2a';rg.lineWidth=8;rg.strokeStyle='#000a';rg.beginPath();rg.arc(40,40,33,0,7);rg.stroke();rg.strokeStyle=col;rg.beginPath();rg.arc(40,40,33,-1.57,-1.57+Math.max(c,units?arrived/units:stars/5)*6.283);rg.stroke();rg.fillStyle='#07121c';rg.beginPath();rg.arc(40,40,27,0,7);rg.fill();rg.textAlign='center';rg.fillStyle=col;rg.font=stars>3?'bold 14px system-ui':'bold 23px system-ui';rg.fillText(unknown?'?':stars?'★'.repeat(Math.min(stars,5)):'!',40,38);rg.font='bold 11px system-ui';rg.fillStyle='#fff';rg.fillText(units?arrived+'/'+units+' units':unknown?'Report':'Search',40,53)}
// line of sight: walls block bullets and eyes
G.los=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/1.2),outsideHill=p=>p.x<500&&G.countyTerrain?.countyAt(p.x,p.z)?.id!=='maverick'&&!!G.countyTerrain?.countyAt(p.x,p.z),slope=outsideHill(a)||outsideHill(b);
 if(!slope){const ay=a.y||0,by=b.y||0;if(Math.abs(ay-by)>2.2&&Math.max(ay,by)>1.5)return false;const base=Math.min(ay,by)>1.45?Math.min(ay,by):0;for(let i=1;i<n;i++)if(G.blocked(a.x+dx*i/n,a.z+dz*i/n,.1,base))return false;return true}
 const ga=G.landHeight(a.x,a.z),gb=G.landHeight(b.x,b.z),level=(p,g)=>Number.isFinite(p.y)?Math.max(p.y,g):g,ay=level(a,ga),by=level(b,gb),ra=ay-ga,rb=by-gb;
 // Downhill and uphill sightlines use world-space eye heights while indoor
 // floor separation remains relative to the actual ground underneath.
 if(Math.abs(ra-rb)>2.2&&Math.max(ra,rb)>1.5)return false;
 for(let i=1;i<n;i++){const q=i/n,x=a.x+dx*q,z=a.z+dz*q,y=ay+(by-ay)*q,ground=G.landHeight(x,z);if(y+1.35<ground||G.blocked(x,z,.1,y))return false}return true
};
G.crime=(stars,why,violent=false,at=(G.car?.g||G.ride?.g||G.hero).position)=>{G.wanted=Math.min(5,Math.max(G.wanted||0,Math.ceil(stars)));G.s.heat++;heatT=0;if(violent)G.deadlyForceUntil=Date.now()+12000;G.zone={x:at.x,z:at.z,r:34+G.wanted*11};if(why)say(why+' Police are looking for you.')};
// Deadly force is a behavior flag, never a wanted-star threshold. Minor crimes alone cannot authorize gunfire.
G.deadlyForceUntil=0;
G.isViolent=()=>Date.now()<(G.deadlyForceUntil||0);G.lethal=()=>G.isViolent()&&!!G.aiming&&!(G.joy&&Math.hypot(G.joy.x||0,G.joy.y||0)>.25)&&!G.keys?.w&&!G.keys?.a&&!G.keys?.s&&!G.keys?.d&&!G.keys?.shift;
// Arrests have distinct fictional bookings, preserve the mission, and play a scene at the actual
// stop before delivering the player into a saved station holding cell.
const clearArrestScene=()=>{const a=G.arrestScene;if(!a)return;clearInterval(a.timer);G.scene.remove(a.actor);G.arrestScene=null};
const oldEndCine=G.endCine;G.endCine=()=>{clearArrestScene();oldEndCine?.()};
G.busted=(why='BUSTED.',detail={})=>{
 if(G.arrestScene||G.station?.inCustody)return;
 const loc=(G.car?.g||G.ride?.g||G.hero).position.clone(),j=G.police?.jurisdictionAt(loc)||{department:'central',precinct:'Downtown',name:'Maverick City Police'};
 const charge=detail.charge||G.dispatch?.lastCharge||'Public-order offence',type=detail.type==='surrender'?'surrender':detail.type==='warrant'||/warrant/i.test(charge)?'warrant':detail.type==='vehicle'||/carjack|vehicle taken|hit.and.run/i.test(charge)?'vehicle':detail.type||(/assault|shots|robbery|invasion/i.test(charge)?'violent':'pursuit');
 const incident=G.dispatch?.missions?.find(m=>detail.missionId!=null&&m.id===detail.missionId)||G.dispatch?.missions?.findLast?.(m=>m.actorId==='player'&&m.identified&&m.charge===charge);
 const offense={missionId:incident?.id??detail.missionId??null,charge,stars:Number(incident?.stars||G.wanted)||0,violent:!!incident?.violent,kind:incident?.kind||'booking',outcome:type};
 if(G.aircraft?.active)G.aircraft.forceExit?.({silent:true});if(G.ride)leaveRide();leave(true);G.habitatFloors?.resetForRecovery?.();
 const actor=G.hero.clone(true);actor.visible=true;actor.userData.isPlayer=false;actor.position.copy(G.hero.position);
 if(type==='surrender'&&G.hero.arms){const ids=G.hero.arms.map(a=>G.hero.children.indexOf(a));for(const i of ids)if(i>=0&&actor.children[i])actor.children[i].rotation.x=-2.8}
 G.scene.add(actor);clearSearch();G.handsUp=false;G.dispatch?.resolvePlayerSearch('arrest-closed',detail.missionId);
 G.s.hp=100;G.s.weapon='Fists';G.s.owned=['Fists'];G.s.ammo=0;
 if(type==='warrant'||/warrant/i.test(charge)){const c=G.court?.cases.find(c=>(!detail.caseId||c.id===detail.caseId)&&c.actorId==='player'&&c.status==='warrant');if(c&&c.status==='warrant'){c.status='scheduled';c.warrant=false;c.hearingAt=(G.s.clock||0)+80;}}
 const record={type,charge,offense,department:detail.department||j.department,precinct:detail.precinct||j.precinct,at:G.s.clock||0,position:{x:loc.x,z:loc.z}};const a=G.s.arrests??=[];a.push(record);if(a.length>30)a.shift();const booked=G.station?.begin(record,{offense});if(!booked)G.hero.position.set(PLACES.prison.door.x,0,PLACES.prison.door.z+2);G.events?.emit('player-arrested',record);
 const scripts={surrender:['Officer: Hands where I can see them. Thank you for cooperating.','You surrendered peacefully · '+charge],vehicle:['Officer: Step out of the vehicle and keep your hands visible.','Roadside detention · '+charge],warrant:['Officer: A court warrant is on record.','Court intake · hearing rescheduled'],violent:['Officer: You are being detained for a serious offence.','County intake · '+charge],pursuit:['Officer: Stop! You are under arrest.','Street apprehension · '+charge]};
 const lines=[...(scripts[type]||scripts.pursuit),j.name+' · '+record.precinct+' booking',booked?(record.prisonId?`${record.station} · Game sentence: ${record.sentenceDays} days. Check your cell schedule.`:`${record.station||'Central Police'} · Holding ${record.cell}. Game bail: $${record.bail?.amount||0} or wait for game release.`):'Released from County. Your mission continues.'];
 say(why+(booked?' Taken to '+(record.station||'Central Police')+'.':' Booked and processed.'),4);save();G.cutscene?.(lines,loc.x,loc.z);
 if(G.cine){G.cine.focusHero=false;const cine=G.cine;const timer=setInterval(()=>{if(G.cine!==cine){clearArrestScene();return}if(cine.t>=6.1){cine.focusHero=true;clearInterval(timer);G.scene.remove(actor)}},80);G.arrestScene={actor,timer,type}}else G.scene.remove(actor);
};
G.hospital=(why,local=null)=>{if(G.aircraft?.active)G.aircraft.forceExit?.({silent:true});if(G.ride)leaveRide();leave(true);G.habitatFloors?.resetForRecovery?.();clearSearch();const bill=Math.min(G.s.cash,25);G.s.cash-=bill;G.s.hp=100;if(G.prison?.inCustody&&G.prison.medicalRecovery?.())return;const d=local||PLACES.hospital.door,offset=local?1.8:12;G.hero.position.set(d.x,G.landHeight?.(d.x,d.z+offset)||0,d.z+offset);G.ragdoll?.reset?.(G.hero);G.injury?.clear?.(G.hero);let reflection='Back on your feet.';if(!G.onlineMode){const gift=G.s.prisonGift??={v:1,witness:'Joël',revealed:!!G.s.ks?.giftKnown,recoveries:0};gift.recoveries=(Number(gift.recoveries)||0)+1;reflection=gift.revealed?(gift.recoveries===1?'Mael: Joël’s gift. I really did find my way back.':'Mael: Still here. Joël never said it wouldn’t hurt.'):'Mael: I keep finding my way back. I wonder what that old man meant.'}save();G.cutscene?.([why,`${local?.name||'Doctors'} patched you up. Bill: $${bill}.`,reflection],d.x,d.z+(local?1.8:10))};
/* ---------- getting in and out ---------- */
const drive=document.getElementById('drive'),stick=document.getElementById('stick'),run=document.getElementById('run'),act=document.getElementById('act');
const exitBtn=document.createElement('button');exitBtn.id='exitBtn';exitBtn.textContent='Get out';exitBtn.hidden=true;document.getElementById('acts').prepend(exitBtn);
for(const b of drive.children){const k=b.dataset.k;b.onpointerdown=()=>G.keys[k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>G.keys[k]=0}
let gas=0,brake=0;const neutralInput=()=>{gas=brake=0;for(const k of ['w','s','a','d',' '])if(G.keys)G.keys[k]=0};G.resetVehicleInput=neutralInput;window.addEventListener('blur',neutralInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)neutralInput()});const hold=(el,set)=>{el.addEventListener('pointerdown',()=>set(1));for(const e of ['pointerup','pointerleave','pointercancel','lostpointercapture'])el.addEventListener(e,()=>set(0))};hold(act,v=>gas=v);hold(run,v=>brake=v);
let oldRun='';
function ui(on){drive.hidden=!on;stick.hidden=on;exitBtn.hidden=!on;if(on){oldRun=run.textContent;run.textContent='Brake';act.textContent='Gas'}else run.textContent=oldRun||'Run';gas=brake=0;G.keys.a=G.keys.d=0}
let spawnSeq=cars.length;
export function spawnCar(i,color,x,z){const kind=KINDS[i]||KINDS[0],g=build(kind,color);g.position.set(x,0,z);const c={g,kind,kindIndex:i,vertical:true,dir:1,road:x,p:z,speed:0,speed0:0,v:0,hp:100,driver:null,hot:false,parked:true,trafficId:'spawn-car-'+spawnSeq++};cars.push(c);return c}
function sideAccess(c,from=null,offset=2.2){const yaw=c.g.rotation.y,p=c.g.position,cs=Math.cos(yaw),sn=Math.sin(yaw),width=c.kind?.bike?.55:1.12,length=c.kind?.bike?1.1:2.18;const local=from?{x:(from.x-p.x)*cs-(from.z-p.z)*sn,z:(from.x-p.x)*sn+(from.z-p.z)*cs}:null;
 const results=[];for(const side of [-1,1]){for(const z of [.35,-.8,1.1]){const q=localPoint(c,side*offset,0,z);if(G.blocked(q.x,q.z,.46,q.y))continue;if((G.cars||[]).some(o=>o!==c&&o.g?.parent&&o.g.visible&&!o.dead&&Math.hypot(q.x-o.g.position.x,q.z-o.g.position.z)<1.8))continue;
 if(from){const direct=Math.hypot(q.x-from.x,q.z-from.z);if(direct>2.75)continue;let clear=true;for(let i=1;i<=Math.ceil(direct/.2);i++){const f=i/Math.ceil(direct/.2),x=from.x+(q.x-from.x)*f,zz=from.z+(q.z-from.z)*f,lx=(x-p.x)*cs-(zz-p.z)*sn,lz=(x-p.x)*sn+(zz-p.z)*cs;if(G.blocked(x,zz,.42,q.y)||(Math.abs(lx)<width+.25&&Math.abs(lz)<length+.22)){clear=false;break}}if(!clear)continue;results.push({q,side,score:direct})}else results.push({q,side,score:side===-1?0:1})
 }}return results.sort((a,b)=>a.score-b.score)[0]||null}
function roadside(c,g,offset=2.5){const access=sideAccess(c,null,offset);releaseSeat(g);const a=c.g.rotation.y,x=c.g.position.x,z=c.g.position.z;G.scene.add(g);g.position.set(x,G.landHeight?.(x,z)||0,z);if(access){g.position.copy(access.q);g.position.y=G.landHeight?.(access.q.x,access.q.z)||0;}else for(const d of [offset,-offset,offset+1,-offset-1]){const nx=x+Math.cos(a)*d,nz=z-Math.sin(a)*d;if(!G.blocked(nx,nz)){g.position.set(nx,G.landHeight?.(nx,nz)||0,nz);break}}g.rotation.set(0,a,0);g.legs?.forEach(l=>l.rotation.set(0,0,0));g.arms?.forEach(l=>l.rotation.set(0,0,0));g.visible=true}
G.abandonDriver=(c,{preservePosition=false}={})=>{if(!c?.driver||c.partnerDriver)return false;bindDriver(c,'civilian',true);const d=c.driver,record=c.driverRecord;if(preservePosition&&d.parent===G.scene){releaseSeat(d);d.visible=true;d.rotation.x=d.rotation.z=0;d.legs?.forEach(l=>l.rotation.set(0,0,0));d.arms?.forEach(l=>l.rotation.set(0,0,0))}else roadside(c,d);flee.push({g:d,t:7,record,yaw:c.g.rotation.y-Math.PI/2});c.driver=null;c.driverRecord=null;c.parked=true;c.v=c.roll=0;c.trafficPath=null;c.trafficRetained=true;G.everyone?.register?.();return true};
const occupied=c=>!!c?.driver&&c.driver.parent===c.g;
function claimCar(c,{work=false}={}){G.traffic.parking.release(c);if(c.npcParkingId)forgetNpcParking(c);c.mine=!work;c.trafficRetained=true;c.playerParked=false;c.v=c.roll=0;G.resetMovement?.();G.car=c;G.ride=null;G.hero.visible=true;driverSeat(c,G.hero);G.side?.vehicleChanged?.(c);ui(true);if(!work)rememberParking(c);return true}
export function enter(c,{requireAccess=false}={}){if(c?.dealerStock){G.dealerships?.openVehicle(c);return false}if(!c||c.dead||c.sinking||c.sunk)return say('This vehicle is unusable.',2);
 if(occupied(c))return beginCarjack(c);
 if(requireAccess&&!sideAccess(c,G.hero.position))return say('Approach a clear vehicle door.',2),false;
 if(cops.includes(c))c.playerTaken=true;
 if(!c.mine){c.hot=true;G.crime(cops.includes(c)?2:1,cops.includes(c)?'Police cruiser taken.':'Vehicle taken.',false,c.g.position)}
 return claimCar(c)
}
// Fictional gameplay sequence. A baked GLB car has no detachable door node, so
// during the animation we clip only the bounded driver-side aperture and swing
// a matching solid panel on a real vehicle-relative hinge. The normal car model
// and all its materials are restored after the short interaction.
const actionCard=document.createElement('div');actionCard.hidden=true;actionCard.style.cssText='position:fixed;left:50%;top:19%;transform:translateX(-50%);z-index:18;background:#10202de8;border:1px solid #d5c1aa;color:#e9ecef;padding:9px 13px;border-radius:10px;display:flex;gap:12px;align-items:center;font:700 13px system-ui;box-shadow:0 3px 14px #080d16cc';
const actionLabel=document.createElement('span'),cancelJack=document.createElement('button');cancelJack.textContent='Cancel';cancelJack.style.cssText='border:1px solid #b9c3cd;border-radius:7px;background:#293c4e;color:white;padding:7px 12px';actionCard.append(actionLabel,cancelJack);document.body.append(actionCard);
const jackCSS=document.createElement('style');jackCSS.textContent='[data-vehicle-action][hidden]{display:none!important}';document.head.append(jackCSS);actionCard.dataset.vehicleAction='carjack';
let jacking=null,jackSequence=0;const smooth=f=>{f=Math.max(0,Math.min(1,f));return f*f*(3-2*f)};
const localPoint=(c,x,y,z)=>c.g.localToWorld(new T.Vector3(x,y,z));
const jackReports=[];
function doorVisual(c){if(c.kind?.bike)return null;const body=c.g.children.find(o=>o.isMesh&&o.material?.color&&!o.userData.cityVehicleAddon),color=body?.material.color||new T.Color('#536777'),skin=c.g.userData.skin?.wrap;
 let left=-.92,top=1.38;
 if(skin){skin.updateWorldMatrix(true,true);c.g.updateWorldMatrix(true,false);const inv=c.g.matrixWorld.clone().invert(),box=new T.Box3();skin.traverse(m=>{if(!m.isMesh||!m.geometry)return;m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,xf=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld);box.union(b.clone().applyMatrix4(xf))});if(Number.isFinite(box.min.x)){left=Math.max(-1.30,Math.min(-.68,box.min.x+.065));top=Math.max(1.02,Math.min(1.54,box.max.y-.07))}}
 const hinge=new T.Group(),front=.70,back=-.61,bottom=.61,windowY=bottom+(top-bottom)*.56;
 hinge.name='Animated vehicle door';hinge.userData.cityVehicleDoor=true;hinge.position.set(left,bottom,front);hinge.visible=false;c.g.add(hinge);
 const panel=(col,px,py,pz,sx,sy,sz,glass=false)=>{const m=mesh(hinge,unit,col,px,py,pz,sx,sy,sz);if(glass){m.material.transparent=true;m.material.opacity=.48;m.material.depthWrite=false}return m};
 const midz=-(front-back)/2,len=front-back,dy=windowY-bottom;
 panel(color,0,dy/2,midz,.095,dy+.05,len);panel('#556d82',0,(top-windowY)/2+dy,midz,.055,top-windowY-.025,len-.13,true);panel('#1d252e',0,top-bottom,midz,.08,.065,len);for(const z of [-.045,-len+.045])panel('#26323b',0,dy+(top-windowY)/2,z,.085,top-windowY,.08);panel('#202833',-.057,dy*.84,-len+.28,.06,.045,.18);
 const aperture=[new T.Plane(new T.Vector3(1,0,0),-.04-left*.30),new T.Plane(new T.Vector3(0,0,1),-(front+.035)),new T.Plane(new T.Vector3(0,0,-1),back-.035),new T.Plane(new T.Vector3(0,1,0),-(top+.08)),new T.Plane(new T.Vector3(0,-1,0),bottom-.10)];
 c.g.updateWorldMatrix(true,false);for(const plane of aperture)plane.applyMatrix4(c.g.matrixWorld);
 return {hinge,left,top,aperture,modified:new Map(),clippingWas:G.renderer?.localClippingEnabled}
}
function cutDoor(a){const d=a.door;if(!d)return;if(G.renderer)G.renderer.localClippingEnabled=true;d.hinge.visible=true;
 const clip=m=>{if(!m.isMesh||!m.material||d.modified.has(m)||m.userData.cityVehicleAddon)return;const original=m.material,copy=mat=>{const o=mat.clone();o.clippingPlanes=d.aperture;o.clipIntersection=true;o.clipShadows=true;o.needsUpdate=true;return o};m.material=Array.isArray(original)?original.map(copy):copy(original);d.modified.set(m,original)};
 // GLB bodies are baked; clip just the aperture in the actual visible body.
 // Primitive fallback remains supported while a streamed GLB is arriving.
 for(const o of a.c.g.children)if(o!==d.hinge&&!o.legs&&!o.userData.serviceLabel){if(o.isMesh)clip(o);else if(o===a.c.g.userData.skin?.wrap)o.traverse(clip)}
}
function closeDoor(a){const d=a.door;if(!d)return;for(const [m,original] of d.modified){for(const material of Array.isArray(m.material)?m.material:[m.material])if(material!==original)material?.dispose?.();m.material=original}d.modified.clear();d.hinge.traverse(o=>{if(o.isMesh)o.material?.dispose?.()});d.hinge.removeFromParent();if(G.renderer)G.renderer.localClippingEnabled=!!d.clippingWas;a.door=null}
function jackPose(g,amount){if(!g?.arms||!g?.legs)return;g.arms[0].rotation.set(-.55*amount,0,0);g.arms[1].rotation.set(-1.18*amount,0,-.17*amount);for(const arm of g.h7?.arms||[])arm.elbow.rotation.x=-.32*amount}
function resetJackPose(g){if(!g)return;for(const a of g.arms||[])a.rotation.set(0,0,0);for(const l of g.legs||[])l.rotation.set(0,0,0);for(const a of g.h7?.arms||[])a.elbow.rotation.x=0;for(const l of g.h7?.legs||[])l.knee.rotation.x=0}
function jackPhase(a,phase,label){a.phase=phase;a.t=0;actionLabel.textContent=label;G.events?.emit?.('vehicle-action-phase',{kind:'carjack',vehicleId:a.c.trafficId,phase})}
function reportJack(a,attempt=false){if(a.reported)return;a.reported=true;const charge=attempt?'Attempted carjacking.':a.police?'Police cruiser stolen.':'Carjacking.';G.crime(a.police?2:1,charge,false,a.c.g.position);
 // The existing victim remains a real witness; report through the existing
 // incident/dispatch system, not a fabricated wanted-star jump.
 const position={x:a.c.g.position.x,y:a.c.g.position.y||0,z:a.c.g.position.z},witnessId=a.record?.id??(a.police?'officer':'driver'),evidence=G.dispatch?.capturePlayerReport?.(position,witnessId);if(a.police)G.dispatch?.reportPlayer?.(charge,position,witnessId,evidence);else jackReports.push({state:G.s,time:1.65,charge,position,witnessId,evidence});
 G.events?.emit?.('vehicle-action',{kind:'carjack',vehicleId:a.c.trafficId,actorId:'player',victimId:a.record?.id??null,outcome:attempt?'interrupted':'completed',position})
}
function cancelCarjack(line='Vehicle interaction cancelled.'){const a=jacking;if(!a)return false;const {c,d}=a;jacking=null;actionCard.hidden=true;closeDoor(a);
 if(!G.car&&!G.ride){releaseSeat(G.hero);G.hero.scale.copy(a.heroScale);resetJackPose(G.hero);if(a.phase==='board'&&!G.heroDown){const q=localPoint(c,a.doorX-.7,0,.55);if(!G.blocked(q.x,q.z,.48,q.y))G.hero.position.copy(q)}}
 if(!a.extracted&&occupied(c)&&c.driver===d){fitSeat(c,d,'driver');c.parked=a.parked}else{c.parked=true;if(a.extracted&&G.s===a.state)reportJack(a,true)}
 c.carjack=false;c.policeHold=a.policeHold;c.contactHold=a.contactHold;G.doorBusy=false;G.action=null;G.resetMovement?.();if(line)say(line,2);return true
}
cancelJack.onclick=()=>cancelCarjack();
function beginCarjack(c){if(jacking||G.doorBusy||G.car||G.ride||G.heroDown||G.cine||!G.playing||c?.dead||c?.sinking||c?.sunk||!occupied(c)||c.driverDisabled||c.partnerDriver||G.ragdoll?.bodies?.has?.(c.driver))return say('That vehicle interaction is unavailable.',2),false;
 if(Math.max(Math.abs(c.v||0),Math.abs(c.roll||0))>3.4)return say('Vehicle is moving too fast.',2),false;
 if(Math.hypot(c.g.position.x-G.hero.position.x,c.g.position.z-G.hero.position.z)>4.1)return say('Move closer to the vehicle.',2),false;
 const reachable=sideAccess(c,G.hero.position);if(!reachable||reachable.side!==-1)return say('Approach the clear driver-side door.',2),false;
 const police=cops.includes(c),d=c.driver;bindDriver(c,police?'police':'civilian',true);const door=doorVisual(c),doorX=door?.left||-.22,approach=localPoint(c,doorX-(c.kind?.bike?.95:.72),0,.58),outside=localPoint(c,doorX-(c.kind?.bike?1.15:1.16),0,-.64);
 if(G.blocked(approach.x,approach.z,.47,approach.y)||G.blocked(outside.x,outside.z,.47,outside.y)){if(door)closeDoor({door});say('There is no room beside this vehicle.',2);return false}
 if(c.curbParking)G.traffic.parking.release(c);if(c.booking&&G.rideApp?.booking?.c===c)G.rideApp.cancelBooking?.();G.rideApp?.stop(c);
 const seq=++jackSequence,variation=police?.85:((Number(c.driverRecord?.id)||seq)%3===0?.7:.32);
 const a=jacking={state:G.s,c,d,record:c.driverRecord,police,phase:'approach',t:0,elapsed:0,door,doorX,approach,outside,variation,heroScale:G.hero.scale.clone(),driverScale:seatStates.get(d)?.scale.clone()||d.scale.clone(),parked:c.parked,policeHold:c.policeHold||0,contactHold:c.contactHold||0,extracted:false,reported:false};
 c.carjack=true;c.parked=true;c.v=c.roll=0;c.policeHold=Math.max(c.policeHold||0,8);c.contactHold=Math.max(c.contactHold||0,8);c.trafficRetained=true;G.doorBusy=true;G.resetMovement?.();actionCard.hidden=false;actionLabel.textContent='Vehicle interaction…';G.action=null;return true
}
function detachCarjackDriver(a){const {c,d}=a;G.scene.attach(d);releaseSeat(d);d.scale.copy(a.driverScale);resetJackPose(d);d.rotation.set(0,c.g.rotation.y,0);d.visible=true;a.extracted=true;
 const n=(G.people||[]).find(x=>x.g===d);if(n){n.vehicle=null;n.replanPending=true;n.callInterrupted=true;n.activityOverride=null;n.squat=false}
 if(a.police){c.out=true;c.footAgent={g:d,rid:a.record?.id,name:a.record?.name||'Patrol officer',home:c.home,department:c.department,cool:0,down:0,hp:70};c.path=null;c.routeGoal=null}
 else G.abandonDriver(c,{preservePosition:true})
}
function stepCarjack(dt,t){for(let i=jackReports.length-1;i>=0;i--){const r=jackReports[i];if(r.state!==G.s){jackReports.splice(i,1);continue}if((r.time-=dt)<=0){G.dispatch?.reportPlayer?.(r.charge,r.position,r.witnessId,r.evidence);jackReports.splice(i,1)}}
 const a=jacking;if(!a)return;const {c,d}=a;a.t+=dt;a.elapsed+=dt;
 if(G.s!==a.state||c.dead||c.sunk||c.sinking||c.g.visible===false||G.heroDown||G.ragdoll?.bodies?.has?.(G.hero)||G.cine||G.car||G.ride||a.elapsed>8||!a.extracted&&(!occupied(c)||c.driver!==d||c.driverDisabled||G.ragdoll?.bodies?.has?.(d)))return cancelCarjack('Vehicle interaction interrupted.');
 c.v=c.roll=0;c.policeHold=Math.max(c.policeHold||0,1);c.contactHold=Math.max(c.contactHold||0,1);G.doorBusy=true;G.action=null;
 if(a.phase==='approach'){const h=G.hero.position,gap=Math.hypot(h.x-a.approach.x,h.z-a.approach.z);G.hero.rotation.y=Math.atan2(c.g.position.x-h.x,c.g.position.z-h.z);if(gap>.11){const k=Math.min(gap,3.4*dt)/gap;move(h,(a.approach.x-h.x)*k,(a.approach.z-h.z)*k,.45);walk(G.hero,true,t);if(a.t>2.0)return cancelCarjack('The vehicle door is out of reach.');return}walk(G.hero,false,t);jackPhase(a,'open',c.kind?.bike?'Taking hold…':'Opening the door…');return}
 if(a.phase==='open'){jackPose(G.hero,smooth(a.t/.36));if(a.door&&a.t>.035){cutDoor(a);a.door.hinge.rotation.y=smooth(a.t/.40)*1.02}
  if(a.t>=.43){G.cityAudio?.sfx?.('door');jackPhase(a,'tug','Driver resists…')}return}
 if(a.phase==='tug'){if(a.door){cutDoor(a);a.door.hinge.rotation.y=1.02-.08*Math.sin(a.t*14)}jackPose(G.hero,.80+.17*Math.sin(a.t*15));d.arms?.forEach((r,i)=>r.rotation.x=-.8+.20*Math.sin(a.t*11+i));if(a.t>=a.variation){a.pullStart=d.position.clone();a.pullScale=d.scale.clone();a.pullEnd=c.g.worldToLocal(a.outside.clone());jackPhase(a,'pull','Driver getting out…')}return}
 if(a.phase==='pull'){if(a.door)cutDoor(a);const k=smooth(a.t/.76);d.position.lerpVectors(a.pullStart,a.pullEnd,k);d.scale.lerpVectors(a.pullScale,a.driverScale,k);d.rotation.y=-Math.PI*.42*k;d.legs?.forEach(l=>l.rotation.x=-1.4*(1-k));d.h7?.legs?.forEach(l=>l.knee.rotation.x=1.42*(1-k));jackPose(G.hero,1-k*.38);if(k>=1){detachCarjackDriver(a);a.boardStart=c.g.worldToLocal(G.hero.position.clone());jackPhase(a,'board','Getting in…')}return}
 if(a.phase==='board'){if(a.door){cutDoor(a);a.door.hinge.rotation.y=1.02*(1-smooth((a.t-.38)/.34))}const k=smooth(a.t/.66),bike=c.kind?.bike,target=new T.Vector3(bike?0:-.34,bike?.22:Math.min(-.48,Number.isFinite(c.citySeatY)?c.citySeatY+.46:-.48),bike?.03:.12);const p=a.boardStart.clone().lerp(target,k);G.hero.position.copy(c.g.localToWorld(p));G.hero.scale.copy(a.heroScale).multiplyScalar(bike?1:1-.30*k);G.hero.rotation.y=c.g.rotation.y;G.hero.legs?.forEach(l=>l.rotation.x=-1.4*k);G.hero.h7?.legs?.forEach(l=>l.knee.rotation.x=1.42*k);jackPose(G.hero,k*.8);
  if(a.t>=.73){closeDoor(a);jacking=null;actionCard.hidden=true;c.carjack=false;c.hot=true;if(a.police)c.playerTaken=true;seatStates.set(G.hero,{scale:a.heroScale,vehicle:c});claimCar(c);c.policeHold=0;c.contactHold=0;G.doorBusy=false;G.action=null;reportJack(a,false);say('Vehicle taken.',2);save()}return}
}
function vehicleOptions(c){const law=cops.includes(c),label=law?'Police cruiser':c.taxi?'Taxi':c.kind?.name||'Vehicle',choices=[];
 if(law)choices.push(['Talk to officer',()=>G.police?.interactCruiser?.(c)]);else if(occupied(c)&&!c.driverDisabled)choices.push(['Ask for a ride',()=>requestRide(c)]);
 if(!occupied(c)&&c.taxi&&!c.hot)choices.push(['Work for Cabby',()=>G.cabWork?.start(c)]);
 if(occupied(c))choices.push(['Carjack vehicle',()=>beginCarjack(c)]);else choices.push(['Drive empty vehicle',()=>enter(c,{requireAccess:true})]);
 choices.push(['Cancel',()=>{}]);panel(label,'Choose an interaction.',choices)}
G.carjack={begin:beginCarjack,cancel:cancelCarjack,options:vehicleOptions,get active(){return jacking},step:stepCarjack};
const sirenButton=document.createElement('button');sirenButton.id='citySirenBtn';sirenButton.type='button';sirenButton.style.gridArea='1/2';sirenButton.hidden=true;sirenButton.onclick=()=>G.sirens?.toggle(G.car);document.getElementById('acts').append(sirenButton);
G.hooks.push(()=>{const c=G.car,on=G.playing&&!G.cinematicInputLocked?.()&&!G.phoneOpen&&!G.wheelOpen&&!!c?.siren;sirenButton.hidden=!on;if(on)sirenButton.textContent=c.siren.mode==='off'?'Siren off':c.siren.mode==='urgent'?'Urgent':'Siren on'});
export function leave(quiet){const c=G.car;if(!c)return;if(!quiet&&!sideAccess(c))return say('No clear exit. Reposition the vehicle.',2);if(c.siren?.manual&&G.sirens?.active(c))G.sirens.set(c,'off','driver exited',false);G.rideApp?.stop(c);if(!c.driver||c.playerTaken)c.parked=true;c.g.rotation.x=c.g.rotation.z=0;c.vh=undefined;c.st=0;c.v=c.roll=0;c.engineThrottle=0;G.car=null;roadside(c,G.hero,2.2);G.side?.vehicleChanged?.(null,c);ui(false);c.playerParked=true;rememberParking(c);save()}
exitBtn.onclick=()=>G.boats?.active?G.boats.leave():G.ride?G.leaveRide?.():leave();
function sell(c){if(G.wanted>0)return say('Chop shop: You are too hot. Lose the police first.');const value=Math.round(c.kind.price*(c.hp/100)*(c.hot?.6:1));
 panel('Chop Shop',`${c.kind.name}, ${Math.round(c.hp)}% condition${c.hot?', reported stolen (pays less)':''}.`,[['📝 Register to me — $20',()=>G.register?.(c)],[`Sell for $${value}`,()=>{if(c.reg!=null)return say('That one is registered to you. It is not for sale.');leave();G.s.cash+=value;c.mine=c.hot=false;forgetParking(c);c.registeredOwnerId=60+(cars.indexOf(c)%30);c.hp=100;c.parked=true;c.g.position.set(rnd(-150,150),0,(Math.random()<.5?-1:1)*(44*(1+Math.random()*2|0))+19);say('Sold: +$'+value)}]])}
let chopAsked=false,lastRideOffer=null;
function leaveRide(){const c=G.ride;if(!c)return;G.rideApp?.stop(c);G.ride=null;c.parked=!c.driver||c.cab;c.trafficPath=null;c.flowAnchor=null;c.v=c.roll=0;roadside(c,G.hero,2.4);G.side?.vehicleChanged?.(null,c);ui(false);say('Ride ended. Thanks for the lift.',2);save()}
G.leaveRide=leaveRide;
function bindDriver(c,role='civilian',force=false){if(!c.driver||!c.g?.parent||!G.population?.claim)return c.driverRecord;if(c.ambient&&!force&&!c.driverRecord&&!c.partnerDriver)return null;const bound=G.population.forMesh(c.driver);if(bound){c.driverRecord=bound;if(c.reg==null&&c.registeredOwnerId==null)c.registeredOwnerId=bound.id;return bound}if(!force&&c.driverBindAfter>G.traffic.time)return c.driverRecord;c.driverBindAfter=G.traffic.time+2;
 c.driverRecord=G.population.claim(c.driver,{role,job:role==='police'?'officer':'driver',preferredId:c.driverRecord?.id??c.preferredDriverId,key:c.trafficId});if(c.driverRecord){c.driver.userData.rid=c.driverRecord.id;if(role==='civilian'&&c.reg==null&&c.registeredOwnerId==null)c.registeredOwnerId=c.driverRecord.id}return c.driverRecord}
export function ensureDriver(c){if(!c.driver)seatedDriver(c);bindDriver(c,'civilian',true);return c.driver}
function passengerSeat(c,g){c.g.add(g);fitSeat(c,g,'front')}
function driverSeat(c,g){c.g.add(g);fitSeat(c,g,'driver')}
export function boardRide(c){if(c.dead||c.sinking||c.sunk)return false;ensureDriver(c);c.trafficRetained=true;G.resetMovement?.();G.ride=c;G.car=null;c.v=0;G.joy.x=G.joy.y=0;for(const k of ['a','d','w','s',' '])G.keys[k]=0;passengerSeat(c,G.hero);G.side?.vehicleChanged?.(c);ui(false);stick.hidden=true;exitBtn.hidden=false;G.cabWork?.offer(c);return true}
G.transferDriver=(c,n)=>{if(!c||G.car!==c||!n?.g||c.dead||c.sinking||c.driver)return false;G.rideApp?.stop(c);G.resetMovement?.();c.v=c.roll=0;c.engineThrottle=0;c.partnerDriver=n;c.driver=n.g;c.driverRecord=n.record||G.population?.forMesh(n.g)||null;n.vehicle=c;driverSeat(c,n.g);passengerSeat(c,G.hero);G.car=null;G.ride=c;c.parked=false;ui(false);stick.hidden=true;exitBtn.hidden=false;return true};
G.takeWheel=c=>{if(!c||G.ride!==c||!c.partnerDriver||c.dead||c.sinking)return false;const n=c.partnerDriver;G.rideApp?.stop(c);c.v=c.roll=0;c.engineThrottle=0;c.partnerDriver=null;c.driver=null;c.driverRecord=null;G.ride=null;G.car=c;c.g.add(n.g);n.g.position.set(c.kind.bike?0:.45,c.kind.bike?.45:-.65,c.kind.bike?-.75:-.9);n.vehicle=c;driverSeat(c,G.hero);ui(true);return true};
function requestRide(c){const taxi=!!c.taxi,fee=taxi?15:0;if(taxi&&G.wanted)return say('Cabby cannot accept your ride during an active search.',3);if(c.booking&&G.acceptBookedRide?.(c))return;panel(taxi?'Cabby taxi service':'Ask for a ride',taxi?'Need a lift? A local taxi will take you across town for $15.':'Ask the driver if they can give you a lift.',[['Ask for a ride'+(fee?' — $15':''),()=>{if(taxi&&G.wanted)return say('Cabby will not pick you up while police are searching.',3);if(!taxi&&Math.random()>.38)return say(pick(['Nah, I do not know you like that.','Sorry, I am already late.','Not today, boss.']),3);if(taxi&&Math.random()>.92)return say('Taxi is off duty. Try another one.');const commit=receipt=>{if(G.car||G.ride||c.dead||c.driverDisabled||taxi&&G.wanted)return false;if(taxi){c.rideService='cabby';c.ridePaymentSource=receipt?.source||'cash'}if(!boardRide(c))return false;const wp=G.nav?.list?.[0]||G.s.way;if(wp)G.rideApp?.destination(c,wp);else G.rideApp?.cruise(c);G.ridePanel?.();say(taxi?'Taxi driver: Where to?':'Driver: Hop in.',3);save();return true};if(fee&&G.gamePayments)return G.gamePayments.choose(fee,'Cabby street fare',commit);if(G.s.cash<fee)return say('You need $15 for the taxi.');G.s.cash-=fee;commit(null)}],['Never mind',()=>{}]])}

// Movable ambient traffic is simulated independently of the named pedestrian roster.
// NPC vehicles near the player stay put: only unseen, unowned ambient vehicles may be recycled.
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ambient=[],activeVehicle=c=>c.g?.parent&&c.g.visible&&!c.dead&&!c.sunk&&!c.sinking;
const trafficDensity=()=>Math.max(0,Math.min(100,Number.isFinite(Number(G.s.settings?.trafficDensity))?Number(G.s.settings.trafficDensity):55));
const availableFlow=c=>activeVehicle(c)&&!c.parked&&!c.driverDisabled&&!!c.driver;
let streetFocus=null;
function insideStore(){const p=G.hero.position;return !G.car&&!G.ride&&(p.x>=500||!!G.interiorContext?.(p)&&!G.interiorContext?.(p)?.roof)}
const focus=()=>{const p=(G.car?.g||G.ride?.g||G.hero).position;if(!insideStore()&&p.x<500){streetFocus={x:p.x,z:p.z};return p}return streetFocus||G.s.lastOutside||PLACES.home.door};
// Player-owned, unregistered parked bodies are not part of the recyclable
// ambient stream. Preserve the actual parked transform in existing local
// save data; the registered garage remains the sole source for its vehicles.
let parkingSave=G.s,parkingTimer=0;const parkingLimit=16;
function parkingList(){return Array.isArray(G.s.parkedVehicles)?G.s.parkedVehicles:(G.s.parkedVehicles=[])}
function forgetParking(c){if(!c?.parkingId)return;G.s.parkedVehicles=parkingList().filter(r=>r.id!==c.parkingId);delete c.parkingId;c.playerParked=false}
function parkingKind(c){if(!c||c.tank||cops.includes(c)||c.garageSpawn)return -1;return Number.isInteger(c.kindIndex)&&c.kindIndex>=0&&c.kindIndex<KINDS.length?c.kindIndex:KINDS.indexOf(c.kind)}
function rememberParking(c){if(!c?.mine||c.reg!=null||c.dead||c.sunk||c.sinking||!c.g?.parent||parkingKind(c)<0){if(c?.parkingId)forgetParking(c);return false}
 const p=c.g.position;if(!Number.isFinite(p.x+p.z)||G.isWater?.(p.x,p.z))return false;
 const list=parkingList(),id=c.parkingId||('park-'+(G.s.parkingSeq=Math.max(0,Number(G.s.parkingSeq)||0)+1));c.parkingId=id;c.trafficRetained=true;
 const body=c.g.children.find(o=>o.isMesh&&o.material?.color&&!o.userData.cityVehicleAddon),color=body?'#'+body.material.color.getHexString():'#566779',record={id,kind:parkingKind(c),color,x:p.x,z:p.z,yaw:c.g.rotation.y,hp:Math.max(1,Math.min(200,Number(c.hp)||100)),taxi:!!c.taxi,hot:!!c.hot,speedCap:c.speedCap};
 const i=list.findIndex(r=>r.id===id);if(i>=0){const old=list[i];if(Math.abs(old.x-record.x)+Math.abs(old.z-record.z)+Math.abs((old.yaw||0)-record.yaw)>.01||old.hp!==record.hp||old.color!==record.color||old.hot!==record.hot||old.speedCap!==record.speedCap)list[i]=record}else{list.push(record);if(list.length>parkingLimit)list.splice(0,list.length-parkingLimit)}return true
}
function restoreParking(){const ids=new Set(),records=parkingList().slice(-parkingLimit);for(const r of records){
 if(!r||typeof r.id!=='string'||!/^park-\d+$/.test(r.id)||ids.has(r.id)||!Number.isInteger(r.kind)||r.kind<0||r.kind>=KINDS.length||!Number.isFinite(r.x+r.z)||G.isWater?.(r.x,r.z)||G.blocked(r.x,r.z,.85)||cars.some(c=>c.parkingId===r.id&&c.g?.parent))continue;
 ids.add(r.id);const color=/^#[0-9a-f]{6}$/i.test(r.color)?r.color:'#566779',c=spawnCar(r.kind,color,r.x,r.z);c.g.position.y=G.landHeight?.(r.x,r.z)||0;c.g.rotation.y=Number.isFinite(r.yaw)?r.yaw:0;c.hp=Math.max(1,Math.min(200,Number(r.hp)||100));c.taxi=!!r.taxi;c.hot=!!r.hot;if(Number.isFinite(r.speedCap))G.traffic.setCap(c,r.speedCap);c.mine=true;c.playerParked=true;c.parked=true;c.trafficRetained=true;c.parkingId=r.id;c.parkingSpawn=true
 }}
const npcParkingLimit=16;let npcParkTick=0;function npcParkingList(){return Array.isArray(G.s.npcParking)?G.s.npcParking:(G.s.npcParking=[])}
function forgetNpcParking(c){G.traffic.parking.release(c);if(c.npcParkingId){G.s.npcParking=npcParkingList().filter(r=>r.id!==c.npcParkingId);delete c.npcParkingId}c.trafficRetained=false}
function rememberNpcParking(c,record,slot){const list=npcParkingList();if(list.length>=npcParkingLimit)return false;const body=c.g.children.find(o=>o.isMesh&&o.material?.color&&!o.userData.cityVehicleAddon),color=body?'#'+body.material.color.getHexString():'#566779',id='npc-park-'+(G.s.npcParkingSeq=(Number(G.s.npcParkingSeq)||0)+1),p=c.g.position;const entry={id,owner:record.id,kind:parkingKind(c),x:p.x,z:p.z,yaw:slot.yaw,color,spaceId:slot.id,hp:c.hp??100,at:G.s.clock||0};list.push(entry);c.npcParkingId=id;c.trafficRetained=true;return true}
function restoreNpcParking(){for(const r of npcParkingList().slice(-npcParkingLimit)){if(!r||typeof r.id!=='string'||!Number.isInteger(r.kind)||r.kind<0||r.kind>=KINDS.length||!Number.isFinite(r.x+r.z+r.yaw)||G.blocked(r.x,r.z,.8)||G.isWater?.(r.x,r.z)||cars.some(c=>c.npcParkingId===r.id))continue;const c=spawnCar(r.kind,/^#[0-9a-f]{6}$/i.test(r.color)?r.color:'#566779',r.x,r.z);c.g.rotation.y=r.yaw;c.g.position.y=G.landHeight?.(r.x,r.z)||0;c.hp=Math.max(1,Math.min(100,r.hp||100));c.registeredOwnerId=r.owner;c.npcParkingId=r.id;c.trafficRetained=true;c.parked=true;G.traffic.parking.restore(c,r.spaceId)}}
function finishNpcParking(c){const record=c.driverRecord,driver=c.driver,slot=c.curbParking?.slot;if(!record||!driver||!slot||!G.residentAI?.adoptDriver||npcParkingList().length>=npcParkingLimit){G.traffic.parking.release(c);c.parked=false;return false}const side=sideAccess(c,null,2.2);if(!side){G.traffic.parking.release(c);c.parked=false;return false}releaseSeat(driver);G.scene.add(driver);driver.position.copy(side.q);driver.rotation.set(0,c.g.rotation.y,0);for(const leg of driver.legs||[])leg.rotation.set(0,0,0);for(const arm of driver.arms||[])arm.rotation.set(0,0,0);const actor=G.residentAI.adoptDriver(driver,record);if(!actor){driverSeat(c,driver);G.traffic.parking.release(c);c.parked=false;return false}c.driver=null;c.driverRecord=null;c.trafficPath=null;c.flowAnchor=null;c.parked=true;c.registeredOwnerId=record.id;rememberNpcParking(c,record,slot);G.population.remember(record.id,'parked-vehicle');G.events?.emit?.('npc-parking-arrival',{actorId:record.id,vehicleId:c.trafficId,spaceId:slot.id,position:{x:driver.position.x,z:driver.position.z}});save();return true}
function requestNpcParking(c,point){if(!c?.driver||!c.driverRecord||c.partnerDriver||c===G.car||c===G.ride||c.ks||c.taxi||c.cab||c.booking||c.mine||c.driverDisabled||c.kind?.bike||npcParkingList().length>=npcParkingLimit)return false;const space=G.traffic.parking.request(c,point);if(space){c.npcParkingApproach=true;c.trafficRetained=true;return true}return false}
function parkingNpcTick(dt){if((npcParkTick-=dt)>0)return;npcParkTick=5;const p=focus(),active=cars.filter(c=>c.npcParkingApproach).length;if(insideStore())return;if(npcParkingList().length>=npcParkingLimit){const old=cars.find(c=>c.npcParkingId&&!c.mine&&c!==G.car&&c!==G.ride&&planar(c.g.position,p)>240&&(G.s.clock||0)-(npcParkingList().find(r=>r.id===c.npcParkingId)?.at??Infinity)>180);if(old){forgetNpcParking(old);old.g.removeFromParent();cars.splice(cars.indexOf(old),1)}}if(active>=2||npcParkingList().length>=npcParkingLimit)return;const eligible=cars.filter(c=>!c.ambient&&!c.ks&&!c.taxi&&!c.mine&&!c.parked&&!c.driverDisabled&&!c.npcParkingApproach&&!c.cab&&c!==G.car&&c!==G.ride&&c.driverRecord&&planar(c.g.position,p)<80&&c.flowAge>10);for(const c of eligible.slice(0,4)){const task=G.residentAI?.getTask?.(c.driverRecord.id),dest=task?.target||c.driverRecord.address;if(dest&&Number.isFinite(dest.x+dest.z)&&planar(dest,c.g.position)<165&&requestNpcParking(c,dest))break}}
G.npcVehicleParking={request:requestNpcParking,finish:finishNpcParking,get records(){return npcParkingList()}};
function parkingTick(dt){if(parkingSave!==G.s){parkingSave=G.s;streetFocus=null;for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(c.parkingSpawn||c.parkingId||c.npcParkingId){G.traffic.parking.release(c);c.g.removeFromParent();cars.splice(i,1)}}restoreParking();restoreNpcParking();parkingTimer=0}
 if((parkingTimer-=dt)>0)return;parkingTimer=.6;
 for(const c of cars){if(c.npcParkingId&&(c.dead||c.sunk||c.sinking||c.mine)){forgetNpcParking(c);continue}if(c.parkingId&&(c.dead||c.sunk||c.sinking||c.reg!=null||!c.mine)){forgetParking(c);continue}
  if((c.playerParked||c.reg!=null&&c.parked)&&c.mine&&c.g?.parent&&!c.dead&&!c.sinking&&!c.sunk){c.g.visible=true;c.trafficRetained=true}if(c.mine&&parkingKind(c)>=0&&c.reg==null&&(c.playerParked||c===G.car||c.parkingId))rememberParking(c)}
}
G.vehicleParking={remember:rememberParking,restore:restoreParking,tick:parkingTick,get records(){return parkingList()},get retained(){return cars.filter(c=>c.playerParked&&c.mine).length}};
const localCount=(p,r=100)=>cars.filter(c=>availableFlow(c)&&planar(c.g.position,p)<r).length;
const retained=c=>c.mine||c.playerParked||c.hot||c.reg!=null||c.cab||c.booking||c.partnerDriver||c.trafficRetained||c.driverDisabled||c===G.car||c===G.ride||c===G.rideApp?.trip?.c||G.dispatch?.missions?.some(m=>m.vehicleId===c.trafficId&&!['resolved','expired','cancelled'].includes(m.state));
function lanePoints(a,b){const d=planar(a,b)||1,dx=(b.x-a.x)/d,dz=(b.z-a.z)/d,ox=-dz*2.3,oz=dx*2.3,gap=Math.min(3,d/3);return{start:{x:a.x+dx*gap+ox,z:a.z+dz*gap+oz},end:{x:b.x-dx*gap+ox,z:b.z-dz*gap+oz},dx,dz}}
let edgeSource=null,flowEdges=[];
function availableEdges(){const n=G.traffic.net();if(edgeSource!==n){edgeSource=n;flowEdges=n.edges.filter(([a,b])=>planar(a,b)>=20&&G.traffic.dry(a.x,a.z)&&G.traffic.dry(b.x,b.z));}return flowEdges}
function roadSpawn(c,p,local){const all=availableEdges(),near=local?all.filter(([a,b])=>Math.hypot((a.x+b.x)/2-p.x,(a.z+b.z)/2-p.z)<110):all;if(!near.length)return false;
 for(let i=0;i<Math.min(120,near.length*4);i++){let [a,b]=pick(near);if(Math.random()<.5)[a,b]=[b,a];const d=planar(a,b),k=.27+Math.random()*.46,l=lanePoints(a,b),x=a.x+(b.x-a.x)*k-l.dz*2.3,z=a.z+(b.z-a.z)*k+l.dx*2.3,gap=planar(p,{x,z});
  if(local&&(gap<18||gap>94)||!local&&gap<120||!G.traffic.dry(x,z)||G.blocked(x,z,1.2)||!G.traffic.free({x,z},l.end)||[...cars,...cops].some(v=>v!==c&&activeVehicle(v)&&planar(v.g.position,{x,z})<8))continue;
  G.traffic.parking.release(c);if(c.driverRecord&&c.driver)G.population?.release?.(c.driver);c.driverRecord=null;c.registeredOwnerId=null;c.driverBindAfter=0;
  if(!c.driver)seatedDriver(c);c.g.visible=true;c.g.position.set(x,G.landHeight?.(x,z)||0,z);c.g.rotation.set(0,Math.atan2(l.dx,l.dz),0);c.flowPrev=a;c.flowAnchor=b;c.trafficPath=[l.end];c.v=0;c.roll=0;c.hp=100;c.dead=0;c.sinking=0;c.sunk=false;c.parked=false;c.trafficRetained=false;c.wait=0;c.blockedT=0;c.policeHold=0;c.impactV=0;c.panic=null;c.collisionCluster=null;c.crashChoice=null;c.localBypass=null;c.roadRecovery=null;c.recoveryRouteBudget=null;c.trafficWait=0;c.trafficWaitReason=null;c.flowTimer=0;c.flowDue=null;c.flowAge=0;c.speed=c.speed0;c.driverDisabled=false;c.damageActorId=c.damageSource=null;return true;
 }return false}
let flowRefresh=0,spawnCounter=0,flowCursor=0;
function refreshDensity(eager=false){if(insideStore())return;const p=focus();if(!p||p.x>=500||!Number.isFinite(p.x+p.z))return;const density=trafficDensity(),desired=Math.round(density*.82),targetLocal=density>0?Math.round(4+density*.27):0,total=ambient.filter(c=>availableFlow(c)).length;
 let surplus=Math.max(0,total-desired),missing=Math.max(0,desired-total),needLocal=Math.max(0,targetLocal-localCount(p,95)),budget=eager?18:G.renderBudget?.pressure>=2?2:4;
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
function detachRider(c,g,n=null,{damage=true}={}){if(!g)return;roadside(c,g,2.1);if(n){n.vehicle=null;n.activityOverride=null;n.squat=false;n.replanPending=true;if(damage){if(G.injury&&!n.down)G.injury.damageNPC(n,22,{source:c.damageSource||'world',actorId:c.damageActorId,region:'movement',kinetic:true,from:c.g.position});else if(!G.injury)n.hp=Math.max(1,(n.hp??80)-22);n.down=Math.max(n.down||0,2.4)}}return g}
function ejectBike(c,impact=12,yaw=c.g.rotation.y,{damage=true}={}){if(!c?.kind?.bike||impact<8||c.ejectCooldown>0||c.sinking||c.sunk)return false;c.ejectCooldown=3;
 const hero=G.car===c||G.ride===c,driver=c.driver,partner=c.partnerDriver,driverYaw=c.g.rotation.y;
 if(G.car===c)leave(true);else if(G.ride===c)leaveRide();
 const record=c.driverRecord||G.population?.forMesh(driver)||null;
 if(driver){const n=partner||(G.people||[]).find(q=>q.g===driver);detachRider(c,driver,n,{damage:false});c.driver=null;c.partnerDriver=null;c.driverRecord=null;G.everyone?.register?.();const resident=n||(G.people||[]).find(q=>q.g===driver);if(resident){resident.vehicle=null;if(damage){if(G.injury&&!resident.down)G.injury.damageNPC(resident,Math.min(55,impact*2),{source:c.damageSource||'world',actorId:c.damageActorId,region:'movement',kinetic:true,from:c.g.position});else if(!G.injury)resident.hp=Math.max(1,(resident.hp??80)-Math.min(55,impact*2))}resident.down=Math.max(resident.down||0,2.6)}G.ragdoll?.launch?.(driver,{speed:Math.min(19,impact*.85),yaw,seconds:2.6});if(!partner)G.reactions?.ejected(c,driver,record);}
 // Other mission passengers are not left suspended on the fallen motorcycle.
 for(const g of [...c.g.children])if(g.legs&&g.arms&&g!==G.hero){const n=(G.people||[]).find(q=>q.g===g);detachRider(c,g,n,{damage});G.ragdoll?.launch?.(g,{speed:Math.min(18,impact*.7),yaw,seconds:2.5});}
 if(hero){if(damage){if(G.injury)G.injury.damagePlayer(Math.min(52,impact*2),{source:c.damageSource||'world',actorId:c.damageActorId,region:'movement',kinetic:true,from:c.g.position,yaw,message:'Vehicle collision.'});else G.s.hp=Math.max(1,(G.s.hp??100)-Math.min(52,impact*2))}if(G.s.hp>0)G.ragdoll?.launch?.(G.hero,{speed:Math.min(20,impact),yaw,seconds:2.6});say('Thrown from the motorcycle!',3);save()}
 c.g.rotation.z=(Math.cos(yaw-driverYaw)>=0?1:-1)*1.28;c.v=c.roll=0;c.parked=true;c.driverDisabled=false;c.trafficRetained=true;return true}
function beginSink(c){if(c.sinking||c.sunk||!c.g?.parent)return false;c.sinking=.001;c.sinkFrom=c.g.position.y;c.sinkYaw=c.g.rotation.y;c.sinkV=Math.max(Math.abs(c.v||0),Math.abs(c.roll||0));c.v=c.roll=0;c.parked=true;c.trafficPath=null;c.path=null;G.rideApp?.stop(c);
 const hero=G.car===c||G.ride===c;if(G.car===c)leave(true);else if(G.ride===c)leaveRide();if(hero){G.hero.position.x=c.g.position.x+Math.cos(c.sinkYaw)*2.2;G.hero.position.z=c.g.position.z-Math.sin(c.sinkYaw)*2.2;if(G.injury)G.injury.damagePlayer(8,{source:'world',region:'core',message:'Vehicle entering water.'});else G.s.hp=Math.max(1,(G.s.hp??100)-8);say('Vehicle entering water! Swim to the shore.',4)}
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
  const damage=Math.min(42,speed*2.2),direction=Math.atan2(g.position.x-q.x,g.position.z-q.z);if(isHero(g)){G.traffic.incident('pedestrian-collision',c,null,{speed,victimId:'player'});if(G.injury)G.injury.damagePlayer(damage,{source:'npc',actorId:c.driverRecord?.id,region:'movement',kinetic:true,from:q,yaw:direction,message:'Hit by a vehicle.'});else{G.s.hp=Math.max(0,(G.s.hp??100)-damage);if(speed>=9)G.ragdoll?.launch?.(g,{speed:Math.min(16,speed*.8),yaw:direction,seconds:2.1});if(G.s.hp<=0)G.hospital?.('Hit by a vehicle.')}say('A vehicle hit you!',2)}
  else if(n){if(G.injury)G.injury.damageNPC(n,damage,{source:'npc',actorId:c.driverRecord?.id,region:'movement',kinetic:true,from:q});else{n.damageSource='npc';n.damageActorId=c.driverRecord?.id??null;n.hp=Math.max(1,(n.hp??80)-damage);n.down=speed>=9?2.2:1.25;n.callInterrupted=true;n.replanPending=true;if(speed>=9)G.ragdoll?.launch?.(g,{speed:Math.min(16,speed*.8),yaw:direction,seconds:2.2})}G.population?.remember?.(n.rid,'traffic-impact');G.traffic.incident('pedestrian-collision',c,n,{speed})}
 };if(!G.car&&!G.ride&&!G.swim&&G.hero.parent===G.scene)check(G.hero,null);for(const n of people)if(!n.down)check(n.g,n)}
}
G.vehiclePhysics={sideAccess,ejectBike,beginSink,waterPhysics,bodyOverlap,pedestrianContacts};

// Bounded foot patrols use existing cruiser drivers. Stop at clear curb
// locations outside intersections, keep the vehicle stationary, and walk back.
const patrolDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function exitOfficer(k,access=sideAccess(k,null,2.3)){
 const d=k.driver;if(!access||!d||d.parent!==k.g||G.isWater?.(access.q.x,access.q.z))return false;
 releaseSeat(d);G.scene.add(d);d.position.copy(access.q);d.position.y=G.landHeight?.(d.position.x,d.position.z)||0;d.rotation.set(0,k.g.rotation.y,0);d.legs?.forEach(l=>l.rotation.set(0,0,0));d.arms?.forEach(a=>a.rotation.set(0,0,0));d.visible=true;
 k.out=true;k.parked=true;k.v=k.roll=0;k.footAgent={g:d,rid:k.driverRecord?.id,name:k.driverRecord?.name||'Patrol officer',home:k.home,department:k.department,cool:0,down:0,hp:70};return true
}
function returnOfficer(k,dt,t,speed=3.4){
 const d=k.driver,access=sideAccess(k,null,2.3);if(!access||!d?.parent||!k.footAgent)return false;
 if(patrolDistance(d.position,access.q)>.8){const moving=G.police?.moveToward(k.footAgent,access.q.x,access.q.z,speed,dt);walk(d,!!moving,t);return false}
 G.scene.remove(d);driverSeat(k,d);k.out=false;k.footAgent=null;k.parked=false;k.routeGoal=null;k.path=null;k.v=k.roll=0;return true
}
function stopPatrol(k){if(k.patrol?.shared)G.traffic.parking?.release?.(k);k.patrol=null;k.patrolCooldown=32;k.routeGoal=null;k.path=null;}
function patrolStep(k,i,dt,t,viewer,mission){
 if(!G.playing||k.dead||k.sinking||k.sunk||k.playerTaken||k.carjack)return false;
 k.patrolCooldown??=3+i*2;k.patrolCooldown=Math.max(0,k.patrolCooldown-dt);
 if(mission){if(k.patrol)stopPatrol(k);return false}
 const traffic=G.traffic,p=k.g.position;
 if(!k.patrol&&!k.out&&canSchedule(cops.filter(c=>c.patrol).length,k.patrolCooldown,patrolDistance(p,viewer))){
  // Keep the same side of the lane. Require body clearance, free pedestrian
  // access and two short sidewalk waypoints rather than parking in an intersection.
  const plan=curbPlan(p,k.g.rotation.y,traffic.nearest(p),q=>traffic.poseClear(k,q.stop,q.yaw)&&traffic.free(p,q.roadEntry,1)&&traffic.free(q.roadEntry,q.stop,1)&&[q.side,...q.path].every(a=>!G.blocked(a.x,a.z,.55)&&!G.isWater?.(a.x,a.z))&&[...(G.cars||[]),...cops].every(c=>c===k||!c.g?.parent||!c.g.visible||c.dead||patrolDistance(c.g.position,q.stop)>5));
  if(plan){
   const slot=traffic.parking?.request?.(k,plan.stop,{radius:14});let shared=false;
   if(slot){const ux=Math.sin(slot.yaw),uz=Math.cos(slot.yaw),side={x:slot.x-uz*2.3,z:slot.z+ux*2.3,y:0},path=[{x:side.x-ux*6,z:side.z-uz*6},{x:side.x+ux*6,z:side.z+uz*6},side];
    if(path.every(q=>!G.blocked(q.x,q.z,.55)&&!G.isWater?.(q.x,q.z))){Object.assign(plan,{stop:{x:slot.x,z:slot.z},side,path,yaw:slot.yaw});shared=true}else traffic.parking.release(k)}
   k.patrol={...plan,shared,phase:'parking',index:0,elapsed:0,steps:[plan.roadEntry,plan.stop]};k.path=null;k.routeGoal=null;}else k.patrolCooldown=7+i;
 }
 const a=k.patrol;if(!a)return false;a.elapsed+=dt;k.light.visible=false;k.responding=false;
 if(a.phase==='parking'){
  if(a.elapsed>(a.shared?25:14)||!a.steps.length){stopPatrol(k);k.parked=false;return false}
  const status=a.shared?traffic.parking.step(k,dt):traffic.stepVehicle(k,a.steps[0],dt,4,{points:a.steps});if(status==='unavailable'){stopPatrol(k);k.parked=false;return false}if(status==='arrived'||status==='parked'){if(a.shared)a.steps.length=0;else a.steps.shift();if(!a.steps.length){
   const access=sideAccess(k,null,2.3);if(!exitOfficer(k,access)){stopPatrol(k);k.parked=false;return false}
   a.phase='walking';a.elapsed=0;a.index=0;G.events?.emit?.('foot-patrol',{unitId:k.trafficId,actorId:k.driverRecord?.id,state:'dismounted',position:{x:p.x,z:p.z}})}}
  return true
 }
 if(a.phase==='walking'){
  if(!k.out||!k.footAgent){stopPatrol(k);return false}
  if(k.footAgent.down){a.phase='returning';a.elapsed=0;return true}
  if(a.elapsed>22||a.index>=a.path.length){a.phase='returning';a.elapsed=0;return true}
  const d=k.driver,q=a.path[a.index];if(patrolDistance(d.position,q)<.8){a.index++;return true}
  const moving=G.police?.moveToward(k.footAgent,q.x,q.z,2.1,dt);walk(d,!!moving,t);G.police?.offerFootContact?.(k.footAgent);return true
 }
 if(a.phase==='returning'){
  if(k.footAgent?.dead||k.footAgent?.hp<=0){stopPatrol(k);return true}
  if(k.footAgent?.down){k.footAgent.down=Math.max(0,k.footAgent.down-dt);return true}
  if(returnOfficer(k,dt,t)){G.events?.emit?.('foot-patrol',{unitId:k.trafficId,actorId:k.driverRecord?.id,state:'reboarded',position:{x:p.x,z:p.z}});stopPatrol(k)}
  return true
 }
 return false
}
G.footPatrol={step:patrolStep,exitOfficer,returnOfficer,get active(){return cops.filter(k=>k.patrol)},get cap(){return PATROL_LIMIT}};
G.hooks.push((dt,t)=>{parkingTick(dt);stepCarjack(dt,t);G.policeAction=null;const h=G.ride?G.ride.g.position:G.hero.position,me=G.car?G.car.g.position:h;
 // Every NPC drives along the shared graph; density is persisted. Cold districts use coarse updates.
 if((flowRefresh-=dt)<=0){flowRefresh=.75;refreshDensity()}
 const traffic=G.traffic,vehicles=[...cars,...cops,...(G.emergencyServices?.vehicles||[])],pressure=G.renderBudget?.pressure||0;
 // Cap expensive fresh routes on pressured devices; rotate the start of the
 // civilian pass so a permanently blocked first car cannot starve later cars.
 let civilianRouteBudget=pressure>=2?1:4,policeRouteBudget=pressure>=2?1:2;for(const [g,state] of seatStates)if(g.parent!==state.vehicle.g)releaseSeat(g);for(const v of vehicles){if(v.g.visible)syncSeats(v);v.policeHold=Math.max(0,(v.policeHold||0)-dt);v.ejectCooldown=Math.max(0,(v.ejectCooldown||0)-dt);waterPhysics(v,dt,t);if(traffic.stepImpact(v,dt,vehicles))waterPhysics(v,0,t)}traffic.update(dt,vehicles);parkingNpcTick(dt);for(const k of cops)bindDriver(k,'police');
 const carCount=cars.length;flowCursor=carCount?(flowCursor+1)%carCount:0;for(let index=0;index<carCount;index++){const c=cars[(flowCursor+index)%carCount];if(!c||c.ks)continue;bindDriver(c);const panic=traffic.isPanicked(c);if(Math.abs(c.impactV||0)>.35)continue;
  if(panic&&c.driver&&c.driver.parent===c.g&&c!==G.car&&c!==G.ride&&G.rideApp?.trip?.c!==c){if(c.npcParkingApproach){traffic.parking.release(c);c.npcParkingApproach=false}c.parked=false;c.policeHold=0;
   if(!c.trafficPath?.length&&civilianRouteBudget>0){civilianRouteBudget--;c.trafficPath=traffic.panicRoute(c)}if(c.trafficPath?.length){const result=traffic.stepVehicle(c,c.trafficPath[0],dt,Math.min(traffic.capOf(c),Math.max(15,(c.speed||12)*1.48)),{points:c.trafficPath,panic:true});if(result==='arrived')c.trafficPath.shift();else if(result==='blocked'||result==='obstacle'){c.panic.stalled=(c.panic.stalled||0)+dt;if(c.panic.stalled>2.5){c.trafficPath=null;c.panic.stalled=0}}else if(result==='moving')c.panic.stalled=0}continue}
  if(traffic.crashed(c)){c.roll=c.v=0;continue}if(c.npcParkingApproach){const r=traffic.parking.step(c,dt);if(r==='parked'){c.npcParkingApproach=false;finishNpcParking(c)}else if(r==='unavailable'){c.npcParkingApproach=false;c.trafficRetained=false;c.parked=false;c.trafficPath=null;c.flowAnchor=null}continue}if(!c.g.parent||c.dead||c.sunk||c.sinking||c.carjack||c===G.car||c===G.ride||G.rideApp?.trip?.c===c||c.parked||c.driverDisabled||!c.driver||!c.g.visible)continue;const p=c.g.position,near=planar(p,me)<(pressure>=2?72:125);
  c.flowAge=(c.flowAge||0)+dt;let step=dt;
  if(!near){
   // Stagger distant traffic across frames; a camera turn doesn't change who
   // is simulated. These cars still advance and collide on their real routes.
   const interval=pressure>=2?.36:.23;if(c.flowDue==null){const id=String(c.trafficId||index);let n=0;for(let i=0;i<id.length;i++)n=(n*31+id.charCodeAt(i))>>>0;c.flowDue=traffic.time+interval*((n%31)/31);c.flowTimer=0}
   c.flowTimer=(c.flowTimer||0)+dt;if(traffic.time+1e-6<c.flowDue||c.flowTimer<.08)continue;
   step=Math.min(.48,c.flowTimer);c.flowTimer=Math.max(0,c.flowTimer-step);c.flowDue=Math.max(traffic.time,c.flowDue+interval);
  }else{c.flowTimer=0;c.flowDue=null}
  if(!c.trafficPath?.length){if(civilianRouteBudget<=0){c.roll=0;continue}civilianRouteBudget--;if(!continueFlow(c)){c.roll=0;c.flowAnchor=null;c.flowFail=(c.flowFail||0)+step;if(c.ambient&&!retained(c)&&!near&&c.flowFail>4)roadSpawn(c,focus(),false);continue}c.flowFail=0}
  const target=c.trafficPath[0],before={x:p.x,z:p.z};const result=traffic.stepVehicle(c,target,step,traffic.driveSpeed(c,c.speed||12),{points:c.trafficPath});if(c.blockageHorn&&c.hornPosition&&planar(p,c.hornPosition)>5){c.blockageHorn=false;c.hornPosition=null}
  if(result==='arrived'){c.trafficPath.shift();c.blockedT=0;}
  else if(result==='blocked'){if((c.blockedT=(c.blockedT||0)+step)>2){c.trafficPath=null;c.flowAnchor=null;c.blockedT=0}}
  else if(result==='waiting'||result==='obstacle'){if(['signal','stop-sign','pedestrian','pedestrian-crossing','police','siren-yield','merge-yield','rail-crossing'].includes(c.trafficWaitReason)){c.wait=0;continue}c.wait=(c.wait||0)+step;if(c.wait>12&&result==='obstacle'||c.wait>32&&result==='waiting'){const avoid=traffic.parkedObstaclesNear(p,35,c),go=c.flowAnchor||c.trafficPath?.at(-1);if(avoid.length&&go&&civilianRouteBudget>0){civilianRouteBudget--;const alternate=traffic.laneRoute(p,go,{avoid});if(alternate.length)c.trafficPath=alternate;else if(c.ambient&&!retained(c)&&!near)roadSpawn(c,focus(),false);else {c.trafficPath=null;c.flowAnchor=null}}else{c.trafficPath=null;c.flowAnchor=null;if(c.ambient&&!retained(c)&&!near)roadSpawn(c,focus(),false)}c.wait=0}if(c.wait>4&&c.wait-step<=4&&planar(p,me)<35&&!c.blockageHorn){c.blockageHorn=true;c.hornPosition={x:p.x,z:p.z};traffic.frustrate?.(c,.75);G.cityAudio?.sfx('horn','',p)}}
  else{c.wait=0;c.blockedT=0;const land=G.landHeight?.(p.x,p.z);if(Number.isFinite(land))p.y=land}

 }
 for(const f of flee){const p=f.g.position,n=(G.people||[]).find(q=>q.g===f.g);if(n?.down>0||G.ragdoll?.bodies?.has?.(f.g))continue;f.t-=dt;const bx=p.x,bz=p.z;if(G.isWater?.(p.x,p.z)&&G.shorePoint){const q=G.shorePoint(p.x,p.z);f.yaw=Math.atan2(q.x-p.x,q.z-p.z)}else if(!Number.isFinite(f.yaw))f.yaw=1.1;
  const v=G.isWater?.(p.x,p.z)?2.8:5.8;move(p,Math.sin(f.yaw)*v*dt,Math.cos(f.yaw)*v*dt);if(planar(p,{x:bx,z:bz})<.04){f.yaw+=.8+(Math.random()*.7);if(n)n.replanPending=true}f.g.rotation.y=f.yaw;walk(f.g,true,t);
  if(f.t<=0&&(planar(p,me)>70||planar(p,me)>24&&!G.los(p,me))){const record=G.population?.forMesh(f.g)||f.record;if(record&&Number.isInteger(record.id))G.population.memory(record.id).location={x:p.x,z:p.z};G.scene.remove(f.g);G.population?.release?.(f.g);f.done=true}}
 flee=flee.filter(f=>!f.done);
 const c=G.car;if(c&&G.rideApp?.trip?.c===c)c.engineThrottle=0;
 if(c&&G.rideApp?.trip?.c!==c){c.roll=0;const modal=!document.getElementById('panel').hidden||G.phoneOpen||G.wheelOpen||G.paused||G.pauseOverlayOpen||G.onlinePanelOpen||G.minigameActive||G.cinematicInputLocked?.();if(modal)neutralInput();const k=G.keys,throttle=modal||c.impactV>1?(c.v>0?-1:c.v<0?1:0):c.policeHold>0?(c.v>0?-1:0):(gas||k.w||k[' '])?1:(brake||k.s)?-1:0,steer=modal?0:(k.a?1:0)-(k.d?1:0);c.engineThrottle=modal||c.impactV>1||c.policeHold>0?0:throttle>0?1:throttle<0&&c.v<=.05?-1:0;c.v+=throttle*(throttle<0&&c.v>0?17:c.kind.bike?11:8)*dt;c.v*=1-dt*(throttle?.22:.55);c.v=Math.max(-Math.min(8,G.traffic.capOf(c)),Math.min(G.traffic.capOf(c),c.v));if(modal&&Math.abs(c.v)<2)c.v=0;if(c.policeHold>0)c.v=Math.max(0,c.v);c.st=(c.st||0)+(steer-(c.st||0))*Math.min(1,dt*(c.kind.bike?7:3.5));c.g.rotation.order='YXZ';const priorYaw=c.g.rotation.y;c.g.rotation.y+=c.st*dt*(c.kind.bike?2.3:1.65)*Math.max(-1,Math.min(1,c.v/7))*(1-Math.min(.45,Math.abs(c.v)/70));
  if(G.traffic.poseClear(c,c.g.position,priorYaw)&&!G.traffic.poseClear(c,c.g.position,c.g.rotation.y)||vehicles.some(o=>o!==c&&activeVehicle(o)&&planar(c.g.position,o.g.position)<5.2&&G.traffic.overlapAt(c,c.g.position,o,o.g.position,c.g.rotation.y)>G.traffic.overlapAt(c,c.g.position,o,o.g.position,priorYaw)+.015))c.g.rotation.y=priorYaw;
  /* weight: the body leans out of turns and dips when braking; the car keeps sliding the way it was going */
  c.lean=(c.lean||0)+((c.kind.bike?.012:-.0042)*c.st*c.v-(c.lean||0))*Math.min(1,dt*4);c.pitch=(c.pitch||0)+((c.v>1?-throttle*(throttle<0?-.04:.022):0)-(c.pitch||0))*Math.min(1,dt*5);c.g.rotation.z=c.lean;c.g.rotation.x=c.pitch;
  const a=c.g.rotation.y,p=c.g.position,bx=p.x,bz=p.z,_old={x:bx,z:bz};if(c.vh===undefined||Math.abs(c.v)<3)c.vh=a;c.vh+=Math.atan2(Math.sin(a-c.vh),Math.cos(a-c.vh))*Math.min(1,dt*(c.kind.bike?9:4.2));const impact=Math.abs(c.v),target={x:p.x+Math.sin(c.vh)*c.v*dt,z:p.z+Math.cos(c.vh)*c.v*dt,y:p.y},step=G.traffic.sweepVehicle(c,p,target,vehicles,{impact});p.x=step.x;p.z=step.z;if(step.blocked){if(!step.contact&&impact>.8)G.events?.emit?.('game-audio-impact',{kind:'world-collision',material:G.countyTerrain?.biomeAt?.(p.x,p.z)==='desert'?'earth':'stone',force:impact,vehicleId:c.trafficId,contactKey:c.trafficId+':world',position:{x:p.x,y:p.y||0,z:p.z}});if(!step.contact&&impact>8){c.damageSource='player';c.damageActorId='player';c.hp=Math.max(0,c.hp-impact*.6);G.traffic.incident('collision',c,null,{speed:impact,object:'building',physicalContact:true});say('Crash!',1.5);ejectBike(c,impact,c.vh)}c.v=0;c.vh=c.g.rotation.y}if(G.car===c)waterPhysics(c,0,t);
  G.traffic.manualCrossing(c,_old,p);
  if(G.car===c){c.g.rotation.z=c.lean||0;const y=G.landHeight?.(p.x,p.z);if(Number.isFinite(y))p.y=y;}
  for(const n of G.people||[])if(G.car===c&&!n.down&&!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&Math.abs(c.v)>6&&n.g.position.distanceTo(p)<2){G.hurt(n,Math.min(60,12+Math.abs(c.v)*2),true,{region:'movement',kinetic:true,from:p});G.traffic.incident('pedestrian-collision',c,n,{speed:Math.abs(c.v)});c.v*=.7}
  if(G.car===c)G.action={label:'Gas',run(){}};
  const d=PLACES.chop.door,inShop=G.car===c&&!c.cabWorkLease&&Math.hypot(p.x-d.x,p.z-d.z)<9&&Math.abs(c.v)<3;if(inShop&&!chopAsked)sell(c);chopAsked=inShop}
 else if(!c&&!G.ride&&!jacking&&!G.aircraft?.active){let best=null,bd=3.6;for(const v of [...cars,...cops]){if(v.dead||v.sinking||v.sunk||!v.g.visible)continue;const q=v.g.position.distanceTo(h);if(q<bd){bd=q;best=v}}if(best){const law=cops.includes(best),name=best.taxi?'Taxi':best.displayName||best.kind?.name||'vehicle';G.action=best.dealerStock?{label:'View for sale',detail:name,run:()=>G.dealerships?.openVehicle(best)}:law||occupied(best)||best.taxi?{label:law?'Police cruiser':best.taxi?'Taxi':'Vehicle',detail:law?best.precinct||'Patrol':name,run:()=>vehicleOptions(best)}:{label:'Drive',detail:name,run:()=>enter(best,{requireAccess:true})};if(lastRideOffer!==best){lastRideOffer=best;say(best.dealerStock?'Dealer inventory · inspect the vehicle to buy.':law?'Police cruiser nearby · choose an interaction.':occupied(best)?'Vehicle nearby · ride or carjack.':'Vehicle nearby · drive.',2.2)}}else lastRideOffer=null}
 // Persistent cruisers: dispatch assigns existing route units, never creates units at the player.
 const stars=Math.ceil(G.wanted||0);let seen=false;
 const patrolDt=dt;cops.forEach((k,i)=>{
   let dt=patrolDt;const p=k.g.position,posts=[[-286,-110],[-850,-110],[-110,-110],[-374,-1060],[22,-110],[22,66],[110,-22],[242,-66],[330,-374]],base=posts[i]||posts[4],rural=SERVICE_HUBS.find(h=>h.id===({1:'birch-crossing',3:'ironmesa',9:'mossvale',10:'sunvault'})[i]),route=k.route??=(rural?[{...rural.sheriffBay},{x:rural.station.x,z:rural.station.z+18},{x:rural.station.x+76,z:rural.station.z+18},{x:rural.station.x+76,z:rural.station.z+62}]:[{x:base[0],z:base[1]},{x:base[0]+44,z:base[1]},{x:base[0]+44,z:base[1]+44},{x:base[0],z:base[1]+44}]);
   if(k.sinking||k.sunk){if(k.out&&k.driver?.parent===G.scene){const d=k.driver.position,q=G.shorePoint?.(d.x,d.z)||k.home;if(q&&G.isWater?.(d.x,d.z)){G.police?.moveToward(k.footAgent,q.x,q.z,3,dt);walk(k.driver,true,t)}else walk(k.driver,false,t)}return}
   if(!k.init){k.home={...route[0]};k.siteId=rural?.stationId||null;if(rural)k.g.rotation.y=rural.sheriffBay.yaw;const j=G.police?.jurisdictionAt(k.home);k.department=j?.department;k.precinct=j?.precinct;p.set(route[0].x,G.landHeight?.(route[0].x,route[0].z)||0,route[0].z);k.init=true;k.g.visible=true;k.routeIndex=1}
   if(k.carjack)return;
   const mission=G.dispatch?.missionFor?.(k);G.police?.dressFor?.({g:k.driver},mission);
   // Distant routine cruisers use staggered route stepping. Patrol on foot,
   // assigned emergency response and nearby officers remain full-rate.
   if(!mission&&!k.out&&!k.patrol&&!k.playerTaken&&G.car!==k&&G.ride!==k&&planar(p,me)>100){const interval=pressure>=2?.32:.2;k.routeAccum=(k.routeAccum||0)+dt;if(k.routeDue==null)k.routeDue=traffic.time+interval*((i*7)%11)/11;if(traffic.time+1e-6<k.routeDue||k.routeAccum<.08)return;dt=Math.min(.42,k.routeAccum);k.routeAccum=Math.max(0,k.routeAccum-dt);k.routeDue=Math.max(traffic.time,k.routeDue+interval)}else{k.routeAccum=0;k.routeDue=null}
   if(k.playerTaken||G.car===k){if(k.patrol)stopPatrol(k);const officer=k.driver;
    if(officer?.parent===G.scene&&k.footAgent){if(mission)G.police?.footResponse?.(k.footAgent,G.dispatch.targetFor(k)||mission.position,dt,t,mission);
     else if(G.car!==k&&G.ride!==k&&!G.ragdoll?.bodies?.has?.(officer)&&!k.footAgent.down){if(officer.position.distanceTo(p)>2.8){G.police?.moveToward(k.footAgent,p.x,p.z,4,dt);walk(officer,true,t)}else{driverSeat(k,officer);k.out=false;k.footAgent=null;k.playerTaken=false;k.mine=k.hot=k.parked=false;k.routeGoal=null;k.path=null}}}
    k.light.visible=!!G.sirens?.active(k);return}
   if(patrolStep(k,i,dt,t,me,mission))return;
   k.responding=!!mission;k.contactHold=Math.max(0,(k.contactHold||0)-dt);if(k.contactHold>0&&!k.responding&&!k.out){k.roll=0;k.light.visible=false;return}
   const visible=k.responding&&G.dispatch?.hasContact?.(k,mission);
   if(visible)seen=true;
   const goal=k.responding?(G.dispatch.targetFor(k)||mission.position):route[k.routeIndex],roadGoal=G.isWater?.(goal.x,goal.z)?(G.shorePoint?.(goal.x,goal.z)||goal):goal;
   // A cruiser stops and its EXISTING driver dismounts for an on-foot pursuit, no duplicate officer.
   const gap=Math.hypot(p.x-goal.x,p.z-goal.z),onFootTarget=k.responding&&mission.kind!=='traffic'&&(G.dispatch?.isInterview?.(k,mission)||mission.search||mission.trackMode!=='vehicle');
   if(!k.responding){k.stall=0;k.halt=0;k.routeRetry=0}
   // Park and walk when close, when the road ends short of the scene, or when the car cannot get any nearer.
   const wantsFoot=onFootTarget&&(gap<15||gap<60&&!k.path?.length&&k.routeGoal!=null||(k.halt||0)>10);
   if(wantsFoot&&!k.out)exitOfficer(k);
   if(k.out){const d=k.driver;if(k.footAgent?.dead||k.footAgent?.hp<=0)return;if(k.footAgent?.down>0){k.footAgent.down=Math.max(0,k.footAgent.down-dt);if(k.footAgent.down>0)return;d.rotation.x=d.rotation.z=0;d.position.y=G.landHeight?.(d.position.x,d.position.z)||0}
    if(k.responding&&onFootTarget){G.police?.footResponse(k.footAgent,goal,dt,t,mission);k.light.visible=true;return}
    if(!returnOfficer(k,dt,t,5)){k.light.visible=k.responding;return}
   }
   const goalKey=k.responding?Math.round(goal.x/8)+','+Math.round(goal.z/8):goal.x+','+goal.z;
   if(k.responding&&!k.path?.length&&(k.routeRetry=(k.routeRetry||0)+dt)>2){k.routeGoal=null;k.routeRetry=0}
   if(k.routeGoal!==goalKey&&policeRouteBudget>0){policeRouteBudget--;k.routeGoal=goalKey;const avoid=(k.stall||0)>4?G.traffic.parkedObstaclesNear(p,35,k):[];k.path=G.traffic.laneRoute(p,roadGoal,{avoid})}
   if(k.path?.length){const result=G.traffic.stepVehicle(k,k.path[0],dt,k.responding?12:7,{emergency:!!G.sirens?.active(k),points:k.path});if(result==='arrived'){k.path.shift();k.stall=0}else if(result==='blocked'||result==='obstacle'){k.stall=(k.stall||0)+dt;if(k.stall>6){k.routeGoal=null;k.stall=5}}else{k.stall=0}}
   if(k.responding){const q=k.haltAt??=p.clone();if(p.distanceTo(q)>1.5){q.copy(p);k.halt=0}else k.halt=(k.halt||0)+dt}else k.haltAt=null;
   if(!k.path?.length&&!k.responding)k.routeIndex=(k.routeIndex+1)%route.length;
   k.light.visible=k.responding||!!G.sirens?.active(k);

 });
 pedestrianContacts(vehicles,dt);
 if(stars){heatT+=dt; if(G.held&&G.dispatch?.identified&&(!G.car||Math.abs(G.car.v)<2))caught=Math.min(1,caught+dt*.3);else caught=Math.max(0,caught-dt*.5);G.held=false;seen=seen||(G.police?.squad||[]).some(o=>!o.down&&o.g.visible&&G.dispatch?.hasContact?.(o));
 const z=G.zone;if(z){if(seen||G.dispatch?.enroute||G.dispatch?.searching)heatT=0;if(heatT>22){G.wanted=0;G.zone=null;say('Search ended.')}}}
 else{caught=0;if(!G.dispatch?.assigned?.size)G.zone=null}
 ring(stars,caught);
 G.blips=cops.filter(k=>k.g.visible&&!k.sinking&&!k.sunk).map(k=>({x:k.g.position.x,z:k.g.position.z,c:'#2f6fff'}))});
G.cars=cars;G.trafficPolice=cops;installVehicleLights(G);

installCabWork({G,PLACES,panel,say,save,spawnCar,claimCar,roadside,walk,move,sideAccess});
