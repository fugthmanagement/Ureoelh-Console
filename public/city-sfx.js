// Locally bundled CC0 field recordings and designed game effects.
// Music lives in city-audio's separate explicit smartphone player.
import {activeSiren} from './city-siren-core.js?v=313';
const BASE='./audio/maverick-sfx/';
export const SFX_FILES=Object.freeze({'car-idle':['engine',true],'car-rev':['engine',true],motorbike:['engine',true],tyre:['engine',false],traffic:['ambient',true],'plane-engine':['engine',true],'plane-takeoff':['engine',false],'game-shot':['action',false],door:['action',false],footstep:['action',false],horn:['engine',false],siren:['ambient',true],'siren-wail':['ambient',true],'siren-urgent':['ambient',true],'bee-buzz':['ambient',true]});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function distanceGain(listener,source,range,min=1){if(!valid(listener)||!valid(source)||!Number.isFinite(range)||range<=0)return 0;const d=Math.hypot(listener.x-source.x,(listener.y||0)-(source.y||0),listener.z-source.z);return d>=range?0:(1-clamp((d-min)/Math.max(1,range-min),0,1))**2}
export function categoryLevel(settings,category){const key={engine:'vehicleSfx',ambient:'ambientSfx',action:'actionSfx'}[category],fallback={engine:80,ambient:55,action:85}[category]??100,value=Number(settings?.[key]);return settings?.sfxEnabled===false?0:clamp((Number.isFinite(value)?value:fallback)/100,0,1)}
export function nearestAudible(listener,vehicles,range,predicate=()=>true){let best=null,d0=range;for(const c of vehicles){if(!c?.g?.parent||!c.g.visible||c.dead||c.sunk||c.sinking||!predicate(c)||!valid(c.g.position))continue;const d=Math.hypot(listener.x-c.g.position.x,(listener.y||0)-(c.g.position.y||0),listener.z-c.g.position.z);if(d<d0){best=c;d0=d}}return best}
const speed=c=>Math.max(Math.abs(Number(c?.v)||0),Math.abs(Number(c?.roll)||0));
const moving=c=>speed(c)>.5;
export function worldSoundPlan(G){
 const owner=G.car||G.ride,listener=(owner?.g||G.hero)?.position;if(!valid(listener))return[];const plan=[],cars=[...new Set([...(G.cars||[]),...(G.police?.cruisers||[]),...(G.emergencyServices?.vehicles||[])])],outdoor=!G.cityLandmarks?.inside&&!G.habitat?.inside&&!G.habitatFloors?.active;
 const engine=c=>c===owner||!!c.driver&&!c.parked&&moving(c);
 const car=owner&&!owner.kind?.bike&&!owner.dead?owner:nearestAudible(listener,cars,52,c=>!c.kind?.bike&&engine(c));
 const bike=owner?.kind?.bike&&!owner.dead?owner:nearestAudible(listener,cars,55,c=>!!c.kind?.bike&&engine(c));
 if(car){const a=car===owner ? .21:distanceGain(listener,car.g.position,52)*.13,rate=.88+clamp(speed(car)/34,0,1)*.40;plan.push({key:'car-low',file:'car-idle',gain:a*(1-.48*clamp(speed(car)/15,0,1)),rate});if(speed(car)>2)plan.push({key:'car-rev',file:'car-rev',gain:a*clamp(speed(car)/18,0,1)*.60,rate:.88+clamp(speed(car)/27,0,1)*.44})}
 if(bike)plan.push({key:'motorbike',file:'motorbike',gain:(bike===owner ? .21:distanceGain(listener,bike.g.position,55)*.15),rate:.85+clamp(speed(bike)/30,0,1)*.43});
 const nearby=cars.filter(c=>c!==owner&&c.g?.parent&&c.g.visible&&!c.dead&&moving(c)&&distanceGain(listener,c.g.position,105)>0).length;
 if(outdoor&&nearby>0)plan.push({key:'traffic',file:'traffic',gain:Math.min(.12,nearby*.018)*(owner ? .52:1),rate:1});
 const siren=nearestAudible(listener,cars,120,c=>!!activeSiren(c));
 if(siren)plan.unshift({key:'siren',file:activeSiren(siren).mode==='urgent'?'siren-urgent':'siren-wail',gain:.16*distanceGain(listener,siren.g.position,120)*(outdoor?1:.55),rate:1});
 const buzz=G.wildlife?.buzzSource;if(outdoor&&valid(buzz))plan.push({key:'bee-buzz',file:'bee-buzz',gain:.13*distanceGain(listener,buzz,12),rate:1});
 const plane=G.airport?.audioState;if(plane?.active&&valid(plane.position)){const a=distanceGain(listener,plane.position,175);if(a>.003)plan.push({key:'plane',file:'plane-engine',gain:.17*a*(outdoor?1:.6),rate:plane.airborne?1.04:.90})}
 return plan
}
export function createWorldSfx({context,bus,settings,gameActive,listener}){
 const buffers=new Map(),pending=new Map(),failed=new Set(),loops=new Map(),voices=new Set(),counts={requests:0,decoded:0,played:0,dropped:0};
 let ready=false,preloading=false;
 function fetchFile(id){if(!SFX_FILES[id]||failed.has(id))return Promise.resolve(null);if(buffers.has(id))return Promise.resolve(buffers.get(id));if(pending.has(id))return pending.get(id);
  const c=context();if(!c)return Promise.resolve(null);counts.requests++;const q=fetch(BASE+id+'.mp3').then(r=>{if(!r.ok)throw Error('missing sound');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(a=>{buffers.set(id,a);counts.decoded++;return a}).catch(()=>{failed.add(id);return null}).finally(()=>pending.delete(id));pending.set(id,q);return q
 }
 function unlock(){ready=true;if(preloading||!context())return;preloading=true;const ids=Object.keys(SFX_FILES);(async()=>{for(let i=0;i<ids.length;i+=3)await Promise.all(ids.slice(i,i+3).map(fetchFile))})()}
 function gain(id,n){return clamp(n*categoryLevel(settings(),SFX_FILES[id]?.[0]),0,.28)}
 function playing(){return ready&&gameActive()&&context()?.state==='running'&&settings()?.sfxEnabled!==false}
 function remove(v){if(!v)return;try{v.source.stop()}catch{}try{v.source.disconnect();v.node.disconnect()}catch{}}
 function stopAll(){for(const v of loops.values())remove(v);loops.clear();for(const v of voices)remove(v);voices.clear()}
 function loop(key,id,n,rate){const c=context();if(!playing()||!SFX_FILES[id]||!SFX_FILES[id][1])return;const g=gain(id,n);if(g<=.0005)return;let v=loops.get(key);
  if(v?.id!==id){if(v){remove(v);loops.delete(key)}const a=buffers.get(id);if(!a){fetchFile(id);return}if(loops.size>=6)return;const source=c.createBufferSource(),node=c.createGain();source.buffer=a;source.loop=true;source.connect(node);node.connect(bus());node.gain.value=0;source.start();v={id,source,node};loops.set(key,v)}
  v.node.gain.setTargetAtTime(g,c.currentTime,.09);v.source.playbackRate.setTargetAtTime(clamp(rate||1,.70,1.55),c.currentTime,.08)
 }
 function update(plan){if(!playing()){if(loops.size||voices.size)stopAll();return}const keys=new Set();for(const p of plan.slice(0,6)){if(gain(p.file,p.gain)>.0005){keys.add(p.key);loop(p.key,p.file,p.gain,p.rate)}}for(const [k,v] of loops)if(!keys.has(k)){remove(v);loops.delete(k)}}
 function oneShot(id,{position=null,range=65,level=.16,rate=1}={}){if(!playing()||!SFX_FILES[id]||SFX_FILES[id][1])return false;const d=position?distanceGain(listener(),position,range):1,a=gain(id,level*d);if(a<=.001||voices.size>=8){counts.dropped++;return true}const c=context(),b=buffers.get(id);if(!b){fetchFile(id);return false}const source=c.createBufferSource(),node=c.createGain();source.buffer=b;source.playbackRate.value=clamp(rate,.85,1.15);node.gain.value=a;source.connect(node);node.connect(bus());const v={id,source,node};voices.add(v);source.onended=()=>{voices.delete(v);try{source.disconnect();node.disconnect()}catch{}};source.start();counts.played++;return true}
 return {unlock,update,oneShot,stopAll,has:id=>buffers.has(id),stats:()=>({...counts,loops:[...loops].map(([key,v])=>({key,file:v.id,gain:v.node.gain.value})),voiceCount:voices.size,ready,failed:[...failed]})}
}
