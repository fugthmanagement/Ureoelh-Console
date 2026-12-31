// Original coastal ferry and three streamed piers. No real transport data.
import * as T from './vendor/three.module.js';
import {G,panel,say,save,landHeight} from './city3d.js?v=316';
import {travelRestricted} from './city-airport-core.js?v=316';
import {DOCKS,getDock,ferryRoute,pathPosition,ferryPose,startFerry,advanceFerry} from './city-ferry-core.js?v=316';
const W=-.72,mat=new Map(),geo=new T.BoxGeometry(1,1,1);
const box=(group,c,x,y,z,w,h,d)=>{if(!mat.has(c))mat.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));const m=new T.Mesh(geo,mat.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);group.add(m);return m};
function pier(d){const g=new T.Group(),a=d.land,b=d.moor,len=Math.abs(b.z-a.z),center=(a.z+b.z)/2;g.name=d.name;box(g,'#77604d',a.x,.18,center,3.8,.26,len+2);for(let i=0;i<=len;i+=5){const z=a.z+Math.sign(b.z-a.z)*i;for(const side of [-1,1]){box(g,'#534a40',a.x+side*1.75,-1.6,z,.19,3.4,.19);if(i<len)box(g,'#d1b18c',a.x+side*1.7,.7,z,.12,.8,.12)}}box(g,'#687b83',a.x+5,1.75,a.z-2,5,.24,4.8);for(const side of [-1,1])box(g,'#61747b',a.x+5+side*2.2,.89,a.z-2,.16,1.75,.16);box(g,'#ddd1bb',a.x+5,.54,a.z-2,3,.8,.6);return g}
const docks=new Map(DOCKS.map(d=>[d.id,{...d,g:pier(d)}]));
const boat=new T.Group();boat.name='Lantern service ferry';const hull=new T.Mesh(new T.CylinderGeometry(1,1.1,1,8),new T.MeshStandardMaterial({color:'#3d5863',roughness:.78}));hull.scale.set(2.6,.72,5.5);hull.position.y=.08;boat.add(hull);box(boat,'#e5e1cb',0,.5,0,4.4,.28,8.4);box(boat,'#e5ece9',0,1.23,1.05,3.2,1.55,3.7);box(boat,'#5e929f',0,1.53,2.92,2.8,.64,.08);box(boat,'#5e929f',1.64,1.53,.95,.08,.64,2.55);box(boat,'#5e929f',-1.64,1.53,.95,.08,.64,2.55);box(boat,'#c35e3d',0,2.08,1.05,3.6,.16,4.1);for(const x of [-1.35,1.35])box(boat,'#8b654a',x,.77,-2.5,.8,.42,2.8);for(const x of [-2,2])box(boat,'#75858c',x,.99,-1.35,.11,.65,4.3);boat.visible=false;
const banner=document.createElement('div');banner.id='cityFerryTrip';banner.hidden=true;banner.style.cssText='position:fixed;top:13%;left:50%;transform:translateX(-50%);z-index:12;background:#10232eea;border:1px solid #94c3c9;border-radius:8px;padding:8px 14px;color:#e8f7f9;font:700 13px system-ui;pointer-events:none;text-align:center';document.body.append(banner);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),attach=(g,on)=>{g.visible=on;if(on&&g.parent!==G.scene)G.scene.add(g);else if(!on&&g.parent===G.scene)g.removeFromParent()};
const ready=id=>{const q=docks.get(id);return q&&G.isOutside(q.land.x,q.land.z)&&!G.isWater(q.land.x,q.land.z)&&G.isWater(q.moor.x,q.moor.z)};
const waterRoute=(a,b)=>{const r=ferryRoute(a,b);if(!r||!ready(a)||!ready(b))return false;for(let d=0;d<=r.length;d+=4){const q=pathPosition(r.points,d);if(G.isOutside(q.x,q.z)){if(!G.isWater(q.x,q.z))return false}else if(!(q.x>=-1370&&q.x<=-990&&q.z>252&&q.z<335))return false}return true};
const allowed=()=>!travelRestricted(G.s)&&!G.station?.inCustody&&!G.held&&!G.arrestScene&&!G.wanted&&!G.car&&!G.ride&&!G.airport?.tripActive&&!G.boats?.active&&!G.heroDown;
const active=()=>G.s.ferryTrip?.state==='underway';
function commit(from,to,receipt){const a=docks.get(from);if(!allowed()||!waterRoute(from,to)||distance(G.hero.position,a.land)>6)return false;const t=startFerry(G.s,from,to,receipt);if(!t)return false;G.resetMovement?.();G.doorBusy=true;G.events?.emit?.('ferry-departure',{from,to});save();return true}
function purchase(from,to){const r=ferryRoute(from,to);if(!r||!allowed())return say('This fictional journey is unavailable while a game travel hold is active.');if(G.gamePayments?.choose)return G.gamePayments.choose(r.fare,'Domestic ferry · '+getDock(to).name,receipt=>commit(from,to,receipt));
 panel('Domestic ferry · '+getDock(to).name,'Game fare $'+r.fare+' · pay in game cash.',[['Pay $'+r.fare+' cash',()=>{if(G.s.cash<r.fare)return say('Not enough game cash.');G.s.cash-=r.fare;if(!commit(from,to,{id:'ferry-'+G.s.clock,amount:r.fare,source:'cash'}))G.s.cash+=r.fare}],['Cancel',()=>{}]])}
