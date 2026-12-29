// Ride app: cabs, a waypoint you pick on the map, your registered vehicles (track / call) and self-driving.
import {G,PLACES,say,panel,save,move} from './city3d.js?v=23';
import {cars,spawnCar,boardRide,ensureDriver} from './city-cars.js?v=25';
const road=v=>Math.round((v-22)/44)*44+22;
let trip=null,track=null,cab=null;
const btn=document.createElement('button');btn.id='rideBtn';btn.textContent='🚕 Ride';btn.style.cssText='position:fixed;left:calc(50% + 62px);top:10px;z-index:5';document.body.append(btn);
document.getElementById('say').style.top='56px';
const current=()=>G.ride||G.car,here=()=>(current()?.g||G.hero).position;
const setWay=to=>{G.s.ways=[{x:to.x,z:to.z}];G.s.way=G.s.ways[0];save()};
const clearWay=()=>{G.s.ways=[];G.s.way=null};
function drive(c,to,done){const pts=G.traffic?.laneRoute(c.g.position,to)||[];if(!pts.length){if(G.traffic?.nearest(to)?.q&&Math.hypot(c.g.position.x-to.x,c.g.position.z-to.z)<8){trip={c,pts:[],done,goal:null,follow:false,stuck:0};return trip}say('No drivable route to that point. Choose a street nearby.',3);return null}trip={c,pts,done,goal:null,follow:false,stuck:0,target:{x:to.x,z:to.z}};return trip}
function stop(c){if(trip&&(!c||trip.c===c)){trip.c.v=0;trip.c.roll=0;trip=null}}
function destination(c,to){if(!c||!Number.isFinite(to?.x)||!Number.isFinite(to?.z))return false;const old=trip;
 if(drive(c,to,()=>{clearWay();say('You have arrived.');if(G.ride===c)G.leaveRide?.()})){trip.follow=true;trip.goal={x:to.x,z:to.z};setWay(to);return true}
 // A failed map target must not throw a working taxi/auto-drive route away.
 // Restore the previous waypoint so the follow hook doesn't retry it every frame.
 if(old?.c===c&&old.follow&&old.goal)setWay(old.goal);else clearWay();return false;
}
function cruise(c,line='Cruising. Set a waypoint any time.'){if(!c)return;clearWay();const next=()=>{if(current()!==c)return;const spots=Object.entries(PLACES);const [id,p]=spots[Math.random()*spots.length|0];if(drive(c,curb(id,p),next)){trip.follow=true;trip.goal=null}else say('Select another road to continue cruising.')};next();if(line)say(line,3)}
/* tap anywhere on the city map */
function pickSpot(then){const cv=document.createElement('canvas'),size=Math.min(innerWidth,innerHeight)-24,net=G.traffic.net(),xs=net.nodes.map(n=>n.x),zs=net.nodes.map(n=>n.z),minX=Math.min(...xs)-12,minZ=Math.min(...zs)-12,width=Math.max(...xs)-minX+12,depth=Math.max(...zs)-minZ+12,k=size/Math.max(width,depth),offX=(size-width*k)/2,offZ=(size-depth*k)/2;cv.width=cv.height=size;cv.id='pickMap';cv.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:12;border:3px solid #45e6ff;border-radius:14px;background:#273843';document.body.append(cv);const g=cv.getContext('2d'),at=(x,z)=>[(x-minX)*k+offX,(z-minZ)*k+offZ];
 g.strokeStyle='#697681';g.lineWidth=Math.max(2,10*k);g.beginPath();for(const[a,b] of net.edges){g.moveTo(...at(a.x,a.z));g.lineTo(...at(b.x,b.z))}g.stroke();
 g.font='700 10px system-ui';g.textAlign='center';for(const p of Object.values(PLACES)){const [x,y]=at(p.door.x,p.door.z);g.fillStyle=p.c;g.fillRect(x-4,y-4,8,8);g.fillStyle='#fff';g.fillText(p.name||'',x,y-8)}
 const [hx,hy]=at(here().x,here().z);g.fillStyle='#fff';g.beginPath();g.arc(hx,hy,5,0,7);g.fill();g.fillText('Tap a street to set a waypoint',size/2,14);
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*size-offX)/k+minX,z=((e.clientY-r.top)/r.height*size-offZ)/k+minZ;cv.remove();setWay({x,z});then(G.s.way)}}
function curb(id,p){const shop=['phone','clothes','store','dice','cards','diner','guns','hospital'].includes(id);if(shop)return{x:p.door.x,z:p.door.z+7};if(id==='court'||id==='prison')return{x:p.door.x,z:p.door.z+6};if(id==='home')return{x:p.door.x,z:p.door.z-7};if(id==='chop')return{x:p.door.x-8,z:p.door.z};return{x:p.door.x,z:p.door.z+6}}
function destinations(title,go,extra=[]){panel(title,'Where to?',[...extra,...(G.s.way?[['📍 My waypoint',()=>go(G.s.way)]]:[]),['🗺 Pick on the map',()=>pickSpot(go)],...Object.entries(PLACES).map(([id,p])=>[p.name||id,()=>go(curb(id,p))])])}
function callCab(to){if(current()||trip)return say('A ride is already active.');const h=here(),fare=to==='cruise'?15:5+Math.round(Math.hypot(to.x-h.x,to.z-h.z)/25);if(G.s.cash<fare)return say(`The ride is $${fare}. Not enough cash.`);
 cab=cars.filter(c=>c.taxi&&!c.dead&&!c.driverDisabled&&c.g.visible&&c.driver).sort((a,b)=>a.g.position.distanceTo(h)-b.g.position.distanceTo(h))[0];
 if(!cab)return say('No taxi is available right now. Try again later.');
 cab.cab=true;cab.parked=true;const pickup={x:h.x,z:h.z};say(`Cab on the way. Fare $${fare}.`);
 const booked={to,fare};cab.booking=booked;const ready=()=>{if(current()||here().distanceTo(cab.g.position)>7){say('Cab waiting nearby. Walk to the taxi and tap Taxi.',4);return}G.acceptBookedRide(cab)};
 if(!drive(cab,pickup,ready)){cab.parked=false;cab.booking=null;return say('The taxi cannot reach this location.')}
}
G.acceptBookedRide=c=>{const b=c.booking;if(!b||current())return false;if(here().distanceTo(c.g.position)>8)return false;if(G.s.cash<b.fare){say('Not enough cash for the ride.');return true}c.booking=null;boardRide(c);G.s.cash-=b.fare;save();if(b.to==='cruise')cruise(c);else destination(c,b.to);return true};
/* registered vehicles */
const garage=[];let garageSave=null;
function sync(){if(garageSave!==G.s){for(const c of garage){if(c.garageSpawn){c.dead=true;c.g.visible=false;G.scene.remove(c.g)}else{c.reg=null;c.registeredOwnerId=c.previousOwnerId??null}}garage.length=0;garageSave=G.s}const list=G.s.garage||[];while(garage.length<list.length){const i=garage.length,r=list[i],c=spawnCar(r.kind,r.color,r.x,r.z);c.mine=true;c.reg=i;c.registeredOwnerId='player';c.garageSpawn=true;garage.push(c)}}
G.register=c=>{sync();if(c.reg!=null)return say('Already registered to you.');if(c.cab)return say('That cab is not for sale.');if(G.s.cash<20)return say('Registration is $20.');G.s.cash-=20;const list=G.s.garage||=[];c.reg=list.length;c.previousOwnerId=c.registeredOwnerId;c.registeredOwnerId='player';c.hot=false;c.parked=true;list.push({kind:c.kindIndex,color:'#'+c.g.children.find(m=>m.material?.color).material.color.getHexString(),x:c.g.position.x,z:c.g.position.z});garage.push(c);save();say(`${c.kind.name} is registered to you.`)};
const mine=()=>panel('My vehicles',garage.length?'Track it on the radar, or have it drive to you.':'Nothing registered yet. Drive a car into the Chop Shop.',garage.flatMap(c=>[[`📍 Track ${c.kind.name} #${c.reg+1}`,()=>{track=c;say('Tracking it on the radar (green).')}],[`📲 Call ${c.kind.name} #${c.reg+1}`,()=>{const h=here();if(c===G.car)return say('You are in it.');if(trip)return say('A ride is already active.');drive(c,{x:h.x+3,z:h.z},()=>say('Your ride is here.'));say('It is coming to you.')}]]));
btn.onpointerdown=e=>{e.preventDefault();if(!G.playing)return;const c=current(),active=trip?.c===c;
 panel('Ride app',null,[...(c?[['📍 Follow waypoint',()=>destinations('Where to?',to=>destination(c,to))],['🌀 Just drive around',()=>cruise(c)],...(active&&G.car?[['✋ Stop auto-drive',()=>{stop(c);say('You have the wheel.')}]]:[]),...(G.ride?[['🚪 End ride',()=>G.leaveRide?.()]]:[])]:[['🚕 Call a cab',()=>destinations('Cab',callCab,[['🌀 Just drive around — $15',()=>callCab('cruise')]])]]),['🚗 My vehicles',mine],['🗺 Set waypoint',()=>pickSpot(to=>{if(c)destination(c,to);else say('Waypoint set.')})]])};
