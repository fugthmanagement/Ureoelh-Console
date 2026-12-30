// Every chapter continues after its first objective: meet a named contact, make a choice,
// shake the heat, and return to the actual apartment. All stages survive Continue.
import {G,PLACES,person,panel,say,save} from './city3d.js?v=27';
const NAMES=['Dre','Tasha','Old Man Pope','Kiko','Simone'],SPOTS=[[-22,22],[66,-22],[-66,-66],[22,66],[-22,-110]];
let contact=null,ready=false,activeSave=null;
const home=()=>PLACES.home.door;
const near=(x,z,r)=>{const p=(G.car?.g||G.ride?.g||G.hero).position;return Math.hypot(p.x-x,p.z-z)<r};
function ensure(x,z,text,clear=false){if(clear||!G.manual||G.objective?.x!==x||G.objective?.z!==z||G.objective?.text!==text){if(clear)G.nav?.clear?.();G.manual=true;G.objective={text,x,z};G.nav?.refresh?.();}}
function drop(){if(!contact)return;if(contact.n){contact.n.activityOverride=contact.oldActivity;contact.n.squat=contact.oldSquat;contact.g.position.copy(contact.prior);contact.g.rotation.y=contact.yaw}else G.scene.remove(contact.g);contact=null}
function meetSpot(n){const [x,z]=SPOTS[n];for(const r of [0,2,4,6])for(const [dx,dz] of [[0,r],[r,0],[0,-r],[-r,0]])if(!G.blocked(x+dx,z+dz,.8))return {x:x+dx,z:z+dz};return {x,z}}
function stage(n){return G.s.mp?.n===n?G.s.mp:(G.s.mp={n,phase:0,choice:null,meet:meetSpot(n)})}
function arrangeContact(who,x,z){
 if(contact)return;const n=(G.people||[]).find(p=>p.name===who&&p.g&&!p.down&&!p.cop&&!p.vehicle&&!p.activityOverride)|| (G.people||[]).find(p=>p.g&&!p.down&&!p.cop&&!p.vehicle&&!p.activityOverride&&!p.squat&&p.g.position.x<500);
 if(n){contact={g:n.g,n,oldActivity:n.activityOverride,oldSquat:n.squat,prior:n.g.position.clone(),yaw:n.g.rotation.y};n.activityOverride='story-meet';n.squat=true;n.g.visible=true}else contact={g:person('#3c6e4a')};contact.g.position.set(x,0,z)
}
const clearHeat=()=>G.storyHeatClear?.()??!G.wanted;
function remark(n){const s=stage(n),who=NAMES[n],{x,z}=s.meet||=meetSpot(n);if(!s.phase){const o=G.storyStageGoal?.(n);if(o)G.markMissionObjective?.(o,true);return}if(s.phase===1){ensure(x,z,clearHeat()?'Meet '+who:'Lose the police before meeting '+who,true);return}const h=home();ensure(h.x,h.z,clearHeat()?'Return to the projects · meet '+who:'Lose the police, then return to the projects',true)}
function setup(){if(ready||!G.jobs?.story)return;ready=true;const M=G.jobs.story.list;M.forEach((m,n)=>{if(m.scripted)return;const first=m.done.bind(m),start=m.start?.bind(m),who=NAMES[n];
 m.start=()=>{drop();G.s.mp={n,phase:0,choice:null,meet:meetSpot(n)};start?.()};
 m.done=()=>{
  if(activeSave!==G.s){drop();activeSave=G.s}
  const s=stage(n),{x,z}=s.meet||=meetSpot(n);
  if(s.phase===0){G.manual=true;if(!first()){const goal=G.storyStageGoal?.(n);if(goal&&G.objective?.text!==goal.text)G.markMissionObjective?.(goal);return false}s.phase=1;ensure(x,z,clearHeat()?'Meet '+who:'Lose the police before meeting '+who,true);save();G.cutscene?.([`${who}: "You handled that. It ain't over, though."`,`${who}: "Come see me. Don't bring heat."`],x,z);return false}
  if(s.phase===1){arrangeContact(who,x,z);ensure(x,z,clearHeat()?'Meet '+who:'Lose the police before meeting '+who);
   if(!G.car&&!G.ride&&near(x,z,8)){
    G.storyAction={label:clearHeat()?'Meet '+who:'Meet '+who+' · lose heat',run:()=>{if(!clearHeat())return say('Come back without an active police search.',3);
      const choose=c=>{if(s.phase!==1)return;s.choice=c;s.phase=2;drop();if(c==='loud'){G.s.cash+=75;G.crime?.(2,'A disturbance was reported after your meet.')}else G.s.rep++;const h=home();ensure(h.x,h.z,clearHeat()?'Return to the projects · meet '+who:'Lose the police, then return to the projects',true);save()};
      panel(who+' · Word on the block','Your contact heard someone saw you. Choose how you want to end the job.',[['Keep it quiet (+rep)',()=>choose('quiet')],['Make noise (+$75, police come)',()=>choose('loud')]])}}}
   return false}
  if(s.phase===2){const h=home();ensure(h.x,h.z,clearHeat()?'Return to the projects · meet '+who:'Lose the police, then return to the projects');
    if(!G.car&&!G.ride&&near(h.x,h.z,7))G.storyAction={label:'Finish '+m.name,run:()=>{if(!clearHeat())return say('Lose the active police search before bringing this home.',4);s.phase=3;save()}};return false}
  if(s.phase===3){const c=s.choice,h=home();drop();G.s.mp=null;G.cutscene?.([c==='quiet'?`${who}: "Clean. Nobody even knows your name. That's power."`:`${who}: "You loud. Whole block heard. Watch your back."`],h.x,h.z);return true}
  return false}});G.storyRemark=()=>{const n=G.jobs.story.live;if(n>=0&&!M[n].scripted)remark(n)}}
setup();G.hooks.push(()=>{if(!ready)setup();if(activeSave&&activeSave!==G.s){drop();activeSave=G.s}});
