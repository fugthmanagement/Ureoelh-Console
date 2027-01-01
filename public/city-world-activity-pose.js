// Apply a temporary articulated layer; restore only fields still owned by it.
import {gestureFrame} from './city-world-activity-core.js?v=324';
const prior=new WeakMap();
export function clearActivityPose(g){const rows=prior.get(g);if(rows){for(const row of rows)if(Math.abs(row.rotation[row.axis]-row.applied)<.00001)row.rotation[row.axis]=row.before;prior.delete(g)}}
export function applyActivityPose(g,t,seated=false){
 clearActivityPose(g);const cue=g?.userData?.worldActivityPose,r=g?.h7;
 if(!cue||!r||g.userData.isPlayer||cue.expires<t||r.poseUntil>t||g.userData.fall>0||g.userData.swimming)return false;
 const sitting=seated||!!g.userData.cityVehicleSeat,walking=!sitting&&r.velocity>.8,kind=sitting||walking?'head-bop':cue.kind;
 const f=gestureFrame(cue.style,kind,t,cue.offset),rows=[],write=(rot,axis,v)=>{if(!rot)return;rows.push({rotation:rot,axis,before:rot[axis],applied:v});rot[axis]=v};
 const driving=g.userData.cityVehicleSeat?.role==='driver'&&g.userData.cityDrivePose;
 if(driving){if((driving.reverse||0)<.45){write(r.head.rotation,'x',r.head.rotation.x+f.headX*.55);write(r.head.rotation,'z',f.headZ*.45)}}else{write(r.head.rotation,'x',f.headX);write(r.head.rotation,'y',f.headY);write(r.head.rotation,'z',f.headZ)}
 if(kind!=='head-bop')for(let i=0;i<2;i++){const a=r.arms[i],l=r.legs[i],j=f.arms[i];write(a.g.rotation,'x',j.x);write(a.g.rotation,'z',j.z);write(a.elbow.rotation,'x',j.elbow);write(l.knee.rotation,'x',f.legs[i]);write(l.ankle.rotation,'x',-f.legs[i]*.4)}
 prior.set(g,rows);return true
}
