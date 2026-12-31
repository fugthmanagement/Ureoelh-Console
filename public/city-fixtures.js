/* Streamed environment fixtures: actionable objects, shared AI affordances,
 * bounded live planar mirrors using the real animated scene, and restroom needs. */
import * as T from './vendor/three.module.js';
import {G,walk,say,panel,save} from './city3d.js?v=318';
import {createWorldAffordances} from './city-world-affordances.js?v=318';
import {RESTROOM_ACTIONS,updateNeeds,chooseNeed,createToiletState,finishNeed} from './city-fixture-core.js?v=318';

const propAffordances=createWorldAffordances();
const fixtures=new Map(),mirrors=new Map(),sessions=new Map(),jobs=new Map(),geo=new T.BoxGeometry(1,1,1),mats=new Map();
let now=0,nextScan=0,reflecting=false,lastMirrorRender=-Infinity,lastMirrorFrame=-1,saveRef=null;
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.48}));return mats.get(c)};
function box(g,c,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m}
function attached(o,visible=false){for(let n=o;n;n=n.parent){if(visible&&!n.visible)return false;if(n===G.scene)return true}return false}
const world=(o,p=new T.Vector3())=>o.getWorldPosition(p);
const actorOf=a=>a?.g||a;
function distance(f,a){const p=actorOf(a)?.position,q=world(f.approach);return p&&Math.abs(p.y-q.y)<.95?planar(p,q):Infinity}
function stateOf(actor){if(actor===G.hero)return G.s;const n=(G.people||[]).find(n=>n.g===actor);return n&&Number.isInteger(n.rid)?G.population?.memory?.(n.rid):actor.userData}
function residentFor(actor){return (G.people||[]).find(n=>n.g===actor)}
function needOf(actor){const state=stateOf(actor);return state&&updateNeeds(state,G.s.clock)}
function safeActor(actor){
 if(!actor||!attached(actor)||!actor.h7)return false;
 if(actor===G.hero)return G.playing&&!G.heroDown&&!G.car&&!G.ride&&!G.cine&&!G.storySceneActive&&!G.habitatFloors?.riding;
 const n=residentFor(actor);return (!n||!n.down&&!n.angry&&!n.vehicle&&!n.calling)&&actor.visible;
}
function clearSession(actor,reason='cancelled'){
 const q=sessions.get(actor);if(!q)return;
 q.fixture.state.cancel(actor);sessions.delete(actor);
 if(actor===G.hero&&G.fixtureBusy===q.fixture.id){G.fixtureBusy=null;G.doorBusy=false;if(reason!=='done')say('Restroom use interrupted.',2)}
 if(actor.h7?.pose?.startsWith('restroom')){actor.h7.poseUntil=0;actor.h7.pose='idle'}
}
function begin(f,input,action){
 const actor=actorOf(input);if(!safeActor(actor)||sessions.has(actor)||propAffordances.objectSessions.has(actor)||!attached(f.mesh,true)||distance(f,actor)>1.05||!f.state.reserve(actor,action))return false;
 const q={fixture:f,action,actor,origin:actor.position.clone(),yaw:actor.rotation.y};sessions.set(actor,q);
 const target=world(f.mesh),p=actor.position,sex=String(actor.h7?.profile?.sex||actor.h7?.profile?.gender||residentFor(actor)?.record?.sex||residentFor(actor)?.record?.gender||'').toLowerCase(),seated=action==='number2'||['female','woman','f'].includes(sex);actor.rotation.y=seated?Math.atan2(p.x-target.x,p.z-target.z):Math.atan2(target.x-p.x,target.z-p.z);
 if(actor===G.hero){G.resetMovement?.();G.fixtureBusy=f.id;G.doorBusy=true;say('Using the restroom…',RESTROOM_ACTIONS[action].duration+.2)}
 G.poseH7?.(actor,seated?'restroom-seated':'restroom',1,RESTROOM_ACTIONS[action].duration);
 G.events?.emit?.('fixture-use',{fixtureId:f.id,actorId:actor===G.hero?'player':residentFor(actor)?.rid??actor.id,action,phase:'started'});
 return true;
}
function finish(f,result){
 const a=result.actor,n=needOf(a);if(n){finishNeed(n,result.action);const m=stateOf(a);if(m)m.hygiene=.45;}
 const q=sessions.get(a);if(q){sessions.delete(a);if(a===G.hero){G.fixtureBusy=null;G.doorBusy=false;say('All done. Feel refreshed.',2);save()}if(a.h7?.pose?.startsWith('restroom'))a.h7.poseUntil=0}
 const resident=residentFor(a);if(resident&&Number.isInteger(resident.rid)){const m=stateOf(a);m.lastFixtureUse={id:f.id,action:result.action,clock:G.s.clock}}
 G.events?.emit?.('fixture-use',{fixtureId:f.id,actorId:a===G.hero?'player':resident?.rid??a.id,action:result.action,phase:'completed'});
}
function removeFixture(f){if(!f)return;const user=f.state.status.user;if(user)clearSession(user);for(const [a,j] of jobs)if(j.fixture===f)jobs.delete(a);if(fixtures.get(f.id)===f){fixtures.delete(f.id);propAffordances.allObjects.delete(f.id)}delete f.mesh.userData.cityAffordance;delete f.mesh.cityActions;f.mesh.removeFromParent()}
function removeMirror(m){if(!m)return;m.target?.dispose();m.mesh.geometry.dispose();(m.material||m.mesh.material).dispose();m.mesh.removeFromParent();if(mirrors.get(m.id)===m){mirrors.delete(m.id);propAffordances.allObjects.delete(m.id)}}
export function detach(parent){propAffordances.detach(parent);for(const f of fixtures.values())if(under(f.mesh,parent))removeFixture(f);for(const m of mirrors.values())if(under(m.mesh,parent))removeMirror(m)}
function under(o,p){for(let n=o;n;n=n.parent)if(n===p)return true;return false}
function closeMirror(a,m){const p=world(m.mesh),h=actorOf(a).position;return attached(m.mesh,true)&&Math.abs(h.y-(p.y-1.68))<1.0&&planar(h,p)<2.0}
function groomMenu(m){
 if(!closeMirror(G.hero,m))return;
 const p=world(m.mesh),h=G.hero.position;G.hero.rotation.y=Math.atan2(p.x-h.x,p.z-h.z);
 const current=G.s.hairStyle||G.H7HairStyles[0];panel('Grooming mirror','Style your hair and see the real reflection.',G.H7HairStyles.map(style=>[(style===current?'✓ ':'')+style,()=>{if(!closeMirror(G.hero,m))return;G.setH7Hair(style);G.poseH7?.(G.hero,'groom-hair',1,2);save();groomMenu(m)}]));
}
function useMenu(f){const n=needOf(G.hero)||{},busy=f.state.status.user&&f.state.status.user!==G.hero;
 const m=[...mirrors.values()].find(m=>!m.keep&&closeMirror(G.hero,m));
 panel('Restroom',busy?'Occupied. Try again shortly.':`Bladder ${Math.round((n.bladder||0)*100)}% · Bowel ${Math.round((n.bowel||0)*100)}%`,[...(busy?[]:Object.entries(RESTROOM_ACTIONS).map(([id,d])=>[d.label,()=>{if(!begin(f,G.hero,id))say('Move closer to a free restroom.',2)}])),...(m?[['Groom hair at mirror',()=>groomMenu(m)]]:[])]);
}
/** Create a physical toilet or attach the same capabilities to an existing visual.
 * All coordinates are local to parent; the same affordance can live on any streamed floor.
 * `approach` is a local offset along the fixture's own yaw, not a world coordinate. */
