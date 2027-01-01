/* Ureoelh multiplayer: rooms, join codes, live server list. Uses Firebase Realtime Database. */
const SDK='https://www.gstatic.com/firebasejs/10.14.1/';
const config={apiKey:"AIzaSyAF6jofYWSsLG5SVZAM0e9wOxIdCPFLxWY",authDomain:"ureoelh-console.firebaseapp.com",databaseURL:"https://ureoelh-console-default-rtdb.firebaseio.com",projectId:"ureoelh-console",appId:"1:458976835791:web:0b6485ca7ee33fa3abdfba"};
// Region-specific public pools preserve old Maverick room codes and do not
// enumerate or disclose unlisted rooms. Region is matchmaking preference,
// not a permission boundary; friends can travel together in the same room.
const CITY_PUBLIC_PREFIX=Object.freeze({maverick:'A',verdant:'V',ashen:'D',lantern:'R'});
export const cityPublicCodes=region=>Array.from('ABCDEFGHJKMNPQRS',letter=>'CTY'+(CITY_PUBLIC_PREFIX[region]||'A')+letter+'22');
// Presence-only room transport for Maverick City. The existing games retain
// their own adapter and hit channels; city never subscribes to those channels.
export function createRoomPresence({game='city',validate,localState,onPeers=()=>{},onStatus=()=>{},sdk=SDK}={}){
 if(game!=='city')throw Error('Unsupported presence game');let api,connecting,uid,offset=0,code='',room=null,stop=[],disconnectReg=null,connected=false,enabled=false,joining=false,sequence=0,sendTimer=null,inFlight=false,lastSent=0,lastHash='',lastBeat=0,others={},connectionStop=null,offsetStop=null;
 const path=p=>api.ref(api.db,'mp/'+game+'/'+p),now=()=>Date.now()+offset;
 const status=(state,message='')=>onStatus({state,message,code,public:room?.public===true,region:room?.region||'maverick',count:code?1+Object.keys(others).length:0,connected:enabled&&connected});
 const timeout=(p,ms=15000)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Room connection timed out. Check internet and try again.')),ms);Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})});
 async function connect(){if(api)return;if(connecting)return connecting;connecting=(async()=>{const [core,auth,db]=await timeout(Promise.all(['firebase-app.js','firebase-auth.js','firebase-database.js'].map(f=>import(sdk+f))));const app=core.initializeApp(config,'maverick-presence'),session=auth.initializeAuth(app,{persistence:auth.inMemoryPersistence});uid=(await timeout(auth.signInAnonymously(session))).user.uid;api={db:db.getDatabase(app),ref:db.ref,set:db.set,remove:db.remove,update:db.update,onValue:db.onValue,onDisconnect:db.onDisconnect,get:db.get,runTransaction:db.runTransaction};
  offsetStop=api.onValue(api.ref(api.db,'.info/serverTimeOffset'),s=>{const v=s.val();offset=Number.isFinite(v)?v:0});connectionStop=api.onValue(api.ref(api.db,'.info/connected'),s=>{connected=s.val()===true;if(enabled){status(connected?'connected':'reconnecting');if(connected&&code){registerDisconnect();lastHash='';lastSent=0}}});})();try{await connecting}finally{connecting=null}}
 function registerDisconnect(){if(!api||!code)return;try{disconnectReg=api.onDisconnect(path('players/'+code+'/'+uid));Promise.resolve(disconnectReg.remove()).catch(()=>{})}catch{}}
 function cleanPeers(raw){const next=Object.create(null);if(!raw||typeof raw!=='object'||Array.isArray(raw))return next;for(const [id,v] of Object.entries(raw).slice(0,64)){if(id===uid||['__proto__','constructor','prototype'].includes(id)||!/^[-A-Za-z0-9_]{1,128}$/.test(id)||Object.keys(next).length>=11)continue;const safe=validate?.(v,now());if(safe)next[id]=safe}return next}
 function sendPayload(){const v=localState?.();if(!v)return null;const safe=validate?.({...v,t:now(),seq:Math.min(sequence+1,0x7fffffff)},now());return safe||null}
 async function send(force=false){if(!enabled||!code||!api||inFlight||!connected&&!force)return false;const state=sendPayload();if(!state)return false;const {t,seq,...body}=state,hash=JSON.stringify(body);if(!force&&hash===lastHash&&now()-lastSent<1600)return false;const current=code;inFlight=true;try{await api.set(path('players/'+current+'/'+uid),state);if(current!==code){if(!code)api.remove(path('players/'+current+'/'+uid)).catch(()=>{});return false}sequence=seq;lastSent=now();lastHash=hash;return true}catch(e){status('reconnecting',String(e?.message||e));return false}finally{inFlight=false}}
 async function tick(){if(!enabled||!code)return;const trimmed=Object.fromEntries(Object.entries(others).filter(([,v])=>now()-v.t<25000));if(Object.keys(trimmed).length!==Object.keys(others).length){others=trimmed;onPeers(others);status(connected?'connected':'reconnecting')}await send();if(code&&connected&&now()-lastBeat>8000){lastBeat=now();api.update(path('rooms/'+code),{seen:now(),count:Math.min(12,Object.keys(others).length+1)}).catch(()=>{})}}
 async function join(c){if(joining||enabled)throw Error('Leave the current room first.');if(!/^[A-HJ-KM-NP-Z2-9]{7}$/.test(c))throw Error('Enter the seven-character room code.');joining=true;status('connecting');try{await connect();const found=(await timeout(api.get(path('rooms/'+c)))).val();if(!found||found.mode!=='city-presence-v1'||typeof found.public!=='boolean'||!Number.isFinite(found.seen)||now()-found.seen>25000||found.seen>now()+5000)throw Error('No active room with that code.');const current=(await timeout(api.get(path('players/'+c)))).val()||{};const count=Object.values(current).filter(v=>validate?.(v,now())).length;if(count>=12)throw Error('This room is full.');code=c;room=found;enabled=true;sequence=0;lastSent=lastBeat=0;lastHash='';registerDisconnect();const first=sendPayload();if(!first)throw Error('Local avatar state unavailable.');await timeout(api.set(path('players/'+c+'/'+uid),first));sequence=first.seq;lastSent=now();lastHash='';stop.push(api.onValue(path('players/'+c),s=>{if(code!==c)return;others=cleanPeers(s.val());onPeers(others);status(connected?'connected':'reconnecting')},e=>status('reconnecting',String(e?.message||e))));sendTimer=setInterval(tick,160);status(connected?'connected':'reconnecting');return c}catch(e){await leave();status('error',String(e?.message||e));throw e}finally{joining=false}}
 async function create({publicRoom=false,region='maverick'}={}){if(joining||enabled)throw Error('Leave the current room first.');await connect();const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789';for(let attempt=0;attempt<4;attempt++){const bytes=new Uint8Array(7);crypto.getRandomValues(bytes);const c=Array.from(bytes,n=>alphabet[n%alphabet.length]).join('');if(!publicRoom&&c.startsWith('CTY'))continue;const meta={name:'Maverick City',mode:'city-presence-v1',public:publicRoom===true,region:CITY_PUBLIC_PREFIX[region]?region:'maverick',seen:now(),count:1};const result=await timeout(api.runTransaction(path('rooms/'+c),prior=>prior==null?meta:undefined));if(result.committed){try{return await join(c)}catch(e){try{await api.remove(path('rooms/'+c))}catch{}throw e}}}throw Error('Could not reserve a room code. Try again.')}
 // Only explicitly public rooms are queried for matchmaking. Unlisted room
 // codes remain optional and never appear in this query or public selection.
 async function matchPublic(region='maverick'){if(joining||enabled)throw Error('Leave the current room first.');await connect();
  // A bounded pool of public rendezvous rooms avoids listing any unlisted
  // code rooms and needs no additional database index or rules deployment.
  region=CITY_PUBLIC_PREFIX[region]?region:'maverick';const codes=cityPublicCodes(region),same=r=>(r?.region||'maverick')===region,fresh=r=>r?.public===true&&r.mode==='city-presence-v1'&&same(r)&&Number.isFinite(r.seen)&&now()-r.seen<=25000&&r.seen<=now()+5000;
  const records=await Promise.all(codes.map(async c=>[c,(await timeout(api.get(path('rooms/'+c)))).val()]));
  const candidates=records.filter(([,r])=>fresh(r)&&Number(r.count)<12).sort((a,b)=>(Number(b[1].count)||0)-(Number(a[1].count)||0));
  for(const [c] of candidates.slice(0,6)){try{return await join(c)}catch(e){if(!/full|No active room/.test(String(e?.message||e)))throw e}}
  for(const [c,r] of records){if(r!==null&&(r.public!==true||r.mode!=='city-presence-v1'||!same(r)||fresh(r)))continue;const meta={name:'Maverick City',mode:'city-presence-v1',public:true,region,seen:now(),count:1},made=await timeout(api.runTransaction(path('rooms/'+c),prior=>prior==null||prior.public===true&&prior.mode==='city-presence-v1'&&same(prior)&&!fresh(prior)?meta:undefined));if(made.committed){try{return await join(c)}catch(e){if(!/full|No active room/.test(String(e?.message||e)))throw e}}else{const latest=(await timeout(api.get(path('rooms/'+c)))).val();if(fresh(latest)&&Number(latest.count)<12){try{return await join(c)}catch(e){if(!/full|No active room/.test(String(e?.message||e)))throw e}}}}
  throw Error('All public rooms are full. Try again or create an unlisted room.')}

 async function leave(){const prior=code;enabled=false;code='';room=null;others={};clearInterval(sendTimer);sendTimer=null;stop.splice(0).forEach(s=>{try{s()}catch{}});onPeers({});status('idle');if(prior&&api&&uid){try{await timeout(api.remove(path('players/'+prior+'/'+uid)),2500);await disconnectReg?.cancel?.()}catch{}disconnectReg=null}}
 function dispose(){leave();try{offsetStop?.();connectionStop?.()}catch{}}
 return {create,join,matchPublic,leave,dispose,get publicRoom(){return room?.public===true},get region(){return room?.region||'maverick'},get code(){return code},get connected(){return enabled&&connected},get count(){return code?1+Object.keys(others).length:0}};
}
// The game module may still be loading its models, so wait for it to offer the adapter.
const cityPresencePage=/(^|\/)city\.html$/.test(location.pathname);
for(let i=0;!cityPresencePage&&i<600&&!window.UreoelhMPAdapter;i++)await new Promise(r=>setTimeout(r,100));
const A=window.UreoelhMPAdapter,STALE=25000;
if(A&&!cityPresencePage&&A.game==='vector'){const {mountVectorMatchmaker}=await import('./vector-mp.js?v=328');mountVectorMatchmaker({SDK,config,A})}
else if(A&&!cityPresencePage){
let api,uid,offset=0,code='',room=null,others={},stops=[],listStop=null,sendClock=0,beat=0,live=false;
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},keep=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let on=read('mp-on','0')==='1',name=read('mp-name','Player'+Math.floor(100+Math.random()*900));
const now=()=>Date.now()+offset,path=p=>api.ref(api.db,'mp/'+A.game+'/'+p);
async function connect(){
 if(api)return;
 const [core,auth,db]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-database.js'].map(f=>import(SDK+f)));
 const app=core.initializeApp(config,'multiplayer'),session=auth.initializeAuth(app,{persistence:auth.inMemoryPersistence});
 uid=(await auth.signInAnonymously(session)).user.uid;
 api={db:db.getDatabase(app),ref:db.ref,set:db.set,update:db.update,remove:db.remove,push:db.push,onValue:db.onValue,onChildAdded:db.onChildAdded,onDisconnect:db.onDisconnect,get:db.get};
 api.onValue(api.ref(api.db,'.info/serverTimeOffset'),s=>offset=s.val()||0);
}
const explain=e=>{const m=String(e?.code||e?.message||e);if(/operation-not-allowed|admin-restricted/.test(m))return 'Turn on Anonymous sign-in: Firebase console → Authentication → Sign-in method.';if(/permission.denied/i.test(m))return 'Publish the database rules: Firebase console → Realtime Database → Rules.';if(/import|fetch|network/i.test(m))return 'No internet connection to Firebase.';return m};
const css=document.createElement('style');css.textContent=`#mpOpen{position:fixed;left:50%;transform:translateX(-50%);top:max(6px,env(safe-area-inset-top));z-index:9000;padding:7px 13px;border-radius:99px;border:1px solid #5fe0c0;background:#08202bdd;color:#dffcf3;font:700 12px sans-serif;touch-action:manipulation}#mpPanel{position:fixed;inset:0;z-index:9001;background:#030a12e8;display:grid;place-items:start center;overflow:auto;padding:12px;touch-action:pan-y;font:14px sans-serif;color:#eaf6ff}#mpPanel[hidden],#mpOpen[hidden]{display:none}#mpPanel .card{width:min(460px,100%);display:grid;gap:9px;padding:16px;border-radius:18px;background:#10243a;border:1px solid #5fe0c066}#mpPanel button,#mpPanel input,#mpPanel select{padding:11px;border-radius:11px;border:1px solid #ffffff30;background:#1c3c5c;color:#fff;font:inherit;min-width:0}#mpPanel .go{background:#1fa97e;font-weight:700}#mpPanel label{display:flex;gap:9px;align-items:center}#mpPanel label input{width:22px;height:22px}#mpPanel .row{display:flex;gap:8px}#mpPanel .row>*{flex:1}#mpPanel .code{font:900 34px monospace;letter-spacing:.2em;text-align:center}#mpPanel .err{color:#ffb4a8}`;document.head.append(css);
const open=document.createElement('button');open.id='mpOpen';const panel=document.createElement('div');panel.id='mpPanel';panel.hidden=true;document.body.append(open,panel);
for(const ev of ['pointerdown','pointerup','touchstart','keydown','click'])panel.addEventListener(ev,e=>e.stopPropagation());
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const check=(text,value,change)=>{const i=el('input',{type:'checkbox',checked:value});i.onchange=()=>change?.(i.checked);const l=el('label',{},i,text);l.box=i;return l};
let note='';
function view(){
 if(listStop){listStop();listStop=null}
 const card=el('div',{className:'card'});panel.replaceChildren(card);
 card.append(el('b',{textContent:'🌐 Multiplayer'}),check('Play with real people (off = bots only)',on,v=>{on=v;keep('mp-on',v?'1':'0');note='';if(!v)leave();view()}));
 if(note)card.append(el('div',{className:'err',textContent:note}));
 if(on&&code)lobby(card);else if(on)browser(card);
 card.append(el('button',{textContent:'Close',onclick:()=>panel.hidden=true}));
}
function browser(card){
 const who=el('input',{value:name,maxLength:16,placeholder:'Your name'});who.onchange=()=>{name=who.value.trim()||name;keep('mp-name',name)};
 const pub=check('Show in the public server list',true),bots=check('Fill the match with bots',A.game!=='vector'),versus=check('Players fight each other (off = same team)',true);
 const map=el('select');for(const m of A.maps())map.append(el('option',{value:m,textContent:m}));
 card.append(el('label',{},'Name',who),el('b',{textContent:'Create a server'}),pub);
 if(A.game==='vector')card.append(bots,versus,map);
 card.append(el('button',{className:'go',textContent:'Create new server',onclick:()=>run(()=>create({public:pub.box.checked,bots:bots.box.checked,versus:versus.box.checked,map:map.value||''}))}));
 const input=el('input',{placeholder:'CODE',maxLength:5,autocapitalize:'characters'});
 card.append(el('b',{textContent:'Join with a code'}),el('div',{className:'row'},input,el('button',{textContent:'Join',onclick:()=>run(()=>join(input.value))})));
 const list=el('div',{style:'display:grid;gap:7px'},el('span',{textContent:'Loading…'}));card.append(el('b',{textContent:'Live public servers'}),list);
 connect().then(()=>{if(!list.isConnected)return;listStop=api.onValue(path('rooms'),s=>{const rooms=Object.entries(s.val()||{}).filter(([,r])=>r.public&&now()-r.seen<STALE);list.replaceChildren(...rooms.length?rooms.map(([c,r])=>el('button',{textContent:`${r.name}'s server · ${r.count||1} playing · ${c}`,onclick:()=>run(()=>join(c))})):[el('span',{textContent:'No live servers yet. Create one.'})])},e=>list.textContent=explain(e))}).catch(e=>list.textContent=explain(e));
}
function lobby(card){
 card.append(el('span',{textContent:'Server code (share it):'}),el('div',{className:'code',textContent:code}),el('div',{id:'mpNames',textContent:roster()}),
  el('button',{className:'go',textContent:A.game==='vector'?'▶ Enter match':'▶ Play',onclick:()=>{live=true;panel.hidden=true;A.enter(room)}}),
  el('button',{textContent:'Leave server',onclick:()=>{leave();view()}}));
 if(A.game==='wuxia')card.append(el('small',{textContent:'Load or start your world first. You see each other when you are in the same region.'}));
}
const roster=()=>'Players: '+[name+' (you)',...Object.values(others).map(o=>o.name)].join(', ');
async function run(task){note='';try{await connect();await task()}catch(e){note=explain(e)}view()}
async function create(options){
 const letters='ABCDEFGHJKMNPQRSTUVWXYZ23456789';const c=Array.from({length:5},()=>letters[Math.floor(Math.random()*letters.length)]).join('');
 await api.set(path('rooms/'+c),{name,...options,seen:now(),count:1});await join(c);
}
async function join(value){
 const c=String(value).trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c))throw Error('Enter the 5-letter code.');
 const found=(await api.get(path('rooms/'+c))).val();if(!found||now()-found.seen>STALE)throw Error('No live server with that code.');
 leave();code=c;room=found;
 const me=path(`players/${c}/${uid}`);await api.set(me,{name,t:now()});api.onDisconnect(me).remove();
 const inbox=path(`hits/${c}/${uid}`);api.onDisconnect(inbox).remove();
 stops=[api.onValue(path('players/'+c),s=>{const all=s.val()||{};delete all[uid];others=Object.fromEntries(Object.entries(all).filter(([,v])=>now()-v.t<STALE));const n=panel.querySelector('#mpNames');if(n)n.textContent=roster()}),
  api.onChildAdded(inbox,s=>{const h=s.val();api.remove(s.ref);if(h&&live)A.hit(h)})];
}
function leave(){
 stops.forEach(s=>s());stops=[];if(code&&api){api.remove(path(`players/${code}/${uid}`));if(!Object.keys(others).length)api.remove(path('rooms/'+code))}
 code='';room=null;others={};live=false;A.leave();
}
window.UreoelhMP={get live(){return live},
 sendHit(to,n){if(code)api.push(path(`hits/${code}/${to}`),{from:uid,n:Math.round(n)})},
 sendKill(to){if(code)api.push(path(`hits/${code}/${to}`),{from:uid,kill:true})}};
window.UreoelhMPTick=dt=>{if(live&&code)A.remotes(others,room,dt)};
setInterval(()=>{
 open.hidden=!A.inMenu();open.textContent=code?'🌐 '+code+' · '+(Object.keys(others).length+1):'🌐 Multiplayer: '+(on?'ON':'OFF');
 if(!code)return;const state=A.state();if(++sendClock%(state?1:20)===0)api.set(path(`players/${code}/${uid}`),{name,t:now(),...state});
 if(++beat%50===0)api.update(path('rooms/'+code),{seen:now(),count:Object.keys(others).length+1,name:room.name,public:room.public,bots:room.bots,versus:room.versus,map:room.map});
},100);
open.onclick=()=>{panel.hidden=false;view()};
}
