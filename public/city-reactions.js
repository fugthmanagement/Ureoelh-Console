// Drivers and riders react to what happens to them: get up, check the damage, speak, get back on.
// One small state machine per person, using the same driver mesh and resident identity throughout.
import {G,move,walk,say} from './city3d.js?v=26';
import {cars} from './city-cars.js?v=28';
const active=[],recent=new WeakMap();
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const COLOURS={'#c4323f':'Red','#2f6fd0':'Blue','#e0b030':'Gold','#1f9b8b':'Teal','#7a3fa0':'Purple','#d8d8e0':'White','#222831':'Black','#d5d5d6':'Silver','#397479':'Green','#646b78':'Grey','#e4bd35':'Yellow'};
function describe(c){const body=c.g.children.find(o=>o.isMesh&&!o.userData.cityVehicleAddon&&o.material?.color),hex=body?'#'+body.material.color.getHexString():'';
 const kind=c.taxi?'Taxi':c.kind?.name||'Vehicle',owner=c.reg!=null?'yours':c.driver&&!c.driverDisabled?(c.driverRecord?.name?c.driverRecord.name+' driving':'occupied'):'empty';
 return [COLOURS[hex],kind].filter(Boolean).join(' ')+' · '+owner;}
const careful=r=>(r?.traits?.caution??.5)>.55;
const nameOf=a=>a.record?.name||(a.bike?'Rider':'Driver');
function speak(a,line,range=22){if(flat(a.g.position,me())<range)say(nameOf(a)+': “'+line+'”',3);}
const resident=g=>(G.people||[]).find(n=>n.g===g);
function hold(a){const n=resident(a.g);if(n){n.activityOverride='recovery';n.squat=true;n.angry=false}}
function release(a){const n=resident(a.g);if(n&&n.activityOverride==='recovery'){n.activityOverride=null;n.squat=false;n.replanPending=true}}
const usable=c=>!!c.g?.parent&&!c.dead&&!c.sinking&&!c.sunk&&(c.hp??100)>20;
const mine=c=>G.car===c||G.ride===c||c.mine;
function add(a){if(active.length>=12||active.some(x=>x.c===a.c))return false;a.t=0;active.push(a);hold(a);return true}
function ejected(c,g,record){if(!c||!g)return false;return add({c,g,record,bike:true,state:'down'})}
function stepOut(c,why){if(!c?.driver||c.partnerDriver||c.kind?.bike||c===G.car||c===G.ride||!usable(c)||G.wanted>0&&why==='blocked')return false;
 const g=c.driver,record=c.driverRecord;if(active.some(x=>x.c===c))return false;
 const yaw=c.g.rotation.y,p=c.g.position;let x=p.x+Math.cos(yaw)*-2.2,z=p.z-Math.sin(yaw)*-2.2;if(G.blocked(x,z,.5)){x=p.x+Math.cos(yaw)*2.2;z=p.z-Math.sin(yaw)*2.2;if(G.blocked(x,z,.5))return false}
 if(!add({c,g,record,bike:false,state:'inspect',why}))return false;
 G.scene.add(g);g.position.set(x,p.y,z);g.rotation.set(0,yaw,0);g.legs.forEach(l=>l.rotation.x=0);g.arms.forEach(l=>l.rotation.x=0);
 c.driver=null;c.driverRecord=null;c.parked=true;c.v=c.roll=0;c.trafficPath=null;c.trafficRetained=true;return true}
function seat(a){const {c,g}=a;c.g.add(g);g.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:(c.citySeatY??-.7),0);g.rotation.set(0,0,0);g.legs.forEach(l=>l.rotation.x=-1.4);g.arms.forEach(l=>l.rotation.x=-1.1);
 c.g.rotation.z=0;c.driver=g;c.driverRecord=a.record;c.parked=false;c.driverDisabled=false;c.trafficRetained=false;c.trafficPath=null;c.flowAnchor=null;c.v=c.roll=0;c.policeHold=1.5}
