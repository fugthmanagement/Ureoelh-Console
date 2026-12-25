/* Ureoelh multiplayer: rooms, join codes, live server list. Uses Firebase Realtime Database. */
const SDK='https://www.gstatic.com/firebasejs/10.14.1/';
const config={apiKey:"AIzaSyAF6jofYWSsLG5SVZAM0e9wOxIdCPFLxWY",authDomain:"ureoelh-console.firebaseapp.com",databaseURL:"https://ureoelh-console-default-rtdb.firebaseio.com",projectId:"ureoelh-console",appId:"1:458976835791:web:0b6485ca7ee33fa3abdfba"};
// The game module may still be loading its models, so wait for it to offer the adapter.
for(let i=0;i<600&&!window.UreoelhMPAdapter;i++)await new Promise(r=>setTimeout(r,100));
const A=window.UreoelhMPAdapter,STALE=25000;
if(A){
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
