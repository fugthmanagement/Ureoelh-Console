// Over-the-shoulder aiming with soft lock, and stick-ups ("run that money").
import * as T from './vendor/three.module.js';
import {G,move,say,save} from './city3d.js?v=18';
let aim=false,mark=null,grab=0,tick=0,face=0,robbery=false;
const GUNS=()=>['Pistol','Uzi','Revolver','Shotgun','Carbine','SMG'].includes(G.s.weapon);
const b=document.createElement('button');b.id='aimBtn';b.textContent='Aim';b.style.cssText='position:fixed;right:12px;bottom:88px;width:64px;height:64px;border-radius:50%;border:2px solid #fff6;background:#0009;color:#fff;font:700 14px system-ui;z-index:6';
const dot=document.createElement('div');dot.style.cssText='position:fixed;left:50%;top:50%;width:18px;height:18px;margin:-9px;border:2px solid #fff;border-radius:50%;z-index:5;pointer-events:none';
b.hidden=dot.hidden=true;document.body.append(b,dot);
b.onclick=()=>{if(G.car||G.ride||!G.playing||!GUNS())return;aim=!aim;if(!aim)robbery=false;G.aiming=aim;b.textContent=aim?'Sight':'Aim';b.style.background=aim?'#d8324a':'#0009'};
addEventListener('keydown',e=>{if(e.key==='g')b.onclick()});
const base=G.view,dir=new T.Vector3();let lock=null;const v=new T.Vector3();
G.selectAt=(x,y)=>{if(!G.playing||G.car||G.ride)return;let best=null,bd=55;for(const n of G.combatTargets?.()||G.people||[]){if(n.down)continue;v.copy(G.combatPosition?.(n)||n.g.position);v.y+=1.2;v.project(G.camera);if(v.z>1||v.z<-1)continue;const d=Math.hypot((v.x*.5+.5)*innerWidth-x,(.5-v.y*.5)*innerHeight-y);if(d<bd){bd=d;best=n}}lock=G.selectedTarget=best;b.textContent=aim?'Sight':best?'Aim at NPC':'Aim';if(!best)robbery=false};
document.getElementById('robBtn')?.addEventListener('click',e=>{if(!lock||lock.down||!GUNS()||G.car||G.ride||!(G.people||[]).includes(lock)||lock.g.position.distanceTo(G.hero.position)>10)return;e.stopImmediatePropagation();robbery=true;if(!aim)b.onclick()},true);
G.view=(dt,at,yaw,pitch)=>{base?.(dt,at,yaw,pitch);if(aim&&!G.aiming){aim=false;b.textContent='Aim';b.style.background='#0009'}if(!aim||G.car||G.ride)return;const h=G.hero.position,c=G.camera;
 const s=G.firstPerson?1:-1;dir.set(Math.sin(yaw)*s,0,Math.cos(yaw)*s);face=Math.atan2(dir.x,dir.z);
 let best=null,bs=.93;for(const n of [...(G.people||[]),...(G.police?.squad||[])]){if(n.down)continue;const dx=n.g.position.x-h.x,dz=n.g.position.z-h.z,d=Math.hypot(dx,dz)||1,v=(dx*dir.x+dz*dir.z)/d;if(d<28&&v>(G.s.settings?.aimAssist===false?.97:.93)&&G.los(h,n.g.position)){bs=v;best=n}}
 if(lock?.down){lock=G.selectedTarget=null;robbery=false;}if(lock&&!lock.down&&(G.combatPosition?.(lock)||lock.g.position).distanceTo(h)<30)best=lock;if(best&&G.s.settings?.autoAim!==false&&G.s.settings?.targeting!=='Free aim')face=Math.atan2((G.combatPosition?.(best)||best.g.position).x-h.x,(G.combatPosition?.(best)||best.g.position).z-h.z);dir.set(Math.sin(face),0,Math.cos(face));G.hero.rotation.y=face;dot.style.borderColor=best?'#ff3c4c':'#fff';
 if(G.firstPerson){c.position.set(h.x,1.62,h.z);c.lookAt(h.x+Math.sin(face)*24,1.62+Math.sin(pitch)*24,h.z+Math.cos(face)*24)}else{c.position.set(h.x-dir.x*2.6-dir.z*.8,2.35,h.z-dir.z*2.6+dir.x*.8);c.lookAt(h.x+dir.x*9-dir.z*.8,1.55,h.z+dir.z*9+dir.x*.8)}G.hero.arms[1].rotation.x=-1.55;G.hero.arms[0].rotation.x=-1.2};
