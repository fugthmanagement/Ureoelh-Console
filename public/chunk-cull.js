/* Shared chunk culling: draw a circle around the player plus what the camera faces. Visibility is restored right after the draw, so game logic is unaffected. */
(()=>{const cache=new WeakMap();let T=null;
function bounds(o){let b=cache.get(o);if(b)return b;let min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];o.updateMatrixWorld(true);o.traverse(m=>{const g=m.geometry;if(!g||m.isSprite||m.isInstancedMesh)return;if(!g.boundingBox)g.computeBoundingBox();const e=m.matrixWorld.elements,lo=g.boundingBox.min,hi=g.boundingBox.max;for(let i=0;i<8;i++){const x=i&1?hi.x:lo.x,y=i&2?hi.y:lo.y,z=i&4?hi.z:lo.z,w=[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];for(let k=0;k<3;k++){min[k]=Math.min(min[k],w[k]);max[k]=Math.max(max[k],w[k])}}});
 b=min[0]>max[0]?{skip:true}:{dx:(min[0]+max[0])/2-o.position.x,dz:(min[2]+max[2])/2-o.position.z,r:Math.hypot(max[0]-min[0],max[2]-min[2])/2};cache.set(o,b);return b}
const api={hidden:0,triangles:0,render(renderer,scene,camera,root=scene,focus=null,near=45,view=140){
 const off=[],c=camera.position,f=focus||c,e=camera.matrixWorld.elements;let fx=-e[8],fz=-e[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;
 const high=c.y-(f.y||0)>40;
 if(!high)for(const o of root.children){if(!o.visible||o.isLight||o.isCamera||o.isPoints||o.userData.noCull)continue;const b=bounds(o);if(b.skip||b.r>60)continue;
  const x=o.position.x+b.dx,z=o.position.z+b.dz;if(Math.hypot(x-f.x,z-f.z)-b.r<near)continue;const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz);if(d-b.r<view&&dx*fx+dz*fz+b.r>d*.3)continue;o.visible=false;off.push(o)}
 try{renderer.render(scene,camera)}finally{for(const o of off)o.visible=true}api.hidden=off.length;api.triangles=renderer.info.render.triangles}};
window.ChunkCull=api})();