export function attachBathroom({parent,id,x=0,y=0,z=0,width=.62,depth=.80,yaw=0,roomId=null,floor=0,unitId=null,visual=true,approach,keep=false}={}){
 if(!parent||!id)return null;removeFixture(fixtures.get(id));const mesh=new T.Group();mesh.name='Toilet · '+id;mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);
 if(visual){
  box(mesh,'#dddeda',0,.235,.06,width*.83,.47,depth*.64);box(mesh,'#f6f5ee',0,.50,.065,width,.105,depth*.80);box(mesh,'#d2d9da',0,.558,.065,width*.68,.014,depth*.52);box(mesh,'#e7ebe4',0,.77,-depth*.33,width*.87,.56,depth*.29);box(mesh,'#c4d0d1',width*.30,1.04,-depth*.26,.08,.02,.06);
 }
 const access=new T.Object3D();access.position.set(approach?.x??0,0,approach?.z??(depth/2+.43));access.name='Fixture access';mesh.add(access);
 const f={id,type:'toilet',kind:'toilet',mesh,approach:access,roomId,floor,unitId,keep,state:createToiletState(),lastSeen:now};
 // Metadata references actions; no named/landmark/position checks are part of the use contract.
 mesh.userData.cityAffordance={id,kind:'toilet',actions:Object.keys(RESTROOM_ACTIONS)};
 f.worldPoint=()=>world(mesh);f.actions=RESTROOM_ACTIONS;f.canUse=(a,action)=>safeActor(actorOf(a))&&attached(mesh,true)&&distance(f,a)<=1.05&&f.state.canUse(actorOf(a),action);f.use=(a,action)=>begin(f,a,action);f.menu=()=>useMenu(f);
 mesh.cityActions=Object.freeze(Object.fromEntries(Object.entries(RESTROOM_ACTIONS).map(([action,d])=>[action,Object.freeze({...d,canUse:a=>f.canUse(a,action),run:a=>f.use(a,action)})])));
 fixtures.set(id,f);propAffordances.allObjects.set(id,f);return f;
}
const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
const vertex=`
 uniform mat4 textureMatrix;
 varying vec4 vMirror;
 void main(){vMirror=textureMatrix*vec4(position,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const fragment=`
 uniform sampler2D mirrorMap;
 uniform float ready;
 varying vec4 vMirror;
 void main(){vec3 reflected=vec3(.15,.21,.24);
 if(ready>.5){vec3 uv=vMirror.xyz/max(vMirror.w,.00001);reflected=texture2D(mirrorMap,clamp(uv.xy,0.0,1.0)).rgb;reflected=mix(reflected,vec3(.20,.24,.25),.045);}
 gl_FragColor=vec4(reflected,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }
`;
function reflect(m,renderer,scene,camera){
 const occupied=G.car||G.ride||null,vehicleMirror=!!m.vehicle;
 if(reflecting||!G.playing||!camera.isPerspectiveCamera||camera!==G.camera||!attached(m.mesh,true)||vehicleMirror&&(occupied!==m.vehicle||!G.firstPersonView?.active?.()||G.hero.parent!==m.vehicle.g)||!vehicleMirror&&occupied)return;
 const clock=performance.now(),frame=G.h7Time??clock;
 // At most one extra low-resolution render every 66 ms, and only for a mirror
 // in the actual renderer's frustum, facing the current room/camera, nearby.
 if(lastMirrorFrame===frame||clock-lastMirrorRender<66)return;
 m.mesh.updateWorldMatrix(true,false);const p=new T.Vector3().setFromMatrixPosition(m.mesh.matrixWorld),eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),normal=new T.Vector3(0,0,1).applyMatrix3(new T.Matrix3().getNormalMatrix(m.mesh.matrixWorld)).normalize();
 const inside=G.interiorContext?.(G.hero.position),heroPoint=G.hero.getWorldPosition(new T.Vector3());
 if((!vehicleMirror&&(!inside||Math.abs(p.x-inside.x)>inside.w+.25||Math.abs(p.z-inside.z)>inside.d+.25||p.y<inside.y||p.y>inside.y+inside.ceilingHeight))||eye.distanceToSquared(p)>(vehicleMirror?5:40)||heroPoint.distanceToSquared(p)>(vehicleMirror?5:30)||eye.clone().sub(p).dot(normal)<=.01)return;
 const view=eye.clone().sub(p),c=m.virtual;
 // Plane-reflected eye, target and up transform the REAL camera, not a
 // stationary second avatar. Reflected poses, clothes and scene share geometry.
 c.position.copy(view.reflect(normal).add(p));
 const sourceLook=camera.getWorldDirection(new T.Vector3()).add(eye),target=sourceLook.sub(p).reflect(normal).add(p);
 c.up.set(0,1,0).applyQuaternion(camera.getWorldQuaternion(new T.Quaternion())).reflect(normal);
 c.lookAt(target);c.near=camera.near;c.far=Math.min(camera.far,40);c.updateMatrixWorld(true);
 c.projectionMatrix.copy(camera.projectionMatrix);
 // A virtual camera lives behind the wall; oblique near clipping rejects
 // everything on that side of the physical mirror without showing through.
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,p).applyMatrix4(c.matrixWorldInverse),clip=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),proj=c.projectionMatrix,e=proj.elements;
 m.textureMatrix.copy(bias).multiply(proj).multiply(c.matrixWorldInverse).multiply(m.mesh.matrixWorld);
 const q=new T.Vector4((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]),d=clip.dot(q);if(!Number.isFinite(d)||Math.abs(d)<1e-6)return;
 clip.multiplyScalar(2/d);e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.003;e[14]=clip.w;c.projectionMatrixInverse.copy(proj).invert();
 if(!m.target){const size=(G.renderBudget?.ratio??1)<.8?192:256;m.target=new T.WebGLRenderTarget(size,size,{depthBuffer:true,stencilBuffer:false});m.mesh.material.uniforms.mirrorMap.value=m.target.texture}
 const previous=renderer.getRenderTarget(),cube=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),xr=renderer.xr.enabled,shadows=renderer.shadowMap.autoUpdate,heroVisible=G.hero.visible,firstRig=camera.getObjectByName('Maverick first-person arms and weapon'),rig=firstRig?.visible,hidden=[];
 reflecting=true;lastMirrorRender=clock;lastMirrorFrame=frame;
 for(const other of mirrors.values())if(other.mesh.visible){hidden.push(other.mesh);other.mesh.visible=false}
 if(!heroVisible&&!G.heroDown)G.hero.visible=true;if(firstRig)firstRig.visible=false;
 try{
  renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(m.target);renderer.state.buffers.depth.setMask(true);renderer.clear();renderer.render(scene,c);
  m.mesh.material.uniforms.ready.value=1;m.renders++;m.eye.copy(c.position);m.lastSeen=now;
 }finally{renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=shadows;renderer.setRenderTarget(previous,cube,level);for(const o of hidden)o.visible=true;G.hero.visible=heroVisible;if(firstRig)firstRig.visible=rig;reflecting=false}
}
export function attachMirror({parent,id,x=0,y=1.77,z=0,width=1.14,height=1.22,yaw=0,keep=false,vehicle=null,onGroom=null}={}){
 if(!parent||!id)return null;removeMirror(mirrors.get(id));const textureMatrix=new T.Matrix4();
 const material=new T.ShaderMaterial({uniforms:{mirrorMap:{value:null},textureMatrix:{value:textureMatrix},ready:{value:0}},vertexShader:vertex,fragmentShader:fragment,toneMapped:false});
 const mesh=new T.Mesh(new T.PlaneGeometry(width,height),material);mesh.name='Live planar mirror · '+id;mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);mesh.userData.cityMirror=true;
 const m={id,type:'mirror',mesh,material,vehicle,worldPoint:()=>world(mesh),actions:{groom:{label:'Groom hair'}},use(actor,action){if(actorOf(actor)!==G.hero||action!=='groom')return false;if(vehicle)return !!onGroom?.();if(!closeMirror(G.hero,m))return false;groomMenu(m);return true},textureMatrix,virtual:new T.PerspectiveCamera(),target:null,renders:0,eye:new T.Vector3(),lastSeen:now,keep};mesh.onBeforeRender=(renderer,scene,camera)=>reflect(m,renderer,scene,camera);mirrors.set(id,m);propAffordances.allObjects.set(id,m);return m;
}
function route(f,actor,to=world(f.approach)){
 const coords=actor.position,nav=G.habitatFloors;
 if(f.roomId&&nav?.routeFor){const p=nav.routeFor(f.roomId,f.floor,coords,to);if(p?.length&&planar(p.at(-1),to)<.60)return p}
 // Only use a direct path if the fixture is in the same clear local room.
 if(Math.abs(coords.y-to.y)>.7||planar(coords,to)>5)return null;const d=planar(coords,to);
 for(let s=.25;s<d;s+=.25)if(G.blocked(coords.x+(to.x-coords.x)*s/d,coords.z+(to.z-coords.z)*s/d,.36,coords.y))return null;
 return [{x:to.x,z:to.z,y:coords.y}];
}
function step(j,a,dt,t){const q=j.path[j.index],p=a.position;if(!q)return true;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.16){j.index++;return j.index>=j.path.length}
 G.habitatFloors?.openNearbyFor?.(a,j.fixture.roomId,j.fixture.floor);const k=Math.min(d,Math.max(.02,dt*1.7))/d,x=p.x+dx*k,z=p.z+dz*k;
 if(!G.blocked(x,z,.34,p.y)){p.x=x;p.z=z;a.rotation.y=Math.atan2(dx,dz);walk(a,true,t);j.stuck=0}else{walk(a,false,t);j.stuck+=dt}
 return false;
}
/** Called by a resident's own indoor task; request is to an actual reachable
 * object. It won't teleport the resident or pause an unrelated AI controller. */
function residentUse(n,target,dt,t){
 const a=actorOf(n);if(!safeActor(a)||!target)return false;let j=jobs.get(a);
 if(j&&j.target.unitId!==target.unitId){jobs.delete(a);clearSession(a);return false}
 if(!j){
  const clock=G.s.clock||0;if((a.userData.fixtureTryAfter??0)>clock)return false;a.userData.fixtureTryAfter=clock+12;
  const action=chooseNeed(needOf(a));if(!action)return false;
  const available=[...fixtures.values()].filter(f=>f.roomId===target.buildingId&&f.floor===target.floor&&(!f.unitId||f.unitId===target.unitId)&&attached(f.mesh,true)&&f.state.canUse(a,action)).sort((x,y)=>distance(x,a)-distance(y,a));
  for(const f of available){const path=route(f,a);if(path?.length){j={fixture:f,action,target,path,index:0,stuck:0,phase:'approach',origin:a.position.clone(),seen:now};jobs.set(a,j);break}}
  if(!j)return false;
 }
 j.seen=now;if(!attached(j.fixture.mesh,true)){jobs.delete(a);clearSession(a);return false}
 if(j.phase==='using'){if(sessions.has(a))return true;const path=route(j.fixture,a,j.origin);if(!path?.length){jobs.delete(a);return false}j.phase='return';j.path=path;j.index=0;j.stuck=0}
 if(j.phase==='approach'&&distance(j.fixture,a)<=.55){if(begin(j.fixture,a,j.action)){j.phase='using';return true}jobs.delete(a);return false}
 if(j.stuck>2.8){jobs.delete(a);walk(a,false,t);return false}
 if(step(j,a,dt,t)){if(j.phase==='return'){jobs.delete(a);walk(a,false,t);return false}if(begin(j.fixture,a,j.action)){j.phase='using';return true}jobs.delete(a);return false}
 return true;
}
function nearDoor(x,z,floor){for(const [a,j] of jobs)if(j.fixture.floor===floor&&planar(a.position,{x,z})<1.35)return true;return false}
let scanned=[];G.hooks.push((dt,t)=>{
 now+=dt;G.fixtureAction=null;G.worldObjectAction=propAffordances.tick(dt,t,true);if(saveRef!==G.s){for(const a of [...sessions.keys()])clearSession(a);jobs.clear();saveRef=G.s;nextScan=0}
 if(!G.playing)return;
 if(G.fixtureBusy&&(!sessions.has(G.hero)&&!propAffordances.objectSessions.has(G.hero)||G.heroDown)){clearSession(G.hero);propAffordances.cancelObject(G.hero);G.fixtureBusy=null}
 for(const [a,q] of sessions)if(!safeActor(a)||!attached(q.fixture.mesh,true)||distance(q.fixture,a)>1.35||a.position.distanceTo(q.origin)>1.35)clearSession(a);
 for(const f of fixtures.values()){const result=f.state.tick(dt);if(result)finish(f,result)}
 for(const [a,j] of jobs)if(!safeActor(a)||now-j.seen>1.2){jobs.delete(a);clearSession(a)}
 if(now>=nextScan){nextScan=now+.18;scanned=[];
  for(const f of fixtures.values()){if(attached(f.mesh)){f.lastSeen=now;if(attached(f.mesh,true)&&distance(f,G.hero)<2.3)scanned.push(f)}else if(!f.keep&&now-f.lastSeen>12)removeFixture(f)}
  for(const m of mirrors.values()){if(attached(m.mesh))m.lastSeen=now;else if(!m.keep&&now-m.lastSeen>12)removeMirror(m)}
  needOf(G.hero);
 }
 if(G.car||G.ride||G.heroDown||G.doorBusy||G.cine)return;
 const f=scanned.filter(f=>attached(f.mesh,true)&&distance(f,G.hero)<.92).sort((a,b)=>distance(a,G.hero)-distance(b,G.hero))[0];
 if(f)G.fixtureAction=G.action={label:f.state.status.user?'Restroom · occupied':'Use toilet',run:f.menu};
 else{const m=[...mirrors.values()].find(m=>!m.keep&&closeMirror(G.hero,m));if(m)G.fixtureAction=G.action={label:'Grooming mirror',run:()=>groomMenu(m)};}
});
G.cityFixtures={...propAffordances,safeSavePosition(){if(G.heroDown)return null;const q=sessions.get(G.hero);return q?.origin.clone()||propAffordances.safeSavePosition()},objects:propAffordances.allObjects,nearby(type,p,r=2,options={}){if(!p||!Number.isFinite(p.x+p.z))return[];const found=propAffordances.nearby(type,p,r,options);for(const f of [...fixtures.values(),...mirrors.values()])if((!type||f.type===type)&&attached(f.mesh,!!options.visible)){const q=f.worldPoint();if(planar(p,q)<=r&&(options.floor===false||Math.abs(q.y-(p.y??0))<=2.1))found.push(f)}return found.sort((a,b)=>planar(a.worldPoint(),p)-planar(b.worldPoint(),p))},attachBathroom,attachMirror,detach,residentUse,nearDoor,fixtures,mirrors,sessions,request(a,id,action,payload){return fixtures.get(id)?.use(a,action)||propAffordances.objects.get(id)?.use(a,action,payload)||mirrors.get(id)?.use(a,action)||false},needs:needOf,stats(){return{toilets:fixtures.size,mirrors:mirrors.size,active:sessions.size,npcJobs:jobs.size,mirrorRenders:[...mirrors.values()].reduce((n,m)=>n+m.renders,0),world:propAffordances.stats()}}};
