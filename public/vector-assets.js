// GLB loading for Vector Strike. Every model is baked once into a few merged meshes (one per texture),
// centred on the floor, so a whole map costs a handful of draw calls.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
function merge(list){
  let n=0;for(const g of list)n+=g.attributes.position.count;
  const out=new T.BufferGeometry(),keys=Object.keys(list[0].attributes);
  for(const k of keys){const size=list[0].attributes[k].itemSize,a=new Float32Array(n*size);let o=0;for(const g of list){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new T.BufferAttribute(a,size))}
  return out;
}
function bake(scene){
  scene.updateMatrixWorld(true);const groups=new Map(),v=new T.Vector3();
  scene.traverse(o=>{if(!o.isMesh)return;const src=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();if(!src.attributes.normal)src.computeVertexNormals();const mats=Array.isArray(o.material)?o.material:[o.material],ranges=Array.isArray(o.material)?src.groups:[{start:0,count:src.attributes.position.count,materialIndex:0}];
    for(const r of ranges){const m=mats[r.materialIndex],map=m.map||null,n=r.count,g=new T.BufferGeometry(),pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
      for(let i=0;i<n;i++){const j=r.start+i;v.fromBufferAttribute(src.attributes.position,j).applyMatrix4(o.matrixWorld).toArray(pos,i*3);v.fromBufferAttribute(src.attributes.normal,j).applyMatrix3(nm).normalize().toArray(nor,i*3);col.set([m.color.r,m.color.g,m.color.b],i*3);if(map&&src.attributes.uv){uv[i*2]=src.attributes.uv.getX(j);uv[i*2+1]=src.attributes.uv.getY(j)}}
      g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
      const key=map?map.uuid:'flat';if(!groups.has(key))groups.set(key,{map,list:[]});groups.get(key).list.push(g)}});
  const parts=[...groups.values()].map(({map,list})=>{const geometry=merge(list);if(!list.length)return null;return{geometry,material:new T.MeshLambertMaterial({vertexColors:true,map})}});
  const box=new T.Box3();for(const p of parts){p.geometry.computeBoundingBox();box.union(p.geometry.boundingBox)}
  const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
  for(const p of parts){p.geometry.translate(-c.x,-box.min.y,-c.z);p.geometry.computeBoundingSphere();p.geometry.computeBoundingBox()}
  return{parts,size};
}
export async function loadModel(url){
  if(!cache.has(url))cache.set(url,loader.loadAsync(url).then(g=>bake(g.scene)));
  return cache.get(url);
}
export async function loadSet(dir,names){const out={};await Promise.all(names.map(async n=>{try{out[n]=await loadModel(dir+n+'.glb')}catch(e){console.warn('model missing',n,e?.message)}}));return out}