const LINES=['"Run that money!"','"Empty them pockets. NOW."','"Slow. Hands where I see them."'];
function release(n,flee){n.held=null;n.mood=null;n.g.scale.y=1;n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=0;if(flee){n.speed=6;n.tx=n.g.position.x*2-G.hero.position.x;n.tz=n.g.position.z*2-G.hero.position.z}}
G.hooks.push((dt)=>{b.hidden=!!G.car||!!G.ride||!GUNS()||!G.playing;if(b.hidden&&aim){aim=G.aiming=robbery=false;lock=G.selectedTarget=null;b.textContent='Aim'}dot.hidden=!aim||G.firstPerson;const rob=document.getElementById('robBtn');if(rob&&lock&&!lock.down&&GUNS()&&!G.car&&!G.ride&&(G.people||[]).includes(lock)&&lock.g.position.distanceTo(G.hero.position)<10)rob.hidden=false;
 const h=G.hero.position,f=G.hero.rotation.y;let n=null;
 if(aim&&robbery)for(const p of G.people||[]){if(p!==lock||p.down||p.angry||p.robbed)continue;const dx=p.g.position.x-h.x,dz=p.g.position.z-h.z,d=Math.hypot(dx,dz)||1;if(d<10&&(dx*Math.sin(f)+dz*Math.cos(f))/d>.95&&G.los(h,p.g.position)){n=p;break}}
 if(mark&&mark!==n){release(mark,true);mark=null}
 if(!n)return;if(mark!==n){mark=n;grab=0;tick=0;n.cash??=5+Math.random()*90|0;n.held={x:n.g.position.x,z:n.g.position.z};const r=Math.random();n.mood=r<.25?'cower':r<.45?'back':r<.83?'hands':r<.92?'fists':'gun';say(LINES[Math.random()*3|0],2);
   if(n.mood==='fists'||n.mood==='gun'){n.angry=true;n.brave=true;n.armed=n.mood==='gun';mark=null;release(n);return say(n.armed?'"Wrong one!" They pulled a piece!':'"You got me messed up!" They are swinging.',2)}}
 if(n.mood==='cower'){n.g.scale.y=.68}
 if(n.mood==='back'){const ax=n.held.x-h.x,az=n.held.z-h.z,l=Math.hypot(ax,az)||1;move(n.held,ax/l*1.1*dt,az/l*1.1*dt);if(l>8.5){mark=null;release(n,true);return}}
 n.g.position.x=n.held.x;n.g.position.z=n.held.z;n.g.rotation.y=Math.atan2(h.x-n.held.x,h.z-n.held.z);n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=n.mood==='cower'?-2.4:-2.9;if(n.mood==='back')n.g.legs[0].rotation.x=-(n.g.legs[1].rotation.x=Math.sin(performance.now()/130)*.4);
 grab+=dt;if(grab<1.2||(tick-=dt)>0)return;tick=.45;
 if(n.cash>0){const take=Math.min(n.cash,8+Math.random()*14|0);n.cash-=take;G.s.cash+=take;say('+$'+take+' "Okay, okay! Take it!"',.8)}
 else{const send=20+Math.random()*120|0;G.s.bank=(G.s.bank||0)+send;say(`"That is all the cash! I am sending it, look!" 📲 +$${send} to your bank.`,3);n.robbed=true;mark=null;robbery=false;release(n,true);save();if(Math.random()<.45)G.crime?.(2,'They called in an armed robbery.')}});
