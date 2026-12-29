// Maverick City: draws downloaded models over the existing people and cars. Rules and animation logic stay the same.
import {G} from './city3d.js?v=16';
import {cars,cops} from './city-cars.js?v=17';
import * as MK from './model-kit.js?v=4';
/* phones can only animate a few skinned people at once: the nearest get the model, the rest stay simple */
const PEOPLE=9,CARS=12,pending=new Set;let pickT=0,near=new Set,rides=new Set;
function want(obj,make){if(obj.userData.skin||pending.has(obj))return;pending.add(obj);make().finally(()=>pending.delete(obj))}
/* the downloaded models look rough, so the city uses its own characters unless you opt in */
const on=()=>localStorage.getItem('city-3d')==='1';
const btn=document.createElement('button');btn.style.cssText='position:fixed;left:8px;top:96px;z-index:6;font:700 11px system-ui;padding:5px 8px;border-radius:8px;border:1px solid #fff5;background:#000a;color:#fff';
btn.textContent='3D models: '+(on()?'on':'off');btn.onclick=()=>{localStorage.setItem('city-3d',on()?'0':'1');MK.set(on());location.reload()};btn.hidden=true;document.body.append(btn);
G.hooks.push(dt=>{btn.hidden=!G.playing||!!G.car;if(!G.playing||!on())return;const cam=G.camera.position;
 if((pickT-=dt)<=0){pickT=.5;const d=o=>(o.position.x-cam.x)**2+(o.position.z-cam.z)**2;
  const cops_=[...(G.police?.squad||[]),...(G.police?.patrols||[]).flatMap(p=>p.men)].map(o=>[o.g,'police']);
  const list=[...(G.people||[]).map(n=>[n.g,'people']),...cops_].filter(([g])=>g.visible&&g.parent&&d(g)<1600).sort((a,b)=>d(a[0])-d(b[0])).slice(0,PEOPLE);
  list.push([G.hero,'hero']);const next=new Set(list.map(e=>e[0]));for(const g of near)if(!next.has(g))g.userData.skin?.visible(false);near=next;
  for(const [g,role] of list){g.userData.seed??=Math.random()*99|0;want(g,()=>MK.character(g,MK.pick(role,g.userData.seed)))}
  const autos=[...cars.filter(c=>c.kind.name!=='Motorcycle').map(c=>[c.g,c.kind.name==='Sports car'?'sports':'cars']),...cops.map(k=>[k.g,'policeCar'])].filter(([g])=>g.visible&&d(g)<4900).sort((a,b)=>d(a[0])-d(b[0])).slice(0,CARS);
  const nr=new Set(autos.map(e=>e[0]));for(const g of rides)if(!nr.has(g))g.userData.skin?.visible(false);rides=nr;
  autos.forEach(([g,role],i)=>{g.userData.seed??=Math.random()*99|0;want(g,()=>MK.vehicle(g,MK.pick(role,g.userData.seed)))})}
 for(const g of rides){const s=g.userData.skin;if(s){s.visible(true);for(const child of g.children)if(child.legs)child.visible=false}}
 const driving=G.car&&G.car.g.userData.skin&&G.car.kind.name!=='Motorcycle';
 for(const g of near){const s=g.userData.skin;if(!s)continue;/* first person keeps the original legs and hands */
  s.visible(g!==G.hero||!(driving||Math.hypot(cam.x-g.position.x,cam.z-g.position.z)<1.2));s.update(dt)}});
