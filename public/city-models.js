// Offline-first GLB registry for Maverick City. Missing files always resolve to a caller-supplied primitive fallback.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
export const CITY_ASSETS={
 mael_player:'./assets/models/characters/mael_player.glb',
 pedestrian_male:'./assets/models/characters/pedestrian_male.glb',
 pedestrian_female:'./assets/models/characters/pedestrian_female.glb',
 police_officer:'./assets/models/characters/police_officer.glb',
 city_storefront:'./assets/models/city/storefront.glb',
 apartment_exterior:'./assets/models/city/apartment_exterior.glb',
 sedan:'./assets/models/vehicles/sedan.glb',
 police_cruiser:'./assets/models/vehicles/police_cruiser.glb',
 interior_furniture_set:'./assets/models/interiors/furniture_set.glb'
};
function normalize(root,height=1.8){root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());const h=Math.max(.001,size.y),scale=height/h;root.scale.multiplyScalar(scale);root.position.x-=center.x*scale;root.position.z-=center.z*scale;root.position.y-=box.min.y*scale;root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true;if(o.material){o.material.side=T.FrontSide}}});return root}
async function source(key){if(!CITY_ASSETS[key])throw Error('Unknown Maverick City asset: '+key);if(!cache.has(key))cache.set(key,loader.loadAsync(CITY_ASSETS[key]).then(g=>({scene:normalize(g.scene.clone(true),key.includes('character')||key.includes('pedestrian')||key==='mael_player'?1.8:undefined),animations:g.animations||[]})).catch(e=>{cache.delete(key);throw e}));return cache.get(key)}
export async function loadCityModel(key,{height=1.8}={}){const item=await source(key),root=item.scene.clone(true);if(Number.isFinite(height)&&height!==1.8)normalize(root,height);return {scene:root,animations:item.animations}}
export async function attachCityModel(key,parent,{height=1.8,position=[0,0,0],rotationY=0,fallback=null}={}){try{const {scene,animations}=await loadCityModel(key,{height});scene.position.set(...position);scene.rotation.y=rotationY;parent.add(scene);return {scene,animations,loaded:true}}catch(error){if(typeof fallback==='function')fallback(error);return {scene:null,animations:[],loaded:false,error}}}
export async function preloadCityModels(keys=Object.keys(CITY_ASSETS)){return Promise.allSettled(keys.map(k=>source(k)))}
export function clearCityModelCache(){cache.clear()}
