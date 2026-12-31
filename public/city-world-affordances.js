/* Persistent logical interaction points on actual streamed City props.
 * Geometry is owned by the prop/room system; affordances never request a GLB.
 * Spatial bins prevent citywide scans in gameplay, and active uses alone tick. */
import * as T from './vendor/three.module.js';
import {G,walk,say,panel,save} from './city3d.js?v=320';
import {propType,createOccupancy,DEFAULT_ACTIONS,foodPurchase} from './city-affordance-core.js?v=320';
const labels={hydrant:'Fire hydrant',seat:'Seat',bed:'Bed',sink:'Sink',light:'Light',bin:'Trash bin',vending:'Vending machine',fridge:'Refrigerator','food-counter':'Food counter',door:'Door','stop-sign':'Stop sign','traffic-light':'Traffic signal'};
const actorOf=a=>a?.g||a,planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cellKey=(x,z)=>Math.floor(x/24)+','+Math.floor(z/24);
function attached(o,visible=false){for(let n=o;n;n=n.parent){if(visible&&!n.visible)return false;if(n===G.scene)return true}return false}
function under(node,root){for(let n=node;n;n=n.parent)if(n===root)return true;return false}
const dog=a=>['pug','shepherd','dog'].includes(a?.userData?.kind);
const resident=a=>(G.residentAI?.active||[]).find(n=>n.g===a)||(G.people||[]).find(n=>n.g===a);
const state=a=>a===G.hero?G.s:resident(a)?.rid!=null?G.population?.memory?.(resident(a).rid):a.userData;
const actorId=a=>a===G.hero?'player':resident(a)?.rid??a.id;
function alive(a,role){if(!a?.position||!attached(a))return false;if(role==='service')return a.userData?.emergencyCrew===true||a.userData?.emergencyVehicle===true||a.userData?.emergencyService==='Fire';if(role==='dog')return dog(a)&&a.visible;
 if(!a.h7)return false;if(a===G.hero)return G.playing&&!G.heroDown&&!G.car&&!G.ride&&!G.cine&&!G.storySceneActive&&!G.habitatFloors?.riding;
 const n=resident(a);return !n||(!n.dead&&!n.emergencyCase&&!n.down&&!n.angry&&!n.calling&&!n.vehicle&&!n.crew&&a.visible)}
