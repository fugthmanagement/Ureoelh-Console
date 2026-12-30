// Residents with daily routines, traffic, sun/rain weather and day/night.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel} from './city3d.js?v=27';
import {POP,DISTRICT_CENTERS,createRegistry} from './city-population.js?v=4';
import {intent,reward,pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=3';
import {line,exchange} from './city-dialogue.js?v=5';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],ball=new T.SphereGeometry(1,10,8);
G.population=createRegistry(()=>G.s);
const initial=POP.slice(0,38);
for(const district of ['Maple Heights','Foundry Quarter','Westwood'])initial.push(...POP.filter(r=>r.id>=150&&r.district===district).slice(0,6));
const permanentIds=new Set(initial.map(r=>r.id));
const lines=['Welcome home. City changed since you left.','Court got day work if you need cash.','Get you a real phone, I can text you.','Weather turning later, grab an umbrella.','Keep your head down, heat been high.'];
const mesh=(p,geo,c,x,y,z,sx,sy,sz,basic)=>{const m=new T.Mesh(geo,new (basic?T.MeshBasicMaterial:T.MeshStandardMaterial)({color:c}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const unit=new T.BoxGeometry(1,1,1);
// sidewalk lines run along both edges of every block, so routes never cross a building
const lanes=[];for(let b=-3;b<=3;b++){lanes.push(b*44-15,b*44+15)}
function makeResident(r,i=r.id){const name=r.name;const g=person(pick(['#ffad72','#76d9ff','#d58bff','#f5d46a','#74d6a0','#ff7d9d','#e8e8f0']));const p=homeFor(r),spot=safePoint(p.x+(i%3-1)*1.3,p.z+(i%2)*1.7);g.position.set(spot.x,0,spot.z);const record=G.population.claim(g,{preferredId:r.id,strictPreferred:true,role:'civilian',key:'resident-'+r.id});if(record?.id!==r.id){G.population.release(g);G.scene.remove(g);return null}
 const um=new T.Group();mesh(um,unit,'#999',.3,2.3,0,.05,.9,.05);mesh(um,new T.ConeGeometry(1,1,10),pick(['#e2495a','#4fc8ff','#ffe14d','#c49bff','#222']),.3,2.95,0,1,.45,1);um.visible=false;g.add(um);
 return {id:'resident-'+r.id,rid:r.id,record:r,name,job:r.job,g,um,hasUm:i%3!==0,persona:i%7===0?'geek':i%5===0?'employee':'resident',speed:rnd(2,3.6),tx:g.position.x,tz:g.position.z,axis:i%2,wait:0,met:false,dialogueHistory:{}}}
export const npcs=initial.map((r,i)=>makeResident(r,i)).filter(Boolean);
// Distinct households and shared district destinations; path is bounded to walkable sidewalk segments.
function safePoint(x,z){for(let r=0;r<=20;r+=2)for(let a=0;a<8;a++){const px=x+Math.cos(a*Math.PI/4)*r,pz=z+Math.sin(a*Math.PI/4)*r;if(!G.blocked(px,pz,.4)&&!G.isWater?.(px,pz))return{x:px,z:pz}}return {x:22,z:22}}
function curb(v){return Math.round((v-22)/44)*44+22+7}
function homeFor(r){
 const address=r.address||{x:DISTRICT_CENTERS[r.district][0],z:DISTRICT_CENTERS[r.district][1]};
 // Start from a curb-accessible address, not the middle of a building.
 return safePoint(curb(address.x),address.z);
}
function localPlace(r,kind,visit=0){
 const h=r.address,center=DISTRICT_CENTERS[r.district],dx=kind==='work'?22:kind==='errands'?-16:kind==='social'?14:0,dz=kind==='work'?8:kind==='errands'?14:kind==='social'?-16:0;
 if(kind==='work'||kind==='errands'||kind==='shelter'){const stores=(G.addressBook||[]).filter(a=>a.kind==='store'&&Math.hypot(a.x-center[0],a.z-center[1])<110&&!G.isWater?.(a.x,a.z)).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z));if(stores.length){const preferred=kind==='work'?stores.filter(a=>r.job==='nurse'?/clinic|pharmacy|health/i.test(a.name+' '+a.businessType):r.job==='cook'?/cafe|diner|restaurant|bakery/i.test(a.name+' '+a.businessType):r.job==='mechanic'?/repair|auto|hardware/i.test(a.name+' '+a.businessType):true):stores.filter(a=>/market|grocery|grocer|cafe|restaurant|shop|store|deli|bakery/i.test(a.name+' '+a.businessType));const pool=preferred.length?preferred:stores,a=pool[(r.id+(kind==='work'?0:visit))%Math.min(pool.length,4)],offset=visit%2===0?0:8,point=safePoint(a.x+(r.id%7-3)*.55+offset,a.z+(r.id%5-2)*.85); return{...point,businessId:a.id,businessName:a.name}}}
 if(kind==='social'&&G.landmarks?.length){const q=G.landmarks.filter(a=>Math.hypot(a.x-center[0],a.z-center[1])<100&&!G.isWater?.(a.x,a.z));if(q.length){const a=q[(r.id+visit)%q.length];return safePoint(a.x+(r.id%3)*2+(visit%2)*8,a.z-4-(visit%3)*4)}}
 return safePoint(curb(center[0]+dx+(r.id%3-1)*4),center[1]+dz+(r.id%13-6)*2.5+(visit%3)*9);
}
function targetPlace(n,kind){const r=n.record||POP[n.rid],home=homeFor(r),jobSites=['store','phone','hospital','guns','chop','court','clothes'];
 if(kind==='home'||kind==='recover')return home;
 const owned=kind==='work'&&G.businessDirectory?.operatorShop.get(r.id);if(owned){const p=safePoint(owned.x,owned.z);return{...p,businessId:owned.id,businessName:owned.name,operator:true}}
 if(r.id>=150)return localPlace(r,kind,n.visit||0);
 const key=kind==='work'?jobSites[r.id%jobSites.length]:kind==='shelter'?'store':kind==='errands'?'store':kind==='social'?['court','dice','cards','park'][r.id%4]:null;
 const p=key&&PLACES[key];return p?safePoint((p.door?.x??p.x)+(r.id%5-2)*1.2,(p.door?.z??p.z)+(r.id%3-1)*1.2):localPlace(r,kind);
}
let graph=null,graphKey='';
function walkGraph(){
 const bounds=G.bounds||{minX:-342,maxX:418,minZ:-166,maxZ:166},xs=[],zs=[];
 for(let x=22+44*Math.ceil((bounds.minX+7-22)/44);x<=bounds.maxX-7;x+=44)xs.push(x);
 for(let z=22+44*Math.ceil((bounds.minZ+7-22)/44);z<=bounds.maxZ-7;z+=44)zs.push(z);
 const key=[...xs,...zs].join(',');if(graphKey!==key||!graph){graphKey=key;graph=pedestrianGraph(xs,zs,(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z))}return graph;
}
let routeBudget=3,routeCursor=0;
function newGoal(n,h=hour(G.s.clock),wet=weather(G.s.clock)==='rain'){
 if(!n.record)return false;if(routeBudget<=0){n.replanPending=true;return false}routeBudget--;n.replanPending=false;const p=n.g.position;
 const appointment=G.population.memory(n.rid).courtAppointment;
 if(n.hazard&&n.hazard.until>G.s.clock&&!appointment){n.goal='safety';n.goalTarget=n.hazard.target;n.brainEngine='GOAP'}
 else if(appointment){n.goal='court';n.goalTarget=safePoint(appointment.x,appointment.z);n.brainEngine='GOAP'}
 else if(n.activity&&n.activityTarget){n.goal=n.activity;n.goalTarget=n.activityTarget;}
 else {const d=intent(n,n.record,{hour:h,wet,near:false},G.population);n.goal=d.kind;n.brainEngine=d.engine;n.goalTarget=targetPlace(n,d.kind);}
 const dest=n.goalTarget;
 n.route=sidewalkRoute(p,dest,walkGraph(),(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z));n.routeIndex=0;
 if(!n.route.length){n.route=[{x:p.x,z:p.z}];n.wait=3;reward(G.population.memory(n.rid),n.goal,-.15);if(!appointment&&!n.hazard&&!n.activity){const graph=walkGraph(),blocked=(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z),near=graph.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)>8&&Math.hypot(q.x-p.x,q.z-p.z)<36).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));for(const q of near.slice(0,4)){const path=sidewalkRoute(p,q,graph,blocked);if(path.length){n.route=path;n.wait=1;break}}}}
 n.tx=n.route[0].x;n.tz=n.route[0].z;n.goalHour=Math.floor(h);n.activityKey=n.activity?JSON.stringify(n.activityTarget||null):'';return true;
}
function advance(n){
 if(n.route&&n.routeIndex<n.route.length-1){const next=n.route[++n.routeIndex];n.tx=next.x;n.tz=next.z;return}
 if(n.goal){const m=G.population.memory(n.rid),p=n.g.position,arrived=n.goalTarget&&Math.hypot(p.x-n.goalTarget.x,p.z-n.goalTarget.z)<2;if(arrived){reward(m,n.goal,1);m.activity=n.goal;m.location={x:p.x,z:p.z};m.engine=n.brainEngine;n.visit=(n.visit||0)+1;const day=Math.floor((G.s.clock+640)/960);if(n.goal==='work'&&n.goalTarget?.businessId&&m.lastWageDay!==day&&n.record.job!=='unemployed'&&n.record.job!=='retired'){m.cash=(m.cash??n.record.cash)+25+(n.rid%16);m.lastWageDay=day;G.events?.emit('resident-work',{actorId:n.rid,businessId:n.goalTarget.businessId,amount:25+n.rid%16});}if(n.goal==='errands'&&n.goalTarget?.businessId&&(m.lastLocalShop??-999)+110<G.s.clock){m.cash??=n.record.cash;const price=2+n.rid%5;if(m.cash>=price){m.cash-=price;m.lastLocalShop=G.s.clock;G.events?.emit('shopping',{actorId:n.rid,businessId:n.goalTarget.businessId,place:n.goalTarget.businessName,amount:price,items:['local goods']});}}n.wait=2+n.record.traits.patience*6;if(n.goal==='safety'){delete n.hazard;m.lastResponse='safe';n.wait=3;}}}
 newGoal(n);
}

