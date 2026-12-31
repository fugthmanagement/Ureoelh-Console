// Offline-first GLB registry and shared neon-New-York material system for Maverick City.
import * as T from './vendor/three.module.js';
import {G} from './city3d.js?v=321';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {clone as cloneSkinned} from './vendor/SkeletonUtils.js';
const loader=new GLTFLoader(),cache=new Map();
export const CITY_PALETTE={night:'#07101F',asphalt:'#182435',concrete:'#526174',concreteLight:'#8795A8',steel:'#26384E',glass:'#153A58',cyan:'#39E8FF',electricBlue:'#397BFF',magenta:'#FF3FAE',violet:'#A56BFF',amber:'#FFC66B',mint:'#4DFFD2',warning:'#FF5B72',foliage:'#246B67'};
export const CITY_ASSETS={city_storefront:'./assets/models/city-kit/low-wide-1.glb',apartment_exterior:'./assets/models/city-kit/large-building-1.glb',sedan:'./assets/models/cars/car.glb',police_cruiser:'./assets/models/cars/police-car.glb',interior_furniture_set:'./assets/models/furniture/couch-08.glb'};
const colorHex=c=>'#'+c.getHexString();
function paletteRole(hex){const c=new T.Color(hex),hsl={h:0,s:0,l:0};c.getHSL(hsl);if(hsl.l<.13)return'architecture-shadow';if(hsl.s<.16)return hsl.l>.62?'concrete-light':'steel-neutral';if(hsl.h>.47&&hsl.h<.58)return'neon-cyan';if(hsl.h>.78||hsl.h<.04)return'neon-magenta';if(hsl.h>.56&&hsl.h<.72)return'neon-blue';if(hsl.h>.08&&hsl.h<.16)return'warm-amber';return'source-color-preserved'}
export function harmonizeCityMaterials(root,{strength=.34,tag='unclassified'}={}){let count=0;root.traverse(o=>{if(!o.isMesh||!o.material)return;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(!m.color)continue;const original=colorHex(m.color),role=paletteRole(original);m.userData={...(m.userData||{}),citySourceColor:original,cityPaletteRole:role,cityAssetTag:tag};if(role==='architecture-shadow'){m.color.lerp(new T.Color(CITY_PALETTE.night),strength*.55)}else if(role==='steel-neutral'){m.color.lerp(new T.Color(CITY_PALETTE.steel),strength)}else if(role==='concrete-light'){m.color.lerp(new T.Color(CITY_PALETTE.concreteLight),strength*.35)}else if(role.startsWith('neon-')&&m.emissive){const glow=role==='neon-cyan'?CITY_PALETTE.cyan:role==='neon-magenta'?CITY_PALETTE.magenta:role==='neon-blue'?CITY_PALETTE.electricBlue:CITY_PALETTE.amber;m.emissive.lerp(new T.Color(glow),.18);m.emissiveIntensity=Math.max(m.emissiveIntensity||0,.16)}if(m.roughness!==undefined)m.roughness=Math.min(1,Math.max(.42,m.roughness));count++}});root.userData={...(root.userData||{}),cityPalette:'maverick-neon-nyc',cityAssetTag:tag,cityMaterialCount:count};return count}
function normalize(root,height){root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=height/Math.max(.001,size.y);root.scale.multiplyScalar(scale);root.position.x-=center.x*scale;root.position.z-=center.z*scale;root.position.y-=box.min.y*scale;root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true;if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.side=T.FrontSide}}});return root}
async function source(key){if(!CITY_ASSETS[key])throw Error('Unknown Maverick City asset: '+key);if(!cache.has(key))cache.set(key,loader.loadAsync(CITY_ASSETS[key]).then(g=>({scene:g.scene,animations:g.animations||[]})).catch(e=>{cache.delete(key);throw e}));return cache.get(key)}
export async function loadCityModel(key,{height,style=true}={}){const item=await source(key),root=cloneSkinned(item.scene);if(style)harmonizeCityMaterials(root,{tag:key});if(Number.isFinite(height))normalize(root,height);return{scene:root,animations:item.animations}}
export async function attachCityModel(key,parent,{height=1.8,position=[0,0,0],rotationY=0,fallback=null}={}){try{const{scene,animations}=await loadCityModel(key,{height});scene.position.set(...position);scene.rotation.y=rotationY;parent.add(scene);return{scene,animations,loaded:true}}catch(error){if(typeof fallback==='function')fallback(error);return{scene:null,animations:[],loaded:false,error}}}
export async function preloadCityModels(keys=Object.keys(CITY_ASSETS)){return Promise.allSettled(keys.map(k=>source(k)))}
export function clearCityModelCache(){cache.clear()}
G.cityModels={load:loadCityModel,attach:attachCityModel,preload:preloadCityModels,assets:CITY_ASSETS,palette:CITY_PALETTE,harmonize:harmonizeCityMaterials};

