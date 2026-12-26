// Separate inventory wheel: utility items stay distinct from the weapon selector.
import {G,say,save} from './city3d.js?v=13';
const acts=document.getElementById('acts');
const btn=document.createElement('button');btn.id='itemsWheelBtn';btn.textContent='Items';acts.append(btn);
const wheel=document.createElement('div');wheel.hidden=true;wheel.style.cssText='position:fixed;inset:0;z-index:19;background:#000b;display:grid;place-items:center';document.body.append(wheel);
const close=()=>{wheel.hidden=true;wheel.replaceChildren()};
wheel.addEventListener('click',e=>{if(e.target===wheel)close()});
function choose(items){wheel.replaceChildren();const box=document.createElement('div');box.style.cssText='width:min(360px,92vw);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:16px;background:#101a30;border:2px solid #45e6ff;border-radius:22px';
 const title=document.createElement('h3');title.textContent='INVENTORY';title.style.cssText='grid-column:1/-1;text-align:center;margin:0;color:#45e6ff';box.append(title);
 for(const item of items){const b=document.createElement('button');b.style.cssText='min-height:86px;display:grid;place-items:center;gap:4px';b.textContent=item.label;b.onclick=()=>{close();item.run()};box.append(b)}
 const c=document.createElement('button');c.textContent='Close';c.style.gridColumn='1/-1';c.onclick=close;box.append(c);wheel.append(box);wheel.hidden=false}
btn.onclick=()=>{if(!G.playing||G.car)return;const owned=G.s.owned||['Fists'],items=[];
 if(G.s.umbrella||owned.includes('Umbrella'))items.push({label:'☂️ Umbrella',run:()=>{if(!(G.s.umbrella||owned.includes('Umbrella')))return;G.s.weapon=G.s.weapon==='Umbrella'?'Fists':'Umbrella';say(G.s.weapon==='Umbrella'?'Umbrella equipped.':'Umbrella put away.');save()}});
 items.push({label:'📱 Phone',run:()=>G.s.phone?G.hustle?.open?.():G.oldPhone?.()});
 items.push({label:'🧾 Citations',run:()=>G.hustle?.citations?.()||say('Open Citations in your phone.')});
 choose(items)};
G.inventory={open:()=>btn.click(),close};
