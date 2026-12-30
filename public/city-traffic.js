// Per-intersection adaptive traffic and shared road routing. No global synchronized light.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {G} from './city3d.js?v=303';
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
 cache={source,nodes:[...dict.values()],dict,links,edges,edgeClear:new Map(),geometryCount:G.buildings?.length||0};return cache}
function projection(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l,0,1):0;return{x:a.x+dx*t,z:a.z+dz*t}}
function dry(x,z){return !G.isWater?.(x,z)}
function free(a,b,r=.85){const n=Math.max(1,Math.ceil(dist(a,b)/2));for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(!dry(x,z)||G.blocked?.(x,z,r))return false}return true}
function nearest(p,access=false){let hit=null,d=Infinity;for(const [a,b] of net().edges){const q=projection(p,a,b),gap=dist(p,q);if(gap<d&&dry(q.x,q.z)&&(!access||free(p,q))){d=gap;hit={a,b,q}}}return hit}
function avoidSafe(a,b,avoid){return !avoid?.some(v=>{const p=v.g?.position||v.position||v;return dist(projection(p,a,b),p)<(v.radius||4.4)})}
function edgeClear(a,b){const n=net(),k=[key(a),key(b)].sort().join('|');if(!n.edgeClear.has(k))n.edgeClear.set(k,free(a,b));return n.edgeClear.get(k)}
function astar(a,b,avoid=[]){const {links,dict}=net(),start=key(a),goal=key(b),cost=new Map([[start,0]]),prev=new Map(),open=[start];while(open.length){open.sort((k,j)=>cost.get(j)+dist(dict.get(j),b)-cost.get(k)-dist(dict.get(k),b));const k=open.pop();if(k===goal){let out=[dict.get(k)],p=k;while(prev.has(p)){p=prev.get(p);out.unshift(dict.get(p))}return out}for(const q of links.get(k)||[]){const j=key(q),v=cost.get(k)+dist(dict.get(k),q);if(v<(cost.get(j)??Infinity)&&edgeClear(dict.get(k),q)&&avoidSafe(dict.get(k),q,avoid)){cost.set(j,v);prev.set(j,k);if(!open.includes(j))open.push(j)}}}return null}
function route(a,b,{finishOffRoad=false,avoid=[]}={}){const from=nearest(a,true),to=nearest(b);if(!from||!to)return [];let path=null,best=Infinity;
 if((key(from.a)===key(to.a)&&key(from.b)===key(to.b)||key(from.a)===key(to.b)&&key(from.b)===key(to.a))&&free(from.q,to.q)&&avoidSafe(from.q,to.q,avoid)){path=[from.q,to.q];best=dist(from.q,to.q)}
 for(const x of [from.a,from.b])for(const z of [to.a,to.b]){const r=astar(x,z,avoid);if(!r||!free(from.q,x)||!free(z,to.q)||!avoidSafe(from.q,x,avoid)||!avoidSafe(z,to.q,avoid))continue;const p=[from.q,...r,to.q],d=p.slice(1).reduce((s,v,i)=>s+dist(v,p[i]),0);if(d<best){best=d;path=p}}
 if(!path)return [];if(finishOffRoad&&free(to.q,b,.5))path.push({x:b.x,z:b.z});
 return path.filter((p,i,all)=>i===0?dist(a,p)>.35:dist(all[i-1],p)>.35)}
