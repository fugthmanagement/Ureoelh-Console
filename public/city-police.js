// Maverick City: finite patrol roster. Officers move from their existing posts, not from thin air.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,say,panel} from './city3d.js?v=323';
import {cops} from './city-cars.js?v=323';
import {SERVICE_HUBS} from './city-county-towns-core.js?v=323';
import {countyAt,COUNTY_POINTS} from './city-county-terrain-core.js?v=323';
import {pedestrianGraph,sidewalkRoute,clearWalk} from './city-population-brain.js?v=323';
const unit=new T.BoxGeometry(1,1,1),cap=new T.MeshStandardMaterial({color:'#10162e'});
const officers=[],patrols=[],squad=[];let warrantNotice=-Infinity;
const departments=Object.freeze([{id:'west',name:'Maverick West District Police',precincts:['Maple Heights','Foundry Quarter','Westwood','Cypress Park','Sunset Acres','Westhaven','Pinewood Reserve','Seabreeze Beach']},{id:'central',name:'Maverick Central District Police',precincts:['Yards','Westgate','Downtown','Strip','Northgate Commons','Grand Market']},{id:'east',name:'East District Police',precincts:['Projects','Suburbs','Northeast Lakeside','North Ridge','Marina Beach']},{id:'verdant',name:'Verdant County Sheriff',precincts:['Birch Crossing','Mossvale','Lake Aster Overlook','Reedmere Landing','Lantern Key']},{id:'ashen',name:'Ashen County Sheriff',precincts:['Ironmesa','Sunvault Outpost','Redridge Pass']}]);
function jurisdictionAt(p){const county=countyAt(p.x,p.z);if(county?.id==='verdant'||county?.id==='ashen'){const points=COUNTY_POINTS.filter(q=>q.county===county.id),nearest=points.sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];return {department:county.id,precinct:p.z>252&&county.id==='verdant'?'Lantern Key':nearest?.name||county.name,name:departments.find(d=>d.id===county.id).name}}const department=p.x<-154?'west':p.x>166?'east':'central',precinct=department==='west'?(p.x<-220?(p.z<-22?'Maple Heights':'Foundry Quarter'):'Westwood'):department==='east'?(p.z<-10?'Projects':'Suburbs'):(p.z<-66?'Yards':p.x>66?'Strip':p.x<-66?'Westgate':'Downtown');
 const expanded=p.z<-166?(department==='west'?(p.x<-400?(p.z<-400?'Pinewood Reserve':p.z<-260?'Westhaven':'Sunset Acres'):'Cypress Park'):department==='east'?(p.z<-420?'North Ridge':'Northeast Lakeside'):(p.z<-300?'Northgate Commons':'Grand Market')):p.z>120&&p.x<-342?'Seabreeze Beach':p.z>120&&p.x>286?'Marina Beach':null;
 return {department,precinct:expanded||precinct,name:departments.find(d=>d.id===department).name};}
function officerPanel(o,mission){const j=jurisdictionAt(o.home||o.g.position),w=G.court?.cases.find(c=>c.actorId==='player'&&c.status==='warrant');
 if(tierFor(mission)>=5)return panel('Civic Intelligence Service','Federal game response active.',[['Close',()=>{}]]);
 if(mission?.kind==='crime'&&mission.actorId==='player'&&mission.identified&&G.dispatch?.hasContact?.(o,mission))return panel(j.name+' · '+j.precinct,'Officer: Stop and identify yourself. '+mission.charge,[['Surrender peacefully',()=>{G.handsUp=true;say('You put your hands up.',2)}],['Ask why you are being stopped',()=>say('Officer: '+mission.charge,4)],['Leave',()=>{}]]);
 if(w)return panel(j.name+' · '+j.precinct,'Officer: There is an active court warrant on your record.',[['Surrender for the warrant',()=>G.busted?.('Taken in on a court warrant.',{type:'warrant',charge:w.charge,department:j.department,precinct:j.precinct,caseId:w.id})],['Ask about the hearing',()=>G.court?.openCase(w.id)],['Leave',()=>G.crime?.(2,'Outstanding court warrant.',false)]]);
 panel(j.name+' · '+j.precinct,'Officer '+o.name+': Need anything?'+(G.carryPermit?.visible?.()?' I see your game equipment; you can show your fictional carry permit if you want.':''),[['Check my record',()=>G.records?.()],['Show game equipment permit',()=>G.carryPermit?.show()],['Ask about the precinct',()=>say(j.name+' serves '+j.precinct+'. Other counties handle their own calls.',4)],['Leave',()=>{}]]);}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),me=()=> (G.car?.g||G.ride?.g||G.hero).position;
