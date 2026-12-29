// Ride app: cabs, a waypoint you pick on the map, your registered vehicles (track / call) and self-driving.
import {G,PLACES,say,panel,save,move} from './city3d.js?v=18';
import {cars,spawnCar,boardRide,ensureDriver} from './city-cars.js?v=20';
const road=v=>Math.max(-154,Math.min(154,Math.round((v-22)/44)*44+22));
const route=(a,b)=>{const sx=road(a.x),sz=road(a.z),tx=road(b.x),tz=road(b.z),start=Math.abs(a.x-sx)<Math.abs(a.z-sz)?{x:sx,z:a.z}:{x:a.x,z:sz},pts=[a,start,{x:sx,z:sz},{x:tx,z:sz},{x:tx,z:tz},{x:b.x,z:tz},b],out=[];for(const p of pts)if(!out.length||Math.hypot(p.x-out.at(-1).x,p.z-out.at(-1).z)>.8)out.push(p);return out};
let trip=null,track=null,cab=null;
const btn=document.createElement('button');btn.id='rideBtn';btn.textContent='🚕 Ride';btn.style.cssText='position:fixed;left:calc(50% + 62px);top:10px;z-index:5';document.body.append(btn);
document.getElementById('say').style.top='56px';
const current=()=>G.ride||G.car,here=()=>(current()?.g||G.hero).position;
const setWay=to=>{G.s.ways=[{x:to.x,z:to.z}];G.s.way=G.s.ways[0];save()};
const clearWay=()=>{G.s.ways=[];G.s.way=null};
function safeTarget(to){if(!G.blocked?.(to.x,to.z,.8))return to;let best=null,bd=1e9;for(let r=2;r<=16;r+=2)for(let a=0;a<Math.PI*2;a+=Math.PI/8){const p={x:to.x+Math.cos(a)*r,z:to.z+Math.sin(a)*r};if(G.blocked?.(p.x,p.z,.8))continue;const d=Math.hypot(p.x-to.x,p.z-to.z);if(d<bd){best=p;bd=d}}return best||to}
function drive(c,to,done){to=safeTarget(to);const px=road(to.x),pz=road(to.z);if(Math.abs(px-to.x)<Math.abs(pz-to.z))to={x:px,z:to.z};else to={x:to.x,z:pz};trip={c,pts:route(c.g.position,to),done,goal:null,follow:false,stuck:0};return trip}
function stop(c){if(trip&&(!c||trip.c===c)){trip.c.v=0;trip=null}}
function destination(c,to){if(!c)return;setWay(to);drive(c,to,()=>{clearWay();say('You have arrived.');if(G.ride===c)G.leaveRide?.()});trip.follow=true;trip.goal={x:to.x,z:to.z}}
function cruise(c,line='Cruising. Set a waypoint any time.'){if(!c)return;clearWay();const next=()=>{if(current()!==c)return;const spots=Object.entries(PLACES);const [id,p]=spots[Math.random()*spots.length|0];drive(c,curb(id,p),next);trip.follow=true;trip.goal=null};next();if(line)say(line,3)}
/* tap anywhere on the city map */
function pickSpot(then){const cv=document.createElement('canvas'),size=Math.min(innerWidth,innerHeight)-24,k=size/340;cv.width=cv.height=size;cv.id='pickMap';cv.style.cssText=`position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:12;border:3px solid #45e6ff;border-radius:14px;background:#4a4d55`;document.body.append(cv);const g=cv.getContext('2d'),at=(x,z)=>[(x+170)*k,(z+170)*k];
 g.fillStyle='#8d8578';for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)g.fillRect(...at(a*44-15,b*44-15),30*k,30*k);
 g.font='700 11px system-ui';g.textAlign='center';for(const p of Object.values(PLACES)){const [x,y]=at(p.door.x,p.door.z);g.fillStyle=p.c;g.fillRect(x-5,y-5,10,10);g.fillStyle='#fff';g.fillText(p.name||'',x,y-8)}
 const [hx,hy]=at(here().x,here().z);g.fillStyle='#fff';g.beginPath();g.arc(hx,hy,6,0,7);g.fill();g.fillText('Tap to set a waypoint',size/2,14);
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*340-170,z=(e.clientY-r.top)/r.height*340-170;cv.remove();setWay({x,z});then(G.s.way)}}
function curb(id,p){const shop=['phone','clothes','store','dice','cards','diner','guns','hospital'].includes(id);if(shop)return{x:p.door.x,z:p.door.z+7};if(id==='court'||id==='prison')return{x:p.door.x,z:p.door.z+6};if(id==='home')return{x:p.door.x,z:p.door.z-7};if(id==='chop')return{x:p.door.x-8,z:p.door.z};return{x:p.door.x,z:p.door.z+6}}
function destinations(title,go,extra=[]){panel(title,'Where to?',[...extra,...(G.s.way?[['📍 My waypoint',()=>go(G.s.way)]]:[]),['🗺 Pick on the map',()=>pickSpot(go)],...Object.entries(PLACES).map(([id,p])=>[p.name||id,()=>go(curb(id,p))])])}
function callCab(to){if(current()||trip?.c===cab)return say('A ride is already active.');const h=here(),fare=to==='cruise'?15:5+Math.round(Math.hypot(to.x-h.x,to.z-h.z)/25);if(G.s.cash<fare)return say(`The ride is $${fare}. Not enough cash.`);
 if(!cab){cab=spawnCar(0,'#f2c318',0,0);cab.cab=true;cab.taxi=true}cab.dead=0;cab.driverDisabled=false;cab.hp=100;ensureDriver(cab);cab.g.visible=true;cab.g.position.set(road(h.x),0,Math.min(160,h.z+28));say(`Cab on the way. Fare $${fare}.`);
 drive(cab,{x:h.x,z:h.z},()=>{if(current()||here().distanceTo(cab.g.position)>8)return say('Cab has arrived nearby. Request it when ready.');if(G.s.cash<fare)return say('You do not have the fare.');boardRide(cab);G.s.cash-=fare;save();if(to==='cruise')cruise(cab);else destination(cab,to)})}
