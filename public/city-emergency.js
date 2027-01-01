// Cardinal's bounded fictional municipal services: incidents, actual street travel,
// on-scene crews, non-graphic patient transport, fire suppression and water refill.
import * as T from './vendor/three.module.js';
import {G,PLACES,walk,move,say,save} from './city3d.js?v=322';
import {leave} from './city-cars.js?v=322';
import {fitCityProp} from './city-models.js?v=322';
import {recoveryStore,beginEpisode,finishEpisode,publicEpisode} from './city-apparent-death.js?v=322';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),copy=p=>({x:p.x,y:p.y||0,z:p.z}),valid=p=>p&&Number.isFinite(p.x+p.z),closed=m=>['completed','expired','cancelled'].includes(m.state);
const hospital=()=>PLACES.hospital.door||PLACES.hospital,localClinic=p=>G.ruralServices?.clinicFor?.(p)||null,destination=m=>m?.clinic||hospital(),destinationName=m=>m?.clinic?.name||'General Hospital',player=()=>G.hero.position,geo=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.42,.42,.24,10),fireGeo=new T.ConeGeometry(.5,1,6),mats=new Map();
const material=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.76}));return mats.get(c)};
function box(g,c,x,y,z,w,h,d,shape=geo){const m=new T.Mesh(shape,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
const emergencyActors=new T.Group();emergencyActors.name='Municipal response crews';G.scene.add(emergencyActors);
const fleet=[],activeCases=new Map(),knownTargets=new WeakMap(),fireFX=new Map();
let loaded=null,now=0,scan=0,installed=false,playerCase=null;
const store=()=>{const s=G.s.card??={};return s.emergency??={seq:0,clock:0,calls:[]}};
const all=()=>store().calls;
const originals={hospital:G.hospital,hurt:G.hurt,worldDamage:G.worldDamage};
const episodes=()=>recoveryStore(G.s);
function reportApparentDeath(){
 if(G.onlineMode||G.s.hp>0||episodes().active)return;
 const p=G.hero.position,visible=G.hero.visible!==false&&G.hero.parent===G.scene;
 const witnesses=visible?(G.people||[]).filter(n=>Number.isInteger(n.rid)&&n.g?.parent&&n.g.visible!==false&&!n.cop&&!n.down&&!n.dead&&!n.vehicle&&!n.emergencyCarried&&dist(n.g.position,p)<=14&&G.dispatch?.canSee?.(n.g.position,p,14)).sort((a,b)=>dist(a.g.position,p)-dist(b.g.position,p)).slice(0,6):[];
 const ep=beginEpisode(episodes(),{position:p,witnessIds:witnesses.map(n=>n.rid),at:G.s.clock});const rumor=publicEpisode(ep);
 if(rumor){G.dispatch?.recordPublicRumor?.(rumor);G.events?.emit?.('player-apparent-death',rumor)}
 save();
}
function restorePlayer(why,local){
 const result=originals.hospital?.(why,local);
 if(!G.onlineMode&&G.s.hp>0){const ep=finishEpisode(episodes(),G.s.clock);if(ep){G.events?.emit?.('player-recovered',{eventId:ep.eventId,position:{...ep.position},actorId:'player',publicStatus:ep.publicStatus,verifiedDeath:false,recovered:true,private:true});save()}}
 return result
}

function record(m,state,reason=''){
 if(m.state===state)return;m.state=state;m.updatedAt=now;m.reason=reason||'';const e={missionId:m.id,service:m.service,state,reason,at:now,position:m.position,unit:m.unit||null,precinct:G.police?.jurisdictionAt?.(m.position)?.precinct||'City',department:m.dispatchCounty||G.countyTerrain?.countyAt?.(m.position.x,m.position.z)?.id||'municipal'};
 (m.history??=[]).push({state,at:now,reason});m.history=m.history.slice(-15);
 G.events?.emit?.('emergency-call',e);
 G.dispatch?.publishService?.({...e,line:state==='reported'?`${m.service} dispatch: ${m.label} reported in ${e.precinct}.`:state==='travel'?`${e.unit}, responding to ${m.label}.`:state==='arrived'?`${e.unit}, on scene. Crew approaching.`:state==='transport'?`${e.unit}, patient loaded. Traveling to ${destinationName(m)}.`:state==='refill'?`${e.unit}, low water. Routing to a street hydrant.`:state==='admitted'?`${e.unit}, patient admitted to ${destinationName(m)}.`:state==='completed'?`${e.unit||m.service} reports ${reason}.`:state==='expired'||state==='deferred'?`${m.service}: call pending, ${reason.replaceAll('-',' ')}.`:''});
 save();
}
function makeCase(service,p,label,{actorId=null,severity='minor',temperature=0,assessmentOnly=false}={}){
 if(!valid(p)||G.isOutside&&!G.isOutside(p.x,p.z)||!G.isOutside&&(Math.abs(p.x)>850||Math.abs(p.z)>850))return null;
 const s=store(),same=s.calls.find(m=>!closed(m)&&m.service===service&&(actorId!=null?m.actorId===actorId:dist(p,m.position)<4));if(same){if(!assessmentOnly&&same.assessmentOnly){same.assessmentOnly=false;same.label=label;same.actorId=actorId;same.severity=severity}if(service==='Fire')same.temperature=Math.min(230,Math.max(same.temperature||0,temperature));return same}
 if(s.calls.filter(m=>!closed(m)).length>=12)return null;
 const m={id:++s.seq,service,label,position:copy(p),actorId,severity,temperature,assessmentOnly,clinic:service==='Fire'?null:localClinic(p),createdAt:now,updatedAt:now,history:[],state:'new',unit:null};s.calls.push(m);
 while(s.calls.length>60){const i=s.calls.findIndex(closed);if(i<0)break;s.calls.splice(i,1)}record(m,'reported');return m
}
function caseKind(n){return n.dead===true||n.emergencyFatal===true?'fatal':(n.hp??100)<=0?'critical':(n.hp??100)<35?'triage':'minor'}
function reportInjury(n,{severity=n?caseKind(n):'minor',source=n?.damageSource||'local emergency'}={}){
 if(!n?.g?.parent||n.emergencyCarried||n.g.visible===false||n.vehicle||!valid(n.g.position)||n.serviceCrew)return null;
 const prior=knownTargets.get(n.g);if(prior&&all().includes(prior)&&!closed(prior))return prior;
 const service=severity==='fatal'?'Coroner':'EMS',m=makeCase(service,n.g.position,severity==='fatal'?'Fatal casualty':severity==='critical'?'Unresponsive resident':'Injured resident',{actorId:Number.isInteger(n.rid)?n.rid:null,severity});
 if(!m)return null;m.source=source;knownTargets.set(n.g,m);activeCases.set(m.id,{n,oldActivity:n.activityOverride,oldSquat:n.squat});n.emergencyCase=m.id;n.angry=false;n.calling=false;n.squat=false;n.activityOverride='emergency-patient';n.down=Math.max(Number(n.down)||0,2);return m
}
function reportFire(p,temperature=125){return makeCase('Fire',p,'Vehicle or street fire',{temperature:Math.max(20,Math.min(230,Number(temperature)||125))})}
// Scene-only requests must not invent an injured NPC or ignite a fire. Existing
// verified injuries and fire calls remain the actual responders' targets.
function requestAssistance(service,p){if(!['Fire','EMS'].includes(service)||!valid(p)||dist((G.car?.g||G.ride?.g||G.hero).position,p)>5||!G.isOutside?.(p.x,p.z))return null;const current=all().find(m=>m.service===service&&!closed(m)&&dist(p,m.position)<22);if(current)return current;if(service==='EMS'){const patient=(G.people||[]).filter(n=>n.g?.parent&&n.g.visible&&!n.vehicle&&!n.serviceCrew&&(n.down>1.25||(n.hp??100)<35)&&!n.dead&&dist(n.g.position,p)<22).sort((a,b)=>dist(a.g.position,p)-dist(b.g.position,p))[0];if(patient){const m=reportInjury(patient,{source:'player-phone'});if(m)return m}}return makeCase(service,p,service==='EMS'?'Medical assistance requested':'Fire department scene check requested',{assessmentOnly:true})}
function getTarget(m){if(m.actorId==='player')return playerCase===m?G.hero:null;let data=activeCases.get(m.id);if(!data&&m.actorId!=null){const n=(G.people||[]).find(x=>x.rid===m.actorId&&x.g?.parent&&!x.dead);if(n&&(m.admission||dist(n.g.position,m.position)<20)){data={n,oldActivity:n.activityOverride,oldSquat:n.squat};activeCases.set(m.id,data);knownTargets.set(n.g,m);n.emergencyCase=m.id;n.activityOverride='emergency-patient';n.down=Math.max(2,n.down||0)}}return data?.n?.g?.parent?data.n.g:null}
function clearPatient(m,{delivered=false}={}){
 const data=activeCases.get(m.id),n=data?.n;if(n){
  n.emergencyCase=null;n.emergencyCarried=false;n.angry=false;n.squat=!!data.oldSquat;n.activityOverride=data.oldActivity==='emergency-patient'?null:data.oldActivity;n.replanPending=true;
  if(delivered&&m.severity==='fatal'){
   n.dead=true;n.g.visible=false;if(Number.isInteger(n.rid)){const mem=G.population?.memory?.(n.rid);if(mem){mem.deceased=true;mem.deceasedAt=G.s.clock||0;mem.location=copy(destination(m))}G.population?.release?.(n.g)}n.g.removeFromParent();
  }else {n.g.visible=true;n.down=delivered?0:Math.max(1,n.down||0);if(delivered){n.hp=100;G.injury?.clear?.(n);n.g.rotation.x=n.g.rotation.z=0;n.g.position.y=G.landHeight?.(n.g.position.x,n.g.position.z)||0;if(Number.isInteger(n.rid))G.population?.remember?.(n.rid,'medical-treatment',0)}}
 }
 activeCases.delete(m.id)
}
function clearRagdoll(g){const b=G.ragdoll?.bodies?.get(g);if(b){for(const l of b.limbs||[])l.j.rotation.set(0,0,0);G.ragdoll.bodies.delete(g)}}
function crewMesh(service){const color=service==='Fire'?'#ceaf52':service==='Coroner'?'#446477':'#277d80',g=G.makeH7(color,{skin:'#ad7757',pants:service==='Fire'?'#69502a':'#233441',shoe:'#16181b',hairStyle:'Tied-back dreads'});g.name=service+' crew';g.userData.emergencyCrew=true;
 const head=g.h7.head;box(head,'#d7e8e6',0,-.065,.219,.27,.14,.04);box(head,service==='Fire'?'#e7b934':service==='EMS'?'#e3efec':'#2f455c',0,.21,0,.43,.11,.42);if(service==='Fire')box(head,'#544a35',0,.15,.07,.48,.04,.52);box(g,'#e0eed5',0,1.37,.201,.28,.07,.03);g.visible=false;emergencyActors.add(g);return {g}}
function designVehicle(service,index,home){
 const isFire=service==='Fire',color=isFire?'#c73932':service==='Coroner'?'#3e5265':'#e9eeee',g=new T.Group();g.name=service+' '+index;g.position.set(home.x,G.landHeight?.(home.x,home.z)||0,home.z);G.scene.add(g);
 const primitives=new T.Group();g.add(primitives);const size=isFire?[2.55,3.1,6.5]:[2.25,2.62,5.4];box(primitives,color,0,1.2,-.55,size[0],1.8,size[2]-.8);box(primitives,color,0,1.15,size[2]/2-.77,size[0],1.6,1.6);box(primitives,'#2c4653',0,1.85,size[2]/2-.02,size[0]-.3,.58,.05);
 for(const x of [-1.12,1.12])for(const z of [-1.55,1.6]){const m=box(primitives,'#1e2529',x,.43,z,1.15,1.15,1.15,wheel);m.rotation.z=Math.PI/2}
 const flare=new T.Group();g.add(flare);const beacon=new T.MeshBasicMaterial({color:service==='Fire'?'#ffad7a':'#5dd6ff'}),alt=new T.MeshBasicMaterial({color:'#ff4050'});for(const [i,m] of [[-1,beacon],[1,alt]]){const l=new T.Mesh(geo,m);l.position.set(i*.64,size[1]+.08,.8);l.scale.set(.68,.17,.41);flare.add(l)}
 const mark=new T.Group();g.add(mark);for(const side of [-1,1]){const x=side*(size[0]/2+.03);box(mark,isFire?'#fff1a2':'#9fd6ce',x,1.45,-.9,.055,.15,2.1);if(service==='EMS'){box(mark,'#c33b47',x,1.78,-.8,.05,.5,.13);box(mark,'#c33b47',x,1.78,-.8,.05,.13,.5)}}if(isFire){for(const x of [-.28,.28])box(mark,'#d9dbe0',x,3.03,-.75,.09,.08,3.55);for(let z=-2.3;z<1;z+=.38)box(mark,'#d9dbe0',0,3.03,z,.55,.065,.06);box(mark,'#c73932',0,2.5,-1.5,2.36,.78,2.1)}
 const vehicle={g,kind:{name:service==='Fire'?'Fire engine':service==='EMS'?'Ambulance':'Coroner van'},trafficId:'service-'+service+'-'+index,service,index,home,driver:true,responding:false,parked:true,v:0,roll:0,crew:[crewMesh(service),crewMesh(service)],flare,state:'idle',case:null,path:[],capacity:100,water:100,model:null,modelAsked:false,primitives,size};
 // Real local ambulance/truck/van models are requested only when a unit is near the player.
 fleet.push(vehicle);return vehicle
}
function nearModel(v){if(v.modelAsked||dist(v.g.position,player())>100)return;v.modelAsked=true;
 // The fire engine keeps its purpose-built red ladder/tank silhouette. The
 // ambulance and coroner van use the same lazy descriptor contract as props;
 // no Promise or eager GLB clone is created by an emergency call.
 if(v.service==='Fire')return;
 const id=v.service==='EMS'?'military/ambulance-car':'city/van';
 v.model=fitCityProp(id,v.g,{size:v.size,hide:[v.primitives]});
}
function initFleet(){if(!fleet.length){const j=G.traffic?.nearest?.(hospital());if(!j)return;
 const dx=j.b.x-j.a.x,dz=j.b.z-j.a.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
 for(const [i,service] of ['EMS','EMS','Fire','Coroner'].entries()){
  const t=((i+1)/5)*d,q={x:j.a.x+ux*t-uz*3,z:j.a.z+uz*t+ux*3};const home=G.traffic.free(j.q,q,.7)?q:{x:j.a.x+ux*t,z:j.a.z+uz*t};const v=designVehicle(service,i+1,home);v.g.rotation.y=Math.atan2(dx,dz);v.county='maverick';
 }}
 // Actual depot bays are durable physical home points, independent of incidents and player location.
 for(const h of G.ruralServices?.hubs||[]){if(fleet.some(v=>v.siteId===h.depotId))continue;const entries=[['EMS',h.emsBay],['Fire',h.fireBay]];if(h.id==='birch-crossing'||h.id==='ironmesa')entries.push(['Coroner',h.coronerBay]);for(const [service,home] of entries){const v=designVehicle(service,fleet.length+1,home);v.siteId=h.depotId;v.county=h.county;v.g.name=service+' · '+h.name;v.g.rotation.y=home.yaw;}}
}
function clearCrew(v){for(const a of v.crew)a.g.visible=false;if(v.stretcher)v.stretcher.visible=false;if(v.waterSpray)v.waterSpray.visible=false}
function plan(v,dest){const p=v.g.position,q=G.traffic.nearest(dest)?.q;if(!q)return false;const localHome=dist(dest,v.home)<.1&&v.siteId&&G.traffic.free(q,v.home,.8);v.destination=copy(localHome?v.home:q);v.travelLimit=Math.max(85,dist(p,v.destination)/7+45);v.path=(G.traffic.laneRoute(p,q,{avoid:v.stuck>=5?G.traffic.parkedObstaclesNear(p,45,v):[]})||[]).slice();v.path=v.path.filter(x=>dist(x,p)>.4);v.routeRetry=0;v.parked=false;v.responding=true;if(v.path.length&&dist(v.path.at(-1),q)>2&&G.traffic.free(v.path.at(-1),q,.8))v.path.push(q);if(!v.path.length&&dist(p,q)>3&&G.traffic.free(p,q,.85))v.path.push(q);if(localHome&&dist(q,v.home)>1)v.path.push(v.home);return v.path.length||dist(p,v.destination)<5.4}
function drive(v,dt){const p=v.g.position;if(!v.destination)return false;if(dist(p,v.destination)<(v.state==='return'&&v.siteId?1.15:5.4)){v.roll=v.v=0;v.parked=true;return true}
 if(!v.path.length){if((v.routeRetry=(v.routeRetry||0)+dt)>2){v.routeRetry=0;plan(v,v.destination)}return false}
 const status=G.traffic.stepVehicle(v,v.path[0],dt,13,{emergency:!!G.sirens?.active(v),points:v.path});p.y=G.landHeight?.(p.x,p.z)||0;if(status==='arrived'){v.path.shift();v.stuck=0}else if(status==='moving')v.stuck=Math.max(0,(v.stuck||0)-dt);else if((v.stuck=(v.stuck||0)+dt)>5){v.stuck=5;plan(v,v.destination)}return false
}
function unload(v){const p=v.g.position;for(const [i,a] of v.crew.entries()){const dx=Math.cos(v.g.rotation.y)*(i?2:-2),dz=-Math.sin(v.g.rotation.y)*(i?2:-2);a.g.position.set(p.x+dx,p.y,p.z+dz);a.g.rotation.set(0,v.g.rotation.y,0);a.g.visible=true;a.walkPath=null;a.walkTo=null}}
function walkTo(a,q,dt,t,r=1.45){const p=a.g.position,d=dist(p,q);if(d<r){walk(a.g,false,t);return true}let moving;if(G.police?.moveToward)moving=G.police.moveToward(a,q.x,q.z,4.2,dt);else {const before=copy(p);move(p,(q.x-p.x)/d*Math.min(d,dt*4.2),(q.z-p.z)/d*Math.min(d,dt*4.2),.38);moving=dist(before,p)>.005}walk(a.g,!!moving,t);return dist(p,q)<r}
function stretcher(v){if(v.stretcher)return v.stretcher;const g=new T.Group();g.name=v.service==='Coroner'?'Covered transport stretcher':'Medical stretcher';box(g,'#626e71',0,.78,0,.69,.09,1.95);box(g,v.service==='Coroner'?'#4d5962':'#d6dfd8',0,.87,0,.56,.2,1.72);for(const x of [-.36,.36])for(const z of [-.6,.6])box(g,'#5a6268',x,.4,z,.09,.8,.09);g.visible=false;emergencyActors.add(g);return v.stretcher=g}
function spray(v,from,to,t){if(!v.waterSpray){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18*3),3));const points=new T.Points(geometry,new T.PointsMaterial({color:'#9deaff',size:.14,transparent:true,opacity:.85}));points.frustumCulled=false;G.scene.add(points);v.waterSpray=points}
 const a=v.waterSpray.geometry.attributes.position;for(let i=0;i<a.count;i++){const k=(i/a.count+t*1.4)%1;a.setXYZ(i,from.x+(to.x-from.x)*k+Math.sin(i*3+t*8)*.12,1.25+(to.y||0)*k+Math.sin(Math.PI*k)*1.5-k*.85,from.z+(to.z-from.z)*k+Math.cos(i*3+t*9)*.12)}a.needsUpdate=true;v.waterSpray.visible=true}