const toward=(a,p,speed,dt,t)=>{const moved=G.police?.moveToward?.(a,p.x,p.z,speed,dt);walk(a.g,!!moved,t);return flat(a.g.position,p)};
function leave(a,line){speak(a,line);a.state='leave';a.t=0;const p=a.g.position,yaw=Math.atan2(p.x-a.c.g.position.x,p.z-a.c.g.position.z);a.away={x:p.x+Math.sin(yaw)*30,z:p.z+Math.cos(yaw)*30}}
function step(a,dt,t){const {c,g}=a;a.t+=dt;const n=resident(g);
 if(!g.parent)return true;
 if(a.state==='down'){if(G.ragdoll?.bodies?.has?.(g)||n?.down>0||a.t<3)return false;g.rotation.x=g.rotation.z=0;g.position.y=G.landHeight?.(g.position.x,g.position.z)||0;hold(a);
  a.hurt=(n?.hp??80)<35;speak(a,a.hurt?'Ahh… my leg. Somebody call for help.':careful(a.record)?'I’m okay… let me check my bike.':'Are you blind?! Look what you did!');a.state=a.hurt?'hurt':'walk';a.t=0;return false}
 if(a.state==='hurt'){g.legs[0].rotation.x=-.5;if(a.t<10)return false;g.legs[0].rotation.x=0;leave(a,'I’ll come back for it. I need a doctor.');return false}
 if(c.driver&&c.driver!==g){leave(a,'Forget it.');return false}
 if(mine(c)&&a.state!=='leave'){speak(a,'Hey! That’s MY '+(a.bike?'bike':'car')+'!',40);G.dispatch?.onNpc?.({kind:'vehicle-taken',actorId:'player',position:{x:g.position.x,z:g.position.z}});leave(a,'I’m reporting this.');return false}
 if(!usable(c)&&a.state!=='leave'){leave(a,a.bike?'It’s wrecked. I’m walking.':'That car is done. I need a tow.');return false}
 if(a.state==='walk'){if(toward(a,c.g.position,a.t>8?4.5:2.6,dt,t)<1.8){a.state='right';a.t=0}else if(a.t>25)leave(a,'Can’t even get to it.');return false}
 if(a.state==='right'){g.arms.forEach(l=>l.rotation.x=-1.2);c.g.rotation.z*=Math.max(0,1-dt*3);if(a.t<1.8)return false;seat(a);speak(a,'Watch yourself next time.');release(a);return true}
 if(a.state==='inspect'){const front={x:c.g.position.x+Math.sin(c.g.rotation.y)*3,z:c.g.position.z+Math.cos(c.g.rotation.y)*3};
  if(a.t<4&&a.why!=='blocked'){if(toward(a,front,2.2,dt,t)<1.6){walk(g,false,t);g.rotation.y=Math.atan2(c.g.position.x-g.position.x,c.g.position.z-g.position.z);g.arms[0].rotation.x=-.6}return false}
  g.rotation.y=Math.atan2(me().x-g.position.x,me().z-g.position.z);walk(g,false,t);g.arms[1].rotation.x=careful(a.record)?-.3:-1.7+Math.sin(t*8)*.3;
  if(!a.spoke){a.spoke=true;speak(a,a.why==='blocked'?(careful(a.record)?'Could you move your car, please?':'MOVE! Some of us got places to be.'):careful(a.record)?'Let’s not make this worse. I’m noting the damage.':'You scratched my ride! Who taught you to drive?')}
  if(a.t<(a.why==='blocked'?7:9))return false;a.state='return';a.t=0;return false}
 if(a.state==='return'){const d=toward(a,c.g.position,2.6,dt,t);if(d<2.6||a.t>12){seat(a);release(a);return true}return false}
 if(a.state==='leave'){toward(a,a.away,a.hurt?1.4:3,dt,t);if(a.t<14&&flat(g.position,a.away)>1.5)return false;release(a);if(!n){G.scene.remove(g);G.population?.release?.(g)}return true}
 return true}
function onTraffic(e){if(e.kind!=='collision')return;const other=e.other;if(!other?.g||cars.indexOf(other)<0&&cars.indexOf(e.vehicle)<0)return;
 const speed=e.speed||0;for(const c of [other,e.vehicle]){if(!c?.driver||c===G.car||c===G.ride||c.kind?.bike)continue;if((recent.get(c)??0)>performance.now())continue;recent.set(c,performance.now()+25000);
  if(speed<6){c.policeHold=Math.max(c.policeHold||0,1.5);if(flat(c.g.position,me())<18)say('Driver: “Hey, watch it!”',2)}else{c.policeHold=Math.max(c.policeHold||0,1.2);pending.push({c,left:.8})}break}}
const pending=[];let bound=false,blockT=0,near=null;
G.hooks.push((dt,t)=>{if(!G.playing)return;if(!bound&&G.events?.on){bound=true;G.events.on('traffic-incident',onTraffic)}
 for(let i=pending.length-1;i>=0;i--)if((pending[i].left-=dt)<=0){stepOut(pending[i].c,'damage');pending.splice(i,1)}
 // A driver stuck behind the player's stationary vehicle complains, then gets out to ask.
 if((blockT-=dt)<=0){blockT=1;const p=G.car&&Math.abs(G.car.v||0)<.5?G.car.g.position:null;for(const c of cars){if(!c.driver||c===G.car||!p){c.blockedByPlayer=0;continue}
   const dx=p.x-c.g.position.x,dz=p.z-c.g.position.z,yaw=c.g.rotation.y,ahead=dx*Math.sin(yaw)+dz*Math.cos(yaw),side=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));
   if(ahead>0&&ahead<9&&side<2.5&&Math.abs(c.roll||0)<.5){c.blockedByPlayer=(c.blockedByPlayer||0)+1;if(c.blockedByPlayer===4)say('🚗 HONK! HONK!',1.5);if(c.blockedByPlayer===10&&stepOut(c,'blocked'))c.blockedByPlayer=-20}else c.blockedByPlayer=Math.min(0,(c.blockedByPlayer||0)+1)}}
 for(let i=active.length-1;i>=0;i--)if(step(active[i],dt,t))active.splice(i,1);
 // Say which vehicle the context button refers to.
 let best=null,bd=3.6;if(!G.car&&!G.ride)for(const c of cars){if(!c.g.visible||c.dead||c.sunk)continue;const d=c.g.position.distanceTo(G.hero.position);if(d<bd){bd=d;best=c}}
 if(best&&best!==near)say(describe(best),2.5);near=best});
G.reactions={ejected,stepOut,describe,get active(){return active}};
