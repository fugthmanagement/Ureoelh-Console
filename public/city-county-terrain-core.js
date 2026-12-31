import {nearRailPlan} from './city-ground-rail-core.js?v=321';
import {DEALER_ROADS,dealerPadDistance} from './city-dealership-core.js?v=321';
import {ASHEN_AIRSTRIP,AIRSTRIP_ROAD} from './city-ashen-airstrip-core.js?v=321';
import {TOWNS,TOWN_LOTS,TOWN_STREETS,townAt,townPadDistance,townLotAt} from './city-county-towns-core.js?v=321';
import {resortPadDistance,isResortBeach} from './city-resort-core.js?v=321';
// Deterministic non-rendered county geography. Existing city coordinates and
// building IDs are untouched. The full northern region is continuous terrain,
// including the former blank northwest; x>500 still hosts legacy rooms.
export const LEGACY_BOUNDS=Object.freeze({minX:-650,maxX:418,minZ:-742,maxZ:166});
export const WATER_LEVEL=-.72,COAST_END=252,TILE_SIZE=88;
export const COUNTIES=Object.freeze([
 Object.freeze({id:'maverick',name:'Maverick County',biome:'city',...LEGACY_BOUNDS}),
 Object.freeze({id:'verdant',name:'Verdant County',biome:'grassland',minX:-1558,maxX:-650,minZ:-742,maxZ:166}),
 Object.freeze({id:'ashen',name:'Ashen County',biome:'desert',minX:-1558,maxX:418,minZ:-1650,maxZ:-742})
]);
// Lantern Key is an offshore part of Verdant County, not a fourth county.
export const ISLAND=Object.freeze({id:'verdant-island',county:'verdant',name:'Lantern Key',x:-1180,z:405,rx:110,rz:70,minX:-1370,maxX:-990,minZ:252,maxZ:520,landBounds:Object.freeze({minX:-1290,maxX:-1070,minZ:335,maxZ:475})});
export const AIRFIELDS=Object.freeze([
 Object.freeze({id:'airport-verdant',county:'verdant',name:'Verdant County Airfield',x:-955,z:-37,elevation:0,terminal:Object.freeze({x:-955,z:-37,w:30,d:25,door:Object.freeze({x:-955,z:-23})}),pad:Object.freeze({minX:-997,maxX:-918,minZ:-102,maxZ:48}),runway:Object.freeze({axis:'ns',x:-980,z:-30,minZ:-90,maxZ:30,width:20,length:120}),access:Object.freeze({x:-955,z:-20})}),
 Object.freeze({id:'airport-island',county:'verdant',name:'Lantern Key Airfield',x:-1180,z:405,elevation:0,terminal:Object.freeze({x:-1180,z:405,w:30,d:25,door:Object.freeze({x:-1180,z:419})}),pad:Object.freeze({minX:-1280,maxX:-1080,minZ:380,maxZ:465}),runway:Object.freeze({axis:'ew',x:-1180,z:450,minX:-1270,maxX:-1090,width:18,length:180}),access:Object.freeze({x:-1180,z:421})}),
 ASHEN_AIRSTRIP
]);
export const MAP_BOUNDS=Object.freeze({minX:-1558,maxX:418,minZ:-1650,maxZ:520});
const V=COUNTIES[1],A=COUNTIES[2],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),valid=(x,z)=>Number.isFinite(x)&&Number.isFinite(z),inRect=(x,z,c)=>x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ;
export function countyAt(x,z){if(!valid(x,z))return null;if(z>COAST_END&&inRect(x,z,ISLAND))return V;if(x<V.maxX&&x>=V.minX&&z>=V.minZ&&z<=COAST_END)return V;if(z<A.maxZ&&z>=A.minZ&&x>=A.minX&&x<=A.maxX)return A;if(x>=LEGACY_BOUNDS.minX-8&&x<=LEGACY_BOUNDS.maxX+8&&z>=LEGACY_BOUNDS.minZ-8&&z<=COAST_END)return COUNTIES[0];return null}
export const inExpansion=(x,z)=>{const c=countyAt(x,z);return c===V||c===A};
export const inWorld=(x,z)=>!!countyAt(x,z);
const islandRegion=(x,z)=>z>COAST_END&&inRect(x,z,ISLAND);
const tileRegion=(x,z)=>islandRegion(x,z)?ISLAND:countyAt(x,z);
const padDistance=(f,x,z)=>Math.hypot(Math.max(0,f.pad.minX-x,x-f.pad.maxX),Math.max(0,f.pad.minZ-z,z-f.pad.maxZ));
export function airfieldAt(x,z,margin=0){return AIRFIELDS.find(f=>padDistance(f,x,z)<=margin)||null}
function islandHeight(x,z){const d=Math.hypot((x-ISLAND.x)/ISLAND.rx,(z-ISLAND.z)/ISLAND.rz);if(d<.82)return 2.8*(1-d*.85)+Math.sin(x*.04+z*.03)*.25;return mix(.65,-8,smooth((d-.82)/.60))}

