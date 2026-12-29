// Over-the-shoulder aiming with soft lock, and stick-ups ("run that money").
import * as T from './vendor/three.module.js';
import {G,move,say,save} from './city3d.js?v=19';
let aim=false,mark=null,grab=0,tick=0,face=0,robbery=false;
const GUNS=()=>['Pistol','Uzi','Revolver','Shotgun','Carbine','SMG'].includes(G.s.weapon);
const dot=document.createElement('div');dot.id='npcTargetRing';dot.style.cssText='position:fixed;width:26px;height:26px;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:50%;z-index:4;pointer-events:none;box-shadow:0 0 7px #000';dot.hidden=true;document.body.append(dot);
const actions=document.createElement('div');actions.id='npcActions';actions.hidden=true;actions.style.cssText='position:fixed;left:50%;bottom:clamp(142px,25vh,210px);transform:translateX(-50%);display:flex;gap:5px;z-index:5;align-items:center;padding:5px;background:#101727e8;border-radius:14px;max-width:96vw';document.body.append(actions);
const btn=(id,label,fn)=>{const b=document.createElement('button');b.id=id;b.textContent=label;b.style.cssText='min-height:40px;padding:6px 9px;white-space:nowrap;font-size:12px';b.onclick=fn;actions.append(b);return b};
const pos=n=>G.combatPosition?.(n)||n.g.position, dist=n=>pos(n).distanceTo(G.hero.position), valid=n=>!!n&&!n.down&&n.g?.parent&&n.g.visible!==false, enabled=()=>G.playing&&!G.car&&!G.ride&&!G.cine&&document.getElementById('panel').hidden;
actions.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&e.pointerType==='touch'&&!e.isPrimary){e.preventDefault();b.click()}});
let lock=null, auto=null;const v=new T.Vector3();
const clear=()=>{lock=auto=G.selectedTarget=null;aim=G.aiming=robbery=false;actions.hidden=true;dot.hidden=true};G.clearNPCSelection=clear;
const talk=btn('npcTalk','Talk',()=>{if(valid(lock)&&dist(lock)<5&&!lock.angry&&!lock.vehicle)G.talk?.(lock);else say('Move closer to talk.');});
const interact=btn('npcInteract','Select',()=>{if(!valid(lock))return;if(GUNS()&&!lock.vehicle&&!lock.angry&&dist(lock)<10){robbery=true;aim=G.aiming=true;}else{aim=G.aiming=GUNS();say('Target selected.',1)}});
btn('npcCancel','Cancel',clear);
function projection(n){v.copy(pos(n));v.y+=1.2;v.project(G.camera);if(v.z>1||v.z<-1)return null;return{x:(v.x*.5+.5)*innerWidth,y:(.5-v.y*.5)*innerHeight}}
G.selectAt=(x,y)=>{if(!enabled())return;let best=null,bd=48;for(const n of G.combatTargets?.()||G.people||[]){if(!valid(n)||dist(n)>40||!G.los(G.hero.position,pos(n)))continue;const p=projection(n);if(!p)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=n}}if(!best){clear();return}lock=G.selectedTarget=best;robbery=false;aim=G.aiming=GUNS();actions.hidden=false};
function nearest(range){let best=null,score=Infinity;const h=G.hero.position,f=G.hero.rotation.y;for(const n of G.combatTargets?.()||G.people||[]){if(!valid(n))continue;const p=pos(n),dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz)||.01;if(d>range||!G.los(h,p))continue;const c=(dx*Math.sin(f)+dz*Math.cos(f))/d;if(c<.55&&!n.angry)continue;const rank=d*(n.angry?.5:1)*(2-c);if(rank<score){score=rank;best=n}}return best}
G.prepareAttack=w=>{if(!enabled())return null;const h=G.hero.position,range=w?.reach||2.4;const target=valid(lock)&&dist(lock)<=range&&G.los(h,pos(lock))?lock:(!lock&&G.s.settings?.autoAim!==false&&G.s.settings?.targeting!=='Free aim'?nearest(range):null);if(target){const p=pos(target);G.hero.rotation.y=Math.atan2(p.x-h.x,p.z-h.z)}return target};
const base=G.view;
G.view=(dt,at,yaw,pitch)=>{base?.(dt,at,yaw,pitch);if(!enabled()){if(G.car||G.ride||!G.playing||G.cine)clear();else{actions.hidden=true;dot.hidden=true}return}if(lock&&(!valid(lock)||dist(lock)>40))clear();auto=!lock&&G.s.settings?.autoAim!==false&&G.s.settings?.targeting!=='Free aim'?nearest(GUNS()?28:3):null;const target=lock||auto;const p=target&&projection(target);dot.hidden=!p;if(p){dot.style.left=p.x+'px';dot.style.top=p.y+'px';dot.style.borderColor=lock?'#ffb932':'#fff'}actions.hidden=!lock;talk.disabled=!lock||lock.angry||lock.vehicle||dist(lock)>=5;interact.textContent=GUNS()&&lock&&!lock.vehicle&&!lock.angry&&dist(lock)<10?'Rob':'Select';aim=G.aiming=!!lock&&GUNS()||robbery;if(lock&&aim){const h=G.hero.position,q=pos(lock);face=Math.atan2(q.x-h.x,q.z-h.z);if(robbery)G.hero.rotation.y=face}};
const LINES=['"Run that money!"','"Empty them pockets. NOW."','"Slow. Hands where I see them."'];
function release(n,flee){n.held=null;n.mood=null;n.g.scale.y=1;n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=0;if(flee){n.speed=6;n.tx=n.g.position.x*2-G.hero.position.x;n.tz=n.g.position.z*2-G.hero.position.z}}
G.hooks.push((dt)=>{if(!enabled()){if(mark){release(mark,false);mark=null}return}
 const h=G.hero.position,f=G.hero.rotation.y;let n=null;
 if(aim&&robbery&&valid(lock))for(const p of G.people||[]){if(p!==lock||p.down||p.angry||p.robbed)continue;const dx=p.g.position.x-h.x,dz=p.g.position.z-h.z,d=Math.hypot(dx,dz)||1;if(d<10&&(dx*Math.sin(f)+dz*Math.cos(f))/d>.95&&G.los(h,p.g.position)){n=p;break}}
 if(mark&&mark!==n){release(mark,true);mark=null}
 if(!n)return;if(mark!==n){mark=n;grab=0;tick=0;n.cash??=5+Math.random()*90|0;n.held={x:n.g.position.x,z:n.g.position.z};const r=Math.random();n.mood=r<.25?'cower':r<.45?'back':r<.83?'hands':r<.92?'fists':'gun';say(LINES[Math.random()*3|0],2);
   if(n.mood==='fists'||n.mood==='gun'){n.angry=true;n.brave=true;n.armed=n.mood==='gun';mark=null;release(n);return say(n.armed?'"Wrong one!" They pulled a piece!':'"You got me messed up!" They are swinging.',2)}}
 if(n.mood==='cower'){n.g.scale.y=.68}
 if(n.mood==='back'){const ax=n.held.x-h.x,az=n.held.z-h.z,l=Math.hypot(ax,az)||1;move(n.held,ax/l*1.1*dt,az/l*1.1*dt);if(l>8.5){mark=null;release(n,true);return}}
 n.g.position.x=n.held.x;n.g.position.z=n.held.z;n.g.rotation.y=Math.atan2(h.x-n.held.x,h.z-n.held.z);n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=n.mood==='cower'?-2.4:-2.9;if(n.mood==='back')n.g.legs[0].rotation.x=-(n.g.legs[1].rotation.x=Math.sin(performance.now()/130)*.4);
 grab+=dt;if(grab<1.2||(tick-=dt)>0)return;tick=.45;
 if(n.cash>0){const take=Math.min(n.cash,8+Math.random()*14|0);n.cash-=take;G.s.cash+=take;say('+$'+take+' "Okay, okay! Take it!"',.8)}
 else{const send=20+Math.random()*120|0;G.s.bank=(G.s.bank||0)+send;say(`"That is all the cash! I am sending it, look!" 📲 +$${send} to your bank.`,3);n.robbed=true;mark=null;robbery=false;release(n,true);save();if(Math.random()<.45)G.crime?.(2,'They called in an armed robbery.')}});
