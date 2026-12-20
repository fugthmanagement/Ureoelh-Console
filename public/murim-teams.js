/* Faction teams: named groups with tasks (recruit, hold a place, conquer a camp, handle a random mission). Pure logic + render() with a pick-on-map canvas. */
(function(root){const C=root.MurimCore,R=220;
function init(s){s.teams=s.teams||[];s.teamSeq=s.teamSeq||0;return s.teams}
const living=(s,t)=>t.members.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&C.living(n)&&s.followers.includes(n.id));
function create(s,name){init(s);if(!s.sect)return {ok:false,reason:'Found a faction first'};const t={id:++s.teamSeq,name:name||'Team '+s.teamSeq,members:[],task:{type:'idle'},tried:[]};s.teams.push(t);return {ok:true,team:t}}
function remove(s,id){init(s);const t=s.teams.find(t=>t.id===id);if(t)for(const n of living(s,t))clearNpc(n);s.teams=s.teams.filter(t=>t.id!==id)}
function clearNpc(n){n.teamId=null;n.strikeOrder=null;if(n.genesis&&n.genesis.goal&&/^(Team|Assault)/.test(n.genesis.goal))n.genesis.goal='Awaiting orders'}
function assign(s,t,n){for(const o of init(s))o.members=o.members.filter(i=>i!==n.id);t.members.push(n.id);n.teamId=t.id}
function unassign(s,n){for(const o of init(s))o.members=o.members.filter(i=>i!==n.id);clearNpc(n)}
function setTask(s,t,task){t.task=task;t.tried=[];if(task.type!=='conquer')for(const n of living(s,t))n.strikeOrder=null;return task}
function step(n,p,dt,sp=3.4){const d=C.dist(n,p);if(d>1.5&&d<400){const k=Math.min(1,sp*dt/d);n.x+=(p.x-n.x)*k;n.z+=(p.z-n.z)*k}return d}
function adopt(s,n,by){const cap=root.MurimSociety.cap(s);if(s.followers.length>=cap||s.followers.includes(n.id))return false;s.followers.push(n.id);n.memberOf=s.sect;n.factionType=s.factionType;n.hostile=false;n.loyalty=Math.max(35,Math.min(85,35+(n.relationship||0)*.4));n.forcedJoin=false;n.relationship=(n.relationship||0)+6;C.log&&C.log(s,n.name+' was recruited by '+(by?by.name:'your team')+' and joined '+s.sect);return true}
function recruitable(s,t){const mem=living(s,t);if(!mem.length)return null;const lead=mem[0];return s.npcs.filter(n=>C.living(n)&&!n.hostile&&n.arrived!==false&&n.kind!=='monster'&&n.kind!=='invader'&&!s.followers.includes(n.id)&&!t.tried.includes(n.id)&&root.MurimSociety.eligible(s,n)&&C.dist(n,lead)<220).sort((a,b)=>C.dist(a,lead)-C.dist(b,lead))[0]||null}
function frame(s,dt){for(const t of init(s)){const mem=living(s,t);if(!mem.length)continue;const k=t.task;t.clock=(t.clock||0)+dt;
 if(k.type==='recruit'){const tg=t._tg&&C.living(t._tg)&&!s.followers.includes(t._tg.id)?t._tg:(t._tg=recruitable(s,t));if(!tg){t.note='No one left to recruit nearby';continue}t.note='Recruiting '+tg.name;let near=0;for(const n of mem){n.genesis&&(n.genesis.goal='Team: recruiting');if(step(n,tg,dt)<4)near++}if(near){t.talk=(t.talk||0)+dt;if(t.talk>=6){t.talk=0;t.tried.push(tg.id);const lead=mem[0],p=.35+(lead.loyalty||0)*.003+(tg.relationship||0)*.01+(mem.length-1)*.05;if(Math.random()<p)adopt(s,tg,lead);else tg.relationship=(tg.relationship||0)-2;t._tg=null}}}
 else if(k.type==='hold'||k.type==='conquer'){let camp=null;if(k.type==='conquer'){try{camp=root.MurimConquest.init(s).camps.filter(c=>!c.burned&&c.owner!=='Player Faction'&&!c.flagDestroyed&&Math.hypot(c.x-k.x,c.z-k.z)<70).sort((a,b)=>Math.hypot(a.x-k.x,a.z-k.z)-Math.hypot(b.x-k.x,b.z-k.z))[0]||null}catch{}}
  if(camp){t.note='Assaulting '+camp.name;for(const n of mem)n.strikeOrder=camp.id}else{t.note=k.type==='conquer'?'Camp taken or none here · holding':'Holding position';for(const n of mem){n.strikeOrder=null;const g=n.genesis||(n.genesis={});g.goal='Team: holding';const foe=s.npcs.find(q=>C.living(q)&&q.hostile&&q.kind!=='monster'&&C.dist(q,k)<26);if(foe){g.target=foe.id;step(n,foe,dt)}else if(step(n,k,dt)<8){}}}}
 else if(k.type==='mission'){const j=s.journal&&s.journal.random.find(m=>m.id===k.missionId);if(!j||!j.ids){t.note='Mission finished';k.type='idle';continue}const foes=j.ids.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&C.living(n));if(!foes.length){t.note='Mission targets cleared';continue}t.note='Handling: '+j.title;for(const n of mem){const g=n.genesis||(n.genesis={}),foe=foes.sort((a,b)=>C.dist(a,n)-C.dist(b,n))[0];g.goal='Team: mission';g.target=foe.id;step(n,foe,dt)}}
 else t.note='Idle'}}
