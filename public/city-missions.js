// Trigger the repository's offline-manifest refresh after mission updates.
// Mission journal: main story, side, contact, random and activity missions, completion screen, consequences.
import {G,PLACES,panel,say,save} from './city3d.js?v=13';
const S=()=>G.s,log=()=>S().log||={done:[],trust:{},live:null};
const near=(p,r=8)=>Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z)<r;
const go=(x,z,text,on)=>({at:{x,z},text,on});
const at=k=>({x:PLACES[k].door.x,z:PLACES[k].door.z});
/* each step: where to go, what you are told on arrival */
const JOBS={
 mechanic:{cat:'side',name:'Parts Run',who:'Lou the mechanic',pay:90,rep:1,steps:[['chop','Lou: My supplier flaked. Take this box to the gas station side.'],['guns','Clerk: You Lou’s runner? Sign here.'],['chop','Lou: On time. I remember that.']]},
 rematch:{cat:'side',name:'The Rematch',who:'Big Ru',pay:120,rep:1,steps:[['dice','Big Ru: You took my money. I want it back, or you hold this envelope for me.'],['cards','Dealer: Envelope. Good. Tell Ru we are even.']]},
 backpack:{cat:'side',name:'Lost Backpack',who:'Miss Dee',pay:40,rep:3,steps:[['court','Miss Dee: My grandson left his bag by the store.'],['store','You found it behind the ice machine.'],['court','Miss Dee: God bless you. The whole block will hear.']]},
 cousin:{cat:'contact',name:'Family Favor',who:'Cousin Tay',pay:150,rep:2,choice:true,steps:[['court','Tay: A man owes me. Go collect at Threads.'],['clothes','Man: I got half. That is all I got.']]},
 nurse:{cat:'contact',name:'Night Shift',who:'Nurse Kiki',pay:70,rep:2,steps:[['hospital','Kiki: My ride never came. Bring my food from the store.'],['store','Order picked up.'],['hospital','Kiki: You need patching, come to me first.']]}};
const RANDOM=[['A man dropped his wallet. Return it to the Card Room.','cards',30],['A stranded driver needs someone to tell the mechanic.','chop',45],['Somebody left a phone on the bench. The phone shop can trace it.','phone',35]];
/* completion screen */
const card=document.createElement('div');card.hidden=true;card.style.cssText='position:fixed;inset:0;z-index:19;display:grid;place-items:center;background:#000c;text-align:center;font:700 16px system-ui';document.body.append(card);card.onclick=()=>card.hidden=true;
export function complete(name,pay,rep,note){card.innerHTML=`<div style="border:2px solid #ffc93c;border-radius:18px;padding:22px;background:#111a2c"><div style="font:italic 900 30px Georgia;color:#ffc93c">MISSION COMPLETE</div><h3>${name}</h3><p>+$${pay} · Rep +${rep}</p><p style="color:#9fe8ff">${note}</p><small>tap to continue</small></div>`;card.hidden=false}
G.missionDone=complete;
function point(p,text){G.manual=true;G.objective={text,x:p.x,z:p.z};S().way={x:p.x,z:p.z}}
G.missionPoint=(k,name)=>point(at(k),name);
function begin(id){const l=log();if(l.live)return say('Finish or drop your current job first.');l.live={id,step:0};const j=JOBS[id];point(at(j.steps[0][0]),j.name);say(`${j.who} hits you up.`);save()}
function finish(id,pay,note){const j=JOBS[id],l=log();S().cash+=pay;S().rep+=j.rep;l.done.push(j.name);l.live=null;G.manual=false;S().way=null;complete(j.name,pay,j.rep,note);save()}
function arrive(){const l=log(),j=JOBS[l.live.id],[,line]=j.steps[l.live.step],id=l.live.id,last=l.live.step===j.steps.length-1;
 l.live.asked=l.live.step;
 if(id==='cousin'&&l.live.step===1)return panel('Threads · Debt collection','Tay sent you here to collect a debt. You are not here to shop. The man offers half. Choose how you handle the conversation.',[
  ['Take the $60 he offers · keep it quiet',()=>{l.trust.block=(l.trust.block||0)+1;finish(id,60,'You took the partial payment. The man remembers you kept it calm.')}],
  ['Demand the full amount · risk heat',()=>{G.crime?.(1,'A debt collection argument was reported.');l.trust.tay=(l.trust.tay||0)+1;finish(id,j.pay,'You pressed for the full debt. Tay is satisfied, but the block is talking.')}]
 ]);
 const next=()=>{if(last){if(j.choice)return panel(j.who,'What do you do with the money?',[['Take it all back to Tay',()=>{l.trust.tay=(l.trust.tay||0)+1;finish(id,j.pay,'Tay trusts you more.')}],['Let the man keep some',()=>{l.trust.block=(l.trust.block||0)+1;finish(id,60,'The block saw mercy. Tay noticed too.')}]]);return finish(id,j.pay,j.who+' will remember this.')}l.live.step++;point(at(j.steps[l.live.step][0]),j.name);save()};
 panel(j.who,line,[['Continue',next]])}
