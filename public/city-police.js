// Maverick City: finite patrol roster. Officers move from their existing posts, not from thin air.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,say} from './city3d.js?v=19';
import {cops} from './city-cars.js?v=21';
const unit=new T.BoxGeometry(1,1,1),cap=new T.MeshStandardMaterial({color:'#10162e'});
const officers=[],patrols=[],squad=[],reports=[];let warrantNotice=-Infinity;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),me=()=> (G.car?.g||G.ride?.g||G.hero).position;
function officer(id,x,z){const g=person('#1b2a55');g.position.set(x,0,z);const hat=new T.Mesh(unit,cap);hat.scale.set(.46,.16,.52);hat.position.set(0,2.28,.05);g.add(hat);
 const record=G.population?.claim?.(g,{role:'police',preferredId:id,key:'officer-'+id});g.userData.policeId=id;
 return {g,rid:record?.id??id,record,name:record?.name||'Officer '+id,cop:true,hp:70,cool:0,down:0,home:{x,z},state:'patrol',tier:1,goal:null};}
function init(){// 9 cruiser driver IDs are allocated separately in city-cars; 41 foot/off-duty identities complete 50.
 const posts=[[-66,-66],[22,22],[66,-22],[-110,66],[110,66],[198,-66],[242,22],[198,110],[22,-110]];
 for(let id=109;id<150;id++){const [x,z]=posts[(id-109)%posts.length],o=officer(id,x+((id-109)/posts.length|0)*1.5,z);
  patrols.push({x,z,men:[o],t:id%12});if(id>=127){o.g.visible=false;o.state='reserve'}officers.push(o);}
}
const toward=(o,x,z,speed,dt)=>{const p=o.g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.4)return false;const v=Math.min(d,speed*dt);move(p,dx/d*v,dz/d*v);o.g.rotation.y=Math.atan2(dx,dz);return true};
function visible(o,p,r){return !o.down&&o.g.visible&&dist(o.g.position,p)<r&&G.los(o.g.position,p)}
function nearest(p){return officers.filter(o=>o.state==='patrol'&&!o.report&&!o.down).sort((a,b)=>dist(a.g.position,p)-dist(b.g.position,p))[0]}
function incident(e){if(!e.position)return;const who=e.playerDriver?'player':e.driverId;if(who===undefined||who===null||reports.some(r=>String(r.who)===String(who)&&r.kind===e.kind))return;
 const o=nearest(e.position);if(!o||dist(o.g.position,e.position)>80)return;const r={who,kind:String(e.kind||'Traffic infraction'),amount:e.amount||30,position:e.position,vehicle:e.vehicle,left:45,officer:o};o.report=r;reports.push(r);
 if(e.playerDriver)say('🚨 Officer responding. Pull over when safe.',3);
}
function finish(r){const o=r.officer;o.report=null;o.state='patrol';r.vehicle&&(r.vehicle.policeHold=0);reports.splice(reports.indexOf(r),1)}
function traffic(dt,t){for(const r of [...reports]){const o=r.officer;if(o.down||(r.left-=dt)<=0){finish(r);continue}
 const p=r.vehicle?.g?.position||r.position;const d=dist(o.g.position,p);
 if(d<18&&r.vehicle)r.vehicle.policeHold=2;
 if(d<5&&(!r.vehicle||Math.abs(r.vehicle.v||r.vehicle.roll||0)<3)){if(r.who==='player'){if(!document.getElementById('panel').hidden)continue;G.court?.offerCitation(r.kind,r.amount)}else{G.court?.issue(r.who,r.kind,r.amount);G.events?.emit('npc-police-stop',{actorId:r.who,officerId:o.rid,charge:r.kind})}finish(r);continue}
 toward(o,p.x,p.z,4,dt);walk(o.g,true,t);
 }}
