// A bounded, shared local plant pool. The three tiny existing grass meshes
// are normalized from their source units to natural game-world tuft heights.
import * as T from './vendor/three.module.js';
import {load} from './model-kit.js?v=4';
import {CELL,CACHE_CAP,SCENERY_TIERS,GRASS_SOURCES,effectivePressure,generateScenicCell,scenicCells,selectScenery} from './city-county-scenery-core.js?v=321';
import {tileAt,heightAt} from './city-county-terrain-core.js?v=321';
const maximum=SCENERY_TIERS[0],rootName='Nearby natural scenery · instanced';
const buf=(verts,indices,colors=null)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g};
function blades(kind){
 const pts=[],idx=[],colors=[];const flower=kind==='flower-stem',fern=kind==='fern',reed=kind==='reed',count=flower?3:fern?6:reed?5:9;
 const add=(p,c)=>{pts.push(...p);colors.push(...c);return pts.length/3-1};
 // Fine blades spread across one shared patch, not oversized card cubes.
 if(kind==='grass'){
  for(let i=0;i<16;i++){const a=i*2.399963,b=(i+3)*1.47841,rad=.22+.86*Math.sqrt((i+.5)/16),x=Math.cos(a)*rad,z=Math.sin(a)*rad,dx=Math.cos(b),dz=Math.sin(b),h=.42+.56*((i*7)%15)/14,w=.035+.017*(i%3),lean=.12+.19*(i%4)/3;
   const q=add([x-dz*w,0,z+dx*w],[.54,.66,.42]),r=add([x+dz*w,0,z-dx*w],[.54,.66,.42]),mid=add([x+dx*lean*.4,h*.48,z+dz*lean*.4],[.80,.92,.67]),tip=add([x+dx*lean,h,z+dz*lean],[.95,1,.8]);idx.push(q,r,mid,r,tip,mid)
  }return buf(pts,idx,colors)
 }
 for(let i=0;i<count;i++){const a=i*Math.PI*2/count,dx=Math.cos(a),dz=Math.sin(a),w=flower?.025:fern?.075:reed?.045:.052,spread=flower?(i===0?0:.19):fern?.55:reed?.26:.47,h=flower?(i===0?1:.60):fern?.68+.18*(i%2):reed?.82+.18*(i%2):.58+.36*(i%3)/2,
  base=add([-dz*w,0,dx*w],[.55,.64,.46]),side=add([dz*w,0,-dx*w],[.55,.64,.46]),mid=add([dx*spread*.56-dz*w*.8,h*.56,dz*spread*.56+dx*w*.8],[.77,.87,.65]),mid2=add([dx*spread*.56+dz*w*.8,h*.56,dz*spread*.56-dx*w*.8],[.80,.91,.70]),tip=add([dx*spread,h,dz*spread],[.94,1,.79]);idx.push(base,side,mid,side,mid2,mid,mid,mid2,tip)
 }
 return buf(pts,idx,colors)
}
function blossomGeo(){
 const v=[],i=[];for(const [cx,cy,cz,scale] of [[0,1,0,1],[-.095,.60,.164,.7],[-.095,.60,-.164,.75]]){const base=v.length/3;v.push(cx,cy+.02,cz);
  for(let k=0;k<10;k++){const a=k*Math.PI*2/10,r=(k%2?.085:.19)*scale;v.push(cx+Math.cos(a)*r,cy+(k%2?.055:.015)*scale,cz+Math.sin(a)*r)}
  for(let k=1;k<=10;k++)i.push(base,base+k,base+(k===10?1:k+1));
 }return buf(v,i)
}
function padGeo(){const v=[0,.0,0],i=[];for(let k=0;k<11;k++){const a=.38+k*(Math.PI*2-.76)/10;v.push(Math.cos(a)*.5,0,Math.sin(a)*.5)}for(let k=1;k<11;k++)i.push(0,k,k+1);return buf(v,i)}
const fallbackGrass=blades('grass'),grassGeos=[fallbackGrass,fallbackGrass,fallbackGrass,fallbackGrass],fernGeo=blades('fern'),reedGeo=blades('reed'),stemGeo=blades('flower-stem'),flowerGeo=blossomGeo(),lilyGeo=padGeo();
const grassMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.98,side:T.DoubleSide}),bladeMat=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.97,side:T.DoubleSide}),flowerMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.9,side:T.DoubleSide}),padMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.82,side:T.DoubleSide});
let readyPromise=null,assetCount=0;
function sourceMeshes(){
 if(readyPromise)return readyPromise;
 readyPromise=Promise.all(GRASS_SOURCES.map(async(id,i)=>{try{const asset=await load(id);if(!asset)return false;asset.scene.updateMatrixWorld(true);let mesh=null;asset.scene.traverse(o=>{if(!mesh&&o.isMesh)mesh=o});if(!mesh)return false;
  const g=mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);g.computeBoundingBox();const b=g.boundingBox,h=Math.max(.001,b.max.y-b.min.y);g.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);g.scale(.33/h,1/h,.33/h);g.computeVertexNormals();g.computeBoundingSphere();grassGeos[i]=g;assetCount++;return true}catch{return false}}));return readyPromise
}
export function createCountyScenery(scene){
 const root=new T.Group();root.name=rootName;const cellCache=new Map(),obj=new T.Object3D(),color=new T.Color();let current=null,lastKey='',lastPressure=-1,lastHeading=null,lastTileKey='',attached=0,builds=0,cacheMisses=0,loadedSeen=0,counts={grass:0,flower:0,fern:0,reed:0,pad:0},lastBudget=SCENERY_TIERS[0],tier=0,pending=0,lastBuild=0,currentTiles=[];
 const make=(g,m,n,name)=>{const mesh=new T.InstancedMesh(g,m,n);mesh.name=name;mesh.count=0;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=true;root.add(mesh);return mesh};
 const grass=grassGeos.map((g,i)=>make(g,grassMat,maximum.grass,'County grass tuft '+(i+1))),flowers=make(flowerGeo,flowerMat,maximum.flower,'County wildflower blossoms'),stems=make(stemGeo,bladeMat,maximum.flower,'County wildflower stems'),fern=make(fernGeo,bladeMat,maximum.fern,'County fern fronds'),reeds=make(reedGeo,bladeMat,maximum.reed,'County marsh reeds'),pads=make(lilyGeo,padMat,maximum.pad,'County floating leaves'),all=[...grass,flowers,stems,fern,reeds,pads];
 grass.forEach((m,i)=>{if(grassGeos[i]===fallbackGrass)m.material=bladeMat});
 const ready=sourceMeshes().then(()=>{lastKey='';return assetCount});
 function set(mesh,list,colorOverride=null){
  mesh.count=list.length;mesh.visible=list.length>0;
  for(let i=0;i<list.length;i++){const p=list[i];obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,p.yaw,0);obj.scale.setScalar(p.size);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(colorOverride||p.color))}
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;if(list.length)mesh.computeBoundingSphere()
 }
 function clear(){if(root.parent)root.removeFromParent();attached=0;counts={grass:0,flower:0,fern:0,reed:0,pad:0};for(const m of all){m.count=0;m.visible=false}lastKey='';current=null;pending=0;currentTiles=[]}
 function refresh(p,{sealed=false,pressure=0,quality='High',heading=null,activeTiles=null,eager=false}={}){
  tier=effectivePressure(pressure,quality);lastBudget=SCENERY_TIERS[tier];
  if(sealed||!p||!tileAt(p.x,p.z)||Number.isFinite(p.y)&&p.y-heightAt(p.x,p.z)>14){clear();return}
  if(loadedSeen!==assetCount){loadedSeen=assetCount;grass.forEach((m,i)=>{m.geometry=grassGeos[i];m.material=grassGeos[i]===fallbackGrass?bladeMat:grassMat})}
  const candidates=[];let generationBudget=eager?Infinity:2;const generationStart=performance.now();pending=0;for(const cell of scenicCells(p,lastBudget.radius)){let list=cellCache.get(cell.id);if(!list){if(generationBudget--<=0||!eager&&generationBudget<1&&performance.now()-generationStart>2){pending++;continue}list=generateScenicCell(cell.x,cell.z);cellCache.set(cell.id,list);cacheMisses++}else{cellCache.delete(cell.id);cellCache.set(cell.id,list)}candidates.push(...list)}
  while(cellCache.size>CACHE_CAP)cellCache.delete(cellCache.keys().next().value);
  const result=selectScenery(candidates,p,{heading,activeTiles,pressure,quality}),out=result.out;for(let i=0;i<grass.length;i++)set(grass[i],out.grass.filter(q=>q.variant===i));
  set(flowers,out.flower);set(stems,out.flower,'#597c4c');set(fern,out.fern);set(reeds,out.reed);set(pads,out.pad);
  counts=Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.length]));currentTiles=[...new Set(Object.values(out).flatMap(list=>list.map(q=>q.tile)))];attached=Object.values(counts).reduce((a,b)=>a+b,0);if(attached&&!root.parent)scene.add(root);else if(!attached&&root.parent)root.removeFromParent();current={x:p.x,z:p.z};builds++;
  lastPressure=tier;lastHeading=heading?{x:heading.x,z:heading.z}:null;lastTileKey=activeTiles?[...activeTiles].sort().join('|'):'';lastKey='ready';lastBuild=performance.now();
 }
 function update(p,opts={}){
  if(opts.sealed||!p||!tileAt(p.x,p.z)||Number.isFinite(p.y)&&p.y-heightAt(p.x,p.z)>14){if(attached||current)clear();return}
  const t=effectivePressure(opts.pressure,opts.quality),heading=opts.heading,k=opts.activeTiles?[...opts.activeTiles].sort().join('|'):'',turned=heading&&lastHeading&&Math.hypot(heading.x-lastHeading.x,heading.z-lastHeading.z)>.36;
  const moved=current?Math.hypot(p.x-current.x,p.z-current.z):Infinity,elapsed=performance.now()-lastBuild;
  if(!current||moved>8||lastPressure!==t||!lastKey||elapsed>140&&(moved>3.5||lastTileKey!==k||pending>0))refresh(p,opts);
 }
 return {update,refresh,clear,ready,stats:()=>({attached,counts:{...counts},batches:root.parent?all.filter(m=>m.visible&&m.count).length:0,drawnInstances:root.parent?all.reduce((n,m)=>n+(m.visible?m.count:0),0):0,cache:cellCache.size,cacheCap:CACHE_CAP,builds,cacheMisses,pendingCells:pending,loadedAssets:assetCount,radius:lastBudget.radius,pressure:tier,budget:{...lastBudget},sceneAttached:root.parent===scene,tiles:currentTiles.slice()})}
}