function random(){const [text,k,pay]=RANDOM[Math.random()*RANDOM.length|0],l=log();panel('Incoming city favor',text+'\n\nThis is a small optional contract. Accepting adds a destination and a clear task; declining leaves your current plans alone.',[['Accept favor · 
const sec=(t)=>[`— ${t} —`,()=>G.missionMenu()];
G.missionMenu=()=>{const s=S(),l=log(),st=G.jobs?.story,n=s.mission||0,o=[];
 o.push(sec(`MAIN STORY ${n}/5`));if(st&&n<5)o.push(st.live===n?[`Active: ${st.list[n].name} (tap to mark)`,()=>st.mark(n)]:[`▶ ${n+1}. ${st.list[n].name}`,()=>st.play(n)]);
 for(const cat of ['side','contact']){o.push(sec(cat.toUpperCase()+' MISSIONS'));for(const [id,j] of Object.entries(JOBS))if(j.cat===cat&&!l.done.includes(j.name))o.push([l.live?.id===id?`Active: ${j.name}`:`${j.name} · ${j.who} · $${j.pay}`,()=>l.live?.id===id?point(at(j.steps[l.live.step][0]),j.name):begin(id)])}
 o.push(sec('RANDOM & ACTIVITIES'),['📡 Request a city favor',random],['⚙️ Mission setup · '+(s.randomFavors?'ON':'OFF'),()=>panel('Mission setup','Control optional incoming random favors. They never start while you are already working a contract.',[['Turn random favors '+(s.randomFavors?'OFF':'ON'),()=>{s.randomFavors=!s.randomFavors;save();G.missionMenu()}],['Set incoming frequency: rare',()=>{s.randomFrequency='rare';save();say('Incoming favors set to rare.') }],['Set incoming frequency: normal',()=>{s.randomFrequency='normal';save();say('Incoming favors set to normal.') }]])],['Dice Alley',()=>point(at('dice'),'Dice Alley')],['Five-card draw',()=>point(at('cards'),'Card Room')],['Day job',()=>point(at('court'),'Community Court')]);
 if(l.live)o.push(['Drop current job',()=>{l.live=null;G.manual=false;s.way=null}]);
 if(st)o.push(['📞 Call / dismiss crew',()=>G.jobs.callCrew()]);
 panel('🎬 Mission journal',`Completed: ${[...(st?st.list.slice(0,n).map(m=>m.name):[]),...l.done].join(', ')||'nothing yet'}`,o)};
let next=150;
G.hooks.push(dt=>{if(!G.playing||G.car)return;const l=log(),open=document.getElementById('panel').hidden;
 if(l.live&&open){if(l.live.random){const r=l.live.random;if(near(at(r.k),5)){G.action={label:'Check in · read the favor',run:()=>panel('Contract check-in',r.text+'\n\nYou made it to the right place. Check in to complete this favor and collect the agreed payment.',[['Check in · collect 
  else{const j=JOBS[l.live.id],p=at(j.steps[l.live.step][0]),distance=Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z);if(distance<11){G.action={label:'Meet '+j.who,run:arrive};if(distance<8&&l.live.asked!==l.live.step)arrive()}else l.live.asked=null}}
 if((next-=dt)<0){next=(S().randomFrequency==='rare'?420:180)+Math.random()*180;if(S().randomFavors&&open&&!l.live&&!G.wanted)random()}});
+pay,()=>{if(l.live)return say('Finish or drop your current job first.');l.live={random:{k,pay,text},step:0};point(at(k),'Favor: '+text);say('Contract accepted. Reach the marker and tap Action to check in.',4);save()}],['Decline',()=>{}]])}
const sec=(t)=>[`— ${t} —`,()=>G.missionMenu()];
G.missionMenu=()=>{const s=S(),l=log(),st=G.jobs?.story,n=s.mission||0,o=[];
 o.push(sec(`MAIN STORY ${n}/5`));if(st&&n<5)o.push(st.live===n?[`Active: ${st.list[n].name} (tap to mark)`,()=>st.mark(n)]:[`▶ ${n+1}. ${st.list[n].name}`,()=>st.play(n)]);
 for(const cat of ['side','contact']){o.push(sec(cat.toUpperCase()+' MISSIONS'));for(const [id,j] of Object.entries(JOBS))if(j.cat===cat&&!l.done.includes(j.name))o.push([l.live?.id===id?`Active: ${j.name}`:`${j.name} · ${j.who} · $${j.pay}`,()=>l.live?.id===id?point(at(j.steps[l.live.step][0]),j.name):begin(id)])}
 o.push(sec('RANDOM & ACTIVITIES'),['Look for trouble (random encounter)',random],['Dice Alley',()=>point(at('dice'),'Dice Alley')],['Five-card draw',()=>point(at('cards'),'Card Room')],['Day job',()=>point(at('court'),'Community Court')]);
 if(l.live)o.push(['Drop current job',()=>{l.live=null;G.manual=false;s.way=null}]);
 if(st)o.push(['📞 Call / dismiss crew',()=>G.jobs.callCrew()]);
 panel('🎬 Mission journal',`Completed: ${[...(st?st.list.slice(0,n).map(m=>m.name):[]),...l.done].join(', ')||'nothing yet'}`,o)};
let next=150;
G.hooks.push(dt=>{if(!G.playing||G.car)return;const l=log(),open=document.getElementById('panel').hidden;
 if(l.live&&open){if(l.live.random){const r=l.live.random;if(near(at(r.k),5)){S().cash+=r.pay;S().rep++;l.live=null;G.manual=false;S().way=null;complete('Favor done',r.pay,1,'Word travels.');save()}}
  else{const j=JOBS[l.live.id],p=at(j.steps[l.live.step][0]),distance=Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z);if(distance<11){G.action={label:'Meet '+j.who,run:arrive};if(distance<8&&l.live.asked!==l.live.step)arrive()}else l.live.asked=null}}
 if((next-=dt)<0){next=180+Math.random()*120;if(open&&!l.live&&!G.wanted)random()}});
+r.pay,()=>{S().cash+=r.pay;S().rep++;l.live=null;G.manual=false;S().way=null;complete('Favor done',r.pay,1,'Word travels.');save()}],['Review details',()=>say(r.text,5)],['Cancel contract',()=>{l.live=null;G.manual=false;S().way=null;save()}]])}}}
  else{const j=JOBS[l.live.id],p=at(j.steps[l.live.step][0]),distance=Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z);if(distance<11){G.action={label:'Meet '+j.who,run:arrive};if(distance<8&&l.live.asked!==l.live.step)arrive()}else l.live.asked=null}}
 if((next-=dt)<0){next=180+Math.random()*120;if(open&&!l.live&&!G.wanted)random()}});
