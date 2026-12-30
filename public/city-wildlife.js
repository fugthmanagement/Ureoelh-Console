// Bounded local ambient animals, existing biome/terrain queries and optional
// future content registry. Animals are not human combat targets.
import * as T from './vendor/three.module.js';
import {ANIMALS,WILDLIFE_CAP,wildlifeKinds,animalChoice,karmaLabel} from './city-wildlife-core.js?v=312';
import {mountAnimalArt} from './city-animal-art.js?v=312';
const rnd=(x,z,k)=>{let n=Math.imul(x+811,73856093)^Math.imul(z+131,19349663)^Math.imul(k+997,83492791);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function installWildlife(G,say,panel,save){
 const registry={...ANIMALS},active=new Map();let owner=null,refreshT=0,serial=0,focus=null;
 const point=()=> (G.car?.g||G.ride?.g||G.hero).position;
 const wet=(x,z)=>!!G.isWater?.(x,z);
 function biome(x,z){
  let b=G.countyTerrain?.biomeAt?.(x,z)||G.worldDistrictAt?.(x,z)?.biome||'city';
  if(b==='woods')b='forest';if(b==='park')b='grassland';if(['residential','urban','commercial','industrial'].includes(b))b='city';
  if(wet(x,z))return b==='lake'?'lake-water':b==='wetland'?'wetland-water':'coast-water';
  if(b==='lake')return 'lake-shore';if(b==='coast')return 'coast';
  if(b==='city'&&z>G.bounds.maxZ-8)return 'coast';
  return b
 }
 function road(x,z){
  const n=G.roadNetwork;if(!n||x<-650||z<-742)return false;
  return n.xs?.some(q=>Math.abs(x-q)<5.5)||n.zs?.some(q=>Math.abs(z-q)<5.5)
 }
 function safe(x,z,def,habitat){
  if(!G.isOutside(x,z)||G.countyTerrain?.featureBlocked?.(x,z,.12))return false;
  if(def.water)return wet(x,z)&&G.waterDepth(x,z)>.55;
  return !wet(x,z)&&!G.blocked(x,z,.13,0)&&!G.rain?.sheltered?.({x,y:G.landHeight(x,z),z})&&!road(x,z)&&def.habitats.includes(habitat)
 }
 const surface=(x,z)=>G.countyTerrain?.waterSurfaceAt?.(x,z)??(G.landHeight(x,z)+G.waterDepth(x,z));
 function remove(a){a.g.userData.skin?.dispose?.();a.g.removeFromParent();active.delete(a.id)}
 function spawn(id,key,x,z,habitat){
  const def=registry[key],g=new T.Group();g.name='Ambient '+key;g.userData.cityAnimal=true;g.userData.kind=key;g.position.set(x,def.water?surface(x,z)-Math.min(.8,G.waterDepth(x,z)*.5):G.landHeight(x,z)+(def.flight?.8:.025),z);G.scene.add(g);mountAnimalArt(g,def);
  const a={id,key,def,habitat,g,anchor:{x,z},target:{x,z},next:0,phase:rnd(Math.floor(x),Math.floor(z),7)*6.28,retreat:0};active.set(id,a);return a
 }
 function refresh(force=false){
  const p=point(),inside=G.interiorContext?.(p);if(owner!==G.s){owner=G.s;for(const a of [...active.values()])remove(a);active.clear();serial=0}
  if(inside&&!inside.roof){focus={x:p.x,z:p.z};for(const a of active.values())a.g.visible=false;return}
  for(const a of [...active.values()])if(gap(a.g.position,p)>52)remove(a);else a.g.visible=true;
  focus={x:p.x,z:p.z};const cx=Math.floor(p.x/12),cz=Math.floor(p.z/12),budget=Math.min(force?4:2,WILDLIFE_CAP-active.size);if(budget<=0)return;
  let made=0;
  for(let i=0;i<30&&made<budget;i++){const k=serial++,angle=rnd(cx,cz,k)*Math.PI*2,r=8+rnd(cx,cz,k+99)*28,x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r,
    habitat=biome(x,z),keys=wildlifeKinds(habitat,wet(x,z),registry);if(!keys.length)continue;
   const key=keys[Math.floor(rnd(cx,cz,k+17)*keys.length)%keys.length],def=registry[key],id=Math.floor(x/6)+','+Math.floor(z/6)+':'+key;
   if(active.has(id)||[...active.values()].some(a=>gap(a.g.position,{x,z})<4)||!safe(x,z,def,habitat))continue;
   // Keep city street sightings sparse and never invent a farm where none exists.
   if((habitat==='city'||habitat==='county-town')&&active.size>=4)continue;
   spawn(id,key,x,z,habitat);made++;
  }
 }
 function roam(a,dt,t){
  const p=a.g.position,def=a.def,h=point();if(!a.g.visible)return;
  a.next-=dt;a.retreat=Math.max(0,a.retreat-dt);
  if(a.next<=0){
   a.next=1.5+rnd(Math.floor(a.anchor.x),Math.floor(a.anchor.z),Math.floor(t)+3)*4;
   const k=a.retreat>0?Math.atan2(p.z-h.z,p.x-h.x):rnd(Math.floor(a.anchor.x),Math.floor(a.anchor.z),Math.floor(t)+5)*Math.PI*2,r=a.retreat>0?2:1.5;
   const q={x:p.x+Math.cos(k)*r,z:p.z+Math.sin(k)*r};if(gap(q,a.anchor)<6&&safe(q.x,q.z,def,biome(q.x,q.z)))a.target=q
  }
  const d=gap(p,a.target),s=Math.min(d,def.speed*dt*(a.retreat>0?1.6:1));if(d>.035){const x=p.x+(a.target.x-p.x)/d*s,z=p.z+(a.target.z-p.z)/d*s;if(safe(x,z,def,biome(x,z))){a.g.rotation.y=Math.atan2(x-p.x,z-p.z);p.x=x;p.z=z}else a.next=0}
  if(def.water)p.y=surface(p.x,p.z)-Math.min(.8,G.waterDepth(p.x,p.z)*.5)+Math.sin(t*2+a.phase)*.035;
  else p.y=G.landHeight(p.x,p.z)+(def.flight?.85+Math.sin(t*3+a.phase)*.10:a.key==='frog'&&d>.1?Math.max(0,Math.sin(t*6+a.phase))*.07:.025);
  a.g.userData.skin?.update(dt)
 }
 const karma={get score(){return Number(G.s.animalKarma?.score)||0},get label(){return karmaLabel(this.score)},animalChoice(kind,key){const ok=animalChoice(G.s,kind,key,G.s.clock);if(ok){G.events?.emit('animal-karma',{actorId:'player',kind,score:this.score});save();say('Karma '+(kind==='disturb'?'−2':'+1')+' · '+this.label,1.6)}return ok}};
 G.karma=karma;
 function valid(a){return a&&active.get(a.id)===a&&a.g.visible&&a.g.parent===G.scene&&!G.car&&!G.ride&&gap(a.g.position,G.hero.position)<2&&Math.abs(a.g.position.y-G.hero.position.y)<1.7}
 function interact(a){if(!valid(a))return false;const name=a.key[0].toUpperCase()+a.key.slice(1);
  panel(name+' · Wildlife','A local animal in its habitat. Karma '+karma.score+' · '+karma.label,[
   ['Observe and give space',()=>{if(valid(a))karma.animalChoice('respect',a.id)}],
   ['Disturb wildlife (abstract choice)',()=>{if(valid(a)){a.retreat=4;a.next=0;karma.animalChoice('disturb',a.id)}}]
  ]);return true
 }
 function tick(dt,t){if(!G.playing)return;const p=point();if((refreshT-=dt)<=0||!focus||gap(focus,p)>18){refreshT=1.6;refresh()}
  if(G.interiorContext?.(p)&&!G.interiorContext(p).roof){for(const a of active.values())a.g.visible=false;return}
  for(const a of active.values())roam(a,dt,t);
  if(!G.car&&!G.ride){const nearby=[...active.values()].filter(valid).sort((a,b)=>gap(a.g.position,p)-gap(b.g.position,p))[0];if(nearby)G.action??={label:'Observe wildlife',run:()=>interact(nearby)}}
 }
 function registerSpecies(key,def){if(!/^[a-z][a-z0-9-]{1,28}$/.test(key)||!def||!/^[-\w]+\/[-\w]+$/.test(def.model)||!Number.isFinite(def.size)||def.size<.04||def.size>2||!['height','length'].includes(def.axis)||!Array.isArray(def.habitats)||!Number.isFinite(def.speed)||def.speed<0||def.speed>2)return false;
  registry[key]={...def,habitats:def.habitats.slice(0,10)};return true
 }
 G.hooks.push(tick);
 return {refresh,tick,interact,biome,registerSpecies,get animals(){return [...active.values()]},stats:()=>({cap:WILDLIFE_CAP,count:active.size,species:[...new Set([...active.values()].map(a=>a.key))],biome:biome(point().x,point().z)})}
}