const N=900,pos=new Float32Array(N*6);for(let i=0;i<N;i++){const x=rnd(-30,30),y=rnd(0,30),z=rnd(-30,30);pos.set([x,y,z,x-.15,y-1.1,z],i*6)}
const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:'#a9ccff',transparent:true,opacity:.55}));rain.frustumCulled=false;rain.visible=false;G.scene.add(rain);
const disc=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#ffd36b',fog:false}));disc.scale.setScalar(8);G.scene.add(disc);
const heroUm=new T.Group();mesh(heroUm,unit,'#999',.3,2.3,0,.05,.9,.05);mesh(heroUm,new T.ConeGeometry(1,1,10),'#45e6ff',.3,2.95,0,1,.45,1);heroUm.visible=false;G.hero.add(heroUm);
const sky=new T.Color(),DAY='#7fb6ef',DUSK='#d9688a',NIGHT='#10142e';
// 0-5 min dry, 5-8 rain, then dry, repeating every 12 minutes
export const weather=c=>{const m=c%720;return m>=300&&m<480?'rain':'clear'};
export const hour=c=>(16+c/40)%24;
let was='clear';
function shelter(g,um,has,wet,sunny){um.visible=has&&wet;if(wet&&has){g.arms[1].rotation.x=-2.3}else if(wet){g.arms[0].rotation.x=g.arms[1].rotation.x=-2.7}else if(sunny&&!has){g.arms[1].rotation.x=-2.4;g.arms[1].rotation.z=-.5;return}g.arms[1].rotation.z=0}
G.hooks.push((dt,t)=>{const w=weather(G.s.clock),h=hour(G.s.clock),wet=w==='rain',day=h>7&&h<19,sunny=!wet&&h>9&&h<18.5,hero=(G.car?.g||G.ride?.g||G.hero).position;
 if(w!==was){say(wet?'It is starting to rain.':'The rain is letting up.');was=w}
 sky.set(h>=7&&h<17.5?DAY:h>=17.5&&h<20?DUSK:h>=5&&h<7?DUSK:NIGHT);if(wet)sky.lerp(new T.Color('#2b3448'),.7);G.scene.background.lerp(sky,dt*.6);G.scene.fog.color.copy(G.scene.background);G.scene.fog.far=wet?140:230;
 G.hemi.color.set(day?(wet?'#d7e1e8':'#f4f5ff'):'#7ea6de');G.hemi.groundColor.set(day?'#918c80':'#20273a');G.sun.color.set(day?(wet?'#d3dce6':'#fff1d7'):'#99b5ef');G.hemi.intensity+=((day?1.65:.85)-G.hemi.intensity)*dt;G.sun.intensity+=((day&&!wet?2.25:.5)-G.sun.intensity)*dt;for(const m of G.towers)m.material.emissiveIntensity=day?.25:.95;
 disc.visible=sunny||(!wet&&h>=18.5&&h<19.5);const a=(h-6)/13*Math.PI;disc.position.set(hero.x-Math.cos(a)*160,Math.sin(a)*90+4,hero.z-200);
 rain.visible=wet&&hero.x<500;if(rain.visible){rain.position.set(hero.x,0,hero.z);const near=(G.roofs||[]).filter(r=>Math.abs(r.x-hero.x)<45&&Math.abs(r.z-hero.z)<45),um=heroUm.visible;
  for(let i=1;i<pos.length;i+=6){pos[i]-=30*dt;pos[i+3]-=30*dt;const x=hero.x+pos[i-1],z=hero.z+pos[i+1];let floor=0;for(const r of near)if(Math.abs(x-r.x)<11.5&&Math.abs(z-r.z)<8.5){floor=7;break}if(G.car&&Math.abs(x-hero.x)<2.4&&Math.abs(z-hero.z)<2.4)floor=Math.max(floor,2.3);if(um&&Math.hypot(x-hero.x,z-hero.z)<1.3)floor=Math.max(floor,2.8);
   if(Math.min(pos[i],pos[i+3])<floor){const len=Math.abs(pos[i]-pos[i+3]);pos[i]=30+Math.random()*4;pos[i+3]=pos[i]+len}}geo.attributes.position.needsUpdate=true}
 if(G.s.umColor&&heroUm.userData.c!==G.s.umColor){heroUm.userData.c=G.s.umColor;heroUm.traverse(o=>{if(o.isMesh){o.userData.own||=(o.material=o.material.clone());if(o.geometry.type!=='CylinderGeometry'&&(o.geometry.type==='ConeGeometry'||o.scale.x>.5))o.material.color.set(G.s.umColor)}})}
 /* umbrella is an item from the weapon wheel: never automatic, never in a car or on a bike */
 {const o=G.s.owned||=['Fists'];if(G.s.umbrella&&!o.includes('Umbrella'))o.push('Umbrella');if(G.s.weapon==='Umbrella'&&!(G.s.umbrella||o.includes('Umbrella')))G.s.weapon='Fists';heroUm.visible=G.s.weapon==='Umbrella'&&(G.s.umbrella||o.includes('Umbrella'))&&!G.car&&!G.ride;if(heroUm.visible)G.hero.arms[1].rotation.x=-2.3}
 let near=null,best=3;routeBudget=4;const crowd=new Map();for(const n of npcs){if(n.down||n.g.parent!==G.scene||!n.g.visible||n.activityOverride)continue;const p=n.g.position,key=Math.floor(p.x/3)+','+Math.floor(p.z/3);(crowd.get(key)||crowd.set(key,[]).get(key)).push(n)}
 const avoidCrowd=(n,dx,dz)=>{const p=n.g.position,cx=Math.floor(p.x/3),cz=Math.floor(p.z/3);let ax=0,az=0;for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++)for(const other of crowd.get((cx+ix)+','+(cz+iz))||[]){if(other===n)continue;const q=other.g.position,x=p.x-q.x,z=p.z-q.z,d=Math.hypot(x,z);if(d<1.15){const factor=(1.15-d)*.38;if(d<.01){ax+=(n.rid%2?1:-1)*factor;az+=((n.rid%3)-1)*factor}else{ax+=x/d*factor;az+=z/d*factor}}}const vx=dx+ax,vz=dz+az,k=Math.hypot(vx,vz)||1;return[vx/k,vz/k]};
 const nCount=npcs.length;routeCursor=nCount?(routeCursor+4)%nCount:0;for(let idx=0;idx<nCount;idx++){const n=npcs[(routeCursor+idx)%nCount];if(n.pendingVenueExit&&!n.down&&!n.angry&&!n.activityOverride){const p=n.pendingVenueExit;n.g.position.set(p.x,0,p.z);delete n.pendingVenueExit;n.replanPending=true}if(n.down||n.angry||n.squat||n.crew||n.activityOverride||!n.g.parent)continue;const p=n.g.position,appointment=G.population.memory(n.rid).courtAppointment;if(appointment?.entered){walk(n.g,false,t);continue}if((n.replanPending)||(appointment&&n.goal!=='court')||(!appointment&&n.goal==='court')||(n.activity&&(n.activity!==n.goal||n.activityKey!==JSON.stringify(n.activityTarget||null)))||(!n.activity&&n.activityKey)||(n.goalHour!==undefined&&n.goalHour!==Math.floor(h)&&!appointment&&!n.activity)){newGoal(n,h,wet)}if(n.hazard&&G.s.clock>=n.hazard.until){delete n.hazard;n.replanPending=true}if(n.replanPending){walk(n.g,false,t);continue}const dx=n.tx-p.x,dz=n.tz-p.z,d=Math.hypot(dx,dz);let moving=false;
  if(n.calling){walk(n.g,false,t);n.g.arms[1].rotation.x=-1.65;continue}if(n.wait>0)n.wait-=dt;else if(d<.5){advance(n)}else if(!G.traffic?.canCross||G.traffic.canCross(p,{x:n.tx,z:n.tz})){const speed=Math.min(d,n.speed*(n.goal==='safety'?1.7:wet&&!n.hasUm?1.9:1)*dt),bx=p.x,bz=p.z;const [vx,vz]=avoidCrowd(n,dx/d,dz/d);move(p,vx*speed,vz*speed);n.g.rotation.y=Math.atan2(vx,vz);moving=Math.hypot(p.x-bx,p.z-bz)>.001;if(!moving){n.blockedTime=(n.blockedTime||0)+dt;if(n.blockedTime>2.5){n.blockedTime=0;reward(G.population.memory(n.rid),n.goal,-.2);newGoal(n)}}else n.blockedTime=0;}
  walk(n.g,moving,t+n.speed);shelter(n.g,n.um,n.hasUm,wet,sunny&&(t+n.speed*7)%11<4);const q=Math.hypot(p.x-hero.x,p.z-hero.z);if(q<best){best=q;near=n}}
 if(near&&G.talk&&!G.car&&!G.ride){G.action={label:'Talk',run:()=>G.talk(near)}}});