const hash=(x,z,s=0)=>((Math.imul((x|0)+1327,73856093)^Math.imul((z|0)+917,19349663)^Math.imul(s+11,83492791))>>>0)/4294967296;
function noise(x,z,scale=100){const u=x/scale,v=z/scale,i=Math.floor(u),j=Math.floor(v),a=smooth(u-i),b=smooth(v-j);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)}
const bump=(x,z,cx,cz,rx,rz,h)=>h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2)*2);
export const LAKE=Object.freeze({x:-1130,z:-333,rx:174,rz:133,name:'Lake Aster'});
export const WETLAND=Object.freeze({x:-1390,z:95,rx:130,rz:73,name:'Reedmere Wetlands'});
export const COUNTY_POINTS=Object.freeze([...TOWNS,
 {id:ASHEN_AIRSTRIP.id,name:ASHEN_AIRSTRIP.name,county:'ashen',x:ASHEN_AIRSTRIP.access.x,z:ASHEN_AIRSTRIP.access.z,type:'airstrip'},
 {id:'lake-aster',name:'Lake Aster Overlook',county:'verdant',x:-1060,z:-110,type:'lake-overlook'},
 {id:'reedmere',name:'Reedmere Landing',county:'verdant',x:-1450,z:66,type:'wetland'}
].map(Object.freeze));
const ell=(x,z,e)=>Math.hypot((x-e.x)/e.rx,(z-e.z)/e.rz);
function naturalHeight(x,z,c=countyAt(x,z)){
 if(islandRegion(x,z))return islandHeight(x,z);
 if(c===V){const edge=smooth((V.maxX-x)/95),shore=z>166?Math.max(-8,-(z-166)*.092):null;
  if(shore!==null)return shore;
  let h=(1.4+(noise(x,z,110)-.4)*6+bump(x,z,-1415,-520,205,190,25)+bump(x,z,-935,-585,140,155,19)+bump(x,z,-1280,-80,140,150,12))*edge;
  const l=ell(x,z,LAKE);if(l<1.18){const lake=-12+11.3*Math.min(1,l**2),bank=smooth((l-.78)/.40);h=mix(lake,h,bank)}
  const w=ell(x,z,WETLAND);if(w<1.35){const marsh=-1.35+(noise(x,z,29)-.45)*2.3;h=mix(marsh,h,smooth((w-.65)/.70))}
  if(z>120)h=mix(h,0,smooth((z-120)/46));return h
 }
 if(c===A){const edge=smooth((A.maxZ-z)/95),south=x<V.maxX?naturalHeight(x,V.minZ,V):0;
  return mix(south,Math.max(0,2+(noise(x,z,100)-.32)*8+Math.sin(x*.026+z*.009)*1.3+bump(x,z,-545,-1340,170,190,48)+bump(x,z,-120,-1450,140,130,36)+bump(x,z,270,-1320,142,200,57)+bump(x,z,305,-920,105,120,14)+bump(x,z,-1030,-1300,200,180,38)),edge)
 }
 return 0
}
// Small original roadside facilities, data only until their tiles stream.
export const NON_TOWN_FACILITIES=Object.freeze(COUNTY_POINTS.filter(p=>!p.type.includes('town')&&p.type!=='airstrip').map((p,i)=>Object.freeze({id:p.id+':shelter',name:p.name+' shelter',x:p.x+16,z:p.z+17,w:8,d:8,h:2.8,kind:'shelter',solid:false,color:'#b5ad8e',padY:Math.max(0,naturalHeight(p.x,p.z))})));
export const COUNTY_FACILITIES=Object.freeze([...TOWN_LOTS,...NON_TOWN_FACILITIES]);
// Flat street and interior pads follow the original physical heightfield; a broad
// graded apron transitions to native mountains/desert without invisible elevation jumps.
function gradedHeight(x,z,h){const d=Math.min(townPadDistance(x,z),dealerPadDistance(x,z));return d<64?mix(0,h,smooth(d/64)):h}
// Sparse connected roads. Old grid endpoints are exact, so existing routes
// remain unchanged. Junctions are split at every road crossing.
const lines=[
 [[-638,-110],[-704,-110],[-850,-110],[-1060,-110],[-1270,-110],[-1450,-110]],
 [[-638,-550],[-704,-550],[-850,-550],[-1060,-550],[-1270,-550],[-1450,-550]],
 [[-638,66],[-704,66],[-850,66],[-955,66],[-1060,66],[-1270,66],[-1450,66]],
 [[-955,66],[-955,10],[-955,-20]],
 [[-1180,421],[-1180,430],[-1220,430],[-1245,415],[-1220,395]],
 [[-850,-550],[-850,-110],[-850,66]], [[-1450,-550],[-1450,-110],[-1450,66]], [[-1060,-110],[-1060,66]], [[-1270,-110],[-1270,66]],
 [[-374,-550],[-374,-616],[-374,-660],[-374,-742],[-374,-825],[-374,-1060],[-374,-1240],[-374,-1420],[-374,-1580]],
 [[-550,-825],[-374,-825],[-110,-825],[154,-825],[330,-825]],
 [[-550,-1060],[-374,-1060],[-110,-1060],[154,-1060],[330,-1060]],
 AIRSTRIP_ROAD,
 ...DEALER_ROADS,
 [[-374,-1420],[-110,-1420],[154,-1420],[245,-1420],[330,-1420]],
 [[-374,-1580],[-110,-1580],[154,-1580],[330,-1580]],
 [[-550,-825],[-550,-1060]], [[-110,-825],[-110,-1060],[-110,-1420],[-110,-1580]], [[154,-825],[154,-1060],[154,-1420],[154,-1580]], [[330,-825],[330,-1060],[330,-1420],[330,-1580]]
];
const key=p=>p.x+','+p.z,nodeMap=new Map(),edgeList=[];
function node(a){const p={x:a[0],z:a[1]};if(!nodeMap.has(key(p)))nodeMap.set(key(p),Object.freeze(p));return nodeMap.get(key(p))}
// Split every physical crossing, including curved residential connections
// and collinear overlaps, into stable graph nodes. Existing coordinates and
// the original airstrip/highway links remain unchanged.
const segments=[];for(const line of [...lines,...TOWN_STREETS])for(let i=1;i<line.length;i++)if(Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])>.01)segments.push({a:line[i-1],b:line[i],parts:[0,1]});
const cross=(ax,az,bx,bz)=>ax*bz-az*bx,parameter=(s,p)=>{const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1];return ((p[0]-s.a[0])*dx+(p[1]-s.a[1])*dz)/(dx*dx+dz*dz)},push=(s,t)=>{if(t>1e-7&&t<1-1e-7&&!s.parts.some(q=>Math.abs(q-t)<1e-7))s.parts.push(t)};
for(let i=0;i<segments.length;i++)for(let j=i+1;j<segments.length;j++){const a=segments[i],b=segments[j],ax=a.b[0]-a.a[0],az=a.b[1]-a.a[1],bx=b.b[0]-b.a[0],bz=b.b[1]-b.a[1],dx=b.a[0]-a.a[0],dz=b.a[1]-a.a[1],d=cross(ax,az,bx,bz);if(Math.abs(d)<1e-7){if(Math.abs(cross(dx,dz,ax,az))<1e-6){for(const p of [b.a,b.b])push(a,parameter(a,p));for(const p of [a.a,a.b])push(b,parameter(b,p))}}else{const t=cross(dx,dz,bx,bz)/d,u=cross(dx,dz,ax,az)/d;if(t>=-1e-7&&t<=1+1e-7&&u>=-1e-7&&u<=1+1e-7){push(a,t);push(b,u)}}}
const edgeKeys=new Set(),pt=(s,t)=>[Math.round((s.a[0]+(s.b[0]-s.a[0])*t)*1000)/1000,Math.round((s.a[1]+(s.b[1]-s.a[1])*t)*1000)/1000];for(const s of segments){s.parts.sort((a,b)=>a-b);for(let i=1;i<s.parts.length;i++){const a=node(pt(s,s.parts[i-1])),b=node(pt(s,s.parts[i])),k=[key(a),key(b)].sort().join('|');if(key(a)!==key(b)&&!edgeKeys.has(k)){edgeKeys.add(k);edgeList.push(Object.freeze([a,b]))}}}
export const COUNTY_ROADS=Object.freeze({nodes:Object.freeze([...nodeMap.values()]),edges:Object.freeze(edgeList)});
const roadBuckets=new Map(),BUCKET=88;
for(const [a,b] of COUNTY_ROADS.edges){const h1=airfieldAt(a.x,a.z)?0:Math.max(0,gradedHeight(a.x,a.z,naturalHeight(a.x,a.z))),h2=airfieldAt(b.x,b.z)?0:Math.max(0,gradedHeight(b.x,b.z,naturalHeight(b.x,b.z))),e={a,b,h1,h2};for(let x=Math.floor((Math.min(a.x,b.x)-26)/BUCKET);x<=Math.floor((Math.max(a.x,b.x)+26)/BUCKET);x++)for(let z=Math.floor((Math.min(a.z,b.z)-26)/BUCKET);z<=Math.floor((Math.max(a.z,b.z)+26)/BUCKET);z++){const k=x+','+z;if(!roadBuckets.has(k))roadBuckets.set(k,[]);roadBuckets.get(k).push(e)}}
export function nearestCountyRoad(x,z){let best=null;for(const e of roadBuckets.get(Math.floor(x/BUCKET)+','+Math.floor(z/BUCKET))||[]){const dx=e.b.x-e.a.x,dz=e.b.z-e.a.z,t=clamp(((x-e.a.x)*dx+(z-e.a.z)*dz)/(dx*dx+dz*dz),0,1),qx=e.a.x+dx*t,qz=e.a.z+dz*t,d=Math.hypot(x-qx,z-qz);if(!best||d<best.distance)best={distance:d,x:qx,z:qz,height:mix(e.h1,e.h2,t),edge:e}}return best}
function rawHeight(x,z){const c=countyAt(x,z),island=islandRegion(x,z);if(c!==A&&c!==V)return z>166?Math.max(-8,-(z-166)*.092):0;let h=naturalHeight(x,z,c);for(const f of NON_TOWN_FACILITIES){const d=Math.max(Math.abs(x-f.x)-f.w/2,Math.abs(z-f.z)-f.d/2,0);if(d<12)h=mix(f.padY,h,smooth(d/12))}for(const f of AIRFIELDS){const d=padDistance(f,x,z),grade=f.grade||22;if(d<grade)h=mix(f.elevation,h,smooth(d/grade))}
 const road=nearestCountyRoad(x,z);if(road&&road.distance<26&&(z<=166||island))h=mix(road.height,h,smooth((road.distance-6)/20));
 // runway terminal pads remain exactly flat including under their road access.
 h=gradedHeight(x,z,h);
 if(airfieldAt(x,z))h=0;
 if(island){const pd=resortPadDistance(x,z);if(pd<10)h=mix(0,h,smooth(pd/10));}
 if(!island&&z<=166){
  if(c===V)h*=smooth((V.maxX-x)/30);
  else if(x>=V.maxX)h*=smooth((A.maxZ-z)/30);
  // Fade into real beaches/seabed at the continental edge, not a collision plane.
  // Existing roads end at least 70m inside the boundary and remain on dry land.
  const shoreDistance=Math.min(x-MAP_BOUNDS.minX,c===A?Math.min(z-MAP_BOUNDS.minZ,MAP_BOUNDS.maxX-x):Infinity);
  if(shoreDistance<48)h=mix(-8,h,smooth(shoreDistance/48));
 }return h}

