// Presentation-only bridge to the console's existing fictional game props.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
export const CITY_WEAPON_ART={
 Pistol:['guns/pistol.glb',.70],Revolver:['guns/revolver-2.glb',.79],
 Uzi:['guns/submachine-gun-2.glb',1.00],SMG:['guns/submachine-gun.glb',1.15],
 Shotgun:['guns/shotgun.glb',1.52],Carbine:['guns/assault-rifle.glb',1.48]
};
function load(name){
 const [file]=CITY_WEAPON_ART[name],path='./assets/models/'+file;
 if(!cache.has(path))cache.set(path,loader.loadAsync(new URL(path,import.meta.url).href).then(x=>x.scene).catch(e=>{cache.delete(path);throw e}));
 return cache.get(path);
}
export async function replaceCityWeaponArt(host,name,{firstPerson=false,keep=[]}={}){
 const entry=CITY_WEAPON_ART[name];if(!entry)return false;
 try{
  const scene=(await load(name)).clone(true),prop=new T.Group();scene.rotation.y=Math.PI/2;prop.add(scene);
  const box=new T.Box3().setFromObject(prop),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  if(!Number.isFinite(size.z)||size.z<.001)throw Error('Empty game asset');
  const scale=entry[1]/size.z;scene.scale.multiplyScalar(scale);scene.position.set(-center.x*scale,-box.max.y*scale, -center.z*scale);
  if(firstPerson)prop.position.set(0,.085,-.38);else{prop.rotation.x=-Math.PI/2;prop.position.set(0,-entry[1]*.24,0)}
  const fallback=host.children.filter(o=>!keep.includes(o));for(const o of fallback)o.visible=false;
  prop.name='console-art:'+name;host.add(prop);host.userData.cityAsset=entry[0];return true;
 }catch(e){host.userData.cityAssetError=String(e);return false}
}
