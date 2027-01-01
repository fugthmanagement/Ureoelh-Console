// Per-intersection adaptive traffic and shared road routing. No global synchronized light.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {G} from './city3d.js?v=325';
import {equipSiren,setSiren,activeSiren,audibleSignal,responseSiren} from './city-siren-core.js?v=325';
import {roadProfile,junctionPolicy,legitimateWait,recoveryCandidates,ashenPoint} from './city-road-policy.js?v=325';
import {driverMood,noteDriverFrustration} from './city-driver-mood-core.js?v=325';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const key=p=>p.x+','+p.z;
const CORE=Array.from({length:8},(_,i)=>-154+44*i);
const legacyNetwork=()=>{const nodes=CORE.flatMap(x=>CORE.map(z=>({x,z}))),edges=[];
 for(const n of nodes)for(const [dx,dz] of [[44,0],[0,44]])if(nodes.some(p=>p.x===n.x+dx&&p.z===n.z+dz))edges.push([n,{x:n.x+dx,z:n.z+dz}]);
 // Eastern district drives on its existing three streets. Connect to core at the perimeter.
 for(const z of [-60,0,60]){const a={x:154,z},b={x:310,z};nodes.push(a,b);edges.push([a,b]);}
 for(const z of [-60,0,60]){const a={x:154,z};const lo=CORE.filter(v=>v<z).at(-1),hi=CORE.find(v=>v>z);if(lo!=null)edges.push([{x:154,z:lo},a]);if(hi!=null)edges.push([a,{x:154,z:hi}])}
 return {nodes,edges}};
let cache=null;
function net(){const source=G.roadNetwork;if(cache?.source===source&&cache&&cache.geometryCount===(G.buildings?.length||0))return cache;const grid=()=>{const nodes=source.xs.flatMap(x=>source.zs.map(z=>({x,z}))),edges=[];for(let i=0;i<source.xs.length;i++)for(let j=0;j<source.zs.length;j++){const a={x:source.xs[i],z:source.zs[j]};if(i+1<source.xs.length)edges.push([a,{x:source.xs[i+1],z:a.z}]);if(j+1<source.zs.length)edges.push([a,{x:a.x,z:source.zs[j+1]}])}return{nodes,edges}};const n=source?.nodes?.length&&source?.edges?.length?source:source?.xs?.length&&source?.zs?.length?grid():legacyNetwork();
 const dict=new Map(n.nodes.map(p=>[key(p),{x:p.x,z:p.z}])),links=new Map([...dict.keys()].map(k=>[k,[]]));
 const resolve=p=>typeof p==='string'||typeof p==='number'?n.nodes.find(q=>q.id===p||key(q)===p):p;
 const edges=[];for(const e of n.edges){const a=resolve(e.a??e.from??e[0]),b=resolve(e.b??e.to??e[1]);if(!a||!b||!links.has(key(a))||!links.has(key(b)))continue;edges.push([a,b]);links.get(key(a)).push(b);links.get(key(b)).push(a)}
 // A plain spatial index stores road segments once, not one long traversal per vehicle.
 const roadIndex=new Map(),edgeOrder=new Map();for(let i=0;i<edges.length;i++){const e=edges[i],[a,b]=e;edgeOrder.set(e,i);for(let x=Math.floor(Math.min(a.x,b.x)/48);x<=Math.floor(Math.max(a.x,b.x)/48);x++)for(let z=Math.floor(Math.min(a.z,b.z)/48);z<=Math.floor(Math.max(a.z,b.z)/48);z++){const k=x+','+z;if(!roadIndex.has(k))roadIndex.set(k,[]);roadIndex.get(k).push(e)}}
 cache={source,nodes:[...dict.values()],dict,links,edges,roadIndex,edgeOrder,edgeClear:new Map(),roadCosts:new Map(),geometryCount:G.buildings?.length||0};return cache}
function projection(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l,0,1):0;return{x:a.x+dx*t,z:a.z+dz*t}}
function dry(x,z){return !G.isWater?.(x,z)}
function free(a,b,r=.85){const n=Math.max(1,Math.ceil(dist(a,b)/2));for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(!dry(x,z)||G.blocked?.(x,z,r))return false}return true}
function nearest(p,access=false){
 const n=net(),tested=new Set();
 // Check nearest candidates first. The old graph-order scan swept long
 // paths across the county to arbitrary, progressively closer edges.
 // Bounding-box buckets cannot omit a segment with projection within r.
 function choose(edges,r){const candidates=[];for(const e of edges){if(tested.has(e))continue;const [a,b]=e,q=projection(p,a,b),dx=q.x-p.x,dz=q.z-p.z,gap=dx*dx+dz*dz;if(gap>r*r)continue;candidates.push({a,b,q,gap,e,order:n.edgeOrder.get(e)})}
 candidates.sort((a,b)=>a.gap-b.gap||a.order-b.order);
 for(const c of candidates){tested.add(c.e);if(dry(c.q.x,c.q.z)&&(!access||free(p,c.q)))return {a:c.a,b:c.b,q:c.q}}return null}
 for(const r of [32,76,150]){const near=new Set();for(let x=Math.floor((p.x-r)/48);x<=Math.floor((p.x+r)/48);x++)for(let z=Math.floor((p.z-r)/48);z<=Math.floor((p.z+r)/48);z++)for(const e of n.roadIndex.get(x+','+z)||[])near.add(e);const hit=choose(near,r);if(hit)return hit}
 return choose(n.edges,Infinity)
}
function avoidSafe(a,b,avoid){return !avoid?.some(v=>{const p=v.g?.position||v.position||v;return dist(projection(p,a,b),p)<(v.radius||4.4)})}
function edgeClear(a,b){const n=net(),k=[key(a),key(b)].sort().join('|');if(!n.edgeClear.has(k))n.edgeClear.set(k,free(a,b));return n.edgeClear.get(k)}
function roadCost(a,b){const n=net(),ak=key(a),bk=key(b),cacheable=n.dict.has(ak)&&n.dict.has(bk),k=cacheable?[ak,bk].sort().join('|'):null;if(cacheable&&n.roadCosts.has(k))return n.roadCosts.get(k);const r=roadProfile(a,b),v=dist(a,b)*(r.kind==='highway'?.74:r.kind==='connector'?.9:r.kind==='town'?1.12:1);if(cacheable)n.roadCosts.set(k,v);return v}
function astar(a,b,avoid=[]){const {links,dict}=net(),start=key(a),goal=key(b),cost=new Map([[start,0]]),prev=new Map(),open=[start];while(open.length){open.sort((k,j)=>cost.get(j)+dist(dict.get(j),b)*.74-cost.get(k)-dist(dict.get(k),b)*.74);const k=open.pop();if(k===goal){let out=[dict.get(k)],p=k;while(prev.has(p)){p=prev.get(p);out.unshift(dict.get(p))}return out}for(const q of links.get(k)||[]){const j=key(q),v=cost.get(k)+roadCost(dict.get(k),q);if(v<(cost.get(j)??Infinity)&&edgeClear(dict.get(k),q)&&avoidSafe(dict.get(k),q,avoid)){cost.set(j,v);prev.set(j,k);if(!open.includes(j))open.push(j)}}}return null}
function route(a,b,{finishOffRoad=false,avoid=[]}={}){const from=nearest(a,true),to=nearest(b);if(!from||!to)return [];let path=null,best=Infinity;
 if((key(from.a)===key(to.a)&&key(from.b)===key(to.b)||key(from.a)===key(to.b)&&key(from.b)===key(to.a))&&free(from.q,to.q)&&avoidSafe(from.q,to.q,avoid)){path=[from.q,to.q];best=roadCost(from.q,to.q)}
 for(const x of [from.a,from.b])for(const z of [to.a,to.b]){const r=astar(x,z,avoid);if(!r||!free(from.q,x)||!free(z,to.q)||!avoidSafe(from.q,x,avoid)||!avoidSafe(z,to.q,avoid))continue;const p=[from.q,...r,to.q],d=p.slice(1).reduce((s,v,i)=>s+roadCost(v,p[i]),0);if(d<best){best=d;path=p}}
 if(!path)return [];if(finishOffRoad&&free(to.q,b,.5))path.push({x:b.x,z:b.z});
 return path.filter((p,i,all)=>i===0?dist(a,p)>.35:dist(all[i-1],p)>.35)}
// Keep opposing traffic on separate lanes. At bends the offset lines are joined
// inside the intersection, while the destination remains near its curb.
function laneRoute(a,b,{avoid=[]}={}){const points=[{x:a.x,z:a.z},...route(a,b,{avoid})];if(points.length<2)return [];const out=[];let incoming=null;
 for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i],d=dist(p,q);if(d<.5)continue;const dx=q.x-p.x,dz=q.z-p.z,profile=roadProfile(p,q),ox=-dz/d*profile.lane,oz=dx/d*profile.lane;
 if(d<8){if(free(out.at(-1)||a,q))out.push(q);incoming=null;continue}
 const start={x:p.x+dx/d*Math.min(3,d/3)+ox,z:p.z+dz/d*Math.min(3,d/3)+oz},end={x:q.x-dx/d*Math.min(3,d/3)+ox,z:q.z-dz/d*Math.min(3,d/3)+oz},last=out.at(-1)||a;
 if(free(last,start)&&free(start,end)){if(incoming&&Math.abs(incoming.x*dz/d-incoming.z*dx/d)>.25&&dist(last,start)>2){const curve=[.33,.67].map(t=>({x:(1-t)**2*last.x+2*(1-t)*t*p.x+t*t*start.x,z:(1-t)**2*last.z+2*(1-t)*t*p.z+t*t*start.z}));const chain=[last,...curve,start];if(chain.slice(1).every((v,j)=>free(chain[j],v)&&avoidSafe(chain[j],v,avoid)))out.push(...curve)}out.push(start,end);incoming={x:dx/d,z:dz/d}}
 else if(free(last,q)){out.push(q);incoming=null}
 }return out.filter((p,i)=>i===0||dist(out[i-1],p)>.35)}