+pay,()=>{if(l.live)return say('Finish or drop your current job first.');l.live={random:{k,pay,text},step:0};point(at(k),'Favor: '+text);say('Contract accepted. Reach the marker and tap Action to check in.',4);save()}],['Decline',()=>{}]])}
const sec=(t)=>[`— ${t} —`,()=>G.missionMenu()];
G.missionMenu=()=>{const s=S(),l=log(),st=G.jobs?.story,n=s.mission||0,o=[];
 o.push(sec(`MAIN STORY ${n}/5`));if(st&&n<5)o.push(st.live===n?[`Active: ${st.list[n].name} (tap to mark)`,()=>st.mark(n)]:[`▶ ${n+1}. ${st.list[n].name}`,()=>st.play(n)]);
 for(const cat of ['side','contact']){o.push(sec(cat.toUpperCase()+' MISSIONS'));for(const [id,j] of Object.entries(JOBS))if(j.cat===cat&&!l.done.includes(j.name))o.push([l.live?.id===id?`Active: ${j.name}`:`${j.name} · ${j.who} · $${j.pay}`,()=>l.live?.id===id?point(at(j.steps[l.live.step][0]),j.name):begin(id)])}
 o.push(sec('RANDOM & ACTIVITIES'),['Look for trouble (random encounter)',random],['Dice Alley',()=>point(at('dice'),'Dice Alley')],['Five-card draw',()=>point(at('cards'),'Card Room')],['Day job',()=>point(at('court'),'Community Court')]);
 if(l.live)o.push(['Drop current job',()=>{l.live=null;G.manual=false;s.way=null}]);
 if(st)o.push(['📞 Call / dismiss crew',()=>G.jobs.callCrew()]);
 panel('🎬 Mission journal',`Completed: ${[...(st?st.list.slice(0,n).map(m=>m.name):[]),...l.done].join(', ')||'nothing yet'}`,o)};
let next=150;
G.hooks.push(dt=>{if(!G.playing||G.car)return;const l=log(),open=document.getElementById('panel').hidden;
 if(l.live&&open){if(l.live.random){const r=l.live.random;if(near(at(r.k),5)){S().cash+=r.pay;S().rep++;l.live=null;G.manual=false;S().way=null;complete('Favor done',r.pay,1,'Word travels.');save()}}
  else{const j=JOBS[l.live.id],p=at(j.steps[l.live.step][0]),distance=Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z);if(distance<11){G.action={label:'Meet '+j.who,run:arrive};if(distance<8&&l.live.asked!==l.live.step)arrive()}else l.live.asked=null}}
 if((next-=dt)<0){next=180+Math.random()*120;if(open&&!l.live&&!G.wanted)random()}});
