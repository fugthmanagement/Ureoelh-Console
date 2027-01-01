// Cooperative, client-side matchmaking over the existing RTDB room paths.
// Does not implement server-side authority. All times use the RTDB offset clock.
export const VECTOR_PROTOCOL='vector-frontline-v2', STALE=25000, BOT_STEP=180000, MATCH_TIME=300000;
const validTime=(t,now)=>Number.isFinite(t)&&t<=now+5000&&now-t<STALE;
const validId=id=>typeof id==='string'&&/^[-A-Za-z0-9_]{1,128}$/.test(id)&&!['__proto__','prototype','constructor'].includes(id);
const cleanName=x=>typeof x==='string'?x.trim().slice(0,16):'Player';
const own=(o,k)=>Object.hasOwn(o,k);
export function roomMembers(room,now){return Object.fromEntries(Object.entries(room?.members||{}).filter(([id,m])=>validId(id)&&m&&(m.team===0||m.team===1)&&validTime(m.seen,now)).slice(0,20))}
export function poolCodes({map,size,bots}){let h=2166136261;for(const c of map+'|'+size+'|'+(bots?'Y':'N'))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return Array.from({length:8},(_,i)=>'VS'+h.toString(36).toUpperCase().padStart(7,'0')+(i+2))}
export function compatible(room,options,now){return room?.protocol===VECTOR_PROTOCOL&&room.public===true&&room.mode==='Frontline'&&room.map===options.map&&room.size===options.size&&(options.bots||room.bots===false)&&(!room.botsEnabled||options.bots)&&['waiting','live'].includes(room.phase)&&validTime(room.seen,now)&&Object.keys(roomMembers(room,now)).length<room.size*2}
function summary(room,now){const m=roomMembers(room,now),entries=Object.entries(m),count=entries.length,votes=entries.filter(([,p])=>p.vote===true&&p.allowBots===true).length,allow=entries.filter(([,p])=>p.allowBots===true).length;
 const humanTeams=[0,1].map(t=>entries.filter(([,p])=>p.team===t).length),missing=room.size*2-count;
 return {members:m,count,votes,allow,humanTeams,missing,host:entries.sort((a,b)=>(a[1].joined-b[1].joined)||a[0].localeCompare(b[0]))[0]?.[0]||''}}
export function advanceRoom(room,now){if(!room||room.protocol!==VECTOR_PROTOCOL)return room;
 const s=summary(room,now),next={...room,members:s.members,count:s.count,host:s.host,seen:now};
 if(!s.count){return {...next,phase:'ended',endedAt:now,botTarget:0}}
 if(next.phase==='waiting'){
  const majority=s.allow>=Math.ceil(s.count/2),voted=s.votes>=Math.ceil(s.count/2)&&s.votes>0,early=s.votes>=Math.ceil(s.count/3)&&s.votes>0;
  let target=Math.min(s.missing,Math.max(0,Number(next.botTarget)||0));if(!majority){target=0;next.nextBot=now+BOT_STEP}else{
   if(voted)target=s.missing;
   const span=early?60000:BOT_STEP;next.nextBot=Math.min(next.nextBot||now+span,now+span);
   if(now>=next.nextBot&&target<s.missing){target++;next.nextBot=now+span}
  }
  next.botTarget=target;
  if(s.missing===0||target>=s.missing){next.phase='live';next.botsEnabled=target>0;next.startAt=now+2500;next.endAt=next.startAt+MATCH_TIME;next.score=[0,0]}
 }else if(next.phase==='live'){
  next.botTarget=next.botsEnabled?s.missing:0;
  if(now>=next.endAt||next.score?.some(x=>x>=20)){next.phase='ended';next.endedAt=now;next.winner=(next.score?.[0]||0)===(next.score?.[1]||0)?-1:next.score[0]>next.score[1]?0:1}
 }
 return next
}
export function reserveRoom(prior,options,uid,name,now,matchId){if(!validId(uid)||typeof options.map!=='string'||![5,10].includes(options.size))return;
 if(prior&&!(prior.protocol===VECTOR_PROTOCOL&&prior.public===true)&&prior!==null)return;
 let room=prior;
 if(!room||room.phase==='ended'||!validTime(room.seen,now)){room={protocol:VECTOR_PROTOCOL,name:'Vector Strike',mode:'Frontline',map:options.map,size:options.size,bots:!!options.bots,public:true,versus:true,seen:now,created:now,nextBot:now+BOT_STEP,phase:'waiting',members:{},botTarget:0,matchId}}
 else if(!compatible(room,options,now))return;
 const m=roomMembers(room,now),teams=[0,1].map(t=>Object.values(m).filter(x=>x.team===t).length);if(Object.keys(m).length>=room.size*2)return;
 m[uid]={name:cleanName(name)||'Player',seen:now,joined:now,team:teams[0]<=teams[1]?0:1,allowBots:!!options.bots,vote:false};
 return advanceRoom({...room,members:m},now)
}
export function roomUpdate(room,uid,now,changes={}){if(!room||room.protocol!==VECTOR_PROTOCOL||!room.members||!own(room.members,uid))return;
 const m=roomMembers(room,now),old=room.members[uid];if(changes.leave)delete m[uid];else if(own(m,uid))m[uid]={...old,seen:now,allowBots:changes.allowBots===undefined?old.allowBots:!!changes.allowBots,vote:changes.vote===undefined?old.vote:!!changes.vote};else return;
 return advanceRoom({...room,members:m},now)
}
export function roomScore(room,uid,now,team){if(room?.protocol!==VECTOR_PROTOCOL||room.phase!=='live'||now<room.startAt||!own(roomMembers(room,now),uid)||!(team===0||team===1))return;
 const score=[0,1].map(i=>Math.min(20,Math.max(0,Number(room.score?.[i])||0)));score[team]++;return advanceRoom({...room,score},now)
}
export function botTeams(room,now){const s=summary(room,now),missing=s.humanTeams.map(n=>Math.max(0,room.size-n)),count=Math.min(s.missing,Math.max(0,room.botTarget||0)),out=[0,0];for(let i=0;i<count;i++){let t=s.humanTeams[0]+out[0]<=s.humanTeams[1]+out[1]?0:1;if(out[t]>=missing[t])t=1-t;if(out[t]<missing[t])out[t]++}return out}
