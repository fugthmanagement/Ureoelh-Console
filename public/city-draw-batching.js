// Frame-local instancing for ordinary solid-color meshes. No entity or collision
// graph is altered: source meshes are masked only during the main camera draw.
import * as T from './vendor/three.module.js';
const unit=new T.BoxGeometry(1,1,1,1,1,1),MAX=4096;
const frustum=new T.Frustum(),projection=new T.Matrix4(),matrix=new T.Matrix4(),size=new T.Vector3(),center=new T.Vector3(),sphere=new T.Sphere(),shapeCache=new WeakMap();
function articulated(m){for(let o=m;o;o=o.parent){if(o.h7||o.userData?.h7ViewArms)return true}return false}
function eligible(m){
 const a=m.material,g=m.geometry;
 return m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&!m.children.length&&g?.attributes?.position&&!g.morphAttributes?.position?.length&&!Array.isArray(a)&&a?.color&&!a.transparent&&a.opacity===1&&!a.alphaTest&&!a.alphaHash&&!a.vertexColors&&!a.wireframe&&!a.map&&!a.lightMap&&!a.aoMap&&!a.normalMap&&!a.bumpMap&&!a.displacementMap&&!a.roughnessMap&&!a.metalnessMap&&!a.emissiveMap&&!a.envMap&&!a.alphaMap&&!a.clippingPlanes?.length&&!a.polygonOffset&&a.depthTest&&a.depthWrite&&a.side===T.FrontSide&&a.blending===T.NormalBlending&&a.colorWrite&&a.visible&&a.toneMapped&&(!a.emissive||a.emissive.getHex()===0)&&(a.isMeshStandardMaterial||a.isMeshLambertMaterial||a.isMeshBasicMaterial)&&m.renderOrder===0&&m.layers.mask===1&&m.onBeforeRender===T.Object3D.prototype.onBeforeRender;
}
function shape(g){
 if(shapeCache.has(g))return shapeCache.get(g);
 let r={geometry:g,scale:null};
 if(g.type==='BoxGeometry'){const p=g.parameters;if(p&&p.widthSegments===1&&p.heightSegments===1&&p.depthSegments===1){g.computeBoundingBox();const b=g.boundingBox;b.getSize(size);b.getCenter(center);if(size.x>0&&size.y>0&&size.z>0&&center.lengthSq()<1e-10&&Math.abs(size.x-p.width)<1e-5&&Math.abs(size.y-p.height)<1e-5&&Math.abs(size.z-p.depth)<1e-5)r={geometry:unit,scale:size.clone()}}}
 shapeCache.set(g,r);return r;
}
export function installDrawBatching(G){
 const groups=new Map(),lists=new Map(),masked=[],active=[];
 const mats=new Map();let stats={batched:0,batches:0,culled:0},frame=0;
 function build(g,basic,fog){
  const k=g.uuid+':'+basic+':'+fog;let q=groups.get(k);if(!q){const key=basic+':'+fog;let mat=mats.get(key);if(!mat){mat=basic?new T.MeshBasicMaterial({color:0xffffff,fog}):new T.MeshLambertMaterial({color:0xffffff,fog});mats.set(key,mat)}q={g,mat,meshes:[],last:frame};groups.set(k,q)}q.last=frame;return q;
 }
 function begin(camera){
  stats={batched:0,batches:0,culled:0};frame++;if(frame%120===0)for(const [key,q] of groups){if(frame-q.last>240){for(const b of q.meshes)b?.dispose();groups.delete(key)}}lists.clear();active.length=0;masked.length=0;
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  G.scene.traverseVisible(m=>{
   // Never flatten a live articulated rig into transient color batches. Its authored
   // materials, per-part visibility and pose hierarchy must survive every camera pass.
   if(!eligible(m)||articulated(m))return;
   const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
   sphere.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
   if(m.frustumCulled&&!frustum.intersectsSphere(sphere)){m.visible=false;masked.push(m);stats.culled++;return}
   if(m.matrixWorld.determinant()<=0)return;
   const q=shape(g),batch=build(q.geometry,!!m.material.isMeshBasicMaterial,m.material.fog!==false);
   let list=lists.get(batch);if(!list){list=[];lists.set(batch,list)}list.push({m,q});
  });
  for(const [q,list] of lists){
   if(list.length<3)continue;
   for(let i=0;i<list.length;i+=MAX){
    const count=Math.min(MAX,list.length-i),j=Math.floor(i/MAX);let batch=q.meshes[j];
    if(!batch){let capacity=Math.min(MAX,Math.max(16,2**Math.ceil(Math.log2(count))));batch=new T.InstancedMesh(q.g,q.mat,capacity);batch.name='Maverick solid-color render batch';batch.userData.cityVisualOnly=true;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);q.meshes[j]=batch}
    else if(batch.instanceMatrix.count<count){batch.dispose();batch=new T.InstancedMesh(q.g,q.mat,Math.min(MAX,2**Math.ceil(Math.log2(count))));batch.name='Maverick solid-color render batch';batch.userData.cityVisualOnly=true;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);q.meshes[j]=batch}
    batch.count=count;for(let n=0;n<count;n++){const {m,q:s}=list[i+n];matrix.copy(m.matrixWorld);if(s.scale)matrix.scale(s.scale);batch.setMatrixAt(n,matrix);batch.setColorAt(n,m.material.color);m.visible=false;masked.push(m)}
    batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;batch.visible=true;G.scene.add(batch);batch.updateMatrixWorld(true);active.push(batch);stats.batched+=count;stats.batches++;
   }
  }
  return ()=>{for(const m of masked)m.visible=true;for(const b of active)G.scene.remove(b);masked.length=active.length=0};
 }
 return {begin,stats:()=>({...stats})}
}
