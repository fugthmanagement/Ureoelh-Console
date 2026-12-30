// Ragdoll: whoever goes down is thrown, spins, bounces off the ground and walls, knocks others over, flails, then gets up.
import {G,move} from './city3d.js?v=304';
const bodies=new Map(),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const joint=(j,vx,vz,side,arm)=>({j,x:j.rotation.x,z:j.rotation.z,vx,vz,side,arm});
const FORCE={Fists:4,Bat:8,Pistol:6,Revolver:8,Uzi:5,SMG:5.5,Shotgun:13,Carbine:9};
function start(g,push,opts={}){if(!g?.arms||!g?.legs)return;const h=(G.car?.g||G.ride?.g||G.hero).position,dx=g.position.x-h.x,dz=g.position.z-h.z,d=Math.hypot(dx,dz)||1,car=G.car&&d<7;
 const speed=push??(car?clamp(6+Math.abs(G.car.v||0)*.7,6,24):(FORCE[G.s.weapon||'Fists']||4)*rnd(.8,1.25));
 const floor=G.habitatFloors?.active,baseY=g===G.hero&&floor?floor.y:floor&&g.position.y>=floor.y-.5&&Math.abs(g.position.x-floor.e.b.x)<floor.e.b.w/2&&Math.abs(g.position.z-floor.e.b.z)<floor.e.b.d/2?floor.y:0;
 const away=Number.isFinite(opts.yaw)?opts.yaw:g===G.hero?g.rotation.y+Math.PI:Math.atan2(dx/d,dz/d)+rnd(-.3,.3);
 bodies.set(g,{vx:Math.sin(away)*speed,vz:Math.cos(away)*speed,baseY,y:Math.max(.05,(g.position.y||0)-baseY),vy:clamp(speed*.55,2.8,9),tilt:0,spin:-clamp(speed*.9,4,12),yaw:away+Math.PI,roll:rnd(-1,1),rollV:rnd(-1,1)*speed*.5,yawV:rnd(-1,1)*speed*.25,up:0,hit:new Set([g]),
  limbs:[...g.arms.map((j,i)=>joint(j,rnd(-18,6),(i?1:-1)*rnd(4,16),i?1:-1,true)),...g.legs.map((j,i)=>joint(j,rnd(-13,13),(i?1:-1)*rnd(2,9),i?1:-1,false))]})}
function step(g,b,dt,left){if(g===G.hero&&b.baseY>0&&G.habitatFloors?.active?.y!==b.baseY){b.baseY=0;b.y=.28}g.rotation.order='YXZ';b.vy-=19*dt;b.y+=b.vy*dt;
 const p=g.position,bx=p.x,bz=p.z;move(p,b.vx*dt,b.vz*dt);
 /* hit a wall: bounce back off it */
 if(Math.abs(b.vx*dt)>.01&&p.x===bx){b.vx*=-.45;b.spin*=-.4;b.rollV+=rnd(-4,4)}if(Math.abs(b.vz*dt)>.01&&p.z===bz){b.vz*=-.45;b.spin*=-.4;b.rollV+=rnd(-4,4)}
 const speed=Math.hypot(b.vx,b.vz);
 /* a flying body takes people down with it */
 if(speed>6)for(const n of G.people||[]){const o=n.g;if(!o||b.hit.has(o)||n.down>0||n.vehicle||n.g.parent!==G.scene||o===G.hero)continue;if(Math.hypot(o.position.x-p.x,o.position.z-p.z)<1){b.hit.add(o);n.down=2.4;start(o,speed*.6);b.vx*=.7;b.vz*=.7}}
 if(b.y<=.28&&b.vy<=0){b.y=.28;if(b.vy<-2){for(const l of b.limbs){l.vx+=rnd(-4,4);l.vz+=l.side*rnd(0,4)}b.vy*=-.36;b.spin*=.55}else b.vy=0;const drag=Math.exp(-dt*(speed>9?2.6:7));b.vx*=drag;b.vz*=drag;b.rollV*=Math.exp(-dt*6);b.yawV*=Math.exp(-dt*6)}
 const air=b.y>.34;b.yaw+=b.yawV*dt;b.roll+=b.rollV*dt;if(!air&&speed<3)b.roll+=(Math.round(b.roll/6.283)*6.283-b.roll)*Math.min(1,dt*6);
 /* gravity pulls the body over until it lies flat */
 b.spin+=-9*dt;b.tilt+=b.spin*dt;if(air&&speed>9){}else if(b.tilt<-Math.PI/2){b.tilt=-Math.PI/2;b.spin=Math.abs(b.spin)>2?-b.spin*.25:0}if(b.tilt>0){b.tilt=0;b.spin=0}
 for(const l of b.limbs){const rx=air?0:l.arm?-2.3:0,rz=air?0:l.side*(l.arm?.9:.3);l.vx+=((air?0:rx-l.x)*22-l.vx*(air?.7:5))*dt;l.vz+=((air?l.side*1.2-l.z:rz-l.z)*(air?5:12)-l.vz*(air?.7:4.5))*dt;l.x=clamp(l.x+l.vx*dt,-3.1,1.8);l.z=clamp(l.z+l.vz*dt,-2,2);l.j.rotation.x=l.x;l.j.rotation.z=l.z}
 /* last moment of being down: push yourself back up */
 const k=left<.55?clamp(left/.55,0,1):1;g.position.y=b.baseY+b.y*k;g.rotation.set(b.tilt*k,b.yaw,(air?b.roll:b.roll*.3)*k);if(k<1)for(const l of b.limbs){l.j.rotation.x=l.x*k;l.j.rotation.z=l.z*k}}
function stop(g){const b=bodies.get(g);bodies.delete(g);for(const l of b.limbs)l.j.rotation.set(0,0,0);g.rotation.x=g.rotation.z=0;g.position.y=g===G.hero&&G.habitatFloors?.active?.y!==b.baseY?0:b.baseY||0}
let heroDown=0,hp=100;
G.hooks.push(dt=>{if(!G.playing)return;const seen=new Map();
 for(const n of [...(G.people||[]),...(G.police?.squad||[])]){const g=n.g;if(!g?.arms||!(n.down>0)||n.emergencyCarried)continue;seen.set(g,n.down);if(!bodies.has(g))start(g)}
 const now=G.s.hp??100,hit=hp-now;hp=now;if(!G.car&&!G.ride&&!G.swim&&heroDown<=0&&hit>=25){heroDown=1.8;start(G.hero)}
 if(heroDown>0){heroDown-=dt;if(heroDown>0&&!G.car&&!G.ride){seen.set(G.hero,heroDown);G.resetMovement?.()}}G.heroDown=Math.max(0,heroDown);
 for(const [g,b] of bodies){if(!seen.has(g))stop(g);else{const n=Math.max(1,Math.ceil(dt/.025));for(let i=0;i<n;i++)step(g,b,dt/n,seen.get(g))}}});
function launch(g,{speed=9,yaw,seconds=2.2}={}){if(!g?.arms||!g?.legs)return false;const n=(G.people||[]).find(n=>n.g===g);if(g===G.hero){heroDown=G.heroDown=Math.max(heroDown,seconds);G.resetMovement?.()}else if(n)n.down=Math.max(n.down||0,seconds);else return false;start(g,clamp(speed,2,24),{yaw});return true}
G.ragdoll={start,launch,bodies};
