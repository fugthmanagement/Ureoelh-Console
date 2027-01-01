// Trigger the repository's offline-manifest refresh after mission updates.
// Mission journal: main story, side, contact, random and activity missions, completion screen, consequences.
import './city-campaign.js?v=325';
import './city-season.js?v=325';
import {G,PLACES,panel,question,say,save} from './city3d.js?v=325';
const S=()=>G.s,log=()=>{const l=S().log||={done:[],trust:{},live:null};l.done||=[];l.trust||={};return l};
const player=()=>(G.car?.g||G.ride?.g||G.hero).position;const near=(p,r=8)=>Math.hypot(p.x-player().x,p.z-player().z)<r;
const go=(x,z,text,on)=>({at:{x,z},text,on});
const at=k=>({x:PLACES[k].door.x,z:PLACES[k].door.z});
/* each step: where to go, what you are told on arrival */
const JOBS={
 mechanic:{cat:'side',name:'Parts Run',who:'Lou the mechanic',pay:90,rep:1,steps:[['chop','Lou: My supplier flaked. Take this box to the gas station side.'],['guns','Clerk: You Lou’s runner? Sign here.'],['chop','Lou: On time. I remember that.']]},
 rematch:{cat:'side',name:'The Rematch',who:'Big Ru',pay:120,rep:1,steps:[['dice','Big Ru: You took my money. I want it back, or you hold this envelope for me.'],['cards','Dealer: Envelope. Good. Tell Ru we are even.']]},
 backpack:{cat:'side',name:'Lost Backpack',who:'Miss Dee',pay:40,rep:3,steps:[['court','Miss Dee: My grandson left his bag by the store.'],['store','You found it behind the ice machine.'],['court','Miss Dee: God bless you. The whole block will hear.']]},
 cousin:{cat:'contact',name:'Family Favor',who:'Cousin Tay',pay:150,rep:2,choice:true,steps:[['court','Tay: A man owes me. Go collect at Threads.'],['clothes','Man: I got half. That is all I got.']]},
 nurse:{cat:'contact',name:'Night Shift',who:'Nurse Kiki',pay:70,rep:2,steps:[['hospital','Kiki: My ride never came. Bring my food from the store.'],['store','Order picked up.'],['hospital','Kiki: You need patching, come to me first.']]},
 delivery:{cat:'side',name:'Dinner Rush',who:'Manny at the Diner',pay:85,rep:1,steps:[['court','Manny: Take these meal vouchers to the diner.'],['diner','The kitchen confirms the delivery.'],['court','Manny: Good work. Here is your cut.']]},
 handset:{cat:'side',name:'Phone Recovery',who:'S.A.E. Technician',pay:95,rep:1,steps:[['phone','Technician: A customer left a phone at the counter.'],['court','The customer confirms it is theirs.']]},
 medic:{cat:'contact',name:'First Aid Run',who:'Nurse Kiki',pay:110,rep:2,steps:[['hospital','Kiki: We are low on supplies. Check the corner store.'],['store','You picked up the medical supply parcel.'],['hospital','Kiki: That will help a lot.']]},
 security:{cat:'side',name:'Court Security',who:'Officer Bell',pay:100,rep:2,steps:[['guns','Bell: Pick up the sealed equipment case.'],['court','Bell: You got it here in one piece.']]},
 night:{cat:'side',name:'Closing Time',who:'Nia at Dice Alley',pay:75,rep:1,steps:[['diner','Nia: Meet me after my shift.'],['cards','Nia: Walk me over here. Thanks for looking out.']]},
 courier:{cat:'side',name:'Express Courier',who:'Lou the mechanic',pay:125,rep:2,steps:[['chop','Lou: Take this envelope to S.A.E.'],['phone','S.A.E.: Signed and received.']]},
 witness:{cat:'contact',name:'A Witness Called',who:'Court Clerk',pay:90,rep:2,steps:[['court','Clerk: A witness needs a ride to County.'],['prison','The witness checks in at the County entrance.']]},
 repair:{cat:'side',name:'Parts and Paperwork',who:'Lou the mechanic',pay:140,rep:2,steps:[['chop','Lou: Pick up the parts receipt.'],['guns','The supplier stamps the receipt.'],['chop','Lou: Everything matches.']]},
 food:{cat:'side',name:'Block Cookout',who:'Miss Dee',pay:65,rep:1,steps:[['store','Miss Dee: Grab the drinks and meet me at the diner.'],['diner','The cookout crew is ready.']]},
 lost:{cat:'contact',name:'Lost Keys',who:'Your Neighbor',pay:55,rep:1,steps:[['home','Neighbor: I dropped my keys near the corner store.'],['store','You found the keys by the entrance.'],['home','Neighbor: You saved my day.']]},
 neighbor:{cat:'contact',name:'A Small Favor',who:'Miss Dee',pay:80,rep:2,steps:[['home','Miss Dee: Can you check on the folks at the court?'],['court','Everybody is alright. Bring the message home.'],['home','Miss Dee: Thank you for checking.']]},
 escort:{cat:'side',name:'Safe Walk',who:'Nia',pay:105,rep:2,steps:[['diner','Nia: Meet me outside the diner.'],['court','Nia: Thanks for walking with me.']]}};
