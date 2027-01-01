// GLB weapon pack bridge. Procedural weapons remain as a safe offline fallback.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
const FILES=[
 ['pistol.glb','pistol-2.glb','pistol-3.glb','pistol-4.glb','revolver.glb','revolver-2.glb','revolver-3.glb'],
 ['assault-rifle.glb','assault-rifle-2.glb','assault-rifle-3.glb','bullpup.glb'],
 [], // No LMG GLBs exist in the committed pack; keep the purpose-built procedural LMG instead of mislabeling an assault rifle.
 ['sniper-rifle.glb','sniper-rifle-2.glb','sniper-rifle-3.glb','sniper-rifle-4.glb'],
 ['submachine-gun.glb','submachine-gun-2.glb'],
 ['shotgun.glb','shotgun-2.glb','shotgun-sawed-off.glb','shotgun-short-stock.glb']
];
const VARIANT={
 p9:0,talon:1,wasp:3,judge:4,whisper:2,
 ar1:0,k47:1,carbine:2,bullpup:3,marks:0,hush:2,
 mk60:0,saw:1,anvil:2,bolt:0,amr:1,semi:2,ghost:3,
 smg5:0,mp:1,p90:0,vector:1,uzi:0,pump:0,auto:1,double:2,slug:3
};
export function weaponAssetPath(index,variant){
 const list=FILES[index]||FILES[1];if(!list.length)return null;
 // New fictional designs and every unavailable matching pack model keep their distinct procedural shape.
 if(variant&&!Object.prototype.hasOwnProperty.call(VARIANT,variant))return null;const pick=Number.isInteger(VARIANT[variant])?VARIANT[variant]:0;
 return './assets/models/guns/'+list[pick%list.length];
}
export async function loadWeaponAsset(index,variant){
 try{if(localStorage.getItem('vsModels')==='art')throw new Error('original art selected')}catch(e){if(e.message==='original art selected')throw e}
 const path=weaponAssetPath(index,variant);if(!path)throw new Error('No matching GLB in committed pack for weapon class '+index+'; retain procedural weapon.');
 if(!cache.has(path))cache.set(path,loader.loadAsync(path).then(g=>g.scene).catch(e=>{cache.delete(path);throw e}));
 const source=await cache.get(path),root=source.clone(true),bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const length=Math.max(size.x,size.y,size.z,.001);root.scale.setScalar(.78/length);root.rotation.y=Math.PI/2;
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){m.side=T.FrontSide;m.needsUpdate=true}}}});
 root.userData={...(root.userData||{}),vectorWeaponAsset:path,vectorWeaponLength:.78};return root;
}
export function clearWeaponAssetCache(){cache.clear()}
