// Unified, non-graphic fictional game hit/recovery state; all actual damage is
// settled once through one balance rule. No real-world injury simulation.
import * as T from './vendor/three.module.js';
import {G,move,say,save} from './city3d.js?v=324';
import {resolveGameImpact,normalizeRegion,cap} from './city-injury-core.js?v=324';
import {gameFatal} from './city-interactions-core.js?v=324';
const active=new Map(),drivers=new Map(),glints=[];let saveRef=G.s,heroSerial=0,screenFlash=0;
const flashHUD=document.createElement('div');flashHUD.id='cityHitFeedback';flashHUD.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;border:5px solid #f5bd73;opacity:0;box-shadow:inset 0 0 17px #edb06088';document.body.append(flashHUD);
let impactTexture=null;function tex(){if(!impactTexture){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(32,32,15,0,Math.PI*2);x.stroke();for(let i=0;i<6;i++){const a=i*Math.PI/3;x.beginPath();x.moveTo(32+Math.cos(a)*20,32+Math.sin(a)*20);x.lineTo(32+Math.cos(a)*28,32+Math.sin(a)*28);x.stroke()}impactTexture=new T.CanvasTexture(c)}return impactTexture}
function flash(g,result={}){if(G.s.settings?.effects===false||!g?.parent)return;if(g===G.hero){screenFlash=.22;flashHUD.style.borderColor=result.armorAbsorbed>0?'#8cd5f7':'#f5bd73';flashHUD.style.opacity='.58';return}
 let f=glints.find(x=>x.left<=0);if(!f&&glints.length<12){const m=new T.SpriteMaterial({map:tex(),transparent:true,opacity:0,depthWrite:false,depthTest:true}),sprite=new T.Sprite(m);sprite.visible=false;G.scene.add(sprite);f={sprite,left:0};glints.push(f)}if(!f)f=glints.sort((a,b)=>a.left-b.left)[0];f.g=g;f.left=.22;f.offset=result.region==='movement'?.55:1.18;f.sprite.material.color.set(result.armorAbsorbed>0?'#8cd5f7':'#fff1d0');f.sprite.material.opacity=.86;f.sprite.scale.set(.38,.38,1);f.sprite.visible=true;
 f.sprite.position.copy(g.getWorldPosition(new T.Vector3()));f.sprite.position.y+=f.offset
}
const actorMesh=a=>a===G.hero?G.hero:a?.g||a;
const world=g=>g?.getWorldPosition?.(new T.Vector3())||g?.position;
const point=g=>{const p=world(g);return{x:p?.x||0,y:p?.y||0,z:p?.z||0}};
const state=a=>active.get(actorMesh(a));
const validActor=n=>!!n?.g?.parent&&n.g.visible!==false&&!n.dead&&!n.emergencyCarried;
const posSource=()=>world((G.car?.g||G.ride?.g||G.hero));
function clear(a,{visual=true}={}){const g=actorMesh(a),old=active.get(g);active.delete(g);if(!g||!old)return;
 if(visual&&!G.ragdoll?.bodies?.has(g)&&g.parent===G.scene){g.rotation.z=0;if(g.userData?.cityInjuryLean){delete g.userData.cityInjuryLean;g.userData.fall=0}}}
function moveScale(a){const g=actorMesh(a),s=state(a);if(g===G.hero&&G.heroDown||a?.down>0||G.ragdoll?.bodies?.has(g))return 0;
 if(!s)return 1;return Math.min(s.movement>0?.62:1,s.stagger>0?.50:1)}
function react(a,result,from=null){const g=actorMesh(a);if(!g?.parent)return;let old=active.get(g);const source=from||posSource(),p=world(g),dx=(p?.x||0)-(source?.x||0),dz=(p?.z||0)-(source?.z||0),d=Math.hypot(dx,dz)||1;
 const next={actor:a,region:result.region||'core',movement:Math.max(result.movement||0,old?.movement||0),stagger:Math.max(result.stagger||0,old?.stagger||0),period:Math.max(.12,result.stagger||0),vx:dx/d*Math.min(2,result.force||0),vz:dz/d*Math.min(2,result.force||0),lastHP:result.hp??old?.lastHP,maxHP:g===G.hero?100:a?.cop?70:100,visual:false};active.set(g,next);return next}
