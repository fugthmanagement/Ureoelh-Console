/* Solid walls, houses and trees. Flat 2D collision built from the meshes in the world. */
(function(root){let boxes=[];
function build(T,world,height){boxes=[];world.updateMatrixWorld(true);const b=new T.Box3();world.traverse(o=>{const g=o.geometry,p=g?.parameters;if(!p)return;const wall=g.type==='BoxGeometry'&&p.height>=1.5&&p.width<100&&p.depth<100,trunk=g.type==='CylinderGeometry'&&p.height>=3,peak=g.type==='ConeGeometry'&&p.radius>=15;if(!wall&&!trunk&&!peak)return;b.setFromObject(o);const y=height((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2);if(b.max.y<y+1||b.min.y>y+2.5)return;boxes.push({x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z})});return boxes.length}
/* Push a circle of radius r out of every box. smallOnly: ignore long city walls (AI has no path-finding yet). */
function push(a,r=.5,smallOnly=false){let hit=false;for(const c of boxes){if(smallOnly&&(c.x1-c.x0>16||c.z1-c.z0>16))continue;const x0=c.x0-r,x1=c.x1+r,z0=c.z0-r,z1=c.z1+r;if(a.x<=x0||a.x>=x1||a.z<=z0||a.z>=z1)continue;const d=[a.x-x0,x1-a.x,a.z-z0,z1-a.z],i=d.indexOf(Math.min(...d));if(i===0)a.x=x0;else if(i===1)a.x=x1;else if(i===2)a.z=z0;else a.z=z1;hit=true}return hit}
const add=c=>boxes.push(c);
root.MurimSolid={add,build,push,set:v=>boxes=v}})(typeof window==='undefined'?globalThis:window);
