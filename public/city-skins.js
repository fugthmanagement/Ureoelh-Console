// Maverick City: procedural architecture, shared habitat shells, and detailed car meshes.
import * as T from './vendor/three.module.js';
import {G,PLACES,buildings} from './city3d.js?v=303';
import {cars,cops} from './city-cars.js?v=303';
import * as MK from './model-kit.js?v=4';
import {fitCityProp} from './city-models.js?v=303';
const on=()=>true; // vehicle meshes only; buildings remain generated block geometry
const btn=document.createElement('button');btn.style.cssText='position:fixed;left:8px;top:96px;z-index:6;font:700 11px system-ui;padding:5px 8px;border-radius:8px;border:1px solid #fff5;background:#000a;color:#fff';
btn.hidden=true; // preserve user control slot without re-enabling primitive-only mode
/* Architecture uses procedural blocks and a reusable surface rather than imported building GLBs. */
const facadeTextures=new Map();
function facadeTexture(era,palette){const key=era+palette.join(',');if(facadeTextures.has(key))return facadeTextures.get(key);const cv=document.createElement('canvas');cv.width=128;cv.height=256;const c=cv.getContext('2d');c.fillStyle=palette[0];c.fillRect(0,0,128,256);const seed=globalThis.CardinalHabitat.hash(key),rng=globalThis.CardinalHabitat.rng(seed);for(let y=5;y<256;y+=31){c.fillStyle=palette[2];c.fillRect(0,y+22,128,4);for(let x=7;x<128;x+=30){c.fillStyle=palette[1];c.fillRect(x,y,18,19);c.fillStyle=era==='neon'&&rng()>.45?palette[3]:'#3f6171';c.fillRect(x+2,y+2,14,15);c.fillStyle='#a9bdcb66';c.fillRect(x+3,y+2,1,15)}}if(era==='neon'){c.fillStyle=palette[3];c.fillRect(1,0,3,256);c.fillRect(124,0,3,256)}const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;facadeTextures.set(key,tex);return tex}
const signTex=new Map();
function buildingSign(b){
 if(!b.name||!b.address||b.kind==='house'||(b.kind==='apartment'&&b.biome&&!b.named))return;
 const text=b.kind==='store'||b.named?(b.brandName||b.name):b.address,key=text+'|'+b.kind+'|'+(b.brandColor||'');
 let texture=signTex.get(key);
 if(!texture){const cv=document.createElement('canvas');cv.width=256;cv.height=64;const ctx=cv.getContext('2d');ctx.fillStyle='#263341';ctx.fillRect(0,0,256,64);ctx.fillStyle=b.brandColor||'#a5b6bf';ctx.fillRect(4,4,248,b.brandName?5:2);ctx.fillRect(4,56,248,4);ctx.font='800 '+(b.brandName?23:19)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f5f3d9';ctx.fillText(text,128,31,244);texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;signTex.set(key,texture);}
 const m=new T.Mesh(new T.PlaneGeometry(Math.min(b.w*.72,8),1.1),new T.MeshBasicMaterial({map:texture}));m.position.set(b.x,Math.min(3.45,b.h-1),b.z+b.d/2+.22);const parent=b.parts[0].parent;parent.add(m);if(b.mesh)b.mesh.attach(m);m.userData.cityAddress=b.address
}
function dress(b){const h=b.habitat;if(!h)return;const body=b.parts?.[0];if(body?.isMesh){body.material=new T.MeshStandardMaterial({map:facadeTexture(h.era,h.palette),color:'#ffffff',roughness:.84,...(h.era==='neon'?{emissiveMap:facadeTexture(h.era,h.palette),emissive:'#446677',emissiveIntensity:.65}:{})});body.userData.habitatFacade=h.era;body.userData.habitatPreset=h.type==='house'?'window':'shopfront';}buildingSign(b)}
for(const [id,p] of Object.entries(PLACES)){const match=buildings.find(b=>b.parts?.some(o=>p.shellParts?.includes(o)));if(match){match.name=p.name;match.named=true}}
buildings.forEach(dress);
// Road surface tiles from the actual local pack. Segments stop at intersections to leave crosswalks visible.
const net=G.roadNetwork;
const ledMaterial=new T.MeshBasicMaterial({color:'#fff4d6'}),bulbGeo=new T.BoxGeometry(.44,.06,.28);
const cv=document.createElement('canvas');cv.width=cv.height=64;const ctx=cv.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,31);gradient.addColorStop(0,'rgba(255,238,190,.55)');gradient.addColorStop(.5,'rgba(255,238,190,.19)');gradient.addColorStop(1,'rgba(255,238,190,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);const poolTex=new T.CanvasTexture(cv);poolTex.colorSpace=T.SRGBColorSpace;
const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending}),poolGeo=new T.PlaneGeometry(12,12),streetLED=[];
if(net){
 for(const x of net.xs)for(let j=0;j<net.zs.length-1;j++){const z=(net.zs[j]+net.zs[j+1])/2;fitCityProp('post/street-straight',G.chunkAt(x,z),{position:[x,.078,z],size:[12.3,.05,29.5]})}
 for(const z of net.zs)for(let j=0;j<net.xs.length-1;j++){const x=(net.xs[j]+net.xs[j+1])/2;fitCityProp('post/street-straight',G.chunkAt(x,z),{position:[x,.078,z],size:[12.3,.05,29.5],yaw:Math.PI/2})}
 for(const x of net.xs.slice(0,-1))for(const z of net.zs.slice(0,-1)){
  const px=x+8,pz=z+8,chunk=G.chunkAt(px,pz);fitCityProp('post/street-light',chunk,{position:[px,.1,pz],size:[.32,5.4,2.4],yaw:Math.PI});
  const led=new T.Group(),bulb=new T.Mesh(bulbGeo,ledMaterial),pool=new T.Mesh(poolGeo,poolMat);bulb.position.set(0,5.35,-.85);pool.rotation.x=-Math.PI/2;pool.position.set(0,.14,-1.6);led.position.set(px,.1,pz);led.add(bulb,pool);led.visible=false;chunk.add(led);streetLED.push({x:px,z:pz-1,led});
  if((x+z)%3===0)fitCityProp('city/bench',chunk,{position:[px+2,.1,pz],size:[2.1,1.2,.8]});
  if((x-z)%5===0)fitCityProp('city/hydrant',chunk,{position:[px-1,.1,pz+2],size:[.65,.95,.65]});
 }
}
// Reuse just four actual lights near the player rather than hundreds of expensive point-light shaders.
const lights=Array.from({length:4},()=>{const l=new T.PointLight('#fff1d1',0,19,2);G.scene.add(l);return l});
let lightT=0;
G.hooks.push(dt=>{if((lightT-=dt)>0)return;lightT=.35;const h=G.hero.position,clock=(G.s.clock||0),hour=(16+clock/40)%24,night=hour>=18||hour<6;
 poolMat.opacity=night?.62:.10;const nearest=streetLED.filter(p=>h.x<500&&Math.hypot(p.x-h.x,p.z-h.z)<35).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z));
 for(const p of streetLED)p.led.visible=h.x<500&&Math.hypot(p.x-h.x,p.z-h.z)<85&&night;
 for(const [i,l] of lights.entries()){const p=nearest[i];l.intensity=p&&night?25:0;if(p)l.position.set(p.x,5.1,p.z)}
});
G.streetLighting={fixtures:streetLED,lights};
const raw=[];G.scene.traverse(o=>{if(o.userData.cityProp)raw.push(o)});for(const m of raw){const pos=m.position.toArray();pos[1]=m.userData.propY??0;fitCityProp(m.userData.cityProp,m.parent,{position:pos,size:m.userData.propSize,hide:[m]})}
/* Vehicle identity must match its actual role. Preload the small shared local GLBs on startup;
 * never toggle a car back into an ugly cube just because more vehicles enter the scene. */
