// Original compact Lantern Key resort, north of the existing airfield.
// Stable IDs, physical lots, paths, no external data.
export const RESORT=Object.freeze({id:'lantern-resort',name:'Lantern Key Resort',x:-1180,z:363,bounds:{minX:-1262,maxX:-1099,minZ:348,maxZ:404},beach:{minX:-1228,maxX:-1132,minZ:340,maxZ:365},services:{x:-1180,z:365}});
export const RESORT_LOTS=Object.freeze([
 {id:'lantern-hotel',name:'Lantern Sands Hotel',address:'1 Lantern Promenade',x:-1242,z:383,w:26,d:20,h:13.1,businessType:'hotel',color:'#e2cfa8'},
 {id:'lantern-beach-cafe',name:'Palm & Tide Cafe',address:'2 Lantern Promenade',x:-1115,z:383,w:16,d:13,h:4.2,businessType:'beach',color:'#ead5ae'},
 {id:'lantern-surf-shop',name:'Lantern Beachwear',address:'3 Lantern Promenade',x:-1137,z:375,w:13,d:10,h:4.1,businessType:'clothing',color:'#a4c9bf'}
].map(q=>Object.freeze({...q,door:Object.freeze({x:q.x,z:q.z+q.d/2+1.15})})));
export const RESORT_PATHS=Object.freeze([
 [[-1253,398],[-1242,398],[-1227,398],[-1227,365],[-1180,365],[-1137,365],[-1106,365]],
 [[-1180,349],[-1180,365],[-1180,379],[-1162,379],[-1162,421],[-1180,421]],
 [[-1137,365],[-1147,365],[-1147,387],[-1137,387],[-1137,393],[-1115,393],[-1115,392]],
 [[-1242,398],[-1220,398]]
].map(path=>Object.freeze(path.map(([x,z])=>Object.freeze({x,z})))));
const boxDist=(x,z,b)=>Math.hypot(Math.max(0,b.minX-x,x-b.maxX),Math.max(0,b.minZ-z,z-b.maxZ));
export function pathDistance(x,z){let best=Infinity;for(const path of RESORT_PATHS)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-a.x-t*dx,z-a.z-t*dz))}return best}
export function resortPadDistance(x,z){return Math.min(...RESORT_LOTS.map(b=>boxDist(x,z,{minX:b.x-b.w/2-4,maxX:b.x+b.w/2+4,minZ:b.z-b.d/2-4,maxZ:b.z+b.d/2+5})),Math.max(0,pathDistance(x,z)-2.4))}
export const resortLotAt=(x,z,margin=0)=>RESORT_LOTS.find(b=>Math.abs(x-b.x)<=b.w/2+margin&&Math.abs(z-b.z)<=b.d/2+margin)||null;
export const isResortBeach=(x,z)=>boxDist(x,z,RESORT.beach)===0;
export const RESORT_OUTFITS=Object.freeze([
 {id:'lagoon',name:'Lagoon daywear',price:36,items:[{type:'shirt',name:'Lagoon beach tee',c:'#28a8a5'},{type:'pants',name:'Sand board shorts',c:'#c9ad78'},{type:'shoes',name:'White resort sneakers',c:'#eee7d8'}]},
 {id:'sunset',name:'Sunset boardwalk',price:42,items:[{type:'shirt',name:'Sunset resort tee',c:'#e17e5d'},{type:'pants',name:'Navy board shorts',c:'#365373'},{type:'shoes',name:'Slate resort sneakers',c:'#657477'}]},
]);
