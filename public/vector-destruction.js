// Vector Strike arcade scenery damage. Cosmetic collapse animation is independent
// of the movement loop: effects run at 10Hz with a two-building animation budget.
export function createDestruction(T,{scene,removeWalls,onRuin,ground=()=>0}){
 const buildings=[],pending=new Map(),active=[],effects=[];
 const unit=new T.BoxGeometry(1,1,1),mat=new T.MeshLambertMaterial({color:'#77746a'}),cutMat=new T.MeshBasicMaterial({color:'#e2a465'}),dark=new T.MeshLambertMaterial({color:'#393d3b'}),rubbleMat=new T.MeshLambertMaterial({color:'#85817c'}),dummy=new T.Object3D();
 let elapsed=0,serial=0;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),block=(g,material,x,y,z,w,h,d)=>{const m=new T.Mesh(unit,material);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m};
 const root=(b)=>{const g=new T.Group();g.position.set(b.x,b.y,b.z);g.userData.vectorStatic={x:b.x,z:b.z,r:Math.hypot(b.w,b.d,b.h)/2+2};g.name='Vector Arcade building damage '+b.id;scene.add(g);effects.push(g);return g};
 function register({x,z,w,d,h,visual,walls=[],mapTag}){
  const b={id:++serial,x,z,y:ground(x,z),w,d,h,visual,walls:Array.isArray(walls)?walls.filter(Boolean):[walls].filter(Boolean),mapTag,
   health:100,maxHealth:100,state:'intact',cutY:h*.45,cut:null,collapse:null};
  b.setVisual=o=>{if(b.state==='collapsed'||b.state==='collapsing')return false;b.visual=o;return true};
  buildings.push(b);return b
 }
 // Standard bounded game-space segment/AABB intersection. No actor, blast or
 // real-world physical calculations are involved.
 function intersect(b,a,z){let lo=0,hi=1;const x=b.x,z0=b.z,y=b.y;
  for(const [k,min,max] of [['x',x-b.w*.5,x+b.w*.5],['y',y,y+b.h+0.4],['z',z0-b.d*.5,z0+b.d*.5]]){
   const dir=z[k]-a[k];if(Math.abs(dir)<1e-8){if(a[k]<min||a[k]>max)return null;continue}
   let p=(min-a[k])/dir,q=(max-a[k])/dir;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)return null;
  }return lo;
 }
 function damageRay(a,z,amount=12){if(!a||!z||!Number.isFinite(amount)||amount<=0)return null;let first=null,at=Infinity;
  for(const b of buildings){if(b.state==='collapsed')continue;const u=intersect(b,a,z);if(u!==null&&u<at){at=u;first=b}}
  if(!first)return null;const p=a.clone().lerp(z,at),q=pending.get(first);
  if(first.state!=='collapsing')pending.set(first,{damage:Math.min(100,(q?.damage||0)+Math.min(amount,100)),y:clamp(p.y-first.y,.35,.81*first.h)});
  return {point:p,buildingId:first.id};
 }
 function showCut(b){if(b.cut)return;b.cut=root(b);const g=b.cut;
  // Thin luminous game effect across the original art, disappears when the
  // stylized two-section silhouette replaces it for the fall animation.
  for(const s of [-1,1]){
   block(g,dark,0,b.cutY,s*(b.d/2+.035),b.w+.20,.22,.12);
   block(g,cutMat,0,b.cutY+.025,s*(b.d/2+.10),b.w+.26,.065,.035);
   block(g,dark,s*(b.w/2+.035),b.cutY,0,.12,.22,b.d+.20);
   block(g,cutMat,s*(b.w/2+.10),b.cutY+.025,0,.035,.065,b.d+.26);
  }
 }
 function start(b){b.state='collapsing';if(b.cut){b.cut.removeFromParent();b.cut=null}
  if(b.visual)b.visual.removeFromParent();
  const g=root(b),lower=new T.Group(),upper=new T.Group();g.add(lower,upper);let cut=clamp(b.cutY,.35,.81*b.h);const h2=b.h-cut;
  // Lightweight stylized silhouette only for the short transition.
  block(lower,mat,0,cut/2,0,b.w*.98,cut,b.d*.98);
  upper.position.y=cut+.14;
  block(upper,mat,0,h2/2,0,b.w*.98,h2,b.d*.98);
  block(upper,dark,0,h2+.10,0,b.w+.05,.18,b.d+.05);
  // Preserve a simple recognizable row of dark windows while the sections slide.
  for(let i=0;i<3;i++)block(upper,dark,(i-1)*b.w*.24,h2*.53,b.d*.5+.02,Math.min(b.w*.13,1.6),Math.min(h2*.22,1.5),.08);
  block(lower,dark,0,cut+.02,0,b.w,.12,b.d);
  b.collapse={g,lower,upper,cut,h2,t:0};active.push(b);
 }
 function settle(b){b.state='collapsed';b.collapse.g.removeFromParent();b.collapse=null;
  // A single draw call per ruin; all fragments sit below walking clearance.
  const g=root(b),rubble=new T.InstancedMesh(unit,rubbleMat,8);g.add(rubble);
  for(let i=0;i<8;i++){
   const angle=i*2.399+ b.id*.37,spread=(i%3+1)/3;
   dummy.position.set(Math.cos(angle)*b.w*.36*spread,.10+(i%3)*.065,Math.sin(angle)*b.d*.36*spread);
   dummy.scale.set(Math.min(1.55,b.w*.19),.16+(i%3)*.09,Math.min(1.4,b.d*.20));dummy.rotation.set(.04,i*1.37,-.05);
   dummy.updateMatrix();rubble.setMatrixAt(i,dummy.matrix);
  }rubble.instanceMatrix.needsUpdate=true;
  if(b.mapTag){b.mapTag.type='rubble';b.mapTag.h=.4}removeWalls(b.walls);onRuin?.(b);
 }
 function tick(dt){elapsed+=Math.max(0,Math.min(.25,dt));if(elapsed<.10)return;const step=elapsed;elapsed=0;
  for(const [b,q] of pending){if(b.state==='collapsing'||b.state==='collapsed')continue;
   b.health=Math.max(0,b.health-q.damage);
   if(b.state==='intact'&&b.health<=70){b.state='damaged';b.cutY=q.y;showCut(b)}
  }pending.clear();
  for(let i=active.length-1;i>=0;i--){const b=active[i],a=b.collapse;a.t=Math.min(1,a.t+step/1.0);const t=a.t,e=t*t*(3-2*t);
   a.upper.position.y=a.cut+.14- a.cut*.90*e;a.upper.position.x=Math.sin(Math.PI*t)*b.w*.09;a.upper.rotation.z=.20*Math.sin(Math.PI*t);a.upper.scale.y=Math.max(.06,1-.94*e);
   a.lower.scale.y=Math.max(.05,1-.95*e);
   if(t>=1){settle(b);active.splice(i,1)}
  }
  for(const b of buildings)if(active.length<2&&b.health<=0&&(b.state==='intact'||b.state==='damaged'))start(b);
 }
 function reset(){for(const o of effects)o.removeFromParent();buildings.length=active.length=effects.length=0;pending.clear();elapsed=serial=0}
 return {register,damageRay,tick,reset,get buildings(){return buildings},get visuals(){return buildings.map(b=>b.visual).filter(Boolean)},get activeCount(){return active.length}};
}