const signals=new Map(),stopSigns=new Map(),geo=new T.BoxGeometry(1,1,1),signalLoader=new GLTFLoader();let asset=null,loading=false,clock=0,walkMesh=null;const signalBuckets=new Map(),bucketKey=(x,z)=>Math.floor(x/44)+','+Math.floor(z/44);
function nearSignals(p,r=25){const out=[];for(let x=Math.floor((p.x-r)/44);x<=Math.floor((p.x+r)/44);x++)for(let z=Math.floor((p.z-r)/44);z<=Math.floor((p.z+r)/44);z++)for(const s of signalBuckets.get(x+','+z)||[])if(Math.abs(s.x-p.x)<=r&&Math.abs(s.z-p.z)<=r)out.push(s);return out}
function primitive(parent,mat,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
const digits=new Map();function timerMaterial(sec,green){const k=sec+':'+green;if(digits.has(k))return digits.get(k);const cv=document.createElement('canvas');cv.width=64;cv.height=48;const ctx=cv.getContext('2d');ctx.fillStyle='#101923';ctx.fillRect(0,0,64,48);ctx.fillStyle=green?'#66f290':'#ffcf53';ctx.font='bold 34px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(sec).padStart(2,'0'),32,24);const tex=new T.CanvasTexture(cv),mat=new T.SpriteMaterial({map:tex,depthTest:true});digits.set(k,mat);return mat}
const gray=new T.MeshStandardMaterial({color:'#353840',roughness:.8}),black=new T.MeshStandardMaterial({color:'#1a1f25'}),white=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.75});
function addAsset(s){if(!asset||s.kind==='stop')return;for(const corner of s.corners){if(corner.real)continue;const model=asset.clone(true);corner.group.add(model);corner.pole.visible=false;corner.real=true}}
function requestAsset(){if(loading)return;loading=true;signalLoader.load('./assets/models/post/traffic-light-2.glb',g=>{asset=g.scene;asset.updateMatrixWorld(true);const b=new T.Box3().setFromObject(asset),d=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),scale=3.9/Math.max(.01,d.y);asset.scale.multiplyScalar(scale);asset.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);for(const s of signals.values())addAsset(s)},undefined,()=>{})}
// Durable graph-local control objects; no hard-coded world positions. A quiet
// three-way street can have a genuine stop sign while busy crossroads use lights.
const controlKind=(p,n)=>junctionPolicy(p,n.links.get(key(p))||[])||{kind:'signal'};
function addSignal(p,kind='signal',custom=false,priority=null){const s={id:'traffic:'+key(p),kind,x:p.x,z:p.z,priority,phase:kind==='stop'?'stop':kind==='merge'?'merge':'ns',left:kind==='merge'?0:9+(Math.abs(p.x*3+p.z*7)%13),elapsed:0,queues:{ns:0,ew:0},corners:[],custom,requests:new Map(),walkers:new Map(),walkQueue:new Map(),vehicleClaims:new Map(),clearance:0};signals.set(key(p),s);if(kind==='stop')stopSigns.set(s.id,s);return s}
function registerControl(p){if(!Number.isFinite(p?.x+p?.z)||!['stop','signal'].includes(p.kind))return null;const prev=signals.get(key(p));if(prev){unmountSignal(prev);stopSigns.delete(prev.id);reservations.delete(prev)}const s=addSignal(p,p.kind,true);signalGraph=null;rebuild();return s}
let stopTex=null;
function stopMaterial(){if(stopTex)return stopTex;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#be252b';g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=64+Math.cos(a)*59,y=64+Math.sin(a)*59;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fill();g.lineWidth=5;g.strokeStyle='#fff';g.stroke();g.font='bold 36px system-ui';g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',64,62);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return stopTex=new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide})}
const stopFace=new T.PlaneGeometry(1.08,1.08);
function mountStop(s){for(const [dx,dz,dir] of [[-5.9,-7,'ns'],[5.9,7,'ns'],[-7,5.9,'ew'],[7,-5.9,'ew']]){const links=net().links.get(key(s))||[];if(links.length&&!links.some(p=>dir==='ns'?Math.sign(p.z-s.z)===Math.sign(dz):Math.sign(p.x-s.x)===Math.sign(dx)))continue;const g=new T.Group();g.position.set(s.x+dx,G.landHeight?.(s.x+dx,s.z+dz)||0,s.z+dz);g.rotation.y=dir==='ns'?(dz<0?Math.PI:0):(dx<0?-Math.PI/2:Math.PI/2);G.scene.add(g);primitive(g,gray,0,1.24,0,.09,2.48,.09);const face=new T.Mesh(stopFace,stopMaterial());face.position.set(0,2.55,0);g.add(face);g.userData.trafficControl=s.id;g.userData.trafficControlKind=s.kind;s.corners.push({group:g,lamps:[],dir,stop:true})}}

function registerFixture(s,c,index){if(c.registryId||!G.cityFixtures?.registerObject)return;const id=s.id+':fixture:'+index;c.group.userData.trafficControl=s.id;c.group.userData.trafficControlKind=s.kind;c.registryId=id;G.cityFixtures.registerObject({id,type:s.kind==='stop'?'stop-sign':'traffic-light',mesh:c.group,passive:true,metadata:{controlId:s.id,axis:c.dir,request:'yield'},actions:{observe:{label:s.kind==='stop'?'Stop and yield':'Obey traffic signal',duration:.1,run:()=>true}}})}
function unmountSignal(s){for(const c of s.corners){if(c.registryId)G.cityFixtures?.unregisterObject?.(c.registryId);G.scene.remove(c.group);for(const lamp of c.lamps)lamp.material.dispose()}s.corners.length=0;s.painted=null}
function mountSignal(s){if(s.kind==='merge'||s.corners.length)return;if(s.kind==='stop')return mountStop(s);const p=s;
 // A separate visible head for each approach. Actual existing post mesh loads once and is cloned.
 for(const [dx,dz,dir] of [[7,-7,'ns'],[-7,7,'ns'],[-7,-7,'ew'],[7,7,'ew']]){const group=new T.Group();group.position.set(p.x+dx,G.landHeight?.(p.x+dx,p.z+dz)||0,p.z+dz);group.rotation.y=dir==='ns'?(dz<0?Math.PI:0):(dx<0?-Math.PI/2:Math.PI/2);G.scene.add(group);
 const pole=primitive(group,gray,0,1.7,0,.13,3.4,.13);primitive(group,black,0,3.48,.3,.54,1.26,.4);const lamps=['#e72d32','#e9bb34','#46e06f'].map((color,i)=>primitive(group,new T.MeshBasicMaterial({color}),0,3.92-.44*i,.52,.34,.32,.06));const timer=new T.Sprite(timerMaterial(Math.ceil(s.left),dir===s.phase));timer.position.set(0,2.52,.54);timer.scale.set(.55,.42,1);group.add(timer);group.userData.trafficControl=s.id;group.userData.trafficControlKind=s.kind;s.corners.push({group,pole,lamps,dir,timer});}
 s.painted=null;addAsset(s)}
// Local flat decals rather than 20,000 boxes in one map-spanning draw.
// Only the nearby tile batches attach; the data/control graph stays global.
const walkTiles=new Map(),walkGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);let walkScan=0;
function buildCrosswalkTile(tile){const mesh=new T.InstancedMesh(walkGeo,white,tile.points.length*36),o=new T.Object3D();mesh.name='Local crosswalk decals '+tile.id;let i=0;function stripe(x,z,w,d){const h=(x,z)=>G.landHeight?.(x,z)||0;o.position.set(x,h(x,z)+.089,z);o.rotation.set(Math.atan2(h(x,z-d/2)-h(x,z+d/2),d),0,Math.atan2(h(x+w/2,z)-h(x-w/2,z),w));o.scale.set(w,1,d);o.updateMatrix();mesh.setMatrixAt(i++,o.matrix)}for(const p of tile.points)for(const side of [-1,1])for(let j=-4;j<=4;j++){stripe(p.x+side*6.3,p.z+j*1.25,1.25,.64);stripe(p.x+j*1.25,p.z+side*6.3,.64,1.25)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();return mesh}
function streamCrosswalks(dt){walkScan-=dt;if(walkScan>0||!walkMesh)return;walkScan=.095;const p=(G.car?.g||G.ride?.g||G.hero).position,sealed=G.renderBudget?.exterior.mode==='sealed',radius=G.renderBudget?.pressure>=2?125:165,rows=sealed?[]:[...walkTiles.values()].map(t=>({t,d:Math.max(0,Math.hypot(t.x-p.x,t.z-p.z)-62.3)})).filter(q=>q.d<radius).sort((a,b)=>a.d-b.d),wanted=new Set(rows.map(q=>q.t.id));for(const [id,m] of walkMesh)if(!wanted.has(id)&&m.parent)m.removeFromParent();let built=0;for(const {t} of rows){let m=walkMesh.get(t.id);if(!m&&built<1){m=buildCrosswalkTile(t);walkMesh.set(t.id,m);built++}if(m&&!m.parent)G.scene.add(m)}for(const [id,m] of walkMesh)if(!m.parent&&walkMesh.size>40){m.dispose?.();walkMesh.delete(id)}}
let signalGraph=null;function rebuild(){const n=net(),intersections=n.nodes.filter(p=>dry(p.x,p.z)&&(n.links.get(key(p))?.length||0)>=3),keep=new Set(intersections.map(key));let changed=[...signals].some(([k,s])=>!s.custom&&!keep.has(k))||[...keep].some(k=>!signals.has(k))||!walkMesh;for(const [k,s] of signals)if(!keep.has(k)&&!s.custom){unmountSignal(s);stopSigns.delete(s.id);signals.delete(k)}for(const p of intersections)if(!signals.has(key(p))){const policy=controlKind(p,n);addSignal(p,policy.kind,false,policy.priority||null)}
 if(changed||signalGraph!==n){signalGraph=n;signalBuckets.clear();for(const s of signals.values()){const k=bucketKey(s.x,s.z);(signalBuckets.get(k)||signalBuckets.set(k,[]).get(k)).push(s)}}
 if(changed){for(const m of walkMesh?.values()||[]){m.removeFromParent();m.dispose?.()}walkMesh=new Map();walkTiles.clear();for(const p of intersections)if(signals.get(key(p))?.kind!=='merge'){const k=Math.floor(p.x/88)+','+Math.floor(p.z/88),x=(Math.floor(p.x/88)+.5)*88,z=(Math.floor(p.z/88)+.5)*88,row=walkTiles.get(k)||{id:k,x,z,points:[]};row.points.push(p);walkTiles.set(k,row)}walkScan=0}
 const h=(G.car?.g||G.ride?.g||G.hero).position;for(const s of nearSignals(h,35))if(dist(s,h)<35)mountSignal(s);streamCrosswalks(1);requestAsset()}
function signalAt(p){let best=null,d=Infinity;for(const s of nearSignals(p,10)){const gap=dist(s,p);if(gap<d){best=s;d=gap}}return d<9?best:null}
function approach(p,yaw){const x=Math.sin(yaw),z=Math.cos(yaw),axis=Math.abs(x)>Math.abs(z)?'ew':'ns';let hit=null,d=Infinity;for(const s of nearSignals(p,26)){const dx=s.x-p.x,dz=s.z-p.z,f=dx*x+dz*z,side=Math.abs(dx*z-dz*x);if(f>=0&&f<25&&side<5&&f<d){hit=s;d=f}}return hit?{s:hit,axis,d}:null}
function isGreen(s,axis){return s.kind==='merge'||s.kind!=='stop'&&s.phase===axis}
function nextPhase(s){if(s.phase==='ns'||s.phase==='ew'){s.next=s.phase==='ns'?'ew':'ns';s.phase='yellow';s.left=2}else if(s.phase==='yellow'){s.phase='allred';s.left=1;s.clearance=0}else{const a=s.next||'ns',q=s.queues[a]||0,other=s.queues[a==='ew'?'ns':'ew']||0;s.phase=a;s.left=clamp(8+q*4-other*1.5,6,27);s.elapsed=0}}
const stopHalf=9;const reservations=new Map();
const liveVehicle=c=>!!c?.g?.parent&&c.g.visible!==false&&!c.dead&&!c.sinking&&!c.sunk;
const inside=(s,p,r=stopHalf)=>Math.abs(p.x-s.x)<r&&Math.abs(p.z-s.z)<r;
function releaseReservations(){for(const [s,c] of reservations){const claims=s.vehicleClaims;if(!claims?.size){reservations.delete(s);continue}
 for(const [v] of claims)if(!liveVehicle(v)||!inside(s,v.g.position,stopHalf+.45)||v.driverDisabled||v.parked&&G.rideApp?.trip?.c!==v&&G.car!==v&&G.ride!==v&&!v.responding)claims.delete(v);
 const holder=claims.keys().next().value;if(holder)reservations.set(s,holder);else reservations.delete(s)}
 // Explicit debug reset/graph replacement must not leave a secondary claim alive.
 for(const s of signals.values())if(!reservations.has(s)&&s.vehicleClaims?.size)s.vehicleClaims.clear();
}
const walkState=new WeakMap();
const allVehicles=()=>[...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])];
function intersectionWalk(s,from,to){
 const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);if(d<.03)return null;
 const axis=Math.abs(dx)>Math.abs(dz)?'ew':'ns',coord=axis==='ew'?'x':'z',side=axis==='ew'?'z':'x',a=from[coord]-s[coord],b=to[coord]-s[coord],v=from[side]-s[side];
 // Graph sidewalks at +/-7 line up with the painted crossing. For
 // corner-cutting actors only the same physical crossing is admitted.
 if(Math.abs(v)<4.3||Math.abs(v)>10.4||Math.abs(a)>9.6||Math.abs(b-a)<.09||a*(b-a)>=0)return null;
 if(Math.abs(b)>6.85&&Math.sign(b)===Math.sign(a))return null;
 return{s,axis,coord,side,sign:Math.sign(v),fromSign:Math.sign(a)||-Math.sign(b),a,b}
}
const walkIn=(w,p)=>Math.abs(p[w.coord]-w.s[w.coord])<6.85&&Math.abs(p[w.side]-(w.s[w.side]+w.sign*6.3))<3.0;
function removeWalker(p,w){w.s.walkers.delete(p);w.s.walkQueue.delete(p);if(walkState.get(p)===w)walkState.delete(p)}
function pruneWalk(s){for(const [p,w] of s.walkers){const valid=w.actor?!!w.actor.g?.parent&&w.actor.g.visible!==false&&!w.actor.down&&!w.actor.vehicle:true;
 if(!valid||clock-w.lastSeen>2.8||clock-w.enteredAt>14||w.entered&&!walkIn(w,p)||!w.entered&&clock-w.enteredAt>1.5){removeWalker(p,w);continue}
 if(walkIn(w,p))w.entered=true
 }for(const [p,w] of s.walkQueue)if(clock-w.lastSeen>2.8)s.walkQueue.delete(p)}
