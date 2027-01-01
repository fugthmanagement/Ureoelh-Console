// Render-only adaptive proxies, never collision or entity registry data.
import * as T from './vendor/three.module.js';
import {installDrawBatching} from './city-draw-batching.js?v=325';
export const RENDER_WEIGHTS=Object.freeze({actor:12,vehicle:8,facade:3,prop:4,interior:12,terrain:2});
export function createFrameProfiler(){const intervals=[],cpu=[],gpu=[],limit=90;let prev=0,reportAt=0,cache={fps:0,p95:0,frameMs:0,renderMs:0,cpuMs:0};
 const add=(a,v)=>{if(Number.isFinite(v)&&v>=0){a.push(v);if(a.length>limit)a.shift()}};return {frame(now,active){if(active&&prev)add(intervals,now-prev);else if(!active){intervals.length=cpu.length=gpu.length=0}prev=active?now:0},sampleCPU(ms){add(cpu,ms)},sampleRender(ms){add(gpu,ms)},read(now=performance.now()){if(now-reportAt<700)return cache;reportAt=now;const mean=a=>a.reduce((s,n)=>s+n,0)/Math.max(1,a.length),a=[...intervals].sort((x,y)=>x-y),avg=mean(a);return cache={fps:avg?1000/avg:0,p95:a[Math.max(0,Math.ceil(a.length*.95)-1)]||0,frameMs:avg,renderMs:mean(gpu),cpuMs:mean(cpu),samples:a.length}}}}
