// Maverick City 3D set: real building and car models. People are always the cube characters.
import * as T from './vendor/three.module.js';
import {G,buildings} from './city3d.js?v=17';
import {cars,cops} from './city-cars.js?v=19';
import * as MK from './model-kit.js?v=4';
const on=()=>localStorage.getItem('city-3d')!=='0';
const btn=document.createElement('button');btn.style.cssText='position:fixed;left:8px;top:96px;z-index:6;font:700 11px system-ui;padding:5px 8px;border-radius:8px;border:1px solid #fff5;background:#000a;color:#fff';
btn.textContent='3D city: '+(on()?'on':'off');btn.onclick=()=>{localStorage.setItem('city-3d',on()?'0':'1');G.playing=false;location.reload()};btn.hidden=true;document.body.append(btn);
/* buildings: one kit model per tower, stretched to the same footprint so walls and collision do not change */
const range=(n,c)=>Array.from({length:c},(_,i)=>`city-kit/${n}-${i+1}`),TALL=range('skyscraper',6),MID=range('large-building',7),LOW=[...range('low-building',9),...range('small-building',6)];
async function dress(b,i){const list=b.h>22?TALL:b.h>10?MID:LOW,g=await MK.load(list[i%list.length]);if(!g||!b.parts)return;const root=g.scene.clone(true);root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root),s=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),hold=new T.Group(),wrap=new T.Group();root.position.set(root.position.x-c.x,root.position.y-box.min.y,root.position.z-c.z);hold.add(root);hold.scale.set(b.w/Math.max(.01,s.x),(b.h+.6)/Math.max(.01,s.y),b.d/Math.max(.01,s.z));wrap.add(hold);wrap.position.set(b.x,0,b.z);
 b.parts[0].parent.add(wrap);for(const m of b.parts)m.visible=false}
if(on())buildings.forEach(dress);
/* cars: the nearest ones wear a model */
const CARS=12,pending=new Set;let pickT=0,rides=new Set;
G.hooks.push(dt=>{btn.hidden=!G.playing||!!G.car;if(!G.playing||!on())return;const cam=G.camera.position;
 if((pickT-=dt)<=0){pickT=.5;const d=o=>(o.position.x-cam.x)**2+(o.position.z-cam.z)**2;
  const autos=[...cars.filter(c=>c.kind.name!=='Motorcycle').map(c=>[c.g,c.kind.name==='Sports car'?'sports':'cars']),...cops.map(k=>[k.g,'policeCar'])].filter(([g])=>g.visible&&d(g)<4900).sort((a,b)=>d(a[0])-d(b[0])).slice(0,CARS);
  const next=new Set(autos.map(e=>e[0]));for(const g of rides)if(!next.has(g))g.userData.skin?.visible(false);rides=next;
  for(const [g,role] of autos){g.userData.seed??=Math.random()*99|0;if(!g.userData.skin&&!pending.has(g)){pending.add(g);MK.vehicle(g,MK.pick(role,g.userData.seed)).finally(()=>pending.delete(g))}}}
 for(const g of rides){const s=g.userData.skin;if(s){s.visible(true);for(const child of g.children)if(child.legs)child.visible=false}}});
