// Static GLB dressing for urban arenas. Traffic props are scenery: no per-frame AI or physics.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
const CARS=['./assets/models/cars/car.glb','./assets/models/cars/sports-car.glb','./assets/models/cars/suv.glb','./assets/models/cars/police-car.glb','./assets/models/cars/taxi.glb','./assets/models/cars/car-2.glb','./assets/models/cars/sports-car-2.glb'];
function source(path){if(!cache.has(path))cache.set(path,loader.loadAsync(path).then(g=>g.scene).catch(e=>{cache.delete(path);throw e}));return cache.get(path)}
function cloneCar(source,x,z,rotation=0){const root=source.clone(true),bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const length=Math.max(.001,size.z),scale=4.2/length;root.scale.setScalar(scale);root.position.set(x-center.x*scale,-bounds.min.y*scale,z-center.z*scale);root.rotation.y=rotation;root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material])){m.side=T.FrontSide;m.roughness=Math.max(.55,m.roughness??.8)}}}});root.updateMatrixWorld(true);const world=new T.Box3().setFromObject(root),mid=world.getCenter(new T.Vector3());root.userData.staticCityVehicle=true;root.userData.vectorStatic={x:mid.x,z:mid.z,r:world.getSize(new T.Vector3()).length()/2};return root}
export async function attachCityTraffic(scene,mapObjects=[]){
 const buildId=scene.userData.vectorBuildId;// Only deliberately static dressing may be cloned; vehicle map tags also represent
 // driveable jeeps and already-rendered primitive cars. Cloning those left ghost cars behind.
 const urban=mapObjects.filter(o=>o.type==='vehicle'&&o.staticPacked===true);
 if(!urban.length)return 0;
 let loaded=0;
 await Promise.allSettled(urban.map(async(o,i)=>{const path=CARS[i%CARS.length],base=await source(path);if(scene.userData.vectorBuildId!==buildId)return;const root=cloneCar(base,o.x,o.z,(o.rotation||0));scene.add(root);o.modelLoaded=true;loaded++}));
 return loaded;
}
export function clearCityTrafficCache(){cache.clear()}

// Street dressing from the post-apocalypse pack. Scenery only, placed on kerbs so lanes stay open.
const P='./assets/models/post/';
export async function attachCityProps(scene,L){
 const build=scene.userData.vectorBuildId,list=[],add=(file,height,x,z,ry=0)=>list.push({file,height,x,z,ry});
 const side=L*.48;
 for(let x=-L+6,i=0;x<=L-6;x+=13,i++){const s=i%2?1:-1;
  add('street-light.glb',5.2,x,s*9.2,s>0?Math.PI:0);add(i%3?'traffic-cone.glb':'traffic-cone-2.glb',.7,x+4,-s*7.6);add('traffic-cone.glb',.7,x+5.2,-s*7.2);
  add(['fire-hydrant.glb','trash-bags.glb','barrel.glb','pallet.glb','wheels-stack.glb','trash-bag.glb'][i%6],[.9,.8,1.1,.25,1,.6][i%6],x+7,s*(side-5),i);
  if(i%3===0){add('traffic-barrier.glb',1,x+2,s*(side+5.4));add('plastic-barrier.glb',1,x+9,-s*(side+5.4))}}
 for(const sx of[-1,1])for(const sz of[-1,1]){add('traffic-light.glb',4.6,sx*10,sz*10,sx>0?-Math.PI/2:Math.PI/2);add('cinder-block.glb',.3,sx*13,sz*8.4,sx)}
 add('water-tower.glb',14,-L+4,-L+4);add('container-red.glb',2.8,L-6,side+10);add('container-green.glb',2.8,-L+6,-side-10,Math.PI/2);add('damaged-couch.glb',.9,12,side-5,2);add('town-sign.glb',2.6,-L+8,8.8,Math.PI/2);
 await Promise.allSettled(list.map(async o=>{const base=await source(P+o.file);if(scene.userData.vectorBuildId!==build)return;const m=base.clone(true),b=new T.Box3().setFromObject(m),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),k=o.height/Math.max(.001,size.y),g=new T.Group();m.position.set(m.position.x-c.x,m.position.y-b.min.y,m.position.z-c.z);g.add(m);g.scale.setScalar(k);g.position.set(o.x,0,o.z);g.rotation.y=o.ry;g.updateMatrixWorld(true);const wb=new T.Box3().setFromObject(g),mid=wb.getCenter(new T.Vector3());g.userData.vectorStatic={x:mid.x,z:mid.z,r:wb.getSize(new T.Vector3()).length()/2};scene.add(g)}));
 return list.length}
