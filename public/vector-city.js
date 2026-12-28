// City maps built from the City Pack. Every solid thing has a matching collision box; nothing floats.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
const load=k=>{if(!cache.has(k))cache.set(k,loader.loadAsync('./assets/models/city/'+k+'.glb').then(g=>g.scene).catch(e=>{cache.delete(k);throw e}));return cache.get(k)};
const STYLES={'Mid-City':{seed:1,ground:'#3b4045',walk:'#9a9d9b',mix:['red','brown','green','big','pizza','corner']},Downtown:{seed:2,ground:'#34393f',walk:'#a7a9ab',mix:['big','brown','big','red','corner','pizza']},
 Subway:{seed:3,ground:'#2f3438',walk:'#84898a',mix:['brown','big','corner','red','green']},Neighborhood:{seed:4,ground:'#43484a',walk:'#a39e92',mix:['green','red','pizza','glass','corner','brown']}};
/* place a model so its footprint is exactly w×d (buildings) or its longest side is `len` (props) */
function place(scene,build,key,{x,z,w,d,h,len,height,ry=0},standIn){load(key).then(src=>{if(scene.userData.vectorBuildId!==build)return;const m=src.clone(true);m.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),inner=new T.Group(),g=new T.Group();m.position.x-=c.x;m.position.y-=b.min.y;m.position.z-=c.z;inner.add(m);g.add(inner);
  if(w){const turn=(s.x>s.z)!==(w>d),sx=(turn?d:w)/s.x,sz=(turn?w:d)/s.z;inner.scale.set(sx,h?h/s.y:(sx+sz)/2,sz);if(turn)ry+=Math.PI/2}
  else if(len){inner.scale.setScalar(len/Math.max(s.x,s.z));if(s.z>s.x)ry+=Math.PI/2}else inner.scale.setScalar(height/Math.max(.001,s.y));
  g.position.set(x,0,z);g.rotation.y=ry;g.traverse(o=>{if(o.isMesh)for(const mat of[].concat(o.material)){mat.side=T.DoubleSide;if(mat.metalness>.3)mat.metalness=.3}});scene.add(g);if(standIn)scene.remove(standIn)}).catch(()=>{})}