G.talk=n=>{n.wait=Math.max(n.wait||0,3);n.g.rotation.y=Math.atan2(G.hero.position.x-n.g.position.x,G.hero.position.z-n.g.position.z);if(!Number.isInteger(n.rid)&&!G.population.bind(n))return;const m=G.population.memory(n.rid),ambient=m.trust<-15?'I remember what happened. Leave me alone.':m.encounters>0?'Good to see you again. '+(line('ambient',n)||pick(lines)):line('ambient',n)||pick(lines);panel(n.name,ambient,[['Chat',()=>{if(!n.met){n.met=true;G.s.rep++}G.population.remember(n.rid,'conversation',2);say(n.name+': '+(line('followup',n)||'Stay up out here.'))}],['Ask about S.A.E.',()=>say(exchange('sae.explain',{id:'player',name:'Mael',persona:'resident'},n),7)],['Get their number',()=>{if(!G.s.phone)return say('Your old phone is full. Buy a smartphone first.');if(G.s.contacts.includes(n.name))return say('You already have '+n.name+'.');G.s.contacts.push(n.name);G.population.remember(n.rid,'shared-contact',3);say(n.name+' saved in your phone.')}],['Ask for the S.A.E. technician',()=>say(exchange('sae.explain',{id:'player',name:'Mael',persona:'resident'},{id:'sae-clerk',name:'S.A.E. technician',persona:'geek',job:'electronics technician'}),7)]])};
let saeConversation=18;G.hooks.push(dt=>{if((saeConversation-=dt)>0)return;saeConversation=18+Math.random()*12;const n=npcs.find(p=>Math.hypot(p.g.position.x-PLACES.phone.x,p.g.position.z-PLACES.phone.z)<24);if(n&&Math.random()<.55)exchange('sae.explain',n,{id:'sae-clerk',name:'S.A.E. technician',persona:'geek',job:'electronics technician'})});
if(window.__city)window.__city.npcs=npcs;
G.people=[...npcs];
// A real city event changes nearby residents' GOAP goals; distant residents keep their own schedule.
// Stay out of traffic and never teleport to the target. Existing incident already belongs to dispatch.
let eventsBound=false;
function reactToIncident(e){if(!e.position||e.state!=='incident'||!['crime','npc','traffic'].includes(e.kind))return;const pos=e.position;
 for(const n of npcs){if(n.down||n.angry||n.calling||n.crew||n.squat||n.activityOverride||n.rid===e.actorId||n.cop)continue;const p=n.g.position,d=Math.hypot(pos.x-p.x,pos.z-p.z),radius=e.kind==='traffic'?12:32;if(d>radius||!G.los(p,pos)||G.population.memory(n.rid).courtAppointment)continue;
  const m=G.population.memory(n.rid);m.witnessed=(m.witnessed||0)+1;m.lastIncident={kind:e.kind,x:pos.x,z:pos.z,at:G.s.clock};
  const dx=(p.x-pos.x)/(d||1),dz=(p.z-pos.z)/(d||1),target=safePoint(p.x+dx*(e.kind==='traffic'?9:22)+(d<.2?12:0),p.z+dz*(e.kind==='traffic'?9:22));
  n.hazard={target,until:G.s.clock+30};n.wait=0;n.replanPending=true;m.lastResponse='seeking-safety';G.population.remember(n.rid,'witnessed-'+e.kind);G.events?.emit('npc-witness',{actorId:n.rid,kind:e.kind,response:'seek-safety',position:{x:p.x,z:p.z}});
 }}
