/* Solid walls, houses and trees. Flat 2D collision built from the meshes in the world. */
(function(root){let boxes=[];
function build(T,world,height){boxes=[];world.updateMatrixWorld(true);const b=new T.Box3();world.traverse(o=>{const g=o.geometry,p=g?.parameters;if(!p)return;const wall=g.type==='BoxGeometry'&&p.height>=1.5&&p.width<100&&p.depth<100,trunk=g.type==='CylinderGeometry'&&p.height>=3,peak=g.type==='ConeGeometry'&&p.radius>=15;if(!wall&&!trunk&&!peak)return;b.setFromObject(o);const y=height((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2);if(b.max.y<y+1||b.min.y>y+2.5)return;boxes.push({x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,top:b.max.y-y})});return boxes.length}
/* Push a circle of radius r out of every box. smallOnly: ignore long city walls (AI has no path-finding yet). */
function push(a,r=.5,smallOnly=false,alt=0){let hit=false;for(const c of boxes){if(alt>0&&alt>(c.top===undefined?6:c.top)+.3)continue;if(smallOnly&&(c.x1-c.x0>16||c.z1-c.z0>16))continue;const x0=c.x0-r,x1=c.x1+r,z0=c.z0-r,z1=c.z1+r;if(a.x<=x0||a.x>=x1||a.z<=z0||a.z>=z1)continue;const d=[a.x-x0,x1-a.x,a.z-z0,z1-a.z],i=d.indexOf(Math.min(...d));if(i===0)a.x=x0;else if(i===1)a.x=x1;else if(i===2)a.z=z0;else a.z=z1;hit=true}return hit}

/* Path-finding: 2 m grid over the solid boxes, A* with line-of-sight shortcut so walking NPCs and fleeing NPCs go around walls and mountains. */
const CELL=2,HALF=110,N=HALF*2;let grid=null,gv=-1,ver=0,budget=0;
function gridBuild(){grid=new Uint8Array(N*N);for(const c of boxes){const x0=Math.max(0,Math.floor((c.x0-.7)/CELL)+HALF),x1=Math.min(N-1,Math.floor((c.x1+.7)/CELL)+HALF),z0=Math.max(0,Math.floor((c.z0-.7)/CELL)+HALF),z1=Math.min(N-1,Math.floor((c.z1+.7)/CELL)+HALF);for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)grid[j*N+i]=1}gv=boxes.length}
const cx=v=>Math.max(0,Math.min(N-1,Math.floor(v/CELL)+HALF)),wc=i=>(i-HALF+.5)*CELL;
function blocked(x,z){if(!grid||gv!==boxes.length)gridBuild();return grid[cx(z)*N+cx(x)]===1}
function clear(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/1.2);for(let i=1;i<=n;i++){const k=i/n;if(blocked(a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k))return false}return true}
function free(x,z){if(!blocked(x,z))return {x,z};for(let r=2;r<30;r+=2)for(let a=0;a<8;a++){const px=x+Math.cos(a*.785)*r,pz=z+Math.sin(a*.785)*r;if(!blocked(px,pz))return {x:px,z:pz}}return {x,z}}
function astar(a,b){const s=free(a.x,a.z),g=free(b.x,b.z),si=cx(s.z)*N+cx(s.x),gi=cx(g.z)*N+cx(g.x);if(si===gi)return [g];const came=new Map([[si,-1]]),cost=new Map([[si,0]]),open=[[0,si]];let guard=0;
 while(open.length&&guard++<1800){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const [,cur]=open.splice(bi,1)[0];if(cur===gi)break;const x=cur%N,z=(cur-x)/N;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=N||nz>=N)continue;const ni=nz*N+nx;if(grid[ni]===1&&ni!==gi)continue;if(dx&&dz&&(grid[z*N+nx]===1||grid[nz*N+x]===1))continue;const c=cost.get(cur)+(dx&&dz?1.41:1);if(!cost.has(ni)||c<cost.get(ni)){cost.set(ni,c);came.set(ni,cur);open.push([c+Math.hypot(gi%N-nx,(gi-gi%N)/N-nz),ni])}}}
 if(!came.has(gi))return null;const out=[];for(let i=gi;i!==-1&&i!==si;i=came.get(i))out.push({x:wc(i%N),z:wc((i-i%N)/N)});out.reverse();out.push(g);
 const sm=[];let from=s;for(let i=0;i<out.length;i++){const nxt=out[i+1];if(!nxt||!clear(from,nxt)){sm.push(out[i]);from=out[i]}}return sm}
/* Next waypoint for n heading to p. Straight line when clear, otherwise cached A* route. */
function waypoint(n,p){if(clear(n,p)){n._nav=null;return p}let r=n._nav;const now=(root.performance?performance.now():Date.now());if(!r||Math.hypot(r.gx-p.x,r.gz-p.z)>6||now-r.t>4000){if(budget++>3)return r?(r.pts[0]||p):p;const pts=astar(n,p);r={gx:p.x,gz:p.z,t:now,pts:pts||[]};Object.defineProperty(n,'_nav',{value:r,writable:true,configurable:true,enumerable:false})}while(r.pts.length&&Math.hypot(r.pts[0].x-n.x,r.pts[0].z-n.z)<1.6)r.pts.shift();return r.pts[0]||p}
const frame=()=>{budget=0};function repath(n){if(n&&n._nav){n._nav.t=0;n._nav.pts=[];delete n._nav}budget=0}
const add=c=>{boxes.push(c);gv=-1};const removeTag=tag=>{for(let i=boxes.length-1;i>=0;i--)if(boxes[i].tag===tag)boxes.splice(i,1);gv=-1};
root.MurimSolid={removeTag,add,build,push,waypoint,free,blocked,clear,frame,repath,set:v=>boxes=v}})(typeof window==='undefined'?globalThis:window);
