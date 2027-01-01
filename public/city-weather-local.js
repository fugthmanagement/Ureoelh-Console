import * as T from './vendor/three.module.js';
import {groundWetness,localPuddles,contactPuddle,sunlight} from './city-calendar.js?v=325';
const MAX_POOL=32,SPLASH_POOL=16;
export function installLocalWeather(G,sheltered){
 const puddleMat=new T.MeshStandardMaterial({color:'#354f61',roughness:.19,metalness:.24,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const circle=new T.CircleGeometry(1,18),ring=new T.RingGeometry(.56,1,12),puddles=[],splashes=[];
 for(let i=0;i<MAX_POOL;i++){const m=new T.Mesh(circle,puddleMat);m.name='Local rain puddle';m.rotation.x=-Math.PI/2;m.visible=false;G.scene.add(m);puddles.push(m)}
 const dropMaterial=new T.PointsMaterial({color:'#d2efff',size:.075,transparent:true,opacity:.75,depthWrite:false});
 for(let i=0;i<SPLASH_POOL;i++){const m=new T.Mesh(ring,new T.MeshBasicMaterial({color:'#c5e9ff',transparent:true,depthWrite:false,opacity:0,side:T.DoubleSide}));m.name='Puddle contact ripple';m.rotation.x=-Math.PI/2;m.visible=false;G.scene.add(m);const geo=new T.BufferGeometry(),points=new Float32Array(18);geo.setAttribute('position',new T.BufferAttribute(points,3));const drops=new T.Points(geo,dropMaterial);drops.name='Puddle contact spray';drops.frustumCulled=false;drops.visible=false;G.scene.add(drops);splashes.push({m,drops,points,ttl:0})}
 const height=(x,z)=>(G.landHeight(x,z)||0)+(Math.abs(x-Math.round(x/44)*44)<16&&Math.abs(z-Math.round(z/44)*44)<16 ? .115 : .024);
 let saved=null,patches=[],hadPatches=false,contacts=new WeakMap(),owner=G.s,refresh=0,sample=0,wetness=0,shadowTick=0,shadowSize=0,casters=[];
 const world=new T.Vector3(),safe=p=>G.isOutdoor(p.x,p.z)&&!G.isWater(p.x,p.z)&&!sheltered({x:p.x,y:0,z:p.z})&&!G.blocked(p.x,p.z,Math.max(p.rx,p.rz)+.15,0);
 const pos=()=> (G.car?.g||G.ride?.g||G.hero).position;
 function updatePatches(){const focus=pos();patches=wetness>.08&&focus.x<500&&!G.interiorContext?.(focus)?localPuddles(focus,safe,MAX_POOL):[];
  for(let i=0;i<MAX_POOL;i++){const m=puddles[i],p=patches[i];m.visible=!!p;if(p){m.position.set(p.x,height(p.x,p.z),p.z);m.scale.set(p.rx,p.rz,1)}}puddleMat.opacity=.25+.48*wetness;
 }
 function splash(p){if(G.s.settings?.effects===false)return;const s=splashes.find(s=>s.ttl<=0)||splashes[0];s.ttl=.46;s.m.position.set(p.x,height(p.x,p.z)+.015,p.z);s.m.visible=true;s.drops.position.copy(s.m.position);s.drops.visible=true;s.m.scale.setScalar(.17);s.m.material.opacity=.8}
 function inspect(actor,id,isPlayer=false){const g=actor.g||actor,p=g.getWorldPosition(world),eligible=g.parent===G.scene&&(g.visible||isPlayer)&&!G.interiorContext?.(p)&&Math.abs(p.y-(G.landHeight(p.x,p.z)||0))<.55&&!sheltered(p)&&!actor.vehicle&&!actor.down&&!actor.dead&&!actor.emergencyCarried&&!actor.homeLifeHidden&&!g.userData.swimming&&(!isPlayer||!G.car&&!G.ride&&!G.swim&&!G.heroDown);
  const prev=contacts.get(g),state=contactPuddle(prev,p,patches,eligible,wetness);
  if(state.splash){state.sx=p.x;state.sz=p.z;splash(p);G.events?.emit('puddle-step',{actorId:id,patchId:state.id,position:{x:p.x,y:p.y,z:p.z},wetness});
   if(!isPlayer){actor.puddleReaction=.28;if(Number.isInteger(id)){const m=G.population?.memory(id);if(m)m.lastPuddle={position:{x:p.x,z:p.z},at:G.s.clock}}}
  }contacts.set(g,state)
 }
 function shadow(dt,h,w){
  // Local moving directional light, same vector as visible sun. Soft shadows
  // are recalculated at a modest cadence, not on every camera draw/mirror.
  const a=sunlight(h),p=pos(),sun=G.sun,target=sun.target,settings=G.s.settings||{},quality=settings.quality||'High',budget=G.renderBudget?.ratio??1,
   enabled=settings.shadows!==false&&quality!=='Low'&&(!G.mobileRendering||quality==='Ultra')&&G.renderBudget?.pressure!==3&&budget>.7&&a.daylight>.12&&w==='clear'&&!G.interiorContext?.(p)&&p.x<500;
  if(!enabled){if(sun.castShadow){sun.castShadow=false;G.renderer.shadowMap.needsUpdate=true;for(const [m,was] of casters)m.castShadow=was;casters=[]}return}
  if((shadowTick-=dt)>0&&sun.castShadow)return;shadowTick=quality==='Ultra'?.55:.95;
  const map=quality==='Ultra'&&budget>=1?1024:512;target.position.set(p.x,0,p.z);target.updateMatrixWorld();sun.position.set(p.x+a.x*100,a.y*100,p.z+a.z*100);
  for(const [m,was] of casters)m.castShadow=was;casters=[];
  for(const b of G.buildings||[]){if(Math.hypot(b.x-p.x,b.z-p.z)>42)continue;for(const m of b.parts||[]){if(m.isMesh){casters.push([m,m.castShadow]);m.castShadow=true;m.receiveShadow=true}}}
  if(shadowSize!==map){shadowSize=map;sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(map,map)}
  const c=sun.shadow.camera;c.left=c.bottom=-32;c.right=c.top=32;c.near=.1;c.far=160;c.updateProjectionMatrix();sun.shadow.normalBias=.055;sun.shadow.bias=-.00018;
  sun.castShadow=true;G.renderer.shadowMap.enabled=true;G.renderer.shadowMap.autoUpdate=false;G.renderer.shadowMap.needsUpdate=true;
 }
 function step(dt){if(owner!==G.s){owner=G.s;contacts=new WeakMap();for(const s of splashes){s.ttl=0;s.m.visible=false;s.drops.visible=false}saved=null;refresh=0}
  wetness=groundWetness(G.s.clock);const p=pos();if(G.interiorContext?.(p)&&patches.length){patches=[];for(const m of puddles)m.visible=false;refresh=0}
  if((refresh-=dt)<=0||!saved||Math.hypot(saved.x-p.x,saved.z-p.z)>10||patches.length&&!(wetness>.08&&p.x<500)){refresh=.75;saved={x:p.x,z:p.z};updatePatches()}
  if(!patches.length){if(hadPatches)contacts=new WeakMap();hadPatches=false;sample=0}
  else if((sample-=dt)<=0){hadPatches=true;sample=.12;inspect(G.hero,'player',true);
   for(const n of G.people||[]){if(n.g&&Number.isInteger(n.rid)&&Math.hypot(n.g.position.x-p.x,n.g.position.z-p.z)<38)inspect(n,n.rid)}
  }
  for(const n of G.people||[]){if(n.puddleReaction>0){n.puddleReaction-=dt;if(n.g?.legs&&!n.down&&!n.vehicle&&!n.activityOverride){n.g.legs[0].rotation.x-=Math.min(.38,n.puddleReaction*1.3)}}}
  for(const s of splashes){if(s.ttl<=0)continue;s.ttl-=dt;s.m.visible=s.drops.visible=s.ttl>0;const age=1-s.ttl/.46;s.m.scale.setScalar(.17+.72*age);s.m.material.opacity=Math.max(0,s.ttl/.46)*.7;for(let i=0;i<6;i++){const a=i*Math.PI/3,r=.12+.48*age;s.points[i*3]=Math.cos(a)*r;s.points[i*3+1]=Math.max(0,Math.sin(Math.PI*age)*(.2+(i%2)*.18));s.points[i*3+2]=Math.sin(a)*r}s.drops.geometry.attributes.position.needsUpdate=true}
 }
 return {step,shadow,get patches(){return patches.map(p=>({...p}))},get wetness(){return wetness},get activeSplashes(){return splashes.filter(s=>s.ttl>0).length},get shadowSize(){return G.sun.castShadow?shadowSize:0}};
}
