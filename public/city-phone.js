// Ride app: cabs, a waypoint you pick on the map, your registered vehicles (track / call) and self-driving.
import {G,PLACES,say,panel,save,move} from './city3d.js?v=17';
import {cars,spawnCar,enter,leave} from './city-cars.js?v=19';
const road=v=>Math.round((v-22)/44)*44+22;
const route=(a,b)=>{const sx=road(a.x),sz=road(a.z),tx=road(b.x),tz=road(b.z),pts=[a,{x:sx,z:a.z},{x:sx,z:sz},{x:tx,z:sz},{x:tx,z:tz},{x:b.x,z:tz},b],out=[];for(const p of pts)if(!out.length||Math.hypot(p.x-out.at(-1).x,p.z-out.at(-1).z)>.8)out.push(p);return out};
let trip=null,track=null,cab=null;
const btn=document.createElement('button');btn.id='rideBtn';btn.textContent='🚕 Ride';btn.style.cssText='position:fixed;left:calc(50% + 62px);top:10px;z-index:5';document.body.append(btn);
document.getElementById('say').style.top='56px';
const here=()=>(G.car?G.car.g:G.hero).position;
function safeTarget(to){if(!G.blocked?.(to.x,to.z,.8))return to;let best=null,bd=1e9;for(let r=2;r<=16;r+=2)for(let a=0;a<Math.PI*2;a+=Math.PI/8){const p={x:to.x+Math.cos(a)*r,z:to.z+Math.sin(a)*r};if(G.blocked?.(p.x,p.z,.8))continue;const d=Math.hypot(p.x-to.x,p.z-to.z);if(d<bd){best=p;bd=d}}return best||to}
function drive(c,to,done){to=safeTarget(to);trip={c,pts:route(c.g.position,to),done}}
/* tap anywhere on the city map */
function pickSpot(then){const cv=document.createElement('canvas'),size=Math.min(innerWidth,innerHeight)-24,k=size/340;cv.width=cv.height=size;cv.id='pickMap';cv.style.cssText=`position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:12;border:3px solid #45e6ff;border-radius:14px;background:#4a4d55`;document.body.append(cv);const g=cv.getContext('2d'),at=(x,z)=>[(x+170)*k,(z+170)*k];
 g.fillStyle='#8d8578';for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)g.fillRect(...at(a*44-15,b*44-15),30*k,30*k);
 g.font='700 11px system-ui';g.textAlign='center';for(const p of Object.values(PLACES)){const [x,y]=at(p.door.x,p.door.z);g.fillStyle=p.c;g.fillRect(x-5,y-5,10,10);g.fillStyle='#fff';g.fillText(p.name||'',x,y-8)}
 const [hx,hy]=at(here().x,here().z);g.fillStyle='#fff';g.beginPath();g.arc(hx,hy,6,0,7);g.fill();g.fillText('Tap to set a waypoint',size/2,14);
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*340-170,z=(e.clientY-r.top)/r.height*340-170;cv.remove();G.s.way={x,z};save();then(G.s.way)}}
function curb(id,p){const shop=['phone','clothes','store','dice','cards','diner','guns','hospital'].includes(id);if(shop)return{x:p.door.x,z:p.door.z+7};if(id==='court'||id==='prison')return{x:p.door.x,z:p.door.z+6};if(id==='home')return{x:p.door.x,z:p.door.z-7};if(id==='chop')return{x:p.door.x-8,z:p.door.z};return{x:p.door.x,z:p.door.z+6}}
function destinations(title,go,extra=[]){panel(title,'Where to?',[...extra,...(G.s.way?[['📍 My waypoint',()=>go(G.s.way)]]:[]),['🗺 Pick on the map',()=>pickSpot(go)],...Object.entries(PLACES).map(([id,p])=>[p.name||id,()=>go(curb(id,p))])])}
function callCab(to){const h=here(),fare=to==='cruise'?15:5+Math.round(Math.hypot(to.x-h.x,to.z-h.z)/25);if(G.s.cash<fare)return say(`The ride is $${fare}. Not enough cash.`);
 if(!cab){cab=spawnCar(0,'#f2c318',0,0);cab.cab=true}cab.dead=0;cab.hp=100;cab.g.visible=true;cab.g.position.set(road(h.x),0,h.z+28);say(`Cab on the way. Fare $${fare}.`);
 drive(cab,{x:h.x,z:h.z},()=>{cab.mine=true;enter(cab);G.s.cash-=fare;say('Driver: Hop in. Sit back.');const out=()=>{leave();say('Driver: You are here.');setTimeout(()=>{if(G.car!==cab){cab.g.visible=false}},6000)};
  if(to==='cruise')cruise(cab,'Driver: Cruising. Set a waypoint any time and I will head there.');else{G.s.way={x:to.x,z:to.z};drive(cab,to,out);follow(cab,to,out)}})}
