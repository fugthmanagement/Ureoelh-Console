import {VECTOR_PROTOCOL,STALE,poolCodes,compatible,reserveRoom,roomUpdate,roomScore,roomMembers,botTeams} from './vector-mp-core.js?v=328';
// The same anonymous Firebase account, paths and access rules as mp.js.
// New metadata is limited to explicitly public Vector rooms.
const timeout=(p,ms=12000)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Matchmaking timed out. Check internet and try again.')),ms);Promise.resolve(p).then(x=>{clearTimeout(t);res(x)},e=>{clearTimeout(t);rej(e)})});
const number=(v,lo,hi)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):null;
const own=(o,k)=>Object.hasOwn(o,k);
function safeState(v,now){if(!v||typeof v!=='object'||!Number.isFinite(v.t)||now-v.t>STALE||v.t>now+5000)return null;const x=number(v.x,-1000,1000),y=number(v.y,-50,180),z=number(v.z,-1000,1000);if(x===null||y===null||z===null)return null;const safe={x,y,z,yaw:number(v.yaw,-30,30)||0,alive:v.alive!==false,hp:number(v.hp,0,130)||0,downed:!!v.downed};if(typeof v.weapon==='number')safe.weapon=Math.max(0,Math.min(5,Math.floor(v.weapon)));return safe}
export function createVectorMatchmaker({connect,adapter,onStatus=()=>{},nowLocal=()=>Date.now(),sendInterval=150,heartbeatInterval=4000}){
 let api,uid,offset=0,code='',room=null,peers={},stops=[],clock=null,heart=null,waiting=false,sending=false,phase='',matchKey='',epoch=0,lastStateHash='',lastSend=0,roomToken='',lastFinish='',serverConnected=true,statusSignature='';
 const now=()=>nowLocal()+offset,path=p=>api.ref(api.db,'mp/vector/'+p);
 const status=(state,message='')=>{const t=now(),sig=JSON.stringify([state,message,code,room?.phase,room?.count,room?.botTarget,room?.members,Math.floor(t/1000)]);if(sig===statusSignature)return;statusSignature=sig;onStatus({state,message,code,room,uid,now:t,count:room?.count||0})};
 const mine=()=>room?.members?.[uid],warmup=()=>!!room&&(room.phase==='waiting'||room.phase==='live'&&now()<room.startAt);
 const active=()=>!!room&&room.phase==='live'&&now()>=room.startAt;
 async function ready(){if(api)return;const t=await timeout(connect());api=t.api;uid=t.uid;if(!uid)throw Error('Anonymous sign-in failed.');stops.push(api.onValue(api.ref(api.db,'.info/serverTimeOffset'),s=>{offset=Number(s.val())||0}));if(api.onValue)stops.push(api.onValue(api.ref(api.db,'.info/connected'),s=>{serverConnected=s.val()===true;if(code&&!serverConnected)status('reconnecting','Connection lost; movement remains local until reconnecting.')}))}
 const tx=(c,fn)=>timeout(api.runTransaction(path('rooms/'+c),fn));
 async function join(options,name){if(waiting||code)return false;waiting=true;const token=++epoch;status('connecting','Finding a compatible public match…');try{
  await ready();if(token!==epoch)return false;
  const codes=poolCodes(options),search=options.bots?[...codes,...poolCodes({...options,bots:false})]:codes,records=await Promise.all(search.map(async c=>[c,(await timeout(api.get(path('rooms/'+c)))).val()]));
  const candidates=records.filter(([,r])=>compatible(r,options,now())).sort((a,b)=>(a[1].phase==='waiting'?0:1)-(b[1].phase==='waiting'?0:1)||(b[1].count||0)-(a[1].count||0));
  const available=records.filter(([c,r])=>codes.includes(c)&&(!r||r.protocol===VECTOR_PROTOCOL&&r.public===true&&(r.phase==='ended'||now()-r.seen>=STALE)));
  // Recheck reservation inside each transaction, not just the stale list.
  const ordered=[...candidates,...available].map(([c])=>c),matchId=uid.slice(0,12)+'-'+now().toString(36);
  for(const c of [...new Set([...ordered,...codes])]){
   if(token!==epoch||!api)return false;const transport=api,memberUid=uid,ref=path('rooms/'+c);const result=await timeout(transport.runTransaction(ref,prior=>reserveRoom(prior,options,memberUid,name,now(),matchId)));if(!result.committed)continue;
   if(token!==epoch){await transport.runTransaction(ref,r=>roomUpdate(r,memberUid,now(),{leave:true})).catch(()=>{});return false}
   code=c;room=result.snapshot?.val?.()||(await timeout(api.get(path('rooms/'+c)))).val();roomToken=room.matchId;phase='';
   const me=path('players/'+c+'/'+uid),inbox=path('hits/'+c+'/'+uid);await api.onDisconnect(me).remove();await api.onDisconnect(inbox).remove();
   adapter.enter(room,uid);
   stops.push(api.onValue(path('rooms/'+c),s=>{const r=s.val();if(code!==c)return;if(r?.protocol!==VECTOR_PROTOCOL||r.matchId!==roomToken||!r.members?.[uid]){status('error','Room expired. Return to lobby and try again.');void leave();return}room=r;syncPhase()}));
   stops.push(api.onValue(path('players/'+c),s=>{const raw=s.val()||{};peers={};const members=roomMembers(room,now());for(const [id,member] of Object.entries(members)){if(id===uid)continue;const d=raw[id];if(d?.matchId!==roomToken)continue;const safe=safeState(d,now());if(!safe)continue;peers[id]={...safe,team:member.team,name:member.name};if(id===room.host&&Array.isArray(d.bots))peers[id].bots=d.bots.slice(0,20).map(b=>{const z=safeState({...b,t:d.t},now());return z&&typeof b.id==='string'&&/^B[01]-\d{1,2}$/.test(b.id)?{...z,id:b.id,team:+b.id[1]}:null}).filter(Boolean)}}));
   stops.push(api.onChildAdded(inbox,s=>{const h=s.val();api.remove(s.ref).catch(()=>{});if(!active()||!h||h.matchId!==roomToken||!room.members?.[h.from]||h.from===uid||!Number.isFinite(h.t)||Math.abs(now()-h.t)>10000)return;if(h.botFrom&&!(h.from===room.host&&/^B[01]-\d{1,2}$/.test(h.botFrom)))return;if(h.botTo&&!(uid===room.host&&/^B[01]-\d{1,2}$/.test(h.botTo)))return;const n=number(h.n,0,130);if(h.kill!==true&&n===null)return;adapter.hit({...h,n})}));
   clock=setInterval(pump,sendInterval);heart=setInterval(heartbeat,heartbeatInterval);syncPhase();void pump();return true;
  }
  throw Error('All compatible matches are full. Change map or retry.');
 }catch(e){if(token===epoch){status('error',String(e?.message||e));if(code)await leave()}return false}finally{waiting=false}}
 async function heartbeat(){if(!code||!serverConnected)return;const c=code,key=roomToken;try{const r=await tx(c,prior=>prior?.matchId===key?roomUpdate(prior,uid,now()):undefined);if(r.committed&&code===c&&r.snapshot?.val){room=r.snapshot.val();syncPhase()}}catch(e){status('reconnecting',String(e?.message||e))}}
 function syncPhase(){if(!room||!code)return;const next=room.phase==='ended'?'ended':warmup()?'waiting':active()?'live':'waiting';
  // No repeated map rebuild on presence/heartbeat; call only on phase or roster change.
  const teams=botTeams(room,now()),key=[next,room.host,mine()?.team,teams.join(','),room.count,room.score?.join(',')].join('|');
  if(next!==phase){phase=next;if(next==='live')adapter.begin?.(room,uid);else if(next==='ended'&&lastFinish!==room.matchId){lastFinish=room.matchId;adapter.finish?.(room,uid)}}
  if(key!==matchKey){matchKey=key;adapter.roster?.(room,uid,teams,phase)}
  status(serverConnected?next:'reconnecting',!serverConnected?'Connection lost · reconnecting':phase==='waiting'?'Warmup • invulnerable • no XP':phase==='live'?'Live match':'Match ended')
 }
 async function pump(){if(!code||!room)return;syncPhase();adapter.syncClock?.(now(),room);if(sending||!serverConnected||phase==='ended')return;const c=code,key=roomToken,m=mine(),body=adapter.state?.(room,uid);if(!m||!body)return;const state={...body,name:m.name,team:m.team,matchId:key,t:now()};const {t,...rest}=state,hash=JSON.stringify(rest);if(hash===lastStateHash&&now()-lastSend<1200)return;const transport=api,ref=path('players/'+c+'/'+uid);sending=true;try{await transport.set(ref,state);if(c===code&&key===roomToken){lastSend=now();lastStateHash=hash}else if(c!==code)transport.remove(ref).catch(()=>{})}catch(e){if(c===code)status('reconnecting',String(e?.message||e))}finally{sending=false}}
 function tick(dt){if(room&&code&&phase!=='ended')adapter.remotes?.(peers,room,dt,uid)}
 function pushHit(to,n,extra={}){if(!active()||!room.members?.[to]||to===uid)return false;const val={from:uid,n:Math.round(number(n,0,130)||0),matchId:roomToken,t:now()};if(extra.botFrom&&uid===room.host)val.botFrom=extra.botFrom;if(extra.botTo&&to===room.host)val.botTo=extra.botTo;if(extra.kill)val.kill=true;api.push(path('hits/'+code+'/'+to),val).catch(()=>{});return true}
 async function change(changes){if(!code||room?.phase!=='waiting')return false;const c=code,key=roomToken,r=await tx(c,prior=>prior?.matchId===key?roomUpdate(prior,uid,now(),changes):undefined);return !!r.committed}
 async function score(team){if(!active())return false;const c=code,key=roomToken,r=await tx(c,prior=>prior?.matchId===key?roomScore(prior,uid,now(),team):undefined).catch(()=>null);return !!r?.committed}
 async function leave(){const c=code,key=roomToken;epoch++;code='';room=null;phase='';matchKey='';roomToken='';peers={};clearInterval(clock);clearInterval(heart);clock=heart=null;stops.splice(0).forEach(s=>{try{s()}catch{}});adapter.leave?.();if(c&&api){await Promise.allSettled([tx(c,prior=>prior?.matchId===key?roomUpdate(prior,uid,now(),{leave:true}):undefined),timeout(api.remove(path('players/'+c+'/'+uid)),2000),timeout(api.remove(path('hits/'+c+'/'+uid)),2000)])}api=null;status('idle')}
 return {join,leave,tick,score,change,pushHit,get busy(){return waiting},get live(){return !!code&&!!room},get warmup(){return warmup()},get active(){return active()},get room(){return room},get code(){return code},get uid(){return uid}}
}
export function mountVectorMatchmaker({SDK,config,A}){
 const get=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 let enabled=get('vs-online','0')==='1',bots=get('vs-online-bots','0')==='1',busy=false,last={state:'idle'},name=get('mp-name','Player'+Math.floor(100+Math.random()*900)),authApi=null;
 const css=document.createElement('style');css.textContent=`
 #mpOpen.vsMP{position:fixed;right:8px;top:5px;left:auto;z-index:8!important;display:flex!important;align-items:center;gap:4px;flex-wrap:wrap;max-width:140px!important;color:#ddf3ee;background:#0d1b25e8;border-radius:5px;border:1px solid #407d77;padding:3px 5px;font:800 10px system-ui;min-height:30px!important;}
 #mpOpen.vsMP[hidden]{display:none!important}#mpOpen.vsMP:has(input:checked){border-color:#74dcb7}
 #mpOpen.vsMP label{display:flex;align-items:center;white-space:nowrap;gap:4px;cursor:pointer}#mpOpen.vsMP input{accent-color:#5cceaa;margin:0;width:14px;height:14px}
 #mpOpen.vsMP #vsBotPref[hidden]{display:none}
 #vsMPStatus{position:fixed;z-index:7;left:50%;transform:translateX(-50%);top:54px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;justify-content:center;max-width:80vw;pointer-events:none;font:800 10px system-ui;color:white;background:#132637db;border:1px solid #71908e;border-radius:4px;padding:5px 7px}
 #vsMPStatus[hidden]{display:none!important}#vsMPStatus button{pointer-events:auto;font:800 10px system-ui;color:white;background:#2b5860;border:1px solid #a6ded0;border-radius:4px;padding:4px 7px;min-height:27px;cursor:pointer}#vsMPStatus label{pointer-events:auto;display:flex;align-items:center;gap:3px}#vsMPStatus input{accent-color:#64c1b7}
 #vsMPNotice{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:1000;max-width:86vw;background:#182535f0;border:1px solid #d7a64f;color:#fff;padding:10px 12px;border-radius:6px;font:800 12px system-ui;text-align:center}#vsMPNotice[hidden]{display:none!important}
 @media(orientation:portrait){#mpOpen.vsMP{max-width:118px!important;padding:2px 4px!important;font-size:9px!important;top:7px!important}}
 `;document.head.append(css);
 const el=(t,id)=>{const n=document.createElement(t);if(id)n.id=id;return n};
 const box=el('div','mpOpen');box.className='vsMP';
 const online=el('input');online.type='checkbox';online.checked=enabled;online.setAttribute('aria-label','Online multiplayer');online.setAttribute('role','switch');const label=el('label');label.append(online,' ONLINE');
 const botLabel=el('label','vsBotPref'),bot=el('input');bot.type='checkbox';bot.checked=bots;bot.setAttribute('aria-label','Allow bots');botLabel.append(bot,' BOTS OK');botLabel.hidden=!enabled;box.append(label,botLabel);document.body.append(box);
 const bar=el('div','vsMPStatus'),txt=el('span'),vote=el('button'),waitLabel=el('label'),waitBot=el('input'),quit=el('button');vote.textContent='FILL WITH BOTS';quit.textContent='LEAVE';waitBot.type='checkbox';waitLabel.append(waitBot,'Bots OK');bar.append(txt,waitLabel,vote,quit);bar.hidden=true;document.body.append(bar);
 const notice=el('div','vsMPNotice');notice.hidden=true;document.body.append(notice);let timer;
 function show(message){notice.textContent=message;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,6000)}
 for(const e of [box,bar])for(const type of ['pointerdown','pointerup','touchstart','touchend','keydown','click'])e.addEventListener(type,event=>event.stopPropagation());
 async function connect(){if(authApi)return authApi;const [core,auth,db]=await timeout(Promise.all(['firebase-app.js','firebase-auth.js','firebase-database.js'].map(f=>import(SDK+f))));
 const app=core.initializeApp(config,'vector-public-matchmaking'),session=auth.initializeAuth(app,{persistence:auth.inMemoryPersistence}),user=(await timeout(auth.signInAnonymously(session))).user;
 authApi={uid:user.uid,api:{db:db.getDatabase(app),ref:db.ref,set:db.set,remove:db.remove,push:db.push,get:db.get,onValue:db.onValue,onChildAdded:db.onChildAdded,onDisconnect:db.onDisconnect,runTransaction:db.runTransaction}};return authApi}
 const m=createVectorMatchmaker({connect,adapter:A,onStatus:s=>{last=s;if(s.state==='error')show(s.message.includes('permission')?'Online room access denied by Firebase. Check the published room rules.':s.message);else if(s.state==='connecting')show(s.message);else if(s.state==='waiting'||s.state==='live')notice.hidden=true;render()}});
 function render(){const lobby=document.getElementById('lobby');box.hidden=!!lobby?.hidden||m.live;online.checked=enabled;botLabel.hidden=!enabled;bot.checked=bots;bar.hidden=!m.live||last.state==='ended';
 if(m.live){const r=m.room,now=last.now||Date.now(),waiting=m.warmup,votes=Object.values(r.members||{}).filter(p=>p.vote&&p.allowBots).length,wait=Math.max(0,Math.ceil(((r.phase==='live'?r.startAt:r.nextBot)||now)-now)/1000);txt.textContent=last.state==='reconnecting'?'RECONNECTING · CHECK INTERNET':waiting?('WARMUP • '+r.count+'/'+(r.size*2)+' PEOPLE • '+(r.botTarget||0)+' BOTS'+(r.phase==='live'?' • START '+Math.ceil(wait)+'s':r.members?.[m.uid]?.allowBots?' • NEXT BOT '+Math.ceil(wait)+'s':'')):'ONLINE FRONTLINE • '+r.count+' PLAYERS';vote.hidden=!waiting||r.phase!=='waiting';waitLabel.hidden=vote.hidden;vote.disabled=!!r.members?.[m.uid]?.vote;vote.textContent=vote.disabled?'VOTED '+votes+'/'+r.count:'FILL WITH BOTS '+votes+'/'+r.count;waitBot.checked=!!r.members?.[m.uid]?.allowBots;quit.hidden=!waiting}
 }
 online.onchange=()=>{enabled=online.checked;set('vs-online',enabled?'1':'0');if(!enabled&&(m.live||m.busy))void m.leave();render()};bot.onchange=()=>{bots=bot.checked;set('vs-online-bots',bots?'1':'0');render()};waitBot.onchange=()=>{bots=waitBot.checked;set('vs-online-bots',bots?'1':'0');m.change({allowBots:bots,vote:false}).catch(e=>show(String(e.message||e)))};vote.onclick=()=>{bots=true;set('vs-online-bots','1');m.change({allowBots:true,vote:true}).catch(e=>show(String(e.message||e)))};quit.onclick=()=>{m.leave();A.returnLobby?.()};
 window.UreoelhMP={get enabled(){return enabled},get live(){return m.live},get warmup(){return m.warmup},get active(){return m.active},get room(){return m.room},get uid(){return m.uid},joinSelected(){if(!enabled)return false;if(busy||m.live)return true;const o=A.selection?.();if(o?.mode!=='Frontline'){show('Online currently supports Frontline. Turn Online off for the other operations.');return true}busy=true;void m.join({map:o.map,size:o.size,bots},name).finally(()=>{busy=false;render()});return true},leave:()=>m.leave(),sendHit:(to,n,extra)=>m.pushHit(to,n,extra),sendKill:(to,extra)=>m.pushHit(to,0,{...extra,kill:true}),score:t=>m.score(t)};
 window.UreoelhMPTick=dt=>m.tick(dt);new MutationObserver(render).observe(document.getElementById('lobby'),{attributes:true,attributeFilter:['hidden']});render();return m
}