function officer(id,x,z){const g=person('#1b2a55');g.position.set(x,G.landHeight?.(x,z)||0,z);const hat=new T.Mesh(unit,cap);hat.scale.set(.46,.16,.52);hat.position.set(0,2.28,.05);hat.name='Patrol cap';g.add(hat);
 const record=G.population?.claim?.(g,{role:'police',preferredId:id,key:'officer-'+id});g.userData.policeId=id;const j=jurisdictionAt({x,z});
 return {g,rid:record?.id??id,record,name:record?.name||'Officer '+id,cop:true,hp:70,cool:0,down:0,home:{x,z},department:j.department,precinct:j.precinct,state:'patrol',tier:1,goal:null};}
function init(){// 11 cruiser driver IDs are allocated separately in city-cars; 39 foot/off-duty identities complete 50.
 const posts=[[-66,-66],[22,22],[66,-22],[-110,66],[110,66],[198,-66],[242,22],[198,110],[22,-110],[-286,-66],[-242,22],[-198,110],[-506,-154],[-462,-330],[-462,-462],[-154,-374],[22,-374],[22,-198],[242,-330],[330,-462],[-374,132],[352,132],[-850,-110],[-1270,-110],[-1450,66],[-374,-1060],[154,-1060],[-374,-1420],[-1180,421],...SERVICE_HUBS.map(h=>[h.station.x,h.station.z+12.5])];
 for(let id=111;id<150;id++){const [x,z]=posts[(id-111)%posts.length],o=officer(id,x+((id-111)/posts.length|0)*1.5,z);
  patrols.push({x,z,men:[o],t:id%12});if(id>=127){o.g.visible=false;o.state='reserve'}officers.push(o);}
}
let walkNet=null,walkSource=null;
function graph(){const net=G.roadNetwork;if(net!==walkSource||!walkNet){walkSource=net;walkNet=pedestrianGraph(net?.xs||[-154,-110,-66,-22,22,66,110,154],net?.zs||[-154,-110,-66,-22,22,66,110,154],(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z),net)}return walkNet}
const toward=(o,x,z,speed,dt)=>{const p=o.g.position,target={x,z};if(dist(p,target)<.4)return false;
 let dest=target;const mission=G.dispatch?.missionFor?.(o);if(mission&&Math.abs((o.g.position.y||0)-(mission.position?.y||0))<1.45){
  const landmark=[...(G.cityLandmarks?.registry?.values()||[])].find(e=>e.loaded&&e.room&&Math.abs(target.x-e.room.x)<e.room.w&&Math.abs(target.z-e.room.z)<e.room.d&&Math.hypot(p.x-e.room.x,p.z-e.room.front)<2&& !e.room.open);
  if(landmark)G.cityLandmarks.openFor(landmark.id,o.g,1.7);
  const room=[...(G.buildingInteriors?.rooms?.values()||[])].find(m=>Math.abs(target.x-m.x)<m.w&&Math.abs(target.z-m.z)<m.d&&Math.hypot(p.x-m.x,p.z-m.z-m.d)<2&&!m.open);
  if(room){const b=G.buildings.find(x=>x.id===room.id);if(b)G.habitat?.doorMotion?.(o.g,b,room,1.7)}
 }if(G.isWater?.(x,z)){const shore=G.shorePoint?.(x,z);if(shore){x=target.x=shore.x;z=target.z=shore.z;dest=target}else return false}const obstacle=(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z);o.walkProbeAge=(o.walkProbeAge||0)-dt;if(!o.walkProbe||dist(o.walkProbe,target)>2||o.walkProbeAge<=0){o.walkProbe={...target};o.walkProbeAge=.6;o.walkDirect=G.los(p,dest)&&clearWalk(p,dest,obstacle,1)}
 if(!o.walkDirect&&p.x<500&&x<500){o.routeWait=Math.max(0,(o.routeWait||0)-dt);if(!o.walkTo||dist(o.walkTo,target)>7||!o.walkPath?.length&&o.routeWait<=0){o.walkTo={x,z};o.walkPath=sidewalkRoute(p,target,graph(),(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z));o.routeWait=3}while(o.walkPath?.length&&dist(p,o.walkPath[0])<.8)o.walkPath.shift();if(!o.walkPath?.length)return false;dest=o.walkPath[0]}
 else{o.walkPath=null;o.walkTo=null}
 const dx=dest.x-p.x,dz=dest.z-p.z,d=Math.hypot(dx,dz);if(d<.1)return false;if(G.traffic?.canCross&&!G.traffic.canCross(p,dest,{actor:o}))return false;const v=Math.min(d,speed*dt),bx=p.x,bz=p.z;move(p,dx/d*v,dz/d*v);o.g.rotation.y=Math.atan2(dx,dz);return Math.hypot(p.x-bx,p.z-bz)>.01};
