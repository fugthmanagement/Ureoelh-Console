// Over-the-shoulder aiming with soft lock, and stick-ups ("run that money").
import * as T from './vendor/three.module.js';
import {G,move,say,save} from './city3d.js?v=321';
let aim=false,mark=null,grab=0,tick=0,face=0,robbery=false;
import {pointedReaction,aimReactionActive} from './city-civic-reaction-core.js?v=321';
import {isFirearm,weaponProfile} from './city-weapon-catalog.js?v=321';
const GUNS=()=>isFirearm(G.s.weapon);
const dot=document.createElement('div');dot.id='npcTargetRing';dot.style.cssText='position:fixed;width:26px;height:26px;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:50%;z-index:4;pointer-events:none;box-shadow:0 0 7px #000';dot.hidden=true;document.body.append(dot);
const actions=document.createElement('div');actions.id='npcActions';actions.hidden=true;actions.style.cssText='position:fixed;left:50%;bottom:clamp(142px,25vh,210px);transform:translateX(-50%);display:flex;gap:5px;z-index:5;align-items:center;padding:5px;background:#101727e8;border-radius:14px;max-width:96vw';document.body.append(actions);
const btn=(id,label,fn)=>{const b=document.createElement('button');b.id=id;b.textContent=label;b.style.cssText='min-height:40px;padding:6px 9px;white-space:nowrap;font-size:12px';b.onclick=fn;actions.append(b);return b};
const pos=n=>G.combatPosition?.(n)||n.g.position, dist=n=>pos(n).distanceTo(G.hero.position), valid=n=>!!n&&!n.down&&n.g?.parent&&n.g.visible!==false, enabled=()=>G.playing&&!G.car&&!G.range?.active&&!G.cine&&!G.heroDown&&!G.carjack?.active&&document.getElementById('panel').hidden;
actions.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&e.pointerType==='touch'&&!e.isPrimary){e.preventDefault();b.click()}});
let lock=null, auto=null, manual=false;
const ret=document.createElement('div');ret.id='cityFreeReticle';ret.style.cssText='position:fixed;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%);pointer-events:none;z-index:8;background:linear-gradient(#fff,#fff) center top/2px 9px no-repeat,linear-gradient(#fff,#fff) center bottom/2px 9px no-repeat,linear-gradient(#fff,#fff) left center/9px 2px no-repeat,linear-gradient(#fff,#fff) right center/9px 2px no-repeat;filter:drop-shadow(0 1px 2px #000)';ret.hidden=true;document.body.append(ret);
const scopeView=document.createElement('div');scopeView.id='cityScopeView';scopeView.hidden=true;scopeView.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(circle at center,transparent 0,transparent 32vmin,#090e12 33vmin,#05080bf5 34vmin);';scopeView.innerHTML='<div style="position:absolute;left:50%;top:50%;width:54vmin;height:54vmin;transform:translate(-50%,-50%);border:1px solid #d9e3e7aa;border-radius:50%;background:linear-gradient(#d9e3e7aa,#d9e3e7aa) center/1px 72% no-repeat,linear-gradient(#d9e3e7aa,#d9e3e7aa) center/72% 1px no-repeat"></div><div style="position:absolute;bottom:9%;left:50%;transform:translateX(-50%);color:#ddd;font:700 11px system-ui">GAME SCOPE</div>';document.body.append(scopeView);
const scopeStyle=document.createElement('style');scopeStyle.textContent='body.city-weapon-scoped #stick,body.city-weapon-scoped #hud,body.city-weapon-scoped #radar,body.city-weapon-scoped #menuBtn,body.city-weapon-scoped #say{z-index:3}';document.head.append(scopeStyle);
const normalFov=G.camera.fov;let scoped=false;
function updateScope(){const p=weaponProfile(G.s.weapon),on=!!(p?.scope&&G.playing&&!G.paused&&!G.pauseOverlayOpen&&!G.onlinePanelOpen&&!G.cinematicActive?.()&&!G.cinematicInputLocked?.()&&!G.heroDown&&!G.car&&!G.ride&&!G.swim&&!G.phoneOpen&&!G.wheelOpen&&!G.range?.active&&!G.minigameActive&&!G.airport?.tripActive&&!G.ferry?.tripActive&&document.getElementById('panel').hidden&&manual),fov=on?normalFov*p.scope:normalFov;
 if((on||scoped)&&G.camera.fov!==fov){G.camera.fov=fov;G.camera.updateProjectionMatrix()}scopeView.hidden=!on;document.body.classList.toggle('city-weapon-scoped',on);scoped=on;return on}
G.weaponScope={update:updateScope,get active(){return scoped},get normalFov(){return normalFov}};
const canSee=n=>G.combatLOS?G.combatLOS(n):G.los(G.hero.position,pos(n));
const free=()=>G.s.settings?.autoAim===false||G.s.settings?.targeting==='Free aim';
G.manualAimActive=()=>!!G.range?.active||GUNS()&&(free()||manual||!!G.ride);
G.toggleManualAim=()=>{lock=auto=G.selectedTarget=null;robbery=false;manual=!manual;G.aiming=manual;updateScope();return manual};
G.aimRay=()=>{const origin=G.camera.getWorldPosition(new T.Vector3()),direction=G.camera.getWorldDirection(new T.Vector3());return new T.Ray(origin,direction)};
const v=new T.Vector3();
const clear=()=>{lock=auto=G.selectedTarget=null;aim=G.aiming=robbery=manual=false;actions.hidden=true;dot.hidden=true;ret.hidden=true;updateScope()};G.clearNPCSelection=clear;
const talk=btn('npcTalk','Talk',()=>{if(valid(lock)&&dist(lock)<5&&!lock.angry&&!lock.vehicle)G.talk?.(lock);else say('Move closer to talk.');});
const interact=btn('npcInteract','Select',()=>{if(!valid(lock))return;if(GUNS()&&!lock.vehicle&&!lock.angry&&dist(lock)<10){robbery=true;aim=G.aiming=true;}else{aim=G.aiming=GUNS();say('Target selected.',1)}});
btn('npcCancel','Cancel',clear);
function projection(n){v.copy(pos(n));v.y+=1.2;v.project(G.camera);if(v.z>1||v.z<-1)return null;return{x:(v.x*.5+.5)*innerWidth,y:(.5-v.y*.5)*innerHeight}}
G.selectAt=(x,y)=>{if(!enabled()||G.manualAimActive()||G.ride)return;let best=null,bd=48;for(const n of G.combatTargets?.()||G.people||[]){if(!valid(n)||dist(n)>40||!canSee(n))continue;const p=projection(n);if(!p)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=n}}if(!best){clear();return}lock=G.selectedTarget=best;robbery=false;aim=G.aiming=GUNS();actions.hidden=false};
function nearest(range){let best=null,score=Infinity;const h=G.hero.position,f=G.hero.rotation.y;for(const n of G.combatTargets?.()||G.people||[]){if(!valid(n))continue;const p=pos(n),dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz)||.01;if(d>range||!canSee(n))continue;const c=(dx*Math.sin(f)+dz*Math.cos(f))/d;if(c<.55&&!n.angry)continue;const rank=d*(n.angry?.5:1)*(2-c);if(rank<score){score=rank;best=n}}return best}
G.prepareAttack=w=>{if(!enabled()||G.range?.active||w?.gun&&G.manualAimActive())return null;const h=G.hero.position,range=w?.reach||2.4;const target=valid(lock)&&dist(lock)<=range&&canSee(lock)?lock:(!lock&&G.s.settings?.autoAim!==false&&G.s.settings?.targeting!=='Free aim'?nearest(range):null);if(target){const p=pos(target);G.hero.rotation.y=Math.atan2(p.x-h.x,p.z-h.z)}return target};
const base=G.view;
G.view=(dt,at,yaw,pitch)=>{base?.(dt,at,yaw,pitch);updateScope();
 const canAim=(GUNS()||G.range?.active)&&G.playing&&!G.car&&!G.cine&&!G.heroDown&&!G.carjack?.active&&!G.wheelOpen&&!G.phoneOpen&&document.getElementById('panel').hidden;
 if(canAim&&G.manualAimActive()){G.aiming=true;dot.hidden=true;actions.hidden=true;ret.hidden=false;
  if(!G.firstPerson||G.ride&&!G.firstPersonView?.active?.()||scoped){const dir=new T.Vector3(-Math.sin(yaw),Math.sin(pitch-.25)*.8,-Math.cos(yaw)).normalize(),right=new T.Vector3(dir.z,0,-dir.x).normalize(),origin=at.clone();origin.y=(at.y||0)+(G.ride?2.6:1.95);origin.addScaledVector(right,scoped?0:.63);
    const back=origin.clone().addScaledVector(dir,scoped?.03:-(G.ride?3.8:2.6));if(!G.blocked(back.x,back.z,.25,at.y||0))G.camera.position.copy(back);else G.camera.position.copy(origin);
    G.camera.lookAt(G.camera.position.clone().addScaledVector(dir,50));if(!G.ride)G.hero.rotation.y=Math.atan2(dir.x,dir.z)}
  return;
 }
 ret.hidden=true;if(!enabled()){if(G.car||!G.playing||G.cine)clear();else{actions.hidden=true;dot.hidden=true}return}
 if(lock&&(!valid(lock)||dist(lock)>40))clear();auto=!lock&&!free()?nearest(GUNS()?28:3):null;const target=lock||auto,p=target&&projection(target);dot.hidden=!p;
 if(p){dot.style.left=p.x+'px';dot.style.top=p.y+'px';dot.style.borderColor=lock?'#ffb932':'#fff'}actions.hidden=!lock||!!G.ride;talk.disabled=!lock||lock.angry||lock.vehicle||dist(lock)>=5;interact.textContent=GUNS()&&lock&&!lock.vehicle&&!lock.angry&&dist(lock)<10?'Rob':'Select';aim=G.aiming=!!lock&&GUNS()||robbery;if(lock&&aim&&!G.ride){const h=G.hero.position,q=pos(lock);face=Math.atan2(q.x-h.x,q.z-h.z);if(robbery)G.hero.rotation.y=face}};
