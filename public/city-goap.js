// The city runs itself: GOAP police who ask what happened, homeless, hood life, gang drive-bys, heavier traffic.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,panel,say} from './city3d.js?v=307';
import {spawnCar,ensureDriver} from './city-cars.js?v=307';
import {agent} from './goap.js?v=1';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],S=()=>G.s,HALF=166;
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,closed=()=>document.getElementById('panel').hidden;
let T0=0;
const reports=new Map();
G.report=(type,who,pos,detail={})=>{if(!pos)return;const id=who?.rid??who?.name??type,key=type+':'+id+(detail.encounterId?':'+detail.encounterId:'');if(T0-(reports.get(key)??-999)<15)return;reports.set(key,T0);
 G.events?.emit('npc-incident',{kind:type,actorId:who?.rid,position:{x:pos.x,z:pos.z},...detail})};
const goTo=(g,x,z,speed,dt,near=1.6)=>{speed*=G.injury?.moveScale(g)??1;const p=g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<near){walk(g,false,T0);return true}if(G.traffic?.canCross&&!G.traffic.canCross(p,{x,z})){walk(g,false,T0);return false}const bx=p.x,bz=p.z;move(p,dx/d*speed*dt,dz/d*speed*dt);if(Math.hypot(p.x-bx,p.z-bz)<speed*dt*.3)move(p,-dz/d*speed*dt,dx/d*speed*dt);g.rotation.y=Math.atan2(dx,dz);walk(g,true,T0);return false};
/* ---------- homeless: their own goals ---------- */
const bums=[];
function makeHomeless(x,z){const g=person(pick(['#5a5347','#48503e','#564048']));g.position.set(x,0,z);if(!G.population?.claim(g,{role:'civilian',job:'unemployed',key:'homeless-'+x+','+z})){G.scene.remove(g);return}const card=new T.Mesh(new T.BoxGeometry(1.8,.08,1),new T.MeshStandardMaterial({color:'#9a7a4a'}));card.position.set(x,.1,z);G.scene.add(card);const home={x,z};
 const a=agent(g,{facts:{rested:true,fed:true,warm:true},goals:[{priority:3,want:{rested:true},when:s=>!s.facts.rested},{priority:2,want:{fed:true},when:s=>!s.facts.fed},{priority:1,want:{warm:true},when:s=>!s.facts.warm}],
  actions:[{name:'beg',pre:{},eff:{fed:true},run:(s,dt)=>{const p=me(),d=g.position.distanceTo(p);if(d<14&&!G.car){if(goTo(g,p.x,p.z,1.3,dt,2.2)){if(closed()&&!(s.asked>T0)){s.asked=T0+60;panel('Homeless man','"Spare a couple dollars, young blood?"',[['Give $2',()=>{if(S().cash>=2){S().cash-=2;S().rep++;say('"Bless you. Watch the corner, them boys rolling tonight."',4)}}],['"Not today."',()=>{}]])}return true}return false}return goTo(g,home.x+12,home.z,1,dt)}},
   {name:'sleep',pre:{},eff:{rested:true},run:(s,dt)=>{if(!goTo(g,home.x,home.z,1.2,dt,.8))return false;g.rotation.x=-1.5;g.position.y=.25;s.nap=(s.nap||0)+dt;if(s.nap<18)return false;s.nap=0;g.rotation.x=0;g.position.y=0;return true}},
   {name:'barrel',pre:{},eff:{warm:true},run:(s,dt)=>{if(!goTo(g,HALF+55,-70,1.2,dt,1.8))return false;g.arms[0].rotation.x=g.arms[1].rotation.x=-1.3;s.hot=(s.hot||0)+dt;if(s.hot<12)return false;s.hot=0;return true}}]});
 a.need=rnd(10,30);a.tick=dt=>{if((a.need-=dt)<0){a.need=rnd(25,50);a.facts[pick(['rested','fed','warm'])]=false}a.update(dt)};bums.push(a)}
