// Deterministic fictional recreational boating around the resort. These are
// ambient NPC vessels, never player inventory or the ferry's passenger service.
import {waterDomain} from './city-boat-core.js?v=315';
export const RECREATION_BOATS=Object.freeze([
 Object.freeze({id:'lantern-sundown',name:'Sundown Yacht',mode:'anchored',x:-1238,z:326,yaw:.58,halfW:2.2,halfL:5.8,color:'#f4e8d3',trim:'#2f6473',passengers:4}),
 Object.freeze({id:'lantern-bluewater',name:'Bluewater Yacht',mode:'cruise',x:-1107,z:293,rx:22,rz:12,period:34,phase:7,halfW:1.95,halfL:5.1,color:'#e5eaeb',trim:'#547991',passengers:3}),
 Object.freeze({id:'lantern-seaglass',name:'Seaglass Cruiser',mode:'cruise',x:-1264,z:292,rx:24,rz:13,period:40,phase:13,halfW:1.6,halfL:4.3,color:'#f0ddc0',trim:'#638b83',passengers:2})
]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
export function recreationPose(spec,t=0){if(spec.mode==='anchored')return{x:spec.x,z:spec.z,yaw:spec.yaw,speed:0,party:true};const a=(Number(t)||0)/spec.period*TAU,z=Math.cos(a)*spec.rz,x=Math.sin(a)*spec.rx,dx=Math.cos(a)*spec.rx*TAU/spec.period,dz=-Math.sin(a)*spec.rz*TAU/spec.period;return{x:spec.x+x,z:spec.z+z,yaw:Math.atan2(dx,dz),speed:Math.hypot(dx,dz),party:true}}
export function recreationHullClear(spec,p,wet,obstacles=[]){if(!p||!Number.isFinite(p.x+p.z+p.yaw))return false;const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);for(const x of [-spec.halfW,0,spec.halfW])for(const z of [-spec.halfL,0,spec.halfL]){const qx=p.x+x*cs+z*sn,qz=p.z-x*sn+z*cs;if(!waterDomain('coast',qx,qz)||!wet('coast',qx,qz))return false}return obstacles.every(o=>Math.hypot(p.x-o.x,p.z-o.z)>Math.max(spec.halfL,spec.halfW)+(o.radius||1.9)+.7)}
export function createRecreationState(){return RECREATION_BOATS.map(spec=>({spec,id:spec.id,elapsed:spec.phase||0,pose:recreationPose(spec,spec.phase||0),waiting:false}))}
// Follow a smoothly turning authored route with a swept real-depth test. Stop
// instead of jumping when a player, ferry or another yacht crosses the route.
export function advanceRecreation(row,dt,wet,obstacles=[]){const spec=row.spec,elapsed=row.elapsed,step=clamp(Number(dt)||0,0,.1);if(!step||spec.mode==='anchored')return row.pose;const target=recreationPose(spec,elapsed+step),n=Math.max(1,Math.ceil(Math.hypot(target.x-row.pose.x,target.z-row.pose.z)/.25));let last=row.pose,progress=elapsed;for(let i=1;i<=n;i++){const t=elapsed+step*i/n,p=recreationPose(spec,t);if(!recreationHullClear(spec,p,wet,obstacles)){row.waiting=true;row.elapsed=progress;row.pose={...last,speed:0};return row.pose}last=p;progress=t}row.waiting=false;row.elapsed=progress;return row.pose=last}
export const recreationalObstacle=row=>({x:row.pose.x,z:row.pose.z,radius:row.spec.halfL});