// Real resident reactions to the game's aiming state. This is visual/social only:
 // the animation cannot transfer money, identify a crime, or grant a reward.
let pointed=null,pointedCooldown=0;
function endPointed(){if(!pointed)return;const {n,old,pose}=pointed;pointed=null;if(n.activityOverride==='pointed-reaction'){n.activityOverride=old.activity;n.squat=old.squat;n.replanPending=true}if(n.g?.h7?.pose===pose){n.g.h7.pose='idle';n.g.h7.poseUntil=0}if(n.g?.arms&&!n.down){for(const a of n.g.arms){a.rotation.x=0;a.rotation.z=0}}}
function currentPointed(){
 if(!enabled()||!GUNS()||!G.aiming||robbery)return null;
 if(!G.manualAimActive())return valid(lock)&&canSee(lock)&&!lock.vehicle?lock:null;
 const ray=G.aimRay?.();if(!ray)return null;const candidates=(G.people||[]).filter(n=>valid(n)&&!n.vehicle&&!n.dead&&!n.crew&&!n.emergencyCase&&dist(n)<24&&canSee(n));let best=null,score=Infinity;
 for(const n of candidates){const q=pos(n).clone();q.y+=1.15;const along=q.clone().sub(ray.origin).dot(ray.direction);if(along<0||ray.distanceSqToPoint(q)>.52||along>=score)continue;score=along;best=n}return best
}
G.hooks.push((dt,t)=>{
 pointedCooldown=Math.max(0,pointedCooldown-dt);
 const n=currentPointed(),ok=aimReactionActive({playing:G.playing,aiming:G.aiming,weapon:GUNS(),visible:!!n,blocked:!n,vehicle:G.car||G.ride,down:G.heroDown,modal:!enabled()});
 if(!ok||!n||n!==pointed?.n){endPointed();if(!ok||!n||n.activityOverride||n.down||n.dead||n.emergencyCase)return;
  const traits=n.record?.traits||{},mode=pointedReaction({...traits,armed:n.armed,angry:n.angry,officer:n.cop});
  const pose=mode==='cower'?'pointed-cower':mode==='challenge'?'pointed-challenge':'hands-up';
  pointed={n,pose,old:{activity:n.activityOverride,squat:n.squat}};
  if(!n.angry&&!n.cop){n.activityOverride='pointed-reaction';n.squat=true}
  if(!pointedCooldown){pointedCooldown=2;G.events?.emit?.('weapon-pointed',{actorId:'player',residentId:n.rid,kind:mode,position:{x:n.g.position.x,z:n.g.position.z}});say(n.name+': '+(mode==='challenge'?'“What are you doing?”':mode==='cower'?'“Please, stop.”':'“Okay, okay.”'),2)}
 }
 if(pointed?.n===n&&!n.down&&!n.dead){const q=pos(n);n.g.rotation.y=Math.atan2(G.hero.position.x-q.x,G.hero.position.z-q.z);G.poseH7?.(n.g,pointed.pose,1,.4);if(!G.poseH7&&n.g.h7){n.g.h7.pose=pointed.pose;n.g.h7.poseUntil=t+.4;n.g.h7.poseStrength=1}}
});
const LINES=['"Run that money!"','"Empty them pockets. NOW."','"Slow. Hands where I see them."'];
function release(n,flee){n.held=null;n.mood=null;n.g.scale.y=1;n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=0;if(flee){n.speed=6;n.tx=n.g.position.x*2-G.hero.position.x;n.tz=n.g.position.z*2-G.hero.position.z}}
G.hooks.push((dt)=>{if(!enabled()){if(mark){release(mark,false);mark=null}return}
 const h=G.hero.position,f=G.hero.rotation.y;let n=null;
 if(aim&&robbery&&valid(lock))for(const p of G.people||[]){if(p!==lock||p.down||p.angry||p.robbed)continue;const dx=p.g.position.x-h.x,dz=p.g.position.z-h.z,d=Math.hypot(dx,dz)||1;if(d<10&&(dx*Math.sin(f)+dz*Math.cos(f))/d>.95&&canSee(p)){n=p;break}}
 if(mark&&mark!==n){release(mark,true);mark=null}
 if(!n)return;if(mark!==n){mark=n;grab=0;tick=0;n.cash??=5+Math.random()*90|0;n.held={x:n.g.position.x,z:n.g.position.z};const r=Math.random();n.mood=r<.25?'cower':r<.45?'back':r<.83?'hands':r<.92?'fists':'gun';say(LINES[Math.random()*3|0],2);
   if(n.mood==='fists'||n.mood==='gun'){n.angry=true;n.brave=true;n.armed=n.mood==='gun';mark=null;release(n);return say(n.armed?'"Wrong one!" They pulled a piece!':'"You got me messed up!" They are swinging.',2)}}
 if(n.mood==='cower'){n.g.scale.y=.68}
 if(n.mood==='back'){const ax=n.held.x-h.x,az=n.held.z-h.z,l=Math.hypot(ax,az)||1;move(n.held,ax/l*1.1*dt,az/l*1.1*dt);if(l>8.5){mark=null;release(n,true);return}}
 n.g.position.x=n.held.x;n.g.position.z=n.held.z;n.g.rotation.y=Math.atan2(h.x-n.held.x,h.z-n.held.z);n.g.arms[0].rotation.x=n.g.arms[1].rotation.x=n.mood==='cower'?-2.4:-2.9;if(n.mood==='back')n.g.legs[0].rotation.x=-(n.g.legs[1].rotation.x=Math.sin(performance.now()/130)*.4);
 grab+=dt;if(grab<1.2||(tick-=dt)>0)return;tick=.45;
 if(n.cash>0){const take=Math.min(n.cash,8+Math.random()*14|0);n.cash-=take;const before=G.s.cash;G.s.cash+=take;G.campaign?.recordCash(take,'questionable','game-incident',before);say('+$'+take+' "Okay, okay! Take it!"',.8)}
 else{say('“That is all I have.”',3);n.robbed=true;mark=null;robbery=false;release(n,true);save();if(Math.random()<.45)G.crime?.(2,'They called in an armed robbery.')}});
