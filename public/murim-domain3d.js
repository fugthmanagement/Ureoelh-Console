import * as T from './vendor/three.module.js';
(function(root){
 let active=null,raf=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function open(save){
  if(active){active.close();return}
  const overlay=document.createElement('div');overlay.id='infernalDomain3D';overlay.style.cssText='position:fixed;inset:0;z-index:100000;background:#020107;color:#f4eaf7;font:14px system-ui;overflow:hidden';
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';overlay.append(canvas);
  const hud=document.createElement('div');hud.style.cssText='position:absolute;top:14px;left:14px;right:14px;display:flex;justify-content:space-between;gap:10px;pointer-events:none;text-shadow:0 2px 8px #000';hud.innerHTML='<b>THE INFERNAL DOMAIN · 3D PRISON</b><span id="domainCount"></span>';overlay.append(hud);
  const help=document.createElement('div');help.style.cssText='position:absolute;left:14px;bottom:16px;max-width:70%;padding:10px 12px;border:1px solid #734b80;background:#100a18dd;border-radius:12px';help.textContent='WASD / left stick to move · drag to look · SPACE / STRIKE to fight · reach the crimson gate to test escape';overlay.append(help);
  const closeBtn=document.createElement('button');closeBtn.textContent='Return to the Living World';closeBtn.style.cssText='position:absolute;right:14px;bottom:16px;padding:12px 16px;background:#29152f;color:#fff;border:1px solid #a66cb4;border-radius:10px';overlay.append(closeBtn);document.body.append(overlay);
  const scene=new T.Scene();scene.background=new T.Color('#08030d');scene.fog=new T.FogExp2('#08030d',.018);
  const camera=new T.PerspectiveCamera(65,1,.1,180);const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;
  scene.add(new T.HemisphereLight('#b58ac9','#160d20',1.8));const moon=new T.DirectionalLight('#d9b5ff',2.4);moon.position.set(-20,35,12);moon.castShadow=true;scene.add(moon);
  const ground=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({color:'#17101c',roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const mat=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness});
  const rock=mat('#292132'),bone=mat('#b9a9bd'),black=mat('#08070c'),red=mat('#5b1227'),violet=mat('#8d48aa'),iron=mat('#4c4652');
  for(let i=0;i<42;i++){const h=4+(i*17%11),g=new T.Mesh(new T.ConeGeometry(1.8+(i%3),h,5),rock);const a=i/42*Math.PI*2,r=34+(i%4)*7;g.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);g.rotation.z=(i%3-1)*.16;scene.add(g)}
  for(let i=0;i<18;i++){const pillar=new T.Mesh(new T.CylinderGeometry(.45,.8,8+(i%4)*2,7),bone);const a=i/18*Math.PI*2;pillar.position.set(Math.cos(a)*18,4,Math.sin(a)*18);scene.add(pillar)}
  const gate=new T.Group();for(let i=0;i<2;i++){const p=new T.Mesh(new T.BoxGeometry(1.2,9,1.2),red);p.position.set((i?1:-1)*4,4.5,-43);gate.add(p)}const beam=new T.Mesh(new T.BoxGeometry(9,1.2,1.2),red);beam.position.set(0,9,-43);gate.add(beam);const portal=new T.Mesh(new T.TorusGeometry(3.1,.25,8,32),new T.MeshBasicMaterial({color:'#c53c6d'}));portal.position.set(0,4.7,-43);gate.add(portal);scene.add(gate);
  const humanoid=(color,scale=1)=>{const g=new T.Group(),body=new T.Mesh(new T.CapsuleGeometry(.48,.9,4,8),mat(color));body.position.y=1.2;body.castShadow=true;g.add(body);const head=new T.Mesh(new T.SphereGeometry(.34,10,8),mat('#b5a0ad'));head.position.y=2.05;g.add(head);for(const x of [-.25,.25]){const leg=new T.Mesh(new T.BoxGeometry(.22,.8,.25),iron);leg.position.set(x,.4,0);g.add(leg)}g.scale.setScalar(scale);return g};
  const player=humanoid('#5b3a69',1.08);player.position.set(0,0,8);scene.add(player);
  const q=save.infernal||{},ids=[...(q.boundIds||[]),...(q.temporaryIds||[])],prisoners=Object.values(q.prisoners||{});const undead=[];
  for(let i=0;i<Math.max(8,Math.min(36,ids.length+8));i++){const g=humanoid(i%4?'#16131d':'#311525',.8+(i%4)*.07);const a=i*2.399,r=7+(i%6)*2.2;g.position.set(Math.cos(a)*r,0,Math.sin(a)*r+2);scene.add(g);undead.push({mesh:g,hp:100,maxHp:100,phase:a,speed:.6+(i%5)*.1,dead:false})}
  for(let i=0;i<prisoners.length;i++){const p=humanoid('#7b2635',1);p.position.set(-10+i*3,0,-4);scene.add(p)}
  const keys={},joy={x:0,z:0};let yaw=0,attack=0,last=0,closed=false,drag=null,playerHp=100;
  function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}resize();window.addEventListener('resize',resize);
  function down(e){keys[e.key.toLowerCase()]=true;if(e.key===' ')attackNow()}function up(e){keys[e.key.toLowerCase()]=false}window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x; yaw-=dx*.006;drag.x=e.clientX;drag.y=e.clientY});canvas.addEventListener('pointerup',()=>drag=null);
  function attackNow(){if(attack>0)return;attack=.55;let target=null,near=5;for(const u of undead){if(u.dead)continue;const d=player.position.distanceTo(u.mesh.position);if(d<near){near=d;target=u}}if(target){target.hp-=42;if(target.hp<=0){target.dead=true;scene.remove(target.mesh)}}}
  const strike=document.createElement('button');strike.textContent='⚔ STRIKE';strike.style.cssText='position:absolute;right:20px;bottom:82px;padding:18px;border-radius:50%;background:#52233f;color:#fff;border:1px solid #c17acb';strike.onclick=attackNow;overlay.append(strike);
  const movePad=document.createElement('div');movePad.style.cssText='position:absolute;left:18px;bottom:78px;width:110px;height:110px;border-radius:50%;background:#24182d99;border:1px solid #81558c';movePad.innerHTML='<div style="position:absolute;inset:36px;border-radius:50%;background:#a57bb5aa"></div>';overlay.append(movePad);
  let pad=null;movePad.addEventListener('pointerdown',e=>{pad={x:e.clientX,y:e.clientY,id:e.pointerId};movePad.setPointerCapture(e.pointerId)});movePad.addEventListener('pointermove',e=>{if(!pad||pad.id!==e.pointerId)return;joy.x=clamp((e.clientX-pad.x)/38,-1,1);joy.z=clamp((e.clientY-pad.y)/38,-1,1)});movePad.addEventListener('pointerup',()=>{pad=null;joy.x=joy.z=0});
  function closeDomain(){if(closed)return;closed=true;cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('resize',resize);renderer.dispose();overlay.remove();active=null}
  closeBtn.onclick=closeDomain;
  function loop(t){if(closed)return;raf=requestAnimationFrame(loop);const dt=Math.min(.04,(t-(last||t))/1000);last=t;attack=Math.max(0,attack-dt);let x=(keys.d?1:0)-(keys.a?1:0)+joy.x,z=(keys.s?1:0)-(keys.w?1:0)+joy.z;const len=Math.hypot(x,z);if(len>.05){x/=len;z/=len;player.position.x+=(Math.cos(yaw)*x+Math.sin(yaw)*z)*dt*7;player.position.z+=(-Math.sin(yaw)*x+Math.cos(yaw)*z)*dt*7;player.rotation.y=Math.atan2(x,z)+yaw}
   for(const u of undead){if(u.dead)continue;u.phase+=dt*u.speed;const tx=Math.cos(u.phase*.6)*12, tz=Math.sin(u.phase*.6)*12;u.mesh.position.x+=(tx-u.mesh.position.x)*dt*.25;u.mesh.position.z+=(tz-u.mesh.position.z)*dt*.25;u.mesh.rotation.y=Math.atan2(player.position.x-u.mesh.position.x,player.position.z-u.mesh.position.z);if(u.mesh.position.distanceTo(player.position)<1.6)playerHp=Math.max(0,playerHp-dt*4)}
   const desired=new T.Vector3(player.position.x+Math.sin(yaw)*9,player.position.y+5,player.position.z+Math.cos(yaw)*9);camera.position.lerp(desired,1-Math.exp(-dt*7));camera.lookAt(player.position.x,1.2,player.position.z);const count=document.getElementById('domainCount');if(count)count.textContent='Undead '+undead.filter(u=>!u.dead).length+' · Prisoner HP '+Math.round(playerHp);renderer.render(scene,camera);
   if(player.position.z<-37&&Math.abs(player.position.x)<5){help.textContent='THE BREACH IS OPEN · Your escape roll is handled by the living-world prison simulation. Return to the world to resolve the attempt.'}
  }raf=requestAnimationFrame(loop);active={close:closeDomain};
 }
 root.MurimDomain3D={open};
})(window);
