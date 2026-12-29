// Camera button (third / first person / cinematic), first-person hands, gun recoil and exploding cars.
import * as T from './vendor/three.module.js';
import {G,say} from './city3d.js?v=24';
import {cars,cops} from './city-cars.js?v=26';
const unit=new T.BoxGeometry(1,1,1),lit=c=>new T.MeshStandardMaterial({color:c,roughness:.7});
const box=(p,m,x,y,z,sx,sy,sz)=>{const b=new T.Mesh(unit,m);b.position.set(x,y,z);b.scale.set(sx,sy,sz);p.add(b);return b};
let mode=0,recoil=0,lastAmmo=null,cineT=0;const spot=new T.Vector3();
const btn=document.createElement('button');btn.id='camBtn';btn.textContent='📷 3rd';btn.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:5';document.body.append(btn);
btn.onpointerdown=e=>{e.preventDefault();mode=(mode+1)%(G.car?3:2);label()};const label=()=>btn.textContent='📷 '+['3rd','1st','Cinema'][mode];
document.getElementById('say').style.top='56px';
/* hands you see in first person */
const hands=new T.Group(),skin=lit('#a56f4a'),sleeve=lit('#d96b2b'),steel=lit('#1c1f25');
for(const s of [-1,1]){const a=new T.Group();a.position.set(.36*s,-.36,-.72);box(a,sleeve,0,0,.2,.1,.1,.45);box(a,skin,0,0,-.1,.08,.08,.15);a.rotation.y=.18*s;hands.add(a)}
const gun=new T.Group();box(gun,steel,0,0,-.18,.07,.1,.46);box(gun,steel,0,-.1,0,.06,.16,.08);gun.position.set(.27,-.26,-.72);hands.add(gun);
const bat=new T.Group();box(bat,lit('#c99a5b'),0,0,-.3,.08,.08,.75);bat.position.set(.27,-.24,-.72);bat.rotation.x=.45;hands.add(bat);
const brolly=new T.Group();box(brolly,steel,0,.2,0,.03,.7,.03);box(brolly,lit('#2b4a8a'),0,.58,0,.7,.08,.7);brolly.position.set(.3,-.3,-.85);hands.add(brolly);
G.scene.add(G.camera);G.camera.add(hands);hands.visible=false;G.camera.near=.08;G.camera.updateProjectionMatrix();
/* explosions */
const booms=[],ball=new T.SphereGeometry(1,14,10),glow=c=>new T.MeshBasicMaterial({color:c,transparent:true});
function explode(c,source=c.damageSource||'npc',actorId=c.damageActorId??null){if(c.dead||!c.g.parent)return;c.dead=20;const at=c.g.position.clone();
 for(const [col,r,life] of [['#fff2a0',3,.35],['#ff8a1f',6,.8],['#c4321f',8,1.1],['#2a2a2e',7,2.4]]){const m=new T.Mesh(ball,glow(col));m.position.copy(at).y=1.5;G.scene.add(m);booms.push({m,r,life,t:0})}
 for(let i=0;i<16;i++){const m=new T.Mesh(unit,glow(i%3?'#1b1b1f':'#ff7a1f'));m.position.copy(at).y=1;m.scale.setScalar(.2+Math.random()*.35);G.scene.add(m);booms.push({m,life:1.8,t:0,v:new T.Vector3((Math.random()-.5)*18,6+Math.random()*9,(Math.random()-.5)*18)})}
 c.g.traverse(o=>{if(o.isMesh){o.userData.paint??=o.material;o.material=steel}});c.v=0;c.speed0??=c.speed;c.speed=0;
 const me=(G.car?.g||G.ride?.g||G.hero).position;if(G.car===c||me.distanceTo(at)<7){G.s.hp=(G.s.hp??100)-(G.car===c?80:45);if(G.s.hp<=0)G.hospital?.('Caught in the blast.')}
 for(const n of G.people||[])if(!n.down&&n.g.parent===G.scene&&n.g.visible!==false&&n.g.position.distanceTo(at)<8){if(source==='player')G.hurt(n,120);else G.worldDamage?.(n,120,source)}
 for(const o of cars)if(o!==c&&!o.dead&&o.g.parent&&o.g.position.distanceTo(at)<6){const state=G.s;setTimeout(()=>{if(G.s===state&&o.g.parent&&!o.dead){o.damageSource=source;o.damageActorId=actorId;o.hp=0}},350)}
 if(source==='player')G.crime?.(2,'Explosion.');else G.events?.emit('npc-incident',{kind:'vehicle-explosion',actorId,position:{x:at.x,z:at.z}})}