function waterEffect(p,size=1){
 const points=new Float32Array(28*6),geo=new T.BufferGeometry(),attr=new T.BufferAttribute(points,3);geo.setAttribute('position',attr);
 const material=new T.LineBasicMaterial({color:'#74d4fa',transparent:true,opacity:.8,depthWrite:false});
 const mesh=new T.LineSegments(geo,material);mesh.position.copy(p);geo.boundingSphere=new T.Sphere(new T.Vector3(0,size,0),size*2.1);mesh.name='Local active water spray';G.scene.add(mesh);
 return {mesh,update(t){for(let i=0;i<28;i++){const j=i*6,v=((t*2.6+i*.071)%1),a=i*2.399;for(let k=0;k<2;k++){const s=Math.max(0,v-k*.045);points[j+k*3]=Math.sin(a)*s*.64*size;points[j+k*3+1]=(Math.sin(s*Math.PI)*1.65+s*.18)*size;points[j+k*3+2]=Math.cos(a)*s*.64*size}}attr.needsUpdate=true},dispose(){mesh.removeFromParent();geo.dispose();material.dispose()}};
}
export function createWorldAffordances(){
 const objects=new Map(),allObjects=new Map(),byProp=new WeakMap(),buckets=new Map(),dynamic=new Set(),sessions=new Map(),active=new Set(),registered=new WeakSet();
 let serial=0,scan=0,bootstrap=false,saveRef=null,clock=0;
 function point(f){if(f.descriptor){const q=f.descriptor;return q.parent.localToWorld(new T.Vector3(...q.position))}if(f.parent)return f.parent.localToWorld(new T.Vector3(...f.position));return f.mesh?.localToWorld(new T.Vector3(...f.position))||new T.Vector3()}
 function live(f,visible=false){if(f.descriptor){const q=f.descriptor;if(q.dead)return false;
  // Static world props remain logically present when their chunk is parked by
  // LOD. Service routing can find the actual hydrant without loading meshes;
  // player/NPC use still requires a visible visual or fallback.
  if(q.cell&&!visible)return true;if(!attached(q.parent,visible))return false;if(!visible)return true;
  return !!q.holder?.visible||q.hide?.some(o=>attached(o,true))
 }return attached(f.mesh||f.parent,visible)}
 function bindVisual(f,physical){if(!physical||!f)return;physical.userData.cityObjectId=f.id;physical.userData.cityAffordance={id:f.id,kind:f.type,actions:Object.keys(f.actions)};physical.cityActions=Object.fromEntries(Object.entries(f.actions).map(([k,d])=>[k,{...d,run:(a,p)=>f.use(a,k,p),canUse:(a,p)=>f.canUse(a,k,p)}]))}
 function bindPropVisual(q,mesh){const f=byProp.get(q)||registerProp(q);if(f)bindVisual(f,mesh);return f}
 function registerObject(opts={}){
  const {id=opts.type+':'+(++serial),type,mesh,parent,descriptor,position=[0,0,0],passive=false,metadata={}}=opts;
  if(!type||(!mesh&&!parent&&!descriptor)||objects.has(id))return objects.get(id)||null;
  const actions=Object.freeze({...DEFAULT_ACTIONS[type],...opts.actions}),f={id,type,mesh,parent,descriptor,position,passive,metadata,actions,state:createOccupancy(),seen:clock};
  f.worldPoint=()=>point(f);f.use=(actor,action,payload)=>use(f,actor,action,payload);f.canUse=(actor,action,payload)=>canUse(f,actorOf(actor),action,payload);f.menu=()=>menu(f);
  objects.set(id,f);allObjects.set(id,f);
  bindVisual(f,descriptor?.holder||descriptor?.hide?.[0]||mesh);
  if(descriptor?.cell||opts.staticAnchor||passive&&['stop-sign','traffic-light'].includes(type)){const p=point(f),key=cellKey(p.x,p.z);f.cell=key;if(!buckets.has(key))buckets.set(key,new Set());buckets.get(key).add(f)}else dynamic.add(f);
  return f;
 }
 function registerProp(q){if(!q||registered.has(q))return byProp.get(q)||null;registered.add(q);const type=propType(q.id);if(!type)return null;
  const p=q.parent?.localToWorld(new T.Vector3(...q.position));const id=q.cell&&p?'prop:'+q.id+':'+Math.round(p.x*100)+':'+Math.round(p.z*100):'prop:'+q.id+':'+q.serial;
  const passive=['door','traffic-light','stop-sign'].includes(type),f=registerObject({id,descriptor:q,type,passive,metadata:{model:q.id,fit:q.size}});if(f?.descriptor===q)byProp.set(q,f);return f;
 }
 function unregisterObject(input){
  const f=typeof input==='string'?objects.get(input):input;if(!f||objects.get(f.id)!==f)return false;
  if(f.state.user)cancel(f.state.user);objects.delete(f.id);allObjects.delete(f.id);active.delete(f);
  if(f.cell){const a=buckets.get(f.cell);a?.delete(f);if(!a?.size)buckets.delete(f.cell)}else dynamic.delete(f);
  const mesh=f.descriptor?.holder||f.mesh;if(mesh?.userData.cityObjectId===f.id){delete mesh.userData.cityObjectId;delete mesh.userData.cityAffordance;delete mesh.cityActions}return true;
 }
 function unregisterProp(q){const f=byProp.get(q);if(f){unregisterObject(f);byProp.delete(q)}}
 function detach(root){for(const f of [...dynamic])if(under(f.descriptor?.parent||f.mesh||f.parent,root))unregisterObject(f)}
 function nearby(type,p,r=2,{visible=false,floor=true}={}){
  if(!p||!Number.isFinite(p.x+p.z))return[];r=Math.max(.1,Math.min(120,Number(r)||2));const subset=new Set(dynamic),loX=Math.floor((p.x-r)/24),hiX=Math.floor((p.x+r)/24),loZ=Math.floor((p.z-r)/24),hiZ=Math.floor((p.z+r)/24);
  for(let ix=loX;ix<=hiX;ix++)for(let iz=loZ;iz<=hiZ;iz++)for(const f of buckets.get(ix+','+iz)||[])subset.add(f);
  const found=[];for(const f of subset){if(type&&f.type!==type||!live(f,visible))continue;const q=point(f),d=planar(q,p);if(d<=r&&(!floor||Math.abs(q.y-(p.y??0))<=1.7))found.push([f,d])}
  return found.sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
 }
 function canUse(f,a,action,payload){
  const d=f.actions[action];if(!d||!alive(a,d.role||'human')||f.state.user!==null||f.state.cooldown>0||sessions.has(a)||G.cityFixtures?.sessions?.has(a)||!live(f,d.role!=='service'))return false;
  const q=point(f),p=a.getWorldPosition(new T.Vector3()),radius=d.role==='service'?5:d.role==='dog'?1.4:f.type==='bed'?2.5:1.9;
  if(planar(p,q)>radius||Math.abs(p.y-q.y)>1.65)return false;if(a===G.hero&&G.doorBusy)return false;
  if(d.kind==='discard'&&a===G.hero&&!G.s.items?.includes(payload?.item))return false;
  if(['drink','meal'].includes(d.kind)){const mem=state(a),n=resident(a),price=d.kind==='meal'?(f.metadata.price||8):3,prior=d.kind==='meal'?mem?.lastMeal:mem?.lastDrink;if(!mem||!n&&a!==G.hero||(mem.cash??n?.record?.cash??0)<price||a!==G.hero&&prior&&G.s.clock-prior.at<15)return false;}
  return typeof d.canUse!=='function'||d.canUse(a,payload,f)!==false;
 }
 function use(f,input,action,payload){
  if(saveRef!==G.s){for(const a of [...sessions.keys()])cancel(a,false);saveRef=G.s}
  const a=actorOf(input),d=f.actions[action];if(!canUse(f,a,action,payload)||!f.state.reserve(a,action,d.duration??1,payload))return false;
  const q={f,a,action,d,payload,prior:a.position.clone(),priorYaw:a.rotation.y,pose:null,fx:null,clock:0};sessions.set(a,q);active.add(f);
  try{if(typeof d.run==='function'&&d.run(a,payload,f)===false){cancel(a);return false}}catch{cancel(a);return false}
  const p=point(f);
  if(a===G.hero&&!f.passive){G.resetMovement?.();G.fixtureBusy=f.id;G.doorBusy=true;say(d.label+'…',d.duration??1)}
  if(d.kind==='water'){p.y+=.55;q.fx=waterEffect(p,1);G.events?.emit?.('hydrant-water',{fixtureId:f.id,x:p.x,y:p.y,z:p.z,actorId:actorId(a),action,active:true})}
  else if(d.kind==='wash'){p.y+=.85;q.fx=waterEffect(p,.17);q.pose='fixture-wash'}
  else if(d.kind==='sit'){q.pose='fixture-sit';const front=new T.Vector3(0,0,-.15);if(f.descriptor)front.applyAxisAngle(new T.Vector3(0,1,0),f.descriptor.yaw||0);a.rotation.y=f.descriptor?.yaw??a.rotation.y;
   // Seat movement is the short, explicit animation into an actual fixture,
   // never a street teleport. Restore the original walkable spot afterward.
   if(planar(a.position,p)<1.9&&Math.abs(a.position.y-p.y)<.7){a.position.x=p.x+front.x;a.position.z=p.z+front.z;a.userData.fixtureSeatY=a.position.y-.29}
  }else if(d.kind==='rest'){q.pose='fixture-rest'}
  else if(d.kind==='drink'||d.kind==='meal'){q.pose='fixture-drink'}
  else if(d.kind==='sniff'){a.rotation.y=Math.atan2(p.x-a.position.x,p.z-a.position.z);a.userData.anim='Idle'}
  else if(d.kind==='discard')q.pose='fixture-reach';
  if(q.pose)G.poseH7?.(a,q.pose,1,d.duration??1);
  G.events?.emit?.('fixture-use',{fixtureId:f.id,kind:f.type,actorId:actorId(a),action,phase:'started'});return true;
 }
 function cleanup(q,completed,restorePosition=true){const {a,f,d}=q;delete a.userData.fixtureSeatY;
  if(restorePosition&&d.kind==='sit'&&alive(a,'human')){a.position.copy(q.prior);a.rotation.y=q.priorYaw}
  if(q.fx)q.fx.dispose();if(d.kind==='water'){const p=point(f);G.events?.emit?.('hydrant-water',{fixtureId:f.id,x:p.x,y:p.y,z:p.z,actorId:actorId(a),action:q.action,active:false})}
  if(a.h7?.pose?.startsWith('fixture-'))a.h7.poseUntil=0;
  if(a===G.hero&&G.fixtureBusy===f.id){G.fixtureBusy=null;G.doorBusy=false}
  sessions.delete(a);if(completed){const m=state(a);if(m)m.lastWorldObject={id:f.id,type:f.type,action:q.action,clock:G.s.clock};G.events?.emit?.('fixture-use',{fixtureId:f.id,kind:f.type,actorId:actorId(a),action:q.action,phase:'completed'})}
 }
 function cancel(a,restorePosition=true){const q=sessions.get(a);if(!q)return false;q.f.state.cancel(a);cleanup(q,false,restorePosition);return true}
 function complete(q){const {a,f,d,payload}=q,m=state(a);let result=true;
  if(d.kind==='rest'&&a===G.hero)G.s.hp=Math.min(100,(G.s.hp??100)+20);
  if(d.kind==='wash'&&m){m.hygiene=1;m.lastHandWash=G.s.clock}
  if(['drink','meal'].includes(d.kind)){const n=resident(a),id=actorId(a),price=d.kind==='meal'?(f.metadata.price||8):3,receipt=foodPurchase(m,{price,clock:G.s.clock,kind:d.kind,fixtureId:f.id,actorId:id,openingCash:n?.record?.cash??0,taskId:payload?.taskId||null,businessId:f.metadata.businessId||null});result=!!receipt;if(receipt){G.events?.emit?.('resident-food',{actorId:id,...receipt});if(receipt.businessId&&id==='player')G.events?.emit?.('business-sale',{actorId:id,businessId:receipt.businessId,sector:'retail',amount:price});if(id!=='player'&&!receipt.taskId)G.events?.emit?.('shopping',{actorId:id,businessId:receipt.businessId,place:f.metadata.businessName||'Food counter',amount:price,items:[d.kind==='meal'?'meal':'water'],receiptId:receipt.id});if(id!=='player')save()}}
  if(d.kind==='discard'&&a===G.hero){const i=G.s.items?.indexOf(payload?.item)??-1;if(i<0)result=false;else G.s.items.splice(i,1)}
  try{if(typeof d.complete==='function'&&d.complete(a,payload,f)===false)result=false}catch{result=false}
  cleanup(q,result);if(a===G.hero){if(result){say(d.kind==='inspect'?labels[f.type]+' · '+(f.descriptor?.id||'City fixture'):'Done.',2);save()}else say('That item is no longer available.',2)}
 }
 function menu(f){
  if(f.state.user)return panel(labels[f.type]||f.type,'In use. Try again shortly.',[]);
  const choices=[];for(const [k,d] of Object.entries(f.actions)){
   if(d.role&&d.role!=='human')continue;
   if(d.kind==='discard'){for(const it of G.s.items||[])if(it&&typeof it.name==='string')choices.push(['Discard '+it.name,()=>{if(!f.use(G.hero,k,{item:it}))say('Item no longer available.')}]);continue}
   choices.push([d.label,()=>{if(!f.use(G.hero,k))say('Move closer to an available object.',2)}]);
  }
  if(f.type==='hydrant'&&G.pets?.dog){choices.push(['Let your dog sniff',()=>{const a=G.pets.dog;if(!a||!f.use(a,'sniff'))say('Your dog needs to get closer.')}])}
  panel(labels[f.type]||f.type,choices.length?'A real object in the city.':'No available action.',choices);
 }
 function tick(dt,t,allowAction=true){
  clock+=dt;if(saveRef!==G.s){for(const a of [...sessions.keys()])cancel(a,false);saveRef=G.s}
  if(!bootstrap&&G.cityPropStreaming?.descriptors){bootstrap=true;for(const q of G.cityPropStreaming.descriptors())registerProp(q)}
  for(const f of active){
   const a=f.state.user,q=sessions.get(a);
   if(q&&(!alive(a,q.d.role||'human')||!live(f,q.d.role!=='service')||planar(a.getWorldPosition(new T.Vector3()),point(f))>(q.d.role==='service'?5.5:2.5))){cancel(a);continue}
   if(q){q.clock+=dt;q.fx?.update(q.clock)}
   const result=f.state.tick(dt);if(result&&q)complete(q);
   if(f.state.user===null&&f.state.cooldown<=0)active.delete(f)
  }
  if(!G.playing||!allowAction||G.car||G.ride||G.heroDown||G.doorBusy||G.cine)return null;
  if((scan-=dt)>0){const old=G.worldObjectAction?.record;return old&&live(old,true)&&planar(point(old),G.hero.position)<1.9&&Math.abs(point(old).y-G.hero.position.y)<1.7?G.worldObjectAction:null}
  scan=.22;const nearbyObject=nearby(null,G.hero.position,1.9,{visible:true}).find(f=>!f.passive&&Object.values(f.actions).some(d=>!d.role||d.role==='human'));
  if(!nearbyObject)return null;const action=Object.entries(nearbyObject.actions).find(([,d])=>!d.role||d.role==='human')?.[0];
  return {label:nearbyObject.state.user?(labels[nearbyObject.type]||nearbyObject.type)+' · occupied':'Use '+(labels[nearbyObject.type]||nearbyObject.type).toLowerCase(),run:nearbyObject.menu,record:nearbyObject,action};
 }
 // The resident GOAP movement hook calls this only in discretionary time. No
 // scheduled appointments, work, hazards, street crossings or pursuit are replaced.
 function npcStep(n,dt,t){
  const a=actorOf(n);if(n?.dead||n?.emergencyCase||n?.down||n?.angry||n?.calling||n?.hazard){cancel(a);return false}if(sessions.has(a)){walk(a,false,t);return true}
  if(!n?.record||n.record.role!=='civilian'||n.down||n.angry||n.calling||n.activityOverride||n.vehicle||n.hazard||(n.goal&&n.goal!=='social'&&n.goal!=='errands'))return false;
  if(planar(a.position,G.hero.position)>32||(a.userData.objectTryAfter||0)>clock)return false;a.userData.objectTryAfter=clock+18+(n.rid%9);
  const f=nearby(null,a.position,1.5,{visible:true}).find(f=>!f.passive&&['seat','sink','vending','food-counter'].includes(f.type)&&f.state.user===null);if(!f||Math.abs((n.wait||0))<.3&&n.goal!=='social')return false;
  const action=f.type==='seat'?'sit':f.type==='sink'?'wash':f.type==='food-counter'?'meal':'drink';return f.use(a,action);
 }
 function dogStep(a,dt,host){
  if(sessions.has(a)){a.userData.anim='Idle';return true}
  if(!dog(a)||!a.visible||planar(a.position,G.hero.position)>18||(a.userData.objectTryAfter||0)>clock)return false;
  a.userData.objectTryAfter=clock+12;const f=nearby('hydrant',a.position,1.25,{visible:true})[0];return !!f&&f.use(a,'sniff');
 }
 return {objects,allObjects,registerObject,unregisterObject,registerProp,unregisterProp,bindPropVisual,detach,nearby,tick,objectSessions:sessions,npcStep,dogStep,cancelObject:cancel,safeSavePosition(){const q=sessions.get(G.hero);return q?.d.kind==='sit'&&!G.heroDown?q.prior.clone():null},stats(){const types={};for(const f of objects.values())types[f.type]=(types[f.type]||0)+1;return{count:objects.size,types,active:sessions.size,buckets:buckets.size}}};
}
