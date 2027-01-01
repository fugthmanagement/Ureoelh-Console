// City maps built from the City Pack. Every solid thing has a matching collision box; nothing floats.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
// Static city meshes are bounded once on load, so main-loop culling never traverses model hierarchies.
function tagStatic(g){
 const b=new T.Box3().setFromObject(g),c=b.getCenter(new T.Vector3()),r=b.getSize(new T.Vector3()).length()/2;
 g.userData.vectorStatic={x:c.x,z:c.z,r};return g;
}
const load=k=>{if(!cache.has(k))cache.set(k,loader.loadAsync('./assets/models/city/'+k+'.glb').then(g=>g.scene).catch(e=>{cache.delete(k);throw e}));return cache.get(k)};
const STYLES={'Mid-City':{seed:1,ground:'#3b4045',walk:'#9a9d9b',mix:['red','brown','green','big','pizza','corner']},Downtown:{seed:2,ground:'#34393f',walk:'#a7a9ab',mix:['big','brown','big','red','corner','pizza']},
 Subway:{seed:3,ground:'#2f3438',walk:'#84898a',mix:['brown','big','corner','red','green']},Neighborhood:{seed:4,ground:'#43484a',walk:'#a39e92',mix:['green','red','pizza','glass','corner','brown']}};
/* place a model so its footprint is exactly w×d (buildings) or its longest side is `len` (props) */
function place(scene,build,key,{x,z,w,d,h,len,height,ry=0},standIn,destructible){load(key).then(src=>{if(scene.userData.vectorBuildId!==build)return;const m=src.clone(true);m.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),inner=new T.Group(),g=new T.Group();m.position.x-=c.x;m.position.y-=b.min.y;m.position.z-=c.z;inner.add(m);g.add(inner);
  if(w){const turn=(s.x>s.z)!==(w>d),sx=(turn?d:w)/s.x,sz=(turn?w:d)/s.z;inner.scale.set(sx,h?h/s.y:(sx+sz)/2,sz);if(turn)ry+=Math.PI/2}
  else if(len){inner.scale.setScalar(len/Math.max(s.x,s.z));if(s.z>s.x)ry+=Math.PI/2}else inner.scale.setScalar(height/Math.max(.001,s.y));
  g.position.set(x,0,z);g.rotation.y=ry;g.traverse(o=>{if(o.isMesh)for(const mat of[].concat(o.material)){mat.side=T.FrontSide;if(mat.metalness>.3)mat.metalness=.3}});if(destructible&&!destructible.setVisual(g))return;scene.add(tagStatic(g));if(standIn){scene.remove(standIn);standIn.geometry?.dispose();standIn.material?.dispose()}}).catch(()=>{})}