function visible(o,p,r){return !o.down&&o.g.visible&&(G.dispatch?.canSee?.(o.g.position,p,r)??(dist(o.g.position,p)<r&&G.los(o.g.position,p)))}
function offerFootContact(o){if(!o?.g?.parent||o.down||G.car||G.ride||G.policeAction||!visible(o,me(),3.2))return false;G.policeAction={label:'Speak to officer',run:()=>{const p=o.g.position,h=G.hero.position;o.g.rotation.y=Math.atan2(h.x-p.x,h.z-p.z);G.hero.rotation.y=Math.atan2(p.x-h.x,p.z-h.z);officerPanel(o,G.dispatch?.missionFor?.(o)||null)}};return true}
function publicRoute(o){const home=o.home,pts=[];for(const sx of [-1,1])for(const sz of [-1,1])for(const d of [7,13]){
 const q={x:home.x+sx*7,z:home.z+sz*d};if(!G.blocked(q.x,q.z,.55)&&!G.isWater?.(q.x,q.z))pts.push(q)
 }return pts
}
const tierFor=m=>m?.kind==='crime'&&m.identified?Math.min(5,Math.max(1,m.responseTier||m.stars||1)):1;
const agencyFor=m=>tierFor(m)>=5?'Civic Intelligence Service':tierFor(m)===4?'County SWAT':'Patrol';
function dressFor(actor,m){const tier=tierFor(m),g=actor?.g||actor?.driver;if(!g)return;const prior=g.userData?.lawTier??1;if(prior===tier)return;g.userData.lawTier=tier;const color=tier>=5?'#131519':tier===4?'#35404a':null;for(const part of [g.getObjectByName('H7 torso'),g.getObjectByName('H7 hips'),...g.arms?.flatMap(a=>a.children.filter(n=>/upper arm/.test(n.name)))||[],...g.legs?.flatMap(a=>a.children.filter(n=>/upper leg/.test(n.name)))||[]])if(part?.material?.color){part.userData.patrolMaterial??=part.material;if(color){if(part.material===part.userData.patrolMaterial)part.material=part.material.clone();part.material.color.set(color)}else if(part.material!==part.userData.patrolMaterial){part.material.dispose();part.material=part.userData.patrolMaterial}}
 let suit=g.getObjectByName('Fictional federal suit details');if(tier>=5&&!suit){suit=new T.Group();suit.name='Fictional federal suit details';const white=new T.MeshStandardMaterial({color:'#e9e8e0',roughness:.8}),dark=new T.MeshStandardMaterial({color:'#0b0b0d',roughness:.85});for(const [m,x,y,w,h] of [[white,0,1.52,.16,.25],[dark,0,1.47,.055,.24],[dark,-.135,1.49,.11,.27],[dark,.135,1.49,.11,.27]]){const detail=new T.Mesh(unit,m);detail.position.set(x,y,.19);detail.scale.set(w,h,.025);suit.add(detail)}g.add(suit)}if(suit)suit.visible=tier>=5;const hat=g.getObjectByName('Patrol cap');if(hat)hat.visible=tier<5;
 if(actor.tier!=null)actor.tier=tier;
}
function response(o,p,dt,t,m){
 dressFor(o,m);const interview=G.dispatch?.isInterview?.(o,m),pursuit=!interview&&m.kind==='crime'&&m.actorId==='player'&&m.identified&&G.wanted>0&&G.dispatch?.hasContact?.(o,m);
 const dangerous=pursuit&&(G.lethal?.()||tierFor(m)>=5);if(G.cover?.npcStep(o,dt,t,dangerous)){o.state='covering';return}
 const moving=dist(o.g.position,p)>(pursuit?1.8:m.npcCustody?1.6:3.5)&&toward(o,p.x,p.z,pursuit?7.5:4.3,dt);walk(o.g,!!moving,t*(pursuit?1.7:1));
 o.state=interview?'interviewing':pursuit?'pursuit':m.search?'searching':'responding';
 if(pursuit&&tierFor(m)<5&&visible(o,me(),8)&&!G.car&&!G.ride){const a=dist(o.g.position,me());if(a<5){o.g.rotation.y=Math.atan2(me().x-o.g.position.x,me().z-o.g.position.z);G.policeAction={label:'Speak to officer',run:()=>officerPanel(o,m)}}if(a<2.8)G.held=true}

 if(!pursuit||moving||(!G.lethal?.()&&tierFor(m)<5)||!visible(o,me(),5))return;
 const beat=G.cover?.ready(o,me(),dt);if(beat?.fire){G.cityAudio?.sfx('gun','Pistol',o.g.position);if(beat.hit&&!G.cover.blockedByCover(o.g.position,me())){if(G.injury?.damagePlayer)G.injury.damagePlayer(5,{source:'npc',actorId:o.rid,region:'core'});else{G.s.hp=Math.max(0,(G.s.hp??100)-5);if(G.s.hp<=0)G.hospital?.('You were injured.')}}}
}
G.hooks.push((dt,t)=>{if(!officers.length)init();const p=me();
 const hour=(16+(G.s.clock||0)/40)%24;
 squad.length=0;
 for(const o of officers){const start=o.record?.shiftStart??0,end=o.record?.shiftEnd??24;const onShift=start<end?hour>=start&&hour<end:hour>=start||hour<end;
 const mission=G.dispatch?.missionFor(o);
 if(!mission){G.cover?.npcStep(o,0,t,false);dressFor(o,null);o.state=onShift?'patrol':'reserve';o.g.visible=onShift;}
 if(o.dead||o.hp<=0)continue;
 if(o.down>0){o.down=Math.max(0,o.down-dt);if(!o.down){o.g.rotation.x=o.g.rotation.z=0;o.g.position.y=G.landHeight?.(o.g.position.x,o.g.position.z)||0}continue}
 if(o.state==='reserve')continue;
 if(mission){if(mission.kind==='crime'&&mission.actorId==='player'&&mission.identified&&!G.dispatch?.isInterview?.(o,mission))squad.push(o);const target=G.dispatch.targetFor(o);if(target)response(o,target,dt,t,mission);continue}
 const warrant=G.court?.cases.find(c=>c.actorId==='player'&&c.status==='warrant');offerFootContact(o);
 if(warrant&&!G.wanted&&!G.car&&!G.ride&&visible(o,p,4)&&(G.s.clock||0)-warrantNotice>40&&document.getElementById('panel').hidden){warrantNotice=G.s.clock||0;say('Officer: An unresolved court warrant is on record. Attend your hearing.',4);G.events?.emit('court-warrant-contact',{caseId:warrant.id,officerId:o.rid});}

 o.publicRoute??=publicRoute(o);if(o.publicRoute.length){o.publicIndex??=o.rid%o.publicRoute.length;o.publicAge=(o.publicAge||0)+dt;let q=o.publicRoute[o.publicIndex];if(dist(o.g.position,q)<.8||o.publicAge>23){o.publicIndex=(o.publicIndex+1)%o.publicRoute.length;o.publicAge=0;q=o.publicRoute[o.publicIndex]}const moving=toward(o,q.x,q.z,1.4,dt);walk(o.g,!!moving,t)}else walk(o.g,false,t);
 }
});
function interactCruiser(k){
 const p=me(),q=k?.g?.position;if(!k||!cops.includes(k)||!q||G.car||G.ride||!k.g.visible||k.dead||k.sinking||k.sunk||dist(p,q)>4.5)return say('Move closer to the cruiser.',2);
 const j=jurisdictionAt(k.home||q),mission=G.dispatch?.missionFor?.(k),id=k.trafficId?.split('-').at(-1),name=k.driverRecord?.name||k.footAgent?.name||'Patrol officer';
 const status=mission?'Responding to a call':k.out?'Officer out of vehicle':'On patrol';
 const choices=[];if(!k.out&&!mission){k.contactHold=10;choices.push(['Speak to '+name,()=>{if(dist(me(),k.g.position)>5)return say('The cruiser has moved on.',2);if(G.dispatch?.missionFor?.(k))return say('Officer: I have a call to answer.',2);k.contactHold=8;officerPanel({g:k.driver||k.g,home:k.home,name},null)}])}
 if(k.out&&k.footAgent&&!k.footAgent.down&&dist(p,k.footAgent.g.position)<4.5)choices.push(['Speak to officer',()=>officerPanel(k.footAgent,G.dispatch?.missionFor?.(k)||null)]);
 choices.push(['Close',()=>{}]);return panel('Police cruiser · Unit '+(id??'?'),j.name+' · '+j.precinct+' · '+status+' · '+Math.round(k.hp??100)+'% condition. Assigned officer: '+name+(mission?' · Crew is busy.':''),choices);
}
G.police={departments,jurisdictionAt,tierFor,agencyFor,dressFor,interactCruiser,footResponse:response,moveToward:toward,offerFootContact,get cruisers(){return cops},get squad(){return squad},get patrols(){return patrols},get roster(){return officers},incident:e=>G.dispatch?.onTraffic(e)};
const vh=document.createElement('div');vh.style.cssText='position:fixed;right:12px;top:132px;width:118px;height:8px;border:2px solid #000a;background:#0008;z-index:6;pointer-events:none';vh.innerHTML='<i style="display:block;height:100%"></i>';vh.hidden=true;document.body.append(vh);
G.hooks.push(()=>{const c=G.car;vh.hidden=!c||!G.playing;if(c){const h=Math.max(0,c.hp??100),i=vh.firstChild;i.style.width=h+'%';i.style.background=h>60?'#3ee07a':h>30?'#ffc23c':'#ff3c4c'}});