function render(c,env){const {s,tell,save,redraw}=env,el=(tag,x,css)=>{const e=document.createElement(tag);if(x!=null)e.textContent=x;if(css)e.style.cssText=css;return e};
 if(!s.sect){c.append(el('p','Found a faction first.'));return}init(s);
 const nb=el('button','+ New team');nb.onclick=()=>{create(s,'Team '+(s.teamSeq+1));save();redraw()};c.append(nb);
 const free=s.npcs.filter(n=>s.followers.includes(n.id)&&C.living(n)&&!n.teamId);
 for(const t of s.teams){const mem=living(s,t),box=el('div',null,'border:1px solid #fff3;border-radius:10px;padding:8px;margin:6px 0');
  box.append(el('b',t.name+' · '+mem.length+' member(s)'),el('div',(t.task.type==='idle'?'No task':t.task.type==='recruit'?'Task: recruit':t.task.type==='mission'?'Task: mission':'Task: '+t.task.type+' at '+Math.round(t.task.x)+', '+Math.round(t.task.z))+' · '+(t.note||''),'font-size:12px;opacity:.8'));
  const add=(label,fn)=>{const b=el('button',label);b.onclick=()=>{fn();save();redraw()};box.append(b)};
  add('Recruit task',()=>{setTask(s,t,{type:'recruit'});tell(t.name+' will recruit')});
  add('Hold my position',()=>{setTask(s,t,{type:'hold',x:s.x,z:s.z});tell(t.name+' will hold here')});
  add('Conquer near me',()=>{setTask(s,t,{type:'conquer',x:s.x,z:s.z})});
  for(const m of (s.journal?s.journal.random:[]).slice(0,3))add('Mission: '+m.title.slice(0,28),()=>{setTask(s,t,{type:'mission',missionId:m.id})});
  add('Stand down',()=>{setTask(s,t,{type:'idle'})});add('Disband',()=>remove(s,t.id));
  if(free.length)add('+ Add '+free[0].name,()=>assign(s,t,free[0]));if(free.length>3)add('+ Add 5 more',()=>{for(const n of s.npcs.filter(n=>s.followers.includes(n.id)&&C.living(n)&&!n.teamId).slice(0,5))assign(s,t,n)});
  if(mem.length)add('Remove last',()=>unassign(s,mem[mem.length-1]));
  const cv=el('canvas');cv.width=cv.height=240;cv.style.cssText='width:100%;max-width:300px;border-radius:8px;background:#0a1a26;display:block;margin-top:6px;touch-action:none';const g=cv.getContext('2d'),px=v=>(v/R+1)*120;
  g.fillStyle='#173a2d';g.beginPath();g.arc(120,120,120*.9,0,7);g.fill();try{for(const cp of root.MurimConquest.init(s).camps){g.fillStyle=cp.owner==='Player Faction'?'#62e5ca':'#e05a5a';g.fillRect(px(cp.x)-3,px(cp.z)-3,6,6)}}catch{}
  g.fillStyle='#fff';g.beginPath();g.arc(px(s.x),px(s.z),4,0,7);g.fill();if(t.task.x!==undefined){g.strokeStyle='#ffd96a';g.lineWidth=2;g.strokeRect(px(t.task.x)-6,px(t.task.z)-6,12,12)}
  cv.onclick=e=>{const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*2-1)*R,z=((e.clientY-r.top)/r.height*2-1)*R;setTask(s,t,{type:t.task.type==='conquer'?'conquer':'hold',x,z});tell(t.name+' sent to '+Math.round(x)+', '+Math.round(z));save();redraw()};
  box.append(el('div','Tap the map to send this team there (hold, or conquer if set to conquer). Red = enemy camp, teal = yours, white = you.','font-size:11px;opacity:.7;margin-top:4px'),cv);c.append(box)}
 if(!s.teams.length)c.append(el('p','Create a team, add members, then give it a task: recruit, hold a place, conquer a camp, or handle a mission.'))}
root.MurimTeams={init,create,remove,assign,unassign,setTask,frame,render,recruitable,adopt}})(window);
