// Original low-poly human portrait geometry. The six faces use the same
// H7 scalp, neck and joint anchors; no external portrait assets or extra rig.
import * as T from './vendor/three.module.js';
export const H7_FACE_VARIANTS=6;
export const faceIndex=v=>Number.isInteger(v)&&v>=0&&v<H7_FACE_VARIANTS?v:0;
const variants=[
 {jaw:1,nose:1,eyes:1,brow:0,iris:'#493021'},
 {jaw:.91,nose:.87,eyes:1.06,brow:.005,iris:'#51392b'},
 {jaw:1.08,nose:1.10,eyes:.94,brow:-.004,iris:'#302820'},
 {jaw:.95,nose:1.02,eyes:1.02,brow:.002,iris:'#6a5330'},
 {jaw:1.04,nose:.91,eyes:.96,brow:.005,iris:'#465c4a'},
 {jaw:.97,nose:1.12,eyes:1.04,brow:-.003,iris:'#4a4540'}
],shapeCache=new Map(),accentCache=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const color=c=>new T.Color(c);
function ringGeometry(rings,segments=12,corner=false){
 const pts=[],indices=[];const shape=corner?[[-.5,.32],[-.32,.5],[.32,.5],[.5,.32],[.5,-.32],[.32,-.5],[-.32,-.5],[-.5,-.32]]:null;
 for(const [y,xr,zr,front=0] of rings)for(let i=0;i<segments;i++){const a=i*Math.PI*2/segments,xx=shape?shape[i][0]*2:Math.sin(a),zz=shape?shape[i][1]*2:Math.cos(a);pts.push(xx*xr,y,zz*zr+(zz>0?front*zz:0))}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const k=(i+1)%segments,a=j*segments+i,b=j*segments+k,c=(j+1)*segments+k,d=(j+1)*segments+i;indices.push(a,b,c,a,c,d)}
 const first=pts.length/3;pts.push(0,rings[0][0],0);const last=pts.length/3;pts.push(0,rings.at(-1)[0],0);
 for(let i=0;i<segments;i++){const k=(i+1)%segments;indices.push(first,k,i,last,(rings.length-1)*segments+i,(rings.length-1)*segments+k)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
function append(buf,g,position,scale,c){
 const copy=g.index?g.toNonIndexed():g.clone();const p=copy.attributes.position,n=copy.attributes.normal;
 for(let i=0;i<p.count;i++){buf.p.push(p.getX(i)*scale[0]+position[0],p.getY(i)*scale[1]+position[1],p.getZ(i)*scale[2]+position[2]);const x=n.getX(i)/scale[0],y=n.getY(i)/scale[1],z=n.getZ(i)/scale[2],d=Math.hypot(x,y,z)||1;buf.n.push(x/d,y/d,z/d);if(c)buf.c.push(c.r,c.g,c.b)}
 copy.dispose()
}
function poly(buf,points,indices,c){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(indices);g.computeVertexNormals();append(buf,g,[0,0,0],[1,1,1],c);g.dispose()
}
const makeBuf=()=>({p:[],n:[],c:[]});
function finish(b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));if(b.c.length)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeBoundingSphere();return g}
const sphere=new T.SphereGeometry(1,8,5);
function almond(buf,x,y,z,wx,hy,depth,c,slant=0){
 const outline=[[-1,0],[-.62,.68],[0,1],[.62,.68],[1,0],[.62,-.58],[0,-.76],[-.62,-.58]];
 const points=[[x,y,z+depth],...outline.map(([u,v])=>[x+u*wx,y+v*hy+u*slant,z+.002*(1-Math.abs(u))])],idx=[];
 for(let i=1;i<=8;i++)idx.push(0,i===8?1:i+1,i);poly(buf,points,idx,c)
}
function disc(buf,x,y,z,rx,ry,c,n=12){const points=[[x,y,z]];for(let i=0;i<n;i++){const a=i*Math.PI*2/n;points.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry,z])}const idx=[];for(let i=1;i<=n;i++)idx.push(0,i,i===n?1:i+1);poly(buf,points,idx,c)}
function strip(buf,pts,width,c){const p=[];for(const [x,y,z] of pts)p.push([x,y-width*.5,z],[x,y+width*.5,z]);const idx=[];for(let i=0;i<pts.length-1;i++){const a=i*2;idx.push(a,a+2,a+3,a,a+3,a+1)}poly(buf,p,idx,c)}
export function faceGeometry(index=0){
 index=faceIndex(index);if(shapeCache.has(index))return shapeCache.get(index);const v=variants[index],j=v.jaw;
 const head=ringGeometry([[-.208,.086*j,.093,.024],[-.174,.127*j,.128,.025],[-.125,.157*j,.149,.026],[-.063,.177*j,.166,.018],[-.009,.184,.172,.016],[.057,.181,.170,.012],[.112,.179,.170,.010],[.163,.171,.164,.006],[.207,.147,.143,.004]],16);
 const b=makeBuf(),nose=ringGeometry([[-.072,.016*v.nose,.010,.004],[-.059,.026*v.nose,.017,.005],[-.041,.026*v.nose,.026,.007],[-.009,.019*v.nose,.019,.005],[.032,.015*v.nose,.013,.003],[.065,.010*v.nose,.008,.001]],8);append(b,nose,[0,0,.178],[1,1,1],null);nose.dispose();
 for(const sign of [-1,1]){append(b,sphere,[sign*.178,-.013,.001],[.021,.055,.031],null);append(b,sphere,[sign*.020*v.nose,-.055,.191],[.010,.013,.010],null)}
 const details=finish(b);shapeCache.set(index,{head,details});return shapeCache.get(index)
}
export function faceAccents(index=0,skin='#8d5a3b',hair='#14100e'){
 index=faceIndex(index);const key=index+'|'+skin+'|'+hair;if(accentCache.has(key))return accentCache.get(key);
 const v=variants[index],b=makeBuf(),skinC=color(skin),dark=skinC.clone().multiplyScalar(.43),lip=skinC.clone().lerp(color('#986466'),.20).multiplyScalar(.79),lower=lip.clone().lerp(skinC,.24),eye=color('#c9c4b8'),iris=color(v.iris),pupil=color('#171315'),brow=color(hair).lerp(dark,.16);
 for(const sign of [-1,1]){
  const x=sign*.076*v.eyes,y=.044,z=.177,slant=sign*.0025;
  almond(b,x,y,z-.002,.039,.018,.008,skinC.clone().multiplyScalar(.72),slant);
  almond(b,x,y,z,.034,.013,.011,eye,slant);
  disc(b,x,y+.001,z+.013,.011,.012,iris);disc(b,x,y+.001,z+.014,.0065,.0075,pupil,10);disc(b,x-.003,y+.004,z+.015,.0022,.0022,color('#e1dcd2'),6);
  strip(b,[[x-.034,y,z+.001],[x-.020,y+.010,z+.009],[x,y+.013,z+.011],[x+.020,y+.010,z+.009],[x+.034,y,z+.001]],.0036,dark);
  strip(b,[[x-.043,.094+v.brow,z-.002],[x-.023,.104+v.brow,z+.002],[x+.006,.107+v.brow,z+.005],[x+.027,.101+v.brow,z+.001],[x+.043,.094+v.brow,z-.004]],.006,brow);
  almond(b,sign*.017*v.nose,-.061,.203,.005,.0022,.001,dark);
  append(b,sphere,[sign*.195,-.013,.019],[.006,.029,.016],skinC.clone().multiplyScalar(.77));
 }
 almond(b,0,-.110,.177,.046,.008,.009,lip);
 almond(b,0,-.121,.177,.040,.007,.007,lower);
 strip(b,[[-.043,-.113,.178],[-.020,-.115,.184],[0,-.114,.188],[.020,-.115,.184],[.043,-.113,.178]],.0034,dark);
 const g=finish(b);accentCache.set(key,g);if(accentCache.size>140){const old=accentCache.keys().next().value;accentCache.delete(old)}return g
}
// Rounded bevel-like clothing volumes. Same bounding dimensions and pivot
// as the original boxes; the bevel corners and waist taper are only art.
export const torsoGeometry=ringGeometry([[-.5,.40,.43],[-.19,.43,.44],[.22,.50,.49],[.5,.46,.45]],8,true);
export const limbGeometry=ringGeometry([[-.5,.40,.42],[-.33,.50,.50],[.33,.50,.50],[.5,.44,.45]],8,true);
export const hipGeometry=ringGeometry([[-.5,.45,.44],[.38,.50,.50],[.5,.45,.44]],8,true);