function response(o,p,dt,t){const seen=visible(o,p,24);if(!seen&&G.zone){toward(o,G.zone.x,G.zone.z,3,dt);walk(o.g,true,t);return}const d=dist(o.g.position,p);const moving=d>4&&toward(o,p.x,p.z,3.4,dt);walk(o.g,!!moving,t);
 if(d>5||!seen)return;
 if(G.wanted===1&&!G.isViolent?.()&&!G.car&&!G.ride&&document.getElementById('panel').hidden){G.court?.offerCitation(G.dispatch?.lastCharge||'Public-order offence',50);return}
 if(G.handsUp&&!G.car&&!G.ride){G.handsUp=false;G.busted?.('You surrendered.');return}
 if(!G.lethal?.())return;
 if((o.cool-=dt)<=0){o.cool=2;G.s.hp=Math.max(0,(G.s.hp??100)-5);G.cityAudio?.sfx('gun','Pistol');if(G.s.hp<=0)G.hospital?.('You were injured.')}
}
G.hooks.push((dt,t)=>{if(!officers.length)init();const p=me();traffic(dt,t);
 const responseNeeded=G.wanted>0&&G.dispatch?.identified&&!!G.zone;const hour=(16+(G.s.clock||0)/40)%24;
 squad.length=0;
 for(const o of officers){const start=o.record?.shiftStart??0,end=o.record?.shiftEnd??24;const onShift=start<end?hour>=start&&hour<end:hour>=start||hour<end;
 if(!o.report&&!responseNeeded){o.state=onShift?'patrol':'reserve';o.g.visible=onShift;}if(o.state==='reserve')continue;if(o.down>0){o.down=Math.max(0,o.down-dt);continue}if(o.report)continue;
 const warrant=G.court?.cases.find(c=>c.actorId==='player'&&c.status==='warrant');if(warrant&&!G.wanted&&!G.car&&!G.ride&&visible(o,p,4)&&(G.s.clock||0)-warrantNotice>40&&document.getElementById('panel').hidden){warrantNotice=G.s.clock||0;say('Officer: An unresolved court warrant is on record. Attend your hearing.',4);G.events?.emit('court-warrant-contact',{caseId:warrant.id,officerId:o.rid});}

 const aggressive=(G.people||[]).find(n=>n.angry&&!n.cop&&!n.down&&n.g.position.y<4&&visible(o,n.g.position,13));
 if(aggressive){toward(o,aggressive.g.position.x,aggressive.g.position.z,3.5,dt);if(dist(o.g.position,aggressive.g.position)<2.5){aggressive.angry=false;aggressive.wait=10;G.events?.emit('npc-police-contact',{officerId:o.rid,actorId:aggressive.rid});if(visible(o,p,14))say('Officer: Break it up.',2)}continue}
 if(responseNeeded&&p.x<500&&(dist(o.g.position,G.zone)<50||squad.includes(o))){squad.push(o);response(o,p,dt,t);continue}
 const z=o.home.z+Math.sin((t+o.rid)/9)*8,x=o.home.x;toward(o,x,z,1.4,dt);walk(o.g,true,t);
 }
});
G.police={get cruisers(){return cops},get squad(){return squad},get patrols(){return patrols},get roster(){return officers},incident};
// Cardinal initializes after this module; hook below attaches once.
let bound=false;G.hooks.push(()=>{if(!bound&&G.events?.on){bound=true;G.events.on('traffic-incident',incident)}});
const vh=document.createElement('div');vh.style.cssText='position:fixed;right:12px;top:132px;width:118px;height:8px;border:2px solid #000a;background:#0008;z-index:6;pointer-events:none';vh.innerHTML='<i style="display:block;height:100%"></i>';vh.hidden=true;document.body.append(vh);
G.hooks.push(()=>{const c=G.car;vh.hidden=!c||!G.playing;if(c){const h=Math.max(0,c.hp??100),i=vh.firstChild;i.style.width=h+'%';i.style.background=h>60?'#3ee07a':h>30?'#ffc23c':'#ff3c4c'}});