function fireVisual(m,t){let g=fireFX.get(m.id);const visible=dist(m.position,player())<130&&!closed(m)&&m.temperature>0;if(!visible){if(g)g.visible=false;return}if(!g){g=new T.Group();for(let i=0;i<5;i++)box(g,i%2?'#ffb13a':'#d84a24',Math.sin(i*2)*.48,.55,Math.cos(i*2)*.48,.5,1.2,.5,fireGeo);g.position.set(m.position.x,m.position.y||0,m.position.z);G.scene.add(g);fireFX.set(m.id,g)}g.visible=true;for(const [i,o] of g.children.entries()){const a=.45+Math.min(1.5,(m.temperature||0)/100)*(.55+.16*Math.sin(t*12+i*2));o.scale.set(.5*a,1.3*a,.5*a);o.rotation.y=t*.3+i}}
function hydrantNear(v){let best=null,d=Infinity;for(const f of G.cityFixtures?.objects?.values?.()||[]){if(f.type!=='hydrant')continue;const p=f.worldPoint?.();if(!valid(p))continue;const q=G.traffic.nearest(p)?.q;if(!q||dist(q,p)>13)continue;if(dist(v.g.position,q)<d){d=dist(v.g.position,q);best={f,p:copy(p)}}}return best}
function reboard(v){clearCrew(v);v.roll=v.v=0;v.parked=false;v.state='return';v.case=null;v.carry=false;v.wait=0;v.work=0;v.stuck=0;plan(v,v.home)}
function finish(v,m,reason){clearPatient(m,{delivered:true});record(m,'completed',reason);const fx=fireFX.get(m.id);if(fx){fx.removeFromParent();fireFX.delete(m.id)}reboard(v)}
// Admission records persist in the same save as the emergency call. The fictional
// outcome is assigned once at handoff, not rerolled by reloading a slot.
const outcomeFor=m=>{const a=Number(m.actorId)||0,k=(Math.imul(m.id+31,1103515245)^Math.imul(a+7919,2654435761))>>>0;return m.severity==='critical'&&k%20===0?'fatal':'recovered'};
function admit(v,m,target){
 const ward=G.hospitalWard;if(!ward||m.severity==='fatal')return false;
 const kind=['critical','serious'].includes(m.severity)?'serious':'triage',occupied=all().filter(c=>c.state==='admitted').map(c=>c.admission?.bed),bed=ward.nearestBed(kind,occupied);if(!bed)return false;
 const p=ward.worldBed(bed);if(!p)return false;
 // On ambulance arrival, handoff places the actual patient in the assigned bed.
 m.admission={ward:kind,bed,position:copy(p),admittedAt:now,due:now+(kind==='serious'?12:6),outcome:m.actorId==='player'?'recovered':outcomeFor(m)};
 if(m.actorId==='player'){G.cityLandmarks?.load?.('hospital');target.position.set(p.x,p.y,p.z);target.rotation.set(-Math.PI/2,0,0);target.visible=true;}
 const n=activeCases.get(m.id)?.n;
 if(n){n.emergencyCarried=true;n.activityOverride='emergency-patient';target.position.set(p.x,p.y,p.z);target.rotation.set(-Math.PI/2,0,0);target.visible=ward.visible()}
 if(G.population?.records?.[m.actorId]){const mem=G.population.memory(m.actorId);mem.emergencyCase=m.id;mem.location=copy(p);}
 record(m,'admitted','patient handed off to '+kind+' ward');reboard(v);return true
}
function tickAdmission(m){
 const a=m.admission,ward=G.hospitalWard;if(!a||!ward)return;
 if(m.actorId==='player'){
  G.cityLandmarks?.load?.('hospital');const p=ward.worldBed(a.bed);if(!p)return;
  G.hero.position.set(p.x,p.y,p.z);G.hero.rotation.set(-Math.PI/2,0,0);G.hero.visible=true;
  if(now<a.due)return;record(m,'completed','patient recovered in hospital ward');playerCase=null;delete G.s.emergencyPlayer;G.heroDown=0;G.hero.rotation.x=G.hero.rotation.z=0;restorePlayer('Emergency crew brought you to General Hospital.');save();return
 }
 let g=getTarget(m);if(!g&&Number.isInteger(m.actorId)&&G.population?.records?.[m.actorId]){
  const n=G.residentAI?.ensureExact?.(m.actorId);if(n)g=getTarget(m);
 }
 const n=activeCases.get(m.id)?.n;
 if(n&&g){const p=ward.worldBed(a.bed);if(!p)return;
  n.emergencyCase=m.id;n.emergencyCarried=true;n.activityOverride='emergency-patient';n.down=Math.max(2,n.down||0);n.angry=false;
  g.position.set(p.x,p.y,p.z);g.rotation.set(-Math.PI/2,0,0);g.visible=ward.visible();clearRagdoll(g);
 }
 // No patient object or exact identity means no invented completed treatment.
 if(!g||!n||now<a.due)return;
 const mem=G.population?.records?.[m.actorId]?G.population.memory(m.actorId):null;
 const exit=ward.discharge();g.position.set(exit.x,0,exit.z);g.rotation.set(0,0,0);g.visible=true;clearPatient(m);
 if(mem){delete mem.emergencyCase;mem.location=copy(exit);}
 if(a.outcome==='fatal'){
  G.injury?.markFatal?.(n);n.dead=true;n.emergencyFatal=true;n.hp=0;n.down=5;knownTargets.delete(g);
  const call=reportInjury(n,{severity:'fatal',source:'hospital-care'});if(call){a.coronerCase=call.id;record(m,'completed','hospital care ended; coroner called');}else{n.emergencyCase=m.id;n.emergencyCarried=true;n.activityOverride='emergency-patient';activeCases.set(m.id,{n});}
 }else{
  n.hp=100;n.down=0;n.emergencyCarried=false;n.activityOverride=null;n.pendingVenueExit=null;G.injury?.clear?.(n);n.replanPending=true;
  if(mem)G.population.remember(m.actorId,'hospital-discharge',0);record(m,'completed','patient recovered and discharged from '+a.ward+' ward');
 }
}
function assign(){let budget=1;for(const m of [...all()].sort((a,b)=>Number(b.actorId==='player')-Number(a.actorId==='player')||Number(['critical','serious'].includes(b.severity))-Number(['critical','serious'].includes(a.severity))||a.id-b.id)){if(budget<=0)break;if(closed(m)||!['reported','deferred'].includes(m.state)||m.retryAt>now)continue;const target=m.service==='Fire'?null:getTarget(m);if(m.service!=='Fire'&&!m.assessmentOnly&&!target){m.retryAt=now+8;continue}
  const region=G.countyTerrain?.countyAt?.(m.position.x,m.position.z)?.id||'maverick',available=fleet.filter(v=>v.service===m.service&&!v.case&&!v.carry&&v.g?.parent&&v.g.visible!==false&&(v.state==='idle'||v.state==='return')&&(v.service!=='Fire'||v.water>0.25*v.capacity));
  // Retry a different reachable unit rather than repeatedly selecting one
  // with a blocked route. Limit route attempts to two per assignment tick.
  const failed=m.routeFailures??={};const candidates=available.filter(v=>(failed[v.g.name]||0)<=now).sort((a,b)=>(dist(a.g.position,m.position)+(a.county===region?0:10))-(dist(b.g.position,m.position)+(b.county===region?0:10)));
  let v=null;for(const q of candidates.slice(0,2)){if(plan(q,m.position)){v=q;break}failed[q.g.name]=now+18;if(q.state==='return')plan(q,q.home);else{q.parked=true;q.responding=false;q.destination=null;q.path=[]}}
  if(!v){if(candidates.length){m.retryAt=now+4;record(m,'deferred','no reachable street')}continue}
  v.case=m;v.wait=v.stuck=v.work=0;m.unit=v.g.name;m.homeDepot=v.siteId||'general-hospital';m.dispatchCounty=v.county||'maverick';if(m.service!=='Fire'&&!Object.hasOwn(m,'clinic'))m.clinic=localClinic(m.position);
  v.state='travel';record(m,'travel');budget--
 }}