// Existing user-supplied model pack, cached per GLB. Fit to an explicit world footprint
// with a centered base, so art and collision agree regardless of the original pivot.
// Many supplied local architecture GLBs use color-only materials. Add a real UV material
// map once per source asset; clones share textures and geometry instead of exhausting RAM.
const architectureMaps=new Map();
function architectureTexture(role){if(architectureMaps.has(role))return architectureMaps.get(role);const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const base=role==='glass'?'#b2c4ce':role==='roof'?'#abaaa8':role==='wood'?'#c7b6a0':role==='siding'?'#cfcfca':'#d0ceca';g.fillStyle=base;g.fillRect(0,0,128,128);let seed=191;const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;const im=g.getImageData(0,0,128,128);
 for(let i=0;i<im.data.length;i+=4){const v=(r()-.5)*(role==='glass'?12:28);for(let k=0;k<3;k++)im.data[i+k]+=v}g.putImageData(im,0,0);
 if(role==='glass'){const grad=g.createLinearGradient(0,0,128,128);grad.addColorStop(0,'#eef9ff99');grad.addColorStop(.32,'#e1ebf32f');grad.addColorStop(.33,'#6d8c9e42');grad.addColorStop(.56,'#9fd7e555');grad.addColorStop(1,'#34556666');g.fillStyle=grad;g.fillRect(0,0,128,128);g.strokeStyle='#51697988';g.lineWidth=3;g.strokeRect(2,2,124,124)}
 else if(role==='wood'){g.strokeStyle='#74675466';for(let x=0;x<128;x+=12){g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+1,38,x-3,70,x,128);g.stroke()}}
 else if(role==='siding'||role==='facade'||role==='roof'){g.strokeStyle=role==='facade'?'#89878077':'#77777277';g.lineWidth=role==='facade'?1.5:1;const step=role==='facade'?16:role==='siding'?12:20;for(let y=0;y<128;y+=step){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();if(role!=='siding')for(let x=(Math.floor(y/step)%2)*16;x<128;x+=32){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+step);g.stroke()}}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;architectureMaps.set(role,t);return t}
