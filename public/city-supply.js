import * as T from './vendor/three.module.js';
import {G,person,save} from './city3d.js?v=322';
import {MAX_SUPPLY_TRUCKS,distance,validPoint,supplyState,eligibleBusiness,scheduleDelivery,beginUnloading,settleDelivery} from './city-supply-core.js?v=322';

const geo=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.38,.38,.29,10),live=new Map(),materials=new Map();
const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return materials.get(c)};
function box(g,color,x,y,z,w,h,d,shape=geo){const m=new T.Mesh(shape,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
function placard(g,text,side){
 const c=document.createElement('canvas');c.width=512;c.height=128;const a=c.getContext('2d');a.fillStyle='#f4f3e9';a.fillRect(0,0,512,128);a.fillStyle='#243547';a.font='bold 29px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(String(text||'City Store').slice(0,50),256,44,475);a.font='bold 20px sans-serif';a.fillText('LOCAL SUPPLY',256,94);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(2.6,.65),new T.MeshBasicMaterial({map:tex}));m.position.set(side*1.015,1.6,-.65);m.rotation.y=side*Math.PI/2;g.add(m);return m;
}
function makeTruck(r,b){const g=new T.Group();g.name='Supply truck · '+b.name;
 box(g,'#333c43',0,.62,0,1.96,.38,4.22);box(g,b.color||'#527994',0,1.03,1.23,1.96,1.2,1.72);box(g,'#284151',0,1.57,1.42,1.84,.44,1.2);box(g,'#e7e4d9',0,1.49,-.70,2,1.85,2.72);box(g,'#8f9698',0,1.44,-2.08,1.81,1.68,.07);for(const x of [-.96,.96])for(const z of [-1.42,1.40])box(g,'#242329',x,.40,z,1,1,1,wheel).rotation.z=Math.PI/2;
 for(const x of [-.72,.72]){box(g,'#fff5a5',x,.88,2.11,.31,.21,.05);box(g,'#e33640',x,.79,-2.13,.25,.18,.05)}
 for(const side of [-1,1])placard(g,b.name,side);
 g.position.set(r.position.x,G.landHeight?.(r.position.x,r.position.z)||0,r.position.z);g.rotation.y=r.yaw||0;G.scene.add(g);
 const c={g,kind:{name:'Supply truck',max:14},hp:100,ks:true,trafficRetained:true,trafficId:r.id,parked:false,roll:0,v:0,driver:null,supplyBusiness:r.businessId};
 const d=person('#547881');d.name='Local supply driver';g.add(d);c.driver=d;G.vehicleSeats?.fit(c,d);G.cars.push(c);return {c,worker:null,pallet:null};
}
function clearUnloading(v){if(v.worker){v.worker.removeFromParent();v.worker=null}if(v.pallet){v.pallet.removeFromParent();v.pallet=null}}
function remove(v){clearUnloading(v);G.traffic.parking?.release?.(v.c);const i=G.cars.indexOf(v.c);if(i>=0)G.cars.splice(i,1);v.c.g.traverse(o=>{if(o.material?.map instanceof T.CanvasTexture){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}});v.c.g.removeFromParent()}
function unloadingVisual(v){if(v.worker)return;const g=v.c.g,h=person('#547881');h.name='Supply unloader';h.userData.supplyWorker=true;g.add(h);h.position.set(1.35,0,-1.55);h.rotation.y=Math.PI/2;v.worker=h;
 const p=new T.Group();g.add(p);p.position.set(1.7,0,-2.0);box(p,'#a77d4f',0,.12,0,.95,.13,.72);box(p,'#bc9567',0,.50,0,.90,.62,.68);box(p,'#dabe94',0,.91,0,.75,.22,.55);box(p,'#373e48',-.38,.07,.29,.06,.17,.06);box(p,'#c9a73a',-.45,.33,.36,.12,.5,.13);v.pallet=p;
}
let ownedState=null,scheduler=0,saveTimer=0;
function focus(){return (G.car?.g||G.ride?.g||G.hero).position}
function safeOrigin(near,b){
 const traffic=G.traffic,edges=traffic.net().edges;
 const opts=edges.map(([a,z])=>({x:(a.x+z.x)*.5,z:(a.z+z.z)*.5,len:distance(a,z)})).filter(p=>p.len>=28&&distance(p,b)>55&&distance(p,b)<180&&distance(p,near)>42&&traffic.dry(p.x,p.z)&&!G.blocked(p.x,p.z,1.15)).sort((a,b)=>distance(a,near)-distance(b,near));
 for(const p of opts.slice(0,12)){// Lanes are chosen by the shared graph router.
  if(G.cars.some(c=>c.g?.parent&&c.g.visible&&!c.dead&&distance(c.g.position,p)<8))continue;return{x:p.x,z:p.z}}
 return null;
}
function plan(b){
 const t=G.traffic,near=t.nearest(b);if(!near||distance(near.q,b)>26)return null;
 const dest={x:near.q.x,z:near.q.z},origin=safeOrigin(focus(),b);if(!origin)return null;
 const path=t.laneRoute(origin,dest);if(!path.length)return null;return {origin,target:dest,path}
}
function dispatch(b){
 const q=supplyState(G.s),clock=Number(G.s.clock)||0; if(!eligibleBusiness(q,b,clock))return null;
 const p=plan(b);if(!p)return null;const r=scheduleDelivery(q,b,clock,p.origin,p.target,p.path);
 if(r){live.set(r.id,makeTruck(r,b));G.events?.emit?.('business-delivery-dispatched',{businessId:b.id,deliveryId:r.id,position:{...r.position}});save()}return r;
}
function tryDispatch(q,clock){if(q.active.length>=MAX_SUPPLY_TRUCKS||focus().x>500&&G.interiorContext?.(focus()))return;
 const candidates=G.businessDirectory.locations.filter(b=>eligibleBusiness(q,b,clock)&&distance(b,focus())<210).sort((a,b)=>(q.last[a.id]??-1000)-(q.last[b.id]??-1000)||distance(a,focus())-distance(b,focus()));
 for(const b of candidates.slice(0,5))if(dispatch(b))break;
}
function arrive(q,r,v,b,clock){
 const record=settleDelivery(q,r,clock);if(!record)return false;
 const ledger=G.businessDirectory.ledger(r.businessId);if(ledger){ledger.deliveries=(Number(ledger.deliveries)||0)+1;ledger.stockReceived=(Number(ledger.stockReceived)||0)+record.quantity;ledger.lastRestockedAt=clock}
 G.stockWork?.receiveDelivery?.(record.roomId,record.id,record.quantity);
 G.events?.emit?.('business-delivery',{businessId:r.businessId,roomId:record.roomId,deliveryId:record.id,quantity:record.quantity,position:record.position});
 G.events?.emit?.('business-restock',{businessId:r.businessId,deliveryId:record.id,quantity:record.quantity,position:record.position});
 clearUnloading(v);v.c.parked=false;r.path=G.traffic.laneRoute(r.position,r.origin);save();return true;
}
function finish(q,r,v){remove(v);live.delete(r.id);q.active.splice(q.active.indexOf(r),1);save()}
function tick(dt){
 if(!G.playing||G.onlineMode||!G.traffic||!G.businessDirectory||!G.cars)return;
 const q=supplyState(G.s),clock=Number(G.s.clock)||0;
 if(ownedState!==G.s){for(const v of live.values())remove(v);live.clear();ownedState=G.s;scheduler=0}
 if((scheduler-=dt)<=0){scheduler=6;tryDispatch(q,clock)}
 for(const r of q.active.slice()){let step=dt;
  const b=G.businessDirectory.byId.get(r.businessId);if(!b){q.active.splice(q.active.indexOf(r),1);continue}
  let v=live.get(r.id);if(!v){v=makeTruck(r,b);live.set(r.id,v)}const c=v.c,g=c.g,p=g.position;
  g.visible=distance(p,focus())<190;const near=g.visible;
  if(c===G.car||c===G.ride||c.mine){clearUnloading(v);live.delete(r.id);q.active.splice(q.active.indexOf(r),1);c.ks=false;c.g.visible=true;save();continue}if(c.dead||c.sunk||c.sinking){finish(q,r,v);continue}
  if(r.stage==='unloading'){
   c.roll=0;c.parked=true;r.unloaded+=dt;if(near){unloadingVisual(v);v.worker.position.z=-1.6+Math.sin(r.unloaded*3)*.19;v.pallet.position.z=-2-Math.min(1.25,r.unloaded*.22)}else clearUnloading(v);
   if(r.unloaded>=3.4)arrive(q,r,v,b,clock);continue
  }
  if(!near){v.acc=(v.acc||0)+dt;if(v.acc<.22)continue;step=Math.min(.3,v.acc);v.acc=0}
  const endpoint=r.stage==='outbound'?r.target:r.origin;
  if(distance(p,endpoint)<4.5){r.position={x:p.x,z:p.z};if(r.stage==='outbound'){beginUnloading(r,clock);r.path=[];save()}else finish(q,r,v);continue}
  if(!r.path?.length){r.path=G.traffic.laneRoute(p,endpoint);if(!r.path.length){v.retry=(v.retry||0)+step;if(v.retry>25){finish(q,r,v)}continue}}
  const result=G.traffic.stepVehicle(c,r.path[0],step,13,{points:r.path});if(result==='arrived')r.path.shift();
  if(result==='blocked'||result==='obstacle'){v.retry=(v.retry||0)+step;if(v.retry>8){r.path=G.traffic.laneRoute(p,endpoint,{avoid:G.traffic.parkedObstaclesNear(p,35,c)});v.retry=0}}else v.retry=0;
  r.position={x:p.x,z:p.z};r.yaw=g.rotation.y;
 }
 if((saveTimer+=dt)>10){saveTimer=0;if(q.active.length)save()}
}
G.supplyLogistics={dispatch:id=>dispatch(G.businessDirectory.byId.get(id)),get records(){return supplyState(G.s)},get trucks(){return [...live.values()].map(v=>v.c)},tick};
G.hooks.push(tick);