function dockPanel(id){if(!allowed())return say('A fictional game travel hold or other active journey prevents boarding.');const a=docks.get(id);if(!a||distance(a.land,G.hero.position)>6)return;panel(a.name,'Domestic passenger ferry · choose your destination. Water travel is continuous; journey continues over the actual coast.',DOCKS.filter(q=>q.id!==id&&waterRoute(id,q.id)).map(q=>{const r=ferryRoute(id,q.id);return['Travel to '+q.name+' · $'+r.fare,()=>purchase(id,q.id)]}))}
let scope=null,wasActive=false;
function tick(dt,t){G.ferryAction=null;const p=G.hero.position;if(scope!==G.s){if(wasActive)G.doorBusy=false;scope=G.s;wasActive=false}
 if(!G.playing)return;
 for(const d of docks.values())attach(d.g,ready(d.id)&&distance(p,d.land)<115&&!G.interiorContext?.(p));
 if(active()){
  const trip=G.s.ferryTrip;if(!ready(trip.from)||!ready(trip.to)||travelRestricted(G.s)||G.station?.inCustody){const a=getDock(trip.from);trip.state='cancelled';if(a&&!G.station?.inCustody)p.set(a.land.x,landHeight(a.land.x,a.land.z),a.land.z);G.doorBusy=false;wasActive=false;banner.hidden=true;attach(boat,false);save();return}
  wasActive=true;G.doorBusy=true;const pose=G.paused?ferryPose(trip):advanceFerry(G.s,dt);if(!pose)return;attach(boat,true);boat.position.set(pose.boat.x,W+.2+Math.sin(t*2)*.05,pose.boat.z);boat.rotation.y=pose.boat.yaw;
  const a=getDock(trip.from),b=getDock(trip.to),height=pose.phase==='boarding'?landHeight(a.land.x,a.land.z)*(1-pose.blend)+(.26)*pose.blend:pose.phase==='disembarking'?landHeight(b.land.x,b.land.z)*(1-pose.blend)+(.26)*pose.blend:.26;
  p.set(pose.hero.x,height,pose.hero.z);G.hero.rotation.y=pose.boat.yaw;
  banner.hidden=false;banner.textContent='FERRY · '+b.name+' · '+pose.phase.toUpperCase()+' · '+Math.ceil(Math.max(0,ferryRoute(trip.from,trip.to).duration-trip.elapsed))+'s';
  if(pose.phase==='arrived'){p.set(b.land.x,landHeight(b.land.x,b.land.z),b.land.z);G.doorBusy=false;wasActive=false;banner.hidden=true;G.events?.emit?.('ferry-arrival',{from:trip.from,to:trip.to});say('Arrived at '+b.name);save()}return
 }
 if(wasActive){wasActive=false;G.doorBusy=false}banner.hidden=true;
 const nearest=[...docks.values()].filter(d=>ready(d.id)).sort((a,b)=>distance(p,a.land)-distance(p,b.land))[0];if(nearest&&distance(p,nearest.land)<90&&!G.interiorContext?.(p)){attach(boat,true);boat.position.set(nearest.moor.x,W+.2,nearest.moor.z);boat.rotation.y=nearest.id==='lantern-pier'?Math.PI:0;if(distance(p,nearest.land)<4&&!G.car&&!G.ride)G.ferryAction={label:'Ferry tickets',run:()=>dockPanel(nearest.id)}}else attach(boat,false)
}
G.ferry={docks,boat,open:dockPanel,tick,waterRoute,get tripActive(){return active()},safeSavePosition(){const t=G.s.ferryTrip,a=active()&&getDock(t.from);return a?new T.Vector3(a.land.x,landHeight(a.land.x,a.land.z),a.land.z):null}};
for(const d of docks.values()){G.landmarks?.push({name:d.name,kind:'ferry',x:d.land.x,z:d.land.z});G.addressBook?.push({id:d.id,name:d.name,address:d.name,district:d.county,kind:'ferry',x:d.land.x,z:d.land.z})}
G.hooks.push(tick);