// Keep opposing traffic on separate lanes. At bends the offset lines are joined
// inside the intersection, while the destination remains near its curb.
function laneRoute(a,b,{avoid=[]}={}){const points=[{x:a.x,z:a.z},...route(a,b,{avoid})];if(points.length<2)return [];const out=[];for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i],d=dist(p,q);if(d<.5)continue;const dx=q.x-p.x,dz=q.z-p.z,ox=-dz/d*2.3,oz=dx/d*2.3;if(d<8||Math.abs(dx)>.5&&Math.abs(dz)>.5){out.push(q);continue}const start={x:p.x+dx/d*Math.min(3,d/3)+ox,z:p.z+dz/d*Math.min(3,d/3)+oz},end={x:q.x-dx/d*Math.min(3,d/3)+ox,z:q.z-dz/d*Math.min(3,d/3)+oz};const last=out.at(-1)||a;if(free(last,start)&&free(start,end)){out.push(start,end)}else if(free(last,q))out.push(q)}return out.filter((p,i)=>i===0||dist(out[i-1],p)>.35)}
const signals=new Map(),geo=new T.BoxGeometry(1,1,1),signalLoader=new GLTFLoader();let asset=null,loading=false,clock=0,walkMesh=null;const signalBuckets=new Map(),bucketKey=(x,z)=>Math.floor(x/44)+','+Math.floor(z/44);
function nearSignals(p,r=25){const out=[];for(let x=Math.floor((p.x-r)/44);x<=Math.floor((p.x+r)/44);x++)for(let z=Math.floor((p.z-r)/44);z<=Math.floor((p.z+r)/44);z++)for(const s of signalBuckets.get(x+','+z)||[])if(Math.abs(s.x-p.x)<=r&&Math.abs(s.z-p.z)<=r)out.push(s);return out}
function primitive(parent,mat,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
const digits=new Map();function timerMaterial(sec,green){const k=sec+':'+green;if(digits.has(k))return digits.get(k);const cv=document.createElement('canvas');cv.width=64;cv.height=48;const ctx=cv.getContext('2d');ctx.fillStyle='#101923';ctx.fillRect(0,0,64,48);ctx.fillStyle=green?'#66f290':'#ffcf53';ctx.font='bold 34px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(sec).padStart(2,'0'),32,24);const tex=new T.CanvasTexture(cv),mat=new T.SpriteMaterial({map:tex,depthTest:true});digits.set(k,mat);return mat}
const gray=new T.MeshStandardMaterial({color:'#353840',roughness:.8}),black=new T.MeshStandardMaterial({color:'#1a1f25'}),white=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.75});
function addAsset(s){if(!asset)return;for(const corner of s.corners){if(corner.real)continue;const model=asset.clone(true);corner.group.add(model);corner.pole.visible=false;corner.real=true}}
function requestAsset(){if(loading)return;loading=true;signalLoader.load('./assets/models/post/traffic-light-2.glb',g=>{asset=g.scene;asset.updateMatrixWorld(true);const b=new T.Box3().setFromObject(asset),d=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),scale=3.9/Math.max(.01,d.y);asset.scale.multiplyScalar(scale);asset.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);for(const s of signals.values())addAsset(s)},undefined,()=>{})}
function addSignal(p){const s={x:p.x,z:p.z,phase:'ns',left:9+(Math.abs(p.x*3+p.z*7)%13),elapsed:0,queues:{ns:0,ew:0},corners:[]};signals.set(key(p),s);return s}
function unmountSignal(s){for(const c of s.corners){G.scene.remove(c.group);for(const lamp of c.lamps)lamp.material.dispose()}s.corners.length=0;s.painted=null}
function mountSignal(s){if(s.corners.length)return;const p=s;
 // A separate visible head for each approach. Actual existing post mesh loads once and is cloned.
 for(const [dx,dz,dir] of [[7,-7,'ns'],[-7,7,'ns'],[-7,-7,'ew'],[7,7,'ew']]){const group=new T.Group();group.position.set(p.x+dx,0,p.z+dz);group.rotation.y=dir==='ns'?(dz<0?Math.PI:0):(dx<0?-Math.PI/2:Math.PI/2);G.scene.add(group);
 const pole=primitive(group,gray,0,1.7,0,.13,3.4,.13);primitive(group,black,0,3.48,.3,.54,1.26,.4);const lamps=['#e72d32','#e9bb34','#46e06f'].map((color,i)=>primitive(group,new T.MeshBasicMaterial({color}),0,3.92-.44*i,.52,.34,.32,.06));const timer=new T.Sprite(timerMaterial(Math.ceil(s.left),dir===s.phase));timer.position.set(0,2.52,.54);timer.scale.set(.55,.42,1);group.add(timer);s.corners.push({group,pole,lamps,dir,timer});}
 s.painted=null;addAsset(s)}
let signalGraph=null;function rebuild(){const n=net(),intersections=n.nodes.filter(p=>dry(p.x,p.z)&&(n.links.get(key(p))?.length||0)>=3),keep=new Set(intersections.map(key));let changed=keep.size!==signals.size||[...keep].some(k=>!signals.has(k));for(const [k,s] of signals)if(!keep.has(k)){unmountSignal(s);signals.delete(k)}for(const p of intersections)if(!signals.has(key(p)))addSignal(p);
 if(changed||signalGraph!==n){signalGraph=n;signalBuckets.clear();for(const s of signals.values()){const k=bucketKey(s.x,s.z);(signalBuckets.get(k)||signalBuckets.set(k,[]).get(k)).push(s)}}
 if(changed){if(walkMesh)G.scene.remove(walkMesh);walkMesh=new T.InstancedMesh(geo,white,intersections.length*36);const o=new T.Object3D();let i=0;for(const p of intersections)for(const side of [-1,1])for(let j=-4;j<=4;j++){o.position.set(p.x+side*6.3,.04,p.z+j*1.25);o.scale.set(1.25,.03,.64);o.updateMatrix();walkMesh.setMatrixAt(i++,o.matrix);o.position.set(p.x+j*1.25,.04,p.z+side*6.3);o.scale.set(.64,.03,1.25);o.updateMatrix();walkMesh.setMatrixAt(i++,o.matrix)}walkMesh.instanceMatrix.needsUpdate=true;G.scene.add(walkMesh)}
 const h=(G.car?.g||G.ride?.g||G.hero).position;for(const s of nearSignals(h,125))if(dist(s,h)<125)mountSignal(s);requestAsset()}
