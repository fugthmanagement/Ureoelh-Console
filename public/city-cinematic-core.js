// Collision-safe film camera. Start along the intended portrait bearing and
// shorten the boom before considering other angles; never interpolate through a wall.
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const point=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k});
export function segmentClear(a,b,blocked,step=.12,start=0){
 const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),n=Math.max(1,Math.ceil(d/step));
 for(let i=Math.max(1,Math.ceil(start*n));i<=n;i++)if(blocked(point(a,b,i/n)))return false;
 return true;
}
// First obstruction, not the last free point behind it. Binary refinement gives
// stable sub-step zoom at a wall instead of oscillating between coarse distances.
function freeBoom(focus,end,blocked){
 const d=Math.hypot(end.x-focus.x,end.y-focus.y,end.z-focus.z),n=Math.max(1,Math.ceil(d/.12));let last=0;
 for(let i=1;i<=n;i++){const k=i/n;if(blocked(point(focus,end,k))){let lo=last,hi=k;for(let j=0;j<6;j++){const mid=(lo+hi)/2;if(blocked(point(focus,end,mid)))hi=mid;else lo=mid}return Math.max(0,lo-.035/Math.max(d,.01))}last=k}
 return 1;
}
export function chooseShot(focus,{heading,range,height,previousHeading=heading,blocked,low=-Infinity,high=Infinity}){
 const clamp=(x)=>Math.max(low,Math.min(high,x)),target={...focus,y:clamp(focus.y)},sample=(a)=>({x:focus.x+Math.sin(a)*range,y:clamp(height),z:focus.z+Math.cos(a)*range});
 const candidate=a=>{const end=sample(a),k=freeBoom(target,end,blocked),r=k*range,p=point(target,end,k);if(r<.34||blocked(p))return null;return{position:p,heading:a,range:r,score:Math.abs(angle(a,heading))*1.4+(range-r)*.20+Math.abs(angle(a,previousHeading))*.65}};
 // A nearer shot on the requested side is better than a long shot on the wrong
 // side of a wall. Alternative headings are reserved for genuinely tight spots.
 const direct=candidate(heading);if(direct&&direct.range>=Math.min(1.0,range*.48))return direct;
 const offsets=[.26,-.26,.58,-.58,.95,-.95,1.4,-1.4,1.85,-1.85,2.45,-2.45,Math.PI];const candidates=[direct,candidate(previousHeading),...offsets.map(off=>candidate(heading+off))].filter(Boolean);
 candidates.sort((a,b)=>a.score-b.score);return candidates[0]||null;
}
export function transitionShot(current,desired,dt,blocked){
 const alpha=1-Math.exp(-Math.max(0,dt)*7),next=point(current,desired,alpha);
 // A cut is permitted only if the previous camera cannot reach the desired
 // position without crossing geometry. This is never a visible travel through it.
 return !blocked(current)&&!blocked(next)&&segmentClear(current,next,blocked)?next:desired;
}