export function buildCity(name,c,limit){if(name==='Subway')return buildSubway(c,limit);const {scene,box,obstacle,addLoot,V}=c,S=STYLES[name],build=scene.userData.vectorBuildId,L=limit;let seed=S.seed*97;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let n=S.seed;const next=()=>S.mix[n++%S.mix.length];
 const tag=(type,x,z,props)=>c.mapObject?.({type,x,z,...props});
 const flat=(x,z,w,d,col,y)=>box(scene,col,x,y,z,w,.04,d);
 const roadSurface=flat(0,0,L*2+24,L*2+24,S.ground,.01);c.styleSurface?.(roadSurface,'asphalt',L*2+24,L*2+24);
 const back=L*.56;
 // Short, faded lane bars and continuous kerbs give the playable city blocks
 // street-scale visual landmarks without extra lighting or collision.
 for(const side of[-1,1])for(const z of[0,-back,back])for(const edge of[-1,1]){
   const curbZ=z+edge*(z===0?6.5:3.4);
   const stripe=flat(side*L*.53,curbZ,L*.82,.13,'#969b93',.062);stripe.userData.vectorLaneMark=true;
   flat(side*L*.53,curbZ+edge*.26,L*.82,.25,'#343d40',.061);
 }
 for(const side of[-1,1])for(const p of[-L*.32,L*.32]){flat(side*L*.12,p,1.3,.17,'#b2b09c',.082);flat(side*L*.12,p+1.55,1.3,.16,'#b2b09c',.082);}

 /* lane paint and crossings */
 for(const z of[0,-back,back])for(let x=-L+3;x<L;x+=7)if(Math.abs(x)>9)flat(x,z,3,.18,'#e5c35a',.05);
 for(let z=-L+3;z<L;z+=7)if(Math.abs(z)>9&&Math.abs(Math.abs(z)-back)>6)flat(0,z,.18,3,'#e5c35a',.05);
 for(let k=-4.5;k<=4.5;k+=1.5)for(const s of[-1,1]){flat(k,s*8.6,.8,3,'#e9e9e4',.055);flat(s*8.6,k,3,.8,'#e9e9e4',.055)}
 const building=(x,z,w,d,door)=>{const key=next(),h=key==='glass'?4.5:key==='pizza'?7:name==='Downtown'?18+rnd()*14:name==='Neighborhood'?5+rnd()*3:8+rnd()*5,collision=obstacle(x,z,w,d),mapTag={type:'building',x,z,w,d,h,style:0};c.mapObject?.(mapTag);
  const stand=new T.Mesh(new T.BoxGeometry(w-.2,h,d-.2),new T.MeshStandardMaterial({color:'#8b7f72'}));stand.position.set(x,h/2,z);stand.userData.keep=true;scene.add(tagStatic(stand));const destructible=c.registerBuilding?.({x,z,w,d,h,visual:stand,walls:[collision],mapTag});place(scene,build,key,{x,z,w,d,h,ry:door},stand,destructible)};
 /* four blocks between the avenue and the back streets, split by an alley each; a strip of shops behind */
 const hood=name==='Neighborhood',inner=7,outer=back-4.5,depth=outer-inner,mid=(inner+outer)/2,wide=(L-4-9-5)/2;
 for(const sx of[-1,1])for(const sz of[-1,1]){const plot=flat(sx*(L+9)/2-sx*.5,sz*mid,L-8,depth+2,hood?'#607d46':S.walk,.03);c.styleSurface?.(plot,hood?'grass':'concrete',L-8,depth+2);
  const a=9+wide/2,b=a+wide+5;building(sx*a,sz*mid,hood?wide*.74:wide,hood?depth*.62:depth*.82,sz>0?Math.PI:0);building(sx*b,sz*mid,hood?wide*.74:wide,hood?depth*.62:depth*.82,sz>0?Math.PI:0);
  if(hood){for(const px of[a,b]){flat(sx*px,sz*(inner+2.2),2.4,4.8,'#b6a98b',.075);flat(sx*px,sz*(outer-1),3.4,2.2,'#a39c83',.075)}}
  const zb=sz*(back+4.5+(L-back-9)/2),db=Math.max(5,(L-back-11)*.8);const pad=flat(sx*(L+9)/2-sx*.5,zb,L-8,db+4,S.walk,.03);c.styleSurface?.(pad,'concrete',L-8,db+4);building(sx*(9+L*.22),zb,L*.3,db,sz>0?Math.PI:0);building(sx*(L*.74),zb,L*.24,db,sz>0?Math.PI:0);
  addLoot(V(sx*(a+wide/2+2.5),0,sz*mid),1,true)}
 /* Buildings outside the playable boundary are a front-facing silhouette atlas, not full live models.
    Four directional faces replace an entire ring of GLBs and never enter collision or update lists. */
 addCityHorizon(scene,L,S.seed,name);
 /* parked traffic: cover you can fight around */
 const coverFallback=(x,z,w,d,h=1.6)=>{const g=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:'#66747c'}));g.position.set(x,h/2,z);g.userData.keep=true;scene.add(tagStatic(g));return g};
 const solid=(key,x,z,len,along=true,dp=2.1)=>{const w=along?len:dp,d=along?dp:len;obstacle(x,z,w,d);tag('cover',x,z,{w,d,h:1.6});place(scene,build,key,{x,z,len,ry:along?0:Math.PI/2},coverFallback(x,z,w,d,key==='bus'?2.8:key==='moto'?.9:1.6))};
 const cars=['car','suv','sports','pickup','van','police'];let ci=S.seed;
 for(const [x,z,along] of[[-L*.62,4.6,1],[-L*.3,-4.6,1],[L*.34,4.6,1],[L*.66,-4.6,1],[-L*.45,-back-2.2,1],[L*.5,back+2.2,1],[3.4,-L*.32,0],[-3.4,L*.34,0],[-3.4,-L*.8,0],[3.4,L*.8,0]])solid(cars[ci++%cars.length],x,z,4.4,!!along);
 solid('bus',L*.5,4.4,9,true,2.6);solid('bus',-L*.2,back-2.2,9,true,2.6);solid('moto',-L*.14,5,2,true,.8);
 for(const [x,z] of[[-13,0],[13,-1.5],[-L*.75,-back],[L*.75,back],[1,-back],[-1,back]])solid('dumpster',x,z,2.4,false,1.4);
 for(const [k,x,z,len,dp] of[['jeep',-L*.8,4.4,4.2,2.2],['truck',L*.8,-4.6,6,2.4],['light-tank',-4,-L*.55,5.5,2.8],['ambulance-car',L*.2,-back-2.4,4.6,2.2]]){const along=k!=='light-tank',w=along?len:dp,d=along?dp:len;obstacle(x,z,w,d);tag('cover',x,z,{w,d,h:2});place(scene,build,'../military/'+k,{x,z,len,ry:along?0:Math.PI/2},coverFallback(x,z,w,d,2))}
 /* street furniture on the kerbs */
 const prop=(key,x,z,height,ry=0)=>place(scene,build,key,{x,z,height,ry});
 for(const sx of[-1,1])for(const sz of[-1,1]){prop('light',sx*7.2,sz*7.2,5.2,sx>0?Math.PI:0);prop('stop',sx*7.2,sz*(back-4.8),2.6,sz>0?Math.PI:0);prop('hydrant',sx*12,sz*7.4,.8);prop('manhole',sx*4,sz*16,.05);
  prop('busstop',sx*L*.4,sz*(inner+.2),2.8,sz>0?Math.PI:0);prop('billboard',sx*(L-2.5),sz*back,6,sx>0?-Math.PI/2:Math.PI/2);
  ['bench','mail','trash','planter','atm','power','bag','box','planter','trash'].forEach((k,i)=>prop(k,sx*(11+i*(L-16)/10),sz*(i%2?inner+.3:outer-.3),{bench:.9,mail:1.3,trash:1,planter:1,atm:1.9,power:1.2,bag:.6,box:.7}[k],sz>0?Math.PI:0));
  for(let i=0;i<4;i++)prop('cone',sx*(6+i*.2),sz*(L*.42+i*1.6),.8);
  for(let i=0;i<3;i++)prop(name==='Neighborhood'?'tree':'pot',sx*5.8,sz*(12+i*6),name==='Neighborhood'?4:.8);}
 for(const [x,z] of[[-22,2],[24,-3],[2,30],[-2,-30]])addLoot(V(x,0,z),2,true)}

