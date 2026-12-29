// Maverick City: finite patrol roster. Officers move from their existing posts, not from thin air.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,say,panel} from './city3d.js?v=23';
import {cops} from './city-cars.js?v=25';
import {pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=2';
const unit=new T.BoxGeometry(1,1,1),cap=new T.MeshStandardMaterial({color:'#10162e'});
const officers=[],patrols=[],squad=[];let warrantNotice=-Infinity;
const departments=Object.freeze([{id:'west',name:'West County Sheriff',precincts:['Maple Heights','Foundry Quarter','Westwood']},{id:'central',name:'Maverick City Police',precincts:['Yards','Westgate','Downtown','Strip']},{id:'east',name:'East County Police',precincts:['Projects','Suburbs']}]);
function jurisdictionAt(p){const department=p.x<-154?'west':p.x>166?'east':'central',precinct=department==='west'?(p.x<-220?(p.z<-22?'Maple Heights':'Foundry Quarter'):'Westwood'):department==='east'?(p.z<-10?'Projects':'Suburbs'):(p.z<-66?'Yards':p.x>66?'Strip':p.x<-66?'Westgate':'Downtown');
 return {department,precinct,name:departments.find(d=>d.id===department).name};}
function officerPanel(o,mission){const j=jurisdictionAt(o.home||o.g.position),w=G.court?.cases.find(c=>c.actorId==='player'&&c.status==='warrant');
 if(mission?.kind==='crime'&&mission.actorId==='player'&&mission.identified)return panel(j.name+' · '+j.precinct,'Officer: Stop and identify yourself. '+mission.charge,[['Surrender peacefully',()=>{G.handsUp=true;say('You put your hands up.',2)}],['Ask why you are being stopped',()=>say('Officer: '+mission.charge,4)],['Leave',()=>{}]]);
 if(w)return panel(j.name+' · '+j.precinct,'Officer: There is an active court warrant on your record.',[['Surrender for the warrant',()=>G.busted?.('Taken in on a court warrant.',{type:'warrant',charge:w.charge,department:j.department,precinct:j.precinct,caseId:w.id})],['Ask about the hearing',()=>G.court?.openCase(w.id)],['Leave',()=>G.crime?.(2,'Outstanding court warrant.',false)]]);
 panel(j.name+' · '+j.precinct,'Officer '+o.name+': Need anything?',[['Check my record',()=>G.records?.()],['Ask about the precinct',()=>say(j.name+' serves '+j.precinct+'. Other counties handle their own calls.',4)],['Leave',()=>{}]]);}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),me=()=> (G.car?.g||G.ride?.g||G.hero).position;
function officer(id,x,z){const g=person('#1b2a55');g.position.set(x,0,z);const hat=new T.Mesh(unit,cap);hat.scale.set(.46,.16,.52);hat.position.set(0,2.28,.05);g.add(hat);
 const record=G.population?.claim?.(g,{role:'police',preferredId:id,key:'officer-'+id});g.userData.policeId=id;const j=jurisdictionAt({x,z});
 return {g,rid:record?.id??id,record,name:record?.name||'Officer '+id,cop:true,hp:70,cool:0,down:0,home:{x,z},department:j.department,precinct:j.precinct,state:'patrol',tier:1,goal:null};}
function init(){// 9 cruiser driver IDs are allocated separately in city-cars; 41 foot/off-duty identities complete 50.
 const posts=[[-66,-66],[22,22],[66,-22],[-110,66],[110,66],[198,-66],[242,22],[198,110],[22,-110],[-286,-66],[-242,22],[-198,110]];
 for(let id=109;id<150;id++){const [x,z]=posts[(id-109)%posts.length],o=officer(id,x+((id-109)/posts.length|0)*1.5,z);
  patrols.push({x,z,men:[o],t:id%12});if(id>=127){o.g.visible=false;o.state='reserve'}officers.push(o);}
}
let walkNet=null,walkSource=null;
function graph(){const net=G.roadNetwork;if(net!==walkSource||!walkNet){walkSource=net;walkNet=pedestrianGraph(net?.xs||[-154,-110,-66,-22,22,66,110,154],net?.zs||[-154,-110,-66,-22,22,66,110,154],G.blocked)}return walkNet}
const toward=(o,x,z,speed,dt)=>{const p=o.g.position,target={x,z};if(dist(p,target)<.4)return false;
 let dest=target;if(!G.los(p,target)&&p.x<500&&x<500){o.routeWait=Math.max(0,(o.routeWait||0)-dt);if(!o.walkTo||dist(o.walkTo,target)>7||!o.walkPath?.length&&o.routeWait<=0){o.walkTo={x,z};o.walkPath=sidewalkRoute(p,target,graph(),G.blocked);o.routeWait=3}while(o.walkPath?.length&&dist(p,o.walkPath[0])<.8)o.walkPath.shift();dest=o.walkPath?.[0]||target}
 else{o.walkPath=null;o.walkTo=null}
 const dx=dest.x-p.x,dz=dest.z-p.z,d=Math.hypot(dx,dz);if(d<.1)return false;if(G.traffic?.canCross&&!G.traffic.canCross(p,dest))return false;const v=Math.min(d,speed*dt),bx=p.x,bz=p.z;move(p,dx/d*v,dz/d*v);o.g.rotation.y=Math.atan2(dx,dz);return Math.hypot(p.x-bx,p.z-bz)>.01};
