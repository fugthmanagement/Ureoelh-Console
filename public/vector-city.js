// City versions of every Vector Strike arena, built from the city model pack.
// Speed: each model is baked and instanced (one draw per model per quarter of the map, culled by the camera),
// small props hide when far away, and everything outside the walls is a flat one-sided picture.
import * as T from './vendor/three.module.js';
import {loadSet} from './vector-assets.js?v=1';
// native model sizes [w,h,d], so colliders exist before the files arrive
const S={big:[4.7,5.68,4.39],brown:[2.28,4.08,2.2],green:[2.42,3.48,1.34],red:[2.42,3.48,1.34],redcorner:[1.33,3.47,1.34],pizza:[1.33,3.47,1.34],gblank:[2.42,3.48,1.33],rblank:[2.42,3.48,1.33],
 car:[1.81,1.18,4.22],hatch:[1.64,1.15,3.31],sport:[1.87,1.2,3.93],suv:[2.11,1.53,4.21],police:[1.78,1.24,3.73],van:[43.9,34.3,80.2],pickup:[2.31,1.85,5.18],bus:[50.1,48.8,157.5],
 busstop:[38.3,27.2,24.8],dumpster:[2.44,2.03,1.3],fence:[7.4,5.8,.48],billboard:[242,670,600],bench:[2.51,1.62,1.23],trashcan:[3.15,3.63,3.31],trashbag:[.24,.41,.25],hydrant:[107,233,109],traffic:[5.34,4.66,1.92],
 stopsign:[8,231,75],mailbox:[.22,.46,.23],cone:[.6,.9,.6],tree:[308,509,324],planter:[2.37,1.12,.77],box:[.2,.18,.2],manhole:[.72,.02,.72],powerbox:[.26,.87,.27],aircon:[88,138,210],atm:[.22,.55,.23],
 fireexit:[2.29,1.65,.46],roofexit:[.62,.64,.75],washline:[1.43,2.29,1.82],greenhouse:[.6,.62,.6]};
// default height in metres
const H={big:12,brown:14,green:11,red:11,redcorner:12,pizza:12,gblank:11,rblank:11,car:1.45,hatch:1.5,sport:1.3,suv:1.8,police:1.55,van:2.3,pickup:1.9,bus:3.2,busstop:3,dumpster:1.6,fence:2.4,billboard:8,bench:1,trashcan:1.15,trashbag:.6,hydrant:.85,traffic:6,stopsign:3,mailbox:1.3,cone:.75,tree:6,planter:1.1,box:1.3,manhole:.05,powerbox:1.8,aircon:1,atm:2,fireexit:6,roofexit:2.6,washline:2.2,greenhouse:3};
const SMALL=new Set(['trashbag','hydrant','mailbox','cone','manhole','atm','trashcan','bench','aircon','box']);
const SOFT=new Set(['manhole','trashbag','fireexit','washline','cone','stopsign','billboard']);
const SITES=[[.2,-.52],[.42,0],[.2,.52]];
export const CITY_NAMES={Nuketown:'Neighborhood',Crash:'Mid City','Green Valley':'Suburbs',Pinewood:'City Park','Iron District':'Downtown','Coastal Port':'Harbor Front','Neon District':'Night City',Subway:'Subway Station'};
let live=[];
export function updateCity(camera){for(const o of live)o.mesh.visible=Math.hypot(camera.position.x-o.x,camera.position.z-o.z)<o.r}

