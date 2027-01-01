import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {h7Stride,sampleH7Gait,makeH7,walkH7,tickH7,poseH7} from '../public/city-h7.js';
const PAIRS=240,TAU=Math.PI*2;let worst=0,worstSlide=0,swingPeak=0,maxDrop=0;
for(const run of [0,.25,.65,1])for(const blend of [.25,.6,1]){
 let previous=null;
 for(let i=0;i<=PAIRS;i++){
  const phase=i/PAIRS*TAU,v=sampleH7Gait(phase,blend,run);
  assert.ok(Number.isFinite(v.hipY)&&v.hipY>.60&&v.hipY<.93);
  maxDrop=Math.max(maxDrop,v.drop);
  for(let j=0;j<2;j++){
   const q=v.legs[j],y=v.hipY-.37*Math.cos(q.thigh)-.361*Math.cos(q.thigh+q.knee),
    z=v.pelvisZ-.37*Math.sin(q.thigh)-.361*Math.sin(q.thigh+q.knee);
   assert.ok(Math.abs(z-q.z)<1e-7,'ankle forward target reached without silent clamping');
   assert.ok(Math.abs(y-q.y)<1e-7,'ankle height target reached without floating');
   assert.ok(Math.abs(q.thigh+q.knee+q.ankle-q.pitch)<1e-7);
   const bottom=Math.min(-.164*Math.cos(q.pitch)-(q.pitch>=0?.1425:-.0925)*Math.sin(q.pitch),-.167*Math.cos(q.pitch)-(q.pitch>=0?.2855:.1245)*Math.sin(q.pitch)),clearance=y+bottom;
   if(q.stance){worst=Math.max(worst,Math.abs(clearance));assert.ok(Math.abs(clearance)<1e-7,'planted shoe sole lies on the floor');if(blend===1&&previous?.legs[j].stance&&q.u>previous.legs[j].u){const slip=Math.abs(q.z-previous.legs[j].z+h7Stride(run)/PAIRS);worstSlide=Math.max(worstSlide,slip);assert.ok(slip<1e-7,'stance shoe stationary in world coordinate at constant run speed');}}
   else {swingPeak=Math.max(swingPeak,clearance);assert.ok(clearance>=-1e-7,'swing shoe does not tunnel below ground');}
   if(i===0&&j===0)assert.ok(q.thigh<0&&q.swing>0,'forward leg and opposite arm advance together');
  }
  previous=v;
 }
}
const g=makeH7('#333333',{hero:true}),motion={speed:2.9,dt:.12,sprintBlend:0,phase:.3,airborne:false,idle:0,turnRate:0};
walkH7(g,true,1,9,motion);tickH7(g,1,.12,{hero:true,look:{yaw:0,pitch:0},motion});g.updateMatrixWorld(true);
assert.ok(g.h7.torso.rotation.x<0,'forward torso lean on +Z-facing rig');
const r=g.h7;for(let i=0;i<2;i++){const q=r.gaitVisual.legs[i],ankle=r.legs[i].ankle.getWorldPosition(new T.Vector3());if(q.stance)assert.ok(Math.abs(ankle.y-q.y)<1e-5);}
poseH7(g,'stomp',2,1,.6);walkH7(g,false,2.3,9,{...motion,speed:0});tickH7(g,2.3,.12,{hero:true,motion:{...motion,speed:0},look:{yaw:0,pitch:0}});assert.ok(r.legs[1].knee.rotation.x>.9,'explicit existing ground-contact pose survives the gait');
const npc=makeH7('#222222');npc.userData.cityGroundPose='settled';npc.legs[0].rotation.x=.8;walkH7(npc,true,1);tickH7(npc,1,.1);assert.equal(npc.legs[0].rotation.x,.8,'grounded NPC is not reanimated by a locomotion caller');
console.log('PASS continuous H7 stance contacts, no planted-foot travel at steady stride, opposed arm swing, forward lean, ground pose and context priority',{worst,worstSlide,swingPeak,maxDrop});