G.explode=(c,source='player')=>explode(c,source,source==='player'?'player':c.damageActorId);
function shoot(){recoil=1;const h=G.hero.position,a=G.hero.rotation.y,fx=Math.sin(a),fz=Math.cos(a);let best=null,bd=32;
 for(const c of cars){if(c.dead||!c.g.parent||c===G.car||!c.g.visible)continue;const dx=c.g.position.x-h.x,dz=c.g.position.z-h.z,f=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);if(f>0&&f<bd&&side<1.8){bd=f;best=c}}
 if(best){best.damageSource='player';best.damageActorId='player';best.hp-=G.s.weapon==='Uzi'?12:26;if(best.hp>0&&best.hp<40)say('The car is smoking. One more…',1.4)}}
G.hooks.push(dt=>{const ammo=G.s.ammo||0;if(G.lastWeaponShot&&G.lastWeaponShot!==lastAmmo&&!G.car){lastAmmo=G.lastWeaponShot;shoot()}
 for(const c of cars){if(!c.g.parent)continue;if(c.dead){if((c.dead-=dt)<=0){c.dead=0;c.hp=100;c.damageSource=null;c.damageActorId=null;c.speed=c.speed0;c.mine=false;c.p=-160*c.dir;c.g.traverse(o=>{if(o.isMesh&&o.userData.paint)o.material=o.userData.paint})}else if(c!==G.car)continue}else if(c.hp<=0)explode(c)}
 if(G.car?.dead)G.car.v=0;
 for(let i=booms.length-1;i>=0;i--){const b=booms[i];b.t+=dt;const k=b.t/b.life;if(b.v){b.v.y-=18*dt;b.m.position.addScaledVector(b.v,dt);if(b.m.position.y<.2){b.m.position.y=.2;b.v.set(0,0,0)}}else{b.m.scale.setScalar(.5+b.r*Math.min(1,k*1.6));b.m.position.y+=dt*(b.r>6?3:1)}b.m.material.opacity=Math.max(0,1-k);if(k>=1){G.scene.remove(b.m);booms.splice(i,1)}}});
/* runs after the normal follow camera and replaces it when needed */
G.view=(dt,at,yaw,pitch)=>{if(mode===2&&!G.car){mode=0;label()}
 const first=mode===1,h=G.hero,cam=G.camera;/* only first person hides body parts; otherwise leave the umbrella and hats as their owners set them */for(const part of h.children){if(first){part.userData.was??=part.visible;part.visible=h.legs.includes(part)}else if(part.userData.was!==undefined){part.visible=part.userData.was;delete part.userData.was}}h.visible=!(first&&G.car);hands.visible=first&&!G.car;bat.visible=G.s.weapon==='Bat';brolly.visible=G.s.weapon==='Umbrella';gun.visible=!!G.car===false&&(G.s.weapon==='Pistol'||G.s.weapon==='Uzi');
 recoil=Math.max(0,recoil-dt*6);gun.position.z=-.72+recoil*.16;gun.rotation.x=recoil*.5;if(!G.car&&recoil)h.arms[1].rotation.x=-1.45-recoil*.55;
 if(first){const up=-(pitch-.38)+recoil*.05,fx=-Math.sin(yaw),fz=-Math.cos(yaw),a=G.car?G.car.g.rotation.y:0,y=G.car?(G.car.kind.bike?2.1:1.75):2.25;
  cam.position.set(at.x+(G.car?Math.sin(a)*.25+Math.cos(a)*-.35:fx*.25),y,at.z+(G.car?Math.cos(a)*.25-Math.sin(a)*-.35:fz*.25));cam.lookAt(cam.position.x+fx*Math.cos(up),cam.position.y+Math.sin(up),cam.position.z+fz*Math.cos(up));if(!G.car&&(recoil||G.joy.y||G.joy.x))h.rotation.y=Math.atan2(fx,fz)}
 else if(mode===2){const a=G.car.g.rotation.y;if((cineT-=dt)<0||spot.distanceTo(at)>34){cineT=4;const side=Math.random()<.5?-1:1;spot.set(at.x+Math.sin(a)*18+Math.cos(a)*7*side,1.2+Math.random()*6,at.z+Math.cos(a)*18-Math.sin(a)*7*side)}cam.position.copy(spot);cam.lookAt(at.x,1.2,at.z)}
 else if(recoil)cam.rotateX(recoil*.025)};
