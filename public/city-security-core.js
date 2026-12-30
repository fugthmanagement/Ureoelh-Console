// Fictional streetscape art density only. Not a coverage, detection, or surveillance model.
const HIGH=new Set(['Downtown','Strip','Grand Market','Northgate Commons','Civic District']);
const LOW=new Set(['Projects','Suburbs','Lakeside','Northeast Lakeside','Westhaven','Sunset Acres','Pinewood Reserve','Westwood','Maple Heights','Eastside Commons','Vista Gardens','Cypress Park','Harbor View']);
export const cameraArtTier=d=>HIGH.has(d)?'dense':LOW.has(d)?'light':'balanced';
const ratio=t=>t==='dense'?.88:t==='light'?.24:.52;
const rnd=(i,j,k)=>{let n=Math.imul(i+301,73856093)^Math.imul(j+521,19349663)^Math.imul(k+811,83492791);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296};
export function nearestDistrict(x,z,centers){let name='Downtown',best=Infinity;for(const [k,[cx,cz]] of Object.entries(centers)){const d=(cx-x)**2+(cz-z)**2;if(d<best){best=d;name=k}}return name}
export const PROP_CAP=18;
export function localCameraArt(position,districtAt,accept,cap=PROP_CAP){
 const x=Math.round((position.x-22)/44),z=Math.round((position.z-22)/44),out=[];
 for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++)for(let k=0;k<4;k++){
  const px=i*44+22+(k%2?8.15:-8.15),pz=j*44+22+(k>=2?8.15:-8.15),d=Math.hypot(px-position.x,pz-position.z);
  if(d>75||rnd(i,j,k)>=ratio(cameraArtTier(districtAt(px,pz)))||!accept(px,pz))continue;
  out.push({x:px,z:pz,variant:rnd(i,j,40+k),distance:d});
 }
 return out.sort((a,b)=>a.distance-b.distance).slice(0,Math.min(PROP_CAP,Math.max(0,cap)));
}