function signalAt(p){let best=null,d=Infinity;for(const s of nearSignals(p,10)){const gap=dist(s,p);if(gap<d){best=s;d=gap}}return d<9?best:null}
function approach(p,yaw){const x=Math.sin(yaw),z=Math.cos(yaw),axis=Math.abs(x)>Math.abs(z)?'ew':'ns';let hit=null,d=Infinity;for(const s of nearSignals(p,26)){const dx=s.x-p.x,dz=s.z-p.z,f=dx*x+dz*z,side=Math.abs(dx*z-dz*x);if(f>=0&&f<25&&side<5&&f<d){hit=s;d=f}}return hit?{s:hit,axis,d}:null}
function isGreen(s,axis){return s.phase===axis}
function nextPhase(s){if(s.phase==='ns'||s.phase==='ew'){s.next=s.phase==='ns'?'ew':'ns';s.phase='yellow';s.left=2}else if(s.phase==='yellow'){s.phase='allred';s.left=1}else{const a=s.next||'ns',q=s.queues[a]||0,other=s.queues[a==='ew'?'ns':'ew']||0;s.phase=a;s.left=clamp(8+q*4-other*1.5,6,27);s.elapsed=0}}
const stopHalf=9;const reservations=new Map();
const liveVehicle=c=>!!c?.g?.parent&&c.g.visible!==false&&!c.dead&&!c.sinking&&!c.sunk;
const inside=(s,p,r=stopHalf)=>Math.abs(p.x-s.x)<r&&Math.abs(p.z-s.z)<r;
function releaseReservations(){for(const [s,c] of reservations){if(!liveVehicle(c)||!inside(s,c.g.position,stopHalf+.4))reservations.delete(s)}}
function update(dt,vehicles){clock+=dt;releaseReservations();for(const s of signals.values()){s.queues.ns=s.queues.ew=0}for(const c of vehicles){if(!liveVehicle(c))continue;const a=approach(c.g.position,c.g.rotation.y);if(a&&a.d<22)a.s.queues[a.axis]++}
 const h=(G.car?.g||G.ride?.g||G.hero).position;for(const s of signals.values()){s.left-=dt;s.elapsed+=dt;if((s.phase==='ns'||s.phase==='ew')&&s.elapsed>=6){const q=s.queues[s.phase],other=s.queues[s.phase==='ns'?'ew':'ns'];if(!q&&other)s.left=Math.min(s.left,2)}if(s.left<=0)nextPhase(s);const d=dist(s,h),visible=d<125;if(visible&&!s.corners.length)mountSignal(s);else if(d>190&&s.corners.length)unmountSignal(s);for(const c of s.corners){c.group.visible=visible;if(visible){const sec=Math.max(0,Math.ceil(s.left)),tag=sec+':'+s.phase;if(c.timerTag!==tag){c.timerTag=tag;c.timer.material=timerMaterial(sec,c.dir===s.phase)}}}if(!visible||s.painted===s.phase)continue;s.painted=s.phase;for(const c of s.corners){const on=s.phase===c.dir?2:s.phase==='yellow'&&s.next!==c.dir?1:0;for(let i=0;i<c.lamps.length;i++){const palette=['#e72d32','#e9bb34','#46e06f'];c.lamps[i].material.color.set(palette[i]).multiplyScalar(on===i?1:.13)}}}}
