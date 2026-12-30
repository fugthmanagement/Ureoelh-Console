// Ragdoll: whoever goes down is thrown, spins, bounces off the ground and walls, knocks others over, flails, then gets up.
import {G,move} from './city3d.js?v=307';
const bodies=new Map(),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const joint=(j,vx,vz,side,arm)=>({j,x:j.rotation.x,z:j.rotation.z,vx,vz,side,arm});
const stats={wall:0,vehicle:0,ground:0,body:0};
function start(g,push,opts={}){if(!g?.arms||!g?.legs||g.parent!==G.scene)return;const h=(G.car?.g||G.ride?.g||G.hero).position,dx=g.position.x-h.x,dz=g.position.z-h.z,d=Math.hypot(dx,dz)||1,car=G.car&&d<7;
 const speed=clamp(Number(push??(car?7:4))*rnd(.96,1.04)||4,1.5,24);
 const floor=G.habitatFloors?.active,baseY=g===G.hero&&floor?floor.y:floor&&g.position.y>=floor.y-.5&&Math.abs(g.position.x-floor.e.b.x)<floor.e.b.w/2&&Math.abs(g.position.z-floor.e.b.z)<floor.e.b.d/2?floor.y:G.landHeight?.(g.position.x,g.position.z)||0;
 const away=Number.isFinite(opts.yaw)?opts.yaw:g===G.hero?g.rotation.y+Math.PI:Math.atan2(dx/d,dz/d)+rnd(-.3,.3);
 bodies.set(g,{vx:Math.sin(away)*speed,vz:Math.cos(away)*speed,baseY,floorBound:!!(floor&&Math.abs(baseY-floor.y)<.1),ceiling:floor?.ceilingHeight||0,y:Math.max(.05,(g.position.y||0)-baseY),vy:clamp(speed*.55,2.8,9),tilt:0,spin:-clamp(speed*.9,4,12),yaw:away+Math.PI,roll:rnd(-1,1),rollV:rnd(-1,1)*speed*.5,yawV:rnd(-1,1)*speed*.25,up:0,hit:new Set([g]),
  limbs:[...g.arms.map((j,i)=>joint(j,rnd(-18,6),(i?1:-1)*rnd(4,16),i?1:-1,true)),...g.legs.map((j,i)=>joint(j,rnd(-13,13),(i?1:-1)*rnd(2,9),i?1:-1,false))]})}
function step(g,b,dt,left){if(g===G.hero&&b.floorBound&&G.habitatFloors?.active?.y!==b.baseY){b.baseY=0;b.y=.28}g.rotation.order='YXZ';b.vy-=19*dt;b.y+=b.vy*dt;if(b.floorBound&&b.ceiling>0&&b.y>b.ceiling-.65){b.y=Math.max(.30,b.ceiling-.65);b.vy=-Math.abs(b.vy)*.35;stats.wall++}
 const p=g.position,bx=p.x,bz=p.z,proxy={x:bx,y:b.baseY,z:bz};
 // Horizontal collision runs at the occupied walkable floor, not the flying
 // mesh's vertical offset. This keeps upper-floor walls and closed doors solid.
 // Ragdolls stop/reflect instead of invoking move()'s saved-position recovery
 // (which can snap a character out of a wall). Sweep only physically clear steps.
 const steps=Math.max(1,Math.ceil(Math.hypot(b.vx*dt,b.vz*dt)/.23));for(let i=0;i<steps;i++){const dx=b.vx*dt/steps,dz=b.vz*dt/steps;if(!G.blocked(proxy.x+dx,proxy.z,.42,proxy.y))proxy.x+=dx;if(!G.blocked(proxy.x,proxy.z+dz,.42,proxy.y))proxy.z+=dz}p.x=proxy.x;p.z=proxy.z;
 const blockedX=Math.abs(b.vx*dt)>.01&&Math.abs(p.x-bx)<Math.abs(b.vx*dt)*.15,blockedZ=Math.abs(b.vz*dt)>.01&&Math.abs(p.z-bz)<Math.abs(b.vz*dt)*.15;
 if(blockedX){b.vx*=-.38;b.spin*=-.30;b.rollV+=rnd(-2,2);stats.wall++}
 if(blockedZ){b.vz*=-.38;b.spin*=-.30;b.rollV+=rnd(-2,2);stats.wall++}
 let speed=Math.hypot(b.vx,b.vz);
 // Game vehicle collider contacts reflect and damp motion; no second HP
 // deduction or fictional explosion occurs just because a body touched a car.
 if(speed>.25&&b.baseY<1.45&&b.y<2.0)for(const c of [...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])]){
  if(c.dead||c.sunk||!c.g?.parent||c.g.visible===false||Math.hypot(p.x-c.g.position.x,p.z-c.g.position.z)>3.5)continue;
  const hit=G.vehiclePhysics?.bodyOverlap?.(c,{x:p.x,z:p.z,y:b.baseY+b.y});if(!hit)continue;
  const dx=p.x-c.g.position.x,dz=p.z-c.g.position.z,len=Math.hypot(dx,dz)||1,nx=dx/len,nz=dz/len,dot=b.vx*nx+b.vz*nz;
  if(dot<0){p.x=bx;p.z=bz;b.vx=(b.vx-1.6*dot*nx)*.55;b.vz=(b.vz-1.6*dot*nz)*.55;b.spin*=.55;stats.vehicle++;b.hit.add(c.g);break}
 }
 speed=Math.hypot(b.vx,b.vz);
 /* Bumping another visible game actor produces a bounded stun only. */
 if(speed>5)for(const n of G.people||[]){const o=n.g;if(!o||b.hit.has(o)||n.down>0||n.vehicle||n.emergencyCase||o.parent!==G.scene||o===G.hero||Math.abs(o.position.y-b.baseY)>1.4)continue;if(Math.hypot(o.position.x-p.x,o.position.z-p.z)<.85){b.hit.add(o);n.down=1.10;start(o,Math.min(4,speed*.48),{yaw:b.yaw+Math.PI});b.vx*=.65;b.vz*=.65;stats.body++;break}}
 if(b.y<=.28&&b.vy<=0){b.y=.28;if(b.vy<-2){stats.ground++;for(const l of b.limbs){l.vx+=rnd(-4,4);l.vz+=l.side*rnd(0,4)}b.vy*=-.36;b.spin*=.55}else b.vy=0;const drag=Math.exp(-dt*(speed>9?2.6:7));b.vx*=drag;b.vz*=drag;b.rollV*=Math.exp(-dt*6);b.yawV*=Math.exp(-dt*6)}
 const air=b.y>.34;b.yaw+=b.yawV*dt;b.roll+=b.rollV*dt;if(!air&&speed<3)b.roll+=(Math.round(b.roll/6.283)*6.283-b.roll)*Math.min(1,dt*6);
 /* gravity pulls the body over until it lies flat */
 b.spin+=-9*dt;b.tilt+=b.spin*dt;if(air&&speed>9){}else if(b.tilt<-Math.PI/2){b.tilt=-Math.PI/2;b.spin=Math.abs(b.spin)>2?-b.spin*.25:0}if(b.tilt>0){b.tilt=0;b.spin=0}
 for(const l of b.limbs){const rx=air?0:l.arm?-2.3:0,rz=air?0:l.side*(l.arm?.9:.3);l.vx+=((air?0:rx-l.x)*22-l.vx*(air?.7:5))*dt;l.vz+=((air?l.side*1.2-l.z:rz-l.z)*(air?5:12)-l.vz*(air?.7:4.5))*dt;l.x=clamp(l.x+l.vx*dt,-3.1,1.8);l.z=clamp(l.z+l.vz*dt,-2,2);l.j.rotation.x=l.x;l.j.rotation.z=l.z}
 /* last moment of being down: push yourself back up */
 const k=left<.55?clamp(left/.55,0,1):1;g.position.y=b.baseY+b.y*k;g.rotation.set(b.tilt*k,b.yaw,(air?b.roll:b.roll*.3)*k);if(k<1)for(const l of b.limbs){l.j.rotation.x=l.x*k;l.j.rotation.z=l.z*k}}
