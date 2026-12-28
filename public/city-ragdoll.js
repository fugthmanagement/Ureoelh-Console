// Ragdoll: whoever goes down is thrown, tumbles, bounces and lands with loose arms and legs.
import {G,move} from './city3d.js?v=14';
const bodies=new Map(),rnd=(a,b)=>a+Math.random()*(b-a);
const joint=(j,x=0,z=0)=>({j,x:j.rotation.x,z:j.rotation.z,vx:x,vz:z});
function start(g){const h=(G.car?G.car.g:G.hero).position,dx=g.position.x-h.x,dz=g.position.z-h.z,d=Math.hypot(dx,dz)||1,speed=G.car&&d<6?Math.min(16,6+Math.abs(G.car.v||0)*.5):rnd(3,5.5);
 const away=g===G.hero?g.rotation.y+Math.PI:Math.atan2(dx/d,dz/d);
 bodies.set(g,{vx:Math.sin(away)*speed,vz:Math.cos(away)*speed,y:.05,vy:rnd(3.5,5)+(speed>8?3:0),tilt:0,spin:-rnd(5,8),yaw:away+Math.PI,roll:rnd(-1.5,1.5),
  limbs:[...g.arms.map((j,i)=>joint(j,rnd(-14,4),(i?1:-1)*rnd(3,11))),...g.legs.map((j,i)=>joint(j,rnd(-9,9),(i?1:-1)*rnd(1,5)))]})}
function step(g,b,dt){g.rotation.order='YXZ';b.vy-=18*dt;b.y+=b.vy*dt;move(g.position,b.vx*dt,b.vz*dt);
 if(b.y<=.28){b.y=.28;if(b.vy<-2){b.vy*=-.32;b.spin*=.5}else b.vy=0;const drag=Math.exp(-dt*7);b.vx*=drag;b.vz*=drag}
 /* gravity pulls the body over until it lies flat on its back */
 b.spin+=-9*dt;b.tilt+=b.spin*dt;if(b.tilt<-Math.PI/2){b.tilt=-Math.PI/2;b.spin=Math.abs(b.spin)>2?-b.spin*.25:0}if(b.tilt>0){b.tilt=0;b.spin=0}
 b.roll*=Math.exp(-dt*2);g.position.y=b.y;g.rotation.set(b.tilt,b.yaw,b.roll*.3);
 const air=b.y>.3;for(const l of b.limbs){const rest=0;l.vx+=((air?0:rest-l.x)*30-l.vx*(air?.8:6))*dt;l.vz+=((air?0:rest-l.z)*14-l.vz*(air?.8:5))*dt;l.x=Math.max(-2.9,Math.min(1.6,l.x+l.vx*dt));l.z=Math.max(-1.7,Math.min(1.7,l.z+l.vz*dt));l.j.rotation.x=l.x;l.j.rotation.z=l.z}}
function stop(g){const b=bodies.get(g);bodies.delete(g);for(const l of b.limbs)l.j.rotation.set(0,0,0);g.rotation.x=g.rotation.z=0;g.position.y=0}
let heroDown=0,hp=100;
G.hooks.push(dt=>{if(!G.playing)return;const seen=new Set();
 for(const n of [...(G.people||[]),...(G.police?.squad||[])]){const g=n.g;if(!g?.arms||!(n.down>0))continue;seen.add(g);if(!bodies.has(g))start(g)}
 const now=G.s.hp??100,hit=hp-now;hp=now;if(!G.car&&!G.swim&&heroDown<=0&&hit>=25&&G.hero.position.x<500){heroDown=1.8;start(G.hero)}
 if(heroDown>0){heroDown-=dt;if(heroDown>0&&!G.car)seen.add(G.hero)}
 for(const [g,b] of bodies){if(!seen.has(g))stop(g);else step(g,b,Math.min(dt,.033))}});
G.ragdoll={start,bodies};
