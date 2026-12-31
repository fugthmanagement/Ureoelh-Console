// Short fictional tap-to-release encounter; no real-world handling technique.
import {newStruggle,struggleTap,struggleStep} from './city-wildlife-core.js?v=314';
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function installAnimalStruggle(G){
 const root=document.createElement('section'),button=document.createElement('button'),label=document.createElement('div');
 root.id='cityAnimalStruggle';root.hidden=true;root.style.cssText='position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:69;background:#142235eb;color:#f8f2e7;border:1px solid #f0c597;border-radius:14px;padding:14px;text-align:center;min-width:230px;font:700 14px system-ui;pointer-events:auto';
 button.textContent='BREAK FREE';button.type='button';button.style.cssText='display:block;width:100%;padding:13px;margin-top:9px;background:#e5c28c;border:0;border-radius:8px;color:#151a23;font:800 16px system-ui;touch-action:manipulation';
 label.setAttribute('aria-live','polite');root.append(label,button);document.body.append(root);let current=null,timer=null,saveRef=null;
 const update=()=>{if(!current)return;label.textContent='Dog struggle · '+current.state.taps+'/'+current.state.need+' taps · Health '+Math.ceil(G.s.hp??100)};
 function finish(reason){if(!current)return false;const old=current;current=null;G.cancelWorld?.(timer);timer=null;root.hidden=true;G.hero.userData.animalStruggle=false;if(!G.heroDown&&!G.car&&!G.ride){for(const a of G.hero.arms||[])a.rotation.z=0}old.end?.();G.events?.emit('animal-struggle',{actorId:'player',ownerId:old.ownerId,state:reason});return true}
 function tap(){if(!current)return false;if(struggleTap(current.state))return finish('freed');update();return true}
 button.addEventListener('pointerdown',e=>{e.stopPropagation()});button.onclick=e=>{e.stopPropagation();tap()};
 addEventListener('keydown',e=>{if(current&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish('released')}},{capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish('released')});
 function begin(dog,ownerId,end){
  if(current||!G.playing||G.heroDown||G.car||G.ride||G.swim||!dog?.parent||!dog.visible||planar(dog.position,G.hero.position)>1.45||!G.los(dog.position,G.hero.position))return false;
  saveRef=G.s;current={dog,ownerId,state:newStruggle(),end};root.hidden=false;G.hero.userData.animalStruggle=true;G.resetMovement?.();G.events?.emit('animal-struggle',{actorId:'player',ownerId,state:'started'});update();
  timer=G.deferWorld?.(4200,()=>finish('released'));return true
 }
 G.hooks.push(dt=>{if(!current)return;const c=current,valid=G.playing&&saveRef===G.s&&!G.heroDown&&!G.car&&!G.ride&&!G.swim&&!G.cine&&c.dog.parent===G.scene&&c.dog.visible&&planar(c.dog.position,G.hero.position)<2.6&&G.los(c.dog.position,G.hero.position);
  const action=struggleStep(c.state,dt,valid);if(action==='separated'||action==='released'||action==='ended'){finish(action);return}
  if(!G.heroDown&&!G.car&&!G.ride){const sway=Math.sin((G.h7Time||0)*15);for(const [i,a] of (G.hero.arms||[]).entries()){a.rotation.x=-1.1+.18*sway;a.rotation.z=(i?1:-1)*.17}}
  if(action==='strain'&&G.s.hp>2)G.injury?.damagePlayer?.(Math.min(1,(G.s.hp-1)/2),{source:'pet-defense',actorId:c.ownerId,region:'core',from:c.dog.position});
  update()
 });
 return {begin,tap,finish,get active(){return !!current},isDog:g=>current?.dog===g,stats:()=>current?{...current.state,ownerId:current.ownerId}:null}
}
