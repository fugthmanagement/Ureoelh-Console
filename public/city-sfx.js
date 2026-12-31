// Locally bundled CC0 field recordings and designed game effects.
// Music lives in city-audio's separate explicit smartphone player.
import {activeSiren} from './city-siren-core.js?v=314';
const BASE='./audio/maverick-sfx/';
export const SFX_FILES=Object.freeze({'car-idle':['engine',true],'car-rev':['engine',true],motorbike:['engine',true],tyre:['engine',false],traffic:['ambient',true],'plane-engine':['engine',true],'plane-takeoff':['engine',false],'game-shot':['action',false],door:['action',false],footstep:['action',false],horn:['engine',false],siren:['ambient',true],'siren-wail':['ambient',true],'siren-urgent':['ambient',true],'bee-buzz':['ambient',true],'lowrider-idle':['engine',true],'lowrider-load':['engine',true],'sport-idle':['engine',true],'sport-load':['engine',true],'utility-idle':['engine',true],'utility-load':['engine',true],'motorbike-idle':['engine',true],'motorbike-load':['engine',true],'boat-idle':['engine',true],'boat-load':['engine',true],'utility-reverse':['engine',true]});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function distanceGain(listener,source,range,min=1){if(!valid(listener)||!valid(source)||!Number.isFinite(range)||range<=0)return 0;const d=Math.hypot(listener.x-source.x,(listener.y||0)-(source.y||0),listener.z-source.z);return d>=range?0:(1-clamp((d-min)/Math.max(1,range-min),0,1))**2}
export function categoryLevel(settings,category){const key={engine:'vehicleSfx',ambient:'ambientSfx',action:'actionSfx'}[category],fallback={engine:80,ambient:55,action:85}[category]??100,value=Number(settings?.[key]);return settings?.sfxEnabled===false?0:clamp((Number.isFinite(value)?value:fallback)/100,0,1)}
export function nearestAudible(listener,vehicles,range,predicate=()=>true){let best=null,d0=range;for(const c of vehicles){if(!c?.g?.parent||!c.g.visible||c.dead||c.sunk||c.sinking||!predicate(c)||!valid(c.g.position))continue;const d=Math.hypot(listener.x-c.g.position.x,(listener.y||0)-(c.g.position.y||0),listener.z-c.g.position.z);if(d<d0){best=c;d0=d}}return best}
const speed=c=>Math.max(Math.abs(Number(c?.v)||0),Math.abs(Number(c?.roll)||0));
const moving=c=>speed(c)>.5;
const ENGINE_PROFILES=Object.freeze({sedan:['car-idle','car-rev',22],lowrider:['lowrider-idle','lowrider-load',21],sport:['sport-idle','sport-load',32],utility:['utility-idle','utility-load',16],motorbike:['motorbike-idle','motorbike-load',30],boat:['boat-idle','boat-load',20]});
// Modded cars can supply an explicit engine class and backing-alert equipment flag.
export function engineClass(c){const hint=c?.engineClass||c?.kind?.engineClass;if(ENGINE_PROFILES[hint])return hint;const n=String(c?.kind?.name||'').toLowerCase();if(c?.kind?.bike||/motorcycle|motorbike|scooter/.test(n))return 'motorbike';if(/boat|runabout|watercraft/.test(n))return 'boat';if(c?.service||/truck|bus|diesel|utility|fire engine|ambulance|cargo van|tractor|heavy/.test(n))return 'utility';if(/lowrider|muscle|v8|classic/.test(n))return 'lowrider';if(/sports? car|sport|super|coupe|racer/.test(n))return 'sport';return 'sedan'}
export function backingAlert(c){const enabled=c?.reverseAlarm??c?.kind?.reverseAlarm??(c?.service==='Fire'||/truck|bus|utility|fire engine|refuse|forklift|construction|tractor/i.test(String(c?.kind?.name||'')));return !!enabled&&(Number(c?.v)<-.35||Number(c?.roll)<-.35||c?.reversing===true)}
const activeVehicle=c=>!!c?.g?.parent&&c.g.visible!==false&&!c.dead&&!c.sunk&&!c.sinking&&c.engineOff!==true;
const spatialPan=(G,listener,position)=>{const d=Math.hypot(position.x-listener.x,position.z-listener.z),m=G.camera?.matrixWorld?.elements;if(!m||d<.5)return 0;return clamp(((position.x-listener.x)*m[0]+(position.z-listener.z)*m[2])/d*.78,-.82,.82)};
const nearLoad=new WeakMap();
function enginePlan(c,level,pan=0,full=true){const profile=ENGINE_PROFILES[engineClass(c)],v=speed(c),max=Math.max(6,Number(c.kind?.max)||profile[2]),ratio=clamp(v/max,0,1),throttle=clamp(Math.abs(Number(c.engineThrottle)||0),0,1),load=clamp(ratio*.86+throttle*.58,0,1),gear=ratio<.08?0:((ratio*4)%1),idleRate=.86+ratio*.32+throttle*.10,revRate=.83+ratio*.43+gear*.12+throttle*.12;
 const id=full?'owner':'nearby',result=[];
 if(full){result.push({key:id+'-idle',file:profile[0],gain:level*(1-.68*load),rate:idleRate,pan});if(load>.06)result.push({key:id+'-load',file:profile[1],gain:level*.74*load,rate:revRate,pan})}
 else{const rev=load>(nearLoad.get(c)?.24:.36);nearLoad.set(c,rev);result.push({key:id, file:rev?profile[1]:profile[0],gain:level*(rev?.8:1),rate:rev?revRate:idleRate,pan})}return result}
