import * as T from './vendor/three.module.js';
import {LIGHT_MODES,SIGNAL_MODES,darkAt,lightProfile,resolveHeadlights,routeTurn,indicatorBits} from './city-vehicle-lights-core.js?v=316';
const live=c=>!!c?.g?.parent&&c.g.visible!==false&&!c.dead&&!c.sinking&&!c.sunk,dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const boxGeo=new T.BoxGeometry(1,1,1),material=(color,on=false)=>new T.MeshBasicMaterial({color,toneMapped:!on});
const mat={headOn:material('#fff5cf',true),headOff:material('#7a8890'),tailOn:material('#f13935',true),tailOff:material('#6c2528'),brake:material('#ff3733',true),turnOn:material('#ffc13d',true),turnOff:material('#805220')};
const MAX_VISUALS=24,VIEW_RANGE=64;
export function installVehicleLights(G){
 const states=new WeakMap(),attached=new Map();let time=0;const local=new T.Vector3(),matrix=new T.Matrix4(),bound=new T.Box3(),partBound=new T.Box3();
 function state(c){if(!c?.g)return null;let s=states.get(c);if(!s){s={mode:'auto',signalMode:'auto',indicator:'off',since:time,route:'off',routeUntil:0,manual:'off',manualUntil:0,profile:'automatic',headlights:false,left:false,right:false,braking:false,lastSpeed:0,unlitFor:0,reportAt:0};states.set(c,s);c.vehicleLightState=s}return s}
 function setHeadlights(c,mode){const s=state(c);if(!s||!LIGHT_MODES.includes(mode))return false;s.mode=mode;return true}
 function setTurnSignal(c,mode){const s=state(c);if(!s||!SIGNAL_MODES.includes(mode))return false;s.signalMode=mode;return true}
 function route(c,to,points=[],speed=10){const s=state(c);if(!s||!to)return 'off';const path=points?.length?[to,...points.filter(p=>p!==to)]:[to],side=routeTurn(c.g.position,c.g.rotation.y,path,Math.max(9,Math.min(22,8+Math.abs(speed)*.7)));if(side!=='off'){s.route=side;s.routeUntil=time+1.50}s.routedAt=time;return side}
 function add(g,name){const o=new T.Mesh(boxGeo,mat.headOff);o.name=name;o.userData.cityVehicleAddon=true;g.add(o);return o}
 function visual(c){let v=attached.get(c);if(v)return v;const g=new T.Group();g.name='Vehicle lighting assembly';g.userData.vehicleLighting=true;c.g.add(g);v={g,head:[add(g,'Left headlight'),add(g,'Right headlight')],tail:[add(g,'Left tail light'),add(g,'Right tail light')],left:[add(g,'Left front turn indicator'),add(g,'Left rear turn indicator')],right:[add(g,'Right front turn indicator'),add(g,'Right rear turn indicator')],skin:null};attached.set(c,v);place(c,v);return v}
 function place(c,v){const skin=c.g.userData.skin?.wrap||null;v.skin=skin;let width=c.size?.[0]??(c.kind?.bike?.72:2.05),length=c.size?.[2]??(c.kind?.bike?2.25:4.35),height=c.kind?.bike?1.05:c.service?1.12:c.kind?.name==='Sedan'?.85:.73;
  if(skin){c.g.updateWorldMatrix(true,true);matrix.copy(c.g.matrixWorld).invert();bound.makeEmpty();skin.traverse(o=>{if(!o.isMesh||!o.geometry)return;o.geometry.computeBoundingBox?.();if(!o.geometry.boundingBox)return;partBound.copy(o.geometry.boundingBox).applyMatrix4(localMatrix(matrix,o.matrixWorld));bound.union(partBound)});if(!bound.isEmpty()){const w=bound.max.x-bound.min.x,l=bound.max.z-bound.min.z;if(w>.4&&w<4)width=w;if(l>1&&l<8)length=l}}
  const bike=!!c.kind?.bike,hx=bike?0:width*.31,tx=bike?0:width*.36,ix=width*.44,z=length*.5+.018,front=height,rear=bike?.69:height,placeOne=(o,x,y,qz,w,h,d)=>{o.position.set(x,y,qz);o.scale.set(w,h,d)};
  for(const i of [0,1]){const k=i?-1:1;placeOne(v.head[i],k*hx,front,z,bike?.27:.29,bike?.25:.14,.065);placeOne(v.tail[i],k*tx,rear,-z,bike?.21:.27,.145,.065);const side=i?v.right:v.left;placeOne(side[0],k*ix,front+.012,z,bike?.095:.16,.13,.09);placeOne(side[1],k*ix,rear+.012,-z,bike?.095:.16,.13,.09)}
  v.hx=hx;v.front=front;v.length=length;v.bike=bike;
 }
 const localMatrix=(a,b)=>new T.Matrix4().multiplyMatrices(a,b);
 // Two fixed shadowless light sources for close actual vehicles; distant lamps
 // are emissive geometry. Do not spawn a dynamic light for every traffic car.
 const pools=Array.from({length:2},()=>{const light=new T.SpotLight('#fff0d2',0,34,.46,.62,2);light.castShadow=false;G.scene.add(light,light.target);return light});
 function syncMaterials(c,s){for(const m of c.cityHeadlightMaterials||[])m.emissiveIntensity=s.headlights?2.0:0;for(const m of c.cityTailLightMaterials||[])m.emissiveIntensity=s.braking?2.4:s.headlights?.85:0;}
 function paint(c,s,v){if(v.skin!==(c.g.userData.skin?.wrap||null))place(c,v);
  for(const [i,o] of v.head.entries()){o.visible=(!v.bike||i===0)&&!(c.cityHeadlightMaterials?.length);o.material=s.headlights?mat.headOn:mat.headOff}
  for(const [i,o] of v.tail.entries()){o.visible=(!v.bike||i===0)&&!(c.cityTailLightMaterials?.length);o.material=s.braking?mat.brake:s.headlights?mat.tailOn:mat.tailOff}
  for(const o of v.left)o.material=s.left?mat.turnOn:mat.turnOff;for(const o of v.right)o.material=s.right?mat.turnOn:mat.turnOff;
 }
 function witness(c){const p=c.g.position,see=q=>q&&dist(p,q)<24&&(G.dispatch?.canSee?.(q,p,24)??G.los?.(q,p));
  if((G.trafficPolice||[]).some(v=>v!==c&&live(v)&&v.init&&see(v.out&&v.driver?.parent?v.driver.position:v.g.position)))return true;
  if((G.police?.roster||[]).some(n=>n.g?.parent===G.scene&&n.g.visible!==false&&!n.down&&n.state!=='reserve'&&see(n.g.position)))return true;
  return (G.people||[]).some(n=>n.g?.parent===G.scene&&n.g.visible!==false&&!n.down&&!n.dead&&!n.cop&&!n.vehicle&&!n.angry&&n.rid!==c.driverRecord?.id&&dist(n.g.position,p)<15&&see(n.g.position));
 }
 function updateState(c,dt,focus){const s=state(c),driver=c===G.car||c===G.ride||!!c.driver&&!c.parked&&!c.out&&!c.driverDisabled,emergency=!!(c.service||c.preferredDriverId!=null||c.partnerDriver||G.car===c||c.taxi),profileId=c.driverRecord?.id??c.trafficId;if(s.profileId!==profileId){s.profileId=profileId;s.npcProfile=lightProfile(profileId)}const profile=emergency?'automatic':s.npcProfile;s.profile=profile;s.headlights=live(c)&&resolveHeadlights({clock:G.s.clock,driver,profile,mode:s.mode});
  const speed=Math.abs(c===G.car?(c.v||0):(c.roll||c.v||0)),steering=Number(c.st)||0;
  if(c===G.car&&G.rideApp?.trip?.c!==c&&speed>1.2&&Math.abs(steering)>.26){s.manual=steering>0?'left':'right';s.manualUntil=time+1.2}
  const automatic=time<s.routeUntil?s.route:time<s.manualUntil?s.manual:'off',indicator=s.signalMode==='auto'?automatic:s.signalMode;
  if(indicator!==s.indicator){s.indicator=indicator;s.since=time}Object.assign(s,indicatorBits(indicator,time-s.since));
  s.braking=driver&&speed<s.lastSpeed-.22&&s.lastSpeed>1.5;s.lastSpeed=speed;
  if(live(c)&&driver&&darkAt(G.s.clock)&&!s.headlights&&speed>1.8&&!G.isWater?.(c.g.position.x,c.g.position.z)){s.unlitFor+=dt;
   if(s.unlitFor>=2.7&&time>=s.reportAt&&dist(c.g.position,focus)<90){s.reportAt=time+3.5;if(witness(c)){const p=c.g.position;G.traffic?.incident?.('headlights-off',c,null,{position:{x:p.x,y:p.y,z:p.z},source:'observed',amount:35});s.reportAt=time+40}}
  }else{s.unlitFor=0}
  return s;
 }
 function tick(dt){if(!G.playing)return;dt=Math.max(0,Math.min(.3,Number(dt)||0));time+=dt;const focus=(G.car?.g||G.ride?.g||G.hero).position,all=[...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])],visible=[];
  for(const c of all){if(!c?.g)continue;const s=updateState(c,dt,focus);syncMaterials(c,s);if(live(c)&&dist(c.g.position,focus)<VIEW_RANGE)visible.push({c,s,d:dist(c.g.position,focus)})}
  visible.sort((a,b)=>(a.c===G.car||a.c===G.ride?-100:a.d)-(b.c===G.car||b.c===G.ride?-100:b.d));const context=!G.car&&!G.ride?G.interiorContext?.(focus):null;if(context&&!context.roof&&!context.glassView&&G.renderBudget?.exterior?.mode==='sealed')visible.length=0;const cap=Math.min(MAX_VISUALS,G.renderBudget?.pressure>=2?12:MAX_VISUALS),desired=new Set(visible.slice(0,cap).map(q=>q.c));for(const [c,v] of attached)if(!desired.has(c)){v.g.removeFromParent();attached.delete(c)}
  const glowing=[];for(const q of visible.slice(0,cap)){const v=visual(q.c);paint(q.c,q.s,v);if(q.s.headlights&&q.d<36)glowing.push({...q,v})}
  for(const [i,l] of pools.entries()){const item=glowing[i];if(!item){l.intensity=0;continue}const {c,v}=item,p=c.g.position,yaw=c.g.rotation.y;local.set(0,v.front,v.length*.5);c.g.localToWorld(local);l.position.copy(local);const x=p.x+Math.sin(yaw)*19,z=p.z+Math.cos(yaw)*19;l.target.position.set(x,(G.landHeight?.(x,z)??p.y)+.16,z);l.intensity=95}
 }
 const api={state,setHeadlights,setTurnSignal,route,tick,isNight:()=>darkAt(G.s.clock),get visualCount(){return attached.size},get lightPool(){return pools.slice()},snapshot:c=>{const s=state(c);return s?{mode:s.mode,profile:s.profile,headlights:s.headlights,indicator:s.indicator,left:s.left,right:s.right,braking:s.braking,signalMode:s.signalMode}:null}};
 G.vehicleLights=api;G.hooks.push(tick);return api;
}