function walkingConflicts(s,axis){for(const w of s.walkers.values())if(w.axis!==axis)return true;return false}
function carCrosswalkConflict(w,vehicles){const s=w.s,center=s[w.side]+w.sign*6.3;
 for(const c of vehicles){if(!liveVehicle(c)||Math.abs(c.g.position.y||0)>1.6)continue;const p=c.g.position;if(dist(s,p)>18)continue;
  const speed=Math.max(Math.abs(c.roll||0),Math.abs(c.v||0)),fx=Math.sin(c.g.rotation.y),fz=Math.cos(c.g.rotation.y),dv=w.side==='x'?fx:fz,dc=w.coord==='x'?fx:fz;
  const width=c.kind?.bike?.7:1.2,length=c.kind?.bike?1.35:2.35,halfSide=Math.abs(dv)*length+Math.abs(dc)*width,halfCross=Math.abs(dc)*length+Math.abs(dv)*width;
  // This path physically intersects the selected zebra strip. Adjacent
  // parallel lanes do not block a WALK signal on the other side.
  const overlap=(x,z)=>{const q={x,z};return Math.abs(q[w.side]-center)<halfSide+1.10&&Math.abs(q[w.coord]-s[w.coord])<6.6+halfCross};
  if(overlap(p.x,p.z))return true;
  if(speed>.4&&speed<100){const travel=Math.min(7.5,speed*.85+2);for(let d=.8;d<=travel;d+=.8)if(overlap(p.x+fx*d,p.z+fz*d))return true}
 }
 return false
}
function canCross(from,to,{actor=null}={}){if(!from||!to||Math.abs((from.y??G.landHeight?.(from.x,from.z)??0)-(G.landHeight?.(from.x,from.z)||0))>1.6||Math.hypot(to.x-from.x,to.z-from.z)<.025)return true;
 let active=walkState.get(from);
 if(active){const w=active,insideWalk=walkIn(w,from);if(insideWalk){w.entered=true;w.lastSeen=clock;return true}
  if(w.entered||Math.abs(from[w.coord]-w.s[w.coord])>9.6||clock-w.enteredAt>1.45){removeWalker(from,w);active=null}
  else if(w.s.kind==='stop'||isGreen(w.s,w.axis)){w.lastSeen=clock;return true}else{removeWalker(from,w);active=null}}
 let vehicles;
 for(const s of nearSignals(from,12)){if(s.kind==='merge')continue;const w=intersectionWalk(s,from,to);if(!w)continue;const prev=s.walkQueue.get(from);const request={...w,actor,lastSeen:clock,requestedAt:prev?.requestedAt??clock};if(s.walkQueue.size<70||prev)s.walkQueue.set(from,request);
  // A pedestrian already physically in the crossing (e.g. a saved actor
  // mid-way or a delayed frame) may finish. No new entry on the wrong phase.
  const alreadyInside=Math.abs(w.a)<5.65;
  if(!alreadyInside&&(s.kind!=='stop'&&!isGreen(s,w.axis)||carCrosswalkConflict(w,vehicles??=allVehicles())))return false;
  if(s.walkers.size>=32&&!alreadyInside)return false;
  const accepted={...request,entered:alreadyInside,enteredAt:clock,lastSeen:clock};s.walkQueue.delete(from);s.walkers.set(from,accepted);walkState.set(from,accepted);return true
 }
 return true
}
function walkwayStats(){let active=0,waiting=0,claims=0;for(const s of signals.values()){active+=s.walkers.size;waiting+=s.walkQueue.size;claims+=s.vehicleClaims.size}return{active,waiting,claims}}

function stopped(c){return Math.max(Math.abs(c.v||0),Math.abs(c.roll||0))<.22}
function controlObservation(c,a,dt){if(a?.s.kind==='merge')a=null;const old=c.controlStop;if(!a||inside(a.s,c.g.position)||Math.abs(c.g.position[a.axis==='ew'?'x':'z']-a.s[a.axis==='ew'?'x':'z'])>stopHalf+1.4){if(old){old.s.requests.delete(c);if(old.arrived!==null&&inside(old.s,c.g.position))c.lastControlStop={...old,passedAt:clock}}c.controlStop=null;return}const {s,axis}=a,d=Math.abs(c.g.position[axis==='ew'?'x':'z']-s[axis==='ew'?'x':'z']);if(d<stopHalf-.05)return;let r=old;if(!r||r.s!==s||r.axis!==axis){if(r)r.s.requests.delete(c);r=c.controlStop={s,axis,held:0,arrived:null,lastObserved:-1};if(s.kind==='stop'||!isGreen(s,axis))G.events?.emit?.('traffic-control-request',{controlId:s.id,kind:s.kind,vehicleId:c.trafficId,axis,phase:s.phase})}if(r.lastObserved===clock)return;r.lastObserved=clock;if(stopped(c)){r.held+=dt;if(r.held>=.65&&r.arrived===null){r.arrived=clock;s.requests.set(c,r)}}else if(r.arrived===null)r.held=0;
 // Once stopped, it may creep to the line without losing its completed stop.
 if(r.arrived!==null&&clock-r.arrived>90){r.arrived=clock;s.requests.set(c,r)}
}
function rightTurn(s,axis,p,points){if(!Array.isArray(points))return false;const inbound=axis==='ns'?Math.sign(s.z-p.z):Math.sign(s.x-p.x),rightSign=axis==='ns'?-inbound:inbound;if(!rightSign)return false;
 for(const q of points.slice(0,8)){const side=axis==='ns'?q.x-s.x:q.z-s.z,along=axis==='ns'?q.z-s.z:q.x-s.x;if(Math.abs(side)>=7&&Math.abs(along)<8)return Math.sign(side)===rightSign;if(Math.abs(along)>10&&Math.sign(along)===inbound)return false}return false
}
function controlPermit(c,s,axis,p,points,vehicles,emergency){if(s.kind==='merge'){
 if(!s.priority||s.priority===axis||inside(s,p))return true;
 // A minor approach yields only to actual near, moving, inbound highway traffic.
 return !vehicles.some(v=>{if(v===c||!liveVehicle(v)||parkedObstacle(v))return false;const q=v.g.position,y=v.g.rotation.y,dx=s.x-q.x,dz=s.z-q.z,f=dx*Math.sin(y)+dz*Math.cos(y),side=Math.abs(dx*Math.cos(y)-dz*Math.sin(y));return f>0&&f<22&&side<4.8&&((Math.abs(Math.sin(y))>Math.abs(Math.cos(y))?'ew':'ns')===s.priority)&&Math.max(Math.abs(v.roll||0),Math.abs(v.v||0))>.75})
 }if(emergency)return true;if(isGreen(s,axis))return true;const r=c.controlStop?.s===s?c.controlStop:c.lastControlStop?.s===s&&clock-c.lastControlStop.passedAt<8?c.lastControlStop:null;const held=r?.s===s&&r.axis===axis&&r.arrived!==null;if(!held)return false;
 if(s.kind==='stop'){for(const [v,q] of s.requests){if(v!==c&&liveVehicle(v)&&q.s===s&&q.arrived!==null&&(q.arrived<r.arrived||q.arrived===r.arrived&&String(v.trafficId)<String(c.trafficId))&&!inside(s,v.g.position)&&dist(v.g.position,s)<12)return false}return true}
 // Right on red is an optional in-game rule: stop completely and yield to
 // approaching live traffic and real pedestrians. Never turn during yellow.
 if(G.s.settings?.rightOnRed===false||!['ns','ew'].includes(s.phase)||!rightTurn(s,axis,p,points))return false;
 if(vehicles.some(v=>v!==c&&liveVehicle(v)&&!parkedObstacle(v)&&dist(v.g.position,s)<18&&Math.max(Math.abs(v.roll||0),Math.abs(v.v||0))>.8))return false;
 if((G.people||[]).some(n=>!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&Math.abs(n.g.position.y||0)<1.8&&dist(n.g.position,s)<9))return false;
 if(!G.car&&!G.ride&&dist(G.hero.position,s)<9&&Math.abs(G.hero.position.y||0)<1.8)return false;
 return true
}
// Signals are equipment properties, not police/ambulance class checks. Automatic responders have
// explicit dispatch reasons; manually equipped game vehicles use the same API and audio envelope.
function signal(c,mode,reason='driver request',manual=true){const changed=setSiren(c,mode,reason,manual);if(changed)G.events?.emit?.('vehicle-siren',{vehicleId:c.trafficId,mode,reason:c.siren.reason,position:{x:c.g.position.x,z:c.g.position.z}});return changed}
function syncSiren(c){const police=(G.trafficPolice||[]).includes(c),service=!!c.service;if(police||service&&c.service!=='Coroner')equipSiren(c);if(!c.siren)return;
 if(c===G.car){if(!c.siren.manual&&c.siren.mode!=='off')signal(c,'off','',false);return}if(c.siren.manual)return;if(!police&&!service)return;
 const m=police?G.dispatch?.missionFor?.(c):null,blocked=['vehicle','obstacle','waiting','intersection','pedestrian','siren-yield'].includes(c.trafficWaitReason),interview=police&&G.dispatch?.isInterview?.(c,m);
 const urgent=blocked&&(c.trafficWait||0)>.35&&c.trafficWaitReason!=='pedestrian';const mode=interview?'off':responseSiren(c,m,urgent);signal(c,mode,service?c.service+' response':m?'dispatch '+m.id:'',false)}