export function buildCity(name,c,limit){
 const {scene,box,obstacle,addLoot,V}=c,L=limit-2,list=[];live=[];
 const tag=(type,x,z,p={})=>c.mapObject?.({type,x,z,...p});
 const nearSite=(x,z,w,d)=>SITES.some(([a,b])=>Math.abs(x-L*a)<w/2+3.5&&Math.abs(z-L*b)<d/2+3.5);
 // put(model, x, z, quarter turns, height, scenery only)
 const put=(m,x,z,turn=0,h=H[m],ghost=false)=>{const k=h/S[m][1],side=turn&1,w=(side?S[m][2]:S[m][0])*k,d=(side?S[m][0]:S[m][2])*k;
  const solid=!ghost&&!SOFT.has(m);if(solid&&nearSite(x,z,w,d))return false;
  if(solid){const slim=m==='tree'?.8:m==='traffic'?.5:m==='busstop'?.5:0;if(slim)obstacle(x,z,slim,slim);else obstacle(x,z,w,d);
   if(h>7&&m!=='tree'&&m!=='traffic')tag('building',x,z,{w,d,h,style:2});else if(/car|hatch|sport|suv|police|van|pickup|bus$/.test(m))tag('vehicle',x,z,{w,d});else if(m==='tree')tag('tree',x,z);else if(w>1||d>1)tag('crate',x,z,{size:Math.max(w,d)})}
  list.push({m,x,z,y:0,rot:turn*Math.PI/2,k});return true};
 const up=(m,x,y,z,turn,h)=>list.push({m,x,z,y,rot:turn*Math.PI/2,k:h/S[m][1]});
 const flat=(x,z,w,d,col,y=.03)=>box(scene,col,x,y,z,w,.02,d);
 const road=(x,z,w,d)=>{flat(x,z,w,d,'#33363b',.04);const along=w>d,len=along?w:d;for(let i=-len/2+3;i<len/2-2;i+=6)flat(along?x+i:x,along?z:z+i,along?2.4:.22,along?.22:2.4,'#e8d36a',.07)};
 const walk=(x,z,w,d,col='#8e9094')=>flat(x,z,w,d,col,.02);
 const zebra=(x,z,along)=>{for(let i=-3;i<=3;i+=1.2)flat(along?x+i:x,along?z:z+i,along?.6:3,along?3:.6,'#d9d9d4',.09)};
 const loot=pts=>pts.forEach(([x,z],i)=>addLoot(V(x*L,0,z*L),i%4,true));
 const both=f=>{f(1,0);f(-1,2)};
 const night=name==='Neon District';
 // lettered bomb sites, where Search and Destroy puts them
 const letter={A:[[-1,0,.3,3],[1,0,.3,3],[0,-1.4,2.3,.3],[0,.1,2.3,.3]],B:[[-1,0,.3,3.2],[0,-1.5,2,.3],[0,0,2,.3],[0,1.5,2,.3],[1,-.75,.3,1.3],[1,.75,.3,1.3]],C:[[-1,0,.3,3],[0,-1.4,2.3,.3],[0,1.4,2.3,.3]]};
 'ABC'.split('').forEach((id,i)=>{const x=L*SITES[i][0],z=L*SITES[i][1];for(const s of [-1,1]){flat(x,z+s*3.4,7,.25,'#e0a526',.1);flat(x+s*3.4,z,.25,7,'#e0a526',.1)}for(const [a,b,w,d] of letter[id])flat(x+a,z+b,w,d,'#e8442e',.12)});

 if(name==='Subway'){
  flat(0,0,limit*2,limit*2,'#a7a9a3',.02);
  for(let i=-L;i<=L;i+=4){flat(i,0,.06,L*2,'#8b8d88',.05);flat(0,i,L*2,.06,'#8b8d88',.05)}
  // two trains with open doors, between the three platforms
  for(const z of [-L*.27,L*.27]){flat(0,z,L*2,5,'#2a2826',.06);for(const r of [-1.2,1.2])flat(0,z+r,L*2,.18,'#9b9b9b',.09);for(const r of [-3,3])flat(0,z+r,L*2,.4,'#e2b824',.1);
   for(const x of [-L*.55,0,L*.55]){const len=L*.34;for(const e of [-1,1]){const cx=x+e*(len/4+.9),w=len/2-1.8;box(scene,'#c9d0d6',cx,1.6,z,w,2.8,3);box(scene,'#1d3346',cx,2,z,w-.8,.9,3.08);box(scene,'#c43d32',cx,.9,z,w+.02,.3,3.1);obstacle(cx,z,w,3)}box(scene,'#8d949a',x,3.15,z,len,.3,3)}}
  for(const x of [-L*.75,-L*.45,-L*.15,L*.15,L*.45,L*.75])for(const z of [-L*.62,-L*.06,L*.62]){if(nearSite(x,z,1,1))continue;box(scene,'#d8d5c8',x,2.6,z,1,5.2,1);box(scene,'#2f7a6b',x,1.3,z,1.08,.35,1.08);obstacle(x,z,1,1)}
  both((s,t)=>{for(const x of [-.6,-.3,.3,.6]){put('bench',s*x*L,s*(L-1),t);put('atm',s*(x*L+4),s*(L-.6),t)}put('trashcan',s*L*.1,s*L*.9,t);put('powerbox',s*L*.8,s*(L-.6),t);put('box',s*L*.6,s*L*.05,t);put('box',s*L*.6+1.4,s*L*.05,t);put('dumpster',s*L*.35,-s*L*.82,1);put('rblank',s*L*.85,-s*L*.82,t,4.4)});
  for(const s of [-1,1]){box(scene,'#d9d6ca',0,3,s*limit,limit*2,6,.3);box(scene,'#d9d6ca',s*limit,3,0,.3,6,limit*2);box(scene,'#2f7a6b',0,2.2,s*(limit-.2),limit*2,.6,.1)}
  const ceil=new T.Mesh(new T.PlaneGeometry(limit*2,limit*2),new T.MeshBasicMaterial({color:'#24262b'}));ceil.rotation.x=Math.PI/2;ceil.position.y=6;scene.add(ceil);
  for(let x=-L*.8;x<=L*.8;x+=L*.4){const lamp=new T.Mesh(new T.PlaneGeometry(.8,L*1.8),new T.MeshBasicMaterial({color:'#fff3cf',fog:false}));lamp.rotation.x=Math.PI/2;lamp.position.set(x,5.95,0);scene.add(lamp)}
  loot([[-.8,0],[.8,0],[-.3,-.7],[.3,.7],[0,0]]);
 }else{
  if(name==='Nuketown'){
   road(0,0,13,L*2);walk(-8.5,0,4,L*2);walk(8.5,0,4,L*2);zebra(0,-L*.3,true);zebra(0,L*.3,true);
   both((s,t)=>{const side=s>0?3:1;for(const [z,m] of [[-.66,'red'],[0,'brown'],[.66,'green']])put(m,s*L*.56,s*z*L,side,m==='brown'?10:8);
    put('car',s*3.4,s*L*.55,t);put('pickup',s*13,s*L*.33,t+1);put('suv',s*13,-s*L*.33,t+1);put('van',s*3.2,-s*L*.12,t);put('greenhouse',s*L*.84,s*L*.34,t);put('washline',s*L*.82,-s*L*.32,t);
    for(const z of [-.85,-.5,-.17,.17,.5,.85])put('tree',s*8.6,z*L,t);for(const x of [.3,.72])for(const z of [-.34,.34])put('fence',s*x*L,s*z*L,0,2);
    put('mailbox',s*7,s*L*.1,t);put('hydrant',s*7,-s*L*.45,t);put('trashcan',s*L*.42,s*L*.12,t);put('bench',s*L*.36,-s*L*.66,t+1)});
   put('bus',0,0,1);
  }else if(name==='Crash'){
   road(0,-L*.34,L*2,10);road(0,L*.34,L*2,10);road(0,0,10,L*2);zebra(0,-L*.22,true);zebra(0,L*.22,true);
   both((s,t)=>{put('big',s*L*.2,s*L*.1+s*3,t,11);put('brown',s*L*.5,-s*L*.12,t+1,13);put('red',s*L*.55,s*L*.6,t+1);put('green',s*L*.2,s*L*.76,t);put('gblank',s*L*.62,-s*L*.7,t);put('redcorner',s*L*.16,-s*L*.74,t);put('pizza',s*L*.78,s*L*.16,s>0?3:1);
    put('bus',s*L*.45,s*L*.34,1);put('police',s*3,-s*L*.55,t);put('car',-s*L*.62,s*L*.36,1);put('sport',s*L*.12,-s*L*.31,1);put('dumpster',s*L*.36,s*L*.5,t);put('busstop',s*L*.7,s*L*.44,t+2);put('traffic',s*6.5,s*L*.45,t);
    for(const x of [.3,.34,.38])put('box',s*L*x,-s*L*.46,t);put('cone',s*4,s*L*.2);put('cone',s*4.8,s*L*.22);put('stopsign',s*6,-s*L*.22,t)});
  }else{
   // one street plan, dressed differently per district
   const park=name==='Pinewood',port=name==='Coastal Port',sub=name==='Green Valley';
   road(0,0,L*2,9);road(-L*.55,0,8,L*2);road(L*.55,0,8,L*2);road(0,-L*.68,L*2,7);road(0,L*.68,L*2,7);zebra(-L*.55,7,true);zebra(L*.55,-7,true);
   walk(0,-6,L*1.9,2.6);walk(0,6,L*1.9,2.6);
   const tall=name==='Iron District'?1.25:sub?.72:1,A=sub?'red':'big',B=sub?'gblank':'brown';
   both((s,t)=>{
    if(park){walk(s*L*.26,s*L*.34,L*.34,L*.4,'#5f8a47');for(const [x,z] of [[.14,.2],[.3,.24],[.4,.42],[.16,.46],[.28,.38],[.08,.3]])put('tree',s*L*x,s*L*z,t,6+((x*50)%3));put('greenhouse',s*L*.26,-s*L*.3,t,3.4);for(const x of [.12,.22,.34])put('planter',s*L*x,-s*L*.14,t);put('bench',s*L*.36,s*L*.14,t)}
    else{put(A,s*L*.24,s*L*.3,t,12*tall);put(B,s*L*.34,-s*L*.3,t+1,13*tall);put('pizza',s*L*.1,-s*L*.34,t,11*tall)}
    put('green',s*L*.3,s*L*.87,t+2,11*tall);put('red',s*L*.75,s*L*.3,s>0?3:1,11*tall);put('rblank',s*L*.75,-s*L*.3,s>0?3:1,11*tall);put('redcorner',s*L*.82,s*L*.84,t+2,11*tall);put('gblank',-s*L*.28,s*L*.87,t+2,10*tall);
    if(port){for(const [x,z,n] of [[.1,.82,3],[.7,.55,2],[.4,-.1,2]])for(let i=0;i<n;i++){const col=['#2f6f8f','#a3452f','#3f7a4a'][i];if(i<2)tag('container',s*(L*x+i*.3),s*(L*z+(i===1?3:0)),{w:6,d:2.6});box(scene,col,s*(L*x+i*.3),1.3+(i>1?2.6:0),s*(L*z+(i===1?3:0)),6,2.6,2.6);if(i<2)obstacle(s*(L*x+i*.3),s*(L*z+(i===1?3:0)),6,2.6)}}
    put('car',s*L*.55+2,s*L*.2,t);put('suv',s*L*.2,s*2.4,1);put('van',-s*L*.36,s*2.6,1);put('police',s*L*.55-2,-s*L*.55,t);put(sub?'pickup':'bus',s*L*.02+s*6,s*L*.68,1);put('hatch',s*L*.7,-s*L*.68,1);
    put('dumpster',s*L*.44,s*L*.46,t+1);put('dumpster',s*L*.44,s*L*.46+s*2,t+1);put('traffic',s*(L*.55-5),s*6,t);put('busstop',-s*L*.14,s*6.6,t+2);put('billboard',s*L*.92,-s*L*.1,t+1,9);
    put('hydrant',s*L*.46,s*7);put('mailbox',s*L*.3,-s*7);put('trashcan',s*L*.64,s*L*.1);put('trashbag',s*L*.45,s*L*.43);put('manhole',s*L*.3,s*1);put('cone',s*(L*.55),s*L*.45);put('planter',s*L*.08,s*7.2,t);put('powerbox',s*L*.66,-s*L*.12,t)});
   put(park?'greenhouse':port?'van':'bus',0,0,1,park?3.4:undefined);
  }
  loot([[-.75,0],[.75,0],[-.1,-.6],[.1,.6],[0,.16],[-.42,.42],[.42,-.42]]);
  // street lamps and a low perimeter wall
  for(const s of [-1,1]){for(let x=-L*.75;x<=L*.75;x+=L*.5){box(scene,'#2b2f31',x,2.6,s*(L*.6),.16,5.2,.16);box(scene,night?'#2ef2ff':'#ffe6a0',x,5.3,s*(L*.6),.7,.25,.4)}
   box(scene,'#6d6258',0,1.6,s*(limit-.4),limit*2,3.2,.5);box(scene,'#6d6258',s*(limit-.4),1.6,0,.5,3.2,limit*2);obstacle(0,s*(limit-.4),limit*2,.5);obstacle(s*(limit-.4),0,.5,limit*2)}
 }
 const group=new T.Group();group.name='city';scene.add(group);
 place(group,list,c.renderer,name,limit,night);
}

