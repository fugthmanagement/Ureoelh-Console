// No ghosts: every person you can see can be punched, shot and talked to.
import {G,move,walk,say,panel} from './city3d.js?v=17';
const known=new Map(),LINES=['What’s good?','I’m just working, man.','You look like you been through it.','Keep it moving, I got places to be.','Stay safe out here.','You ain’t heard it from me.'];
const people=()=>G.people||[];
/* officers and guards keep their own health; this lets the same punch reach them */
function adapter(o,cop){return{g:o.g,name:cop?'Officer':'Guard',squat:true,wrapped:true,cop,owner:o,get hp(){return o.hp},set hp(v){o.hp=v},get down(){return o.down===true?99:o.down||0},set down(v){o.down=typeof o.down==='boolean'?v>0:v}}}
function register(){const have=new Set(people().map(n=>n.g));
 const add=n=>{if(have.has(n.g))return;people().push(n);have.add(n.g);known.set(n.g,n)};
 for(const o of G.police?.squad||[])add(adapter(o,true));for(const p of G.police?.patrols||[])for(const o of p.men)add(adapter(o,true));for(const o of G.jobs?.guards||[])add(adapter(o,false));
 G.scene.traverseVisible(o=>{if(o.legs&&o.arms&&o!==G.hero&&!have.has(o)&&(o.parent===G.scene||o.parent?.parent===G.scene))add({g:o,name:'Local',squat:true,generic:true,hp:80,speed:3,tx:o.position.x,tz:o.position.z})});
 for(const [g,n] of known)if(!g.parent){const i=people().indexOf(n);if(i>=0)people().splice(i,1);known.delete(g)}}
const hurt=G.hurt;G.hurt=(n,dmg,car)=>{const h=(G.car?G.car.g:G.hero).position,dx=n.g.position.x-h.x,dz=n.g.position.z-h.z,d=Math.hypot(dx,dz)||1;
 if(!n.wrapped&&!n.generic){hurt?.(n,dmg,car)}else{if(n.down>0)return;G.cityAudio?.sfx('hit');n.hp=(n.hp??80)-dmg;if(n.cop)G.crime?.(1,'You attacked an officer.',true);else if(Math.random()<.35)G.crime?.(1,'Assault.');
  if(n.hp<=0){n.down=8;n.g.rotation.x=-1.5;n.g.position.y=.3}}
 /* a solid hit takes them off their feet */
 if(!(n.down>0)&&(car||dmg>=30||Math.random()<.4)){if(n.wrapped)n.down=2.2;else{n.down=2.2;n.angry=false}}
 else if(!(n.down>0))move(n.g.position,dx/d*.5,dz/d*.5)};
let scan=0;
G.hooks.push((dt,t)=>{if(!G.playing)return;
 /* health can never sit below zero: you go to hospital */
 if((G.s.hp??100)<=0)G.hospital?.('You passed out.');if((scan-=dt)<=0){scan=.7;register()}
 /* people nobody else is steering get up on their own */
 for(const n of people()){if(!n.generic||!(n.down>0))continue;if((n.down-=dt)<=0){n.down=0;n.hp=80;n.g.rotation.x=n.g.rotation.z=0;n.g.position.y=0}}
 if(G.car||(G.action&&G.action.label))return;const h=G.hero.position;let best=null,bd=2.4;for(const n of people()){if(n.down>0||n.angry||!n.g.parent)continue;const d=n.g.position.distanceTo(h);if(d<bd){bd=d;best=n}}
 if(best){const n=best;G.action={label:'Talk',run:()=>{n.g.rotation.y=Math.atan2(h.x-n.g.position.x,h.z-n.g.position.z);panel(n.name||'Local',LINES[Math.random()*LINES.length|0],[['What you know?',()=>say((n.name||'Local')+': '+LINES[Math.random()*LINES.length|0],4)],['Step off',()=>{}]])}}}});
G.everyone={register};
