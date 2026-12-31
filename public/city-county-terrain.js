// Streamed county ground, road ribbons and procedural instanced vegetation.
// A shared fixed-resolution heightfield backs physics and rendered triangles.
import * as T from './vendor/three.module.js';
import {createCountyScenery} from './city-county-scenery.js?v=320';
import {visualGround} from './city-county-scenery-core.js?v=320';
import {roadProfile} from './city-road-policy.js?v=320';
import {rankVisualTiles} from './city-lod-core.js?v=320';
import {COUNTIES,MAP_BOUNDS,ISLAND,AIRFIELDS,COUNTY_POINTS,COUNTY_FACILITIES,COUNTY_ROADS,WATER_LEVEL,BIOME_COLORS,countyAt,inExpansion,biomeAt,heightAt,heightTile,waterDepthAt,featureBlocked,features,tileAt,nearTiles,shoreAt,nearestCountyRoad,overviewColorAt} from './city-county-terrain-core.js?v=320';
const MAX_ACTIVE=20,MAX_CACHE=24;
const tileColor=new Map(Object.entries(BIOME_COLORS).map(([k,v])=>[k,new T.Color(v)]));
const geometry={trunk:new T.CylinderGeometry(.24,.34,1,5),pine:new T.ConeGeometry(1,1,6),grass:new T.ConeGeometry(.28,1,3),rock:new T.IcosahedronGeometry(.6,0),leaf:new T.IcosahedronGeometry(1,0),cactus:new T.CylinderGeometry(.19,.22,1,6),cube:new T.BoxGeometry(1,1,1),roof:new T.ConeGeometry(1,1,4)};
const material={ground:new T.MeshStandardMaterial({vertexColors:true,roughness:.98}),road:new T.MeshStandardMaterial({color:'#6a706d',roughness:.91}),mark:new T.MeshStandardMaterial({color:'#c6c2a9',roughness:.92}),water:new T.MeshStandardMaterial({color:'#578c9c',transparent:true,opacity:.79,roughness:.46,metalness:.12,depthWrite:true,side:T.DoubleSide}),vegetation:new T.MeshStandardMaterial({color:'#ffffff',roughness:.95}),structure:new T.MeshStandardMaterial({color:'#ffffff',roughness:.84})};
let groundTexture=null;
function terrainTexture(){
 if(groundTexture)return groundTexture;const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),im=ctx.createImageData(128,128);
 let seed=173;const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,v=235+Math.sin(x*.61+y*.33)*3+Math.sin(x*.18-y*.28)*4+(random()-.5)*14;im.data.set([v,v,v,255],i)}
 ctx.putImageData(im,0,0);groundTexture=new T.CanvasTexture(c);groundTexture.colorSpace=T.SRGBColorSpace;groundTexture.wrapS=groundTexture.wrapT=T.RepeatWrapping;groundTexture.anisotropy=2;return groundTexture
}
function ownedGeometry(pos,index,colors){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(index)g.setIndex(index);if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();g.userData.countyOwned=true;return g}
const roadPieces=new Map();
for(const [a,b] of COUNTY_ROADS.edges){const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,n=Math.ceil(len/4);for(let i=0;i<n;i++){const s=i/n,e=(i+1)/n,x=a.x+dx*(s+e)/2,z=a.z+dz*(s+e)/2,tile=tileAt(x,z);if(!tile)continue;let list=roadPieces.get(tile.id);if(!list)roadPieces.set(tile.id,list=[]);list.push({x1:a.x+dx*s,z1:a.z+dz*s,x2:a.x+dx*e,z2:a.z+dz*e,ux,uz,mark:i%2===0,profile:roadProfile(a,b,{x,z})})}}
function strip(p,width,offset,raise,arr,idx){
 const start=arr.length/3;
 for(const [x,z] of [[p.x1,p.z1],[p.x2,p.z2]])for(const side of [-1,1]){const qx=x-p.uz*(offset+side*width/2),qz=z+p.ux*(offset+side*width/2);arr.push(qx,heightAt(qx,qz)+raise,qz)}
 idx.push(start,start+1,start+2,start+2,start+1,start+3)
}
function makeTile(tile){
 const q=heightTile(tile),group=new T.Group();group.name='County terrain '+tile.id;group.userData.countyTile=tile.id;
 const pos=[],idx=[],colors=[],uv=[],color=new T.Color(),meadowColor=new T.Color('#879b55'),stoneColor=new T.Color('#8e8571'),wetColor=new T.Color('#53695d');let inlandWet=false;
 for(let j=0;j<=q.nz;j++)for(let i=0;i<=q.nx;i++){const x=q.minX+i*q.dx,z=q.minZ+j*q.dz,h=q.h[j*(q.nx+1)+i];pos.push(x,h,z);uv.push(x/7,z/7);const biome=biomeAt(x-.00001,z-.00001)||'grassland',i0=Math.max(0,i-1),i1=Math.min(q.nx,i+1),j0=Math.max(0,j-1),j1=Math.min(q.nz,j+1),sx=(q.h[j*(q.nx+1)+i1]-q.h[j*(q.nx+1)+i0])/Math.max(.01,(i1-i0)*q.dx),sz=(q.h[j1*(q.nx+1)+i]-q.h[j0*(q.nx+1)+i])/Math.max(.01,(j1-j0)*q.dz),tone=visualGround(x,z,biome,Math.hypot(sx,sz));color.copy(tileColor.get(biome)||tileColor.get('grassland')).lerp(meadowColor,tone.meadow*.62).lerp(stoneColor,tone.dry*.45).multiplyScalar(tone.brightness);if(h<WATER_LEVEL&&z<166){inlandWet=true;color.lerp(wetColor,.38)}colors.push(color.r,color.g,color.b)}
 for(let z=0;z<q.nz;z++)for(let x=0;x<q.nx;x++){const a=z*(q.nx+1)+x,b=a+1,c=a+q.nx+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const groundGeo=ownedGeometry(pos,idx,colors);groundGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const ground=new T.Mesh(groundGeo,material.ground);ground.name='Heightfield ground';ground.receiveShadow=true;group.add(ground);
 // Shared world water plane covers inland basins and all coastal edges.
 const pieces=roadPieces.get(tile.id)||[];if(pieces.length){const p=[],i=[],m=[],mi=[];for(const e of pieces){const w=e.profile.width,edge=w*.5-.6;strip(e,w,0,.065,p,i);if(e.mark)strip(e,.15,0,.085,m,mi);strip(e,.11,edge,.085,m,mi);strip(e,.11,-edge,.085,m,mi)}
  const road=new T.Mesh(ownedGeometry(p,i),material.road);road.material.side=T.DoubleSide;road.name='County road';group.add(road);const marks=new T.Mesh(ownedGeometry(m,mi),material.mark);marks.material.side=T.DoubleSide;marks.name='Road markings';group.add(marks)}
 const f=features(tile),buckets=new Map();const add=(type,entry)=>{if(!buckets.has(type))buckets.set(type,[]);buckets.get(type).push(entry)};
 for(const a of f){const y=a.y,s=a.scale;if(a.type==='tree'){add('trunk',{...a,y:y+1.7*s,scale:[s,3.4*s,s],color:'#6e553d'});const broad=Math.sin(a.x*3.14+a.z*1.27)>.0||biomeAt(a.x,a.z)==='wetland';if(broad){add('leaf',{...a,y:y+4.36*s,scale:[1.78*s,1.90*s,1.68*s],color:'#456f46'});for(const d of [-1,1])add('leafDetail',{...a,x:a.x+d*.95*s,z:a.z+d*.32*s,y:y+4.10*s,scale:[1.0*s,1.15*s,.97*s],color:d>0?'#567d46':'#3e6843'})}else{add('pine',{...a,y:y+4.45*s,scale:[2.0*s,4.7*s,2.0*s],color:'#426d45'});add('pineDetail',{...a,y:y+3.68*s,scale:[2.25*s,2.5*s,2.25*s],color:'#365f42'})}}
  else if(a.type==='rock')add('rock',{...a,y:y+.42*s,scale:[1.2*s,.7*s,s],color:'#918879'});
  else if(a.type==='cactus'){if(tile.county==='verdant'){/* The existing mountain feature collider doubles as a small conifer trunk in the green county. */add('trunk',{...a,y:y+1.05*s,scale:[.65*s,2.1*s,.65*s],color:'#67523d'});add('pine',{...a,y:y+2.35*s,scale:[.82*s,2.7*s,.82*s],color:'#456c43'})}else{add('cactus',{...a,y:y+.9*s,scale:[s,1.8*s,s],color:'#66854d'});add('cactus',{...a,x:a.x+.28*s,y:y+1.15*s,scale:[.54*s,.72*s,.54*s],color:'#789459'})}}}
 const obj=new T.Object3D(),c=new T.Color();for(const [kind,list] of buckets){const m=new T.InstancedMesh(geometry[kind.replace('Detail','')],material.vegetation,list.length);m.name='County '+kind+' instances';m.userData.detail=kind.endsWith('Detail');for(const [i,a] of list.entries()){obj.position.set(a.x,a.y,a.z);obj.rotation.set(0,Math.sin(a.x*1.7+a.z)*Math.PI,0);obj.scale.set(...a.scale);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);m.setColorAt(i,c.set(a.color))}m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();group.add(m)}
 const structures=COUNTY_FACILITIES.filter(f=>!f.authored&&f.x>=tile.minX&&f.x<tile.maxX&&f.z>=tile.minZ&&f.z<tile.maxZ);const boxes=[];
 for(const f of structures){const y=heightAt(f.x,f.z);if(f.solid){boxes.push({x:f.x,y:y+f.h/2,z:f.z,w:f.w,h:f.h,d:f.d,c:f.color},{x:f.x,y:y+f.h+.19,z:f.z,w:f.w+.7,h:.38,d:f.d+.7,c:'#555e56'},{x:f.x,y:y+1.13,z:f.z+f.d/2+.035,w:1.7,h:2.26,d:.08,c:'#465650'});for(const s of [-1,1])boxes.push({x:f.x+s*f.w*.28,y:y+2.45,z:f.z+f.d/2+.06,w:1.7,h:1.24,d:.09,c:'#71999e'})}
  else{boxes.push({x:f.x,y:y+2.8,z:f.z,w:f.w+.5,h:.30,d:f.d+.5,c:'#7e7461'});for(const dx of [-.4,.4])for(const dz of [-.4,.4])boxes.push({x:f.x+dx*f.w,y:y+1.4,z:f.z+dz*f.d,w:.18,h:2.8,d:.18,c:'#7f7460'})}}
 if(boxes.length){const m=new T.InstancedMesh(geometry.cube,material.structure,boxes.length);m.name='County roadside facilities';for(const [i,a] of boxes.entries()){obj.position.set(a.x,a.y,a.z);obj.rotation.set(0,0,0);obj.scale.set(a.w,a.h,a.d);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);m.setColorAt(i,c.set(a.c))}m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();group.add(m)}
 return group
}
export function createCountyTerrain(scene){
 const cache=new Map(),active=new Set(),scenery=createCountyScenery(scene);material.ground.map=terrainTexture();material.ground.needsUpdate=true;let built=0,evicted=0,focus=null;
 function dispose(group){group.removeFromParent();group.traverse(o=>{if(o.geometry?.userData?.countyOwned)o.geometry.dispose();if(o.isInstancedMesh)o.dispose?.()})}
 function attach(tile){let item=cache.get(tile.id);if(!item){item=makeTile(tile);cache.set(tile.id,item);built++}else{cache.delete(tile.id);cache.set(tile.id,item)}if(item.parent!==scene)scene.add(item);active.add(tile.id);item.visible=true;return item}
 function update(p,{sealed=false,radius=185,pressure=0,quality='High',heading=null,scenerySealed=false}={}){
  if(!p||!Number.isFinite(p.x+p.z))return;focus={x:p.x,z:p.z};const wanted=sealed?[]:rankVisualTiles(nearTiles(p,radius+16,Infinity),{focus:p,heading,active,radius,cap:MAX_ACTIVE}),ids=new Set(wanted.map(q=>q.id));
  for(const id of [...active])if(!ids.has(id)){cache.get(id)?.removeFromParent();active.delete(id)}
  // Close-contact geometry is synchronous even while detailed distant tiles catch up.
  // A vehicle crossing a tile corner must never collide with a rock before its mesh exists.
  if(!sealed){for(const tile of wanted)if(tile.d<8&&!active.has(tile.id))attach(tile)}
  let budget=2;for(const tile of wanted){if(active.has(tile.id)){const item=cache.get(tile.id);if(item)for(const child of item.children)if(child.userData.detail)child.visible=tile.d<Math.max(24,76-14*pressure);continue}if(budget-->0){const item=attach(tile);for(const child of item.children)if(child.userData.detail)child.visible=tile.d<Math.max(24,76-14*pressure)}}
  scenery.update(p,{sealed:sealed||scenerySealed,pressure,quality,heading,activeTiles:active});
  while(cache.size>MAX_CACHE){const id=[...cache.keys()].find(k=>!active.has(k));if(!id)break;dispose(cache.get(id));cache.delete(id);evicted++}
 }
 let map=null;function mapImage(){if(map)return map;const c=document.createElement('canvas'),scale=16;c.width=Math.ceil((MAP_BOUNDS.maxX-MAP_BOUNDS.minX)/scale);c.height=Math.ceil((MAP_BOUNDS.maxZ-MAP_BOUNDS.minZ)/scale);const g=c.getContext('2d');for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const x=MAP_BOUNDS.minX+(i+.5)*scale,z=MAP_BOUNDS.minZ+(j+.5)*scale;if(!inExpansion(x,z))continue;g.fillStyle=overviewColorAt(x,z)||'#77866a';g.fillRect(i,j,1,1)}map={canvas:c,x:MAP_BOUNDS.minX,z:MAP_BOUNDS.minZ,w:c.width*scale,d:c.height*scale};return map}
 const total=Math.ceil((COUNTIES[1].maxX-COUNTIES[1].minX)/88)*Math.ceil((252-COUNTIES[1].minZ)/88)+Math.ceil((COUNTIES[2].maxX-COUNTIES[2].minX)/88)*Math.ceil((COUNTIES[2].maxZ-COUNTIES[2].minZ)/88)+Math.ceil((ISLAND.maxX-ISLAND.minX)/88)*Math.ceil((ISLAND.maxZ-ISLAND.minZ)/88);
 return {counties:COUNTIES,island:ISLAND,airfields:AIRFIELDS,mapBounds:MAP_BOUNDS,points:COUNTY_POINTS,facilities:COUNTY_FACILITIES,roads:COUNTY_ROADS,countyAt,biomeAt,heightAt,waterDepthAt,waterSurfaceAt:(x,z)=>waterDepthAt(x,z)>0?WATER_LEVEL:null,featureBlocked,shoreAt,update,mapImage,scenery,stats:()=>({active:active.size,cached:cache.size,built,evicted,total,cap:MAX_ACTIVE,focus,ids:[...active],scenery:scenery.stats()})}
}
