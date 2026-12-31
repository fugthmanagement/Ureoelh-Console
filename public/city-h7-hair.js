// Original procedural loc geometry for the H7 box-shaped scalp. The complete
// style is one shared geometry / one mesh per actor, with three bounded tip morphs.
import * as T from './vendor/three.module.js';
const cache=new Map(),TAU=Math.PI*2,frac=x=>x-Math.floor(x),rand=(i,k)=>frac(Math.sin(i*91.729+k*33.19+13.3)*43758.5453);
const v=(x,y,z)=>new T.Vector3(x,y,z);
function radial(a,r,y){return v(Math.sin(a)*r,y,Math.cos(a)*r)}
function edge(a){return .19/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))}
function pathFor(a,i,tier,style){
 const front=Math.cos(a),side=Math.sin(a),r=edge(a),j=rand(i,4),bend=(rand(i,1)-.5)*.46,angle=a+bend,root=tier===0?r*.70:tier===1?.108:.035;
 const p=[radial(a,root,.209),radial(a+bend*.15,root+.035,.267+(j-.5)*.028)];
 const tied=style==='Tied-back dreads'||style==='Half-up dreads'&&(i%3!==1||tier>0);
 if(tied){
  const sx=side*(tier===0?.102:.062),endX=sx*.65+(j-.5)*.045;
  p.push(v(side*(tier===0?Math.min(.162,r*.64):.11),.295+j*.027,-.075),v(sx,.255,-.225),v(endX,.135-(i%3)*.026,-.275-j*.036));
 }else{
  const parted=style==='Middle-part dreads',a2=parted&&Math.abs(side)>.07?a+(side>0?1:-1)*front*.27:angle,rr=edge(a2),outer=rr+.055+(j-.5)*.038;
  if(tier===0){
   const y=front>.48?.167+j*.062:front>-.15?.065+j*.094:-.034+j*.112;
   p.push(radial(a2,rr+.028,.275+j*.035),radial(a2+bend*.32,outer,.208+(j-.5)*.065),radial(a2+bend*.72,outer+.009,y));
  }else{
   // Crown roots sweep outward in a varied direction, giving volume and a
   // broken silhouette without covering the eyes or flattening into a helmet.
   const mid=tier===1?.164:.113;
   p.push(radial(a2,mid,.345+j*.048),radial(a2+bend*.40,Math.min(outer,.263),.331+(j-.5)*.081),radial(a2+bend*.65,outer-.004,front>.48?.222+j*.060:.156+j*.095));
  }
 }
 return p
}
function makeTube(path,i,radius,positions,normals,colors,indices,hero){
 const curve=new T.CatmullRomCurve3(path,false,'centripetal'),steps=hero?7:5,sides=hero?6:6,frames=curve.computeFrenetFrames(steps,false),base=positions.length/3;
 for(let k=0;k<=steps;k++){
  const u=k/steps,p=curve.getPointAt(u),n=frames.normals[k],b=frames.binormals[k];
  const taper=u<.14?.73+u*1.9:u>.74?1-((u-.74)/.26)**1.2*.60:1;
  for(let j=0;j<sides;j++){
   const a=j/sides*TAU,rr=radius*taper*(.94+.08*Math.sin(i*1.71+k*2.01+j*.87)),normal=n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a)).normalize(),q=p.clone().addScaledVector(normal,rr);
   // Only the tiny root cap intersects the top skin seam. Clamp all hair
   // that would enter the interior of the block to its real scalp surface.
   if(Math.abs(q.x)<.192&&Math.abs(q.z)<.192&&q.y<.210)q.y=.210;
   // Fringe stays above brows/eye line, even during tip sway.
   if(Math.abs(q.x)<.218&&q.z>.16&&q.y<.148)q.y=.148;
   const shade=.87+rand(i,2)*.11+.025*Math.sin(j*1.9+k*.7);
   positions.push(q.x,q.y,q.z);normals.push(normal.x,normal.y,normal.z);colors.push(shade,shade,shade);
  }
 }
 for(let k=0;k<steps;k++)for(let j=0;j<sides;j++){const a=base+k*sides+j,b=base+k*sides+(j+1)%sides,c=a+sides,d=b+sides;indices.push(a,b,c,b,d,c)}
 // Closed end caps. The end ring tapers but never renders an open hole.
 const start=base,end=base+steps*sides;for(let j=1;j<sides-1;j++){indices.push(start,start+j+1,start+j);indices.push(end,end+j,end+j+1)}
}
export function hairGeometry(style,hero){
 const key=style+'|'+Number(!!hero);if(cache.has(key))return cache.get(key);
 const positions=[],normals=[],colors=[],indices=[],locks=[];let i=0;
 // Outer scalp ring, offset inner ring, and a few crown tufts.
 for(const [tier,count,offset] of [[0,hero?24:17,.041],[1,hero?16:9,.19],[2,hero?8:4,.39]])for(let k=0;k<count;k++,i++){
  let a=TAU*(k/count+offset)+(rand(i,5)-.5)*.10;
  if(style==='Middle-part dreads'&&Math.abs(Math.sin(a))<.16)a+=.19;
  const p=pathFor(a,i,tier,style),radius=(tier===0?.0225:.025)*(0.83+rand(i,7)*.37);
  makeTube(p,i,radius,positions,normals,colors,indices,hero);locks.push({tier,a,root:p[0].toArray(),tip:p.at(-1).toArray()});
 }
 // Small sculpted scalp foundation, hidden between separated locks. No
 // rectangular crown plate and no low-hanging fringe in front of the eyes.
 const cap=new T.SphereGeometry(1,16,6,0,TAU,0,Math.PI*.69),p=cap.attributes.position,n=cap.attributes.normal,offset=positions.length/3;
 for(let j=0;j<p.count;j++){positions.push(p.getX(j)*.187,.206+p.getY(j)*.045,p.getZ(j)*.187);normals.push(n.getX(j),n.getY(j),n.getZ(j));colors.push(.83,.83,.83)}
 for(const j of cap.index.array)indices.push(offset+j);cap.dispose();
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);
 // Safe, head-local secondary animation. All three targets preserve the
 // roots; distal locs can bounce outwards and swing left/right around the
 // scalp. Outward bias protects the head even while turning or sprinting.
 const morph=[],left=[],right=[];for(let k=0;k<positions.length;k+=3){const x=positions[k],y=positions[k+1],z=positions[k+2],r=Math.hypot(x,z),w=k/3<offset&&r>.239&&y<.245?Math.min(1,Math.max(0,(r-.239)*25))*Math.min(1,(.245-y)*10):0,rx=x/(r||1),rz=z/(r||1),lift=w*.009;
  morph.push(w*rx*.014,lift,w*rz*.014);
  const tangent=.009*w,away=.010*w;left.push(away*rx+tangent*rz,lift*.3,away*rz-tangent*rx);right.push(away*rx-tangent*rz,lift*.3,away*rz+tangent*rx);
 }
 geometry.morphTargetsRelative=true;geometry.morphAttributes.position=[morph,left,right].map(a=>new T.Float32BufferAttribute(a,3));geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.03;geometry.userData.locks=locks;geometry.userData.style=style;cache.set(key,geometry);return geometry
}
const materials=new Map();
export function hairMaterial(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,vertexColors:true,roughness:.92,metalness:0}));return materials.get(color)}