G.sirens={equip:equipSiren,set:signal,active:activeSiren,heard:(p,range=52,except=null)=>audibleSignal(p,allVehicles(),range,except),toggle(c){if(!c?.siren)return false;return signal(c,c.siren.mode==='off'?'wail':c.siren.mode==='wail'?'urgent':'off','driver request',true)}};
function update(dt,vehicles){clock+=dt;streamCrosswalks(dt);updateClusters(vehicles);for(const c of vehicles)syncSiren(c);parkingMaintain();releaseReservations();for(const s of signals.values()){s.queues.ns=s.queues.ew=0}for(const c of vehicles){if(!liveVehicle(c)){if(c.controlStop)c.controlStop.s.requests.delete(c);c.controlStop=null;continue}const a=approach(c.g.position,c.g.rotation.y);if(a&&a.d<22)a.s.queues[a.axis]++;if(c.controlStop&&a&&c.controlStop.s===a.s&&a.axis!==c.controlStop.axis&&Math.abs(c.g.position[c.controlStop.axis==='ew'?'x':'z']-a.s[c.controlStop.axis==='ew'?'x':'z'])>stopHalf-.05)controlObservation(c,{s:a.s,axis:c.controlStop.axis},dt);else controlObservation(c,a,dt)}
 const h=(G.car?.g||G.ride?.g||G.hero).position;let mounts=0;for(const s of signals.values()){pruneWalk(s);if(s.kind==='merge')continue;if(s.kind!=='stop'){s.left-=dt;s.elapsed+=dt;if((s.phase==='ns'||s.phase==='ew')&&s.elapsed>=6){const q=s.queues[s.phase],other=s.queues[s.phase==='ns'?'ew':'ns'],waiting=[...s.walkQueue.values()].some(w=>w.axis!==s.phase);const walking=[...s.walkers.values()].some(w=>w.axis===s.phase);if(!q&&(other||waiting)&&!walking)s.left=Math.min(s.left,2)}if(s.left<=0){if(s.phase==='allred'&&(s.walkers.size||reservations.has(s))&&s.clearance<3.5){s.clearance+=.3;s.left=.3}else nextPhase(s)}}const d=dist(s,h),radius=G.renderBudget?.pressure>=2?95:125,visible=d<radius;if(visible&&!s.corners.length&&(d<24||mounts<2)){mountSignal(s);mounts++}else if(d>radius+40&&s.corners.length)unmountSignal(s);for(const [index,c] of s.corners.entries()){c.group.visible=visible;if(visible)registerFixture(s,c,index);if(visible&&!c.stop){const sec=Math.max(0,Math.ceil(s.left)),tag=sec+':'+s.phase;if(c.timerTag!==tag){c.timerTag=tag;c.timer.material=timerMaterial(sec,c.dir===s.phase)}}}if(!visible||s.kind==='stop'||s.painted===s.phase)continue;s.painted=s.phase;for(const c of s.corners){const on=s.phase===c.dir?2:s.phase==='yellow'&&s.next!==c.dir?1:0;for(let i=0;i<c.lamps.length;i++){const palette=['#e72d32','#e9bb34','#46e06f'];c.lamps[i].material.color.set(palette[i]).multiplyScalar(on===i?1:.13)}}}}
function shouldStop(p,yaw,{emergency=false}={}){const a=approach(p,yaw);if(!a||inside(a.s,p)||a.d>stopHalf+4)return false;return !emergency&&!isGreen(a.s,a.axis)}
// Swept intersection entry: a diagonal turning waypoint must obey the signal on
// the street it enters FROM, not the instantaneous facing angle. Cars already
// inside drain on any phase so yellow changes cannot trap them.
function entry(p,q,s,r=stopHalf){if(inside(s,p,r)||!inside(s,q,r))return null;const dx=q.x-p.x,dz=q.z-p.z;let enter=0,axis=null;
 for(const [v,d,c,a] of [[p.x,dx,s.x,'ew'],[p.z,dz,s.z,'ns']]){if(Math.abs(v-c)<r)continue;if(Math.abs(d)<1e-9)return null;const edge=c+(v<c?-r:r),t=(edge-v)/d;if(t<0||t>1)return null;if(t>=enter){enter=t;axis=a}}
 return axis?{axis,t:Math.max(0,Math.min(1,enter))}:null}
function claimIntent(s,axis,p,points){const coord=axis==='ew'?'x':'z',side=axis==='ew'?'z':'x',dir=Math.sign(s[coord]-p[coord]),lane=p[side]-s[side];let straight=false;
 for(const q of points||[]){const f=q[coord]-s[coord],v=q[side]-s[side];if(Math.abs(v)>7&&Math.abs(f)<8)break;if(Math.abs(f)>=8&&Math.sign(f)===dir){straight=Math.abs(v)<4.5;break}}
 return{axis,dir,lane,straight}
}
const compatibleClaim=(a,b)=>a.straight&&b?.straight&&a.axis===b.axis&&a.dir!==b.dir&&Math.abs(a.lane-b.lane)>3.2;
function gateStep(c,p,q,vehicles,{emergency=false,panic=false,points=[],dt=0}={}){for(const s of nearSignals(p,stopHalf+dist(p,q)+1)){const e=entry(p,q,s);if(!e)continue;controlObservation(c,{s,axis:e.axis},dt);
 const intent=claimIntent(s,e.axis,p,points),claims=s.vehicleClaims;
 // Opposing through traffic can use its separate lanes at the same time.
 // Unknown/turning claims remain exclusive; cars already inside always drain.
 const conflict=[...claims].some(([v,a])=>v!==c&&!compatibleClaim(intent,a));
 const occupied=vehicles.some(v=>v!==c&&liveVehicle(v)&&inside(s,v.g.position,6.6)&&(!parkedObstacle(v)||Math.abs(v.roll||v.v||0)>.4)&&!compatibleClaim(intent,claims.get(v)));
 const permitted=panic||controlPermit(c,s,e.axis,p,points,vehicles,emergency);
 const walkConflict=walkingConflicts(s,e.axis)||(!intent.straight&&s.walkers.size>0);
 if(!permitted||conflict||occupied||walkConflict){const t=Math.max(0,e.t-.03);return{x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,blocked:true,signal:s,axis:e.axis,reason:!permitted?(s.kind==='merge'?'merge-yield':s.kind==='stop'?'stop-sign':'signal'):walkConflict?'pedestrian-crossing':'intersection'}}
 claims.set(c,intent);if(!reservations.has(s))reservations.set(s,c);s.requests.delete(c);G.events?.emit?.('traffic-control-release',{controlId:s.id,kind:s.kind,vehicleId:c.trafficId,axis:e.axis,override:emergency||panic});if(c.controlStop?.s===s){c.lastControlStop={...c.controlStop,passedAt:clock};c.controlStop=null}return {...q,blocked:false,signal:s,axis:e.axis}}
 return {...q,blocked:false}}

const parkedObstacle=c=>crashed(c)||c.driverDisabled||c.parked&&G.rideApp?.trip?.c!==c&&G.car!==c&&G.ride!==c&&!c.responding||(!c.driver&&G.car!==c&&G.ride!==c&&!c.responding);
function aheadBlock(c,p,yaw,vehicles,range=8){const fx=Math.sin(yaw),fz=Math.cos(yaw);let hit=null;for(const o of vehicles){if(o===c||!liveVehicle(o))continue;const dx=o.g.position.x-p.x,dz=o.g.position.z-p.z,f=dx*fx+dz*fz;if(f>0&&f<Math.max(3.5,range)&&Math.abs(dx*fz-dz*fx)<2.4&&(!hit||f<hit.f))hit={vehicle:o,f,kind:parkedObstacle(o)?'obstacle':'waiting'}}
 if(hit)return hit;if(!free(p,{x:p.x+fx*range,z:p.z+fz*range},.8))return {kind:'blocked'};return null}
function clearAhead(c,p,yaw,vehicles,range=8){return !aheadBlock(c,p,yaw,vehicles,range)}
function parkedObstaclesNear(p,range=35,except=null){return [...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])].filter(c=>c!==except&&liveVehicle(c)&&parkedObstacle(c)&&dist(c.g.position,p)<range).map(c=>({x:c.g.position.x,z:c.g.position.z,radius:4.4}))}
function pedestrianRisk(p,yaw,range=7){const fx=Math.sin(yaw),fz=Math.cos(yaw);let hit=null;const consider=q=>{const dx=q.x-p.x,dz=q.z-p.z,f=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);if(f>=0&&f<range&&side<2.35&&(!hit||f<hit.f))hit={f,side,position:q}};
 // Only real street bodies, never invisible/off-duty people or a seated driver's local coordinates.
 for(const n of G.people||[])if(!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&n.g.position.x<500&&Math.abs((n.g.position.y||0)-(p.y||0))<1.6)consider(n.g.position);
 if(!G.car&&!G.ride&&G.hero.position.x<500&&Math.abs((G.hero.position.y||0)-(p.y||0))<1.6)consider(G.hero.position);return hit;}
