// Bounded public recreational marina fleet, independent of road NPCs.
import * as T from './vendor/three.module.js';
import {G,panel,say,save,landHeight} from './city3d.js?v=324';
import {createRecreationBoats} from './city-recreation-boats.js?v=324';
import {travelRestricted} from './city-airport-core.js?v=324';
import {BOAT_DOCKS,boatDock,boatState,waterDomain,hullClear,stepBoat,beginBoat,finishBoat} from './city-boat-core.js?v=324';
const W=-.72,geometry=new T.BoxGeometry(1,1,1),materials=new Map();
function box(g,color,x,y,z,w,h,d){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}));const m=new T.Mesh(geometry,materials.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
function launch(d){const g=new T.Group(),a=d.land,b=d.berth,len=Math.abs(a.z-b.z);g.name=d.name+' dock';const sign=d.id==='aster-marina'?-1:Math.sign(b.z-a.z);
 for(let i=0;i<len;i+=3){const z=a.z+sign*(i+1.5),q=i/len,hy=Math.max(.2,landHeight(a.x,a.z)*(1-q)+.25*q);box(g,'#756147',a.x,hy-.1,z,3.1,.2,3.12);for(const s of [-1,1])if(i%6===0)box(g,'#504a3d',a.x+s*1.45,hy-1.8,z,.13,3.6,.13)}
 return g}
function vessel(i){const g=new T.Group();g.name='Public marina runabout '+(i+1);const m=new T.Mesh(new T.CylinderGeometry(1,1.1,1,8),new T.MeshStandardMaterial({color:['#d9e4e8','#e2d6b1','#9dbbc7','#bd925f'][i],roughness:.72}));m.position.y=.05;m.scale.set(.96,.48,2.22);g.add(m);box(g,'#dcd5be',0,.37,0,1.72,.13,3.6);box(g,'#2f4351',0,.57,-.76,1.5,.35,.42);box(g,'#cad4d5',0,.76,.68,1.65,.5,.16);box(g,'#537986',0,.97,.68,1.5,.35,.06);box(g,'#39434b',0,.24,-2.02,.6,.9,.35);return g}
const docks=new Map(BOAT_DOCKS.map(d=>[d.id,{...d,g:launch(d)}])),models=new Map(BOAT_DOCKS.map((d,i)=>['boat-'+d.id,vessel(i)]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),attach=(g,on)=>{g.visible=on;if(on&&g.parent!==G.scene)G.scene.add(g);else if(!on&&g.parent===G.scene)g.removeFromParent()};
const s=()=>boatState(G.s),active=()=>s().active,occupied=()=>!!active(),current=()=>s().vessels[active()?.id];
const wet=(water,x,z)=>{if(!waterDomain(water,x,z))return false;if(G.isOutside(x,z))return G.waterDepth(x,z)>.52;return water==='coast'&&z>252&&z<=515&&x>=-1540&&x<=410};
const ready=d=>d&&G.isOutside(d.land.x,d.land.z)&&!G.isWater(d.land.x,d.land.z)&&hullClear(d.berth,d.yaw,d.water,wet);
const allowed=()=>!travelRestricted(G.s)&&!G.station?.inCustody&&!G.held&&!G.arrestScene&&!G.wanted&&!G.car&&!G.ride&&!G.airport?.tripActive&&!G.ferry?.tripActive&&!G.heroDown&&!G.onlineMode;
let gas=0,reverse=0,scope=null,ownedDoor=false;
function reset(){gas=reverse=0;for(const k of ['w','s','a','d',' '])if(G.keys)G.keys[k]=0}
for(const [id,set] of [['act',v=>gas=v],['run',v=>reverse=v]]){const b=document.getElementById(id);b.addEventListener('pointerdown',()=>{if(occupied())set(1)});for(const e of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(e,()=>set(0))}
addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
function board(id,origin){const d=docks.get(origin),b=s().vessels[id];if(!allowed()||occupied()||!ready(d)||!b||distance(G.hero.position,d.land)>5)return false;if(!beginBoat(G.s,id,origin))return false;reset();G.resetMovement?.();G.doorBusy=true;ownedDoor=true;save();return true}
function open(id){const d=docks.get(id);if(!allowed())return say('Boat use is unavailable during a fictional game travel hold or another activity.');if(!ready(d)||distance(G.hero.position,d.land)>5)return;
 const choices=Object.values(s().vessels).filter(b=>b.dock===id&&distance(b,d.berth)<8).map(b=>['Board public runabout',()=>{if(!board(b.id,id))say('This boat is unavailable.')}]);panel(d.name,'Public recreational runabouts. Steer with the arrows, use throttle and brake, and return to a marina berth before disembarking.',choices)}
function nearestDock(b){return [...docks.values()].filter(d=>d.water===b.water&&ready(d)).sort((a,c)=>distance(b,a.berth)-distance(b,c.berth))[0]}
function leave(){const b=current(),d=b&&nearestDock(b);if(!b||!d||!finishBoat(G.s,d.id))return say('Slow down and approach a marina berth before getting out.');reset();save()}
const status=document.createElement('div');status.hidden=true;status.style.cssText='position:fixed;top:13%;left:50%;transform:translateX(-50%);z-index:12;background:#173340e8;color:#e6f9ff;border:1px solid #a6d1d8;border-radius:8px;padding:7px 11px;font:700 12px system-ui;pointer-events:none';document.body.append(status);
function tick(dt,t,override=null){G.boatAction=null;if(scope!==G.s){scope=G.s;ownedDoor=false;const restored=current();if(restored)restored.speed=0;reset()}if(!G.playing)return;
 const p=G.hero.position,a=active(),b=current();
 for(const d of docks.values())attach(d.g,ready(d)&&distance(d.land,p)<110&&!G.interiorContext?.(p));
 for(const [id,g] of models){const q=s().vessels[id];if(!q)continue;const on=(a?.id===id||distance(q,p)<85)&&!G.interiorContext?.(p);attach(g,on);if(on){g.position.set(q.x,W+.24+Math.sin(t*2.3+id.length)*.035,q.z);g.rotation.y=q.yaw}}
 if(!a||!b){if(ownedDoor){G.doorBusy=false;ownedDoor=false}status.hidden=true;const d=[...docks.values()].find(d=>ready(d)&&distance(d.land,p)<4.3);if(d)G.boatAction={label:'Marina boats',run:()=>open(d.id)};return}
 const origin=docks.get(a.origin);
 if((G.wanted||G.held)&&!G.station?.inCustody&&!G.arrestScene){b.speed=0;G.doorBusy=true;ownedDoor=true;status.hidden=false;status.textContent='BOAT HOLD · Game travel is suspended';reset();p.set(b.x,.07,b.z);return}
 if(!allowed()||!origin||!hullClear(b,b.yaw,b.water,wet)){if(origin){Object.assign(b,origin.berth,{dock:origin.id,yaw:origin.yaw,speed:0});if(!G.station?.inCustody&&!G.arrestScene)p.set(origin.land.x,landHeight(origin.land.x,origin.land.z),origin.land.z)}s().active=null;G.doorBusy=false;ownedDoor=false;status.hidden=true;reset();save();return}
 G.doorBusy=true;ownedDoor=true;status.hidden=false;
 const modal=G.paused||G.pauseOverlayOpen||G.phoneOpen||G.wheelOpen||!document.getElementById('panel').hidden||G.cine||G.onlinePanelOpen;
 if(a.phase==='boarding'||a.phase==='disembarking'){if(!modal)a.elapsed=Math.min(2.2,(Number(a.elapsed)||0)+Math.min(.1,dt));const d=a.phase==='boarding'?origin:docks.get(a.destination);if(!d)return;
 const q=a.phase==='boarding'?a.elapsed/2.2:1-a.elapsed/2.2;p.set(d.land.x+(b.x-d.land.x)*q,landHeight(d.land.x,d.land.z)*(1-q)+.05*q,d.land.z+(b.z-d.land.z)*q);G.hero.rotation.y=b.yaw;
 if(a.elapsed>=2.2){if(a.phase==='boarding'){a.phase='piloting';a.elapsed=0}else{b.dock=d.id;b.speed=0;s().active=null;G.doorBusy=false;ownedDoor=false;status.hidden=true;reset();save();return}}status.textContent=a.phase.toUpperCase();return}
 const k=G.keys||{},input=modal?{throttle:0,steer:0}:override||{throttle:(gas||k.w||k[' '])?1:(reverse||k.s)?-1:0,steer:(k.a?1:0)-(k.d?1:0)};
 const obstacles=Object.values(s().vessels).filter(q=>q!==b&&q.water===b.water).map(q=>({...q,radius:1.4}));const ferry=G.ferry?.boat;if(ferry?.visible&&ferry.parent===G.scene)obstacles.push({x:ferry.position.x,z:ferry.position.z,radius:5.4});
 if(b.water==='coast')obstacles.push(...(G.recreationBoats?.obstacles()||[]));if(!G.paused)stepBoat(b,input,dt,wet,obstacles);const model=models.get(b.id);model.position.set(b.x,W+.24,b.z);model.rotation.y=b.yaw;p.set(b.x,.07,b.z);G.hero.rotation.y=b.yaw;status.textContent='BOAT · '+Math.round(Math.abs(b.speed)*3.6)+' km/h · '+(b.water==='lake'?'Lake Aster':'Coastal waters');
}
G.boats={docks,models,open,board,leave,tick,wet,get active(){return occupied()},get current(){return current()},safeSavePosition(){const a=active(),d=a&&boatDock(a.origin);return d?new T.Vector3(d.land.x,landHeight(d.land.x,d.land.z),d.land.z):null}};
for(const d of docks.values()){G.landmarks?.push({name:d.name,kind:'marina',x:d.land.x,z:d.land.z});G.addressBook?.push({id:d.id,name:d.name,address:d.name,district:d.water,kind:'marina',x:d.land.x,z:d.land.z})}
G.hooks.push(tick);
const recreation=createRecreationBoats(G,wet);G.hooks.push((dt,t)=>recreation.tick(dt,t));
