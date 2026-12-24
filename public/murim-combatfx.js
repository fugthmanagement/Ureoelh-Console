/* Combat feedback: screen blood, hit-direction arrow, blood bursts and slashes on NPCs, and a Qi guard dome.
   Everything is pooled: one instanced mesh for blood, a few slash planes, three DOM nodes. */
(function(root){
 const DROPS=140,SLASHES=6,hpSeen=new Map();
 let T,world,camera,blood,slashes=[],dome,ring,drops=[],next=0,nextSlash=0,screen,arrow,flash,lastHp=null,body=null,hurt=0,aim=0,guard=0,dummy,v;
 function build(three,w,cam){
  T=three;world=w;camera=cam;drops=[];slashes=[];next=nextSlash=0;hurt=aim=guard=0;lastHp=null;hpSeen.clear();screen?.remove();arrow?.remove();dummy=new T.Object3D();v=new T.Vector3();
  blood=new T.InstancedMesh(new T.TetrahedronGeometry(.13),new T.MeshBasicMaterial({color:'#b3121f'}),DROPS);blood.frustumCulled=false;
  dummy.scale.setScalar(0);dummy.updateMatrix();for(let i=0;i<DROPS;i++){blood.setMatrixAt(i,dummy.matrix);drops.push({life:0})}world.add(blood);
  for(let i=0;i<SLASHES;i++){const m=new T.Mesh(new T.RingGeometry(.75,1.05,20,1,0,Math.PI*.9),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.visible=false;world.add(m);slashes.push({m,life:0})}
  dome=new T.Group();
  const shell=new T.Mesh(new T.IcosahedronGeometry(1.7,1),new T.MeshBasicMaterial({transparent:true,opacity:.14,depthWrite:false,blending:T.AdditiveBlending}));
  const wire=new T.Mesh(new T.IcosahedronGeometry(1.74,1),new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));
  ring=new T.Mesh(new T.RingGeometry(1.7,2.05,32),new T.MeshBasicMaterial({transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.y=-1.3;
  dome.add(shell,wire,ring);dome.visible=false;world.add(dome);
  const d=root.document;
  screen=d.createElement('div');screen.id='bloodScreen';screen.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(150,0,12,.55) 100%)';
  flash=d.createElement('div');flash.style.cssText='position:absolute;inset:0';screen.append(flash);
  arrow=d.createElement('div');arrow.id='hitArrow';arrow.style.cssText='position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:5;opacity:0';
  const tip=d.createElement('div');tip.style.cssText='position:absolute;left:-26px;top:-31vh;width:0;height:0;border-left:26px solid transparent;border-right:26px solid transparent;border-bottom:34px solid #ff2b36;filter:drop-shadow(0 0 6px #900)';arrow.append(tip);
  d.body.append(screen,arrow);
 }
 function splats(n){
  const parts=[];for(let i=0;i<n;i++){const edge=Math.random()<.5,x=edge?(Math.random()<.5?Math.random()*18:82+Math.random()*18):Math.random()*100,y=edge?Math.random()*100:(Math.random()<.5?Math.random()*16:84+Math.random()*16),r=8+Math.random()*30;
   parts.push('radial-gradient(circle '+r+'px at '+x+'% '+y+'%,rgba(140,0,10,.9) 0 55%,transparent 60%)','radial-gradient(circle '+r/3+'px at '+(x+3)+'% '+(y+5)+'%,rgba(120,0,8,.85) 0 60%,transparent 65%)')}
  flash.style.background=parts.join(',');
 }
 function burst(x,y,z,n){
  for(let i=0;i<n;i++){const d=drops[next];d.i=next;next=(next+1)%DROPS;d.life=.55+Math.random()*.3;d.x=x;d.y=y;d.z=z;d.vx=(Math.random()-.5)*5;d.vy=1+Math.random()*4;d.vz=(Math.random()-.5)*5;d.s=.6+Math.random()}
 }
 function slash(x,y,z,color){
  const q=slashes[nextSlash];nextSlash=(nextSlash+1)%SLASHES;q.life=.22;q.m.visible=true;q.m.position.set(x,y,z);q.m.quaternion.copy(camera.quaternion);q.m.rotateZ(Math.random()*Math.PI*2);q.m.material.color.set(color);
 }
 function tick(dt,s,ground){
  if(!blood||!s)return;const hy=ground(s.x,s.z);
  const blocked=s.combatEvent==='Blocked'||s.combatEvent==='Perfect parry';
  if(body!==s.possessedBodyId){body=s.possessedBodyId;lastHp=null}const lost=lastHp===null?0:lastHp-s.hp;lastHp=s.hp;
  if(!s.soul&&lost>=2){
   const power=Math.min(1,lost/Math.max(20,(s.maxHp||100)*.2));hurt=Math.max(hurt,.45+power*.55);if(!blocked)splats(3+Math.round(power*5));
   burst(s.x,hy+1.6,s.z,6+Math.round(power*10));
   const foe=s.npcs.find(n=>n.id===s.lastAttackerId);
   if(foe&&Math.hypot(foe.x-s.x,foe.z-s.z)<35){v.set(foe.x-s.x,0,foe.z-s.z).applyQuaternion(camera.quaternion.clone().invert());aim=1.1;arrow.style.transform='rotate('+Math.atan2(v.x,-v.z)+'rad)'}
  }
  if(blocked){guard=.7;slash(s.x,hy+1.5,s.z,'#ffe9a8')}
  const holding=!s.soul&&((s.shield||0)>0||(s.parryWindow||0)>0);
  guard=Math.max(0,guard-dt);const show=!s.soul&&(holding||guard>0);dome.visible=show;
  if(show){const c=s.aura||'#62e5ca',k=1+guard*.35;dome.position.set(s.x,hy+1.4,s.z);dome.scale.setScalar(k);dome.rotation.y+=dt*1.6;for(const m of dome.children)m.material.color.set(c);ring.material.opacity=Math.min(.9,guard*1.6);ring.scale.setScalar(1+(.7-guard)*(guard>0?1.5:0))}
  for(const n of s.npcs){
   if(!n.arrived||n.region!==s.region||Math.abs(n.x-s.x)>45||Math.abs(n.z-s.z)>45){hpSeen.delete(n.id);continue}
   const was=hpSeen.get(n.id);hpSeen.set(n.id,n.hp);
   if(was!==undefined&&was-n.hp>=2){const y=ground(n.x,n.z)+1.6,heavy=was-n.hp>(n.maxHp||100)*.2||n.hp<=0;burst(n.x,y,n.z,heavy?18:8);slash(n.x,y,n.z,heavy?'#ff6a6a':'#ffffff')}
  }
  let moved=false;
  for(const d of drops){if(d.life<=0)continue;moved=true;d.life-=dt;d.vy-=14*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const floor=ground(d.x,d.z)+.05;if(d.y<floor){d.y=floor;d.vx=d.vz=0;d.vy=0}
   dummy.position.set(d.x,d.y,d.z);dummy.scale.setScalar(d.life>0?d.s*Math.min(1,d.life*3):0);dummy.rotation.set(d.x*3,d.z*3,0);dummy.updateMatrix();blood.setMatrixAt(d.i,dummy.matrix)}
  if(moved)blood.instanceMatrix.needsUpdate=true;
  for(const q of slashes){if(q.life<=0)continue;q.life-=dt;q.m.material.opacity=Math.max(0,q.life/.22);q.m.scale.setScalar(1+(.22-q.life)*4);if(q.life<=0)q.m.visible=false}
  hurt=Math.max(0,hurt-dt*.8);screen.style.opacity=s.soul?0:hurt;
  aim=Math.max(0,aim-dt);arrow.style.opacity=s.soul?0:Math.min(1,aim*1.5);
 }
 root.MurimCombatFx={build,tick};
})(typeof window==='undefined'?globalThis:window);