function pedestrianAhead(p,yaw,range=7){return !!pedestrianRisk(p,yaw,range)}
// Find a short, drivable dogleg around a genuinely stationary obstruction.
// Never teleport, push or steer through bodies. No opposing-lane pass unless
// the complete sampled path is clear; moving traffic and walkers keep priority.
function segmentClear(c,a,b,vehicles){if(!free(a,b,c.kind?.bike?.72:1.05))return false;
 const length=dist(a,b),yaw=Math.atan2(b.x-a.x,b.z-a.z);if(pedestrianRisk(a,yaw,length+1.1))return false;
 for(const v of vehicles){if(v===c||!liveVehicle(v))continue;const p=v.g.position,r=c.kind?.bike||v.kind?.bike?1.95:2.85;
  if(dist(projection(p,a,b),p)<r&&!(dist(a,p)<r&&dist(b,p)>dist(a,p)+.5&&dist({x:a.x+(b.x-a.x)*.18,z:a.z+(b.z-a.z)*.18},p)>dist(a,p)))return false;
  // Do not treat a moving oncoming car as stationary during the bypass.
  const speed=Math.abs(v.roll||v.v||0);if(speed>2){const q={x:p.x+Math.sin(v.g.rotation.y)*Math.min(8,speed*.9),z:p.z+Math.cos(v.g.rotation.y)*Math.min(8,speed*.9)};if(dist(projection(q,a,b),q)<r+1)return false}
 }return true
}
function bypass(c,p,to,block,vehicles){if(!block?.vehicle||Math.abs(block.vehicle.roll||block.vehicle.v||0)>1.05)return null;
 const d=dist(p,to),fx=(to.x-p.x)/d,fz=(to.z-p.z)/d,f=block.f;if(d<f+3.1||d<5||f<.15)return null;
 const first=Math.min(1.65,Math.max(.05,f-2.8)),past=Math.min(d-.25,f+3.6);
 for(const shift of [3.7,-3.7,5.4,-5.4]){const side=Math.sign(shift),ox=-fz*shift,oz=fx*shift,pts=[{x:p.x+fx*first+ox,z:p.z+fz*first+oz,y:p.y},{x:p.x+fx*past+ox,z:p.z+fz*past+oz,y:p.y},{x:p.x+fx*Math.min(d,past+2.9),z:p.z+fz*Math.min(d,past+2.9),y:p.y}];
  if(pts.some(q=>{if(!dry(q.x,q.z))return true;const road=nearest(q);return !road||dist(q,road.q)>7.2}))continue;const nodes=[p,...pts];if(nodes.slice(1).every((q,i)=>segmentClear(c,nodes[i],q,vehicles)))return pts
 }return null
}
function wait(c,reason,dt,result='waiting'){c.roll=0;c.trafficWaitReason=reason;c.trafficWait=(c.trafficWait||0)+dt;return result}
// Fictional driving modes use the game's world units, not real-world road rules.
const driveModes={normal:{name:'Normal',pace:1,premium:0},express:{name:'Express',pace:1.24,premium:5},chaotic:{name:'Chaotic',pace:1.58,premium:10}};
function moodState(c){if(!c||c===G.car||c===G.ride||c.partnerDriver||c.cab||c.rideService||c.kind?.bike||!c.driver||c.driverRecord?.role==='police'||(G.trafficPolice||[]).includes(c)||(G.emergencyServices?.vehicles||[]).includes(c))return null;return Number.isInteger(c.driverRecord?.id)?G.population?.memory(c.driverRecord.id):c}
function frustrate(c,amount){const state=moodState(c);if(!state)return null;const m=noteDriverFrustration(state,Number(G.s.clock)||0,amount,c.driverRecord?.id??c.kindIndex);return m;}
function modeOf(c){const name=c?.driveMode||c?.rideStyle||driverMood(moodState(c),Number(G.s.clock)||0);return driveModes[name==='fast'?'express':name==='wild'?'chaotic':name]||driveModes.normal}
function districtLimit(p){if(ashenPoint(p)){const e=nearest(p),r=e&&dist(e.q,p)<15?roadProfile(e.a,e.b,p):null;if(r)return {name:r.name||'Ashen County',limit:r.speed,roadClass:r.kind}}
 const d=G.worldDistrictAt?.(p.x,p.z)||G.neighborhoods?.reduce((a,b)=>!a||dist(b,p)<dist(a,p)?b:a,null),type=d?.biome||'',name=d?.name||'Central City';const limit=/park|coast|woods|residential/i.test(type)||/suburb|beach|projects|garden|neighborhood/i.test(name)?12:/industrial|airport/i.test(type+' '+name)?18:15;return {name,limit,roadClass:'street'}}
function capOf(c){const max=Math.max(4,Number(c?.kind?.max)||22);return Math.max(4,Math.min(max,Number.isFinite(c?.speedCap)?c.speedCap:max))}
function setCap(c,value){if(!c)return false;c.speedCap=Math.max(4,Math.min(Number(c.kind?.max)||22,Number(value)||4));return c.speedCap}
function driveSpeed(c,base=12){const m=modeOf(c),district=districtLimit(c.g.position),limit=district.limit;if(district.roadClass==='highway')base*=1.38;return Math.min(capOf(c),m===driveModes.normal?Math.min(base,limit):m===driveModes.express?Math.min(base*m.pace,limit*1.08):base*m.pace*(.92+.08*Math.sin(clock*1.9+(Number(c.kindIndex)||0))))}
// A vehicle is a solid, oriented arcade envelope. Swept movement checks both
// bodies rather than reacting only once their centers have overlapped.
const envelope=c=>({w:c.kind?.bike?.49:1.04,l:c.kind?.bike?1.03:2.14});
function overlapAt(a,p,b,q,ya=a.g.rotation.y,yb=b.g.rotation.y){const A=envelope(a),B=envelope(b),u={x:Math.cos(ya),z:-Math.sin(ya)},v={x:Math.sin(ya),z:Math.cos(ya)},r={x:Math.cos(yb),z:-Math.sin(yb)},t={x:Math.sin(yb),z:Math.cos(yb)},dot=(x,y)=>x.x*y.x+x.z*y.z,d={x:q.x-p.x,z:q.z-p.z};let depth=Infinity;for(const n of [u,v,r,t]){const h=A.w*Math.abs(dot(n,u))+A.l*Math.abs(dot(n,v))+B.w*Math.abs(dot(n,r))+B.l*Math.abs(dot(n,t))-Math.abs(dot(d,n));if(h<=0)return 0;depth=Math.min(depth,h)}return depth}
function poseClear(c,p,yaw=c.g.rotation.y){const {w,l}=envelope(c),cs=Math.cos(yaw),sn=Math.sin(yaw);for(const z of [-l,0,l])for(const x of [-w,0,w])if(G.blocked?.(p.x+x*cs+z*sn,p.z-x*sn+z*cs,.12,p.y||0))return false;return true}
// Shared arcade crash scene, never a chain of duplicate police calls.
const contacts=new WeakMap(),clusters=new Map();let clusterSeq=0,clusterWorld=G.s;
const crashed=c=>c?.collisionCluster&&clusters.get(c.collisionCluster.id)===c.collisionCluster&&!c.collisionCluster.resolved;
const idFor=c=>String(c?.trafficId??c?.driverRecord?.id??'vehicle');
function finishCluster(row,reason){if(!row||row.resolved)return;row.resolved=true;for(const c of row.vehicles){if(c.collisionCluster===row){c.collisionCluster=null;c.crashChoice=null;c.crashHold=0}}
 clusters.delete(row.id);G.events?.emit?.('traffic-cluster-closed',{eventId:row.id,position:row.position,reason,participantIds:[...row.vehicles].map(idFor)})}
function clusterContact(c,o,speed){
 let row=crashed(c)?c.collisionCluster:crashed(o)?o.collisionCluster:null;if(!row)row=[...clusters.values()].find(r=>!r.resolved&&clock-r.last<12&&dist(c.g.position,r.position)<12);
 // Join a pre-existing scene instead of manufacturing parallel calls for a connected pile-up.
 if(row&&crashed(c)&&crashed(o)&&c.collisionCluster!==o.collisionCluster){const other=c.collisionCluster===row?o.collisionCluster:c.collisionCluster;
  for(const v of other.vehicles){row.vehicles.add(v);if(v.collisionCluster===other)v.collisionCluster=row}for(const v of other.left)row.left.add(v);other.resolved=true;clusters.delete(other.id);
  G.events?.emit?.('traffic-cluster-merged',{eventId:row.id,mergedEventId:other.id,position:row.position})
 }
 const fresh=!row;if(!row){const a=c.g.position,b=o.g.position;row={id:'crash-'+Date.now().toString(36)+'-'+(++clusterSeq),position:{x:(a.x+b.x)/2,z:(a.z+b.z)/2},created:clock,last:clock,vehicles:new Set(),left:new Set(),resolved:false};clusters.set(row.id,row)}
 row.last=clock;for(const v of [c,o])if(!row.vehicles.has(v)){row.vehicles.add(v);v.collisionCluster=row;const hash=[...idFor(v)].reduce((n,x)=>n+x.charCodeAt(0),clusterSeq);
   v.crashChoice={action:v===G.car?'player':hash%5===0?'leave':'wait',at:clock+(hash%5===0?8+hash%4:27),reported:false};v.crashHold=clock+2.2;
 }
 const participantIds=[...row.vehicles].map(idFor);
 if(fresh)incident('collision-cluster',c,o,{speed,physicalContact:true,eventId:row.id,position:row.position,participantIds,clusterId:row.id});else G.events?.emit?.('traffic-cluster-updated',{eventId:row.id,position:row.position,participantIds});
 return row
}
function departCluster(c,row,reason='driver-choice'){
 if(!row||row.left.has(c))return false;row.left.add(c);c.collisionCluster=null;c.crashHold=0;c.crashChoice=null;
 const other=[...row.vehicles].find(v=>v!==c&&!row.left.has(v)&&liveVehicle(v));if(other&&reason!=='danger')incident('hit-and-run',c,other,{eventId:row.id+':leave:'+idFor(c),clusterId:row.id,participantIds:[...row.vehicles].map(idFor),position:{...row.position},physicalContact:true});
 G.events?.emit?.('traffic-cluster-participant',{eventId:row.id,vehicleId:idFor(c),state:reason==='danger'?'danger-departure':'left'});return true
}
function updateClusters(vehicles){
 if(clusterWorld!==G.s){for(const row of [...clusters.values()])finishCluster(row,'save-changed');clusterWorld=G.s}
 for(const row of [...clusters.values()]){
  if(clock-row.created>38){finishCluster(row,'timeout');continue}
  for(const c of row.vehicles){if(row.left.has(c))continue;if(!liveVehicle(c)){row.left.add(c);continue}
   if(c===G.car&&dist(c.g.position,row.position)>14)departCluster(c,row,c.panic?'danger':'player-left');
   else if(c.crashChoice?.action==='leave'&&clock>c.crashChoice.at&&c.driver&&Math.abs(c.impactV||0)<.4)departCluster(c,row);
  }
 }
}
let clusterBound=false;G.hooks.push(()=>{if(!clusterBound&&G.events?.on){clusterBound=true;G.events.on('traffic-cluster-resolved',e=>finishCluster(clusters.get(e.eventId),e.outcome||'officer'))}});
function impactVector(c,x,z){const v=Math.hypot(x,z);if(v<.05)return;c.impactV=Math.min(16,v);c.impactYaw=Math.atan2(x,z)}
function applyContact(c,o,speed){if(!o||speed<.8)return false;const prev=contacts.get(c);if(prev?.other===o&&clock-prev.time<1.15)return false;contacts.set(c,{other:o,time:clock});contacts.set(o,{other:c,time:clock});
 const a=c.g.position,b=o.g.position,len=dist(a,b)||1,nx=(b.x-a.x)/len,nz=(b.z-a.z)/len,first=Math.abs(c.kind?.bike?.62:1),second=Math.abs(o.kind?.bike?.62:1);
 const damage=Math.max(1,Math.min(42,speed*.34+speed*speed*.047));c.hp=Math.max(0,(c.hp??100)-damage*second);o.hp=Math.max(0,(o.hp??100)-damage*first);c.damageSource=o.damageSource=G.car===c?'player':'npc';c.damageActorId=o.damageActorId=G.car===c?'player':c.driverRecord?.id;
 const cy=c.g.rotation.y,oy=o.g.rotation.y,cv=c.v||c.roll||speed*.4,ov=o.v||o.roll||0,spread=Math.min(15,speed*.54);
 // Exaggerated game-only separation impulse plus tangential slide; grounded collision sweep applies it later.
 impactVector(c,-nx*spread*second+Math.sin(cy)*cv*.12,-nz*spread*second+Math.cos(cy)*cv*.12);
 impactVector(o,nx*spread*first+Math.sin(oy)*ov*.16,nz*spread*first+Math.cos(oy)*ov*.16);
 c.v=c.roll=o.v=o.roll=0;frustrate(c,Math.min(3,speed*.18));frustrate(o,Math.min(3,speed*.21));
 G.events?.emit?.('game-audio-impact',{kind:'vehicle-collision',material:'metal',force:speed,contactKey:[idFor(c),idFor(o)].sort().join('|'),vehicleId:c.trafficId,position:{x:(a.x+b.x)/2,y:((a.y||0)+(b.y||0))/2,z:(a.z+b.z)/2}});
 if(speed>=6||crashed(c)||crashed(o))clusterContact(c,o,speed);else incident('collision',c,o,{speed,physicalContact:true});
 if(speed>=8){G.vehiclePhysics?.ejectBike?.(c,speed,c.g.rotation.y);G.vehiclePhysics?.ejectBike?.(o,speed,c.g.rotation.y)}return true
}
function stepImpact(c,dt,vehicles){if(!(c.impactV>.12)||!liveVehicle(c))return false;const p=c.g.position,d=c.impactV*dt,goal={x:p.x+Math.sin(c.impactYaw)*d,z:p.z+Math.cos(c.impactYaw)*d,y:p.y};
 if(!dry(goal.x,goal.z)){c.impactV=0;return false}const q=sweepVehicle(c,p,goal,vehicles,{impact:0,coast:true});p.x=q.x;p.z=q.z;p.y=G.landHeight?.(p.x,p.z)??p.y;c.impactV=q.blocked?0:c.impactV*Math.exp(-dt*3.8);return true
}
// Fictional civilians hear a bounded danger pulse: a persistent, temporary
// GTFO goal over the existing dry road graph, never a teleport or vehicle collision bypass.
let dangerSerial=0;
function noteDanger(position){if(!G.playing||G.range?.active||!Number.isFinite(position?.x+position?.z))return;const source={x:position.x,z:position.z};++dangerSerial;
 for(const c of G.cars||[]){if(!liveVehicle(c)||c===G.car||c===G.ride||c.ks||c.partnerDriver||c.driverDisabled||(!c.driver&&!crashed(c))||dist(c.g.position,source)>64)continue;
  if(crashed(c))departCluster(c,c.collisionCluster,'danger');
  const p=c.panic;if(p&&clock-p.started<7){p.until=Math.min(clock+18,p.started+32);continue}
  c.panic={source,started:clock,until:clock+18,route:null,retry:clock,attempt:0};c.trafficPath=null;c.roadRecovery=null;c.wait=0;c.blockedT=0;
  G.events?.emit?.('traffic-panic',{vehicleId:idFor(c),state:'heard',position:{x:c.g.position.x,z:c.g.position.z}})
 }}
