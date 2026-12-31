// Bounded local ambient animals, existing biome/terrain queries and optional
// future content registry. Animals are not human combat targets.
import * as T from './vendor/three.module.js';
import {ANIMALS,WILDLIFE_CAP,wildlifeKinds,animalChoice,karmaLabel,chooseSpecies,wildlifeReaction,stepWildlifeReaction} from './city-wildlife-core.js?v=313';
import {nearestCountyRoad} from './city-county-terrain-core.js?v=313';
import {createWildlifeHive} from './city-wildlife-hive.js?v=313';
import {mountAnimalArt} from './city-animal-art.js?v=313';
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
 const hive=createWildlifeHive(G,biome);
 function road(x,z){
  const n=G.roadNetwork;if(x<-650||z<-742)return (nearestCountyRoad(x,z)?.distance??Infinity)<6.5;if(!n)return false;
  return n.xs?.some(q=>Math.abs(x-q)<5.5)||n.zs?.some(q=>Math.abs(z-q)<5.5)
 }
 function safe(x,z,def,habitat){
  const radius=def.axis==='height'?Math.max(.18,def.size*.30):Math.max(.09,Math.min(.22,def.size*.2));
  if(!G.isOutside(x,z)||G.countyTerrain?.featureBlocked?.(x,z,radius))return false;
  if(def.water)return wet(x,z)&&G.waterDepth(x,z)>.55;
  return !wet(x,z)&&!G.blocked(x,z,radius,G.landHeight(x,z))&&!G.rain?.sheltered?.({x,y:G.landHeight(x,z),z})&&!road(x,z)&&def.habitats.includes(habitat)
 }
 const surface=(x,z)=>G.countyTerrain?.waterSurfaceAt?.(x,z)??(G.landHeight(x,z)+G.waterDepth(x,z));
 function remove(a){a.g.userData.skin?.dispose?.();a.g.removeFromParent();active.delete(a.id)}
 function spawn(id,key,x,z,habitat){
  const def=registry[key],g=new T.Group();g.name='Ambient '+key;g.userData.cityAnimal=true;g.userData.kind=key;g.position.set(x,def.water?surface(x,z)-Math.min(.8,G.waterDepth(x,z)*.5):G.landHeight(x,z)+(def.flight?.8:.025),z);G.scene.add(g);mountAnimalArt(g,def);
  const a={id,key,def,habitat,g,anchor:{x,z},target:{x,z},next:0,phase:rnd(Math.floor(x),Math.floor(z),7)*6.28,retreat:0,state:'calm',provocation:0};active.set(id,a);return a
 }
 function refresh(force=false){
  const p=point(),inside=G.interiorContext?.(p);hive.refresh(!!inside&&!inside.roof);if(owner!==G.s){owner=G.s;for(const a of [...active.values()])remove(a);active.clear();serial=0}
  if(inside&&!inside.roof){focus={x:p.x,z:p.z};for(const a of active.values())a.g.visible=false;return}
  for(const a of [...active.values()])if(gap(a.g.position,p)>52)remove(a);else a.g.visible=true;
  focus={x:p.x,z:p.z};const cx=Math.floor(p.x/12),cz=Math.floor(p.z/12),budget=Math.min(force?4:2,WILDLIFE_CAP-active.size);if(budget<=0)return;
  let made=0;
  for(let i=0;i<30&&made<budget;i++){const k=serial++,angle=rnd(cx,cz,k)*Math.PI*2,r=8+rnd(cx,cz,k+99)*28,x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r,
    habitat=biome(x,z),keys=wildlifeKinds(habitat,wet(x,z),registry);if(!keys.length)continue;
   const counts={};for(const a of active.values())counts[a.key]=(counts[a.key]||0)+1;const key=chooseSpecies(keys,counts,rnd(cx,cz,k+17),registry);if(!key)continue;const def=registry[key],id=Math.floor(x/6)+','+Math.floor(z/6)+':'+key;
   if(active.has(id)||[...active.values()].some(a=>gap(a.g.position,{x,z})<4)||!safe(x,z,def,habitat))continue;
   // Keep city street sightings sparse and never invent a farm where none exists.
   if((habitat==='city'||habitat==='county-town')&&active.size>=4)continue;
   spawn(id,key,x,z,habitat);made++;
  }
 }
 function roam(a,dt,t){
  const p=a.g.position,def=a.def,h=point();if(!a.g.visible)return;
  a.next-=dt;a.retreat=Math.max(0,a.retreat-dt);
  if(a.key==='snake'&&!G.car&&!G.ride&&!G.cine&&!G.heroDown&&!G.swim&&(a.state==='calm'||a.state==='warning')){
   const near=gap(p,h)<.62&&Math.abs(p.y-h.y)<.8;a.crowd=near?(a.crowd||0)+dt:0;
   if(a.crowd>1.7&&(a.state==='calm'||a.warning<4.8)){
    const state=wildlifeReaction(a,'disturb');a.crowd=0;G.events?.emit('wildlife-encounter',{state,species:a.key,actorId:a.id});
    if(state==='warning')say('You are crowding a defensive snake.',1.7);else if(state==='charge')say('The snake lunges toward you!',1.7)
   }
  }
  const threat=a.key==='snake'?stepWildlifeReaction(a,dt,{distance:gap(p,h),valid:!G.car&&!G.ride&&!G.heroDown&&!G.cine&&!G.swim&&Math.abs(p.y-h.y)<1.2&&(!G.los||a.state!=='charge'||G.los(p,h))}):a.state;
  if(threat==='bite'){
   a.g.userData.anim='attack';a.attackArt=.55;a.next=0;
   if(G.injury?.damagePlayer?.(6,{source:'wildlife',actorId:a.id,region:'movement',from:p,message:'A wild animal bit you.'})){
    G.events?.emit('wildlife-encounter',{state:'bite',species:a.key,actorId:a.id});say('The snake bit you. It is retreating.',2)
   }
  }else if(threat==='approach'){a.target={x:h.x,z:h.z};a.next=.2;a.g.userData.anim='walk'}
  else if(a.state==='warning'){a.target={x:p.x,z:p.z};a.next=.25;a.g.rotation.y=Math.atan2(h.x-p.x,h.z-p.z);a.g.userData.anim='idle'}
  if(a.attackArt>0){a.attackArt-=dt;if(a.attackArt<=0)delete a.g.userData.anim}
  if(a.state!=='warning'&&a.state!=='charge'&&!(a.attackArt>0))delete a.g.userData.anim;
  if(a.next<=0&&a.state!=='charge'&&a.state!=='warning'){
   a.next=1.5+rnd(Math.floor(a.anchor.x),Math.floor(a.anchor.z),Math.floor(t)+3)*4;
   const k=a.retreat>0?Math.atan2(p.z-h.z,p.x-h.x):rnd(Math.floor(a.anchor.x),Math.floor(a.anchor.z),Math.floor(t)+5)*Math.PI*2,r=a.retreat>0?2:1.5;
   const q={x:p.x+Math.cos(k)*r,z:p.z+Math.sin(k)*r};if(gap(q,a.anchor)<6&&safe(q.x,q.z,def,biome(q.x,q.z)))a.target=q
  }
  const d=gap(p,a.target),s=Math.min(d,def.speed*dt*(a.state==='charge'?3.5:a.retreat>0?1.6:1));if(d>.035){const x=p.x+(a.target.x-p.x)/d*s,z=p.z+(a.target.z-p.z)/d*s;if(safe(x,z,def,biome(x,z))){a.g.rotation.y=Math.atan2(x-p.x,z-p.z);p.x=x;p.z=z}else a.next=0}
  if(def.water)p.y=surface(p.x,p.z)-Math.min(.8,G.waterDepth(p.x,p.z)*.5)+Math.sin(t*2+a.phase)*.035;
  else p.y=G.landHeight(p.x,p.z)+(def.flight?.85+Math.sin(t*3+a.phase)*.10:a.key==='frog'&&d>.1?Math.max(0,Math.sin(t*6+a.phase))*.07:a.state==='warning'?.045:.025);
  a.g.userData.skin?.update(dt)
 }
 const karma={get score(){return Number(G.s.animalKarma?.score)||0},get label(){return karmaLabel(this.score)},animalChoice(kind,key){const ok=animalChoice(G.s,kind,key,G.s.clock);if(ok){G.events?.emit('animal-karma',{actorId:'player',kind,score:this.score});save();say('Karma '+(kind==='disturb'?'−2':'+1')+' · '+this.label,1.6)}return ok}};
 G.karma=karma;
 function valid(a){return a&&active.get(a.id)===a&&a.g.visible&&a.g.parent===G.scene&&!G.car&&!G.ride&&!G.cine&&!G.heroDown&&gap(a.g.position,G.hero.position)<2&&Math.abs(a.g.position.y-G.hero.position.y)<1.7}
 function interact(a){if(!valid(a))return false;const name=a.key[0].toUpperCase()+a.key.slice(1);
  panel(name+' · Wildlife',(a.state==='warning'?'The snake is defensive. ':a.state==='charge'?'The snake is lunging! ':'A local animal in its habitat. ')+'Karma '+karma.score+' · '+karma.label,[
   ['Observe and give space',()=>{if(valid(a)){wildlifeReaction(a,'respect');karma.animalChoice('respect',a.id)}}],
   ['Disturb wildlife',()=>{if(valid(a)){const state=wildlifeReaction(a,'disturb');a.next=0;karma.animalChoice('disturb',a.id);
    G.events?.emit('wildlife-encounter',{state,species:a.key,actorId:a.id});
    if(state==='warning')say('The snake turns toward you defensively.',2);
    else if(state==='charge')say('The snake lunges toward you!',2);
    else if(state==='fled')say(name+' retreats.',2)
   }}]
  ]);return true
 }
 function tick(dt,t){if(!G.playing)return;const p=point();if((refreshT-=dt)<=0||!focus||gap(focus,p)>18){refreshT=1.6;refresh()}
  if(G.interiorContext?.(p)&&!G.interiorContext(p).roof){hive.refresh(true);for(const a of active.values())a.g.visible=false;return}
  for(const a of active.values())roam(a,dt,t);hive.flight(t);
  if(!G.car&&!G.ride){const colony=hive.colony;if(colony?.group.visible&&gap(colony.group.position,p)<2.2&&Math.abs(colony.group.position.y-p.y)<3)G.action??={label:'Observe beehive',run:()=>panel('Honeybee colony','Tiny honeybees circle a real hive. Give the colony some space.',[['Leave undisturbed',()=>karma.animalChoice('respect','hive:'+colony.id)]])};
   const nearby=[...active.values()].filter(valid).sort((a,b)=>gap(a.g.position,p)-gap(b.g.position,p))[0];if(nearby)G.action??={label:'Observe wildlife',run:()=>interact(nearby)}}
 }
 function registerSpecies(key,def){if(!/^[a-z][a-z0-9-]{1,28}$/.test(key)||!def||!/^[-\w]+\/[-\w]+$/.test(def.model)||!Number.isFinite(def.size)||def.size<.04||def.size>2||!['height','length'].includes(def.axis)||!Array.isArray(def.habitats)||!Number.isFinite(def.speed)||def.speed<0||def.speed>2)return false;
  registry[key]={...def,habitats:def.habitats.slice(0,10)};return true
 }
 G.hooks.push(tick);
 return {refresh,tick,interact,biome,registerSpecies,get animals(){return [...active.values()]},get hive(){return hive.colony},get buzzSource(){return hive.buzzSource},stats:()=>({cap:WILDLIFE_CAP,count:active.size,species:[...new Set([...active.values()].map(a=>a.key))],biome:biome(point().x,point().z),hives:hive.colony?1:0,bees:hive.colony?8:0})}
}