function projectedUV(geo){if(geo.attributes.uv)return geo;const out=geo.clone(),p=out.attributes.position,n=out.attributes.normal;out.computeBoundingBox();const b=out.boundingBox,d=b.getSize(new T.Vector3()),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=(p.getX(i)-b.min.x)/Math.max(.001,d.x),y=(p.getY(i)-b.min.y)/Math.max(.001,d.y),z=(p.getZ(i)-b.min.z)/Math.max(.001,d.z),nx=Math.abs(n?.getX(i)||0),ny=Math.abs(n?.getY(i)||0),nz=Math.abs(n?.getZ(i)||0);let u,v;if(ny>=nx&&ny>=nz){u=x;v=z}else if(nx>=nz){u=z;v=y}else{u=x;v=y}uv[i*2]=u*3;uv[i*2+1]=v*3}out.setAttribute('uv',new T.BufferAttribute(uv,2));return out}
function textureArchitecture(root,id){if(id.startsWith('trees/')){root.traverse(o=>{if(!o.isMesh||!o.material||!o.geometry.attributes.position)return;const geo=o.geometry.clone(),p=geo.attributes.position,c=new Float32Array(p.count*3);geo.computeBoundingBox();const b=geo.boundingBox,h=Math.max(.001,b.max.y-b.min.y),trunk=new T.Color('#876445'),leaf=new T.Color('#507649');for(let i=0;i<p.count;i++){const y=(p.getY(i)-b.min.y)/h,t=Math.min(1,Math.max(0,(y-.24)/.14)),col=trunk.clone().lerp(leaf,t).multiplyScalar(.87+Math.sin(p.getX(i)*21+p.getZ(i)*37)*.08+y*.11);c.set([col.r,col.g,col.b],i*3)}geo.setAttribute('color',new T.BufferAttribute(c,3));o.geometry=geo;const decorate=m=>{const v=m.clone();v.color.set('#ffffff');v.vertexColors=true;v.needsUpdate=true;return v};o.material=Array.isArray(o.material)?o.material.map(decorate):decorate(o.material)});return root}if(!/^(city-kit|houses)\//.test(id))return root;const house=id.startsWith('houses/');root.traverse(o=>{if(!o.isMesh||!o.material)return;const patch=m=>{if(m.map)return m;const name=(m.name||'').toLowerCase(),role=/window|glass/.test(name)?'glass':/roof/.test(name)?'roof':/door/.test(name)?'wood':house?'siding':/trim|border/.test(name)?'concrete':'facade';const v=m.clone();v.map=architectureTexture(role);v.roughness=role==='glass'?.34:.82;v.userData={...v.userData,cityTextureRole:role};v.needsUpdate=true;return v};o.geometry=projectedUV(o.geometry);o.material=Array.isArray(o.material)?o.material.map(patch):patch(o.material)});return root}
// Descriptors are inexpensive; the asset is fetched/cloned only when its cell is
// considered near and visible. Geometry/materials are shared by source. Detached
// interiors register descriptors but do not issue requests until the door is used.
const propCache=new Map(),lastSourceUse=new Map(),cellBuckets=new Map(),localProps=new Set(),loadedProps=new Set(),pendingProps=new Set();
let propSequence=0,scanClock=0,stats={registered:0,attached:0,pending:0,requests:0,evicted:0};
const at=new T.Vector3(),delta=new T.Vector3(),forward=new T.Vector3();
function topCell(o){for(let n=o;n&&n!==G.scene;n=n.parent)if(Number.isFinite(n.cx+n.cz))return n;return null}
function live(o){let n=o;while(n&&n!==G.scene){if(!n.visible)return false;n=n.parent}return n===G.scene}
function bucket(q){const cell=topCell(q.parent);if(cell){if(!cellBuckets.has(cell))cellBuckets.set(cell,new Set());cellBuckets.get(cell).add(q);q.cell=cell}else localProps.add(q)}
function restoreFallback(q){for(let i=0;i<q.hide.length;i++){const m=q.hide[i];if(!m?.userData)continue;delete m.userData.cityMeshReplaced;m.userData.cityMeshAwaiting=true;if(m.parent&&!m.userData.liveRoomHidden)m.visible=q.prior[i]}}
function detach(q){if(q.holder){q.holder.removeFromParent();q.holder=null;q.displayed=null;loadedProps.delete(q);stats.evicted++;restoreFallback(q)}}
function removeRecord(q){q.dead=true;G.cityFixtures?.unregisterProp?.(q);detach(q);if(q.cell){const a=cellBuckets.get(q.cell);a?.delete(q);if(!a?.size)cellBuckets.delete(q.cell)}else localProps.delete(q);stats.registered--}
export function releaseCityProps(root){const victims=[];for(const q of localProps){for(let p=q.parent;p;p=p.parent)if(p===root){victims.push(q);break}}for(const q of victims)removeRecord(q)}
G.releaseCityProps=releaseCityProps;
// An exterior cell may warm a model while parked invisible. Interior/local
// props still require their genuine live parent, so this never streams rooms.
function liveForWarm(q){let n=q.parent;while(n&&n!==G.scene){if(!n.visible&&!(n===q.cell&&n.userData.cityPrewarm&&n.parent===G.scene))return false;n=n.parent}return n===G.scene}
const nearEnough=(q,cam,mode='display')=>{const outward=q.cell&&G.renderBudget?.exterior?.mode==='outdoor',warm=outward&&mode!=='display';if(q.dead||!(warm?liveForWarm(q):live(q.parent)))return Infinity;
 q.parent.localToWorld(at.fromArray(q.position));const origin=outward?G.renderBudget?.exterior?.focus||cam.position:cam.position;delta.set(at.x-origin.x,at.y-origin.y,at.z-origin.z);const d=Math.hypot(delta.x,delta.z),base=outward?(G.renderBudget?.exterior?.decor||G.renderBudget?.limits?.decor||28):(G.renderBudget?.limits?.decor||28),cap=base+(mode==='retain'?(outward?20:10):mode==='warm'&&outward?10:0);if(Math.abs(delta.y)>20||d>cap)return Infinity;
 const horizontal=Math.hypot(forward.x,forward.z)||1,cos=(delta.x*forward.x+delta.z*forward.z)/(Math.max(.01,d)*horizontal);if(!outward&&mode==='warm'&&d>14&&cos<-.35)return Infinity;if(!outward&&mode==='display'&&d>13&&cos<.20)return Infinity;return d};
function applyDisplay(q,cam){if(!q.holder)return;const outdoor=q.cell&&G.renderBudget?.exterior?.mode==='outdoor',d=outdoor?nearEnough(q,cam):0,show=(outdoor?Number.isFinite(d):live(q.parent))&&!q.hide.some(m=>m?.userData?.liveRoomHidden);if(show===q.displayed)return;q.displayed=show;q.holder.visible=show;
 if(!show){restoreFallback(q);return}for(const m of q.hide){if(!m?.userData)continue;m.visible=false;m.userData.cityMeshReplaced=true;delete m.userData.cityMeshAwaiting}}
function wantedProps(){const cam=G.camera;if(!cam)return[];cam.getWorldDirection(forward);const list=[],add=q=>{const d=nearEnough(q,cam),inside=Number.isFinite(d);if(!inside){const warm=nearEnough(q,cam,'warm');if(Number.isFinite(warm)&&q.cell&&G.renderBudget?.exterior?.mode==='outdoor')list.push([q,warm+45,false]);return}
 const cos=(delta.x*forward.x+delta.z*forward.z)/(Math.max(.01,d)*(Math.hypot(forward.x,forward.z)||1));list.push([q,d+(q.holder?-5:0),true])};
 for(const [cell,records] of cellBuckets){if((!cell.visible&&!cell.userData.cityPrewarm)||!cell.parent||Math.hypot(cell.cx-(G.renderBudget?.exterior?.focus?.x??cam.position.x),cell.cz-(G.renderBudget?.exterior?.focus?.z??cam.position.z))>125)continue;for(const q of records)add(q)}
 for(const q of localProps)add(q);return list.sort((a,b)=>a[1]-b[1]||a[0].serial-b[0].serial)}
async function loadProp(q){pendingProps.add(q);try{const {id,parent,position,size,yaw,hide}=q;
 const path='./assets/models/'+id+'.glb';
 if(!propCache.has(id)){stats.requests++;propCache.set(id,loader.loadAsync(new URL(path,import.meta.url).href).then(g=>{const root=textureArchitecture(g.scene,id);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true);return{root,d:b.getSize(new T.Vector3()),c:b.getCenter(new T.Vector3()),minY:b.min.y}}).catch(e=>{propCache.delete(id);return null}));}
 lastSourceUse.set(id,performance.now());const source=await propCache.get(id);if(!source){q.failedUntil=performance.now()+10000;return null}
 if(q.dead||!Number.isFinite(nearEnough(q,G.camera,'retain')))return null;
 const model=source.root.clone(true),fit=new T.Group(),holder=new T.Group(),{d,c,minY}=source;
 if(!Number.isFinite(d.x+d.y+d.z)||d.x<.001||d.y<.00001||d.z<.001){q.failedUntil=Infinity;return null}
 model.position.sub(new T.Vector3(c.x,minY,c.z));fit.add(model);
 fit.scale.set(size[0]/d.x,size[1]/Math.max(.001,d.y),size[2]/d.z);holder.add(fit);holder.position.set(...position);holder.rotation.y=yaw;
 holder.userData.cityMesh=id;holder.userData.cityLodManaged=true;holder.userData.cityLodFallback=hide;holder.userData.fitFootprint={width:size[0],height:size[1],depth:size[2]};parent.add(holder);q.holder=holder;q.displayed=null;loadedProps.add(q);applyDisplay(q,G.camera);G.cityFixtures?.bindPropVisual?.(q,holder);return holder;
 }finally{pendingProps.delete(q)}
}
export function fitCityProp(id,parent,{position=[0,0,0],size=[1,1,1],yaw=0,hide=[]}={}) {
 if(!parent||size.some(v=>!Number.isFinite(v)||v<=0))return null;
 // Mark fallback geometry so the generic static instancer does not consume it.
 for(const m of hide)if(m?.userData)m.userData.cityMeshAwaiting=true;
 const q={serial:++propSequence,id,parent,position:[...position],size:[...size],yaw,hide:[...hide],prior:hide.map(m=>m.visible),holder:null,dead:false,failedUntil:0};
 bucket(q);stats.registered++;G.cityFixtures?.registerProp?.(q);return q;
}
function streamProps(dt){if(!G.playing)return;const now=performance.now();if(now<scanClock)return;scanClock=now+140;
 const list=wantedProps(),budget=Math.min(G.renderBudget?.ratio<=.75?45:80,G.renderBudget?.limits?.props||80),chosen=list.slice(0,budget),desired=new Set(chosen.map(a=>a[0])),neededVisible=chosen.filter(([q,,visible])=>visible&&!q.holder&&!pendingProps.has(q)&&q.failedUntil<=now);
 let detachBudget=4;for(const q of loadedProps){const d=nearEnough(q,G.camera,'retain');if((!Number.isFinite(d)||(!desired.has(q)&&now-(q.lastSeen||0)>3600))&&detachBudget-->0)detach(q);else applyDisplay(q,G.camera)}
 for(const q of desired)q.lastSeen=now;
 // Real visible requests can reclaim an unused speculative slot at the hard
 // budget. Don't churn retained models merely to warm another distant model.
 const stale=[...loadedProps].filter(q=>!desired.has(q)).sort((a,b)=>Number(a.displayed)-Number(b.displayed)||(a.lastSeen||0)-(b.lastSeen||0));
 while(loadedProps.size+pendingProps.size>budget){const q=stale.shift()||[...loadedProps].sort((a,b)=>Number(a.displayed)-Number(b.displayed)||(a.lastSeen||0)-(b.lastSeen||0))[0];if(!q)break;detach(q)}
 while(neededVisible.length&&loadedProps.size+pendingProps.size>=budget&&stale.length){const q=stale.shift();if(q.holder)detach(q)}
 let loadBudget=1;for(const q of desired){if(loadBudget<=0||pendingProps.size>=(G.renderBudget?.limits?.loads||2)||loadedProps.size+pendingProps.size>=budget)break;if(!q.holder&&!pendingProps.has(q)&&q.failedUntil<=now){loadBudget--;loadProp(q)}}
 // Bound source templates too. Never dispose geometry/material while a loaded
 // clone or pending fetch references it. Shared architecture atlases stay alive.
 const sourceLimit=G.renderBudget?.limits?.sources||24;if(propCache.size>sourceLimit){const used=new Set([...loadedProps,...pendingProps].map(q=>q.id)),eligible=[...propCache.keys()].filter(id=>!used.has(id)).sort((a,b)=>(lastSourceUse.get(a)||0)-(lastSourceUse.get(b)||0));for(const id of eligible){if(propCache.size<=sourceLimit)break;const entry=propCache.get(id);propCache.delete(id);lastSourceUse.delete(id);entry.then(source=>{if(!source)return;const geometries=new Set(),materials=new Set();source.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m)});for(const g of geometries)g.dispose();const shared=new Set(architectureMaps.values()),textures=new Set();for(const m of materials){for(const key of Object.keys(m)){const v=m[key];if(v?.isTexture&&!shared.has(v))textures.add(v)}m.dispose()}for(const t of textures)t.dispose()})}}
 stats.attached=loadedProps.size;stats.pending=pendingProps.size;
}
G.hooks.push(streamProps);
G.cityPropStreaming={tick:streamProps,descriptors(){return [...localProps,...[...cellBuckets.values()].flatMap(a=>[...a])]},get stats(){return{...stats,sourceAssets:propCache.size,attached:loadedProps.size,pending:pendingProps.size,cellCount:cellBuckets.size,displayed:[...loadedProps].filter(q=>q.displayed).length,prewarmed:[...loadedProps].filter(q=>!q.displayed).length}}};

G.fitCityProp=fitCityProp;
