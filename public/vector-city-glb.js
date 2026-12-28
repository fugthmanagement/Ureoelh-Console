// Static GLB dressing for urban arenas. Traffic props are scenery: no per-frame AI or physics.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
const CARS=['./assets/models/cars/car.glb','./assets/models/cars/sports-car.glb','./assets/models/cars/suv.glb','./assets/models/cars/police-car.glb','./assets/models/cars/taxi.glb','./assets/models/cars/car-2.glb','./assets/models/cars/sports-car-2.glb'];
function source(path){if(!cache.has(path))cache.set(path,loader.loadAsync(path).then(g=>g.scene).catch(e=>{cache.delete(path);throw e}));return cache.get(path)}
function cloneCar(source,x,z,rotation=0){const root=source.clone(true),bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const length=Math.max(.001,size.z),scale=4.2/length;root.scale.setScalar(scale);root.position.set(x-center.x*scale,-bounds.min.y*scale,z-center.z*scale);root.rotation.y=rotation;root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material])){m.side=T.FrontSide;m.roughness=Math.max(.55,m.roughness??.8)}}}});root.userData.staticCityVehicle=true;return root}
export async function attachCityTraffic(scene,mapObjects=[]){
 const buildId=scene.userData.vectorBuildId;const urban=mapObjects.filter(o=>o.type==='vehicle');
 if(!urban.length)return 0;
 let loaded=0;
 await Promise.allSettled(urban.map(async(o,i)=>{const path=CARS[i%CARS.length],base=await source(path);if(scene.userData.vectorBuildId!==buildId)return;const root=cloneCar(base,o.x,o.z,(o.rotation||0));scene.add(root);o.modelLoaded=true;loaded++}));
 return loaded;
}
export function clearCityTrafficCache(){cache.clear()}
