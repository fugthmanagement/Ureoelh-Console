(()=>{'use strict';
if(!('serviceWorker'in navigator))return;
const style=document.createElement('style');
style.textContent='#ureoelh-offline-pill{position:fixed;z-index:99999;left:12px;bottom:12px;display:flex;align-items:center;gap:8px;padding:8px 11px;border:1px solid #60716b;background:#101b20ed;color:#e9f4ed;border-radius:999px;font:600 11px system-ui;box-shadow:0 5px 24px #0006;backdrop-filter:blur(10px)}#ureoelh-offline-pill[data-state=offline]{border-color:#d59a52;color:#ffe0a8}#ureoelh-offline-pill button{border:0;border-radius:999px;padding:5px 9px;background:#b9f27b;color:#14210d;font:700 11px system-ui}#ureoelh-offline-pill button[hidden]{display:none}';
document.head.append(style);
const pill=document.createElement('div');pill.id='ureoelh-offline-pill';pill.innerHTML='<span id="ureoelh-offline-label">Preparing offline play…</span>';document.body.append(pill);
const label=pill.querySelector('span');
// Never start the City's heavy model/music download just by opening a game.
const onLauncher=location.pathname.endsWith('/')||location.pathname.endsWith('/index.html');
const download=document.createElement('button');download.textContent='Save City assets';download.hidden=!onLauncher||location.hostname==='ureoelh.local';pill.append(download);
let busy=false;
download.onclick=async()=>{if(busy||!navigator.onLine)return;busy=true;download.disabled=true;try{const reg=await navigator.serviceWorker.ready,worker=reg.active;if(!worker)throw Error('No active cache');const channel=new MessageChannel();channel.port1.onmessage=e=>{const m=e.data||{};if(m.type==='progress'){download.textContent='City assets '+m.done+'/'+m.total}else if(m.type==='done'||m.type==='failed'||m.type==='busy'){channel.port1.close();busy=false;download.disabled=false;download.textContent=m.type==='done'&&!m.failed?'City assets saved':m.type==='busy'?'Download running':'Retry City assets';if(m.type==='done'&&m.failed)label.textContent=m.failed+' assets could not be saved'}};worker.postMessage({type:'CACHE_CITY_ART'},[channel.port2]);}catch{busy=false;download.disabled=false;download.textContent='Retry City assets'}};
function status(){const offline=!navigator.onLine;pill.dataset.state=offline?'offline':'online';label.textContent=offline?'Offline mode · cached games':'Offline play enabled';}
status();addEventListener('online',status);addEventListener('offline',status);
if(location.protocol==='https:'||location.hostname==='localhost'){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{status();if(reg.waiting)label.textContent='Offline update ready · reload to apply';reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)label.textContent='Offline update ready · reload to apply';});});}).catch(()=>{label.textContent=navigator.onLine?'Offline cache setup unavailable':'Offline cache unavailable';});
}
})();