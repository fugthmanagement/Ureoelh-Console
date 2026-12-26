// Shared cinematic arrival layer: clear waypoint state and reusable live meet-up scenes.
import {G,PLACES,say} from './city3d.js?v=14';
const banner=document.createElement('div');
banner.style.cssText='position:fixed;left:50%;top:132px;transform:translateX(-50%);z-index:7;max-width:90vw;padding:8px 13px;border:1px solid #ffd36a;border-radius:12px;background:#080d1bef;color:#fff0c2;font:900 12px system-ui;letter-spacing:.08em;text-align:center;pointer-events:none;box-shadow:0 0 18px #ffcf5a44;display:none';
document.body.append(banner);
let last='';
G.meetScene=(lines,done)=>{
 const p=G.hero.position;
 G.cutscene(lines,p.x,p.z);
 const duration=Math.max(3,(lines?.length||1)*3.1);
 if(typeof done==='function')setTimeout(done,duration*1000);
};
G.hooks.push(()=>{
 if(!G.playing||G.cine){banner.style.display='none';return}
 const o=G.objective||{},p=o.at&&PLACES[o.at],x=p?.door.x??o.x,z=p?.door.z??o.z;
 if(!Number.isFinite(x)||!Number.isFinite(z)){banner.style.display='none';last='';return}
 const h=G.hero.position,d=Math.hypot(x-h.x,z-h.z),label=o.text||p?.name||'Waypoint';
 if(d<12){
  banner.textContent=d<8?'ARRIVED · '+label.toUpperCase()+' · INTERACT':'APPROACHING · '+label.toUpperCase();
  banner.style.display='block';
 }else banner.style.display='none';
 if(label!==last&&d<8){last=label;say('You made it to '+label+'. Look for the person or tap Action.',4)}
 if(d>18)last='';
});