function defer(v,m,reason){m.retryAt=now+6;(m.routeFailures??={})[v.g.name]=now+30;m.unit=null;record(m,'deferred',reason);if(v.carry){const p=v.g.position,target=getTarget(m);if(target){target.position.set(p.x,p.y,p.z);target.visible=true;if(m.actorId!=='player'){const n=activeCases.get(m.id)?.n;if(n)n.emergencyCarried=false}}m.position=copy(p)}reboard(v)}
function process(v,dt,t){nearModel(v);v.flare.visible=v.state!=='idle'&&v.state!=='return'&&Math.sin(t*14+v.index)>-.15;
 if(v.state==='idle')return;if(v.state==='return'){if(drive(v,dt)){v.state='idle';v.parked=true;v.responding=false;v.case=null;v.wait=v.stuck=0}else if((v.wait+=dt)>(v.siteId?v.travelLimit:45)){if(v.siteId){v.wait=0;plan(v,v.home)}else{v.state='idle';v.parked=true;v.responding=false;v.case=null;v.wait=v.stuck=0}}return}
 const m=v.case;if(!m||closed(m)){reboard(v);return}const target=getTarget(m);
 if(m.service!=='Fire'&&!m.assessmentOnly&&!target){defer(v,m,'patient no longer visible');return}
 if(v.state==='travel'){
  if(target&&dist(target.position,m.position)>8&&now-(m.lastReroute||0)>3){m.position=copy(target.position);m.lastReroute=now;plan(v,m.position)}
  if(drive(v,dt)){v.state='approach';v.wait=0;unload(v);record(m,'arrived')}else if((v.wait+=dt)>(v.travelLimit||85))defer(v,m,'route blocked');return;
 }
 if(v.state==='approach'||v.state==='treat'){
  const q=target?target.position:m.position,done=v.crew.map((a,i)=>walkTo(a,{x:q.x+(i?.65:-.65),z:q.z},dt,t,1.55)).every(Boolean);
  if(!done){if((v.wait+=dt)>30)defer(v,m,'crew could not reach scene');return}v.wait=0;
  if(m.assessmentOnly){v.state='treat';v.work=(v.work||0)+dt;if(v.work>=2){v.work=0;finish(v,m,'crew checked requested assistance scene')}return}if(m.service==='Fire'){v.state='spray';return}v.state='treat';v.work=(v.work||0)+dt;for(const a of v.crew){a.g.rotation.y=Math.atan2(q.x-a.g.position.x,q.z-a.g.position.z);a.g.arms[0].rotation.x=-.8;a.g.arms[1].rotation.x=-.8}
  if(v.work<3.0)return;v.work=0;
  if(m.severity==='minor'){finish(v,m,'resident assessed and assisted on scene');return}
  clearRagdoll(target);target.visible=false;if(m.actorId!=='player'){const n=activeCases.get(m.id)?.n;if(n)n.emergencyCarried=true}v.carry=true;v.state='carry';v.wait=0;const st=stretcher(v);st.position.copy(q);st.position.y=q.y||0;st.visible=true;return
 }
 if(v.state==='carry'){
  const p=v.g.position,behind={x:p.x-Math.sin(v.g.rotation.y)*3,z:p.z-Math.cos(v.g.rotation.y)*3},done=v.crew.map((a,i)=>walkTo(a,{x:behind.x+(i?.65:-.65),z:behind.z},dt,t,1.2)).every(Boolean);
  const st=stretcher(v);st.position.copy(v.crew[0].g.position).lerp(v.crew[1].g.position,.5);st.rotation.y=v.crew[0].g.rotation.y;target.position.copy(st.position);target.visible=false;
  if(!done){if((v.wait+=dt)>30)defer(v,m,'stretcher route blocked');return}clearCrew(v);v.state='transport';v.wait=0;record(m,'transport');plan(v,destination(m));return
 }
 if(v.state==='transport'){
  target.position.copy(v.g.position);target.visible=false;
  if(drive(v,dt)){target.position.copy(v.g.position);if(m.clinic){const q=m.clinic;target.position.set(q.x,G.landHeight?.(q.x,q.z)||0,q.z);target.visible=true;if(m.actorId==='player'){record(m,'completed','patient delivered to '+q.name);playerCase=null;delete G.s.emergencyPlayer;G.heroDown=0;G.hero.rotation.x=G.hero.rotation.z=0;reboard(v);restorePlayer('Emergency crew brought you to '+q.name+'.',q);save()}else finish(v,m,'patient handed off at '+q.name);return}if(m.actorId==='player'&&!G.hospitalWard){record(m,'completed','patient delivered to General Hospital');playerCase=null;delete G.s.emergencyPlayer;G.heroDown=0;G.hero.rotation.x=G.hero.rotation.z=0;G.hero.visible=true;reboard(v);restorePlayer('Emergency crew brought you to General Hospital.');save()}else if(m.severity==='fatal')finish(v,m,'coroner delivered covered casualty to hospital receiving');else if(G.hospitalWard){if(!admit(v,m,target)){v.wait=0;return}}else finish(v,m,'patient delivered to General Hospital')}else if((v.wait+=dt)>Math.max(90,v.travelLimit||0))defer(v,m,'hospital route blocked');return
 }
 if(v.state==='spray'){
  const a=v.crew[0],p=m.position;if(v.water<=.01){if(v.waterSpray)v.waterSpray.visible=false;const h=hydrantNear(v);if(!h){defer(v,m,'no reachable hydrant');return}v.hydrant=h;clearCrew(v);v.state='refill-drive';v.wait=0;record(m,'refill');plan(v,h.p);return}
  spray(v,a.g.position,p,t);a.g.arms[1].rotation.x=-1.2;const amount=Math.min(v.water,14*dt);v.water-=amount;m.temperature=Math.max(0,m.temperature-amount);if(m.temperature<=0)finish(v,m,'fire extinguished with tank water');return
 }
 if(v.state==='refill-drive'){if(drive(v,dt)){unload(v);v.state='refill-crew';v.wait=0;v.refillLeft=0}else if((v.wait+=dt)>55)defer(v,m,'hydrant route blocked');return}
 if(v.state==='refill-crew'){
  const a=v.crew[0],h=v.hydrant;if(!h||!walkTo(a,h.p,dt,t,1.25)){if((v.wait+=dt)>18)defer(v,m,'hydrant not reachable on foot');return}
  if(v.refillLeft<=0){const result=h.f.use?.(a.g,'service');if(!result){if((v.wait+=dt)>10)defer(v,m,'hydrant unavailable');return}v.refillLeft=3;v.wait=0}
  v.water=Math.min(v.capacity,v.water+v.capacity*dt/3);v.refillLeft-=dt;if(v.water>=v.capacity-.01){v.water=v.capacity;clearCrew(v);v.state='travel';v.wait=0;record(m,'travel','tank refilled');plan(v,m.position)}return
 }
}
const overlay=document.createElement('div');overlay.id='cityEmergencyOverlay';overlay.hidden=true;overlay.style.cssText='position:fixed;top:17%;left:50%;width:min(90vw,440px);transform:translateX(-50%);z-index:17;background:#080f18e6;border:1px solid #a83a4c;border-radius:12px;padding:10px 16px;color:#fff;text-align:center;pointer-events:none';document.body.append(overlay);
const previousPlayer=()=>G.s.emergencyPlayer;
function ensurePlayer(why){if(loaded!==store())sync();if(playerCase&&!closed(playerCase)&&all().includes(playerCase))return playerCase;
 const at=(G.car?.g||G.ride?.g||G.hero).position.clone(),wasAircraft=!!G.aircraft?.active,clinic=localClinic(at);if(G.aircraft?.active)G.aircraft.forceExit?.({silent:true});if(G.car)leave(true);if(G.ride)G.leaveRide?.();reportApparentDeath();
 // Existing hospital recovery remains a safe fallback for unreachable water or interiors,
 // but the destination is chosen using the actual incident position, even on a flight.
 if(wasAircraft||Math.abs(at.y-(G.landHeight?.(at.x,at.z)||0))>1.5||G.isWater?.(at.x,at.z)||G.interiorContext?.(at)){return restorePlayer(why,clinic)}
 const m=makeCase('EMS',G.hero.position,'Unresponsive patient · identity unconfirmed',{actorId:'player',severity:'serious'});if(!m)return restorePlayer(why,clinic);m.clinic=clinic;
 playerCase=m;G.s.emergencyPlayer={id:m.id,why,at:now};G.s.hp=0;G.heroDown=2;G.resetMovement?.();G.ragdoll?.launch?.(G.hero,{speed:2,seconds:2});G.hero.visible=true;overlay.hidden=false;overlay.textContent='WASTED · Emergency services called';save();return m
}
G.hospital=why=>ensurePlayer(why||'You were knocked out.');
G.hurt=(n,dmg,car,context)=>{const result=originals.hurt?.(n,dmg,car,context);if(n?.down>1.25&&n.g?.parent&&dist(n.g.position,player())<125)reportInjury(n);return result};
G.worldDamage=(n,dmg,source,context)=>{const result=originals.worldDamage?.(n,dmg,source,context);if(n?.down>1.25&&n.g?.parent&&dist(n.g.position,player())<125)reportInjury(n,{source});return result};
function onExplosion(e){if(!valid(e.position))return;reportFire(e.position,145);for(const n of G.people||[]){if(!n.g?.parent||!n.down||n.g.visible===false||dist(n.g.position,e.position)>8||n.vehicle)continue;
 // City game rule: close-blast critical casualty can require coroner recovery;
 // ordinary knockouts elsewhere remain recoverable medical cases.
 if((n.hp??100)<=0&&dist(n.g.position,e.position)<2.5){G.injury?.markFatal?.(n);n.emergencyFatal=true;if(n.emergencyCase){const prior=all().find(m=>m.id===n.emergencyCase);if(prior&&!closed(prior)){prior.severity='fatal';prior.service='Coroner';prior.label='Fatal casualty';for(const v of fleet)if(v.case===prior)reboard(v);prior.unit=null;prior.state='reviewed';record(prior,'reported','severity reviewed');continue}}}
 reportInjury(n,{source:'explosion'})
 }}
