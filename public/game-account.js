(()=>{'use strict';
const $=id=>document.getElementById(id),game=new URLSearchParams(location.search).get('game')||'game',status=$('gameAccountStatus');
let uid=null,cloudUser=null;
const say=s=>{if(status)status.textContent=s};
function saveKey(id){return 'ureoelh-v5:'+id+':'+game+':save'}
function localSave(id){try{return JSON.parse(localStorage.getItem(saveKey(id))||'null')}catch{return null}}
async function cloud(){for(let i=0;i<60&&!window.UreoelhCloud;i++)await new Promise(r=>setTimeout(r,150));if(!window.UreoelhCloud)throw Error('Account service unavailable');return window.UreoelhCloud}
async function sync(){if(!uid)return;try{const c=await cloud(),d=localSave(uid);if(d)await c.saveWorld(game,d);say('Signed in · cloud save synced')}catch(e){say('Cloud sync pending · local save retained')}}
async function auth(method){try{const c=await cloud(),email=$('gameAccountEmail').value.trim(),password=$('gameAccountPassword').value;if(!email||!password)throw Error('Enter email and password');say('Connecting…');await c[method](email,password);$('gameAccountPassword').value='';$('gameAccountDialog').close();say('Account connected')}catch(e){say(e.code||e.message||'Unable to connect')}}
$('gameAccountOpen').onclick=()=>$('gameAccountDialog').showModal();$('gameAccountClose').onclick=()=>$('gameAccountDialog').close();$('gameSignIn').onclick=()=>auth('login');$('gameRegister').onclick=()=>auth('register');$('gameSignOut').onclick=async()=>{try{await(await cloud()).logout()}catch(e){say('Sign out failed')}};
window.addEventListener('ureoelh-auth-state',async e=>{uid=e.detail?.uid||null;cloudUser=e.detail?.email||null;$('gameAccountOpen').textContent=uid?'Account · '+(cloudUser||'signed in'):'Player account';say(uid?'Signed in · checking cloud save':'Guest · saves stay on this device');if(uid){try{const c=await cloud(),remote=await c.loadWorld(game),local=localSave(uid);if(remote&&(!local||(remote.savedAt||0)>(local.savedAt||0))){localStorage.setItem(saveKey(uid),JSON.stringify(remote));say('Cloud save found · choose Load save or Continue last save')}else say('Signed in · cloud save ready');}catch(e){say('Signed in · local save ready')} }});
setInterval(sync,20000);addEventListener('pagehide',sync);
})();