const visiblePath=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return !!o.parent};
// This is confined to render preparation. Three normally updates matrices of
// even hidden subtrees before rejecting them. Physics getWorldPosition/updateWorldMatrix
// continues to update authoritative transforms on demand, outside this pass.
function updateVisibleWorld(o,force=false){if(!o.visible)return;if(o.isSkinnedMesh||o.isCamera){o.updateMatrixWorld(force);return}if(o.matrixAutoUpdate)o.updateMatrix();if(o.matrixWorldNeedsUpdate||force){if(o.parent)o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix);else o.matrixWorld.copy(o.matrix);o.matrixWorldNeedsUpdate=false;force=true}for(const c of o.children)if(c.visible&&(c.matrixWorldAutoUpdate||force))updateVisibleWorld(c,force)}
export function installVisualBudget(G,buildings){
 const unit=new T.BoxGeometry(1,1,1),mat=new T.MeshLambertMaterial({color:'#fff'}),batch=(name,max)=>{const m=new T.InstancedMesh(unit,mat,max);m.name=name;m.userData.cityVisualOnly=true;m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);G.scene.add(m);return m};
 const people=batch('Distant H7 silhouettes',1400),cars=batch('Distant vehicle silhouettes',1000),facades=batch('Distant facade silhouettes',2400),work=new T.Object3D(),color=new T.Color(),root=new T.Matrix4(),matrix=new T.Matrix4(),q=new T.Quaternion(),euler=new T.Euler(),v=new T.Vector3(),s=new T.Vector3(),center=new T.Vector3(),clip=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere(),masked=[],cachedColors=new Map();
 const solidBatch=installDrawBatching(G);
 let stats={actors:0,vehicles:0,facades:0,hidden:0,fullActors:0,fullVehicles:0,proxyParts:0};
 const setColor=(m,i,c)=>{let x=c?.isColor?c:cachedColors.get(c);if(!x){x=new T.Color(c||'#59636c');cachedColors.set(c,x)}m.setColorAt(i,x)};
 function write(m,world,x,y,z,w,h,d,c,rx=0){if(m.count>=m.instanceMatrix.count)return;matrix.compose(v.set(x,y,z),q.setFromEuler(euler.set(rx,0,0)),s.set(w,h,d));matrix.premultiply(world);m.setMatrixAt(m.count,matrix);setColor(m,m.count,c);m.count++}
 function hide(o){if(o.visible){o.visible=false;masked.push(o);stats.hidden++}}
 function inView(p,r){sphere.center.set(p.x,p.y+r*.25,p.z);sphere.radius=r;return frustum.intersectsSphere(sphere)}
 function actor(g){const p=g.position,r=g.h7?.profile||{},moving=g.h7?.moving,phase=g.h7?.phase||0,w=moving?Math.sin(phase)*.24:0;g.updateMatrix();root.copy(g.matrix);write(people,root,0,1.35,0,.62,.72,.35,r.shirt);write(people,root,0,1.98,0,.43,.46,.39,r.skin);write(people,root,0,2.19,-.025,.45,.17,.42,r.hairColor);for(const k of [-1,1]){write(people,root,k*.16,.47,k*w,.24,.88,.26,r.pants,k*w*.7);write(people,root,k*.40,1.27,-k*w*.55,.19,.67,.23,r.shirt,-k*w*.5);write(people,root,k*.40,.89,-k*w*.55,.16,.18,.18,r.skin);write(people,root,k*.16,.105,.07+k*w,.26,.17,.37,r.shoe)}stats.actors++}
 function vehicle(c){const g=c.g,bike=c.kind?.bike,body=g.children.find(o=>o.isMesh&&o.material?.color&&!o.userData.cityVehicleAddon),paint=body?.material?.color||'#62717c';g.updateMatrix();root.copy(g.matrix);if(bike){write(cars,root,0,.7,0,.34,.40,1.55,paint);for(const z of [-.74,.74])write(cars,root,0,.40,z,.18,.76,.76,'#17191c');if(c.driver)write(cars,root,0,1.20,-.12,.48,.69,.38,c.driver.h7?.profile?.shirt||'#354050')}else{const width=c.kind?.truck?2.35:2,depth=c.kind?.truck?5.4:4.2;write(cars,root,0,.8,0,width,.70,depth,paint);write(cars,root,0,1.38,-.3,width*.9,.55,depth*.48,'#24313e');for(const x of [-width*.48,width*.48])for(const z of [-depth*.32,depth*.32])write(cars,root,x,.42,z,.28,.72,.66,'#17191c');if(c.responding)write(cars,root,0,1.73,0,1.15,.15,.32,'#db3650')}stats.vehicles++}
 function begin({focus,pressure=0,interior=null,cinematic=false}){
  stats={actors:0,vehicles:0,facades:0,hidden:0,fullActors:0,fullVehicles:0,proxyParts:0};people.count=cars.count=facades.count=0;
  G.camera.updateMatrixWorld();frustum.setFromProjectionMatrix(clip.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse));
  const critical=pressure===3&&(G.renderBudget?.averageFrameMs||0)>65,actorNear=critical?14:[31,26,22,19][pressure],vehicleNear=critical?20:[44,36,30,25][pressure],sealed=interior&&!interior.roof,dist=p=>Math.hypot(p.x-focus.x,p.z-focus.z);
  if(G.playing&&!cinematic){
   // Chunks stay resident in the player-centered ring. Only skip their render
   // traversal if a conservative envelope is outside this camera's frustum.
   // The main world, route/physics data and other camera passes are untouched.
   if(!sealed)for(const c of G.scene.children){if(!c.visible||!c.isGroup||!Number.isFinite(c.cx)||!Number.isFinite(c.cz))continue;sphere.center.set(c.cx,20,c.cz);sphere.radius=63;if(!frustum.intersectsSphere(sphere))hide(c)}
   const seen=new Set();for(const c of [...(G.cars||[]),...(G.trafficPolice||[]),...(G.emergencyServices?.vehicles||[])]){const g=c.g;if(!g||g.parent!==G.scene||!g.visible||seen.has(g)||c===G.car||c===G.ride)continue;seen.add(g);const d=dist(g.position);if(!inView(g.position,4.5)){hide(g);continue}if(!sealed&&d>vehicleNear&&d<110&&!c.carjack&&!c.tank&&!c.g.userData.airportVisual){vehicle(c);hide(g)}else if(!sealed&&d>110)hide(g);else stats.fullVehicles++}
   for(const g of G.scene.children){if(!g.h7||g===G.hero||!g.visible||g.userData.cityVehicleSeat)continue;const d=dist(g.position);if(G.ragdoll?.bodies?.has(g)){if(!sealed&&(d>45||!inView(g.position,3.5)))hide(g);continue}if(!inView(g.position,2.8)){hide(g);continue}if(!sealed&&d>actorNear&&d<100){actor(g);hide(g)}else if(!sealed&&d>=100)hide(g);else stats.fullActors++}
   if(!sealed){for(const b of buildings){const d=dist(b);if(d<Math.max(critical?40:58,G.renderBudget?.exterior.near||62)+7||d>G.renderBudget.exterior.draw+35||!b.parts?.length||b.specialId)continue;let n=0;for(const m of b.parts){if(!m.isMesh||m.geometry?.type!=='BoxGeometry'||m.children.length||!m.visible||!visiblePath(m)||m.userData.liveRoomHidden||m.userData.cityMeshReplaced||facades.count>=facades.instanceMatrix.count)continue;const p=m.position;if(!inView(p,Math.max(15,Math.hypot(b.w,b.d,b.h))))continue;m.updateWorldMatrix(true,false);facades.setMatrixAt(facades.count,m.matrixWorld);setColor(facades,facades.count,m.userData.cityFacadeLOD?.far?.color||m.material?.color||b.color);facades.count++;n++;hide(m)}if(n)stats.facades++}}
  }
  for(const m of [people,cars,facades]){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
  stats.proxyParts=people.count+cars.count+facades.count;
  const original=G.scene.updateMatrixWorld;let restoreBatch=null;const batchEnabled=G.playing&&!cinematic&&!G.sun?.castShadow&&(pressure>0||G.mobileRendering===true);if(batchEnabled){updateVisibleWorld(G.scene,true);restoreBatch=solidBatch.begin(G.camera);G.scene.updateMatrixWorld=()=>{};}else G.scene.updateMatrixWorld=function(force){updateVisibleWorld(this,force)};return ()=>{G.scene.updateMatrixWorld=original;restoreBatch?.();for(const o of masked)o.visible=true;masked.length=0};
 }
 return {begin,stats:()=>({...stats,...solidBatch.stats(),weights:{...RENDER_WEIGHTS},weightedCost:stats.fullActors*RENDER_WEIGHTS.actor+stats.fullVehicles*RENDER_WEIGHTS.vehicle+stats.facades*RENDER_WEIGHTS.facade+stats.proxyParts*.08})}

}
