// Maverick City 3D set: real building and car models. People are always the cube characters.
import * as T from './vendor/three.module.js';
import {G,PLACES,buildings} from './city3d.js?v=19';
import {cars,cops} from './city-cars.js?v=21';
import * as MK from './model-kit.js?v=4';
import {fitCityProp} from './city-models.js?v=2';
const on=()=>localStorage.getItem('city-3d')!=='0';
const btn=document.createElement('button');btn.style.cssText='position:fixed;left:8px;top:96px;z-index:6;font:700 11px system-ui;padding:5px 8px;border-radius:8px;border:1px solid #fff5;background:#000a;color:#fff';
btn.textContent='3D city: '+(on()?'on':'off');btn.onclick=()=>{localStorage.setItem('city-3d',on()?'0':'1');G.playing=false;location.reload()};btn.hidden=true;document.body.append(btn);
/* All buildings use fit-to-footprint kit meshes; simple collision and fallback shells remain. */
const range=(n,c)=>Array.from({length:c},(_,i)=>`city-kit/${n}-${i+1}`),TALL=range('skyscraper',6),MID=range('large-building',7),LOW=[...range('low-building',9),...range('small-building',6)];
async function dress(b,i){const list=b.kind==='house'?Array.from({length:20},(_,i)=>'houses/house-'+String(i+1).padStart(2,'0')):b.h>22?TALL:b.h>10?MID:LOW;const ids=list.length?list:LOW;const prop=await fitCityProp(ids[i%ids.length],b.parts[0].parent,{position:[b.x,0,b.z],size:[b.w,b.h,b.d],hide:b.parts});if(prop)b.mesh=prop}
const duplicate=new Set;
for(const [id,p] of Object.entries(PLACES)){
 if(id==='court'||id==='chop'||!p.shellParts?.length)continue;
 const match=buildings.find(b=>b.parts?.some(o=>p.shellParts.includes(o)));
 if(match){duplicate.add(match);const key=id==='courthouse'?'city-kit/large-building-3':id==='home'?'city-kit/large-building-2':'city-kit/low-wide-2';fitCityProp(key,match.parts[0].parent,{position:[match.x,0,match.z],size:[match.w,match.h,match.d],hide:match.parts});continue}
 const key=id==='hospital'?'city-kit/large-building-4':id==='guns'?'city-kit/low-wide-2':id==='phone'?'city-kit/low-building-6':'city-kit/low-wide-1';
 fitCityProp(key,G.chunkAt?.(p.x,p.z)||G.scene,{position:[p.x,0,p.z-4],size:[22,5.5,16],hide:p.shellParts});
}
if(on())buildings.filter(b=>!duplicate.has(b)).forEach(dress);
// Road surface tiles from the actual local pack. Segments stop at intersections to leave crosswalks visible.
const net=G.roadNetwork;if(net){
 for(const x of net.xs)for(let j=0;j<net.zs.length-1;j++){const z=(net.zs[j]+net.zs[j+1])/2;fitCityProp('post/street-straight',G.chunkAt(x,z),{position:[x,.055,z],size:[11.6,.05,32]})}
 for(const z of net.zs)for(let j=0;j<net.xs.length-1;j++){const x=(net.xs[j]+net.xs[j+1])/2;fitCityProp('post/street-straight',G.chunkAt(x,z),{position:[x,.055,z],size:[11.6,.05,32],yaw:Math.PI/2})}
 for(const x of net.xs.slice(0,-1))for(const z of net.zs.slice(0,-1)){
  const px=x+8,pz=z+8;fitCityProp('post/street-light',G.chunkAt(px,pz),{position:[px,.1,pz],size:[1.25,5.4,1.25]});
  if((x+z)%3===0)fitCityProp('city/bench',G.chunkAt(px,pz),{position:[px+2,.1,pz],size:[2.1,1.2,.8]});
 }
}
const raw=[];G.scene.traverse(o=>{if(o.userData.cityProp)raw.push(o)});for(const m of raw){const pos=m.position.toArray();pos[1]=0;fitCityProp(m.userData.cityProp,m.parent,{position:pos,size:m.userData.propSize,hide:[m]})}
/* cars: the nearest ones wear a model */
const CARS=12,pending=new Set;let pickT=0,rides=new Set;
G.hooks.push(dt=>{btn.hidden=!G.playing||!!G.car;if(!G.playing||!on())return;const cam=G.camera.position;
 if((pickT-=dt)<=0){pickT=.5;const d=o=>(o.position.x-cam.x)**2+(o.position.z-cam.z)**2;
  const autos=[...cars.filter(c=>c.kind.name!=='Motorcycle').map(c=>[c.g,c.kind.name==='Sports car'?'sports':'cars']),...cops.map(k=>[k.g,'policeCar'])].filter(([g])=>g.visible&&d(g)<4900).sort((a,b)=>d(a[0])-d(b[0])).slice(0,CARS);
  const next=new Set(autos.map(e=>e[0]));for(const g of rides)if(!next.has(g))g.userData.skin?.visible(false);rides=next;
  for(const [g,role] of autos){g.userData.seed??=Math.random()*99|0;if(!g.userData.skin&&!pending.has(g)){pending.add(g);MK.vehicle(g,MK.pick(role,g.userData.seed)).finally(()=>pending.delete(g))}}}
 for(const g of rides){const s=g.userData.skin;if(s){s.visible(true);for(const child of g.children)if(child.legs)child.visible=false}}});
