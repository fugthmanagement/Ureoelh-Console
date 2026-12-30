import assert from 'node:assert/strict';
import {makeH7,setH7Face,H7_FACE_VARIANTS,styleH7,makeH7ViewArms} from '../public/city-h7.js';
const g=makeH7('#28445b',{hero:true,skin:'#8d5a3b',hairColor:'#14100e',face:0}),original=g.h7.faceBody.geometry,head=g.h7.head,arms=g.arms.slice(),hair=g.h7.hair.mesh;
assert.equal(H7_FACE_VARIANTS,6);assert.equal(g.h7.profile.face,0);assert.equal(g.h7.faceBody.name,'head block');assert.ok(g.h7.faceBody.geometry.index.count>36);assert.ok(g.h7.facial.geometry.attributes.color.count>0);
for(let i=0;i<H7_FACE_VARIANTS;i++){assert.ok(setH7Face(g,i));assert.equal(g.h7.profile.face,i);assert.equal(g.h7.head,head);assert.equal(g.h7.hair.mesh,hair);assert.deepEqual(g.arms,arms);assert.ok(g.h7.faceBody.geometry.attributes.position.count<150)}
assert.notEqual(original,g.h7.faceBody.geometry);assert.ok(setH7Face(g,999));assert.equal(g.h7.profile.face,0);assert.equal(g.h7.faceBody.geometry,original);
styleH7(g,'Middle-part dreads');assert.equal(g.h7.profile.face,0);assert.equal(g.h7.hair.mesh,hair);
const view=makeH7ViewArms(g),arm=g.h7.arms[0].g.getObjectByName('left forearm'),fp=view.arms[0].g.getObjectByName('left forearm');arm.material=g.children[0].material;view.sync(g);assert.equal(fp.material,view.sleeveMat);arm.material=g.h7.arms[0].palm.material;view.sync(g);assert.equal(fp.material,view.skinMat);
console.log('PASS six shared face variants, no joint/hair replacement, bounded face mesh, actual first-person sleeve colors');