G.hooks.push(()=>{if(!eventsBound&&G.events?.on){eventsBound=true;G.events.on('law-mission',reactToIncident)}});
G.residentAI={get active(){return npcs},reactToIncident};

// Offscreen residents also advance their day plans; meshes are only their current representation.
let populationHour=-1,populationSave=null;
G.hooks.push(()=>{if(!G.playing)return;const h=Math.floor(hour(G.s.clock));if(h===populationHour&&populationSave===G.s)return;populationHour=h;populationSave=G.s;
 for(const r of POP){const m=G.population.memory(r.id),active=G.population.active.has(r.id);
 if(!active){const a={rid:r.id},d=intent(a,r,{hour:h,wet:weather(G.s.clock)==='rain'},G.population);m.activity=m.courtAppointment?'court':d.kind;m.engine=d.engine;const loc=m.courtAppointment||targetPlace({rid:r.id,record:r},d.kind);m.location={x:loc.x,z:loc.z}}
 m.lastHour=h;
 }
});

let materializeClock=0;

G.hooks.push(dt=>{if(!G.playing||(materializeClock-=dt)>0)return;materializeClock=2;
 const player=(G.car?.g||G.ride?.g||G.hero).position;if(player.x>500||G.isWater?.(player.x,player.z))return;
 for(let i=npcs.length-1;i>=0;i--){const n=npcs[i];if(permanentIds.has(n.rid)||n.down||n.angry||n.calling||n.activity||n.activityOverride||n.squat||n.crew||G.population.memory(n.rid).courtAppointment)continue;
  if(n.g.position.distanceTo(player)<175)continue;const m=G.population.memory(n.rid);m.location={x:n.g.position.x,z:n.g.position.z};G.population.release(n.g);G.scene.remove(n.g);npcs.splice(i,1);const k=G.people.indexOf(n);if(k>=0)G.people.splice(k,1);}
 const dynamic=npcs.filter(n=>!permanentIds.has(n.rid)).length,local=npcs.filter(n=>n.g.position.distanceTo(player)<100).length,cap=32;if(dynamic>=cap||local>=38)return;
 const possible=POP.filter(r=>r.role==='civilian'&&r.job!=='judge'&&!G.population.active.has(r.id)).map(r=>{const m=G.population.memory(r.id),loc=m.location||r.address;return{r,d:Math.hypot(loc.x-player.x,loc.z-player.z)}}).filter(x=>x.d<145).sort((a,b)=>a.d-b.d);
 for(const {r} of possible.slice(0,Math.min(5,cap-dynamic,38-local))){const n=makeResident(r);if(!n)continue;const m=G.population.memory(r.id);if(m.location&&Math.hypot(m.location.x-player.x,m.location.z-player.z)<125&&!G.blocked(m.location.x,m.location.z,.45)&&!G.isWater?.(m.location.x,m.location.z)){const loc=m.location,sign=r.id%2?1:-1,spot=safePoint(curb(loc.x)+((r.id%3)-1)*1.2,loc.z+sign*(14+r.id%11));n.g.position.set(spot.x,0,spot.z);n.tx=n.g.position.x;n.tz=n.g.position.z;n.replanPending=true}npcs.push(n);G.people.push(n);}
});
