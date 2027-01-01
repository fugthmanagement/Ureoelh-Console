/* Fictional game rig: bounded hinge joints, inertial hit accents, and visual-only grounded ragdoll.
   Bodies remain outside actor physics: no damage, collision or scoring changes. */
export function createCharacterMotion(T,{scene,ground,walkable}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const up=V(0,1,0),down=V(0,-1,0),q=new T.Quaternion(),axis=V(),world=V(),sample=V(),local=V(),m=new T.Matrix4();
 const active=new Map(),MAX=18;
 let kill=null;
 // Preserve the original mesh placement, with separate lower-leg and lower-arm hinge groups.
 function articulate(u){
  if(!u?.body||u.hinges)return u;
  const hinges={arms:[],legs:[]};u.hinges=hinges;
  for(const kind of ['arms','legs'])for(const part of u[kind]||[]){
   const hinge=new T.Group(),a=kind==='arms',pivot=a?-.27:-.42;
   hinge.position.y=pivot;part.add(hinge);
   for(const o of [...part.children])if(o!==hinge&&o.isMesh&&o.position.y<(a?-.245:-.31)){
    part.remove(o);o.position.y-=pivot;hinge.add(o);
   }
   hinges[kind].push(hinge);
  }
  return u;
 }
 function neutral(u){if(!u)return;for(const list of [u.hinges?.arms,u.hinges?.legs])for(const h of list||[])h.rotation.set(0,0,0);for(const a of u.arms||[])a.scale.setScalar(1)}
 // Solve the existing two-segment arm against a grip point, with outward elbow pole,
 // fixed lengths and a bounded flex angle. No per-frame mesh stretching.
 function grip(u,index,gripPoint,handAxis){
  const arm=u.arms[index],hinge=u.hinges?.arms[index];
  if(!hinge){const d=gripPoint.clone().sub(arm.position);arm.quaternion.setFromUnitVectors(handAxis,d.normalize());return}
  const A=.27,B=Math.hypot(.16,.18),rest=V(0,-.16,-.18).normalize(),toward=gripPoint.clone().sub(arm.position);
  const actual=toward.length();if(actual<.0001)return;toward.multiplyScalar(1/actual);
  const dist=clamp(actual,.19,A+B-.008),proj=(A*A-B*B+dist*dist)/(2*dist),bend=Math.sqrt(Math.max(0,A*A-proj*proj));
  const pole=V(index===0?-.55:.55,-1,.17).addScaledVector(toward,-V(index===0?-.55:.55,-1,.17).dot(toward));
  if(pole.lengthSq()<.005)pole.set(index===0?-1:1,0,0);pole.normalize();
  const upper=toward.clone().multiplyScalar(proj).addScaledVector(pole,bend).normalize(),elbow=upper.clone().multiplyScalar(A),fore=toward.clone().multiplyScalar(dist).sub(elbow).normalize();
  // The upper and forearm define a stable plane. The local elbow only rotates around X.
  const x=upper.clone().cross(fore);if(x.lengthSq()<1e-5)x.set(1,0,0);else x.normalize();
  const y=upper.clone().negate(),z=x.clone().cross(y).normalize();
  m.makeBasis(x,y,z);arm.quaternion.setFromRotationMatrix(m);arm.scale.setScalar(1);
  const forward=fore.clone().applyQuaternion(q.copy(arm.quaternion).invert()),restAngle=Math.atan2(-rest.z,-rest.y),desiredAngle=Math.atan2(-forward.z,-forward.y);
  hinge.rotation.set(clamp(desiredAngle-restAngle,-.42,1.58),0,0);
 }
 function reset(a){
  const s=active.get(a);if(s?.orphan)scene.remove(a.g);active.delete(a);a.motionHit=null;a.motionForce=null;a.motionCelebrate=null;
  const u=a.g.userData;neutral(u);a.g.rotation.x=a.g.rotation.z=0;u.body.rotation.set(0,0,0);u.body.position.set(0,0,0);u.body.scale.setScalar(1);u.body.visible=true;if(a.distant)a.distant.visible=false;
  for(const o of [...(u.arms||[]),...(u.legs||[])])o.rotation.set(0,0,0);
  if(u.gun)u.gun.visible=true;
  if(kill?.victim===a)kill=null;
 }
 function hit(a,n,by,critical,point=null){
  if(!a?.g||!a.alive||a.downed)return;const origin=point||V(0,critical?1.7:1.1,0).add(a.pos);
  const side=local.copy(origin).sub(a.pos).applyAxisAngle(up,-a.g.rotation.y).x;
  const dir=by?.pos?axis.copy(a.pos).sub(by.pos).normalize():axis.set(0,0,1);
  a.motionForce={amount:n,side,dir:dir.clone()};a.motionHit={t:0,time:.26+Math.min(.13,n*.001),power:clamp(n/85,.08,.48),side:side<-.08?-1:side>.08?1:dir.x<0?-1:1,arm:origin.y-a.pos.y>1.0,front:dir.z>=0?1:-1};
 }
 // Living hit animation: short elastic recoil and joint motion, with no movement or aim snap.
 function celebrate(by,victim,clock){
  if(!by?.g||!by.alive||by.downed||by.remote||by.isZombie||by.team===victim.team||by.pos.distanceTo(victim.pos)>6)return;
  by.motionCelebrate={start:clock,until:clock+1.05};
 }
 function live(a,u,dt,clock){
  if(!a.alive||a.downed)return;
  const e=a.motionCelebrate;if(e){if(clock>e.until)a.motionCelebrate=null;else if(!a.target?.alive&&a.moving<.06){const k=Math.sin((clock-e.start)*Math.PI*3.8)**2;u.body.position.y-=k*.27;for(let i=0;i<2;i++){u.legs[i].rotation.x+=k*.42;if(u.hinges?.legs[i])u.hinges.legs[i].rotation.x-=k*.72}}}
  const s=a.motionHit;if(!s)return;s.t+=dt;if(s.t>=s.time){a.motionHit=null;return;}
  const t=s.t/s.time,amp=s.power*Math.sin(Math.PI*t)*(1-t*.55);
  u.body.rotation.x+=amp*.24*s.front;u.body.rotation.z=clamp(u.body.rotation.z+amp*.12*s.side,-.28,.28);
  const j=s.side<0?0:1,arm=u.arms?.[j],hinge=u.hinges?.arms[j];
  if(s.arm&&arm){arm.rotation.z=clamp(arm.rotation.z+amp*.20*s.side,-1.35,1.35);if(hinge)hinge.rotation.x=clamp(hinge.rotation.x+amp*.22,-.42,1.58)}
 }
 function die(a,n,by,orphan=false){
  if(!a?.g||active.has(a))return;
  if(active.size>=MAX){const first=[...active.entries()].find(([x])=>x!==a);if(first){const [b,s]=first;if(s.orphan)scene.remove(b.g);else b.g.visible=false;active.delete(b)}}
  const u=a.g.userData,yaw=a.g.rotation.y,dir=by?.pos?V().subVectors(a.pos,by.pos):V(Math.sin(yaw)*.3,0,Math.cos(yaw));dir.y=0;if(dir.lengthSq()<.01)dir.set(0,0,1);dir.normalize();
  const d=dir.clone().applyAxisAngle(up,-yaw),power=clamp(Math.max(n,a.motionForce?.amount||0)/65,.35,1.1),pelvis=a.pos.clone().add(V(0,.86+(u.body.position.y||0),0));
  const s={a,orphan,yaw,age:0,hold:orphan?2.7:4.5,root:pelvis,velocity:dir.multiplyScalar(power*.7).add(V(0,.12,0)),rx:u.body.rotation.x||0,rz:0,wx:-d.z*1.9*power,wz:(d.x+(a.motionForce?.side||0)*.23)*2.2*power,contacts:0,
   joints:[...(u.arms||[]),...(u.legs||[])].map((o,i)=>({o,x:clamp(o.rotation.x,-1.5,1.5),z:clamp(o.rotation.z,-.8,.8),vx:(i%2?1:-1)*(.75+power*.55),vz:(i%2?-1:1)*.6,h:0,vh:.5+power*.7}))};
  if(u.gun)u.gun.visible=false;if(u.held)u.held.visible=false;
  active.set(a,s);pose(s);
 }
 function pose(s){
  const a=s.a,u=a.g.userData;const g=a.g;g.visible=true;g.position.copy(s.root);g.rotation.set(0,s.yaw,0);u.body.visible=true;if(a.distant)a.distant.visible=false;
  u.body.rotation.set(s.rx,0,s.rz);u.body.scale.setScalar(1);u.body.position.copy(V(0,-.86,0).applyEuler(u.body.rotation));
  for(let j=0;j<s.joints.length;j++){const jnt=s.joints[j],isArm=j<(u.arms?.length||0),hinge=isArm?u.hinges?.arms[j]:u.hinges?.legs[j-(u.arms?.length||0)];jnt.o.rotation.set(jnt.x,0,jnt.z);jnt.o.scale.setScalar(1);if(hinge)hinge.rotation.set(jnt.h,0,0);}
  g.updateMatrixWorld(true);
  // Ground contact samples actual model joint positions: pelvis, head, elbows, hands, knees, feet.
  let penetration=0;
  const contact=(part,x,y,z,r)=>{sample.set(x,y,z);part.localToWorld(sample);penetration=Math.max(penetration,ground(sample.x,sample.z)+r-sample.y)};
  contact(u.body,0,.86,0,.13);contact(u.body,0,1.72,0,.16);contact(u.body,0,1.3,0,.17);
  for(let i=0;i<(u.arms||[]).length;i++){const a=u.arms[i],h=u.hinges?.arms[i];contact(a,0,-.25,0,.08);if(h)contact(h,0,-.16,-.18,.07);else contact(a,0,-.42,-.18,.07)}
  for(let i=0;i<(u.legs||[]).length;i++){const l=u.legs[i],h=u.hinges?.legs[i];contact(l,0,-.42,0,.08);if(h)contact(h,0,-.36,-.06,.09);else contact(l,0,-.79,-.06,.09)}
  return penetration;
 }
 function step(s,dt){
  const a=s.a,u=a.g.userData;s.age+=dt;let speed=Math.exp(-dt*1.7),fallDir=(Math.abs(s.wz)>.3?0:Math.sign(s.wx)||1);
  s.velocity.y-=9.5*dt;const nx=s.root.x+s.velocity.x*dt,nz=s.root.z+s.velocity.z*dt;
  if(walkable(nx,s.root.z,.3))s.root.x=nx;else s.velocity.x*=-.12;
  if(walkable(s.root.x,nz,.3))s.root.z=nz;else s.velocity.z*=-.12;
  s.root.y+=s.velocity.y*dt;
  // Gravity-assisted rotation and independently inertial limbs; hinges enforce anatomical game limits.
  const targetZ=Math.abs(s.wz)>.05?Math.sign(s.wz)*1.46:s.rz,targetX=fallDir?fallDir*1.47:s.rx;
  if(s.age<.9){s.wx+=(targetX-s.rx)*dt*6;s.wz+=(targetZ-s.rz)*dt*6;}
  s.wx*=speed;s.wz*=speed;s.rx=clamp(s.rx+s.wx*dt,-1.57,1.57);s.rz=clamp(s.rz+s.wz*dt,-1.50,1.50);
  // Combined tilt never exceeds just beyond horizontal.
  let tilt=Math.hypot(s.rx,s.rz);if(tilt>1.66){s.rx*=1.66/tilt;s.rz*=1.66/tilt;s.wx*=.45;s.wz*=.45}
  for(let i=0;i<s.joints.length;i++){const j=s.joints[i],arm=i<(u.arms?.length||0);
   j.vx+=(Math.sin(s.rx+j.x)*1.9-j.x*.7)*dt;j.vz+=(-j.z*.8+Math.sin(s.rz)*.6)*dt;j.vh+=(arm?.7:-.95)*dt;
   j.vx*=speed;j.vz*=speed;j.vh*=speed;j.x=clamp(j.x+j.vx*dt,arm?-1.55:-1.25,arm?1.85:1.12);j.z=clamp(j.z+j.vz*dt,arm?-.95:-.43,arm?.95:.43);j.h=clamp(j.h+j.vh*dt,arm?-.42:-1.6,arm?1.58:.08);
  }
  const penetration=pose(s);if(penetration>0){s.root.y+=penetration;s.velocity.y=Math.max(0,-s.velocity.y*.12);s.velocity.x*=.85;s.velocity.z*=.85;if(s.age>.52){s.wx*=.91;s.wz*=.91;for(const j of s.joints){j.vx*=.88;j.vz*=.88;j.vh*=.88}}s.contacts++;pose(s)}
 }
 function tick(dt){for(const [a,s] of active){if(a.alive){reset(a);continue}if(s.age>s.hold){if(s.orphan){scene.remove(a.g);active.delete(a)}else a.g.visible=false;continue}const n=Math.max(1,Math.min(3,Math.ceil(dt/.025))),stepDt=Math.min(dt,.075)/n;for(let i=0;i<n;i++)step(s,stepDt)}}
 function corpse(a){const s=active.get(a);if(!s)return false;if(s.age<=s.hold)return true;return false}
 function clear(){for(const [a,s] of active)if(s.orphan)scene.remove(a.g);active.clear();kill=null}
 function capture(victim,attacker,eyeY,clock){
  const target=victim.pos.clone().add(V(0,Math.max(.45,eyeY*.75),0));
  const start=attacker&&attacker!==victim?attacker.pos.clone().add(V(0,attacker.downed?.5:attacker.stance===1?1.05:1.62,0)):null;
  kill={victim,attacker,time:clock,start,target,yaw:attacker?.g.rotation.y||victim.g.rotation.y};
 }
 function view(cam,victim,attacker,clock){
  if(!kill||kill.victim!==victim)return false;
  const age=clock-kill.time,live=age>1.3&&attacker&&attacker!==victim&&attacker.alive;
  if(kill.start){cam.position.copy(live?attacker.pos.clone().add(V(0,attacker.downed?.5:attacker.stance===1?1.05:1.62,0)):kill.start);
    const look=live?V(-Math.sin(attacker.g.rotation.y),0,-Math.cos(attacker.g.rotation.y)):kill.target.clone().sub(cam.position);if(look.lengthSq()<.01)look.set(0,0,-1);cam.lookAt(cam.position.clone().add(look.normalize()));return true}
  // Environmental elimination: short obstacle-safe view from behind the body.
  const at=victim.pos.clone().add(V(0,.65,0)),want=at.clone().add(V(Math.sin(kill.yaw)*2.5,1.4,Math.cos(kill.yaw)*2.5));
  for(let f=1;f>=0;f-=.17){world.copy(at).lerp(want,f);if(walkable(world.x,world.z,.17)){cam.position.copy(world);cam.lookAt(at);return true}}
  cam.position.copy(at).add(V(0,2,0));cam.lookAt(at);return true
 }
 return {articulate,neutral,grip,reset,hit,live,die,tick,corpse,clear,capture,view,celebrate,get active(){return active.size},state:a=>active.get(a)||null};
}
