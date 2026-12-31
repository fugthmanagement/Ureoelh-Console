// Fictional road classes for the existing Ashen County graph, with no new
// coordinates or save-key changes. Out-of-town highway intersections are
// yield/merge reservations, not signal-controlled pedestrian streets.
import {townAt} from './city-county-towns-core.js?v=321';
export const ashenPoint=p=>!!p&&Number.isFinite(p.x+p.z)&&p.x>=-1558&&p.x<=418&&p.z<-742&&p.z>=-1650;
const close=(v,refs)=>refs.some(n=>Math.abs(v-n)<.12);
const mainX=[-374,-110,154,330],mainZ=[-825,-1060,-1420,-1580];
export function roadProfile(a,b,p={x:(a.x+b.x)/2,z:(a.z+b.z)/2}){
 if(!ashenPoint(p))return {kind:'street',speed:15,width:12,lane:2.3};
 const town=townAt(p.x,p.z,9);
 if(town?.county==='ashen')return {kind:'town',name:town.name,speed:12,width:12,lane:2.3};
 const ns=Math.abs(a.x-b.x)<.15&&close(a.x,mainX),ew=Math.abs(a.z-b.z)<.15&&close(a.z,mainZ);
 const highway=ns||ew||Math.hypot(a.x-b.x,a.z-b.z)>120;
 return highway?{kind:'highway',speed:25,width:14,lane:2.75,name:'Ashen County Highway'}:{kind:'connector',speed:18,width:12,lane:2.3,name:'Ashen County Connector'}
}
export function junctionPolicy(p,neighbors=[]){
 if(neighbors.length<3)return null;
 if(!ashenPoint(p))return {kind:neighbors.length===3&&(Math.abs(p.x)>150||Math.abs(p.z)>150)&&Math.abs(Math.round(p.x*11+p.z*7))%3===0?'stop':'signal'};
 if(townAt(p.x,p.z,3)?.county==='ashen')return {kind:neighbors.length===3?'stop':'signal'};
 // Highest number of highway approaches wins at an open merge. Equal
 // arterials use the shared first-entry reservation rather than artificial red.
 const counts={ns:0,ew:0};for(const q of neighbors){let axis=Math.abs(q.x-p.x)>Math.abs(q.z-p.z)?'ew':'ns';if(roadProfile(p,q,{x:p.x+(q.x-p.x)*.25,z:p.z+(q.z-p.z)*.25}).kind==='highway')counts[axis]++}
 const priority=counts.ns===counts.ew?null:counts.ns>counts.ew?'ns':'ew';return {kind:'merge',priority}
}
export const legitimateWait=reason=>['signal','stop-sign','pedestrian','pedestrian-crossing','police','siren-yield','rail-crossing','intersection','merge-yield'].includes(reason);
// Four-direction scan in the simulation's local forward frame. A candidate
// never authorizes motion on its own: runtime's swept geometry/people/vehicle
// predicate must clear the entire path.
export function recoveryCandidates(p,yaw,isClear,{side=3.45,back=3.2}={}){
 const fx=Math.sin(yaw),fz=Math.cos(yaw),lx=Math.cos(yaw),lz=-Math.sin(yaw),q=(f,s)=>({x:p.x+fx*f+lx*s,z:p.z+fz*f+lz*s,y:p.y||0});
 const probes={front:q(4,0),left:q(1.5,side),right:q(1.5,-side),back:q(-back,0)};
 return {...Object.fromEntries(Object.entries(probes).map(([k,v])=>[k,{point:v,clear:!!isClear(p,v,k==='back'?yaw:Math.atan2(v.x-p.x,v.z-p.z))}]))}
}