function stop(g){const b=bodies.get(g);if(!b)return;bodies.delete(g);if(g.parent!==G.scene)return;for(const l of b.limbs)l.j.rotation.set(0,0,0);g.rotation.x=g.rotation.z=0;g.position.y=(G.habitatFloors?.active?.y===b.baseY?b.baseY:G.landHeight?.(g.position.x,g.position.z))??b.baseY??0}
let heroDown=0,hp=100,lastSerial=0,saveRef=G.s;
G.hooks.push(dt=>{if(!G.playing)return;if(G.s!==saveRef){for(const g of [...bodies.keys()])stop(g);heroDown=0;hp=G.s.hp??100;saveRef=G.s;lastSerial=G.injury?.heroSerial||0}const seen=new Map();
 for(const n of [...(G.people||[]),...(G.police?.squad||[])]){const g=n.g;if(!g?.arms||g.parent!==G.scene||!(n.down>0)||n.emergencyCarried||n.dead)continue;seen.set(g,n.down);if(!bodies.has(g))start(g)}
 const now=G.s.hp??100,hit=hp-now,serial=G.injury?.heroSerial||0;hp=now;if(serial===lastSerial&&!G.car&&!G.ride&&!G.swim&&heroDown<=0&&hit>=25){heroDown=1.1;start(G.hero,4)}lastSerial=serial;
 if(heroDown>0){heroDown-=dt;if(heroDown>0&&!G.car&&!G.ride){seen.set(G.hero,heroDown);G.resetMovement?.()}}G.heroDown=Math.max(0,heroDown,G.emergencyServices?.playerWaiting?1:0);
 for(const [g,b] of bodies){if(!seen.has(g)||g.parent!==G.scene)stop(g);else{const n=Math.max(1,Math.ceil(dt/.025));for(let i=0;i<n;i++)step(g,b,dt/n,seen.get(g))}}});
function launch(g,{speed=4,yaw,seconds=1.2,actor=null}={}){if(!g?.arms||!g?.legs||g.parent!==G.scene)return false;const n=actor?.g===g?actor:(G.people||[]).find(n=>n.g===g);if(g===G.hero){heroDown=G.heroDown=Math.max(heroDown,seconds);G.resetMovement?.()}else if(n)n.down=Math.max(n.down||0,seconds);else return false;if(!bodies.has(g))start(g,clamp(speed,1.5,24),{yaw});return true}
function reset(g){stop(g);if(g===G.hero){heroDown=G.heroDown=0;hp=G.s.hp??100;lastSerial=G.injury?.heroSerial||0}}
G.ragdoll={start,launch,reset,bodies,stats:()=>({...stats})};