/* ---------- the hood stays the hood ---------- */
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.9}),box=(c,x,y,z,sx,sy,sz,ry=0)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),mat(c));m.position.set(x,y,z);m.scale.set(1,1,1);m.rotation.y=ry;G.scene.add(m);return m};
const fires=[];function hood(){for(const [x,z] of [[HALF+55,-71],[HALF+96,-55],[HALF+40,-20]]){box('#4a3a30',x,.55,z,.9,1.1,.9);const f=new T.Mesh(new T.ConeGeometry(.4,.9,6),new T.MeshBasicMaterial({color:'#ff8a1f'}));f.position.set(x,1.5,z);G.scene.add(f);fires.push(f)}
 for(let i=0;i<70;i++)box(pick(['#8a8a80','#b5a27a','#3c6e4a','#77443a']),rnd(HALF+14,HALF+140),.18,rnd(-110,-12),rnd(.2,.7),rnd(.05,.3),rnd(.2,.7),rnd(0,3));
 for(const [x,z,c] of [[HALF+28,-48,'#6b3a2a'],[HALF+120,-70,'#3a4658']]){box(c,x,.75,z,2,.6,4,.4);box('#14161c',x,1.25,z,1.7,.5,1.8,.4)}
 for(const [x,c] of [[HALF+34,'#ff2d8a'],[HALF+74,'#3dff9a'],[HALF+114,'#ffd23c']])for(let i=0;i<9;i++)box(c,x-6+i*1.4,rnd(1,2.6),-88.9,rnd(.5,1.3),rnd(.2,.8),.05,0)}
/* ---------- gangs: corner crews, and drive-bys on a timer ---------- */
const gang=[],rivals={car:null,t:0};let nextDrive=45;
function corner(){for(let i=0;i<5;i++){const g=person('#8a1f2d');g.position.set(HALF+86+i*1.5,0,-44+(i%2));if(G.population?.claim(g,{role:'civilian',key:'corner-'+i}))gang.push({g,down:0,cool:1,home:g.position.clone()});else G.scene.remove(g)}}
const tracer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#ffd36a'}));tracer.frustumCulled=false;G.scene.add(tracer);let flash=0;
const shoot=(a,b)=>{tracer.geometry.setFromPoints([new T.Vector3(a.x,1.5,a.z),new T.Vector3(b.x,1.3,b.z)]);tracer.visible=true;flash=.08};
function driveBy(){const c=spawnCar(1,'#4a1a6a',HALF+14,-60);c.parked=true;ensureDriver(c);c.g.rotation.y=Math.PI/2;rivals.car=c;rivals.t=0;const p=me();if(p.x>HALF&&p.z<0)say('🚗 Tires screeching… DRIVE-BY!',3)}
function gangs(dt){const p=me(),inHood=p.x>HALF-20&&p.z<10;if((nextDrive-=dt)<0&&!rivals.car&&inHood){nextDrive=rnd(70,150);driveBy()}
 const c=rivals.car;if(c&&(G.car===c||G.ride===c)){rivals.car=null;nextDrive=rnd(70,150);return}if(c){rivals.t+=dt;c.g.position.x+=17*dt;const q=c.g.position;if((c.cool=(c.cool||0)-dt)<=0){c.cool=.25;const t=pick(gang.filter(m=>!m.down));if(t&&t.g.position.distanceTo(q)<40){shoot(q,t.g.position);if(Math.random()<.12){t.down=30;t.g.rotation.x=-1.5;t.g.position.y=.3}}
     if(!G.car&&G.hero.position.distanceTo(q)<22&&Math.random()<.2){shoot(q,G.hero.position);S().hp=(S().hp??100)-7;say('You are caught in the crossfire!',1);if(S().hp<=0)G.hospital?.('Hit in a drive-by.')}}
   if(c.g.position.x>HALF+150){c.dead=true;c.g.visible=false;G.population?.release(c.driver);G.scene.remove(c.g);const i=G.cars.indexOf(c);if(i>=0)G.cars.splice(i,1);rivals.car=null;G.report('shooting',{rid:c.driverRecord?.id,name:'the corner crew',g:null,angry:false},{x:HALF+90,z:-44})}}
 for(const m of gang){if(m.down){if((m.down-=dt)<=0){m.down=0;m.g.rotation.x=0;m.g.position.y=0}continue}if(c&&m.g.position.distanceTo(c.g.position)<30){const q=c.g.position;m.g.rotation.y=Math.atan2(q.x-m.g.position.x,q.z-m.g.position.z);m.g.arms[1].rotation.x=-1.5;if((m.cool-=dt)<=0){m.cool=rnd(.4,1);shoot(m.g.position,q)}}
  else if(m.g.position.distanceTo(p)<3&&!G.car)G.action={label:'Holler',run:()=>say(pick(['"You from around here?"','"Keep your head on a swivel."','"Them purple boys been sliding through."']),3)}}}