function isPanicked(c){if(!c?.panic)return false;if(clock>c.panic.until){c.panic=null;c.trafficPath=null;c.flowAnchor=null;return false}return true}
function panicRoute(c){const r=c.panic;if(!isPanicked(c)||clock<r.retry)return null;const p=c.g.position,old=dist(p,r.source);
 const choices=net().nodes.filter(q=>dry(q.x,q.z)&&dist(p,q)>38&&dist(p,q)<155&&dist(q,r.source)>old+24).sort((a,b)=>dist(b,r.source)-dist(a,r.source));
 // Sample a few road-node goals only. The existing lane graph validates geometry along the route.
 for(let i=0;i<Math.min(3,choices.length);i++){const n=choices[(r.attempt+i*3)%choices.length],path=laneRoute(p,n);if(path.length&&path.every(q=>dry(q.x,q.z))){r.route=path;r.retry=clock+2;r.attempt++;G.events?.emit?.('traffic-panic',{vehicleId:idFor(c),state:'escape-route',waypoint:n});return path}}
 r.attempt++;r.retry=clock+2.2;return null
}
function sweepVehicle(c,p,q,vehicles,{yaw=c.g.rotation.y,impact=0,coast=false}={}){const n=Math.max(1,Math.ceil(dist(p,q)/.22)),near=vehicles.filter(o=>o!==c&&liveVehicle(o)&&dist(p,o.g.position)<dist(p,q)+6&&Math.abs((p.y||0)-(o.g.position.y||0))<1.6);let last={x:p.x,z:p.z,y:p.y},solid=poseClear(c,last,yaw);
 for(let i=1;i<=n;i++){const next={x:p.x+(q.x-p.x)*i/n,z:p.z+(q.z-p.z)*i/n,y:p.y};const railHit=G.groundRail?.vehicleContact(c,last,next,Math.abs(impact),yaw);if(railHit)return {...last,contact:railHit,blocked:true};let hit=null;for(const o of near){const old=overlapAt(c,last,o,o.g.position,yaw),nextDepth=overlapAt(c,next,o,o.g.position,yaw);if(nextDepth>0&&nextDepth>=old-.002){hit=o;break}}if(hit){if(!coast){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1,ov=hit.roll||hit.v||0,closing=Math.max(0,Math.abs(impact)-ov*(Math.sin(hit.g.rotation.y)*dx/d+Math.cos(hit.g.rotation.y)*dz/d));applyContact(c,hit,Math.max(Math.abs(impact)*.4,closing))}return {...last,contact:hit,blocked:true}}const clear=poseClear(c,next,yaw);if(!clear&&solid)return {...last,blocked:true};if(!clear&&!solid&&i===n)return {x:p.x,z:p.z,y:p.y,blocked:true};if(clear)solid=true;last=next}return {...last,blocked:false}}
// Pull over only if the audible emitter could intersect this vehicle's path. Never
// stop in an occupied intersection, teleport to a curb, or cross geometry/people.
function yieldForSignal(c,to,dt,vehicles){if(activeSiren(c)||c.parked&&c!==G.ride&&c!==G.car&&G.rideApp?.trip?.c!==c)return null;
 const p=c.g.position,heard=audibleSignal(p,vehicles,52,c);if(!heard){delete c.sirenYield;return null}const v=heard.vehicle,q=v.g.position,dyaw=v.g.rotation.y,dx=p.x-q.x,dz=p.z-q.z,along=dx*Math.sin(dyaw)+dz*Math.cos(dyaw),side=Math.abs(dx*Math.cos(dyaw)-dz*Math.sin(dyaw));
 if(along< -5||side>10&&heard.d>18){delete c.sirenYield;return null}const cross=signalAt(p);if(cross&&inside(cross,p,stopHalf))return null;
 let y=c.sirenYield;if(!y||y.emitter!==v){const road=nearest(p),d=dist(p,to);if(!road||d<.4)return null;const yaw=Math.atan2(to.x-p.x,to.z-p.z),fx=Math.sin(yaw),fz=Math.cos(yaw),sign=Math.sign((p.x-road.q.x)*fz-(p.z-road.q.z)*fx)||1;
 const target={x:road.q.x+fz*sign*5.7+fx*2.5,z:road.q.z-fx*sign*5.7+fz*2.5,y:p.y};const travelYaw=Math.atan2(target.x-p.x,target.z-p.z);y=c.sirenYield={emitter:v,target,yaw:travelYaw};}
 if(dist(p,y.target)<.35)return wait(c,'siren-yield',dt);const forward=Math.atan2(y.target.x-p.x,y.target.z-p.z);if(!segmentClear(c,p,y.target,vehicles)||!poseClear(c,y.target,y.yaw))return wait(c,'siren-yield',dt);
 const n=Math.min(dist(p,y.target),dt*3.5),raw={x:p.x+Math.sin(forward)*n,z:p.z+Math.cos(forward)*n,y:p.y},step=sweepVehicle(c,p,raw,vehicles,{yaw:forward,impact:0});if(step.blocked)return wait(c,'siren-yield',dt);const actual=dist(p,step);p.x=step.x;p.z=step.z;p.y=G.landHeight?.(p.x,p.z)??p.y;c.g.rotation.y=forward;c.roll=actual/Math.max(dt,.001);c.trafficWaitReason='siren-yield';return 'waiting'}
