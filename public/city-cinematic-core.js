// Cinematic camera geometry uses only sampled, collision-safe shots and swept
// transitions. The engine supplies world/room collision tests.
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function segmentClear(a,b,blocked,step=.19,start=0){
 const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),n=Math.max(1,Math.ceil(d/step));
 for(let i=Math.max(1,Math.ceil(start*n));i<=n;i++){const k=i/n;if(blocked({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k}))return false}return true;
}
export function chooseShot(focus,{heading,range,height,previousHeading=heading,blocked,low=-Infinity,high=Infinity}){
 const clamp=(x)=>Math.max(low,Math.min(high,x)),target={...focus,y:clamp(focus.y)},sample=(a,r)=>({x:focus.x+Math.sin(a)*r,y:clamp(height),z:focus.z+Math.cos(a)*r});
 const direct=sample(heading,range);if(Math.abs(angle(heading,previousHeading))<.32&&!blocked(direct)&&segmentClear(target,direct,blocked,.22,.02))return{position:direct,heading,score:0};
 const offsets=[0,.36,-.36,.75,-.75,1.15,-1.15,1.57,-1.57,2.1,-2.1,Math.PI],candidates=[];
 for(const off of offsets){const a=heading+off;for(const r of [range,range*.76,range*.52,range*.28,.42]){if(r<.30)continue;const p=sample(a,r);if(blocked(p)||!segmentClear(target,p,blocked,.20,.02))continue;
  candidates.push({position:p,heading:a,score:Math.abs(off)*.9+(range-r)*.38+Math.abs(angle(a,previousHeading))*.40});break}}
 candidates.sort((a,b)=>a.score-b.score);return candidates[0]||null;
}
export function transitionShot(current,desired,dt,blocked){
 const alpha=1-Math.exp(-Math.max(0,dt)*5.5),next={x:current.x+(desired.x-current.x)*alpha,y:current.y+(desired.y-current.y)*alpha,z:current.z+(desired.z-current.z)*alpha};
 // Do not animate through walls. Cutting is intentional when shot continuity
 // is impossible (e.g. camera changes to a different room).
 return !blocked(current)&&!blocked(next)&&segmentClear(current,next,blocked)?next:desired;
}
