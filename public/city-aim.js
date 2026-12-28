// Over-the-shoulder aiming with soft lock, and stick-ups ("run that money").
import * as T from './vendor/three.module.js';
import {G,move,say,save} from './city3d.js?v=14';
let aim=false,mark=null,grab=0,tick=0,face=0;
const GUNS=()=>['Pistol','Uzi','Revolver','Shotgun','Carbine','SMG'].includes(G.s.weapon);
const b=document.createElement('button');b.textContent='Aim';b.style.cssText='position:fixed;right:86px;bottom:10px;width:64px;height:64px;border-radius:50%;border:2px solid #fff6;background:#0009;color:#fff;font:700 14px system-ui;z-index:6';
const dot=document.createElement('div');dot.style.cssText='position:fixed;left:50%;top:50%;width:18px;height:18px;margin:-9px;border:2px solid #fff;border-radius:50%;z-index:5;pointer-events:none';
b.hidden=dot.hidden=true;document.body.append(b,dot);
b.onclick=()=>{aim=!aim;G.aiming=aim;b.textContent=aim?'Sight':'Aim';b.style.background=aim?'#d8324a':'#0009'};
addEventListener('keydown',e=>{if(e.key==='g')b.onclick()});
const base=G.view,dir=new T.Vector3();
G.view=(dt,at,yaw,pitch)=>{base?.(dt,at,yaw,pitch);if(aim&&!G.aiming){aim=false;b.textContent='Aim';b.style.background='#0009'}if(!aim||G.car)return;const h=G.hero.position,c=G.camera;
 if(G.firstPerson)dir.set(Math.sin(yaw),0,Math.cos(yaw));else{dir.set(h.x-c.position.x,0,h.z-c.position.z);if(dir.lengthSq()<.3)c.getWorldDirection(dir).setY(0)}dir.normalize();face=Math.atan2(dir.x,dir.z);
 let best=null,bs=.93;for(const n of [...(G.people||[]),...(G.police?.squad||[])]){if(n.down)continue;const dx=n.g.position.x-h.x,dz=n.g.position.z-h.z,d=Math.hypot(dx,dz)||1,v=(dx*dir.x+dz*dir.z)/d;if(d<28&&v>(G.s.settings?.aimAssist===false?.97:.93)&&G.los(h,n.g.position)){bs=v;best=n}}
 if(best&&G.s.settings?.autoAim!==false&&G.s.settings?.targeting!=='Free aim')face=Math.atan2(best.g.position.x-h.x,best.g.position.z-h.z);G.hero.rotation.y=face;dot.style.borderColor=best?'#ff3c4c':'#fff';
 if(G.firstPerson){c.position.set(h.x,1.62,h.z);c.lookAt(h.x+Math.sin(face)*24,1.62+Math.sin(pitch)*24,h.z+Math.cos(face)*24)}else{c.position.set(h.x-dir.x*3.4+dir.z*-1.1,2.9,h.z-dir.z*3.4-dir.x*-1.1);c.lookAt(h.x+dir.x*9+dir.z*-.6,1.5,h.z+dir.z*9-dir.x*-.6)}G.hero.arms[1].rotation.x=-1.55;G.hero.arms[0].rotation.x=-1.2};
const LINES=['"Run that money!"','"Empty them pockets. NOW."','"Slow. Hands where I see them."'];
function release(n,flee){n.held=null;n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=0;if(flee){n.speed=6;n.tx=n.g.position.x*2-G.hero.position.x;n.tz=n.g.position.z*2-G.hero.position.z}}
G.hooks.push((dt)=>{b.hidden=!!G.car||!GUNS()||!G.playing;if(b.hidden&&aim)b.onclick();dot.hidden=!aim||G.firstPerson;
 const h=G.hero.position,f=G.hero.rotation.y;let n=null;
 if(aim)for(const p of G.people||[]){if(p.down||p.angry||p.robbed)continue;const dx=p.g.position.x-h.x,dz=p.g.position.z-h.z,d=Math.hypot(dx,dz)||1;if(d<10&&(dx*Math.sin(f)+dz*Math.cos(f))/d>.95&&G.los(h,p.g.position)){n=p;break}}
 if(mark&&mark!==n){release(mark,true);mark=null}
 if(!n)return;if(mark!==n){mark=n;grab=0;tick=0;n.cash??=5+Math.random()*90|0;n.held={x:n.g.position.x,z:n.g.position.z};say(LINES[Math.random()*3|0],2);
   if(Math.random()<.18){n.angry=true;n.brave=true;mark=null;release(n);return say('"You got me messed up!" They are swinging.',2)}}
 n.g.position.x=n.held.x;n.g.position.z=n.held.z;n.g.rotation.y=Math.atan2(h.x-n.held.x,h.z-n.held.z);n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=-2.9;
 grab+=dt;if(grab<1.2||(tick-=dt)>0)return;tick=.45;
 if(n.cash>0){const take=Math.min(n.cash,8+Math.random()*14|0);n.cash-=take;G.s.cash+=take;say('+$'+take+' "Okay, okay! Take it!"',.8)}
 else{const send=20+Math.random()*120|0;G.s.bank=(G.s.bank||0)+send;say(`"That is all the cash! I am sending it, look!" 📲 +$${send} to your bank.`,3);n.robbed=true;mark=null;release(n,true);save();if(Math.random()<.45)G.crime?.(2,'They called in an armed robbery.')}});