export function tileAt(x,z){const c=tileRegion(x,z);if(c!==V&&c!==A&&c!==ISLAND)return null;const maxZ=c===V?COAST_END:c.maxZ,ix=Math.min(Math.floor((c.maxX-c.minX-.001)/TILE_SIZE),Math.floor((x-c.minX)/TILE_SIZE)),iz=Math.min(Math.floor((maxZ-c.minZ-.001)/TILE_SIZE),Math.floor((z-c.minZ)/TILE_SIZE));if(ix<0||iz<0)return null;const minX=c.minX+ix*TILE_SIZE,minZ=c.minZ+iz*TILE_SIZE;return{id:c.id+':'+ix+','+iz,county:c===ISLAND?'verdant':c.id,ix,iz,minX,minZ,maxX:Math.min(c.maxX,minX+TILE_SIZE),maxZ:Math.min(maxZ,minZ+TILE_SIZE)}}
const heightCache=new Map(),heightPending=new Map();
function heightJob(tile){let job=heightPending.get(tile.id);if(job)return job;const nx=Math.ceil((tile.maxX-tile.minX)/4),nz=Math.ceil((tile.maxZ-tile.minZ)/4),dx=(tile.maxX-tile.minX)/nx,dz=(tile.maxZ-tile.minZ)/nz;job={q:{...tile,nx,nz,dx,dz,h:new Float32Array((nx+1)*(nz+1))},row:0};heightPending.set(tile.id,job);return job}
// Speculative visual jobs build a few rows at a time; physics asks for the
// exact same heightfield and synchronously finishes only the contact tile.
export function warmHeightTile(tile,rows=3){if(heightCache.has(tile.id))return true;const job=heightJob(tile),q=job.q,limit=Math.min(q.nz+1,job.row+rows);while(job.row<limit){const j=job.row++;for(let i=0;i<=q.nx;i++)q.h[j*(q.nx+1)+i]=rawHeight(tile.minX+i*q.dx,tile.minZ+j*q.dz)}if(job.row>q.nz){heightCache.set(tile.id,q);heightPending.delete(tile.id);return true}return false}
export function heightTile(tile){if(!heightCache.has(tile.id))warmHeightTile(tile,Infinity);return heightCache.get(tile.id)}
// Only the visual horizon uses this lower resolution function. Collision,
// navigation, roads and local ground always use the exact heightfield.
export function horizonHeight(x,z){return rawHeight(x,z)}
export function pruneHeightJobs(keep){for(const id of heightPending.keys())if(!keep.has(id))heightPending.delete(id)}
// This triangular interpolation is exactly the mesh topology used by renderer.
export function heightAt(x,z){const tile=tileAt(x,z);if(!tile)return 0;const q=heightTile(tile),u=clamp((x-q.minX)/q.dx,0,q.nx),v=clamp((z-q.minZ)/q.dz,0,q.nz),i=Math.min(q.nx-1,Math.floor(u)),j=Math.min(q.nz-1,Math.floor(v)),a=u-i,b=v-j,k=j*(q.nx+1)+i,h=q.h,h00=h[k],h10=h[k+1],h01=h[k+q.nx+1],h11=h[k+q.nx+2];return a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b)}
export function waterDepthAt(x,z){return inExpansion(x,z)?Math.max(0,WATER_LEVEL-heightAt(x,z)):0}
export function biomeAt(x,z,approximate=false){const c=countyAt(x,z);if(!c)return null;if(c===COUNTIES[0])return z>166?'coast':'city';if(airfieldAt(x,z,5))return 'airport';if(islandRegion(x,z))return (approximate?WATER_LEVEL-rawHeight(x,z):waterDepthAt(x,z))>.12||isResortBeach(x,z)?'coast':'grassland';if(c===V&&z>145)return 'coast';if(c===V&&ell(x,z,LAKE)<1.07&&(approximate?WATER_LEVEL-rawHeight(x,z):waterDepthAt(x,z))>.12)return 'lake';if(c===V&&ell(x,z,WETLAND)<1.3)return 'wetland';if(townAt(x,z))return 'county-town';if(c===A)return naturalHeight(x,z,c)>26?'mountain':'desert';return naturalHeight(x,z,c)>12?'mountain':noise(x,z,160)>.50?'forest':'grassland'}
export const BIOME_COLORS=Object.freeze({forest:'#355e3e',grassland:'#70814c',wetland:'#637c58',lake:'#537e8b',desert:'#c4a16d',mountain:'#867c70',coast:'#b7ae78','county-town':'#8c8a73',airport:'#898e86',city:'#536b68'});
// Coarse cartographic overview avoids allocating heightfield tiles at boot.
export function overviewColorAt(x,z){const c=countyAt(x,z);if(c!==V&&c!==A)return null;const h=rawHeight(x,z);if(h<WATER_LEVEL-.12)return '#487d92';if(airfieldAt(x,z,5))return BIOME_COLORS.airport;if(islandRegion(x,z))return BIOME_COLORS[isResortBeach(x,z)?'coast':'grassland'];if(c===V&&z>145)return BIOME_COLORS.coast;if(c===V&&ell(x,z,WETLAND)<1.3)return BIOME_COLORS.wetland;if(townAt(x,z))return BIOME_COLORS['county-town'];if(c===A)return BIOME_COLORS[h>26?'mountain':'desert'];return BIOME_COLORS[h>12?'mountain':noise(x,z,160)>.50?'forest':'grassland']}
const featureCache=new Map();
export function features(tile,visualOnly=false){let old=featureCache.get(tile.id);if(old)return old;const out=[],w=tile.maxX-tile.minX,d=tile.maxZ-tile.minZ;
 for(let i=0;i<36;i++){const x=tile.minX+2+hash(tile.ix,tile.iz,i+19)*Math.max(0,w-4),z=tile.minZ+2+hash(tile.iz,tile.ix,i+87)*Math.max(0,d-4),biome=biomeAt(x,z,visualOnly),h=visualOnly?rawHeight(x,z):heightAt(x,z),r=hash(tile.ix+40,tile.iz-20,i+7),road=nearestCountyRoad(x,z);
  if(h<WATER_LEVEL+.18||nearRailPlan(x,z,5.2)||islandRegion(x,z)&&(resortPadDistance(x,z)<8||isResortBeach(x,z))||road?.distance<11||airfieldAt(x,z,9)||dealerPadDistance(x,z)<7||townAt(x,z,3)||COUNTY_POINTS.some(p=>gap({x,z},p)<37))continue;
  let type;if(biome==='forest')type=r<.55?'tree':r<.82?'grass':'rock';else if(biome==='grassland'||biome==='county-town')type=r<.78?'grass':r<.91?'tree':'rock';else if(biome==='wetland'||biome==='coast')type=r<.84?'reeds':'tree';else type=r<.38?'cactus':r<.65?'rock':r<.79?'scrub':null;
  if(type)out.push({id:tile.id+'-'+i,type,x,z,y:h,scale:.65+hash(tile.iz,tile.ix,i+199)*1.15,block:type==='tree'?.36:type==='rock'?.64:type==='cactus'?.27:0})
 }
 old=out;if(!visualOnly)featureCache.set(tile.id,old);return old
}
export function featureBlocked(x,z,r=.5){const tile=tileAt(x,z);if(!tile)return false;if(townLotAt(x,z,r)?.solid||NON_TOWN_FACILITIES.some(f=>f.solid&&Math.abs(x-f.x)<f.w/2+r&&Math.abs(z-f.z)<f.d/2+r))return true;// A slope is traversable ground, not an invisible wall. Real props/buildings below remain solid.
 const seen=new Set();for(const dx of [-1,0,1])for(const dz of [-1,0,1]){const t=tileAt(x+dx*(r+1),z+dz*(r+1));if(t&&!seen.has(t.id)){seen.add(t.id);if(features(t).some(f=>f.block&&Math.hypot(f.x-x,f.z-z)<f.block*f.scale+r))return true}}
 return false
}
export function nearTiles(p,r=185,limit=20){const out=[];for(const c of [V,A,ISLAND]){const maxZ=c===V?COAST_END:c.maxZ,x0=Math.max(0,Math.floor((p.x-r-c.minX)/TILE_SIZE)),x1=Math.min(Math.ceil((c.maxX-c.minX)/TILE_SIZE)-1,Math.floor((p.x+r-c.minX)/TILE_SIZE)),z0=Math.max(0,Math.floor((p.z-r-c.minZ)/TILE_SIZE)),z1=Math.min(Math.ceil((maxZ-c.minZ)/TILE_SIZE)-1,Math.floor((p.z+r-c.minZ)/TILE_SIZE));for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const x=c.minX+i*TILE_SIZE,z=c.minZ+j*TILE_SIZE,tile=tileAt(x+.1,z+.1);if(!tile)continue;const d=Math.hypot(Math.max(tile.minX-p.x,0,p.x-tile.maxX),Math.max(tile.minZ-p.z,0,p.z-tile.maxZ));if(d<=r)out.push({...tile,d})}}
 out.sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id));return out.slice(0,limit)
}
const shoreCache=new Map();
export function shoreAt(x,z){if(!valid(x,z))return null;if(inExpansion(x,z)&&waterDepthAt(x,z)<=.12&&!featureBlocked(x,z,.5))return{x,z};const key=Math.floor(x/12)+','+Math.floor(z/12),cached=shoreCache.get(key);if(cached)return cached;
 let found=null;for(let r=4;r<=240&&!found;r+=4)for(let i=0;i<24;i++){const a=i*Math.PI/12,q={x:x+Math.cos(a)*r,z:z+Math.sin(a)*r};if(inWorld(q.x,q.z)&&inExpansion(q.x,q.z)&&waterDepthAt(q.x,q.z)<=.06&&!featureBlocked(q.x,q.z,.55)){found=q;break}}
 if(found){shoreCache.set(key,found);if(shoreCache.size>48)shoreCache.delete(shoreCache.keys().next().value)}return found
}
export function mergeRoads(old){const nodes=new Map(),edges=[],seen=new Set();const n=p=>{const k=key(p);if(!nodes.has(k))nodes.set(k,{x:p.x,z:p.z});return nodes.get(k)};const add=(a,b)=>{a=n(a);b=n(b);const k=[key(a),key(b)].sort().join('|');if(!seen.has(k)){seen.add(k);edges.push([a,b])}};
 if(old?.nodes?.length&&old?.edges?.length){for(const p of old.nodes)n(p);for(const [a,b] of old.edges)add(a,b)}else for(let i=0;i<old.xs.length;i++)for(let j=0;j<old.zs.length;j++){const a={x:old.xs[i],z:old.zs[j]};n(a);if(i+1<old.xs.length)add(a,{x:old.xs[i+1],z:a.z});if(j+1<old.zs.length)add(a,{x:a.x,z:old.zs[j+1]})}
 for(const [a,b] of COUNTY_ROADS.edges)add(a,b);return {...old,nodes:[...nodes.values()],edges,mapBounds:{...MAP_BOUNDS}}
}
