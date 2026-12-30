import assert from 'node:assert/strict';
import {cameraArtTier,localCameraArt,nearestDistrict,PROP_CAP} from '../public/city-security-core.js';
assert.equal(cameraArtTier('Downtown'),'dense');assert.equal(cameraArtTier('Projects'),'light');assert.equal(cameraArtTier('Suburbs'),'light');assert.equal(cameraArtTier('Foundry Quarter'),'balanced');
const focus={x:22,z:22},dense=localCameraArt(focus,()=> 'Downtown',()=>true),light=localCameraArt(focus,()=> 'Projects',()=>true);
assert.ok(dense.length>light.length&&light.length>0);assert.ok(dense.length<=PROP_CAP);assert.deepEqual(dense,localCameraArt(focus,()=> 'Downtown',()=>true));assert.equal(localCameraArt(focus,()=> 'Downtown',()=>false).length,0);assert.equal(localCameraArt(focus,()=> 'Downtown',()=>true,3).length,3);
assert.equal(nearestDistrict(210,-40,{Projects:[210,-40],Downtown:[0,0]}),'Projects');
console.log('PASS district streetscape density, deterministic bounded camera art, collision filtering');