export function worldSoundPlan(G){
 const boat=G.boats?.active&&G.boats?.current,owner=G.car||G.ride,listener=(owner?.g||G.hero)?.position;if(!valid(listener))return[];const plan=[],cars=[...new Set([...(G.cars||[]),...(G.police?.cruisers||[]),...(G.emergencyServices?.vehicles||[])])],outdoor=!G.cityLandmarks?.inside&&!G.habitat?.inside&&!G.habitatFloors?.active;
 const engine=c=>activeVehicle(c)&&(c===owner||!!c.driver&&!c.parked&&!c.out),pan=c=>spatialPan(G,listener,c.g.position),mask=outdoor?1:.42;
 const siren=nearestAudible(listener,cars,120,c=>!!activeSiren(c));if(siren)plan.push({key:'siren',file:activeSiren(siren).mode==='urgent'?'siren-urgent':'siren-wail',gain:.16*distanceGain(listener,siren.g.position,120)*(outdoor?1:.55),rate:1,pan:pan(siren)});
 const reverse=nearestAudible(listener,cars,40,c=>activeVehicle(c)&&backingAlert(c));if(reverse)plan.push({key:'utility-reverse',file:'utility-reverse',gain:.10*distanceGain(listener,reverse.g.position,40)*mask,rate:1,pan:pan(reverse)});
 if(owner&&engine(owner))plan.push(...enginePlan(owner,.22,0,true));else if(boat)plan.push(...enginePlan({kind:{name:'Boat'},v:boat.speed,engineThrottle:boat.engineThrottle},.19,0,true));
 const nearCars=cars.filter(c=>c!==owner&&engine(c)&&distanceGain(listener,c.g.position,52)>.015).sort((a,b)=>distanceGain(listener,b.g.position,52)-distanceGain(listener,a.g.position,52));
 // At most two exterior engines. Keep the second distinct by class when possible instead of stacking identical idle loops.
 const nearby=nearCars[0],other=nearCars.find(c=>c!==nearby&&engineClass(c)!==engineClass(nearby));if(nearby){const sound=enginePlan(nearby,.135*distanceGain(listener,nearby.g.position,52)*mask,pan(nearby),false)[0];plan.push({...sound,key:'nearby-0'})}
 const buzz=G.wildlife?.buzzSource;if(outdoor&&valid(buzz))plan.push({key:'bee-buzz',file:'bee-buzz',gain:.13*distanceGain(listener,buzz,12),rate:1,pan:spatialPan(G,listener,buzz)});
 const plane=G.airport?.audioState;if(plane?.active&&valid(plane.position)){const a=distanceGain(listener,plane.position,175);if(a>.003)plan.push({key:'plane',file:'plane-engine',gain:.17*a*(outdoor?1:.6),rate:plane.airborne?1.04:.90,pan:spatialPan(G,listener,plane.position)})}
 if(other&&!owner){const sound=enginePlan(other,.105*distanceGain(listener,other.g.position,52)*mask,pan(other),false)[0];plan.push({...sound,key:'nearby-1'})}
 const trafficCount=cars.filter(c=>c!==owner&&activeVehicle(c)&&moving(c)&&distanceGain(listener,c.g.position,105)>0).length;
 if(outdoor&&trafficCount>0)plan.push({key:'traffic',file:'traffic',gain:Math.min(.085,trafficCount*.010)*(owner?.48:1),rate:1,pan:0});
 return plan.filter(p=>p.gain>.0005)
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
 function remove(v){if(!v)return;try{v.source.stop()}catch{}try{v.source.disconnect();v.node.disconnect();v.pan?.disconnect()}catch{}}
 function stopAll(){for(const v of loops.values())remove(v);loops.clear();for(const v of voices)remove(v);voices.clear()}
 function loop(key,id,n,rate,pan=0){const c=context();if(!playing()||!SFX_FILES[id]||!SFX_FILES[id][1])return;const g=gain(id,n);if(g<=.0005)return;let v=loops.get(key);
  if(v?.id!==id){if(v){remove(v);loops.delete(key)}const a=buffers.get(id);if(!a){fetchFile(id);return}if(loops.size>=6)return;const source=c.createBufferSource(),node=c.createGain(),stereo=c.createStereoPanner?.();source.buffer=a;source.loop=true;source.connect(node);if(stereo){node.connect(stereo);stereo.connect(bus());stereo.pan.value=0}else node.connect(bus());node.gain.value=0;source.start();v={id,source,node,pan:stereo};loops.set(key,v)}
  v.node.gain.setTargetAtTime(g,c.currentTime,.09);v.source.playbackRate.setTargetAtTime(clamp(rate||1,.70,1.55),c.currentTime,.08);v.pan?.pan.setTargetAtTime(clamp(pan,-.82,.82),c.currentTime,.12)
 }
 function update(plan){if(!playing()){if(loops.size||voices.size)stopAll();return}const chosen=plan.filter(p=>gain(p.file,p.gain)>.0005).slice(0,6),keys=new Set(chosen.map(p=>p.key));for(const [k,v] of loops)if(!keys.has(k)){remove(v);loops.delete(k)}for(const p of chosen)loop(p.key,p.file,p.gain,p.rate,p.pan||0)}
 function oneShot(id,{position=null,range=65,level=.16,rate=1}={}){if(!playing()||!SFX_FILES[id]||SFX_FILES[id][1])return false;const d=position?distanceGain(listener(),position,range):1,a=gain(id,level*d);if(a<=.001||voices.size>=8){counts.dropped++;return true}const c=context(),b=buffers.get(id);if(!b){fetchFile(id);return false}const source=c.createBufferSource(),node=c.createGain();source.buffer=b;source.playbackRate.value=clamp(rate,.85,1.15);node.gain.value=a;source.connect(node);node.connect(bus());const v={id,source,node};voices.add(v);source.onended=()=>{voices.delete(v);try{source.disconnect();node.disconnect()}catch{}};source.start();counts.played++;return true}
 return {unlock,update,oneShot,stopAll,has:id=>buffers.has(id),stats:()=>({...counts,loops:[...loops].map(([key,v])=>({key,file:v.id,gain:v.node.gain.value,rate:v.source.playbackRate.value,pan:v.pan?.pan.value??0})),voiceCount:voices.size,ready,failed:[...failed]})}
}