export function buildCity(name,c,limit){const {scene,box,obstacle,addLoot,V}=c,S=STYLES[name],build=scene.userData.vectorBuildId,L=limit;let seed=S.seed*97;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let n=S.seed;const next=()=>S.mix[n++%S.mix.length];
 const tag=(type,x,z,props)=>c.mapObject?.({type,x,z,...props});
 const flat=(x,z,w,d,col,y)=>box(scene,col,x,y,z,w,.04,d);
 flat(0,0,L*2+24,L*2+24,S.ground,.01);
 const back=L*.56;
 /* lane paint and crossings */
 for(const z of[0,-back,back])for(let x=-L+3;x<L;x+=7)if(Math.abs(x)>9)flat(x,z,3,.18,'#e5c35a',.05);
 for(let z=-L+3;z<L;z+=7)if(Math.abs(z)>9&&Math.abs(Math.abs(z)-back)>6)flat(0,z,.18,3,'#e5c35a',.05);
 for(let k=-4.5;k<=4.5;k+=1.5)for(const s of[-1,1]){flat(k,s*8.6,.8,3,'#e9e9e4',.055);flat(s*8.6,k,3,.8,'#e9e9e4',.055)}
 const building=(x,z,w,d,door)=>{const key=next(),h=key==='glass'?4.5:key==='pizza'?7:8+rnd()*5;obstacle(x,z,w,d);tag('building',x,z,{w,d,h,style:0});
  const stand=new T.Mesh(new T.BoxGeometry(w-.2,h,d-.2),new T.MeshStandardMaterial({color:'#8b7f72'}));stand.position.set(x,h/2,z);scene.add(stand);place(scene,build,key,{x,z,w,d,h,ry:door},stand)};
 /* four blocks between the avenue and the back streets, split by an alley each; a strip of shops behind */
 const inner=7,outer=back-4.5,depth=outer-inner,mid=(inner+outer)/2,wide=(L-4-9-5)/2;
 for(const sx of[-1,1])for(const sz of[-1,1]){flat(sx*(L+9)/2-sx*.5,sz*mid,L-8,depth+2,S.walk,.03);
  const a=9+wide/2,b=a+wide+5;building(sx*a,sz*mid,wide,depth*.82,sz>0?Math.PI:0);building(sx*b,sz*mid,wide,depth*.82,sz>0?Math.PI:0);
  const zb=sz*(back+4.5+(L-back-9)/2),db=Math.max(5,(L-back-11)*.8);flat(sx*(L+9)/2-sx*.5,zb,L-8,db+4,S.walk,.03);building(sx*(9+L*.22),zb,L*.3,db,sz>0?Math.PI:0);building(sx*(L*.74),zb,L*.24,db,sz>0?Math.PI:0);
  addLoot(V(sx*(a+wide/2+2.5),0,sz*mid),1,true)}
 /* a solid skyline all round so there is no edge to look out of */
 for(let t=-L-6;t<=L+6;t+=13)for(const s of[-1,1]){for(const [x,z,ry] of[[t,s*(L+8),s>0?Math.PI:0],[s*(L+8),t,s>0?-Math.PI/2:Math.PI/2]]){if(Math.abs(t)>L+1&&Math.abs(z)<L+7)continue;const h=12+rnd()*9,w=Math.abs(z)>L+1?13:11,d=Math.abs(z)>L+1?11:13;
   const stand=new T.Mesh(new T.BoxGeometry(w-.2,h,d-.2),new T.MeshStandardMaterial({color:'#77808a'}));stand.position.set(x,h/2,z);scene.add(stand);place(scene,build,next()==='glass'?'big':S.mix[n%S.mix.length]==='glass'?'brown':S.mix[n%S.mix.length],{x,z,w,d,h,ry},stand)}}
 /* parked traffic: cover you can fight around */
 const solid=(key,x,z,len,along=true,dp=2.1)=>{const w=along?len:dp,d=along?dp:len;obstacle(x,z,w,d);tag('cover',x,z,{w,d,h:1.6});place(scene,build,key,{x,z,len,ry:along?0:Math.PI/2})};
 const cars=['car','suv','sports','pickup','van','police'];let ci=S.seed;
 for(const [x,z,along] of[[-L*.62,4.6,1],[-L*.3,-4.6,1],[L*.34,4.6,1],[L*.66,-4.6,1],[-L*.45,-back-2.2,1],[L*.5,back+2.2,1],[3.4,-L*.32,0],[-3.4,L*.34,0],[-3.4,-L*.8,0],[3.4,L*.8,0]])solid(cars[ci++%cars.length],x,z,4.4,!!along);
 solid('bus',L*.5,4.4,9,true,2.6);solid('bus',-L*.2,back-2.2,9,true,2.6);solid('moto',-L*.14,5,2,true,.8);
 for(const [x,z] of[[-13,0],[13,-1.5],[-L*.75,-back],[L*.75,back],[1,-back],[-1,back]])solid('dumpster',x,z,2.4,false,1.4);
 for(const [k,x,z,len,dp] of[['jeep',-L*.8,4.4,4.2,2.2],['truck',L*.8,-4.6,6,2.4],['light-tank',-4,-L*.55,5.5,2.8],['ambulance-car',L*.2,-back-2.4,4.6,2.2]]){const along=k!=='light-tank',w=along?len:dp,d=along?dp:len;obstacle(x,z,w,d);tag('cover',x,z,{w,d,h:2});place(scene,build,'../military/'+k,{x,z,len,ry:along?0:Math.PI/2})}
 /* street furniture on the kerbs */
 const prop=(key,x,z,height,ry=0)=>place(scene,build,key,{x,z,height,ry});
 for(const sx of[-1,1])for(const sz of[-1,1]){prop('light',sx*7.2,sz*7.2,5.2,sx>0?Math.PI:0);prop('stop',sx*7.2,sz*(back-4.8),2.6,sz>0?Math.PI:0);prop('hydrant',sx*12,sz*7.4,.8);prop('manhole',sx*4,sz*16,.05);
  prop('busstop',sx*L*.4,sz*(inner+.2),2.8,sz>0?Math.PI:0);prop('billboard',sx*(L-2.5),sz*back,6,sx>0?-Math.PI/2:Math.PI/2);
  ['bench','mail','trash','planter','atm','power','bag','box','planter','trash'].forEach((k,i)=>prop(k,sx*(11+i*(L-16)/10),sz*(i%2?inner+.3:outer-.3),{bench:.9,mail:1.3,trash:1,planter:1,atm:1.9,power:1.2,bag:.6,box:.7}[k],sz>0?Math.PI:0));
  for(let i=0;i<4;i++)prop('cone',sx*(6+i*.2),sz*(L*.42+i*1.6),.8);
  for(let i=0;i<3;i++)prop(name==='Neighborhood'?'tree':'pot',sx*5.8,sz*(12+i*6),name==='Neighborhood'?4:.8);}
 for(const [x,z] of[[-22,2],[24,-3],[2,30],[-2,-30]])addLoot(V(x,0,z),2,true)}
