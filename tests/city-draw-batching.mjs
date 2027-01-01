import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {installDrawBatching} from '../public/city-draw-batching.js';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,200);
camera.position.set(0,3,5);camera.lookAt(0,2,-20);camera.updateMatrixWorld(true);
const group=new T.Group();group.position.set(1,0,-15);group.rotation.y=.2;scene.add(group);
const list=[];
for(let i=0;i<18;i++){const m=new T.Mesh(new T.BoxGeometry(1+i*.1,2,1),new T.MeshStandardMaterial({color:i%2?0xaaaaaa:0x334455}));m.position.set((i%6)-3,i%3,0);m.scale.set(.8,1.2,.9);group.add(m);list.push(m)}
const glass=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.4}));group.add(glass);
const textured=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map:new T.Texture()}));group.add(textured);
const off=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#fff'}));off.position.z=75;scene.add(off);
scene.updateMatrixWorld(true);const expected=list.map(m=>m.matrixWorld.clone().scale(new T.Vector3(m.geometry.parameters.width,2,1)));
const budget=installDrawBatching({scene}),restore=budget.begin(camera);
assert.equal(budget.stats().batched,list.length);assert.equal(budget.stats().batches,1);assert.equal(budget.stats().culled,1);
const batch=scene.children.find(x=>x.userData.cityVisualOnly);assert.ok(batch?.isInstancedMesh);assert.equal(batch.count,18);
for(let i=0;i<list.length;i++){const transform=new T.Matrix4(),c=new T.Color();batch.getMatrixAt(i,transform);batch.getColorAt(i,c);for(let j=0;j<16;j++)assert.ok(Math.abs(transform.elements[j]-expected[i].elements[j])<1e-5);assert.ok(c.distanceTo?c.distanceTo(list[i].material.color)<1e-5:Math.abs(c.r-list[i].material.color.r)<1e-5);assert.equal(list[i].parent,group);assert.equal(list[i].visible,false)}
assert.ok(glass.visible&&textured.visible&&!off.visible);restore();assert.ok(list.every(m=>m.visible&&m.parent===group)&&off.visible);assert.ok(!batch.parent);
// A second camera can render all real meshes; another batch pass still works.
camera.position.set(0,3,80);camera.lookAt(0,0,70);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);const second=budget.begin(camera);second();assert.ok(list.every(m=>m.visible));
console.log('PASS render-only solid-color instancing, world transforms and colors, transparent/textured preservation, camera clipping and restoration');
