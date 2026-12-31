// Locally streamed emitter registry. Nearby vehicles and registered activity
// objects share the same source, motion, distance and chatter gates.
import * as T from './vendor/three.module.js';
import {ACTIVITY_STYLES,ACTIVITY_LIMIT,ACTOR_LIMIT,hash,distance,activityGain,finitePosition,vehicleMusicChoice,gestureKind} from './city-world-activity-core.js?v=316';
import {applyActivityPose,clearActivityPose} from './city-world-activity-pose.js?v=316';
const hidden=g=>{for(let q=g;q;q=q.parent)if(q.visible===false)return true;return false};
const v=new T.Vector3(),project=new T.Vector3();
const attached=(g,scene)=>{for(let q=g;q;q=q.parent)if(q===scene)return true;return false};
const anchorPoint=(anchor,scene)=>{if(typeof anchor==='function'){const p=anchor();return finitePosition(p)?p:null}if(!anchor?.parent||hidden(anchor)||!attached(anchor,scene))return null;const p=anchor.getWorldPosition?.(v)||anchor.position;return finitePosition(p)?p:null};
const copy=p=>({x:p.x,y:p.y||0,z:p.z});
const carLive=c=>!!c?.g?.parent&&!hidden(c.g)&&!c.dead&&!c.sunk&&!c.sinking&&!c.kind?.bike&&!c.responding&&!c.service&&c.driver?.parent===c.g&&c.driver.visible!==false;
export function installWorldActivity(G){
 const registry=new Map(),auto=new Map(),posed=new Set(),live=[];let scan=0,talkAt=0,talk=null,owner=G.s,lastTime=0;
 const listener=()=> (G.car?.g||G.ride?.g||G.hero)?.getWorldPosition?.(v)||G.hero?.position;
 const bubble=document.createElement('div');bubble.id='cityActivityChatter';bubble.hidden=true;bubble.style.cssText='position:fixed;z-index:4;pointer-events:none;transform:translate(-50%,-110%);max-width:220px;text-align:center;font:600 12px system-ui;color:white;background:#101924cc;border:1px solid #d0d0d044;border-radius:9px;padding:6px 8px;text-shadow:0 1px 2px #000;';document.body.append(bubble);
 const activeGame=()=>G.playing&&!G.paused&&!G.cine&&!G.heroDown&&!G.minigameActive&&!document.hidden;
 function register(spec){
  if(!spec||typeof spec.id!=='string'||!spec.id||spec.id.length>100||!spec.anchor||!ACTIVITY_STYLES[spec.style]||registry.size>=ACTIVITY_LIMIT&&!registry.has(spec.id))return ()=>{};
  const e={...spec,range:Math.max(5,Math.min(45,Number(spec.range)||24)),talkCursor:0,created:lastTime};registry.set(e.id,e);
  return ()=>{if(registry.get(e.id)===e)registry.delete(e.id)}
 }
 function participants(c){return c.g.children.filter(g=>g.h7&&g!==G.hero&&!g.userData?.isPlayer)}
 function refreshCars(p){
  const eligible=(G.cars||[]).filter(c=>carLive(c)&&G.car!==c&&c.driver!==G.hero&&distance(c.g.position,p)<34)
   .map(c=>({c,style:vehicleMusicChoice(c.trafficId||c.g.uuid,G.s.clock,c.worldMusic)})).filter(q=>q.style).sort((a,b)=>distance(a.c.g.position,p)-distance(b.c.g.position,p)).slice(0,2);
  const ids=new Set(eligible.map(q=>q.c.trafficId||q.c.g.uuid));
  for(const [id,r] of auto)if(!ids.has(id)||!eligible.some(q=>q.c===r.car&&q.style===r.style)){r.remove();auto.delete(id)}
  for(const {c,style} of eligible){const id=c.trafficId||c.g.uuid;if(auto.has(id))continue;
   const remove=register({id:'vehicle:'+id,anchor:c.g,style,range:26,kind:'vehicle',actors:()=>participants(c),active:()=>carLive(c)&&G.car!==c&&c.driver!==G.hero,chatter:()=>participants(c).length>1?['This rhythm is good.','We ought to take the scenic road.','That beat caught me off guard.']:[]});auto.set(id,{car:c,style,remove})
  }
 }
 function clearActors(){for(const g of posed){delete g.userData.worldActivityPose;clearActivityPose(g)}posed.clear();live.length=0;talk=null;bubble.hidden=true}
 function collect(){
  live.length=0;const p0=listener();if(!finitePosition(p0)||!activeGame())return;const p=copy(p0),inside=G.interiorContext?.(p),sealed=!!inside&&!inside.roof||!!G.cityLandmarks?.inside||!!G.habitat?.inside||p.x>500;
  for(const e of registry.values()){
   const q=anchorPoint(e.anchor,G.scene);if(!q)continue;const at=copy(q);if(distance(p,at)>e.range)continue;
   if(typeof e.active==='function'&&!e.active())continue;
   const interior=e.environment==='interior';
   if(sealed&&!interior)continue;if(!sealed&&interior)continue;
   if(interior&&inside&&(Math.abs(at.x-inside.x)>inside.w||Math.abs(at.z-inside.z)>inside.d))continue;
   const gain=activityGain(p,at,e.range);if(gain<=.001)continue;live.push({e,at,gain,near:distance(p,at)});
   if(!e.announced){e.announced=true;const rows=(typeof e.actors==='function'?e.actors():e.actors)||[],ids=(typeof e.actorIds==='function'?e.actorIds():e.actorIds)||rows.map(a=>a?.rid??G.population?.forMesh?.(a?.g||a)?.id).filter(Number.isInteger);G.events?.emit('world-activity',{eventId:e.id,kind:e.kind||'activity',style:e.style,position:at,actorIds:ids.filter(Number.isInteger).slice(0,12),scope:'local',state:'nearby'})}
  }
  live.sort((a,b)=>b.gain-a.gain)
 }
 function eligibleActor(actor){const g=actor?.g||actor;return g?.h7&&!g.userData?.isPlayer&&!actor?.dead&&!actor?.down&&!actor?.angry&&!actor?.emergencyCarried&&!actor?.cop&&g.parent&&attached(g,G.scene)&&!hidden(g)&&!g.userData?.fall&&!g.userData?.swimming?g:null}
 function animate(t){const used=new Set();for(const {e,at} of live){if(registry.get(e.id)!==e||!anchorPoint(e.anchor,G.scene))continue;const rows=(typeof e.actors==='function'?e.actors():e.actors)||[];
   for(const [i,actor] of [...rows].entries()){if(used.size>=ACTOR_LIMIT)break;const g=eligibleActor(actor);if(!g||used.has(g))continue;const p=g.getWorldPosition(v);if(distance(at,p)>Math.min(e.range,14))continue;
    const identity=actor?.rid??g.userData?.cityResidentId??e.id+':'+i,seated=!!g.userData.cityVehicleSeat||e.kind==='vehicle',kind=gestureKind(e.style,identity,seated);
    const cue={style:e.style,kind,offset:(hash(identity)%1000)/1000,expires:t+.3,id:e.id};g.userData.worldActivityPose=cue;applyActivityPose(g,t,seated);used.add(g)
   }
  }
  for(const g of posed)if(!used.has(g)){delete g.userData.worldActivityPose;clearActivityPose(g)}posed.clear();for(const g of used)posed.add(g)
 }
 function chatter(t){
  if(G.s.settings?.subtitles===false||G.phoneOpen||G.wheelOpen||!document.getElementById('panel')?.hidden){bubble.hidden=true;talk=null;return}
  const raw=listener(),p=finitePosition(raw)?copy(raw):null;const candidates=live.filter(x=>x.near<7.5&&x.e.chatter);const nearby=candidates.find(x=>talk?.id===x.e.id)||((t>=talkAt&&p)?candidates.find(x=>!G.los||G.los(p,x.at)):null);
  if(!nearby){bubble.hidden=true;if(!candidates.some(x=>x.e.id===talk?.id))talk=null;return}
  if(t>=talkAt&&(!talk||talk.until<t)){
   const lines=typeof nearby.e.chatter==='function'?nearby.e.chatter():nearby.e.chatter;if(Array.isArray(lines)&&lines.length){
    const i=(nearby.e.talkCursor++ +hash(nearby.e.id))%lines.length;talk={id:nearby.e.id,line:String(lines[i]).slice(0,120),until:t+3.5};talkAt=t+10+(hash(nearby.e.id)%6)
   }else talkAt=t+3
  }
  if(!talk||talk.until<t||talk.id!==nearby.e.id){bubble.hidden=true;return}
  project.set(nearby.at.x,nearby.at.y+2.1,nearby.at.z).project(G.camera);if(project.z<-1||project.z>1||Math.abs(project.x)>.94||Math.abs(project.y)>.90){bubble.hidden=true;return}
  bubble.textContent=talk.line;bubble.style.left=((project.x*.5+.5)*innerWidth)+'px';bubble.style.top=((-.5*project.y+.5)*innerHeight)+'px';bubble.hidden=false
 }
 function tick(dt,t){
  lastTime=t;if(owner!==G.s){owner=G.s;for(const r of auto.values())r.remove();auto.clear();scan=0;clearActors()}
  if(!activeGame()){clearActors();return}
  if((scan-=dt)<=0){scan=.8;const p=listener();if(finitePosition(p))refreshCars(copy(p));collect()}
  animate(t);chatter(t)
 }
 function audioCue(){if(!activeGame())return null;collect();const x=live[0];return x?{id:x.e.id,style:x.e.style,gain:x.gain,muffled:x.e.kind==='vehicle'||x.e.environment==='interior',offset:Math.max(0,lastTime-x.e.created)}:null}
 G.hooks.push(tick);
 return {register,tick,audioCue,clearActors,stats:()=>({registered:registry.size,automatic:auto.size,active:live.length,actors:posed.size,sources:live.map(x=>({id:x.e.id,style:x.e.style,gain:x.gain})),chatter:talk?.line||null})}
}
