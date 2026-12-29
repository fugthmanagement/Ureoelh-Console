(()=>{'use strict';
const $=id=>document.getElementById(id),status=$('accountStatus');let user=null,ready=false,epoch=0,busy=false,uploaded=0,pending=null;
const say=t=>{status.textContent=t;const p=$('accountNotice');if(p)p.textContent=t};
const local=()=>{try{const s=JSON.parse(localStorage.getItem('qicube-save')||'null');return s&&Number.isFinite(s.step)&&Number.isFinite(s.time)?s:null}catch{return null}};
const active=()=>!!window.QICubeSession?.active;
function stamp(s){return Number(s?.savedAt)||0}
function newer(a,b){return !!a&&(!b||stamp(a)>stamp(b)||(!stamp(a)&&!stamp(b)&&Number(a.time)>Number(b.time)))}
function install(s){if(!s)return;const old=local();if(old)localStorage.setItem('qicube-save-backup',JSON.stringify(old));localStorage.setItem('qicube-save',JSON.stringify(s));$('cont').hidden=false;pending=null;$('restoreCloud').hidden=true}
async function sync(){const d=local(),tag=epoch,u=user;if(!u||!ready||!window.UreoelhCloud||!d||busy||pending||stamp(d)&&stamp(d)<=uploaded)return;busy=true;try{await window.UreoelhCloud.saveWorld('qicube',d);if(tag===epoch){uploaded=stamp(d);say('Signed in · cloud save synced')}}catch(e){if(tag===epoch)say('Cloud save pending · device save is safe')}finally{busy=false}}
async function hydrate(){const tag=epoch;ready=false;try{const remote=await window.UreoelhCloud.loadWorld('qicube'),here=local();if(tag!==epoch)return;const valid=remote&&Number.isFinite(remote.step)&&Number.isFinite(remote.time);if(valid&&newer(remote,here)){if(active()){pending=remote;$('restoreCloud').hidden=false;say('Newer cloud journey found. Open Player account to restore it, or keep this device.');return}install(remote);uploaded=stamp(remote);say('Newer cloud save restored · continue to resume')}else{if(valid)uploaded=stamp(remote);say('Signed in · device and cloud saves ready')}ready=true;if(newer(here,valid?remote:null))sync()}catch(e){if(tag===epoch)say('Cloud unavailable · automatic upload paused to protect the remote journey')}}
function authState(detail){epoch++;ready=false;uploaded=0;pending=null;$('restoreCloud').hidden=true;user=detail?.uid?{uid:detail.uid,email:detail.email}:null;$('accountLabel').textContent=user?(user.email||'Signed in'):'Guest mode · device save';if(user)hydrate();else say('Guest mode · progress saves on this device')}
window.addEventListener('ureoelh-auth-state',e=>authState(e.detail));
const wait=()=>new Promise((resolve,reject)=>{let n=0;const tick=()=>{if(window.UreoelhCloud)return resolve(window.UreoelhCloud);if(++n>60)return reject(Error('Account service is still loading'));setTimeout(tick,150)};tick()});
async function auth(method){const email=$('accountEmail').value.trim(),password=$('accountPassword').value;if(!email||!password){say('Enter your email and password.');return}try{const c=await wait();say('Connecting securely…');await c[method](email,password);$('accountPassword').value='';$('accountDialog').close()}catch(e){say(e.code||e.message||'Could not connect account')}}
$('accountOpen').onclick=()=>$('accountDialog').showModal();$('accountClose').onclick=()=>$('accountDialog').close();
$('signIn').onclick=()=>auth('login');$('createAccount').onclick=()=>auth('register');
$('signOut').onclick=async()=>{try{const c=await wait();await c.logout();say('Signed out · local saves remain on this device')}catch(e){say('Unable to sign out')}};
$('saveCloud').onclick=async()=>{if(pending){if(!confirm('Keep this device journey and replace the newer cloud save?'))return;pending=null;$('restoreCloud').hidden=true;ready=true;uploaded=0;window.QICubeSession?.save()}if(user&&!ready)await hydrate();else await sync()};
$('restoreCloud').onclick=()=>{if(!pending||!confirm('Restore the newer cloud journey? Your current device journey will be backed up.'))return;install(pending);location.reload()};
$('restoreBackup').onclick=()=>{try{const b=JSON.parse(localStorage.getItem('qicube-save-backup')||'null');if(!b||!Number.isFinite(b.step))return say('No local backup found.');if(!confirm('Restore the backup journey and reload?'))return;b.savedAt=Date.now();install(b);location.reload()}catch{say('Backup unavailable')}};
setInterval(()=>{if(user&&ready)sync()},15000);window.addEventListener('pagehide',()=>{if(user&&ready&&!pending){window.QICubeSession?.save();sync()}});
window.QICubeAccount={sync,newJourney:()=>{ready=false;epoch++}};
})();