/* ---------- heavier traffic ---------- */
function traffic(){for(let i=0;i<16;i++){const c=spawnCar(i%5===0?3:i%3===0?1:0,pick(['#8a9099','#2f6fd0','#c4323f','#1f9b8b','#e0e0e6','#33353d']),0,0);c.vertical=i%2===0;c.dir=i%4<2?1:-1;c.road=((i*3)%7-3)*44+22+c.dir*3;c.p=rnd(-150,150);c.speed=rnd(8,13);c.parked=false;c.driver=person(pick(['#ffad72','#76d9ff','#d58bff']));c.g.add(c.driver);c.driver.position.set(-.4,-.05,0);c.driver.legs[0].rotation.x=c.driver.legs[1].rotation.x=-1.4;c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road)}}
/* ---------- Real peer activity: local encounter goals, not teleport/drop shortcuts ---------- */
const encounters=new Map();let socialT=4,fightT=30,lastSave=null;
const eligible=n=>n?.g?.parent===G.scene&&n.g.visible!==false&&n.g.position.x<500&&Number.isInteger(n.rid)&&!n.down&&!n.angry&&!n.cop&&!n.officer&&!n.vehicle&&!n.crew&&!n.calling&&!n.squat&&!n.activityOverride&&!n.encounterId&&(n.nextSocialAt||0)<=T0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const label=document.createElement('div');label.hidden=true;label.style.cssText='position:fixed;transform:translate(-50%,-100%);z-index:4;background:#0b1022de;border:1px solid #8aa3c280;border-radius:9px;padding:4px 8px;max-width:210px;color:white;font:600 11px system-ui;pointer-events:none;text-align:center';document.body.append(label);
const chat=[['How was your day?','Long shift. Taking a breather.'],['I saw the new shops open.','Yeah, it is getting busy around here.'],['You heading home?','After I grab a bite.'],['We should catch up later.','For sure. Stay safe.'],['You see the traffic today?','Every light feels like a minute.']];
const argue=[['Hey, we need to talk about that.','Not right now.'],['Back off. Give me some space.','Keep it moving.']];
function event(e,state,extra={}){G.events?.emit('npc-encounter',{id:e.id,kind:e.kind,state,actors:[e.a.rid,e.b.rid],...extra})}
function start(kind,a,b){if(!eligible(a)||!eligible(b)||a===b||distance(a.g.position,b.g.position)>12||!G.los(a.g.position,b.g.position)||encounters.size>=5)return null;
 G.s.npcEncounterSeq=Math.max(0,Number(G.s.npcEncounterSeq)||0,...(G.s.npcEncounters||[]).map(e=>Number(String(e.id).split('-').at(-1))||0),...(G.dispatch?.missions||[]).map(m=>Number(String(m.encounterId||'').split('-').at(-1))||0))+1;const id='peer-'+G.s.npcEncounterSeq,e={id,kind,a,b,stage:'approach',elapsed:0,stageTime:0,hitClock:0,hits:0,turn:0,lines:pick(kind==='conflict'?argue:chat),speaker:a,line:'',lastGap:distance(a.g.position,b.g.position)};
 for(const n of [a,b]){n.encounterId=id;n.activityOverride='npc-'+kind;n.squat=true;n.wait=0}
 encounters.set(id,e);event(e,'started');return e}