const RANDOM=[['A man dropped his wallet. Return it to the Card Room.','cards',30],['A stranded driver needs someone to tell the mechanic.','chop',45],['Somebody left a phone on the bench. The phone shop can trace it.','phone',35]];
/* One completion card, one transaction. Mission markers do not award anything by proximity. */
const card=document.createElement('div');card.hidden=true;card.id='missionComplete';card.style.cssText='position:fixed;inset:0;z-index:69;display:grid;place-items:center;background:#000c;text-align:center;font:700 16px system-ui';document.body.append(card);let wasPlaying=false;
card.onclick=()=>{card.hidden=true;G.playing=wasPlaying;G.missionResultOpen=false;save()};
export function complete(name,pay,rep,note){card.replaceChildren();const b=document.createElement('div');b.className='mission-result-card';for(const [tag,content] of [['strong','MISSION COMPLETE'],['h3',name],['p','+$'+pay+' · Rep +'+rep],['p',note],['button','Continue']]){const t=document.createElement(tag);t.textContent=content;if(tag==='strong')t.style.cssText='font:italic 900 28px Georgia;color:#ffc93c';b.append(t)}card.append(b);if(card.hidden)wasPlaying=G.playing;G.playing=false;G.missionResultOpen=true;G.resetMovement?.();card.hidden=false}
G.missionDone=complete;
function point(p,text,pay=0,type='journal',key){G.side?.add('Journal',text,p,pay,900,{type,missionKey:key});}
G.missionPoint=(k,name)=>point(at(k),name,0,'activity',k);
function markerFor(id){return G.side?.list().find(h=>h.type==='journal'&&h.missionKey===id)}
function clearMarker(id){for(const h of G.side?.list().filter(h=>h.type==='journal'&&h.missionKey===id)||[])G.side.drop(h)}
const jobStep=(j,n)=>{const [k,line]=j.steps[n];return {k,p:at(k),line,role:n===0?'Briefing':n===j.steps.length-1?'Complete':'Collect / check in'}};
function markJob(id){const l=log(),j=JOBS[id];if(!j||l.live?.id!==id)return;const st=jobStep(j,l.live.step);point(st.p,j.name,0,'journal',id);say(j.name+' · '+(l.live.step+1)+'/'+j.steps.length+' · '+PLACES[st.k].name,3)}
function begin(id){const l=log(),j=JOBS[id];if(!j||l.done.includes(j.name))return say('This mission is already completed.');if(l.live||G.campaign?.state()?.active||G.season?.active)return say('Finish or drop your current job first.');G.missionCheckpoint?.capture('journal',j.name);l.live={id,step:0,cargo:false};markJob(id);say(j.who+' · '+j.name+' · '+j.steps.length+' steps · $'+j.pay,5);save()}
function finish(id,pay,note){const j=JOBS[id],l=log();if(l.live?.id!==id||l.done.includes(j.name))return;S().cash=(S().cash||0)+pay;G.campaign?.recordCash(pay,['mechanic','nurse','delivery','handset','medic','courier','repair','food','lost','neighbor','escort'].includes(id)?'wages':'unknown','journal',S().cash-pay);S().rep=(S().rep||0)+j.rep;l.done.push(j.name);(l.history||=[]).push({id,name:j.name,pay,rep:j.rep,clock:S().clock||0,note});l.live=null;clearMarker(id);G.missionCheckpoint?.clear('journal');complete(j.name,pay,j.rep,note);save()}
function arrive(){const l=log(),id=l.live?.id,j=JOBS[id];if(!j)return;const n=l.live.step,{k,p,line}=jobStep(j,n),last=n===j.steps.length-1;if(!near(p,11)||G.car||G.ride)return;const valid=()=>log().live?.id===id&&log().live.step===n;
 if(id==='cousin'&&n===1)return question('Threads · Debt collection','Tay sent you here to collect a debt. You are not here to shop. The man offers half. Choose how you handle the conversation.',[
  ['Take the $60 he offers · keep it quiet',()=>{if(!valid())return;l.trust.block=(l.trust.block||0)+1;finish(id,60,'You took the partial payment. The man remembers you kept it calm.')}],
  ['Demand the full amount · risk heat',()=>{if(!valid())return;G.crime?.(1,'A debt collection argument was reported.');l.trust.tay=(l.trust.tay||0)+1;finish(id,j.pay,'You pressed for the full debt. Tay is satisfied, but the block is talking.')}]
 ],{tag:'Contact mission • '+j.name,dismissible:true});
 const next=()=>{if(!valid())return;if(last)return finish(id,j.pay,j.who+' will remember this.');if(n===j.steps.length-2)l.live.cargo=true;l.live.step++;markJob(id);save()};
 question(j.who+' · '+j.name,('Step '+(n+1)+' of '+j.steps.length+' · '+PLACES[k].name+'\n\n'+line),[[last?'Deliver / complete · +$'+j.pay: n===0?'Accept objective':'Confirm collection / continue',next],['Review mission journal',G.missionMenu]],{tag:'Mission • '+j.name,dismissible:true})}
