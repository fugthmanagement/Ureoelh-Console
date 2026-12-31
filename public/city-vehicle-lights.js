import * as T from './vendor/three.module.js';
import {LIGHT_MODES,SIGNAL_MODES,darkAt,lightProfile,resolveHeadlights,routeTurn,indicatorBits} from './city-vehicle-lights-core.js?v=320';
const live=c=>!!c?.g?.parent&&c.g.visible!==false&&!c.dead&&!c.sinking&&!c.sunk,dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const boxGeo=new T.BoxGeometry(1,1,1),material=(color,on=false)=>new T.MeshBasicMaterial({color,toneMapped:!on});
const mat={headOn:material('#fff5cf',true),headOff:material('#7a8890'),tailOn:material('#f13935',true),tailOff:material('#6c2528'),brake:material('#ff3733',true),turnOn:material('#ffc13d',true),turnOff:material('#805220')};
const MAX_VISUALS=24,VIEW_RANGE=64;
export function installVehicleLights(G){
 const states=new WeakMap(),attached=new Map();let time=0;const local=new T.Vector3(),matrix=new T.Matrix4(),bound=new T.Box3(),partBound=new T.Box3(),ray=new T.Raycaster(),mountCache=new WeakMap();
 function state(c){if(!c?.g)return null;let s=states.get(c);if(!s){s={mode:'auto',signalMode:'auto',indicator:'off',since:time,route:'off',routeUntil:0,manual:'off',manualUntil:0,profile:'automatic',headlights:false,left:false,right:false,braking:false,lastSpeed:0,unlitFor:0,reportAt:0};states.set(c,s);c.vehicleLightState=s}return s}
 function setHeadlights(c,mode){const s=state(c);if(!s||!LIGHT_MODES.includes(mode))return false;s.mode=mode;return true}
 function setTurnSignal(c,mode){const s=state(c);if(!s||!SIGNAL_MODES.includes(mode))return false;s.signalMode=mode;return true}
 function route(c,to,points=[],speed=10){const s=state(c);if(!s||!to)return 'off';const path=points?.length?[to,...points.filter(p=>p!==to)]:[to],side=routeTurn(c.g.position,c.g.rotation.y,path,Math.max(9,Math.min(22,8+Math.abs(speed)*.7)));if(side!=='off'){s.route=side;s.routeUntil=time+1.50}s.routedAt=time;return side}
 function add(g,name){const o=new T.Mesh(boxGeo,mat.headOff);o.name=name;o.userData.cityVehicleAddon=true;g.add(o);return o}
 function visual(c){let v=attached.get(c);if(v)return v;const g=new T.Group();g.name='Vehicle lighting assembly';g.userData.vehicleLighting=true;c.g.add(g);v={g,head:[add(g,'Left headlight'),add(g,'Right headlight')],tail:[add(g,'Left tail light'),add(g,'Right tail light')],left:[add(g,'Left front turn indicator'),add(g,'Left rear turn indicator')],right:[add(g,'Right front turn indicator'),add(g,'Right rear turn indicator')],skin:null};attached.set(c,v);place(c,v);return v}
 // Resolve visible geometry in the vehicle's own frame. GLB dimensions can
 // be asymmetric and motorcycle wheels/handlebars do not share bumper bounds.
 // Ray-surface mounts prevent indicators floating beyond the physical skin.
 function surfaceMount(c,skin,side,front,role,bbox,meshes,lamps){
  const bike=!!c.kind?.bike,d=bbox.getSize(new T.Vector3()),center=bbox.getCenter(new T.Vector3()),lampBox=front?lamps.head:lamps.tail,hasLamp=!lampBox.isEmpty(),lampCenter=hasLamp?lampBox.getCenter(new T.Vector3()):null;
  const y=lampCenter?.y??(bbox.min.y+d.y*(bike?(front?.65:.48):.47)),s=front?1:-1,baseX=center.x+side*d.x*(role==='turn'?(bike?.28:.39):(bike?.04:.29));
  const tests=[];const add=(x,h)=>tests.push([x,h]);add(baseX,y);add(center.x+side*d.x*(bike?.20:.34),y);add(center.x+side*d.x*(bike?.14:.28),y);
  for(const dy of [d.y*.08,-d.y*.08,d.y*.16,-d.y*.16]){add(baseX,y+dy);add(center.x+side*d.x*(bike?.18:.31),y+dy)}
  const origin=new T.Vector3(),dir=new T.Vector3(),q=new T.Vector3();c.g.updateWorldMatrix(true,true);const frontZ=front?bbox.max.z+1:bbox.min.z-1;
  for(const [x,h] of tests){if(h<bbox.min.y+.10||h>bbox.max.y-.03)continue;origin.set(x,h,frontZ);c.g.localToWorld(origin);dir.set(0,0,-s).transformDirection(c.g.matrixWorld);ray.set(origin,dir);ray.near=0;ray.far=d.z+2.5;const hits=ray.intersectObjects(meshes,false);if(!hits.length)continue;q.copy(hits[0].point);c.g.worldToLocal(q);
   if(Math.abs(q.z-center.z)<d.z*(bike?.13:.22)||Math.sign(q.z-center.z)!==s)continue;
   return {x:q.x,y:q.y,z:q.z+s*.015,surface:{x:q.x,y:q.y,z:q.z},rotation:0,source:'skin',valid:true}
  }
  // A narrow bike fender may offer only a side-facing mount. Sample from
  // the actual outer panel toward the chassis near the attachment height.
  if(bike&&role==='turn'){const z=center.z+s*d.z*.26;for(const h of [y,y-d.y*.10,y+d.y*.10]){origin.set(side>0?bbox.max.x+1:bbox.min.x-1,h,z);c.g.localToWorld(origin);dir.set(-side,0,0).transformDirection(c.g.matrixWorld);ray.set(origin,dir);ray.far=d.x+2.5;let hit=ray.intersectObjects(meshes,false)[0];if(!hit)continue;q.copy(hit.point);c.g.worldToLocal(q);return {x:q.x+side*.015,y:q.y,z:q.z,surface:{x:q.x,y:q.y,z:q.z},rotation:side*Math.PI/2,source:'skin-side',valid:true}}}
  return {x:0,y:0,z:0,valid:false,source:'hidden'}
 }
 function primitiveAnchor(c,role,side,front){const bike=!!c.kind?.bike,s=front?1:-1;if(bike){const x=role==='turn'?side*(front?.28:.125):0,y=role==='turn'?(front?.86:.72):(front?.83:.72),z=front?(role==='turn'?.466:.766):-.766;return {x,y,z,rotation:0,surface:{x,y,z:z-s*.015},source:'primitive',valid:true}}
  const width=c.size?.[0]||2,length=c.size?.[2]||4.2,height=c.size?.[1]||1.15,low=c.kind?.name==='Sedan'?0:-.12,x=side*width*(role==='turn'?.42:role==='head'?.325:.34),y=c.service?Math.min(1.12,height*.65):.85+low,z=s*(length*.5+.016);return {x,y,z,rotation:0,surface:{x,y,z:z-s*.015},source:'primitive',valid:true}}
 function mounts(c,skin){const prior=skin&&mountCache.get(skin);if(prior)return prior;const entries={head:[],tail:[],left:[],right:[]};
  if(skin){c.g.updateWorldMatrix(true,true);matrix.copy(c.g.matrixWorld).invert();bound.makeEmpty();const meshes=[],lamps={head:new T.Box3(),tail:new T.Box3()};skin.traverse(o=>{if(!o.isMesh||!o.geometry)return;o.geometry.computeBoundingBox?.();if(!o.geometry.boundingBox)return;partBound.copy(o.geometry.boundingBox).applyMatrix4(localMatrix(matrix,o.matrixWorld));bound.union(partBound);const tag=(o.name+' '+(Array.isArray(o.material)?o.material:o.material?[o.material]:[]).map(m=>m.name||'').join(' ')).toLowerCase();if(/wheel|tire|tyre|rubber|rim/.test(tag))return;meshes.push(o);if(/head.?light|headlamp/.test(tag))lamps.head.union(partBound);if(/tail.?light|brake.?light|rear.?lamp/.test(tag))lamps.tail.union(partBound)});
   if(meshes.length&&!bound.isEmpty()){for(const [i,side] of [1,-1].entries()){entries.head.push(surfaceMount(c,skin,side,true,'head',bound,meshes,lamps));entries.tail.push(surfaceMount(c,skin,side,false,'tail',bound,meshes,lamps));entries[i?'right':'left'].push(surfaceMount(c,skin,side,true,'turn',bound,meshes,lamps),surfaceMount(c,skin,side,false,'turn',bound,meshes,lamps))}}
  }
  if(!entries.head.length)for(const [i,side] of [1,-1].entries()){entries.head.push(primitiveAnchor(c,'head',side,true));entries.tail.push(primitiveAnchor(c,'tail',side,false));entries[i?'right':'left'].push(primitiveAnchor(c,'turn',side,true),primitiveAnchor(c,'turn',side,false))}
  const result={entries};if(skin)mountCache.set(skin,result);return result
 }
 function place(c,v){const skin=c.g.userData.skin?.wrap||null;v.skin=skin;const {entries}=mounts(c,skin),bike=!!c.kind?.bike;
  for(const key of ['head','tail','left','right'])for(const [i,o] of v[key].entries()){const q=entries[key][i];o.userData.mountSource=q.source;o.userData.validMount=!!q.valid;o.userData.mountSurface=q.surface||null;o.position.set(q.x,q.y,q.z);o.rotation.y=q.rotation||0;const turn=key==='left'||key==='right';o.scale.set(turn?(bike?.09:.125):bike?.20:.27,turn?(bike?.075:.10):.13,.03);o.visible=!!q.valid}
  const h=entries.head.filter(q=>q.valid);v.hx=0;v.front=h[0]?.y||.85;v.length=Math.abs(h[0]?.z||2.1)*2;v.bike=bike;v.beamOrigin=new T.Vector3(h.length?h.reduce((a,q)=>a+q.x,0)/h.length:0,v.front,h.length?h.reduce((a,q)=>a+q.z,0)/h.length:v.length*.5)
 }
 const localMatrix=(a,b)=>new T.Matrix4().multiplyMatrices(a,b);
 // Two fixed shadowless light sources for close actual vehicles; distant lamps
 // are emissive geometry. Do not spawn a dynamic light for every traffic car.
 const pools=Array.from({length:2},()=>{const light=new T.SpotLight('#fff0d2',0,34,.46,.62,2);light.castShadow=false;G.scene.add(light,light.target);return light});
 function syncMaterials(c,s){for(const m of c.cityHeadlightMaterials||[])m.emissiveIntensity=s.headlights?2.0:0;for(const m of c.cityTailLightMaterials||[])m.emissiveIntensity=s.braking?2.4:s.headlights?.85:0;}
 function paint(c,s,v){if(v.skin!==(c.g.userData.skin?.wrap||null))place(c,v);
  for(const [i,o] of v.head.entries()){o.visible=o.userData.validMount&&(!v.bike||i===0)&&!(c.cityHeadlightMaterials?.length);o.material=s.headlights?mat.headOn:mat.headOff}
  for(const [i,o] of v.tail.entries()){o.visible=o.userData.validMount&&(!v.bike||i===0)&&!(c.cityTailLightMaterials?.length);o.material=s.braking?mat.brake:s.headlights?mat.tailOn:mat.tailOff}
  for(const o of v.left){o.visible=o.userData.validMount;o.material=s.left?mat.turnOn:mat.turnOff}for(const o of v.right){o.visible=o.userData.validMount;o.material=s.right?mat.turnOn:mat.turnOff}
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
  for(const [i,l] of pools.entries()){const item=glowing[i];if(!item){l.intensity=0;continue}const {c,v}=item,p=c.g.position,yaw=c.g.rotation.y;local.copy(v.beamOrigin);c.g.localToWorld(local);l.position.copy(local);const x=p.x+Math.sin(yaw)*19,z=p.z+Math.cos(yaw)*19;l.target.position.set(x,(G.landHeight?.(x,z)??p.y)+.16,z);l.intensity=95}
 }
 const api={state,setHeadlights,setTurnSignal,route,tick,isNight:()=>darkAt(G.s.clock),get visualCount(){return attached.size},get lightPool(){return pools.slice()},snapshot:c=>{const s=state(c);return s?{mode:s.mode,profile:s.profile,headlights:s.headlights,indicator:s.indicator,left:s.left,right:s.right,braking:s.braking,signalMode:s.signalMode}:null}};
 G.vehicleLights=api;G.hooks.push(tick);return api;
}