function finish(e,reason='completed'){if(!encounters.has(e.id))return;encounters.delete(e.id);
 for(const n of [e.a,e.b])if(n.encounterId===e.id){delete n.encounterId;if(n.activityOverride==='npc-'+e.kind)n.activityOverride=null;n.squat=false;n.wait=1;n.nextSocialAt=T0+(e.kind==='conflict'?35:12);if(!n.down){n.g.rotation.x=n.g.rotation.z=0;walk(n.g,false,T0)}}
 if(reason!=='save-changed'&&(e.kind==='conversation'&&e.stage!=='approach'||e.kind==='conflict'&&e.hits>0)){
  G.population?.interact(e.a.rid,e.b.rid,e.kind);const rows=G.s.npcEncounters??=[];rows.push({id:e.id,kind:e.kind,actors:[e.a.rid,e.b.rid],outcome:reason,hits:e.hits,at:G.s.clock});if(rows.length>60)rows.splice(0,rows.length-60);
  G.events?.emit('resident-interaction',{actors:[e.a.rid,e.b.rid],kind:e.kind,outcome:reason});
 }event(e,'finished',{reason,hits:e.hits});
}
const valid=(n,e)=>n?.g?.parent===G.scene&&n.encounterId===e.id&&n.activityOverride==='npc-'+e.kind&&!n.angry&&!n.crew&&!n.calling&&!n.down;
function face(a,b){a.g.rotation.y=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z)}
function approachPeer(a,b,dt,speed){const p=a.g.position,q=b.g.position,d=distance(p,q);if(d<2.6){walk(a.g,false,T0);face(a,b);return}const step=Math.min((d-2.35)*.5,speed*(G.injury?.moveScale(a)??1)*dt);if(step<=0)return;if(G.traffic?.canCross&&!G.traffic.canCross(p,q,{actor:a})){walk(a.g,false,T0);return}const x=p.x,z=p.z;move(p,(q.x-x)/d*step,(q.z-z)/d*step);face(a,b);walk(a.g,distance(p,{x,z})>.01,T0)}
function turn(e,state){e.stage=state;e.stageTime=0;event(e,state)}
function peerTick(e,dt){if(e.stage==='grounded'){
 const {groundActor:actor,groundTarget:target}=e;e.hitClock-=dt;
 if(e.hitClock>0)return;
 if(actor?.g?.parent===G.scene&&!actor.down&&target?.g?.parent===G.scene&&target.down&&!target.emergencyCarried&&!target.dead)G.contextMelee?.perform(actor,target,'Stomp');
 finish(e,'separated-after-fight');return
 }if(!valid(e.a,e)||!valid(e.b,e)){finish(e,e.hits?'injury-or-interruption':'interrupted');return}e.elapsed+=dt;e.stageTime+=dt;const [a,b]=[e.a,e.b],d=distance(a.g.position,b.g.position);
 if(e.elapsed>30||!G.los(a.g.position,b.g.position)){finish(e,'separated');return}
 if(e.stage==='approach'){if(d>2.7){approachPeer(a,b,dt,2.3);approachPeer(b,a,dt,2.1);return}turn(e,e.kind==='conflict'?'argument':'talking');e.speaker=a;e.line=e.lines[0];return}
 if(d>4){turn(e,'approach');return}
 for(const n of [a,b])walk(n.g,false,T0);face(a,b);face(b,a);
 if(e.stage==='talking'||e.stage==='argument'){
  const who=e.stageTime<2.2?a:b;e.speaker=who;e.line=e.lines[who===a?0:1];who.g.arms[1].rotation.x=-.7-Math.abs(Math.sin(T0*4))*.65;
  if(e.stageTime>4.5){if(e.kind==='conversation'){finish(e,'completed');return}turn(e,'fight');e.line='';e.hitClock=.4}
  return;
 }
 if(e.stage==='fight'){if(d>2.1){approachPeer(a,b,dt,2.8);approachPeer(b,a,dt,2.8)}e.hitClock-=dt;if(e.hitClock>0){const n=e.turn%2?a:b;n.g.arms[0].rotation.x=-1.2;n.g.arms[1].rotation.x=-1.2;return}
  if(distance(a.g.position,b.g.position)>2.8)return;const actor=e.turn%2?b:a,target=actor===a?b:a;e.turn++;e.hits++;e.hitClock=.85;actor.g.arms[1].rotation.x=-1.8;
  G.worldDamage?.(target,16+(e.hits%2)*4,'npc',{actorId:actor.rid,from:actor.g.position,action:'punch'});G.poseH7?.(actor.g,'melee-punch',1,.35);G.cityAudio?.sfx('punch');event(e,'hit',{actorId:actor.rid,victimId:target.rid,hits:e.hits});
  if(e.hits===1)G.report('fight',actor,actor.g.position,{encounterId:e.id,victimId:target.rid});
  if(target.down&&!target.dead&&!target.emergencyCarried){e.groundActor=actor;e.groundTarget=target;e.hitClock=.52;turn(e,'grounded');return}
  if(e.hits>=7){finish(e,'separated-after-fight');return}
 }
}
function choosePair(kind){const p=me(),all=(G.people||[]).filter(eligible),local=all.filter(n=>distance(n.g.position,p)<70);const ahead=G.populationDirector?.focus?.filter(a=>a.kind==='ahead')||[],nearby=all.filter(n=>ahead.some(a=>distance(n.g.position,a)<Math.min(50,a.radius)));const pool=local.length>=2?local:nearby;let pairs=[];for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){const a=pool[i],b=pool[j],d=distance(a.g.position,b.g.position);if(d<1||d>10||!G.los(a.g.position,b.g.position))continue;if(kind==='conflict'&&a.record?.traits?.caution>.8&&b.record?.traits?.caution>.8)continue;pairs.push([a,b,d])}pairs.sort((a,b)=>a[2]-b[2]);return pairs.length?pick(pairs.slice(0,Math.min(10,pairs.length))):null}
function showPeer(){let hit=null,bd=19;const p=me();for(const e of encounters.values()){if(!e.line||!e.speaker?.g?.visible)continue;const d=distance(p,e.speaker.g.position);if(d<bd){bd=d;hit=e}}
 label.hidden=!hit||!!G.cine||!G.playing;if(!hit||label.hidden)return;const q=hit.speaker.g.position.clone();q.y+=2.7;q.project(G.camera);if(q.z>1||Math.abs(q.x)>1.25||Math.abs(q.y)>1.25){label.hidden=true;return}label.textContent=hit.speaker.name.split(' ')[0]+': '+hit.line;label.style.left=(q.x*.5+.5)*innerWidth+'px';label.style.top=(.5-q.y*.5)*innerHeight+'px'}
