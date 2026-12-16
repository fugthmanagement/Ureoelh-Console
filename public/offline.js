(()=>{'use strict';
if(!('serviceWorker'in navigator))return;
const style=document.createElement('style');
style.textContent='#ureoelh-offline-pill{position:fixed;z-index:99999;left:12px;bottom:12px;display:flex;align-items:center;gap:8px;padding:8px 11px;border:1px solid #60716b;background:#101b20ed;color:#e9f4ed;border-radius:999px;font:600 11px system-ui;box-shadow:0 5px 24px #0006;backdrop-filter:blur(10px)}#ureoelh-offline-pill[data-state=offline]{border-color:#d59a52;color:#ffe0a8}#ureoelh-offline-pill button{border:0;border-radius:999px;padding:5px 9px;background:#b9f27b;color:#14210d;font:700 11px system-ui}#ureoelh-offline-pill button[hidden]{display:none}';
document.head.append(style);
const pill=document.createElement('div');pill.id='ureoelh-offline-pill';pill.innerHTML='<span id="ureoelh-offline-label">Preparing offline play…</span><button id="ureoelh-install" hidden>Install</button>';document.body.append(pill);
const label=pill.querySelector('span'),install=pill.querySelector('button');let promptEvent=null;
function status(){const offline=!navigator.onLine;pill.dataset.state=offline?'offline':'online';label.textContent=offline?'Offline mode · cached games':'Offline play enabled';}
status();addEventListener('online',status);addEventListener('offline',status);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;install.hidden=false;});
install.addEventListener('click',async()=>{if(!promptEvent)return;promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;install.hidden=true;});
if(location.protocol==='https:'||location.hostname==='localhost'){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{status();if(reg.waiting)label.textContent='Offline update ready · reload to apply';reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)label.textContent='Offline update ready · reload to apply';});});}).catch(()=>{label.textContent=navigator.onLine?'Offline cache setup unavailable':'Offline cache unavailable';});
}
})();