function sync(){const s=store();if(loaded===s)return;if(loaded){for(const v of fleet){clearCrew(v);v.case=null;v.stuck=v.wait=v.work=0;v.state='idle';v.water=v.capacity;v.parked=true;v.responding=false;v.g.position.set(v.home.x,G.landHeight?.(v.home.x,v.home.z)||0,v.home.z)}for(const fx of fireFX.values())fx.removeFromParent();fireFX.clear();activeCases.clear();playerCase=null}
 loaded=s;now=s.clock||0;for(const m of all())if(!closed(m)){if(m.state!=='admitted'||!m.admission){m.state='reported';m.unit=null;if(m.service!=='Fire')m.clinic=localClinic(m.position);}if(m.actorId==='player'&&previousPlayer()?.id===m.id){playerCase=m;G.s.hp=0;G.heroDown=2}}
}
function tick(dt,t){if(!G.playing||!G.traffic?.nearest)return;sync();now+=dt;store().clock=now;initFleet();
 if(!installed&&G.events?.on){installed=true;G.events.on('world-explosion',onExplosion)}
 if((scan-=dt)<=0){scan=.45;for(const n of G.people||[]){if(n.emergencyCase||n.serviceCrew||n.vehicle||!n.g?.parent||n.g.visible===false||dist(n.g.position,player())>125)continue;if(n.dead===true||n.emergencyFatal===true||n.down>1.25&&(n.damageSource||n.hp<=0))reportInjury(n)}}
 for(const m of all())if(!closed(m)){
  if(m.state==='admitted'){tickAdmission(m);continue}
  if(m.service==='Fire'&&!m.assessmentOnly)fireVisual(m,t);else if(m.actorId!=='player'&&!m.assessmentOnly){
   const g=getTarget(m),n=activeCases.get(m.id)?.n;if(n&&g){n.down=Math.max(2,Number(n.down)||0);n.activityOverride='emergency-patient';if(n.emergencyCarried){clearRagdoll(g);g.visible=false}else m.position=copy(g.position)}
  }
  if(now-m.createdAt>230&&!fleet.some(v=>v.case===m&&v.state==='transport')&&m.actorId!=='player'&&m.severity!=='fatal'){
   record(m,'expired','response not reached');clearPatient(m);const fx=fireFX.get(m.id);if(fx){fx.removeFromParent();fireFX.delete(m.id)}
  }}
 assign();for(const v of fleet)process(v,dt,t);
 if(playerCase&&!closed(playerCase)){G.s.hp=0;G.heroDown=Math.max(G.heroDown||0,1);G.resetMovement?.();const v=fleet.find(v=>v.case===playerCase);if(playerCase.state==='admitted'){G.hero.visible=true}else if(v?.carry){clearRagdoll(G.hero);G.hero.visible=false}else if(now-playerCase.createdAt>2.7){G.hero.rotation.x=-Math.PI/2;G.hero.position.y=(G.landHeight?.(G.hero.position.x,G.hero.position.z)||0)+.24}
  const text='WASTED · '+(playerCase.state==='admitted'?'Receiving care · '+destinationName(playerCase)+'':v?.state==='transport'?'Ambulance en route to hospital':v?.state==='carry'?'Crew loading you':v?.state==='treat'?'Medics are assisting':v?'Ambulance responding':'Waiting for EMS');if(overlay.textContent!==text)overlay.textContent=text;overlay.hidden=false;
  if(playerCase.state!=='admitted'&&now-playerCase.createdAt>110){const m=playerCase;if(v)reboard(v);record(m,'expired','ambulance could not reach patient');playerCase=null;delete G.s.emergencyPlayer;G.hero.visible=true;G.hero.rotation.x=G.hero.rotation.z=0;G.heroDown=0;restorePlayer('Emergency recovery · ambulance route unavailable.',m.clinic??localClinic(m.position));save()}
 }else overlay.hidden=true;
}
G.hooks.push(tick);
G.emergencyServices={get recoveryEpisodes(){return episodes().episodes},vehicles:fleet,get calls(){return all()},get playerWaiting(){return !!playerCase},reportInjury,reportFire,requestAssistance,tick};
