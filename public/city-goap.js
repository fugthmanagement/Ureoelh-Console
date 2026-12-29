// The city runs itself: GOAP police who ask what happened, homeless, hood life, gang drive-bys, heavier traffic.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,panel,say} from './city3d.js?v=18';
import {spawnCar} from './city-cars.js?v=20';
import {agent} from './goap.js?v=1';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],S=()=>G.s,HALF=166;
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,closed=()=>document.getElementById('panel').hidden;
let T0=0;const incidents=[];
/* ---------- crimes are events: anyone can commit them, police have to witness or get a call ---------- */
G.report=(type,who,pos)=>{if(incidents.some(i=>!i.done&&i.who===who))return;incidents.push({type,who,x:pos.x,z:pos.z,t:rnd(3,7),done:false,claimed:false})};
const goTo=(g,x,z,speed,dt,near=1.6)=>{const p=g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<near){walk(g,false,T0);return true}const bx=p.x,bz=p.z;move(p,dx/d*speed*dt,dz/d*speed*dt);if(Math.hypot(p.x-bx,p.z-bz)<speed*dt*.3)move(p,-dz/d*speed*dt,dx/d*speed*dt);g.rotation.y=Math.atan2(dx,dz);walk(g,true,T0);return false};
function arrestNpc(n){n.angry=false;n.down=50;n.g.visible=false;setTimeout(()=>n.g.visible=true,48000);say(`Officer: ${n.name||'Suspect'}, you are under arrest.`,3)}
function statement(c,inc){const n=inc.who,done=()=>{inc.done=true};
 panel('Officer: "What happened here?"',`${n.name||'Somebody'} was involved in a ${inc.type}. Close this if you want to handle it your own way.`,[
  ['"They started it. I was defending myself."',()=>{arrestNpc(n);S().rep++;done()}],
  ['Ask the officer to cite them',()=>{const card=S().card||={};card.log||=[];card.log.unshift(`Officer cited ${n.name||'the attacker'} for assault.`);card.log.length=Math.min(card.log.length,12);n.angry=false;n.tx=n.g.position.x+18;n.tz=n.g.position.z+18;say(`Officer: ${n.name||'The attacker'} is being cited for assault.`,4);done()}],
  ['"I didn’t see nothing."',()=>{say('Officer: Sure you didn’t. Stay out of trouble.');n.angry=false;done()}],
  ['"Mind your business, officer."',()=>{G.crime?.(1,'You mouthed off.');done()}]]);setTimeout(done,9000)}
const cops=[];
function makeCop(x,z){const g=person('#1b2a55');g.position.set(x,0,z);let c;
 c=agent(g,{facts:{called:false,onScene:false,heard:false,closed:false},
  goals:[{priority:2,want:{closed:true},when:a=>!!a.inc},{priority:1,want:{patrolled:true},when:()=>true}],
  actions:[
   {name:'patrol',pre:{},eff:{patrolled:true},run:(a,dt)=>{a.to||={x:g.position.x+rnd(-20,20),z:g.position.z+rnd(-20,20),t:12};a.to.t-=dt;if(goTo(g,a.to.x,a.to.z,1.6,dt)||a.to.t<0){a.to=null;return false}return false}},
   {name:'respond',pre:{called:true},eff:{onScene:true},run:(a,dt)=>goTo(g,a.inc.x,a.inc.z,4.5,dt,3)},
   {name:'statement',pre:{onScene:true},eff:{heard:true},run:(a,dt)=>{const i=a.inc,n=i.who;if(i.done)return true;if(G.wanted)return false;const p=me(),d=g.position.distanceTo(p);
      if(n.angry&&d<10&&!i.asked){if(goTo(g,p.x,p.z,2,dt,2.6)&&closed()){i.asked=true;statement(a,i)}return false}
      if(n.g&&!i.asked){if(goTo(g,n.g.position.x,n.g.position.z,4,dt,1.8)){arrestNpc(n);i.done=true}}return i.done}},
   {name:'wrapUp',pre:{heard:true},eff:{closed:true},run:a=>{a.inc=null;Object.assign(a.facts,{called:false,onScene:false,heard:false});return false}}]});
 cops.push(c);return c}
