import {nearRailPlan} from './city-ground-rail-core.js?v=315';
// Deterministic cosmetic near-ground scenery. Heightfield, roads, collider and
// biome registry stay authoritative; visual meadow patches don't alter physics.
import {tileAt,biomeAt,heightAt,waterDepthAt,nearestCountyRoad,NON_TOWN_FACILITIES,airfieldAt,WATER_LEVEL} from './city-county-terrain-core.js?v=315';
import {townAt} from './city-county-towns-core.js?v=315';
export const CELL=12,CACHE_CAP=96;
export const SCENERY_TIERS=Object.freeze([
 {radius:46,grass:840,flower:118,fern:100,reed:140,pad:34},
 {radius:38,grass:540,flower:72,fern:70,reed:90,pad:22},
 {radius:29,grass:300,flower:36,fern:38,reed:48,pad:12},
 {radius:20,grass:132,flower:12,fern:16,reed:22,pad:0}
]);
export const GRASS_SOURCES=Object.freeze(['grass/grass-01','grass/grass-03','grass/grass-06']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function hash(x,z,k=0){let n=Math.imul((x|0)+31,374761393)^Math.imul((z|0)-71,668265263)^Math.imul(k+19,2246822519);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
function noise(x,z,scale,k=0){const i=Math.floor(x/scale),j=Math.floor(z/scale),u=smooth(x/scale-i),v=smooth(z/scale-j);return mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v)}
export function visualGround(x,z,biome,slope=0){
 const broad=noise(x,z,25,4),fine=noise(x,z,6,29),meadow=biome==='forest'?clamp((broad-.36)*1.72,0,.72):biome==='grassland'?.65:0,
  dry=['desert','mountain','coast'].includes(biome)?clamp(.18+fine*.32+slope*.42,0,.7):clamp(slope*.48,0,.35);
 return {brightness:.86+.14*broad+.11*fine,meadow:meadow*(1-clamp(slope,0,.75)),dry}
}
export const effectivePressure=(pressure=0,quality='High')=>Math.max(clamp(Math.floor(Number(pressure)||0),0,3),quality==='Low'?2:quality==='Medium'?1:0);
const palettes={
 grass:['#708d48','#789a4b','#5c7f42','#9aa553','#506a3a'],
 dry:['#9d9961','#a49b61','#8d8954','#77784b'],
 fern:['#355f3b','#477749','#567a46'],
 flower:['#f6e8cc','#e8c34c','#e7ae92','#d0b2e2'],
 reed:['#798c51','#647b48','#9eaa69'],
 pad:['#547d46','#73954c','#456f44']
};
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r*a.length))];
function facilityClear(x,z){return !townAt(x,z,1)&&!NON_TOWN_FACILITIES.some(f=>Math.abs(x-f.x)<f.w/2+1.8&&Math.abs(z-f.z)<f.d/2+1.8)}
export function generateScenicCell(ix,iz){
 const out=[];
 for(let k=0;k<3;k++){
  const px=(ix+.14+.72*hash(ix,iz,k*4+1))*CELL,pz=(iz+.14+.72*hash(ix,iz,k*4+2))*CELL,spread=2.1+1.5*hash(ix,iz,k*4+3);
  for(let i=0;i<16;i++){const n=k*16+i,a=hash(ix,iz,n+101)*Math.PI*2,r=Math.sqrt(hash(ix,iz,n+151))*spread,
   x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r,tile=tileAt(x,z);if(!tile||airfieldAt(x,z,5)||!facilityClear(x,z))continue;
   const road=nearestCountyRoad(x,z);if(nearRailPlan(x,z,4.1)||road&&road.distance<7.5)continue;
   const biome=biomeAt(x,z),h=heightAt(x,z),depth=waterDepthAt(x,z),v=hash(ix,iz,n+201),u=hash(ix,iz,n+259),s=hash(ix,iz,n+317),yaw=hash(ix,iz,n+397)*Math.PI*2;
   let type=null,size=0,c;
   if(depth>.08){
    if((biome==='lake'||biome==='wetland'||biome==='coast')&&depth<.42&&v<.56){type='reed';size=.52+.58*u;c=pick(palettes.reed,s)}
    else if((biome==='lake'||biome==='wetland')&&depth<.9&&v>.80){type='pad';size=.15+.18*u;c=pick(palettes.pad,s)}
    else continue
   }else{
    const slope=Math.hypot(heightAt(x+.8,z)-heightAt(x-.8,z),heightAt(x,z+.8)-heightAt(x,z-.8))/1.6;
    if(slope>.74||biome==='airport'||biome==='city')continue;
    const dry=tile.county==='ashen'||biome==='desert'||biome==='coast';const tone=visualGround(x,z,biome,slope);
    if(dry){if(v>.30)continue;type='grass';size=.15+.23*u;c=pick(palettes.dry,s)}
    else if(biome==='wetland'){if(v<.45){type='reed';size=.45+.62*u;c=pick(palettes.reed,s)}else if(v<.88){type='grass';size=.24+.30*u;c=pick(palettes.grass,s)}else{type='flower';size=.15+.18*u;c=pick(palettes.flower,s)}}
    else if(biome==='forest'||biome==='grassland'||biome==='mountain'||biome==='county-town'){
     if(v<.72){type='grass';size=.17+.35*u;c=pick(palettes.grass,s)}
     else if(v<.86&&biome==='forest'&&tone.meadow<.5){type='fern';size=.24+.25*u;c=pick(palettes.fern,s)}
     else if(v<.94&&slope<.40){type='flower';size=.16+.23*u;c=pick(palettes.flower,s)}
     else continue
    }else continue;
   }
   if(type)out.push({id:ix+','+iz+':'+n,tile:tile.id,x,z,y:type==='pad'?WATER_LEVEL+.018:h+.018,type,size,color:c,yaw,variant:hash(ix,iz,n+443)>.18?3:Math.floor(hash(ix,iz,n+441)*GRASS_SOURCES.length),biome,depth})
  }
 }
 return out;
}
export function scenicCells(focus,radius){const ix=Math.floor(focus.x/CELL),iz=Math.floor(focus.z/CELL),n=Math.ceil(radius/CELL),out=[];
 for(let x=ix-n;x<=ix+n;x++)for(let z=iz-n;z<=iz+n;z++){const d=Math.hypot(Math.max(x*CELL-focus.x,0,focus.x-(x+1)*CELL),Math.max(z*CELL-focus.z,0,focus.z-(z+1)*CELL));if(d<=radius)out.push({x,z,d,id:x+','+z})}return out.sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id))}
export function selectScenery(candidates,focus,{heading=null,activeTiles=null,pressure=0,quality='High'}={}){
 const tier=effectivePressure(pressure,quality),budget=SCENERY_TIERS[tier],out={grass:[],flower:[],fern:[],reed:[],pad:[]},hx=Number(heading?.x)||0,hz=Number(heading?.z)||0,h=Math.hypot(hx,hz);
 const eligible=[];for(const q of candidates){if(activeTiles&&!activeTiles.has(q.tile))continue;const x=q.x-focus.x,z=q.z-focus.z,d=Math.hypot(x,z);if(d>budget.radius||d>14&&h>.15&&(x*hx+z*hz)/(d*h)<-.18)continue;eligible.push({q,d})}
 eligible.sort((a,b)=>a.d-b.d||a.q.id.localeCompare(b.q.id));
 for(const {q,d} of eligible){if(d>budget.radius||out[q.type].length>=budget[q.type])continue;out[q.type].push(q)}
 return {tier,budget,out}
}