function visible(o,p,r){return !o.down&&o.g.visible&&dist(o.g.position,p)<r&&G.los(o.g.position,p)}
function response(o,p,dt,t,m){
 const pursuit=m.kind==='crime'&&m.actorId==='player'&&m.identified&&G.wanted>0;
 const moving=dist(o.g.position,p)>(pursuit?1.8:3.5)&&toward(o,p.x,p.z,pursuit?7.5:4.3,dt);walk(o.g,!!moving,t*(pursuit?1.7:1));
 o.state=pursuit?'pursuit':'responding';
 if(pursuit&&visible(o,me(),8)&&!G.car&&!G.ride){const a=dist(o.g.position,me());if(a<5){o.g.rotation.y=Math.atan2(me().x-o.g.position.x,me().z-o.g.position.z);G.policeAction={label:'Speak to officer',run:()=>officerPanel(o,m)}}if(a<2.8)G.held=true}

 if(m.kind!=='crime'||m.actorId!=='player'||!m.identified||!G.lethal?.()||!visible(o,me(),5))return;
 if((o.cool-=dt)<=0){o.cool=2;G.s.hp=Math.max(0,(G.s.hp??100)-5);G.cityAudio?.sfx('gun','Pistol');if(G.s.hp<=0)G.hospital?.('You were injured.')}
}
G.hooks.push((dt,t)=>{if(!officers.length)init();const p=me();
 const hour=(16+(G.s.clock||0)/40)%24;
 squad.length=0;
 for(const o of officers){const start=o.record?.shiftStart??0,end=o.record?.shiftEnd??24;const onShift=start<end?hour>=start&&hour<end:hour>=start||hour<end;
 const mission=G.dispatch?.missionFor(o);
 if(!mission){o.state=onShift?'patrol':'reserve';o.g.visible=onShift;}
 if(o.down>0){o.down=Math.max(0,o.down-dt);if(!o.down){o.hp=70;o.g.rotation.x=o.g.rotation.z=0;o.g.position.y=0}continue}
 if(o.state==='reserve')continue;
 if(mission){if(mission.kind==='crime'&&mission.actorId==='player'&&mission.identified)squad.push(o);const target=G.dispatch.targetFor(o);if(target)response(o,target,dt,t,mission);continue}
 const warrant=G.court?.cases.find(c=>c.actorId==='player'&&c.status==='warrant');if(!G.car&&!G.ride&&visible(o,p,3.2)&&!G.policeAction)G.policeAction={label:'Speak to officer',run:()=>officerPanel(o,null)};
 if(warrant&&!G.wanted&&!G.car&&!G.ride&&visible(o,p,4)&&(G.s.clock||0)-warrantNotice>40&&document.getElementById('panel').hidden){warrantNotice=G.s.clock||0;say('Officer: An unresolved court warrant is on record. Attend your hearing.',4);G.events?.emit('court-warrant-contact',{caseId:warrant.id,officerId:o.rid});}

 const z=o.home.z+Math.sin((t+o.rid)/9)*8,x=o.home.x;toward(o,x,z,1.4,dt);walk(o.g,true,t);
 }
});
G.police={departments,jurisdictionAt,footResponse:response,moveToward:toward,get cruisers(){return cops},get squad(){return squad},get patrols(){return patrols},get roster(){return officers},incident:e=>G.dispatch?.onTraffic(e)};
const vh=document.createElement('div');vh.style.cssText='position:fixed;right:12px;top:132px;width:118px;height:8px;border:2px solid #000a;background:#0008;z-index:6;pointer-events:none';vh.innerHTML='<i style="display:block;height:100%"></i>';vh.hidden=true;document.body.append(vh);
G.hooks.push(()=>{const c=G.car;vh.hidden=!c||!G.playing;if(c){const h=Math.max(0,c.hp??100),i=vh.firstChild;i.style.width=h+'%';i.style.background=h>60?'#3ee07a':h>30?'#ffc23c':'#ff3c4c'}});