const modelFor=c=>c.kind?.bike?'city/moto':c.preferredDriverId!=null||String(c.trafficId||'').startsWith('police-car')?'cars/police-car':c.taxi?'cars/taxi':c.kind?.name==='Sports car'?(c.g.id%2?'cars/sports-car':'cars/sports-car-2'):c.kind?.name==='Lowrider'?'cars/car-2':c.g.id%5===0?'cars/suv':'cars/car';
const vehicleModels=['city/moto','cars/police-car','cars/taxi','cars/sports-car','cars/sports-car-2','cars/car-2','cars/suv','cars/car'];
for(const id of vehicleModels)MK.load(id).catch(()=>{});
const pending=new Map(),styled=new Set();let skinT=0;
function dressVehicle(c,skin,id){if(!skin?.wrap)return null;const g=c.g,body=g.children.find(o=>o.isMesh&&o.material?.color),color=body?.material?.color,paint=[],beacons=[];const isPolice=id==='cars/police-car',isTaxi=id==='cars/taxi';
 skin.wrap.traverse(o=>{if(!o.isMesh)return;const finish=m=>{const n=(m.name||'').toLowerCase();if(/window|glass/.test(n)){const v=m.clone();v.transparent=true;v.opacity=.7;v.depthWrite=false;v.color.lerp(new T.Color('#759eaf'),.25);return v}if(/whitelights|bluelights/.test(n)){const v=m.clone();v.emissive?.copy(v.color);v.emissiveIntensity=.12;beacons.push(v);return v}if(color&&!isPolice&&!isTaxi&&!c.kind?.bike&&/^(blue|lightblue|white|red|yellow|green|orange|silver|body|material\.007)$/.test(n)){const v=m.clone();v.color.copy(color);v.roughness=.38;paint.push(v);return v}return m};o.material=Array.isArray(o.material)?o.material.map(finish):finish(o.material)});
 // ModelKit preserves a single driver/hero scene child. Bike riders must be visible,
 // and car occupants remain behind tinted glass instead of being arbitrarily deleted.
 for(const child of g.children){if(child.legs)child.visible=true;else if(child.isMesh&&child.userData.cityVehicleAddon)child.layers.set(0);else if(child.isMesh){child.layers.set(1);child.userData.cityVehiclePrimitive=true}}
 skin.wrap.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(skin.wrap,true),height=box.max.y-box.min.y;c.citySeatY=c.kind?.bike?-.07:Math.min(-.7,height-2.21-(isPolice||isTaxi?.18:.07));for(const child of g.children)if(child.legs)child.position.y=Math.min(child.position.y,c.citySeatY);c.cityPaintMaterials=paint;c.cityBeaconMaterials=beacons;g.userData.cityVehicleMesh=id;styled.add(c);skin.visible(true);return skin}