function event(n,ctx,result,down){const target=n===G.hero?'player':n.rid??n.record?.id??null,source=ctx.source||'world',actorId=ctx.actorId??(source==='player'?'player':null),p=point(actorMesh(n));
 const e={actorId,targetId:target,source,region:result.region,damage:result.damage,armorAbsorbed:result.armorAbsorbed,down:!!down,action:ctx.action||null,position:p};
 flash(actorMesh(n),result);G.events?.emit?.('combat-hit',e);
 if(n!==G.hero&&down)G.events?.emit?.('npc-injury',{...e,actorId:target,sourceActorId:actorId});
}
function damagePlayer(amount,ctx={}){if(G.s.settings?.mods?.godMode||G.emergencyServices?.playerWaiting||G.s.hp<=0)return false;
 const scale=cap(Number(G.gameBuffs?.damageScale?.()??1)||0,0,2),g=G.hero,old=state(g),result=resolveGameImpact({hp:G.s.hp??100,armor:G.s.armor??0,amount,scale,region:ctx.region,priorMovement:old?.movement,kinetic:!!ctx.kinetic,nonlethal:!!ctx.nonlethal,canFall:!G.car&&!G.ride&&!G.swim&&!G.cine});
 if(!result.accepted)return false;G.s.hp=result.hp;G.s.armor=result.armor;heroSerial++;
 react(g,result,ctx.from);event(g,ctx,result,result.down>0);
 if(result.hp<=0){G.hospital?.(ctx.message||'You were knocked out.');return result}
 if(result.down&&!G.car&&!G.ride&&!G.swim&&!G.cine){const at=ctx.from||posSource(),yaw=ctx.yaw??Math.atan2(g.position.x-at.x,g.position.z-at.z);G.ragdoll?.launch?.(g,{speed:result.force,yaw,seconds:result.down})}
 return result
}
function markFatal(n){
 if(!n?.g)return false;n.dead=true;n.emergencyFatal=true;n.hp=0;n.angry=false;n.calling=false;n.down=Math.max(n.down||0,8);if(n.owner){n.owner.dead=true;n.owner.hp=0}
 const id=n.rid??n.record?.id??n.g.userData?.residentId;if(Number.isInteger(id)&&G.population?.records?.[id]){const mem=G.population.memory(id);if(!mem.deceased){mem.deceased=true;mem.deceasedAt=Number(G.s.clock)||0;mem.location=point(n.g);save()}}
 return true
}
function damageNPC(n,amount,ctx={}){const grounded=ctx.action==='stomp'&&n?.down>0&&n.hp>0&&!n.emergencyCase&&!n.vehicle;if(!validActor(n)||n.down>0&&!grounded||n.emergencyCase&&n.hp<=0)return false;
 const g=n.g,old=state(n),source=ctx.source||'world',armor=n.armor??g.userData.cityArmor??((n.cop||n.record?.role==='police')?30:0),owner=n.owner;
 const result=resolveGameImpact({hp:n.hp??100,armor,amount,region:ctx.region,priorMovement:old?.movement,kinetic:ctx.kinetic,nonlethal:!!ctx.nonlethal,canFall:!grounded&&!(owner&&typeof owner.down==='boolean')});
 if(!result.accepted)return false;n.hp=result.hp;n.armor=g.userData.cityArmor=result.armor;n.damageSource=source;n.damageActorId=ctx.actorId??(source==='player'?'player':null);n.hitFlash=.23;n.callInterrupted=true;n.replanPending=true;
 if(gameFatal(result.hp,ctx))markFatal(n);
 const from=ctx.from||posSource(),p=world(g),yaw=Math.atan2(p.x-from.x,p.z-from.z);
 if(grounded){n.down=Math.max(n.down||0,result.down||.75);event(n,ctx,result,true);return result}
 react(n,result,from);if(source==='player'&&Number.isInteger(n.rid))G.population?.remember?.(n.rid,'player-contact',-6);
 if(n.vehicle){const c=n.vehicle;if(c.kind?.bike&&result.down&&G.vehiclePhysics?.ejectBike?.(c,9,yaw,{damage:false})){
   // Reuse the existing living rider, not a duplicate spawned body. Health
   // belongs to the hit transaction; the visual ejection does not subtract it.
   const rider=(G.people||[]).find(o=>o.g===g)||n;rider.vehicle=null;rider.hp=result.hp;rider.armor=n.armor;rider.damageSource=source;rider.damageActorId=n.damageActorId;rider.down=Math.max(rider.down||0,result.down);if(n.dead)markFatal(rider);n.vehicle=null;n.down=rider.down;react(rider,result,from);event(rider,ctx,result,true);return result
  }
  n.angry=false;if(result.down){const prior=c.parked;n.down=result.down;c.v=c.roll=0;c.parked=true;c.driverDisabled=true;if(result.hp>0)drivers.set(c,{n,prior,left:result.down})}else c.policeHold=Math.max(c.policeHold||0,result.stagger);
  event(n,ctx,result,!!n.down);return result
 }
 if(result.down){n.down=Math.max(n.down||0,result.down);n.angry=false;if(!owner||typeof owner.down!=='boolean')G.ragdoll?.launch?.(g,{speed:result.force,yaw,seconds:result.down,actor:n})}
 else if(source==='player'&&!n.wrapped&&!n.generic&&!n.cop&&!n.emergencyCase&&!n.serviceCrew){n.brave??=Math.random()<.45;n.angry=!!n.brave;if(!n.brave){n.speed=Math.max(n.speed||0,5);n.tx=g.position.x+(g.position.x-from.x)*3;n.tz=g.position.z+(g.position.z-from.z)*3}}
 event(n,ctx,result,!!n.down);return result
}
function tick(dt){screenFlash=Math.max(0,screenFlash-dt);flashHUD.style.opacity=String(screenFlash*.58/.22);for(const f of glints){if(f.left<=0)continue;f.left=Math.max(0,f.left-dt);f.sprite.visible=f.left>0&&f.g?.parent&&f.g.visible!==false;if(f.sprite.visible){f.sprite.position.copy(f.g.getWorldPosition(new T.Vector3()));f.sprite.position.y+=f.offset;f.sprite.material.opacity=.86*f.left/.22;const k=.38+(1-f.left/.22)*.28;f.sprite.scale.set(k,k,1)}}if(G.s!==saveRef){for(const g of active.keys())clear(g);drivers.clear();saveRef=G.s}
 for(const [c,r] of drivers){if(c.driver!==r.n.g||!c.g?.parent||c.dead||c.sinking){drivers.delete(c);continue}if((r.left-=dt)<=0){drivers.delete(c);r.n.down=0;c.driverDisabled=false;c.parked=r.prior;G.vehicleSeats?.sync?.(c)}}
 for(const [g,s] of active){const a=s.actor,health=g===G.hero?G.s.hp:a.hp;
  if(!g.parent||g.visible===false||a.dead||a.emergencyCarried||(health>=s.maxHP&&health>(s.lastHP??health))){clear(g);continue}
  if(a.hitFlash>0)a.hitFlash=Math.max(0,a.hitFlash-dt);s.movement=Math.max(0,s.movement-dt);s.stagger=Math.max(0,s.stagger-dt);
  if(g.parent===G.scene&&!G.ragdoll?.bodies?.has(g)&&!(a.down>0)&&!(g===G.hero&&(G.heroDown||G.car||G.ride||G.swim||G.cine))){
    const k=s.stagger/Math.max(.12,s.period);if(k>0){g.rotation.z=Math.sin(k*7.2)*.17*k;g.userData.cityInjuryLean=true;if(g===G.hero)g.userData.fall=1;if(g!==G.hero)move(g.position,s.vx*dt,s.vz*dt,.45);s.vx*=Math.exp(-dt*11);s.vz*=Math.exp(-dt*11)}
    else if(g.userData.cityInjuryLean){g.rotation.z=0;delete g.userData.cityInjuryLean;if(g===G.hero)g.userData.fall=0}
    if(s.movement>0&&g.legs?.length){const k=.17*Math.sin((G.h7Time||0)*7.5);g.legs[0].rotation.x*=.64;g.legs[1].rotation.x*=.64;if(g===G.hero||a.angry)g.rotation.z=k}
   }
  if(!s.movement&&!s.stagger&&!a.down&&!(g===G.hero&&G.heroDown))clear(g)
 }
}
G.injury={damagePlayer,damageNPC,markFatal,moveScale,clear,react,flash,state:a=>{const s=state(a);return s?{region:s.region,movement:s.movement,stagger:s.stagger}:null},get heroSerial(){return heroSerial}};
G.hooks.push(dt=>{if(G.playing)tick(dt)});