async function place(group,list,renderer,name,limit,night){
 const backdrop=name==='Subway'?[]:['big','brown','red','green','rblank'];
 const set=await loadSet('vector-models/city/',[...new Set([...list.map(o=>o.m),...backdrop])]);
 if(!group.parent)return;
 const chunks=new Map(),d=new T.Object3D();
 for(const o of list){if(!set[o.m])continue;const key=o.m+(o.x<0?'w':'e')+(o.z<0?'n':'s');if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(o)}
 for(const items of chunks.values()){const m=items[0].m;for(const part of set[m].parts){const mesh=new T.InstancedMesh(part.geometry,part.material,items.length);
   items.forEach((o,i)=>{d.position.set(o.x,o.y,o.z);d.rotation.set(0,o.rot,0);d.scale.setScalar(o.k*(S[m][1]/set[m].size.y));d.updateMatrix();mesh.setMatrixAt(i,d.matrix)});
   mesh.computeBoundingSphere();group.add(mesh);
   if(SMALL.has(m))live.push({mesh,x:mesh.boundingSphere.center.x,z:mesh.boundingSphere.center.z,r:mesh.boundingSphere.radius+38})}}
 if(renderer&&backdrop.length)skyline(group,set,backdrop.filter(m=>set[m]),renderer,limit,night);
}