// Side-only distant art; one shared texture + four quads instead of dozens of GLB city blocks.
export function addCityHorizon(scene,L,seed=1,name='Mid-City'){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=240;const g=cv.getContext('2d');
 const sky=g.createLinearGradient(0,0,0,240);sky.addColorStop(0,'#849eae');sky.addColorStop(1,'#c0c9c7');g.fillStyle=sky;g.fillRect(0,0,1024,240);
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,hood=name==='Neighborhood';
 for(let layer=0;layer<2;layer++)for(let x=0;x<1024;){const w=23+rng()*73,h=(hood?28:48)+rng()*(hood?47:name==='Downtown'?164:99);g.fillStyle=layer?['#59656a','#6b7478','#758086'][Math.floor(rng()*3)]:'#86959c';g.fillRect(x,240-h,w,h);
  if(layer){g.fillStyle='#4e5c63';g.fillRect(x,240-h,w,4);for(let yy=249-h;yy<229;yy+=17)for(let xx=x+7;xx<x+w-5;xx+=12){g.fillStyle=rng()>.22?'#aebfc2':'#5e747e';g.fillRect(xx,yy,6,8)}}
  x+=w+3;
 }
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,fog:true});
 const depth=L+18,high=hood?22:35;
 for(const [x,z,ry] of[[0,-depth,0],[0,depth,Math.PI],[-depth,0,Math.PI/2],[depth,0,-Math.PI/2]]){const m=new T.Mesh(new T.PlaneGeometry(depth*2,high),mat);m.position.set(x,high/2-.1,z);m.rotation.y=ry;m.userData.noCull=true;m.userData.keep=true;m.userData.vectorHorizon=true;scene.add(m)}
}
function buildSubway(c,L){
 const {scene,box,obstacle,addLoot,V}=c,build=scene.userData.vectorBuildId;
 const tag=(type,x,z,props={})=>c.mapObject?.({type,x,z,...props});
 const B=(col,x,y,z,w,h,d)=>box(scene,col,x,y,z,w,h,d),solid=(col,x,z,w,d,h=3.3)=>{B(col,x,h/2,z,w,h,d);obstacle(x,z,w,d);tag('cover',x,z,{w,d,h})};
 const flat=(col,x,z,w,d,y=.035)=>B(col,x,y,z,w,.04,d);
 // Track and platform spaces remain at walking height; all vertical wall/vehicle cover is registered.
 const foundation=flat('#40484b',0,0,L*2,L*2,.015),rails=flat('#252c30',0,0,22,L*2,.05);c.styleSurface?.(foundation,'concrete',L*2,L*2);c.styleSurface?.(rails,'asphalt',22,L*2);
 for(const x of[-8,8]){const platform=flat('#8c9394',x,0,7,L*1.98,.14);c.styleSurface?.(platform,'concrete',7,L*1.98);flat('#d9b957',x>0?4.6:-4.6,0,.45,L*1.97,.177)}
 for(const x of[-1.2,1.2,-2.7,2.7])B('#baa977',x,.11,0,.14,.12,L*1.98);
 for(let z=-L+2;z<L;z+=2.5)flat('#58514b',0,z,6,.18,.073);
 // Three central access gaps allow cross-platform movement and flanking.
 for(const s of[-1,1]){
  for(const z of[-L*.76,-L*.24,L*.24,L*.76]){solid('#4c595f',s*13,z,.6,15,5.3);B('#b2bbb9',s*12.62,2.3,z,.08,1.8,14)}
  for(const z of[-L*.59,-L*.12,L*.35,L*.82]){solid('#838a8b',s*8.1,z,1.1,1.25,5.2);B('#27383f',s*8.1,1.7,z,1.18,.34,1.3)}
  for(const z of[-L*.77,-L*.25,L*.25,L*.77]){B('#334047',s*8,5.2,z,8,.3,12);B('#e9e1c1',s*8,4.98,z,.55,.18,8);B('#3c5156',s*8,4.85,z-5.6,7.8,.12,.10);
   if(Math.abs(z)>L*.5){const x=s*10.8,bench=new T.Mesh(new T.BoxGeometry(2,1,1.5),new T.MeshStandardMaterial({color:'#596569'}));bench.position.set(x,.5,z);bench.userData.keep=true;scene.add(tagStatic(bench));place(scene,build,'bench',{x,z,height:1},bench);obstacle(x,z,2,1.5)}
  }
  // Station concourses: ticket offices, entries and cover between concourse lanes.
  for(const z of[-L*.75,-L*.28,L*.28,L*.75]){
   const x=s*(L*.65),w=13,d=12,h=5.8,g=new T.Group(),collision=obstacle(x,z,w,d),mapTag={type:'building',x,z,w,d,h,style:2};
   box(g,'#7d8688',x,h/2,z,w,h,d);box(g,'#35434a',x,h+.14,z,w+.6,.28,d+.6);
   box(g,'#3e7281',x-s*(w/2+.035),2.7,z,.06,2,6);box(g,'#c1c7c4',x-s*(w/2+.075),4.2,z,.1,.35,6);scene.add(tagStatic(g));c.mapObject?.(mapTag);c.registerBuilding?.({x,z,w,d,h,visual:g,walls:[collision],mapTag});
   addLoot(V(s*(L*.42),0,z),1,true);
  }
  for(const z of[-L*.45,0,L*.45]){flat('#a1a5a4',s*(L*.63),z,L*.68,5,.085);solid('#6f7779',s*(L*.67),z+5,3,2,1.4)}
 }
 // Parked transit coaches: visually distinct connected cars with windows, doors and ends, not bus assets.
 for(const zc of[-L*.46,L*.46]){
  solid('#68858c',0,zc,4.1,18.2,3.1);B('#a8bac0',0,2.85,zc,4.23,.46,18.45);B('#293a40',0,1.16,zc,4.22,.26,18.3);
  for(const s of[-1,1]){for(let i=-2;i<=2;i++)B('#355160',s*2.06,2.02,zc+i*2.8,.055,.95,1.65);
   B('#d0d9d8',s*2.09,1.6,zc-7.1,.075,2.7,1.4);B('#23373c',s*2.14,2.1,zc-7.1,.05,.9,.9);}
  for(const s of[-1,1]){B('#29383f',0,2.2,zc+s*9.15,2.6,1.0,.08);B('#f4deaa',1.55,.9,zc+s*9.16,.5,.3,.09);B('#f4deaa',-1.55,.9,zc+s*9.16,.5,.3,.09)}
  tag('transit',0,zc,{w:4.1,d:18.2});
 }
 // Oversized signs face both directions of the platform.
 const cv=document.createElement('canvas');cv.width=512;cv.height=96;const g=cv.getContext('2d');g.fillStyle='#203b42';g.fillRect(0,0,512,96);g.fillStyle='#efc451';g.fillRect(9,9,78,78);g.fillStyle='#203b42';g.font='bold 56px system-ui';g.fillText('M',20,67);g.fillStyle='#ecf3f0';g.font='bold 38px system-ui';g.fillText('CENTRAL STATION',98,45);g.font='21px system-ui';g.fillText('PLATFORM 1 • TRANSIT',98,75);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});for(const x of[-8,8])for(const z of[-L*.18,L*.18]){const m=new T.Mesh(new T.PlaneGeometry(5.5,1.03),mat);m.position.set(x,4.4,z);m.userData.keep=true;m.userData.vectorHorizon=true;scene.add(m);}
 for(const s of[-1,1]){for(const z of[-L+2,L-2]){solid('#3d494e',s*L*.5,z,L*.92,1.5,5);tag('barrier',s*L*.5,z,{w:L*.92,d:1.5})}solid('#49565b',s*(L-1.5),0,1.5,L*1.92,5);}
 addCityHorizon(scene,L,13,'Subway');addLoot(V(0,0,0),5,true);
}