/* ---------- homeless: their own goals ---------- */
const bums=[];
function makeHomeless(x,z){const g=person(pick(['#5a5347','#48503e','#564048']));g.position.set(x,0,z);const card=new T.Mesh(new T.BoxGeometry(1.8,.08,1),new T.MeshStandardMaterial({color:'#9a7a4a'}));card.position.set(x,.1,z);G.scene.add(card);const home={x,z};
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
function corner(){for(let i=0;i<5;i++){const g=person('#8a1f2d');g.position.set(HALF+86+i*1.5,0,-44+(i%2));gang.push({g,down:0,cool:1,home:g.position.clone()})}}
const tracer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#ffd36a'}));tracer.frustumCulled=false;G.scene.add(tracer);let flash=0;
const shoot=(a,b)=>{tracer.geometry.setFromPoints([new T.Vector3(a.x,1.5,a.z),new T.Vector3(b.x,1.3,b.z)]);tracer.visible=true;flash=.08};
function driveBy(){const c=spawnCar(1,'#4a1a6a',HALF+14,-60);c.parked=true;c.g.rotation.y=Math.PI/2;rivals.car=c;rivals.t=0;const p=me();if(p.x>HALF&&p.z<0)say('🚗 Tires screeching… DRIVE-BY!',3)}
function gangs(dt){const p=me(),inHood=p.x>HALF-20&&p.z<10;if((nextDrive-=dt)<0&&!rivals.car&&inHood){nextDrive=rnd(70,150);driveBy()}
 const c=rivals.car;if(c){rivals.t+=dt;c.g.position.x+=17*dt;const q=c.g.position;if((c.cool=(c.cool||0)-dt)<=0){c.cool=.25;const t=pick(gang.filter(m=>!m.down));if(t&&t.g.position.distanceTo(q)<40){shoot(q,t.g.position);if(Math.random()<.12){t.down=30;t.g.rotation.x=-1.5;t.g.position.y=.3}}
     if(!G.car&&G.hero.position.distanceTo(q)<22&&Math.random()<.2){shoot(q,G.hero.position);S().hp=(S().hp??100)-7;say('You are caught in the crossfire!',1);if(S().hp<=0)G.hospital?.('Hit in a drive-by.')}}
   if(c.g.position.x>HALF+150){G.scene.remove(c.g);rivals.car=null;G.report('shooting',{name:'the corner crew',g:null,angry:false},{x:HALF+90,z:-44})}}
 for(const m of gang){if(m.down){if((m.down-=dt)<=0){m.down=0;m.g.rotation.x=0;m.g.position.y=0}continue}if(c&&m.g.position.distanceTo(c.g.position)<30){const q=c.g.position;m.g.rotation.y=Math.atan2(q.x-m.g.position.x,q.z-m.g.position.z);m.g.arms[1].rotation.x=-1.5;if((m.cool-=dt)<=0){m.cool=rnd(.4,1);shoot(m.g.position,q)}}
  else if(m.g.position.distanceTo(p)<3&&!G.car)G.action={label:'Holler',run:()=>say(pick(['"You from around here?"','"Keep your head on a swivel."','"Them purple boys been sliding through."']),3)}}}
/* ---------- heavier traffic ---------- */
function traffic(){for(let i=0;i<16;i++){const c=spawnCar(i%5===0?3:i%3===0?1:0,pick(['#8a9099','#2f6fd0','#c4323f','#1f9b8b','#e0e0e6','#33353d']),0,0);c.vertical=i%2===0;c.dir=i%4<2?1:-1;c.road=((i*3)%7-3)*44+22+c.dir*3;c.p=rnd(-150,150);c.speed=rnd(8,13);c.parked=false;c.driver=person(pick(['#ffad72','#76d9ff','#d58bff']));c.g.add(c.driver);c.driver.position.set(-.4,-.05,0);c.driver.legs[0].rotation.x=c.driver.legs[1].rotation.x=-1.4;c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road)}}
/* ---------- director ---------- */
let built=false,fightT=40;
G.hooks.push((dt,t)=>{if(!G.playing)return;T0=t;
 if(!built){built=true;hood();corner();traffic();[[-30,30],[30,-30],[60,60],[HALF+60,-50]].forEach(([x,z])=>makeCop(x,z));[[HALF+30,-60],[HALF+100,-20],[-30,-58],[58,30]].forEach(([x,z])=>makeHomeless(x,z))}
 if(flash>0&&(flash-=dt)<=0)tracer.visible=false;for(const f of fires)f.scale.y=1+Math.sin(t*17+f.position.x)*.35;
 const people=G.people||[];for(const n of people)if(n.angry&&!n.down)G.report('assault',n,n.g.position);
 /* residents beef with each other */
 if((fightT-=dt)<0){fightT=rnd(30,70);const p=me(),near=people.filter(n=>!n.down&&!n.angry&&!n.squat&&!n.crew&&n.g.position.distanceTo(p)<45);if(near.length>1){const [a,b]=near,q=b.g.position;a.g.position.set(q.x+1.2,0,q.z);a.tx=a.g.position.x;a.tz=a.g.position.z;a.wait=b.wait=8;a.g.arms[1].rotation.x=-1.6;b.down=9;b.g.rotation.x=-1.5;b.g.position.y=.3;say(pick(['Fight! Somebody just got dropped.','"Run me my money!"','Two dudes scrapping down the block.']),3);G.report('fight',a,a.g.position)}}
 for(const i of incidents){if(i.done||i.claimed)continue;const seen=cops.find(c=>!c.inc&&c.body.position.distanceTo({x:i.x,y:0,z:i.z})<30);if(seen||(i.t-=dt)<0){const c=seen||cops.filter(c=>!c.inc).sort((a,b)=>a.body.position.distanceTo({x:i.x,y:0,z:i.z})-b.body.position.distanceTo({x:i.x,y:0,z:i.z}))[0];if(c){i.claimed=true;c.inc=i;Object.assign(c.facts,{called:true,onScene:false,heard:false,closed:false})}}}
 while(incidents.length&&incidents[0].done)incidents.shift();
 for(const c of cops){const i=c.inc;if(i&&(i.age=(i.age||0)+dt)>40){i.done=true;c.inc=null}c.update(dt)}
 for(const b of bums)b.tick(dt);gangs(dt)});
