// A single local honeybee colony: one visible hive attached to an existing
// terrain tree, twenty-four-millimetre flying bees, and a shared positional
// sound source. Draws are instanced and all geometry is shared across updates.
import * as T from './vendor/three.module.js';
import {features,tileAt} from './city-county-terrain-core.js?v=316';
import {BEE_COUNT,BEE_LENGTH} from './city-wildlife-core.js?v=316';
const bulb=new T.SphereGeometry(1,8,6),wing=new T.SphereGeometry(1,5,3),entry=new T.SphereGeometry(1,8,5);
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.9}),wax=mat('#c99b46'),ridge=mat('#ac8134'),dark=mat('#34250c'),yellow=mat('#d8ac2e'),air=new T.MeshStandardMaterial({color:'#bfced2',roughness:.45,transparent:true,opacity:.72,depthWrite:false});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dummy=new T.Object3D(),v=new T.Vector3();
function shape(p,geo,material,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m}
export function createWildlifeHive(G,biome){
 let colony=null,save=null;
 const center=()=> (G.car?.g||G.ride?.g||G.hero).position;
 function remove(){if(!colony)return;colony.group.removeFromParent();for(const m of colony.swarm)m.dispose?.();colony=null}
 function make(a){
  const g=new T.Group();g.name='Honeybee hive · natural scale';g.userData.cityHive=true;g.position.set(a.x+.43*a.scale,a.y+1.9*a.scale,a.z+.10*a.scale);
  shape(g,bulb,wax,0,0,0,.14,.21,.14);
  for(let i=0;i<5;i++){const r=.105*(1-.055*Math.abs(i-2));shape(g,bulb,i%2?ridge:wax,0,-.13+i*.063,0,r*1.34,.037,r*1.34)}
  shape(g,entry,dark,.012,-.107,.114,.035,.025,.018);
  const bodies=new T.InstancedMesh(bulb,yellow,BEE_COUNT),bands=new T.InstancedMesh(bulb,dark,BEE_COUNT*2),wings=new T.InstancedMesh(wing,air,BEE_COUNT*2);bodies.name='Honeybees · 23 mm';bands.name='Bee stripes';wings.name='Bee wings';
  for(const mesh of [bodies,bands,wings]){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(mesh)}
  G.scene.add(g);colony={id:a.id,group:g,swarm:[bodies,bands,wings]};flight(0);return colony
 }
 const find=p=>{
  const tiles=new Map();for(const dx of [-45,0,45])for(const dz of [-45,0,45]){const t=tileAt(p.x+dx,p.z+dz);if(t)tiles.set(t.id,t)}
  const options=[];for(const tile of tiles.values())for(const a of features(tile)){
   if(a.type!=='tree'||a.scale<.8||gap(a,p)>35||!['forest','grassland','wetland','county-town'].includes(biome(a.x,a.z)))continue;
   // Stable rare natural colonies, never generated on bare road or indoors.
   if(Math.abs(Math.sin(a.x*.041+a.z*.069))<.40)options.push(a)
  }
  options.sort((a,b)=>gap(a,p)-gap(b,p));return options[0]
 };
 function refresh(sealed=false){
  const p=center();if(save!==G.s){save=G.s;remove()}
  if(sealed){if(colony)colony.group.visible=false;return}
  if(colony&&gap(colony.group.position,p)>42)remove();
  if(!colony){const target=find(p);if(target)make(target)}
  if(colony)colony.group.visible=true
 }
 function set(m,i,x,y,z,yaw,sx,sy,sz,roll=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,roll);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
 }
 function flight(t){
  if(!colony?.group.visible)return;
  const [body,bands,wings]=colony.swarm,L=BEE_LENGTH;
  for(let i=0;i<BEE_COUNT;i++){
   const phase=(t*(1.7+i*.09)+i*2.399),radius=.23+(i%4)*.12+Math.sin(t*1.35+i)*.10;
   const x=Math.sin(phase)*radius,z=Math.cos(phase)*radius,y=Math.sin(phase*.81+i)*.22+.04,yaw=Math.atan2(Math.cos(phase),-Math.sin(phase));
   set(body,i,x,y,z,yaw,L*.24,L*.20,L*.51);
   for(const [j,off] of [-.004,.004].entries()){
    v.set(0,0,off).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw);set(bands,i*2+j,x+v.x,y,z+v.z,yaw,L*.245,L*.203,L*.105);
   }
   for(const [j,sign] of [-1,1].entries()){
    v.set(sign*L*.43,L*.17,0).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw);
    set(wings,i*2+j,x+v.x,y+v.y,z+v.z,yaw,L*.46,L*.05,L*.25,Math.sin(t*110+i)*.8*sign)
   }
  }
  for(const mesh of colony.swarm)mesh.instanceMatrix.needsUpdate=true
 }
 return {refresh,flight,get colony(){return colony},get buzzSource(){const p=center();return colony?.group.visible&&gap(colony.group.position,p)<11?colony.group.position:null}}
}