// The town outside the arena: each building is photographed once, then shown as flat pictures that face inward.
const photos=new Map();
function photo(renderer,set,m){
 if(photos.has(m))return photos.get(m);
 const {size,parts}=set[m],W=128,Hh=256,rt=new T.WebGLRenderTarget(W,Hh),s=new T.Scene(),cam=new T.OrthographicCamera(-size.x/2,size.x/2,size.y,0,.01,200);
 for(const p of parts)s.add(new T.Mesh(p.geometry,p.material));s.add(new T.HemisphereLight('#ffffff','#777777',2.6));cam.position.set(0,0,50);
 const old=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 renderer.setRenderTarget(rt);renderer.setClearColor('#000000',0);renderer.clear();renderer.render(s,cam);renderer.setRenderTarget(old);renderer.setClearColor(color,alpha);
 photos.set(m,rt.texture);return rt.texture;
}
function skyline(group,set,names,renderer,limit,night){
 const d=new T.Object3D(),spots=names.map(()=>[]);let i=0;
 for(const [ring,h] of [[limit+5,14],[limit+17,23]])for(let side=0;side<4;side++)for(let p=-ring;p<ring;p+=9,i++){const a=side*Math.PI/2,x=Math.sin(a)*ring+Math.cos(a)*p,z=Math.cos(a)*ring-Math.sin(a)*p;spots[i*7%names.length].push({x,z,a:a+Math.PI,h:h+(i*5%6)})}
 names.forEach((m,n)=>{const s=set[m].size,geo=new T.PlaneGeometry(1,1);geo.translate(0,.5,0);
  const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map:photo(renderer,set,m),alphaTest:.5,color:night?'#4a5880':'#ffffff'}),spots[n].length);
  spots[n].forEach((q,j)=>{d.position.set(q.x,0,q.z);d.rotation.set(0,q.a,0);d.scale.set(q.h*s.x/s.y*1.25,q.h,1);d.updateMatrix();mesh.setMatrixAt(j,d.matrix)});mesh.computeBoundingSphere();group.add(mesh)});
}
