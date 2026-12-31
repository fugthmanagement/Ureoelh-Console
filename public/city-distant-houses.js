// One cheap, strictly visual silhouette pass for registered residential lots
// which have not yet attached their real facade. No actors, collision, paths,
// room loading or model requests. Never draw on top of the detailed house.
import * as T from './vendor/three.module.js';
import {headingCos} from './city-lod-core.js?v=316';
const CAP=96,roofGeo=(()=>{const g=new T.BufferGeometry(),v=new Float32Array([-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5]);g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);g.computeVertexNormals();return g})();
export function installDistantHouses(G){
 const root=new T.Group();root.name='Distant residential silhouettes';root.userData.cityVisualOnly=true;const material=new T.MeshLambertMaterial({color:'#fff'}),body=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,CAP),roof=new T.InstancedMesh(roofGeo,material,CAP),dummy=new T.Object3D(),col=new T.Color();root.add(body,roof);
 for(const o of [body,roof]){o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.count=0;o.castShadow=o.receiveShadow=false;o.userData.cityVisualOnly=true}
 let ids=[],last=null,key='',registered=0,tierCap=CAP;
 function clear(){body.count=roof.count=0;if(root.parent)root.removeFromParent();ids=[];last=null;key=''}
 function update({camera=G.camera,heading,mode,draw,pressure=0}={}){
  const lots=G.countyTowns?.residentialLots;if(mode!=='outdoor'||!G.playing||!lots?.length||!draw){if(root.parent||last)clear();return}
  const attached=new Set(G.countyTowns.renderedHouseIds?.()||[]),k=[...attached].sort().join('|'),now=performance.now(),p=camera.position,dir=heading||camera.getWorldDirection(new T.Vector3()),cap=pressure>=2?48:CAP;registered=lots.length;tierCap=cap;
  if(last&&k===key&&last.draw===draw&&last.cap===cap&&now-last.time<240&&Math.hypot(p.x-last.x,p.z-last.z)<8&&Math.hypot(dir.x-last.dx,dir.z-last.dz)<.32)return;
  const wanted=[];for(const b of lots){if(attached.has(b.id)||!Number.isFinite(b.x+b.z+b.w+b.d+b.h))continue;const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);if(d>draw||d<7||d>45&&headingCos(dx,dz,dir)<-.15)continue;wanted.push({b,d})}
  wanted.sort((a,b)=>a.d-b.d||a.b.id.localeCompare(b.b.id));wanted.length=Math.min(wanted.length,cap);ids=wanted.map(q=>q.b.id);
  for(let i=0;i<wanted.length;i++){const b=wanted[i].b,roofHeight=b.houseStyle%3===1?.78:.48,h=Math.max(2,b.h-roofHeight),base=Number.isFinite(b.padY)?b.padY:0;dummy.position.set(b.x,base+h*.5,b.z);dummy.scale.set(b.w,h,b.d);dummy.rotation.set(0,0,0);dummy.updateMatrix();body.setMatrixAt(i,dummy.matrix);col.set(b.color||'#afad9f');body.setColorAt(i,col);
   dummy.position.y=base+h;dummy.scale.set(b.w+.38,roofHeight,b.d+.38);dummy.updateMatrix();roof.setMatrixAt(i,dummy.matrix);roof.setColorAt(i,col.set('#625e53'))}
  body.count=roof.count=wanted.length;for(const o of [body,roof]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;if(o.count)o.computeBoundingSphere()}
  if(wanted.length&&!root.parent)G.scene.add(root);else if(!wanted.length&&root.parent)root.removeFromParent();last={x:p.x,z:p.z,dx:dir.x,dz:dir.z,draw,cap,time:now};key=k;
 }
 return {update,clear,stats:()=>({registered,count:ids.length,ids:[...ids],cap:tierCap,drawCalls:root.parent?2:0,sceneAttached:root.parent===G.scene})}
}
