(()=>{'use strict';
const $=id=>document.getElementById(id),status=$('accountStatus'),form=$('accountForm');
let user=null,cloud=false,dirtyTimer=0;
const say=t=>{if(status)status.textContent=t};
function local(){try{return JSON.parse(localStorage.getItem('qicube-save')||'null')}catch{return null}}
async function sync(){const d=local();if(!user||!window.UreoelhCloud||!d)return;try{await window.UreoelhCloud.saveWorld('qicube',d);say('Signed in · cloud save synced')}catch(e){say('Cloud save pending · device save is safe')}}
async function hydrate(){if(!user||!window.UreoelhCloud)return;try{const remote=await window.UreoelhCloud.loadWorld('qicube'),here=local();if(remote&&(!here||(remote.savedAt||0)>(here.savedAt||0))){localStorage.setItem('qicube-save',JSON.stringify(remote));const cont=$('cont');if(cont)cont.hidden=false;say('Newer cloud save loaded · continue to resume')}else say('Signed in · device and cloud saves ready')}catch(e){say('Signed in · cloud save unavailable right now')}}
window.addEventListener('ureoelh-auth-state',e=>{user=e.detail?.uid?{uid:e.detail.uid,email:e.detail.email}:null;const label=$('accountLabel');if(label)label.textContent=user?user.email:'Guest mode';if(user)hydrate();else say('Guest mode · progress saves on this device')});
const wait=()=>new Promise((resolve,reject)=>{let n=0;const tick=()=>{if(window.UreoelhCloud)return resolve(window.UreoelhCloud);if(++n>60)return reject(Error('Account service is still loading'));setTimeout(tick,150)};tick()});
async function auth(method){const email=$('accountEmail').value.trim(),password=$('accountPassword').value;if(!email||!password){say('Enter your email and password.');return}try{const c=await wait();say('Connecting securely…');await c[method](email,password);$('accountPassword').value='';say('Account connected.');$('accountDialog').close()}catch(e){say(e.code||e.message||'Could not connect account')}}
$('accountOpen').onclick=()=>$('accountDialog').showModal();
$('accountClose').onclick=()=>$('accountDialog').close();
$('signIn').onclick=()=>auth('login');$('createAccount').onclick=()=>auth('register');
$('signOut').onclick=async()=>{try{const c=await wait();await c.logout();say('Signed out · local saves remain on this device')}catch(e){say('Unable to sign out')}}
$('saveCloud').onclick=sync;
window.addEventListener('ureoelh-auth-state',()=>{if(user)sync()});
setInterval(()=>{if(user)sync()},15000);
window.addEventListener('pagehide',()=>{if(user)sync()});
window.QICubeAccount={sync};
})();