G.ridePanel=()=>btn.onpointerdown({preventDefault(){}});
G.hooks.push(dt=>{sync();
 if(trip?.follow){const w=G.s.way,g=trip.goal,c=trip.c;if(w&&(!g||Math.hypot(w.x-g.x,w.z-g.z)>.1)){destination(c,w);say('Changing course.',2)}else if(!w&&g)cruise(c,'Waypoint cleared. Cruising.')}
 if(trip){const c=trip.c,p=c.g.position,to=trip.pts[0];if(c.dead||c.driverDisabled||!c.g.visible){stop(c);if(G.ride===c)G.leaveRide?.()}
 else if(!to){const done=trip.done;stop(c);done?.()}
 else{const result=G.traffic.stepVehicle(c,to,dt,12);c.v=0;
 if(result==='arrived'){trip.pts.shift();trip.stuck=0}
 else if(result==='blocked'||result==='obstacle'){trip.stuck+=dt;if(trip.stuck>(result==='blocked'?3:6)){const old=trip,avoid=result==='obstacle'?(G.traffic.parkedObstaclesNear?.(c.g.position,35,c)||[]):[],reroute=G.traffic.laneRoute(c.g.position,old.target||to,{avoid});if(reroute.length&&(old.retries||0)<2){trip.pts=reroute;trip.stuck=0;trip.retries=(old.retries||0)+1;say('Taking another street.',2)}else{const occupied=current()===c;stop(c);say('Route blocked. Choose another destination.',3);if(occupied&&G.ride===c)G.ridePanel?.()}}}
 else if(result==='moving')trip.stuck=0}}
 for(const c of garage)if(!c.dead){const r=G.s.garage[c.reg];if(r){r.x=c.g.position.x;r.z=c.g.position.z}}
 const w=G.s.way;if(w&&!trip?.follow&&Math.hypot(w.x-here().x,w.z-here().z)<6)clearWay();
 if(G.s.way)G.blips.push({x:G.s.way.x,z:G.s.way.z,c:'#c04bff'});if(track)G.blips.push({x:track.g.position.x,z:track.g.position.z,c:'#3dff6a'})});
G.rideApp={drive,callCab,cruise,destination,stop,get trip(){return trip}};
