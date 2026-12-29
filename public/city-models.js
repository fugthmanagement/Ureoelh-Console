// Offline-first GLB registry and shared neon-New-York material system for Maverick City.
import * as T from './vendor/three.module.js';
import {G} from './city3d.js?v=22';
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
const propCache=new Map();
export async function fitCityProp(id,parent,{position=[0,0,0],size=[1,1,1],yaw=0,hide=[]}={}) {
 if(!parent||size.some(v=>!Number.isFinite(v)||v<=0))return null;
 for(const m of hide)if(m?.userData)m.userData.cityMeshAwaiting=true;
 const path='./assets/models/'+id+'.glb';
 if(!propCache.has(id))propCache.set(id,loader.loadAsync(new URL(path,import.meta.url).href).then(g=>g.scene).catch(e=>{propCache.delete(id);return null}));
 const source=await propCache.get(id);if(!source)return null;
 const model=source.clone(true),fit=new T.Group(),holder=new T.Group();model.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(model,true),d=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 if(!Number.isFinite(d.x+d.y+d.z)||d.x<.001||d.y<.00001||d.z<.001)return null;
 model.position.sub(new T.Vector3(c.x,b.min.y,c.z));fit.add(model);
 fit.scale.set(size[0]/d.x,size[1]/Math.max(.001,d.y),size[2]/d.z);holder.add(fit);holder.position.set(...position);holder.rotation.y=yaw;
 holder.userData.cityMesh=id;holder.userData.cityLodFallback=hide;holder.userData.fitFootprint={width:size[0],height:size[1],depth:size[2]};parent.add(holder);for(const m of hide){m.visible=false;m.userData.cityMeshReplaced=true;delete m.userData.cityMeshAwaiting;}return holder;
}
G.fitCityProp=fitCityProp;
