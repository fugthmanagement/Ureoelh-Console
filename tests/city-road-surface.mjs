import assert from 'node:assert/strict';
import {COUNTY_ROADS,heightAt,heightTile,nearTiles,terrainRoadStrip,terrainSurfacePolygon} from '../public/city-county-terrain-core.js';
import {roadProfile,ashenPoint} from '../public/city-road-policy.js';
// A road polygon is tessellated against exactly the physics triangles of each
// tile. Sample rendered triangle interiors (not just strip corners) for burial.
let triangles=0,maxError=0,maxSeamError=0;
for(const [a,b] of COUNTY_ROADS.edges){
 const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,count=Math.ceil(len/4);
 for(let i=0;i<count;i++){const s=i/count,e=(i+1)/count,x=a.x+dx*(s+e)/2,z=a.z+dz*(s+e)/2;if(!ashenPoint({x,z}))continue;
  const p={x1:a.x+dx*s,z1:a.z+dz*s,x2:a.x+dx*e,z2:a.z+dz*e,ux,uz};const w=roadProfile(a,b,{x,z}).width;
  for(const tile of nearTiles({x,z},12,Infinity)){
   const q=heightTile(tile),v=[],ind=[];terrainRoadStrip(q,p,w,0,.042,v,ind);
   for(let j=0;j<ind.length;j+=3){triangles++;for(const weights of [[1/3,1/3,1/3],[.65,.20,.15],[.1,.2,.7]]){const [p0,p1,p2]=ind.slice(j,j+3).map(n=>n*3),point=[0,1,2].map(k=>v[p0+k]*weights[0]+v[p1+k]*weights[1]+v[p2+k]*weights[2]);const [px,py,pz]=point,h=heightAt(px,pz),err=Math.abs(py-h-.042);maxError=Math.max(maxError,err);assert.ok(err<1e-5,'asphalt not parallel to physics triangle: '+err);}}
  }
 }
}
assert.ok(triangles>10000);
const q=heightTile(nearTiles({x:-374,z:-1060},20,Infinity)[0]),v=[],idx=[];
terrainSurfacePolygon(q,Array.from({length:16},(_,i)=>[-374+Math.cos(i*Math.PI/8)*8.5,-1060+Math.sin(i*Math.PI/8)*8.5]),.050,v,idx);
for(let j=0;j<idx.length;j+=3){const x=idx.slice(j,j+3).map(n=>v.slice(n*3,n*3+3)),p=x[0].map((v,k)=>(v+x[1][k]+x[2][k])/3);maxSeamError=Math.max(maxSeamError,Math.abs(p[1]-heightAt(p[0],p[2])-.050))}
assert.ok(idx.length>0&&maxSeamError<1e-5);console.log({triangles,maxError,maxSeamError});console.log('PASS exact terrain triangles, highway shoulders/merge intersections stay above physical surface');
