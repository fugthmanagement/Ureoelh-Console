// Presentation-only bridge to the console's existing fictional game props.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {WEAPON_PROFILES} from './city-weapon-catalog.js?v=316';
const loader=new GLTFLoader(),cache=new Map();
export const CITY_WEAPON_ART={
 Pistol:['guns/pistol.glb',.70],Revolver:['guns/revolver-2.glb',.79],
 Uzi:['guns/submachine-gun-2.glb',1.00],SMG:['guns/submachine-gun.glb',1.15],
 Shotgun:['guns/shotgun.glb',1.52],Carbine:['guns/assault-rifle.glb',1.48]
};
// Where the hand closes on each prop: distance from the rear (fraction of length) and height (fraction from the bottom).
export const CITY_GRIP={Pistol:[.2,.34],Revolver:[.17,.34],Uzi:[.42,.3],SMG:[.4,.38],Shotgun:[.36,.42],Carbine:[.38,.42]};
for(const [id,p] of Object.entries(WEAPON_PROFILES)){if(CITY_WEAPON_ART[id])continue;CITY_WEAPON_ART[id]=[p.asset,p.category==='Sniper'?1.65:p.category==='LMG'?1.48:CITY_WEAPON_ART[p.art][1]];CITY_GRIP[id]=CITY_GRIP[p.art]}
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
  const [back,up]=CITY_GRIP[name];scene.position.y+=size.y*scale*(1-up);scene.position.z-=size.z*scale*(.5-back);
  // Anchor the visible fictional prop at the rig's hand in either camera mode.
  if(!firstPerson)prop.rotation.set(-Math.PI/2,0,Math.PI);
  const fallback=host.children.filter(o=>!keep.includes(o));for(const o of fallback)o.visible=false;
  prop.name='console-art:'+name;host.add(prop);host.userData.cityAsset=entry[0];return true;
 }catch(e){host.userData.cityAssetError=String(e);return false}
}
