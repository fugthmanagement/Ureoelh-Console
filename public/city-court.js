// Fictional Maverick City court docket. Game clock is 40 real seconds per in-game hour.
import {G,PLACES,person,panel,say,save} from './city3d.js?v=24';
const now=()=>G.s.clock||0;
const clock=t=>{const h=(16+t/40)%24,m=Math.floor((h-Math.floor(h))*60);return 'Day '+(Math.floor((16+t/40)/24)+1)+' · '+String(Math.floor(h)).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const ledger=()=>{const card=G.s.card||={};card.fines||=[];card.courtSeq=Math.max(card.courtSeq||0,...card.fines.map(f=>Number(f.id)||0));for(const f of card.fines){f.id??=++card.courtSeq;f.actorId??='player';if(f.source!=='camera'){f.hearingAt??=now()+Math.max(40,f.due||120);f.room??='ABC'[(f.id-1)%3]}f.status??=f.source==='camera'?'notice':f.warrant?'warrant':'scheduled';f.paid??=false;if(f.status==='paid'){f.paid=true;f.status=f.heardAt!=null?'closed':f.warrant?'warrant':'scheduled';}}return card};
const events=(kind,c)=>G.events?.emit(kind,{caseId:c.id,actorId:c.actorId,charge:c.charge,room:c.room,amount:c.amt,state:c.status,source:c.source,department:c.department});
function issue(actorId,charge='Public-order offence',amt=50,detail={}){
 if(actorId===undefined||actorId===null)return null;
 const l=ledger(),recent=l.fines.find(f=>detail.eventId?f.eventId===detail.eventId:f.actorId===actorId&&f.charge===charge&&f.status!=='closed'&&now()-(f.issuedAt??0)<60);if(recent)return recent;
 const id=++l.courtSeq,camera=detail.source==='camera',c={id,actorId,charge,amt:Math.max(1,Math.round(Number(amt)||50)),room:camera?null:'ABC'[(id-1)%3],issuedAt:now(),hearingAt:camera?null:now()+80+id%4*20,status:camera?'notice':'scheduled',paid:false,...detail};
 l.fines.push(c);events('citation-issued',c);
 if(actorId==='player'&&camera)G.inbox?.receive({id:'camera-'+id,from:c.department||'City Traffic Cameras',subject:'Red-light camera notice · $'+c.amt,text:'Your registered vehicle crossed a red signal'+(c.position?' near '+Math.round(c.position.x)+', '+Math.round(c.position.z):'')+'. Pay this civil traffic notice from Citations. No hearing or wanted level.',caseId:id});
 save();return c;
}
function pay(c){if(!c||c.paid||c.status==='closed'&&c.paid)return false;const account=c.actorId==='player'?G.s:actor(c.actorId);if(!account)return false;
 if((account.cash||0)<c.amt)return false;account.cash-=c.amt;c.paid=true;if(c.status==='heard'||c.source==='camera')c.status='closed';events('citation-paid',c);save();return true;}
function hear(c){if(!c||c.source==='camera'||c.status==='closed'||now()<c.hearingAt-20)return false;c.status=c.paid?'closed':'heard';c.warrant=false;c.heardAt=now();events('court-heard',c);save();return true;}
function actor(id){const record=G.population?.records?.find?.(r=>String(r.id)===String(id));if(!record)return null;const m=G.population.memory(record.id);m.cash??=record.cash||0;return m;}
function track(){const d=PLACES.courthouse?.door||PLACES.courthouse;if(d)G.nav?.set?.(d.x,d.z,'County Courthouse');say('County Courthouse marked. Follow the door to your courtroom.')}
function describe(c){return '#'+c.id+' • '+c.charge+' • '+(c.paid?'PAID':'$'+c.amt+' due')+(c.source==='camera'?' • Camera notice · '+(c.department||'Traffic Division'):' • Courtroom '+c.room+' • '+clock(c.hearingAt))+' • '+c.status.toUpperCase()}
function showCase(c){panel('Case #'+c.id,describe(c),[
 [c.paid?'Payment received':'Pay $'+c.amt,()=>{if(!c.paid)say(pay(c)?(c.source==='camera'?'Traffic notice paid.':'Payment received. Hearing is still scheduled.'):'Not enough cash.');showCase(c)}],
 ...(c.source==='camera'?[]:[['Set courthouse waypoint',track]]),['Back',openPhone]])}
function openPhone(){const a=ledger().fines.filter(f=>f.actorId==='player');panel('County Court · citations',a.length?'Camera notices can be paid directly. Attend any scheduled hearings even if you pay first.':'No citations on record.',[...a.slice(-18).reverse().map(c=>[describe(c),()=>showCase(c)]),['Find courthouse',track],['Close',()=>{}]])}
let lastPlayer=-Infinity;
function offerCitation(charge='Public-order offence',amt=50,detail={}){
 if(now()-lastPlayer<12)return false;lastPlayer=now();
 const c=issue('player',charge,amt,detail);if(!c)return false;G.wanted=0;G.zone=null;
 panel('Officer · Citation',describe(c),[['Pay $'+c.amt+' now',()=>{say(pay(c)?'Paid. Your hearing remains scheduled.':'Not enough cash. Pay from your phone.');}],['Sign and pay later',()=>say('Citation added to your phone.')],['Track courthouse',track]]);
 return true;
}
function courtPanel(room){const candidates=ledger().fines.filter(c=>c.actorId==='player'&&c.room===room.id&&['scheduled','warrant'].includes(c.status));panel('Courtroom '+room.id,candidates.length?'Check in with the clerk for your hearing.':'No active cases assigned to you in this courtroom.',[...candidates.map(c=>[describe(c),()=>{if(!judges.has(room.id))return say('Judge unavailable. Please wait.');if(now()<c.hearingAt-20)return say('Your hearing is not scheduled yet. Come back '+clock(c.hearingAt));if(hear(c)){say('Case heard. '+(c.paid?'Your record is settled.':'Pay from Citations on your phone.'));if(G.wanted===1){G.wanted=0;G.zone=null}}}]),['Check docket',openPhone],['Close',()=>{}]])}
G.court={issue,pay,hear,openPhone,offerCitation,openCase:id=>{const c=ledger().fines.find(f=>f.actorId==='player'&&f.id===id);if(c)showCase(c)},get cases(){return ledger().fines},clock};
let scan=0,installed=null;const judges=new Map();
G.hooks.push(dt=>{if(!G.playing)return;if(G.courthouse&&installed!==G.courthouse){installed=G.courthouse;for(const [i,room] of (installed.rooms||[]).entries()){const judge=person('#161723');const record=G.population?.claim?.(judge,{role:'civilian',preferredId:97+i,key:'court-judge-'+i,job:'judge'});judge.position.set(room.x,0,room.z-3);judge.userData.courtJudge=true;judges.set(room.id,{g:judge,record});installed.room?.spots?.push({x:room.x,z:room.z,label:'Courtroom '+room.id+' — check in',run:()=>courtPanel(room)})}}
 if((scan-=dt)>0)return;scan=1;
 for(const f of ledger().fines){if(f.status==='scheduled'&&now()>f.hearingAt+120){f.status='warrant';f.warrant=true;events('court-missed',f);if(f.actorId==='player')say('Court hearing missed. Check your phone for the warrant.');save()}
 if(f.actorId==='player')continue;const n=actor(f.actorId);if(!n)continue;if(f.source==='camera'){if(!f.paid&&now()>=f.issuedAt+60)pay(f);continue;}
 if(['scheduled','warrant'].includes(f.status)&&now()>=f.hearingAt){const room=G.courthouse?.rooms?.find(r=>r.id===f.room);if(room){const door=PLACES.courthouse?.door||PLACES.courthouse;if(!door)continue;
 const a=n.courtAppointment??={x:door.x,z:door.z,roomX:room.x,roomZ:room.z,caseId:f.id,entered:false};
 const live=(G.people||[]).find(q=>String(q.rid??q.id)===String(f.actorId));
 if(live&&!a.entered&&Math.hypot(live.g.position.x-door.x,live.g.position.z-door.z)<4){live.g.position.set(room.x+1,0,room.z+2);a.entered=true;a.checkedIn=now();}
 if(live&&a.entered&&judges.has(room.id)&&now()>a.checkedIn+12){pay(f);hear(f);n.courtAppointment=null;live.g.position.set(door.x,0,door.z+2);}
 }}
 if(f.status==='heard'&&!f.paid)pay(f);
 }
});
