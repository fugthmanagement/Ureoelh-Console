import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {createFrameProfiler,installVisualBudget,RENDER_WEIGHTS} from '../public/city-render-performance.js';
const profile=createFrameProfiler();for(let i=0;i<61;i++){profile.frame(i*25,true);profile.sampleCPU(4);profile.sampleRender(2)}const p=profile.read(2000);assert.equal(p.fps,40);assert.equal(p.p95,25);assert.equal(p.cpuMs,4);assert.equal(p.renderMs,2);assert.ok(RENDER_WEIGHTS.actor>RENDER_WEIGHTS.terrain);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,2,.1,500);camera.position.set(0,2,0);camera.lookAt(0,1,-60);
const addActor=z=>{let g=new T.Group();g.position.set(0,0,z);g.h7={profile:{shirt:'#bbb',skin:'#987',pants:'#333',hairColor:'#111',shoe:'#ccc'}};scene.add(g);return g};
const hero=addActor(-2),near=addActor(-10),far=addActor(-38),offscreen=addActor(32),vehicle={g:new T.Group(),kind:{}};
scene.add(vehicle.g);vehicle.g.position.set(2,0,-44);
const box=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#567'}));box.position.set(10,4,-90);box.scale.set(12,8,12);scene.add(box);
const G={scene,camera,hero,cars:[vehicle],playing:true,renderBudget:{exterior:{near:42,draw:170}}},b={x:10,z:-90,w:12,d:12,h:8,parts:[box]};
const budget=installVisualBudget(G,[b]),original=scene.updateMatrixWorld;let restore=budget.begin({focus:hero.position,pressure:3});
assert.equal(hero.visible,true);assert.equal(near.visible,true);assert.equal(far.visible,false);assert.equal(offscreen.visible,false);assert.equal(vehicle.g.visible,false);assert.equal(box.visible,false);assert.ok(budget.stats().proxyParts>0);assert.equal(budget.stats().actors,1);assert.equal(budget.stats().vehicles,1);restore();assert.equal(scene.updateMatrixWorld,original);assert.ok([hero,near,far,offscreen,vehicle.g,box].every(o=>o.visible));
restore=budget.begin({focus:hero.position,pressure:3,interior:{roof:false}});assert.equal(budget.stats().actors,0);assert.equal(budget.stats().vehicles,0);restore();
console.log('PASS frame jitter profiler, weighted categories, nearby player/detail preserved, distant proxies and frustum masking restored, sealed interiors not proxied');
// Render-only solid-color optimization must not flatten any live rig.
const {installDrawBatching}=await import('../public/city-draw-batching.js');
const rigScene=new T.Scene(),rigCamera=new T.PerspectiveCamera(65,2,.1,100);rigCamera.position.set(0,2,6);rigCamera.lookAt(0,1,0);rigCamera.updateMatrixWorld(true);
const geom=new T.BoxGeometry(.3,.6,.3),mat=new T.MeshStandardMaterial({color:'#e0793f'}),rig=new T.Group();rig.h7={};
const rigParts=[],scenery=[];rigScene.add(rig);
for(let i=0;i<7;i++){const joint=new T.Group(),part=new T.Mesh(geom,mat);joint.position.set((i%3-1)*.3,1+(i%2)*.6,0);joint.add(part);rig.add(joint);rigParts.push(part)}
for(let i=0;i<5;i++){const mesh=new T.Mesh(geom,mat);mesh.position.set(i*.3-1,.4,-2);rigScene.add(mesh);scenery.push(mesh)}
rigScene.updateMatrixWorld(true);const batching=installDrawBatching({scene:rigScene}),undo=batching.begin(rigCamera);
assert.ok(rigParts.every(p=>p.visible),'all head, torso and limb nodes remain visible in draw pass');
assert.ok(scenery.every(p=>!p.visible),'ordinary meshes still use instancing');
assert.equal(batching.stats().batched,5);undo();assert.ok([...rigParts,...scenery].every(p=>p.visible));
console.log('PASS live articulated rigs retain independent meshes; static scene retains batching and restores visibility');
