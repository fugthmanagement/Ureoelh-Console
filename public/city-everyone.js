// No ghosts: every person you can see can be punched, shot and talked to.
import {G,move,walk,say,panel} from './city3d.js?v=325';
const known=new Map();
const people=()=>G.people||[];
/* officers and guards keep their own health; this lets the same punch reach them */
function adapter(o,cop){return{g:o.g,name:cop?'Officer':'Guard',squat:true,wrapped:true,cop,owner:o,get hp(){return o.hp},set hp(v){o.hp=v},get dead(){return !!o.dead},set dead(v){o.dead=!!v},get down(){return o.down===true?99:o.down||0},set down(v){o.down=typeof o.down==='boolean'?v>0:v}}}
function register(){const pop=G.population;if(!pop)return;pop.sweep();
 // During reboarding (especially police cruisers), retain the driver's identity but remove the old street wrapper.
 for(const [g,n] of known){const activeFoot=n.owner&&G.police?.cruisers?.some(c=>c.out&&c.footAgent===n.owner);if(!pop.inScene(g)||g.parent!==G.scene&&!activeFoot){const i=people().indexOf(n);if(i>=0)people().splice(i,1);known.delete(g);if(!pop.inScene(g))pop.release(g)}}
 const have=new Set(people().map(n=>n.g));
 const add=(n)=>{if(have.has(n.g))return;const r=pop.bind(n,{role:n.cop?'police':'civilian'});if(!r){n.g.userData.populationHidden=true;n.g.visible=false;return}
  if(n.g.userData.populationHidden){delete n.g.userData.populationHidden;n.g.visible=true}
  people().push(n);have.add(n.g);known.set(n.g,n)};
 for(const n of people()){if(!n.g?.parent)continue;const r=pop.bind(n,{role:n.cop||n.officer?'police':'civilian'});if(!r){n.g.userData.populationHidden=true;n.g.visible=false}else if(n.g.userData.populationHidden){delete n.g.userData.populationHidden;n.g.visible=true}}
 for(const c of G.police?.cruisers||[])if(c.out&&c.footAgent)add(adapter(c.footAgent,true));
 for(const o of G.police?.squad||[])add(adapter(o,true));for(const p of G.police?.patrols||[])for(const o of p.men)add(adapter(o,true));for(const o of G.jobs?.guards||[])add(adapter(o,false));
 const drivers=new Set([...(G.cars||[]),...(G.police?.cruisers||[])].map(c=>c.driver));
 G.scene.traverse(o=>{if(o.legs&&o.arms&&!o.userData.cityOnlinePeer&&o!==G.hero&&!have.has(o)&&!drivers.has(o)&&o.parent===G.scene)add({g:o,name:'Local',squat:true,generic:true,hp:80,speed:3,tx:o.position.x,tz:o.position.z})});
 for(const [g,n] of known)if(!pop.inScene(g)){const i=people().indexOf(n);if(i>=0)people().splice(i,1);known.delete(g);pop.release(g)}}
// All residents, guards and officer wrappers now use the authoritative
// G.hurt -> G.injury path. This registry does not apply a second damage or
// random knockdown pass.
let scan=0;
G.hooks.push((dt,t)=>{if(!G.playing)return;
 /* health can never sit below zero: you go to hospital */
 if((G.s.hp??100)<=0&&!G.emergencyServices?.playerWaiting)G.hospital?.('You passed out.');if((scan-=dt)<=0){scan=.7;register()}
 /* people nobody else is steering get up on their own */
 for(const n of people()){if(n.dead||!n.generic||!(n.down>0)||n.emergencyCase||n.emergencyCarried||n.hp<=0)continue;if((n.down-=dt)<=0){n.down=0;n.g.rotation.x=n.g.rotation.z=0;n.g.position.y=G.habitatFloors?.active?.y??G.landHeight?.(n.g.position.x,n.g.position.z)??0}}
 if(G.car||G.ride||(G.action&&G.action.label))return;const h=G.hero.position;let best=null,bd=2.4;for(const n of people()){if(n.dead||n.down>0||n.angry||n.activityOverride||n.g.parent!==G.scene||!n.g.visible||n.rid===undefined)continue;const d=n.g.position.distanceTo(h);if(d<bd){bd=d;best=n}}
 if(best){const n=best;G.action={label:'Talk',run:()=>{if(G.talk)G.talk(n);else panel(n.name||'Local','They are not ready to talk.',[])}}}});
G.everyone={register};
