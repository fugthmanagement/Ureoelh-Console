import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {makeH7,makeH7ViewArms,reachH7View} from '../public/city-h7.js';
const hero=makeH7('#d96b2b',{hero:true,skin:'#8d5a3b'}),view=makeH7ViewArms(hero),V=(x,y,z)=>new T.Vector3(x,y,z);
assert.equal(view.arms.length,2);assert.ok(view.arms.every(a=>a.fingers.length===4&&a.thumb&&a.elbow&&a.wrist&&a.grip));assert.equal(view.root.userData.h7ViewArms,true);
for(let i=0;i<2;i++){const sign=i?1:-1,shoulder=V(sign*.30,-.39,.045),wrist=V(sign*.215,-.21,-.39);reachH7View(view,i,{shoulder,wrist,handAxis:V(0,-.1,-1),curl:.76});view.root.updateMatrixWorld(true);
 const a=view.arms[i],p=a.g.getWorldPosition(V(0,0,0)),e=a.elbow.getWorldPosition(V(0,0,0)),w=a.wrist.getWorldPosition(V(0,0,0));
 assert.ok(Math.abs(p.distanceTo(e)-.32)<1e-5);assert.ok(Math.abs(e.distanceTo(w)-.267)<1e-5);assert.ok(w.distanceTo(wrist)<1e-4);assert.ok(a.fingers[0].base.rotation.x<-.5);assert.equal(a.g.scale.y,1);
 reachH7View(view,i,{shoulder,wrist:V(0,0,-2),curl:.8});view.root.updateMatrixWorld(true);assert.ok(a.wrist.getWorldPosition(V(0,0,0)).distanceTo(p)<.59);
}
hero.children[0].material=new T.MeshStandardMaterial({color:'#123456'});view.sync(hero);assert.equal(view.sleeveMat.color.getHexString(),'123456');assert.equal(view.skinMat.color.getHexString(),'8d5a3b');
console.log('PASS same articulated H7 arm builder, joint lengths, reach clamping, fingers, actual avatar materials');
