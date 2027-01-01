// Render-only deployment choreography. The game clock and combat are paused.
export function createInsertion(T,h){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
 const {scene,actors,player,mode,attack,limit,height,walls,objects,makeHeli}=h,search=mode==='Search & Destroy';
 const solids=walls.map(w=>{const o=objects.find(o=>o.type==='building'&&Math.abs(o.x-w.x)<.2&&Math.abs(o.z-w.z)<.2);return {...w,h:o?o.h+2:Math.max(5,Math.min(20,Math.max(w.w,w.d)*1.1))}});
 const grid=new Map(),cell=12;for(const w of solids){for(let x=Math.floor((w.x-w.w/2-6)/cell);x<=Math.floor((w.x+w.w/2+6)/cell);x++)for(let z=Math.floor((w.z-w.d/2-6)/cell);z<=Math.floor((w.z+w.d/2+6)/cell);z++){const k=x+':'+z;let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(w)}}
 const nearby=(x,z)=>grid.get(Math.floor(x/cell)+':'+Math.floor(z/cell))||[];
 const open=(x,z,r=0.8)=>Math.abs(x)<limit-3-r&&Math.abs(z)<limit-3-r&&!nearby(x,z).some(w=>Math.abs(x-w.x)<w.w/2+r&&Math.abs(z-w.z)<w.d/2+r);
 const ground=(x,z)=>V(x,height(x,z),z);
 const valid=(v,pad=.7)=>!nearby(v.x,v.z).some(w=>Math.abs(v.x-w.x)<w.w/2+pad&&Math.abs(v.z-w.z)<w.d/2+pad&&v.y<height(v.x,v.z)+w.h+pad)&&v.y>height(v.x,v.z)+.65;
 const clear=(a,b,margin=.7)=>{const n=Math.max(1,Math.ceil(a.distanceTo(b)/.65));for(let i=0;i<=n;i++)if(!valid(a.clone().lerp(b,i/n),margin))return false;return true};
 function nearOpen(c,r=1.5,max=30){
  for(let d=0;d<=max;d+=1.5)for(let k=0;k<(d?24:1);k++){const a=k*Math.PI/12,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;if(open(x,z,r))return ground(x,z)}
  return c.clone();
 }
 function landing(c){ // prefer a broad, unobstructed patch of street near the team's spawn
  for(const r of [5,3.7,2.3]){const v=nearOpen(c,r,40);if(open(v.x,v.z,r))return v}
  return nearOpen(c,1);
 }
 const snapshot=a=>{const u=a.g.userData,parts=[...(u.arms||[]),...(u.legs||[]),u.body].filter(Boolean);return {a,home:a.pos.clone(),rot:a.g.rotation.clone(),parts:parts.map(o=>({o,rot:o.rotation.clone(),pos:o.position.clone()})),weapon:u.held||u.gun,visible:(u.held||u.gun)?.visible}};
 function restorePose(m){for(const x of m.parts){x.o.rotation.copy(x.rot);x.o.position.copy(x.pos)}if(m.weapon)m.weapon.visible=m.visible;m.a.g.rotation.copy(m.rot)}
 const group=new T.Group();group.name='Insertion cinematic props';group.userData.noCull=true;scene.add(group);
 const ropeGeo=new T.CylinderGeometry(.048,.048,1,8),ropeMat=new T.MeshStandardMaterial({color:'#a18b59',roughness:.92}),clampMat=new T.MeshStandardMaterial({color:'#303c3c',metalness:.48,roughness:.5});
 const segments=18;
 function makeRope(heli,x,floor){const anchor=new T.Object3D();anchor.name='Fixed rope hardpoint';anchor.position.set(x,-.78,-.15);heli.add(anchor);
  const mount=new T.Mesh(new T.TorusGeometry(.12,.04,6,12),clampMat);mount.rotation.y=Math.PI/2;anchor.add(mount);
  const bits=Array.from({length:segments},()=>{const m=new T.Mesh(ropeGeo,ropeMat);group.add(m);return m});return {anchor,bits,floor,points:[]}}
 function makeSquad(team){
  const list=actors.filter(a=>a.team===team),c=landing(list[0].pos),heli=makeHeli();heli.name='Insertion helicopter';group.add(heli);
  const altitude=Math.max(18,...solids.filter(w=>Math.hypot(w.x-c.x,w.z-c.z)<12).map(w=>w.h+5));
  const angle=0, ropes=[-1.12,1.12].map((x,i)=>makeRope(heli,x,nearOpen(ground(c.x+x,c.z),.8,6)));
  const men=list.map((a,i)=>{const m=snapshot(a),r=ropes[i%2],a0=(i*2.399+team),d=2.3+Math.floor(i/2)*1.15;
   m.rope=r;m.delay=2.1+Math.floor(i/2)*.58;m.end=nearOpen(ground(r.floor.x+Math.cos(a0)*d,r.floor.z+Math.sin(a0)*d),.8,12);if(!clear(r.floor.clone().add(V(0,1,0)),m.end.clone().add(V(0,1,0)),.35))m.end=r.floor.clone();return m});
  let exit=V(0,0,0);outer:for(const d of [13,10,7,4])for(let i=0;i<16;i++){const a=i*Math.PI/8,q=ground(c.x+Math.sin(a)*d,c.z+Math.cos(a)*d);if(open(q.x,q.z,2.5)){exit=q.sub(c);exit.y=0;break outer}}return {team,c,heli,ropes,men,altitude,angle,exit};
 }
 const attackers=search?[attack]:[0,1],squads=attackers.filter(t=>actors.some(a=>a.team===t)).map(makeSquad);
 const defenders=search?actors.filter(a=>a.team!==attack).map((a,i)=>{const m=snapshot(a);const c=landing(a.pos),ang=i*2.399; m.start=a===player?a.pos.clone():nearOpen(ground(c.x+Math.cos(ang)*1.8,c.z+Math.sin(ang)*1.8),.8,8);
  m.end=a===player?a.pos.clone():nearOpen(ground(c.x+Math.cos(ang)*4.8,c.z+Math.sin(ang)*4.8),.8,12);if(!clear(m.start.clone().add(V(0,1,0)),m.end.clone().add(V(0,1,0)),.5))m.start=m.end.clone();return m}):[];
 const smokeGeo=new T.SphereGeometry(.55,7,5),smokeMaterial=new T.MeshBasicMaterial({color:'#414647',transparent:true,opacity:.42,depthWrite:false});
 const dustGeo=new T.SphereGeometry(.22,5,4),dustMat=new T.MeshBasicMaterial({color:'#c4b6a2',transparent:true,opacity:.22,depthWrite:false});const dust=Array.from({length:18},()=>{const m=new T.Mesh(dustGeo,dustMat);m.visible=false;group.add(m);return m});
 const smoke=Array.from({length:14},()=>{const m=new T.Mesh(smokeGeo,smokeMaterial);m.visible=false;group.add(m);return m});const flare=new T.Mesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:'#ff9442',transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending}));flare.visible=false;group.add(flare);
 const dropLen=Math.max(7.6,...squads.map(s=>s.men.at(-1).delay+3.3));const duration=search?2.4+dropLen+4.5:dropLen*squads.length+.35;
 let time=0,shotKey='',cameraPos=null,cameraGoal=null,cameraAt=-1,finished=false;
 const camera=new T.PerspectiveCamera(69,1,.15,550);camera.name='Insertion camera';
 function poseRunner(m,u,at,target){const a=m.a,g=a.g,ud=g.userData,dir=target.clone().sub(at);g.position.copy(at);g.visible=true;if(dir.lengthSq()>.012)g.rotation.y=Math.atan2(-dir.x,-dir.z);const moving=u<.99&&dir.lengthSq()>.01;
  for(let i=0;i<(ud.legs||[]).length;i++)ud.legs[i].rotation.x=moving?Math.sin(time*13+i*Math.PI)*.64:0;
  for(let i=0;i<(ud.arms||[]).length;i++)ud.arms[i].rotation.x=.55+(moving?Math.sin(time*13+i*Math.PI)*.28:0);
 }
 function ropePoints(r,t,extend){const top=r.anchor.getWorldPosition(V()),bot=r.floor,pts=[];
  for(let i=0;i<=segments;i++){const u=i/segments*extend,bend=Math.sin(Math.PI*u)*Math.sin(t*3-u*7);pts.push(top.clone().lerp(bot,u).add(V(bend*.37,0,Math.sin(t*2.4-u*5)*Math.sin(Math.PI*u)*.30)))}
  r.points=pts;for(let i=0;i<segments;i++){const p=pts[i],q=pts[i+1],m=r.bits[i],d=q.clone().sub(p);m.visible=extend>.015;m.position.copy(p).add(q).multiplyScalar(.5);m.scale.set(1,Math.max(.001,d.length()+.018),1);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}}
 function ropeAt(r,v){const u=clamp(v)*segments,i=Math.min(segments-1,Math.floor(u));return r.points[i].clone().lerp(r.points[i+1],u-i)}
 function positionSquad(s,t,crash=false){
  const helicopter=s.heli,approach=ease(t/1.65),departure=ease((t-dropLen)/2.2),crashT=clamp((t-dropLen-1.25)/2.85),y=s.c.y+s.altitude;
  helicopter.visible=t>=0&&t<dropLen+(search?4.6:1);
  helicopter.position.set(s.c.x+Math.sin(t*2)*.13,s.c.y+s.altitude+(1-approach)*12+Math.sin(t*2.7)*.16,s.c.z);
  helicopter.rotation.set(Math.sin(t*2)*.012,0,Math.cos(t*2.2)*.017);
  if(t>dropLen){const x=s.c.x+departure*s.exit.x,z=s.c.z+departure*s.exit.z;helicopter.position.x=x;helicopter.position.z=z;helicopter.position.y=y+departure*3;if(crash){helicopter.position.y=T.MathUtils.lerp(y+3,height(x,z)+1.7,ease(crashT));helicopter.rotation.x=crashT*.95;helicopter.rotation.z=crashT*1.25;helicopter.rotation.y=crashT*1.3}}
  helicopter.userData.rotor.rotation.y=time*24;
  helicopter.updateMatrixWorld(true);
  const extended=t<1.05||t>dropLen?0:ease((t-1.05)/.95);
  for(const r of s.ropes)ropePoints(r,t,extended);
  for(const m of s.men){const a=m.a,g=a.g,u=(t-m.delay)/2.1;g.visible=t>=0&&u>=0;if(u<0)continue;
   if(u<1){const v=clamp(u),pos=ropeAt(m.rope,T.MathUtils.lerp(.035,.93,v));g.position.copy(pos).add(V(0,-1.85,.22*(1-v)));g.position.y=Math.max(m.rope.floor.y,g.position.y);g.rotation.set(.12,0,Math.sin(t*3+v)*.09);const ud=g.userData;for(let i=0;i<(ud.arms||[]).length;i++){ud.arms[i].rotation.x=2.48;ud.arms[i].rotation.z=i===0?-.24:.24}for(let i=0;i<(ud.legs||[]).length;i++)ud.legs[i].rotation.x=-.3+Math.sin(t*5+i)*.12;if(m.weapon)m.weapon.visible=false}
   else{if(m.weapon)m.weapon.visible=m.visible;g.rotation.x=g.rotation.z=0;const k=ease((u-1)*1.65),at=m.rope.floor.clone().lerp(m.end,k);poseRunner(m,k,at,m.end)}}
  if(crash&&t>dropLen+1.25){for(let i=0;i<smoke.length;i++){const a=i*.9,m=smoke[i],q=crashT;m.visible=true;m.position.copy(helicopter.position).add(V(Math.sin(a)*q*2,q*4+i*.32,-q*i*.24));m.scale.setScalar(.55+q*1.6+i*.08)}flare.visible=crashT<.12||crashT>.76;flare.position.copy(helicopter.position);flare.scale.setScalar(.35+Math.max(0,1-Math.abs(crashT-.88)*7)*1.5+(crashT<.12?(1-crashT/.12)*1.1:0));flare.material.opacity=.18+Math.max(0,1-Math.abs(crashT-.88)*7)*.32}
 }
 function chooseCamera(key,target,angle,dist,up,minRatio=.42){
  const focus=target.clone(),candidate=(a,d=dist,y=up)=>focus.clone().add(V(Math.cos(a)*d,y,Math.sin(a)*d));
  let best=key===shotKey&&time<cameraAt&&cameraGoal&&clear(cameraGoal,focus,.35)?cameraGoal:null;
  if(!best){outer: for(const d of [dist,dist*.9,dist*.78,dist*.64,dist*.48,3,1.8].filter(d=>d>=dist*minRatio))for(const y of [up,up+3,up+7,up-2])for(const offset of [0,.25,-.25,.5,-.5,.9,-.9,1.5,-1.5,Math.PI]){const q=candidate(angle+offset,d,y);if(valid(q,1.1)&&clear(q,focus,.35)){best=q;break outer}}
  if(!best){const q=focus.clone().add(V(.4,Math.max(8,up),.4));for(let i=0;i<50&&!valid(q,1.1);i++)q.y+=1;best=q}cameraAt=time+.18;cameraGoal=best.clone()}
  if(key!==shotKey||!cameraPos){cameraPos=best;shotKey=key}else{const q=cameraPos.clone().lerp(best,.15);cameraPos=clear(cameraPos,q,.8)&&clear(q,focus,.35)?q:best}
  camera.position.copy(cameraPos);camera.lookAt(focus);
 }
 function tick(dt){if(finished)return;time=Math.min(duration,time+Math.max(0,dt));const first=search?2.4:0;
  for(const m of defenders){const u=m.a===player?1:ease(time/2.2);poseRunner(m,u,m.start.clone().lerp(m.end,u),m.end)}
  const idx=search?0:Math.min(squads.length-1,Math.floor(time/dropLen)),s=squads[idx];if(!s){return end()}
  const t=time-first-idx*dropLen;
  squads.forEach((x,i)=>positionSquad(x,time-first-i*dropLen,search));
  for(let i=0;i<dust.length;i++){const m=dust[i],a=i*2.399+time*.8,r=1.8+((time*2+i*.73)%6),x=s.c.x+Math.cos(a)*r,z=s.c.z+Math.sin(a)*r;m.visible=t>=.6&&t<dropLen&&open(x,z,.35);m.position.set(x,height(x,z)+.2+Math.sin(i+time*3)**2*.5,z);m.scale.set(1.6,.35,1)}
  let caption;
  if(search&&time<first){const m=defenders[Math.min(defenders.length-1,Math.floor(time/1.2))];const focus=m.a.g.position.clone().add(V(0,1.2,0));chooseCamera('defense'+Math.floor(time/1.2),focus,1.2+time*.35,7,3.1);caption='DEFENSE · TAKING POSITIONS'}
  else if(t<2.05){const target=s.heli.position.clone().add(V(0,-3,0));chooseCamera('approach'+idx,target,.9+t*.18,16,-.9);caption='HELICOPTER INSERTION · '+(s.team===player.team?'YOUR SQUAD':'ENEMY SQUAD')}
  else if(t<dropLen){
   const active=s.men.filter(m=>m.a.g.visible&&m.a.g.position.y>m.rope.floor.y+1.3),close=t>2.8&&t<4.8&&active.length;
   const focus=close?active[Math.floor(active.length/2)].a.g.position.clone().add(V(0,1.1,0)):s.c.clone().add(V(0,s.altitude*.53,0));
   chooseCamera((close?'descent-close':'ropes-wide')+idx,focus,.95+(t-2)*.14,close?8:Math.max(23,s.altitude*1.45),close?1.5:2.8,.76);
   caption='SQUAD DESCENDING · '+(s.team===player.team?'FRIENDLY':'ENEMY')
  }
  else if(search&&t<dropLen+.9){const m=defenders.find(m=>m.a!==player)||defenders[0],f=m.a.g.position.clone().add(V(0,1.2,0));chooseCamera('defense-reaction',f,1.1+(t-dropLen)*.3,8,2.4);caption='DEFENSE · HOLD THE LINE'}
  else{chooseCamera('departure',s.heli.position.clone().add(V(0,.4,0)),1.1+(t-dropLen)*.2,16,4,.65);caption=t<dropLen+1.25?'SQUAD ON THE GROUND · HELICOPTER DEPARTING':'HELICOPTER HIT · MOVE OUT'}
  h.caption(caption+' · '+mode.toUpperCase()+' · TAP TO SKIP');if(time>=duration)end()
 }
 function end(){if(finished)return;finished=true;
  for(const s of squads)for(const m of s.men){restorePose(m);m.a.pos.copy(m.end);m.a.goal.copy(m.end);m.a.g.position.copy(m.end);m.a.g.visible=true}
  for(const m of defenders){restorePose(m);m.a.pos.copy(m.end);m.a.goal.copy(m.end);m.a.g.position.copy(m.end);m.a.g.visible=true}
  group.removeFromParent();for(const o of [ropeGeo,ropeMat,clampMat,dustGeo,dustMat,smokeGeo,smokeMaterial,flare.geometry,flare.material])o.dispose();h.done();
 }
 return {tick,end,camera,group,get time(){return time},duration,squads,defenders,get finished(){return finished},cameraClear:()=>valid(camera.position,.5)};
}