function stepVehicleCore(c,to,dt,speed=12,{emergency=false,panic=false,points=[]}={}){G.vehicleLights?.route(c,to,points,speed);const p=c.g.position,vehicles=[...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])];
 if(c.sunk||c.sinking||!dry(p.x,p.z))return wait(c,'blocked',dt,'blocked');if(c.policeHold>0&&!emergency&&!panic)return wait(c,'police',dt);const yielded=panic?null:yieldForSignal(c,to,dt,vehicles);if(yielded)return yielded;
 const id=key(to);if(c.localBypass?.id!==id)c.localBypass=null;let detour=c.localBypass,goal=detour?.pts[0]||to,d=dist(p,goal);
 if(d<.35){if(detour){detour.pts.shift();if(!detour.pts.length){c.localBypass=null;if(detour.skip)return 'arrived'}return 'moving'}c.trafficWaitReason=null;c.trafficWait=0;return 'arrived'}
 if(G.groundRail?.roadYield(p,goal,c))return wait(c,'rail-crossing',dt);let yaw=Math.atan2(goal.x-p.x,goal.z-p.z);const near=Math.min(Math.max(5,3+speed*.42),d+1);c.g.rotation.y=yaw;
 // A turn uses its street of entry; once inside the intersection, clear it even
 // if the light changes. Wait for an actual crossing pedestrian, not a mere
 // camera-proximity trigger or a resident upstairs.
 const risk=pedestrianRisk(p,yaw,Math.max(4,Math.min(12,3+speed*.46)));if(risk){const late=!detour&&risk.f<1.65&&Math.abs(c.roll||0)>7;if(!late)return wait(c,'pedestrian',dt);speed=Math.max(0,Math.abs(c.roll)-18*dt);if(speed<5)return wait(c,'pedestrian',dt)}
 const block=aheadBlock(c,p,yaw,vehicles,Math.min(near,d));if(block){const other=block.vehicle,shape=other?envelope(other):null,angle=other?other.g.rotation.y-yaw:0,gap=envelope(c).l+(shape?shape.l*Math.abs(Math.cos(angle))+shape.w*Math.abs(Math.sin(angle)):1.1)+.65;
  const mayBypass=!detour&&(block.kind==='obstacle'||block.kind==='waiting'&&((c.trafficWait||0)>2.3&&!!signalAt(p)||(c.trafficWait||0)>3.5&&Math.abs(block.vehicle?.roll||block.vehicle?.v||0)<.75&&!['signal','stop-sign','pedestrian','pedestrian-crossing','police','siren-yield'].includes(block.vehicle?.trafficWaitReason)&&!approach(p,yaw)));
  if(mayBypass&&(!(c.bypassRetryAt>clock)||c.bypassRetryVehicle!==other)){c.bypassRetryAt=clock+.75;c.bypassRetryVehicle=other;let target=to,skip=false;if(dist(p,to)<block.f+3.1&&Array.isArray(points)&&points.length>1){const ahead=points[1],len=dist(p,to)||1,far=dist(p,ahead),dx=to.x-p.x,dz=to.z-p.z;if(far>block.f+4&&((ahead.x-p.x)*dx+(ahead.z-p.z)*dz)/(far*len)>.95){target=ahead;skip=true}}const pts=bypass(c,p,target,block,vehicles);if(pts){c.localBypass={id,pts,skip};return wait(c,'detour',dt,'moving')}}
  if(block.kind!=='waiting'){if(detour)c.localBypass=null;return wait(c,block.kind,dt,block.kind)}
  speed=Math.min(speed,Math.max(0,(block.f-gap)*2));if(speed<.4)return wait(c,'vehicle',dt)
 }
 const a=approach(p,yaw);if(!panic&&a&&!inside(a.s,p)&&(a.s.kind==='merge'||!emergency&&!isGreen(a.s,a.axis))&&!controlPermit(c,a.s,a.axis,p,points,vehicles,false))speed=Math.min(speed,Math.max(.65,Math.sqrt(Math.max(0,a.d-stopHalf)*14)));
 if(detour)speed=Math.min(speed,3.8);
 speed=Math.min(speed,Math.abs(c.roll||0)+Math.max(.45,9*dt));const n=Math.min(d,speed*dt),raw={x:p.x+Math.sin(yaw)*n,z:p.z+Math.cos(yaw)*n},q=gateStep(c,p,raw,vehicles,{emergency,panic,points,dt});
 if(!free(p,q,c.kind?.bike?.72:.88))return wait(c,'blocked',dt,'blocked');
 const actualStep=sweepVehicle(c,p,q,vehicles,{yaw,impact:Math.abs(c.roll||0)}),actual=dist(p,actualStep);p.x=actualStep.x;p.z=actualStep.z;const ground=G.landHeight?.(p.x,p.z);if(Number.isFinite(ground)&&!G.isWater?.(p.x,p.z))p.y=ground;c.roll=actual/Math.max(dt,.001);if(actualStep.blocked)return wait(c,actualStep.contact?'vehicle':'geometry',dt,actualStep.contact?'obstacle':'blocked');if(q.blocked)return wait(c,q.reason||'signal',dt);
 c.trafficWait=0;c.trafficWaitReason=null;return 'moving'
}
// Persistent short maneuver: bounded directional scan, reverse only on a clear
// swept path, then rejoin/recalculate toward the original route destination.
function recoveryClear(c,a,b,yaw,vehicles){
 if(!dry(b.x,b.z)||G.groundRail?.roadYield(a,b,c))return false;const d=dist(a,b);if(d<.04)return false;
 const movementYaw=Math.atan2(b.x-a.x,b.z-a.z);if(pedestrianRisk(a,movementYaw,d+2.2))return false;
 const nearby=vehicles.filter(v=>v!==c&&liveVehicle(v)&&dist(a,v.g.position)<d+8&&Math.abs((a.y||0)-(v.g.position.y||0))<1.9);let last=a,clear=poseClear(c,a,yaw);const n=Math.ceil(d/.35);
 for(let i=1;i<=n;i++){const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n,y:a.y};const ok=poseClear(c,p,yaw);if(!ok&&(clear||i===n))return false;if(ok)clear=true;
 for(const v of nearby){const old=overlapAt(c,last,v,v.g.position,yaw),depth=overlapAt(c,p,v,v.g.position,yaw);if(depth>0&&depth>=old-.002)return false}
 last=p}
 const road=nearest(b);return !!road&&dist(road.q,b)<(roadProfile(road.a,road.b,road.q).width*.5+1.6)
}
function recoveryPlan(c,to,points,vehicles,r){const p=c.g.position,yaw=c.g.rotation.y,scan=recoveryCandidates(p,yaw,(a,b,h)=>recoveryClear(c,a,b,h,vehicles),{side:c.kind?.bike?2.65:3.5,back:3.8});r.scan=Object.fromEntries(Object.entries(scan).map(([k,v])=>[k,v.clear]));
 const side=[scan.left,scan.right].filter(v=>v.clear).sort((a,b)=>dist(a.point,to)-dist(b.point,to))[0];
 if(side&&r.attempts%3!==2){r.phase='side';r.target=side.point;r.yaw=Math.atan2(side.point.x-p.x,side.point.z-p.z)}
 else if(scan.back.clear){r.phase='reverse';r.target=scan.back.point;r.yaw=yaw}
 else if(scan.front.clear&&dist(scan.front.point,to)<dist(p,to)){r.phase='forward';r.target=scan.front.point;r.yaw=yaw}
 else return false;
 r.attempts++;r.maneuvers=(r.maneuvers||0)+1;G.events?.emit?.('vehicle-recovery',{vehicleId:c.trafficId,phase:r.phase,scan:r.scan,target:{x:r.target.x,z:r.target.z}});return true
}
function replanRecovery(c,to,points,r){if(!Array.isArray(points)||!points.length||points[0]!==to||r.replans>=3)return false;const end=points.at(-1),goalKey=key(end),budget=c.recoveryRouteBudget?.goal===goalKey?c.recoveryRouteBudget:(c.recoveryRouteBudget={goal:goalKey,count:0,last:-99});if(budget.count>=5||clock-budget.last<3)return false;budget.last=clock;const p=c.g.position,avoid=parkedObstaclesNear(p,48,c),alternate=laneRoute(p,end,{avoid});if(!alternate.length)return false;const last=alternate.at(-1);if(dist(last,end)>4||dist(last,end)>.4&&!free(last,end,.8))return false;if(dist(last,end)>.35)alternate.push({...end});
 if(dist(alternate[0],p)<.35)alternate.shift();if(!alternate.length)return false;points.splice(0,points.length,...alternate);r.replans++;budget.count++;c.localBypass=null;G.events?.emit?.('vehicle-route-recovered',{vehicleId:c.trafficId,destination:{x:end.x,z:end.z},waypoints:alternate.length});return true}
function recoveryMotion(c,to,dt,options,vehicles,r){const p=c.g.position,target=r.target,yaw=r.yaw;if(!target)return null;const d=dist(p,target);
 if(d<.28){r.phase=null;r.target=null;r.elapsed=0;r.cooldown=.7;c.roll=0;if(replanRecovery(c,to,options.points,r))c.roadRecovery=null;return 'moving'}
 if(!recoveryClear(c,p,target,yaw,vehicles)){r.phase=null;r.target=null;r.elapsed=0;r.cooldown=.9;return wait(c,'vehicle',dt)}
 const n=Math.min(d,dt*(r.phase==='reverse'?2.6:3.1)),raw={x:p.x+(target.x-p.x)/d*n,z:p.z+(target.z-p.z)/d*n,y:p.y},q=gateStep(c,p,raw,vehicles,{points:[target,...(options.points||[])],dt,emergency:false,panic:!!options.panic});if(q.blocked)return wait(c,q.reason||'intersection',dt);
 const step=sweepVehicle(c,p,q,vehicles,{yaw,impact:0}),actual=dist(p,step);if(step.blocked||actual<.002)return wait(c,'vehicle',dt);
 p.x=step.x;p.z=step.z;p.y=G.landHeight?.(p.x,p.z)??p.y;c.g.rotation.y=yaw;c.roll=r.phase==='reverse'?-actual/Math.max(.001,dt):actual/Math.max(.001,dt);c.trafficWait=0;c.trafficWaitReason='recovery-'+r.phase;return 'moving'
}
function stepVehicle(c,to,dt,speed=12,options={}){if(!c?.g||!to||!Number.isFinite(to.x+to.z)||!(dt>0))return 'blocked';const id=key(to),p=c.g.position,r=c.roadRecovery?.id===id?c.roadRecovery:(c.roadRecovery={id,elapsed:0,attempts:0,replans:0,maneuvers:0,cooldown:0,phase:null,target:null});r.cooldown=Math.max(0,r.cooldown-dt);
 if(c.dead||c.driverDisabled){r.phase=null;r.target=null;return wait(c,'blocked',dt,'blocked')}if(c.sunk||c.sinking||c.policeHold>0&&!options.emergency&&!options.panic){r.phase=null;r.target=null;return stepVehicleCore(c,to,dt,speed,options)}
 let vehicles;if(r.phase){vehicles=allVehicles();const yielded=options.panic?null:yieldForSignal(c,to,dt,vehicles);if(yielded)return yielded;return recoveryMotion(c,to,dt,options,vehicles,r)}
 const before={x:p.x,z:p.z},oldYaw=c.g.rotation.y,result=stepVehicleCore(c,to,dt,speed,options),moved=dist(before,p),reason=c.trafficWaitReason;
 if(result==='arrived'||moved>Math.max(.025,dt*.3)){r.elapsed=0;if(moved>dt*1.2)r.attempts=0;return result}
 if(legitimateWait(reason)){r.elapsed=0;return result}
 if(['blocked','geometry','obstacle','vehicle','waiting','detour'].includes(reason)){c.g.rotation.y=oldYaw;r.elapsed+=dt;if(c.localBypass&&r.elapsed>2.1)c.localBypass=null;if(!c.localBypass&&r.elapsed>1.25&&r.cooldown<=0){vehicles??=allVehicles();if(recoveryPlan(c,to,options.points,vehicles,r)){r.elapsed=0;return recoveryMotion(c,to,dt,options,vehicles,r)}r.cooldown=.85;if(r.elapsed>3&&replanRecovery(c,to,options.points,r)){c.roadRecovery=null;return 'moving'}}}
 return result
}
// Cameras watch the actual stop line, not proximity to a red light. Entering on green/yellow
// and leaving during red, reversing away, or stopping before the crosswalk does not issue a notice.
function manualCrossing(c,p,q){if(!c||c.dead||dist(p,q)<.015)return null;
 const pending=c.manualRed;if(pending){if(!inside(pending.s,q,8)){c.manualRed=null;if(rightTurn(pending.s,pending.axis,pending.from,[q])||((pending.axis==='ns'?q.z-pending.s.z:q.x-pending.s.x)*pending.inbound)<-6)return null;return incident('red-light',c,null,{source:'camera',signal:{x:pending.s.x,z:pending.s.z,axis:pending.axis},phase:pending.phase})||null}return null}
 for(const sig of nearSignals(p,7+dist(p,q))){const crossed=entry(p,q,sig,6.0);if(!crossed)continue;
  if(sig.kind==='stop'){const r=c.controlStop?.s===sig?c.controlStop:c.lastControlStop?.s===sig&&clock-c.lastControlStop.passedAt<8?c.lastControlStop:null;if(r?.s===sig&&r.arrived!==null)return null;return incident('stop-sign',c,null,{source:'traffic-control',signal:{x:sig.x,z:sig.z,axis:crossed.axis},phase:'stop'})||null}
  const yellow=sig.phase==='yellow'&&sig.next!==crossed.axis;if(isGreen(sig,crossed.axis)||yellow)return null;
  const inbound=crossed.axis==='ns'?Math.sign(sig.z-p.z):Math.sign(sig.x-p.x),exit=crossed.axis==='ns'?{x:sig.x-inbound*9,z:sig.z}:{x:sig.x,z:sig.z+inbound*9};
  if(controlPermit(c,sig,crossed.axis,p,[exit],[...(G.cars||[]),...(G.trafficPolice||[])],false)){c.manualRed={s:sig,axis:crossed.axis,inbound,from:{x:p.x,z:p.z},phase:sig.phase};return null}
  const event=incident('red-light',c,null,{source:'camera',signal:{x:sig.x,z:sig.z,axis:crossed.axis},phase:sig.phase});return event||null;
 }return null
}
// Curb slots are deterministic road-edge objects, generated once per road graph.
// They cost no per-slot meshes, and remain valid when the exterior draw budget is off.
let parkingGraph=null,slots=[],slotBuckets=new Map(),parkingSave=null;const reservationsBySlot=new Map(),parkingByCar=new Map(),parkingRetry=new WeakMap();
const parkBucket=(x,z)=>Math.floor(x/44)+','+Math.floor(z/44);
function parkingIndex(){const graph=net();if(graph===parkingGraph)return;parkingGraph=graph;slots=[];slotBuckets=new Map();for(const [a0,b0] of graph.edges){let a=a0,b=b0;if(key(a)>key(b))[a,b]=[b,a];const len=dist(a,b);if(len<31||Math.abs(a.x-b.x)>.2&&Math.abs(a.z-b.z)>.2)continue;const fx=(b.x-a.x)/len,fz=(b.z-a.z)/len;
 for(let d=14;d<=len-14;d+=7.2)for(const side of [-1,1]){const x=a.x+fx*d-fz*side*4.9,z=a.z+fz*d+fx*side*4.9,yaw=Math.atan2(fx*side,fz*side),id='curb:'+key(a)+'|'+key(b)+':'+d.toFixed(1)+':'+side;if(roadProfile(a,b,{x,z}).kind==='highway')continue;const slot={id,x,z,yaw,side,edge:[{x:a.x,z:a.z},{x:b.x,z:b.z}],validated:null,approach:{x:a.x+fx*(d-side*9)-fz*side*2.3,z:a.z+fz*(d-side*9)+fx*side*2.3},align:{x:x-fx*side*2.5,z:z-fz*side*2.5}};
  slots.push(slot);const k=parkBucket(x,z);if(!slotBuckets.has(k))slotBuckets.set(k,[]);slotBuckets.get(k).push(slot)}}}