/* registered vehicles */
const garage=[];
function sync(){const list=G.s.garage||[];while(garage.length<list.length){const i=garage.length,r=list[i],c=spawnCar(r.kind,r.color,r.x,r.z);c.mine=true;c.reg=i;garage.push(c)}}
G.register=c=>{if(c.reg!=null)return say('Already registered to you.');if(c.cab)return say('That cab is not for sale.');if(G.s.cash<20)return say('Registration is $20.');G.s.cash-=20;const list=G.s.garage||=[];c.reg=list.length;c.hot=false;c.parked=true;list.push({kind:c.kindIndex,color:'#'+c.g.children.find(m=>m.material?.color).material.color.getHexString(),x:c.g.position.x,z:c.g.position.z});garage.push(c);save();say(`${c.kind.name} is registered to you.`)};
const mine=()=>panel('My vehicles',garage.length?'Track it on the radar, or have it drive to you.':'Nothing registered yet. Drive a car into the Chop Shop.',garage.flatMap(c=>[[`📍 Track ${c.kind.name} #${c.reg+1}`,()=>{track=c;say('Tracking it on the radar (green).')}],[`📲 Call ${c.kind.name} #${c.reg+1}`,()=>{const h=here();if(c===G.car)return say('You are in it.');c.g.position.set(road(h.x),0,h.z+30);drive(c,{x:h.x+3,z:h.z},()=>say('Your ride is here.'));say('It is coming to you.')}]]));
btn.onpointerdown=e=>{e.preventDefault();if(!G.playing)return;const c=current(),active=trip?.c===c;
 panel('Ride app',null,[...(c?[['📍 Follow waypoint',()=>destinations('Where to?',to=>destination(c,to))],['🌀 Just drive around',()=>cruise(c)],...(active&&G.car?[['✋ Stop auto-drive',()=>{stop(c);say('You have the wheel.')}]]:[]),...(G.ride?[['🚪 End ride',()=>G.leaveRide?.()]]:[])]:[['🚕 Call a cab',()=>destinations('Cab',callCab,[['🌀 Just drive around — $15',()=>callCab('cruise')]])]]),['🚗 My vehicles',mine],['🗺 Set waypoint',()=>pickSpot(to=>{if(c)destination(c,to);else say('Waypoint set.')})]])};
G.ridePanel=()=>btn.onpointerdown({preventDefault(){}});
G.hooks.push(dt=>{sync();
 if(trip?.follow){const w=G.s.way,g=trip.goal,c=trip.c;if(w&&(!g||Math.hypot(w.x-g.x,w.z-g.z)>.1)){destination(c,w);say('Changing course.',2)}else if(!w&&g)cruise(c,'Waypoint cleared. Cruising.')}
 if(trip){const c=trip.c,p=c.g.position,to=trip.pts[0];if(c.dead||c.driverDisabled||!c.g.visible){stop(c);if(G.ride===c)G.leaveRide?.()}
 else if(!to){const done=trip.done;stop(c);done?.()}
 else{const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz),step=12*dt,bx=p.x,bz=p.z;
 if(d<.25){trip.pts.shift()}
 else{move(p,dx/d*Math.min(step,d),dz/d*Math.min(step,d));c.g.rotation.y=Math.atan2(dx,dz);c.v=0;trip.stuck=Math.hypot(p.x-bx,p.z-bz)<step*.2?trip.stuck+dt:0;
 if(trip.stuck>3){const occupied=current()===c;stop(c);say('Route blocked. Choose another destination.',3);if(occupied&&G.ride===c)G.ridePanel?.()}}}}
 for(const c of garage)if(c!==G.car&&!c.dead){const r=G.s.garage[c.reg];if(r){r.x=c.g.position.x;r.z=c.g.position.z}}
 const w=G.s.way;if(w&&!trip?.follow&&Math.hypot(w.x-here().x,w.z-here().z)<6)clearWay();
 if(G.s.way)G.blips.push({x:G.s.way.x,z:G.s.way.z,c:'#c04bff'});if(track)G.blips.push({x:track.g.position.x,z:track.g.position.z,c:'#3dff6a'})});
G.rideApp={drive,callCab,cruise,destination,stop,get trip(){return trip}};