/* a ride that follows the waypoint: move it on the map and the driver reroutes */
function follow(c,to,done){if(trip?.c===c)trip.goal={x:to.x,z:to.z},trip.finish=done}
function cruise(c,line){const spots=Object.entries(PLACES),next=()=>{const [id,p]=spots[Math.random()*spots.length|0],to=curb(id,p);drive(c,to,next);if(trip){trip.goal=G.s.way?{x:G.s.way.x,z:G.s.way.z}:{x:1e9,z:1e9};trip.finish=()=>{say('Arrived.');if(c.cab&&G.car===c)leave()}}};next();if(line)say(line,3)}
/* registered vehicles */
const garage=[];
function sync(){const list=G.s.garage||[];while(garage.length<list.length){const i=garage.length,r=list[i],c=spawnCar(r.kind,r.color,r.x,r.z);c.mine=true;c.reg=i;garage.push(c)}}
G.register=c=>{if(c.reg!=null)return say('Already registered to you.');if(c.cab)return say('That cab is not for sale.');if(G.s.cash<20)return say('Registration is $20.');G.s.cash-=20;const list=G.s.garage||=[];c.reg=list.length;c.hot=false;c.parked=true;list.push({kind:c.kindIndex,color:'#'+c.g.children.find(m=>m.material?.color).material.color.getHexString(),x:c.g.position.x,z:c.g.position.z});garage.push(c);save();say(`${c.kind.name} is registered to you.`)};
const mine=()=>panel('My vehicles',garage.length?'Track it on the radar, or have it drive to you.':'Nothing registered yet. Drive a car into the Chop Shop.',garage.flatMap(c=>[[`📍 Track ${c.kind.name} #${c.reg+1}`,()=>{track=c;say('Tracking it on the radar (green).')}],[`📲 Call ${c.kind.name} #${c.reg+1}`,()=>{const h=here();if(c===G.car)return say('You are in it.');c.g.position.set(road(h.x),0,h.z+30);drive(c,{x:h.x+3,z:h.z},()=>say('Your ride is here.'));say('It is coming to you.')}]]));
btn.onpointerdown=e=>{e.preventDefault();if(!G.playing)return;const auto=!!G.car;
 panel('Ride app',null,[...(auto?[['🤖 Self-drive this car',()=>destinations('Self-drive',to=>{const done=()=>say('You have arrived.');G.s.way={x:to.x,z:to.z};drive(G.car,to,done);follow(G.car,to,done)})],['🌀 Just drive around',()=>cruise(G.car,'Auto drive: cruising. Press Stop to take the wheel.')]]:[]),...(trip?[['✋ Stop auto-drive',()=>{trip=null}]]:[]),...(!G.car?[['🚕 Call a cab',()=>destinations('Cab',callCab,[['🌀 Just drive around — $15',()=>callCab('cruise')]])]]:[]),['🚗 My vehicles',mine],['🗺 Set waypoint',()=>pickSpot(()=>say('Waypoint set.'))]])};
G.ridePanel=()=>btn.onpointerdown({preventDefault(){}});
G.hooks.push(dt=>{sync();
 if(trip&&trip.goal&&G.s.way&&Math.hypot(G.s.way.x-trip.goal.x,G.s.way.z-trip.goal.z)>4){const {c,finish}=trip,to={x:G.s.way.x,z:G.s.way.z};drive(c,to,finish);follow(c,to,finish);say('Driver: Got it, changing course.',2)}
 if(trip){const c=trip.c,p=c.g.position,to=trip.pts[0],dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz),step=20*dt;
  if(c.dead||(G.car===c&&(G.keys.s||G.keys.a||G.keys.d)))trip=null;
  else if(d<=step){p.x=to.x;p.z=to.z;trip.pts.shift();if(!trip.pts.length){const done=trip.done;trip=null;c.v=0;done()}}
  else{move(p,dx/d*step,dz/d*step);c.g.rotation.y=Math.atan2(dx,dz);if(G.car===c)c.v=0}}
 for(const c of garage)if(c!==G.car&&!c.dead){const r=G.s.garage[c.reg];if(r){r.x=c.g.position.x;r.z=c.g.position.z}}
 const w=G.s.way;if(w&&Math.hypot(w.x-here().x,w.z-here().z)<6)G.s.way=null;
 if(G.s.way)G.blips.push({x:G.s.way.x,z:G.s.way.z,c:'#c04bff'});if(track)G.blips.push({x:track.g.position.x,z:track.g.position.z,c:'#3dff6a'})});
G.rideApp={drive,callCab,get trip(){return trip}};
