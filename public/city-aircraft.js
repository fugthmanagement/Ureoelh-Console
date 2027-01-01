import * as T from './vendor/three.module.js';
import {makeArcadeFlight,stepArcadeFlight,planeKinds} from './city-aircraft-core.js?v=325';
export function installAircraft(G,{say,save}){
 if(G.aircraft)return G.aircraft;
 const rows=[],inputs={throttle:false,brake:false,pitchUp:false,pitchDown:false},view=new T.Vector3(),cameraTarget=new T.Vector3();let active=null,lastWorld=G.s;
 const blocked=()=>!G.playing||G.paused||G.pauseOverlayOpen||G.onlinePanelOpen||G.cinematicInputLocked?.()||G.wheelOpen||G.phoneOpen||G.minigameActive||G.heroDown||document.getElementById('panel')?.hidden===false;
 const reset=()=>{for(const k of Object.keys(inputs))inputs[k]=false};
 function register(g,{kind='passenger',label='',available=()=>true,staticPlane=false}={}){
  let found=rows.find(r=>r.g===g);if(found)return found;const r={g,kind,label:label||planeKinds[kind]?.label||'Aircraft',available,staticPlane,managed:false,origin:null,state:null};g.userData.pilotable=true;rows.push(r);return r;
 }
 const connected=g=>{for(let p=g;p;p=p.parent){if(!p.visible)return false;if(p===G.scene)return true}return false};
 const near=r=>connected(r.g)&&(r.managed||r.available())&&Math.hypot(r.g.position.x-G.hero.position.x,r.g.position.z-G.hero.position.z)<(r.kind==='light'?5.3:7.5)&&Math.abs(r.g.position.y-G.hero.position.y)<2.5;
 const surface=(x,z)=>G.isWater?.(x,z)?Math.max(-.5,G.waterSurface||-.5):G.landHeight?.(x,z)||0;
 const valid=(x,z)=>G.isOutside?.(x,z)&&!G.isWater?.(x,z)&&!G.blocked?.(x,z,.5,surface(x,z));
 function exitSpot(r){const q=r.state||r.g.position,yaw=r.state?.yaw??r.g.rotation.y;for(const side of [-1,1])for(const d of [3.5,5,7,9]){const x=q.x+Math.cos(yaw)*d*side,z=q.z-Math.sin(yaw)*d*side;if(valid(x,z))return{x,y:surface(x,z),z}}return null}
 function enter(r){if(active||G.car||G.ride||G.boats?.active||G.ferry?.tripActive||G.airport?.tripActive||G.doorBusy||blocked()||!rows.includes(r)||!near(r))return false;
  G.resetMovement?.();reset();G.clearNPCSelection?.();G.aiming=false;const p=r.g.position.clone();r.origin??={x:p.x,y:p.y,z:p.z,yaw:r.g.rotation.y};if(r.g.parent!==G.scene){r.g.updateWorldMatrix(true,false);r.g.getWorldPosition(p);G.scene.attach(r.g)}r.managed=true;r.state=makeArcadeFlight(p,r.g.rotation.y,r.kind,surface(p.x,p.z));active=r;G.hero.visible=false;G.hero.position.set(p.x,p.y,p.z);G.hero.rotation.y=r.g.rotation.y;G.doorBusy=true;G.action=null;G.sideAction=null;G.aircraftAction=null;say('Aircraft · hold Throttle, steer, then hold Nose up when moving fast. Land and stop to exit.',5);return true
 }
 function leave(force=false,silent=false){if(!active)return false;const r=active,q=r.state;if(!force&&(q.airborne||q.speed>2.1)){if(!silent)say('Land and stop the aircraft before exiting.',2);return false}let point=exitSpot(r);if(force&&(!point||q.airborne)){point=q.lastLand||r.origin||G.s.lastOutside}if(!point&&!force){if(!silent)say('Move the aircraft to a clear landing area first.',2);return false}
  point??=G.s.lastOutside||{x:-88,z:97};active=null;q.speed=0;q.pitch=0;q.bank=0;if(force&&q.airborne){q.airborne=false;const a=q.lastLand||r.origin;Object.assign(q,{x:a.x,y:surface(a.x,a.z),z:a.z})}r.g.position.set(q.x,q.y,q.z);r.g.rotation.set(0,q.yaw,0);G.hero.position.set(point.x,point.y??surface(point.x,point.z),point.z);G.hero.rotation.y=q.yaw;G.hero.visible=true;G.doorBusy=false;G.resetMovement?.();reset();save?.();if(!silent)say('Aircraft parked.',2);return true
 }
 function resetWorld(){if(active){active=null;G.hero.visible=true;G.doorBusy=false}for(const r of rows)if(r.managed&&r.origin){r.g.position.set(r.origin.x,r.origin.y,r.origin.z);r.g.rotation.set(0,r.origin.yaw,0);r.managed=false;r.origin=r.state=null}reset()}
 // Hook runs after scheduled airport movement and before the final controls hook.
 function tick(dt){G.aircraftAction=null;if(lastWorld!==G.s){lastWorld=G.s;resetWorld()}if(active){if(G.heroDown){leave(true,true);return}if(blocked()){reset();return}G.doorBusy=true;const r=active,q=r.state,keys=G.keys||{};const before=q.airborne;
   stepArcadeFlight(q,{throttle:inputs.throttle||keys.w,brake:inputs.brake||keys.s,turn:(keys.d?1:0)-(keys.a?1:0),pitch:(inputs.pitchUp||keys.arrowup?1:0)-(inputs.pitchDown||keys.arrowdown?1:0)},dt,{surface,water:(x,z)=>G.isWater?.(x,z)||!G.isOutside?.(x,z),blocked:(x,z,rad)=>G.blocked?.(x,z,rad,surface(x,z)),obstacleHeight:(x,z)=>Math.max(8,...(G.buildings||[]).filter(b=>Math.abs(x-b.x)<(b.w||1)/2+2&&Math.abs(z-b.z)<(b.d||1)/2+2).map(b=>Number(b.h)||8)),bounds:G.mapBounds});
   r.g.visible=true;r.g.position.set(q.x,q.y,q.z);r.g.rotation.set(-q.pitch,q.yaw,q.bank,'YXZ');r.g.userData.prop&&(r.g.userData.prop.rotation.z+=dt*(5+q.speed));G.hero.position.copy(r.g.position);G.hero.rotation.y=q.yaw;G.hero.visible=false;G.action=null;G.sideAction=null;G.aircraftAction=null;
   if(!before&&q.airborne)G.cityAudio?.sfx?.('plane-takeoff','',r.g.position);return;
  }
  if(blocked()||G.car||G.ride||G.boats?.active||G.ferry?.tripActive||G.airport?.tripActive||G.doorBusy)return;const candidate=rows.filter(near).sort((a,b)=>a.g.position.distanceTo(G.hero.position)-b.g.position.distanceTo(G.hero.position))[0];if(candidate)G.aircraftAction={label:'Fly '+candidate.label,run:()=>enter(candidate)};
 }
 G.aircraft={rows,inputs,reset,register,enter,leave:()=>leave(),forceExit:({silent=true}={})=>leave(true,silent),owns:g=>rows.some(r=>r.g===g&&r.managed),tick,get active(){return active},get state(){return active?.state||null},get audioState(){return active?{active:active.state.speed>.5,airborne:active.state.airborne,position:active.g.position}:null},safeSavePosition(){if(!active)return null;const p=active.state.lastLand||active.origin;return new T.Vector3(p.x,surface(p.x,p.z),p.z)},cameraView(dt){if(!active)return false;const q=active.state,d=active.kind==='light'?11:16;view.set(q.x-Math.sin(q.yaw)*d,q.y+5.0,q.z-Math.cos(q.yaw)*d);cameraTarget.set(q.x,q.y+1.1,q.z);if(G.camera.position.distanceTo(view)>80)G.camera.position.copy(view);else G.camera.position.lerp(view,1-Math.exp(-dt*5));G.camera.lookAt(cameraTarget);return true}};
 // Registered last by airport installer; controls read this after all scene hooks.
 return G.aircraft
}