function random(manual=true){const l=log();if((G.side?.list()||[]).some(h=>h.type==='favor'&&h.status!=='done'))return say('Finish or pass the favor you already have.',3);if(!manual&&(l.live||G.season?.active||G.campaign?.state()?.active||S().activeCityContract||G.jobs?.story?.live>=0||(G.side?.list()||[]).some(h=>h.status==='on')))return;const i=(l.randomCursor||0)%RANDOM.length,[text,k,pay]=RANDOM[i],p=at(k);l.randomCursor=(i+1)%RANDOM.length;G.side?.offer({type:'favor',missionKey:'favor-'+i,from:'City favor',title:PLACES[k].name+' favor',text,x:p.x,z:p.z,pay,left:300});save()}
G.recordFavor=h=>{const l=log();(l.randomDone||=[]).push({name:h.title,pay:h.pay,clock:S().clock||0});if(l.randomDone.length>30)l.randomDone.shift()};
const sec=t=>['— '+t+' —',()=>G.missionMenu()];
const activity=(k,name)=>{for(const h of G.side?.list().filter(h=>h.type==='activity')||[])G.side.drop(h);point(at(k),name,0,'activity',k);say('Activity marked. Use the real entrance or counter, then play.',4)};
G.missionMenu=()=>{if(G.onlineMode)return G.onlineEncounters?.guide();const s=S(),l=log(),st=G.jobs?.story,n=s.mission||0,o=[];
 const chapters=G.campaign?.chapters()||[],counts=G.season?.counts()||{main:Math.min(5,n),chapters:[Math.min(5,n),0,0],misc:0};
 o.push(sec('CAMPAIGN · '+counts.main+'/69 MAIN MISSIONS'));
 if(st?.live===1){const r=G.authoredStory?.rentStatus?.();if(r)o.push(sec('MAMA’S RENT · $'+r.paid+'/$'+r.due+' paid · $'+r.remaining+' due · $'+r.earned+' earned'))}
 for(let i=0;i<3;i++)o.push(['Chapter '+(i+1)+' · '+counts.chapters[i]+'/'+[23,30,16][i]+' completed',()=>G.season.menuChapter(i+1)]);
 o.push(['Miscellaneous quests · '+counts.misc+'/33',()=>G.season.menuMisc()]);
 if(G.season?.active)o.push(['Active: '+G.season.state().active.id+' · Resume / Drop',()=>G.season.detail(G.season.active.id)]);
 o.push(['Optional opening follow-ups',()=>panel('Optional opening follow-ups','These are bonuses, not part of the 69-mission story total.',chapters.flatMap(c=>c.missions.map(m=>[m.done?'✓ '+m.name:m.active?'Active: '+m.name:m.unlocked?'▶ '+m.name:'🔒 '+m.name,()=>{if(m.done)return say('Follow-up completed.');if(!m.unlocked)return say('Complete this opening episode first.');G.campaign.panel(m.id)}])))]);
 if(G.campaign?.state()?.active)o.push(['Drop active chapter follow-up',()=>{G.campaign.drop();G.missionMenu()}]);
 for(const cat of ['side','contact']){o.push(sec(cat.toUpperCase()+' MISSIONS'));for(const [id,j] of Object.entries(JOBS))if(j.cat===cat&&!l.done.includes(j.name))o.push([l.live?.id===id?`Active: ${j.name} · ${l.live.step+1}/${j.steps.length}`:`${j.name} · ${j.who} · $${j.pay}`,()=>l.live?.id===id?markJob(id):begin(id)])}
 o.push(sec('RANDOM & ACTIVITIES'),['📡 Request a city favor',()=>random()],['⚙️ Mission setup · '+(s.randomFavors?'ON':'OFF'),()=>panel('Mission setup','Control optional incoming random favors. They never start while you are already working a contract.',[['Turn random favors '+(s.randomFavors?'OFF':'ON'),()=>{s.randomFavors=!s.randomFavors;save();G.missionMenu()}],['Set incoming frequency: rare',()=>{s.randomFrequency='rare';save();say('Incoming favors set to rare.') }],['Set incoming frequency: normal',()=>{s.randomFrequency='normal';save();say('Incoming favors set to normal.') }]])],['Dice Alley',()=>activity('dice','Dice Alley')],['Five-card draw',()=>activity('cards','Card Room')],['Day job',()=>activity('court','Community Court')]);
 if(G.saveSlots?.getCheckpoint())o.push(['Restart from mission checkpoint',()=>panel('Restart mission?','Your progress since the checkpoint will be replaced.',[['Restart',()=>G.restoreCheckpoint?.()]])]);
 if(l.live)o.push(['Drop current job',()=>{const id=l.live.id;l.live=null;clearMarker(id);G.missionCheckpoint?.clear('journal');save();say('Job dropped.',2)}]);
 if(st)o.push(['📞 Call / dismiss crew',()=>G.jobs.callCrew()]);
 panel('🎬 Mission journal',`Completed: ${[...(st?st.list.slice(0,n).map(m=>m.name):[]),...chapters.flatMap(c=>c.missions.filter(m=>m.done).map(m=>m.name)),...l.done,...(l.randomDone||[]).map(r=>r.name)].join(', ')||'nothing yet'}`,o)};
