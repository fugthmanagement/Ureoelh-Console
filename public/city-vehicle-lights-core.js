// Durable, simulation-side light state; renderers and future controls consume
// the same functions. Time is the existing game calendar, not wall clock.
export const LIGHT_MODES=Object.freeze(['auto','on','off']);
export const SIGNAL_MODES=Object.freeze(['auto','off','left','right','hazard']);
const mod=(n,m)=>((n%m)+m)%m;
export const drivingHour=clock=>mod(16+(Number(clock)||0)/40,24);
export const darkAt=clock=>{const h=drivingHour(clock);return h>=18||h<6};
export function lightProfile(id){let n=2166136261;for(const c of String(id??''))n=Math.imul(n^c.charCodeAt(0),16777619);const k=(n>>>0)%100;return k<68?'automatic':k<93?'manual':'forgetful'}
export function resolveHeadlights({clock=0,driver=false,profile='automatic',mode='auto'}={}){
 if(mode==='on')return !!driver;if(mode==='off')return false;if(!driver)return false;
 const h=drivingHour(clock);if(profile==='manual')return h>=18.45||h<6.25;if(profile==='forgetful')return false;return darkAt(clock);
}
// In the game's +Z vehicle frame, A/left steers toward +X.
const direction=d=>d>0?'left':'right',angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Predict the first meaningful turn, including the next waypoint before
// entering the intersection. Small lane-join doglegs cancel naturally.
export function routeTurn(position,yaw,waypoints,lookahead=15){
 if(!position||!Number.isFinite(position.x+position.z+yaw))return 'off';
 const pts=[position,...(waypoints||[]).filter(p=>Number.isFinite(p?.x+p?.z))],segments=[];
 for(let i=1;i<pts.length;i++){const dx=pts[i].x-pts[i-1].x,dz=pts[i].z-pts[i-1].z,len=Math.hypot(dx,dz);if(len>.7)segments.push({yaw:Math.atan2(dx,dz),len})}
 let walked=0,incoming=yaw;
 for(let i=0;i<segments.length&&walked<=lookahead;i++){const p=segments[i],next=segments[i+1],d=angle(p.yaw,incoming),strong=Math.abs(d)>.52;
  const alignment=p.len<5.4&&next&&Math.abs(angle(next.yaw,incoming))<.31;
  if(strong&&!alignment&&(p.len>3.2||!next||Math.abs(angle(next.yaw,incoming))>.52))return direction(d);
  if(!alignment&&p.len>2.5)incoming=p.yaw;walked+=p.len;
 }return 'off';
}
export function indicatorBits(mode,elapsed){const flash=mode!=='off'&&mode!=='auto'&&mod(elapsed,.90)<.45;return {left:flash&&(mode==='left'||mode==='hazard'),right:flash&&(mode==='right'||mode==='hazard'),flash}}