G.npcInteractions={get active(){return [...encounters.values()]},start,resolve(id,actorId){const e=encounters.get(id)||[...encounters.values()].find(e=>e.kind==='conflict'&&(e.a.rid===actorId||e.b.rid===actorId));if(e){finish(e,'police-separated');return true}return false}};
/* ---------- director ---------- */
let built=false;
G.hooks.push((dt,t)=>{if(!G.playing)return;T0+=dt;
 if(lastSave!==G.s){for(const e of [...encounters.values()])finish(e,'save-changed');lastSave=G.s;reports.clear();socialT=4;fightT=30;T0=0;for(const n of G.people||[])n.nextSocialAt=0}
 if(!built){built=true;hood();corner();[[HALF+30,-60],[HALF+100,-20],[-30,-58],[58,30]].forEach(([x,z])=>makeHomeless(x,z))}
 if(flash>0&&(flash-=dt)<=0)tracer.visible=false;for(const f of fires)f.scale.y=1+Math.sin(t*17+f.position.x)*.35;
 for(const e of [...encounters.values()])peerTick(e,dt);
 if((socialT-=dt)<=0){socialT=rnd(3.4,6.2);const q=choosePair('conversation');if(q)start('conversation',q[0],q[1]);else socialT=3}
 if((fightT-=dt)<=0){fightT=rnd(36,75);if(![...encounters.values()].some(e=>e.kind==='conflict')){const q=choosePair('conflict');if(q)start('conflict',q[0],q[1]);else fightT=8}}
 showPeer();for(const [key,at] of reports)if(T0-at>60)reports.delete(key);
 for(const b of bums)b.tick(dt);gangs(dt)
});