function parkingNearby(p,r=50){parkingIndex();const out=[];for(let x=Math.floor((p.x-r)/44);x<=Math.floor((p.x+r)/44);x++)for(let z=Math.floor((p.z-r)/44);z<=Math.floor((p.z+r)/44);z++)for(const slot of slotBuckets.get(x+','+z)||[])if(dist(slot,p)<=r)out.push(slot);return out}
function parkValid(slot,c){if(slot.validated==null){const test={kind:{},g:{rotation:{y:slot.yaw}}};slot.validated=dry(slot.x,slot.z)&&poseClear(test,{x:slot.x,z:slot.z,y:0},slot.yaw)&&free(slot.approach,slot.align,.8)&&free(slot.align,slot,.8)&&!nearSignals(slot,11.5).some(s=>dist(s,slot)<11.5)}return slot.validated&&poseClear(c,{x:slot.x,z:slot.z,y:0},slot.yaw)}
function parkingCars(){return [...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])]}
function parkingOccupied(slot,c){const owner=reservationsBySlot.get(slot.id);if(owner&&owner!==c&&liveVehicle(owner))return true;const test={kind:c?.kind||{},g:{rotation:{y:slot.yaw}}};return parkingCars().some(o=>o!==c&&liveVehicle(o)&&dist(o.g.position,slot)<6&&overlapAt(test,slot,o,o.g.position,slot.yaw)>0)}
function parkingRelease(c){const a=parkingByCar.get(c);if(!a)return false;if(reservationsBySlot.get(a.slot.id)===c)reservationsBySlot.delete(a.slot.id);parkingByCar.delete(c);delete c.curbParking;c.localBypass=null;return true}
function parkingMaintain(){if(parkingSave!==G.s){parkingSave=G.s;for(const c of parkingByCar.keys())delete c.curbParking;parkingByCar.clear();reservationsBySlot.clear()}for(const [c,a] of parkingByCar){if(!liveVehicle(c)||c.sunk||c.driverDisabled||a.phase==='parked'&&dist(c.g.position,a.slot)>3||a.phase!=='parked'&&clock-a.last>24)parkingRelease(c)}}
function parkingRequest(c,point,{radius=65}={}){parkingMaintain();if(!c?.g||!point||!Number.isFinite(point.x+point.z))return null;const prior=parkingByCar.get(c);if(prior){prior.last=clock;return prior.slot}if((parkingRetry.get(c)||0)>clock)return null;const p=c.g.position,choices=parkingNearby(point,radius).sort((a,b)=>dist(a,point)-dist(b,point)||dist(a.approach,p)-dist(b.approach,p));for(const slot of choices.slice(0,32)){if(!parkValid(slot,c)||parkingOccupied(slot,c))continue;const fx=Math.sin(slot.yaw),fz=Math.cos(slot.yaw),dx=slot.approach.x-p.x,dz=slot.approach.z-p.z,inline=Math.abs(dx*fz-dz*fx)<.6&&dx*fx+dz*fz>=-.35&&free(p,slot.approach,.8);let path=inline?[slot.approach]:laneRoute(p,slot.approach);const end=path.at(-1)||p;if(dist(end,slot.approach)>.4){if(!free(end,slot.approach,.8))continue;path.push(slot.approach)}path=path.filter(q=>dist(q,p)>.35);path.push(slot.align,slot);const state={slot,path,phase:'approach',last:clock,stalled:0};parkingByCar.set(c,state);reservationsBySlot.set(slot.id,c);c.curbParking=state;c.parked=false;parkingRetry.delete(c);return slot}parkingRetry.set(c,clock+1.5);return null}
function parkingStep(c,dt){const a=parkingByCar.get(c);if(!a)return 'unavailable';a.last=clock;if(a.phase==='parked')return 'parked';if(!liveVehicle(c)){parkingRelease(c);return 'unavailable'}const p=c.g.position,to=a.path[0];if(!to||dist(p,a.slot)<.32){if(parkingOccupied(a.slot,c)||dist(p,a.slot)>.5){parkingRelease(c);return 'unavailable'}c.g.rotation.y=a.slot.yaw;c.roll=c.v=0;c.parked=true;a.phase='parked';G.events?.emit?.('vehicle-parked',{vehicleId:c.trafficId,driverId:c.driverRecord?.id??null,spaceId:a.slot.id,position:{x:p.x,z:p.z}});return 'parked'}
 if(a.path.length<=2)a.phase='align';const result=stepVehicle(c,to,dt,a.phase==='align'?3.3:Math.min(c.ks&&Number.isFinite(c.storyCruiseCap)?c.storyCruiseCap:11,driveSpeed(c,c.ks&&Number.isFinite(c.storyCruiseCap)?c.storyCruiseCap:11)),{points:a.path});if(result==='arrived'){a.path.shift();a.stalled=0;return 'moving'}if(result==='moving'){a.stalled=0;return 'moving'}if(['signal','stop-sign','pedestrian','pedestrian-crossing','intersection'].includes(c.trafficWaitReason))return 'waiting';if((a.stalled+=dt)>12){parkingRelease(c);return 'unavailable'}return 'waiting'}
function parkingRestore(c,id){parkingMaintain();parkingIndex();const slot=slots.find(s=>s.id===id);if(!slot||parkingOccupied(slot,c)||dist(c.g.position,slot)>.65)return false;const a={slot,phase:'parked',path:[],last:clock};parkingByCar.set(c,a);reservationsBySlot.set(slot.id,c);c.curbParking=a;return true}
const parking={request:parkingRequest,step:parkingStep,release:parkingRelease,restore:parkingRestore,nearby:parkingNearby,available:(s,c)=>parkValid(s,c||{kind:{}})&&!parkingOccupied(s,c),state:c=>parkingByCar.get(c),stats:()=>({slots:slots.length,reserved:reservationsBySlot.size,active:parkingByCar.size})};
const recent=new Map();let seq=0;
function incident(kind,c,other=null,details={}){if(recent.size>240)for(const [k,t] of recent)if(clock-t>60)recent.delete(k);const id=c.driverRecord?.id??c.trafficId??'unknown',victim=other?.driverRecord?.id??other?.trafficId??other?.rid??'none',k=kind+':'+(c.trafficId??id)+':'+victim+(details.signal?':'+details.signal.x+','+details.signal.z:'');if(clock-(recent.get(k)??-999)<10)return false;recent.set(k,clock);const p=c.g.position,playerResponsible=G.car===c;const data={kind,eventId:Date.now().toString(36)+'-'+(++seq),registeredOwnerId:c.reg!=null?'player':c.registeredOwnerId??(c.driverRecord?.id??null),driverId:playerResponsible?'player':id,playerResponsible,playerDriver:playerResponsible,x:p.x,z:p.z,position:{x:p.x,z:p.z},otherId:victim,vehicleId:c.trafficId,amount:kind==='red-light'?80:kind==='collision'?150:100,...details};G.events?.emit('trafficIncident',data);G.events?.emit('traffic-incident',{...data,vehicle:c,other});return data}
G.traffic={stepImpact,noteDanger,isPanicked,panicRoute,crashed,departCluster,get clusters(){return [...clusters.values()]},parking,roadProfile,junctionPolicy,recoveryClear,driveModes,modeOf,frustrate,districtLimit,capOf,setCap,driveSpeed,overlapAt,poseClear,sweepVehicle,applyContact,signals,controls:signals,stopSigns,registerControl,net,route,laneRoute,nearest,free,dry,edgeClear,rebuild,update,approach,signalAt,isGreen,canCross,crossingFor:p=>walkState.has(p),shouldStop,clearAhead,parkedObstaclesNear,pedestrianAhead,pedestrianRisk,stepVehicle,gateStep,rightTurn,controlPermit,reservations,walkwayStats,incident,manualCrossing,get time(){return clock}};
let refresh=0;G.hooks.push(dt=>{if((refresh-=dt)<=0){refresh=3;rebuild()}}); 
