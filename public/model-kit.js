// Engine-level 3D model skins for any game. The game keeps its own simple "rig" (position, rotation, rules);
// a model is only drawn over it. Turn every model off with ModelKit.set(false) and the original look returns.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {clone} from './vendor/SkeletonUtils.js';
const KEY='ureoelh-models',loader=new GLTFLoader(),cache=new Map(),url=id=>new URL(`./assets/models/${id}.glb`,import.meta.url).href;
/* swap a skin by editing these names; see assets/models/index.json for every model */
export const SKINS={hero:['men/casual-character'],people:['men/business-man','men/casual-character','men/hoodie-character','men/punk','men/worker','men/beach-character','men/farmer'],police:['men/swat'],zombie:['post/zombie','post/zombie-2'],
 cars:['cars/car','cars/car-2','cars/suv','cars/taxi','cars/sports-car','cars/sports-car-2'],sports:['cars/sports-car','cars/sports-car-2'],policeCar:['cars/police-car']};
export const on=()=>localStorage.getItem(KEY)!=='off';
export const set=v=>localStorage.setItem(KEY,v?'on':'off');
export function load(id){if(!cache.has(id))cache.set(id,loader.loadAsync(url(id)).catch(e=>{console.warn('model missing',id);return null}));return cache.get(id)}
const primitives=rig=>[...rig.children.filter(c=>c.isMesh),...[...(rig.legs||[]),...(rig.arms||[])].map(j=>j.children[0]).filter(Boolean)];
const show=(list,v)=>{for(const o of list)o.traverse(m=>m.layers.set(v?0:1))};
function fit(root,size,axis){root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true),d=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),k=size/Math.max(.001,axis==='y'?d.y:Math.max(d.x,d.z));
 const hold=new T.Group(),wrap=new T.Group();root.position.set(-c.x,-b.min.y,-c.z);hold.add(root);hold.scale.setScalar(k);wrap.add(hold);return {wrap,hold,d}}
/* a skinned character that follows a rig and picks its own animation from what the rig is doing */
export async function character(rig,id,{height=2.2,hide=null,yaw=0}={}){const g=await load(id);if(!g||rig.userData.skin)return rig.userData.skin;const root=clone(g.scene);root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;/* packs ship with a weapon in hand; the game draws its own */if(/^(WoodenBat|Axe|Knife|Pistol)/i.test(o.name))o.visible=false});
 const {wrap,hold}=fit(root,height,'y');hold.rotation.y=yaw;const parts=()=>hide?hide():primitives(rig),mixer=new T.AnimationMixer(root),clips={};for(const a of g.animations)clips[a.name.split('|').pop()]??=a;
 let now='',active=null,px=rig.position.x,pz=rig.position.z,speed=0,shown=true;
 const play=name=>{const clip=clips[name]||clips.Idle;if(!clip||name===now)return;now=name;const next=mixer.clipAction(clip).reset();next.setLoop(name==='Death'?T.LoopOnce:T.LoopRepeat);next.clampWhenFinished=true;next.play();if(active)next.crossFadeFrom(active,.18,false);active=next};
 rig.add(wrap);show(parts(),false);
 const skin={id,wrap,visible(v){if(v===shown)return;shown=v;wrap.visible=v;show(parts(),!v)},
  update(dt){const d=Math.hypot(rig.position.x-px,rig.position.z-pz);px=rig.position.x;pz=rig.position.z;speed+=((d<4?d/Math.max(dt,.001):0)-speed)*Math.min(1,dt*10);if(!shown)return;
   const down=Math.abs(rig.rotation.x)>1,arm=rig.arms?.[1]?.rotation.x||0,gun=arm<-1&&arm>-1.9;wrap.rotation.x=down?-rig.rotation.x:0;wrap.position.y=down?-rig.position.y:0;
   if(!clips.Punch&&clips.Punch_Left)clips.Punch=clips.Punch_Left;if(!clips.Walk_Gun&&clips.Walk)clips.Walk_Gun=clips.Walk;
   /* a game can force a clip or lean the body (swimming) without touching its rig */
   if(rig.userData.pitch){wrap.rotation.x=rig.userData.pitch;wrap.position.y=.9}play(rig.userData.anim||(down?'Death':speed>4.5?(gun&&clips.Run_Gun?'Run_Gun':'Run'):speed>.4?(gun&&clips.Walk_Gun?'Walk_Gun':'Walk'):arm<=-1.9&&clips.Punch?'Punch':gun&&clips.Idle_Gun?'Idle_Gun':'Idle'));mixer.update(dt)}};
 rig.userData.skin=skin;return skin}
/* a car body drawn over a box car; front wheels decide which way it faces */
export async function vehicle(group,id,{length=4.4}={}){const g=await load(id);if(!g||group.userData.skin)return group.userData.skin;const root=g.scene.clone(true);root.updateMatrixWorld(true);
 const all=new T.Box3().setFromObject(root),c=all.getCenter(new T.Vector3()),size=all.getSize(new T.Vector3()),front=new T.Vector3();let n=0;root.traverse(o=>{if(/front/i.test(o.name)){front.add(new T.Box3().setFromObject(o).getCenter(new T.Vector3()));n++}});
 const {wrap,hold}=fit(root,length,'z');if(n){front.divideScalar(n).sub(c);hold.rotation.y=-Math.atan2(front.x,front.z)}else if(id==='city/moto')hold.rotation.y=Math.PI;else if(size.x>size.z)hold.rotation.y=Math.PI/2;
 const boxes=group.children.filter(o=>o.isMesh);group.add(wrap);show(boxes,false);let shown=true;
 const skin={id,wrap,visible(v){if(v===shown)return;shown=v;wrap.visible=v;show(boxes,!v)}};group.userData.skin=skin;return skin}
export const pick=(role,seed)=>SKINS[role][Math.abs(seed|0)%SKINS[role].length];