function canCross(from,to){const dx=to.x-from.x,dz=to.z-from.z,axis=Math.abs(dx)>Math.abs(dz)?'ew':'ns';if(Math.hypot(dx,dz)<.01)return true;for(const s of nearSignals(from,12)){const a=axis==='ew'?from.x-s.x:from.z-s.z,b=axis==='ew'?to.x-s.x:to.z-s.z,side=axis==='ew'?Math.abs(from.z-s.z):Math.abs(from.x-s.x);if(side>10||side<4||Math.abs(a)<5.8)continue;if(Math.abs(a)<9&&a*(b-a)<0){if(!isGreen(s,axis))return false;for(const c of G.cars||[])if(liveVehicle(c)&&dist(c.g.position,s)<8&&Math.abs(c.roll||c.v||0)>1)return false}}return true}
function shouldStop(p,yaw,{emergency=false}={}){const a=approach(p,yaw);if(!a||inside(a.s,p)||a.d>stopHalf+4)return false;return !emergency&&!isGreen(a.s,a.axis)}
// Swept intersection entry: a diagonal turning waypoint must obey the signal on
// the street it enters FROM, not the instantaneous facing angle. Cars already
// inside drain on any phase so yellow changes cannot trap them.
function entry(p,q,s,r=stopHalf){if(inside(s,p,r)||!inside(s,q,r))return null;const dx=q.x-p.x,dz=q.z-p.z;let enter=0,axis=null;
 for(const [v,d,c,a] of [[p.x,dx,s.x,'ew'],[p.z,dz,s.z,'ns']]){if(Math.abs(v-c)<r)continue;if(Math.abs(d)<1e-9)return null;const edge=c+(v<c?-r:r),t=(edge-v)/d;if(t<0||t>1)return null;if(t>=enter){enter=t;axis=a}}
 return axis?{axis,t:Math.max(0,Math.min(1,enter))}:null}
function gateStep(c,p,q,vehicles,{emergency=false}={}){for(const s of nearSignals(p,stopHalf+dist(p,q)+1)){const e=entry(p,q,s);if(!e)continue;const holder=reservations.get(s);const occupied=vehicles.some(v=>v!==c&&liveVehicle(v)&&inside(s,v.g.position,6.6)&&(!v.parked||Math.abs(v.roll||v.v||0)>0.1));if((!emergency&&!isGreen(s,e.axis))||(holder&&holder!==c)||occupied){const t=Math.max(0,e.t-.03);return {x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,blocked:true,signal:s,axis:e.axis}}
 reservations.set(s,c);return {...q,blocked:false,signal:s,axis:e.axis}}return {...q,blocked:false}}

const parkedObstacle=c=>c.parked||c.driverDisabled||(!c.driver&&G.car!==c&&G.ride!==c&&!c.responding);
function aheadBlock(c,p,yaw,vehicles,range=8){const fx=Math.sin(yaw),fz=Math.cos(yaw);let hit=null;for(const o of vehicles){if(o===c||!liveVehicle(o))continue;const dx=o.g.position.x-p.x,dz=o.g.position.z-p.z,f=dx*fx+dz*fz;if(f>0&&f<Math.max(3.5,range)&&Math.abs(dx*fz-dz*fx)<2.4&&(!hit||f<hit.f))hit={vehicle:o,f,kind:parkedObstacle(o)?'obstacle':'waiting'}}
 if(hit)return hit;if(!free(p,{x:p.x+fx*range,z:p.z+fz*range},.8))return {kind:'blocked'};return null}
function clearAhead(c,p,yaw,vehicles,range=8){return !aheadBlock(c,p,yaw,vehicles,range)}
function parkedObstaclesNear(p,range=35,except=null){return (G.cars||[]).filter(c=>c!==except&&liveVehicle(c)&&parkedObstacle(c)&&dist(c.g.position,p)<range).map(c=>({x:c.g.position.x,z:c.g.position.z,radius:4.4}))}
function pedestrianRisk(p,yaw,range=7){const fx=Math.sin(yaw),fz=Math.cos(yaw);let hit=null;const consider=q=>{const dx=q.x-p.x,dz=q.z-p.z,f=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);if(f>=0&&f<range&&side<2.35&&(!hit||f<hit.f))hit={f,side,position:q}};
 // Only real street bodies, never invisible/off-duty people or a seated driver's local coordinates.
 for(const n of G.people||[])if(!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&n.g.position.x<500)consider(n.g.position);
 if(!G.car&&!G.ride&&G.hero.position.x<500)consider(G.hero.position);return hit;}