G.skinVehicle=c=>{if(!c?.g?.parent)return Promise.resolve(null);const g=c.g;if(g.userData.cityVehicleMesh)return Promise.resolve(g.userData.skin);if(pending.has(c))return pending.get(c);const id=modelFor(c),length=c.kind?.bike?2.25:4.35;
 const job=MK.vehicle(g,id,{length}).then(s=>dressVehicle(c,s,id)).catch(()=>null).finally(()=>pending.delete(c));pending.set(c,job);return job};
G.vehiclePaint=(c,col)=>{const color=new T.Color(col);for(const m of c.cityPaintMaterials||[])m.color.copy(color)};
for(const c of [...cars,...cops])G.skinVehicle(c);
G.hooks.push((dt,t)=>{btn.hidden=true;if(!G.playing||!on())return;const p=(G.car?.g||G.ride?.g||G.hero).position;
 if((skinT-=dt)<=0){skinT=.14;for(const c of [...cars,...cops])if(c.g?.parent&&c.g.visible&&!c.sunk&&Math.hypot(c.g.position.x-p.x,c.g.position.z-p.z)<110)G.skinVehicle(c)}
 for(const c of styled){const g=c.g;if(!g.parent){styled.delete(c);continue}if(!g.visible)continue;for(const child of g.children){if(child.legs&&Number.isFinite(c.citySeatY))child.position.y=Math.min(child.position.y,c.citySeatY);if(child.isMesh&&!child.userData.cityVehicleAddon&&!child.userData.cityVehiclePrimitive){child.layers.set(1);child.userData.cityVehiclePrimitive=true}}
  for(const m of c.cityBeaconMaterials||[])m.emissiveIntensity=(c.responding||G.wanted)&&Math.sin(t*12+(m.name==='BlueLights'?Math.PI:0))>0?2.7:.12;
 }
});
