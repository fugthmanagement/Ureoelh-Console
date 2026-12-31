// Camera button (third / first person / cinematic), first-person hands, gun recoil and exploding cars.
import * as T from './vendor/three.module.js';
import {G,say} from './city3d.js?v=320';
import {cars,cops} from './city-cars.js?v=320';
const unit=new T.BoxGeometry(1,1,1),lit=c=>new T.MeshStandardMaterial({color:c,roughness:.7});
const box=(p,m,x,y,z,sx,sy,sz)=>{const b=new T.Mesh(unit,m);b.position.set(x,y,z);b.scale.set(sx,sy,sz);p.add(b);return b};
let recoil=0,lastAmmo=null,cineT=0,mode=0;const spot=new T.Vector3(),steel=lit('#1c1f25');
const btn=document.createElement('button');btn.id='camBtn';btn.textContent='📷 3rd';btn.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:5';document.body.append(btn);
G.resetVehicleCinema=()=>{mode=0;btn.textContent=G.firstPerson?'📷 1st':'📷 3rd'};
btn.onclick=()=>{if(G.car){if(G.firstPerson)G.firstPersonView?.set(false);mode=mode===2?0:2;btn.textContent=mode===2?'📷 Cinema':'📷 3rd'}else{mode=0;document.getElementById('cityViewToggle')?.click();btn.textContent=G.firstPerson?'📷 1st':'📷 3rd'}};
document.getElementById('say').style.top='56px';
G.scene.add(G.camera);G.camera.near=.08;G.camera.updateProjectionMatrix();
/* explosions */
const booms=[],ball=new T.SphereGeometry(1,14,10),glow=c=>new T.MeshBasicMaterial({color:c,transparent:true});
function explode(c,source=c.damageSource||'npc',actorId=c.damageActorId??null){if(c.dead||!c.g.parent)return;c.dead=20;const at=c.g.position.clone();
 for(const [col,r,life] of [['#fff2a0',3,.35],['#ff8a1f',6,.8],['#c4321f',8,1.1],['#2a2a2e',7,2.4]]){const m=new T.Mesh(ball,glow(col));m.position.copy(at).y=1.5;G.scene.add(m);booms.push({m,r,life,t:0})}
 for(let i=0;i<16;i++){const m=new T.Mesh(unit,glow(i%3?'#1b1b1f':'#ff7a1f'));m.position.copy(at).y=1;m.scale.setScalar(.2+Math.random()*.35);G.scene.add(m);booms.push({m,life:1.8,t:0,v:new T.Vector3((Math.random()-.5)*18,6+Math.random()*9,(Math.random()-.5)*18)})}
 c.g.traverse(o=>{if(o.isMesh){o.userData.paint??=o.material;o.material=steel}});c.v=0;c.speed0??=c.speed;c.speed=0;
 const me=(G.car?.g||G.ride?.g||G.hero).position;if(G.car===c||me.distanceTo(at)<7){if(G.injury)G.injury.damagePlayer(G.car===c?80:45,{source,actorId,region:'core',from:at,kinetic:true,message:'Caught in the blast.'});else{G.s.hp=(G.s.hp??100)-(G.car===c?80:45);if(G.s.hp<=0)G.hospital?.('Caught in the blast.')}}
 for(const n of G.people||[])if(!n.down&&n.g.parent===G.scene&&n.g.visible!==false&&n.g.position.distanceTo(at)<8){if(source==='player')G.hurt(n,120);else G.worldDamage?.(n,120,source)}
 for(const o of cars)if(o!==c&&!o.dead&&o.g.parent&&o.g.position.distanceTo(at)<6){const state=G.s;G.deferWorld?.(350,()=>{if(G.s===state&&o.g.parent&&!o.dead){o.damageSource=source;o.damageActorId=actorId;o.hp=0}})}
 // A game scenario may associate an entirely abstract service effect with a
 // world event. The effect is selected independently of location or damage.
 const gameEffect=c.gameEffectTag==='rail-service-outage'?'rail-service-outage':G.groundRail?.worldEventEffect?.()||null;delete c.gameEffectTag;
 G.events?.emit?.('world-explosion',{position:{x:at.x,y:at.y,z:at.z},source,actorId,vehicleId:c.trafficId,gameEffect});if(source==='player')G.crime?.(2,'Explosion.');else G.events?.emit('npc-incident',{kind:'vehicle-explosion',actorId,position:{x:at.x,z:at.z}})}
G.explode=(c,source='player')=>explode(c,source,source==='player'?'player':c.damageActorId);
// Only the authoritative game combat trace can damage a vehicle. Recoil
// remains a visual reaction to a shot; a second hidden horizontal ray does
// not invent contact or apply a duplicate car hit.
function shoot(){recoil=1}
G.hooks.push(dt=>{const ammo=G.s.ammo||0;if(G.lastWeaponShot&&G.lastWeaponShot!==lastAmmo&&!G.car){lastAmmo=G.lastWeaponShot;shoot()}
 for(const c of cars){if(!c.g.parent)continue;if(c.dead){if((c.dead-=dt)<=0){c.dead=0;c.hp=100;c.damageSource=null;c.damageActorId=null;c.speed=c.speed0;c.mine=false;c.p=-160*c.dir;c.g.traverse(o=>{if(o.isMesh&&o.userData.paint)o.material=o.userData.paint})}else if(c!==G.car)continue}else if(c.hp<=0)explode(c)}
 if(G.car?.dead)G.car.v=0;
 for(let i=booms.length-1;i>=0;i--){const b=booms[i];b.t+=dt;const k=b.t/b.life;if(b.v){b.v.y-=18*dt;b.m.position.addScaledVector(b.v,dt);if(b.m.position.y<.2){b.m.position.y=.2;b.v.set(0,0,0)}}else{b.m.scale.setScalar(.5+b.r*Math.min(1,k*1.6));b.m.position.y+=dt*(b.r>6?3:1)}b.m.material.opacity=Math.max(0,1-k);if(k>=1){G.scene.remove(b.m);booms.splice(i,1)}}});
/* runs after the normal follow camera and replaces it when needed */
G.view=(dt,at,yaw,pitch)=>{if(mode===2&&!G.car){mode=0;btn.textContent=G.firstPerson?'📷 1st':'📷 3rd'}
 recoil=Math.max(0,recoil-dt*6);const cam=G.camera;
 if(mode===2&&G.car&&!G.firstPerson){const a=G.car.g.rotation.y;if((cineT-=dt)<0||spot.distanceTo(at)>34){cineT=4;const side=Math.random()<.5?-1:1;spot.set(at.x+Math.sin(a)*18+Math.cos(a)*7*side,1.2+Math.random()*6,at.z+Math.cos(a)*18-Math.sin(a)*7*side)}cam.position.copy(spot);cam.lookAt(at.x,1.2,at.z)}
 else if(recoil)cam.rotateX(recoil*.025)};