let next=150,priorSave=null;
G.hooks.push(dt=>{G.journalAction=null;if(!G.playing||G.car||G.ride)return;const l=log(),open=document.getElementById('panel').hidden;
 if(priorSave!==S()){priorSave=S();if(l.live?.id&&!JOBS[l.live.id])l.live=null;if(l.live?.id&&!markerFor(l.live.id))markJob(l.live.id)}
 if(l.live?.id&&open){const j=JOBS[l.live.id];if(j){const p=at(j.steps[l.live.step]?.[0]||j.steps[0][0]),distance=Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z);if(distance<11){G.journalAction={label:'Meet '+j.who+' · '+(l.live.step+1)+'/'+j.steps.length,run:arrive};if(distance<8&&!G.cine)G.action=G.journalAction}}}
 // Activity markers are navigation only. Their real door/table/counter controls remain in charge.
 for(const h of G.side?.list().filter(h=>h.type==='activity'&&near(h,5))||[])G.side.drop(h);
 if(!G.onlineMode&&(next-=dt)<0){next=(S().randomFrequency==='rare'?420:180)+Math.random()*180;if(S().randomFavors&&!G.cine&&!G.wanted)random(false)}
});
G.journal={jobs:JOBS,random:RANDOM,get active(){return log().live},get completed(){return log().history||[]},get favors(){return log().randomDone||[]}};