function pedestrianAhead(p,yaw,range=7){return !!pedestrianRisk(p,yaw,range)}
function stepVehicle(c,to,dt,speed=12,{emergency=false}={}){const p=c.g.position,d=dist(p,to);if(c.sunk||c.sinking||!dry(p.x,p.z)){c.roll=0;return 'blocked'}if(c.policeHold>0&&!emergency){c.roll=0;return 'waiting'}if(d<.35)return 'arrived';const yaw=Math.atan2(to.x-p.x,to.z-p.z),vehicles=[...(G.cars||[]),...(G.trafficPolice||[])],near=Math.min(Math.max(5,3+speed*.42),d+1);c.g.rotation.y=yaw;
 // Look beyond a nearby route waypoint; the bumper still extends past it. A late pedestrian
 // entering inside the bonnet while the car is already fast can still suffer a genuine impact.
 const risk=pedestrianRisk(p,yaw,Math.max(4,Math.min(12,3+speed*.46)));if(risk){const late=risk.f<1.65&&Math.abs(c.roll||0)>7;if(!late){c.roll=0;return 'waiting'}speed=Math.max(0,Math.abs(c.roll)-18*dt);if(speed<5){c.roll=0;return 'waiting'}}
 const block=aheadBlock(c,p,yaw,vehicles,Math.min(near,d));if(block){if(block.kind!=='waiting'){c.roll=0;return block.kind}const gap=c.kind?.bike?2.6:4.15;speed=Math.min(speed,Math.max(0,(block.f-gap)*2));if(speed<.4){c.roll=0;return 'waiting'}}
 // Smooth acceleration on an open lane, and brake for the stop line before entering the box.
 const a=approach(p,yaw);if(a&&!inside(a.s,p)&&!emergency&&!isGreen(a.s,a.axis))speed=Math.min(speed,Math.max(.8,Math.sqrt(Math.max(0,a.d-stopHalf)*14)));
 speed=Math.min(speed,Math.abs(c.roll||0)+Math.max(.45,9*dt));const n=Math.min(d,speed*dt);const raw={x:p.x+Math.sin(yaw)*n,z:p.z+Math.cos(yaw)*n},q=gateStep(c,p,raw,vehicles,{emergency});if(!free(p,q)){c.roll=0;return 'blocked'}const actual=dist(p,q);p.x=q.x;p.z=q.z;c.roll=actual/Math.max(dt,.001);if(q.blocked){c.roll=0;return 'waiting'}return 'moving'}
// Cameras watch the actual stop line, not proximity to a red light. Entering on green/yellow
// and leaving during red, reversing away, or stopping before the crosswalk does not issue a notice.
function manualCrossing(c,p,q){if(!c||c.dead||dist(p,q)<.015)return null;
 for(const sig of nearSignals(p,7+dist(p,q))){const crossed=entry(p,q,sig,6.0);if(!crossed)continue;
  const yellow=sig.phase==='yellow'&&sig.next!==crossed.axis;if(isGreen(sig,crossed.axis)||yellow)return null;
  const event=incident('red-light',c,null,{source:'camera',signal:{x:sig.x,z:sig.z,axis:crossed.axis},phase:sig.phase});return event||null;
 }return null
}
const recent=new Map();let seq=0;
function incident(kind,c,other=null,details={}){if(recent.size>240)for(const [k,t] of recent)if(clock-t>60)recent.delete(k);const id=c.driverRecord?.id??c.trafficId??'unknown',victim=other?.driverRecord?.id??other?.trafficId??other?.rid??'none',k=kind+':'+(c.trafficId??id)+':'+victim+(details.signal?':'+details.signal.x+','+details.signal.z:'');if(clock-(recent.get(k)??-999)<10)return false;recent.set(k,clock);const p=c.g.position,playerResponsible=G.car===c;const data={kind,eventId:Date.now().toString(36)+'-'+(++seq),registeredOwnerId:c.reg!=null?'player':c.registeredOwnerId??(c.driverRecord?.id??null),driverId:playerResponsible?'player':id,playerResponsible,playerDriver:playerResponsible,x:p.x,z:p.z,position:{x:p.x,z:p.z},otherId:victim,vehicleId:c.trafficId,amount:kind==='red-light'?80:kind==='collision'?150:100,...details};G.events?.emit('trafficIncident',data);G.events?.emit('traffic-incident',{...data,vehicle:c,other});return data}
G.traffic={signals,net,route,laneRoute,nearest,free,dry,edgeClear,rebuild,update,approach,signalAt,isGreen,canCross,shouldStop,clearAhead,parkedObstaclesNear,pedestrianAhead,pedestrianRisk,stepVehicle,gateStep,reservations,incident,manualCrossing,get time(){return clock}};
let refresh=0;G.hooks.push(dt=>{if((refresh-=dt)<=0){refresh=3;rebuild()}}); 
