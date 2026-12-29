// Each story mission continues after its first job: meet the contact, make a call, shake the heat, bring it home.
import {G,person,panel,say} from './city3d.js?v=19';
const NAMES=['Dre','Tasha','Old Man Pope','Kiko','Simone'],SPOTS=[[-22,22],[66,-22],[-66,-66],[22,66],[-22,-110]],HOME=[215,-40];
let contact=null,asked=false;
function aim(x,z,text){G.manual=true;G.objective={text,x,z};G.s.way={x,z}}
const near=(x,z,r)=>{const p=(G.car?.g||G.ride?.g||G.hero).position;return Math.hypot(p.x-x,p.z-z)<r};
function drop(){if(contact){G.scene.remove(contact);contact=null}}
function setup(){const M=G.jobs.story.list;M.forEach((m,n)=>{const first=m.done.bind(m),start=m.start?.bind(m),[x,z]=SPOTS[n%5],who=NAMES[n%5];
 const st=()=>G.s.mp?.n===n?G.s.mp:(G.s.mp={n,phase:0,choice:null});
 m.start=()=>{const s=st();asked=false;drop();if(!s.phase)return start?.();setTimeout(()=>say('Checkpoint: picking up where you left off.',3))};
 m.done=()=>{const s=st();
  if(s.phase===0){if(!first())return false;s.phase=1;G.cutscene?.([`${who}: "You handled that. It ain't over, though."`,`${who}: "Come see me. Don't bring heat."`],x,z);return false}
  if(s.phase===1){if(!contact){contact=person('#3c6e4a');contact.position.set(x,0,z);aim(x,z,'Meet '+who)}
    if(!asked&&!G.car&&near(x,z,8)&&!G.wanted&&document.getElementById('panel').hidden){asked=true;const pick=c=>{s.choice=c;s.phase=2;drop();if(c==='loud'){G.s.cash+=75;G.crime?.(2,'Shots reported after your meet.')}else G.s.rep++;aim(...HOME,'Lose the police, then bring it to the projects')};
      panel(`${who}: "Dude from the other side saw you. How we playing it?"`,'Your choice changes how this ends.',[['Keep it quiet (+rep)',()=>pick('quiet')],['Make noise (+$75, police come)',()=>pick('loud')]])}
    else if(asked&&!near(x,z,10))asked=false;return false}
  if(G.wanted||!near(...HOME,7))return false;const c=s.choice;G.s.mp=null;G.cutscene?.([c==='quiet'?`${who}: "Clean. Nobody even knows your name. That's power."`:`${who}: "You loud. Whole block heard. Watch your back."`],...HOME);return true}})}
/* an officer working the middle of a busy corner */
let cop=null,ready=false;
G.hooks.push((dt,t)=>{if(!ready&&G.jobs?.story){ready=true;setup()}if(!G.playing)return;if(!cop){cop=person('#1b2a55');cop.position.set(22,0,22)}
 const turn=Math.floor(t/8)%2;cop.rotation.y=turn?Math.PI/2:0;cop.arms[0].rotation.x=-1.5;cop.arms[1].rotation.x=-2.6+Math.sin(t*7)*.4});
