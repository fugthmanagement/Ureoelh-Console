// The city runs itself: GOAP police who ask what happened, homeless, hood life, gang drive-bys, heavier traffic.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,panel,say} from './city3d.js?v=21';
import {spawnCar} from './city-cars.js?v=23';
import {agent} from './goap.js?v=1';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],S=()=>G.s,HALF=166;
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,closed=()=>document.getElementById('panel').hidden;
let T0=0;
const reports=new Map();
G.report=(type,who,pos)=>{if(!pos)return;const id=who?.rid??who?.name??type,key=type+':'+id;if(T0-(reports.get(key)??-999)<15)return;reports.set(key,T0);
 G.events?.emit('npc-incident',{kind:type,actorId:who?.rid,position:{x:pos.x,z:pos.z}})};
const goTo=(g,x,z,speed,dt,near=1.6)=>{const p=g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<near){walk(g,false,T0);return true}const bx=p.x,bz=p.z;move(p,dx/d*speed*dt,dz/d*speed*dt);if(Math.hypot(p.x-bx,p.z-bz)<speed*dt*.3)move(p,-dz/d*speed*dt,dx/d*speed*dt);g.rotation.y=Math.atan2(dx,dz);walk(g,true,T0);return false};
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
 if(!built){built=true;hood();corner();[[HALF+30,-60],[HALF+100,-20],[-30,-58],[58,30]].forEach(([x,z])=>makeHomeless(x,z))}
 if(flash>0&&(flash-=dt)<=0)tracer.visible=false;for(const f of fires)f.scale.y=1+Math.sin(t*17+f.position.x)*.35;
 const people=G.people||[];for(const n of people)if(n.angry&&!n.down&&n.g.visible&&Number.isInteger(n.rid))G.report('assault',n,n.g.position);
 /* residents beef with each other */
 if((fightT-=dt)<0){fightT=rnd(30,70);const p=me(),near=people.filter(n=>!n.down&&!n.angry&&!n.squat&&!n.crew&&n.g.position.distanceTo(p)<45);if(near.length>1){const [a,b]=near,q=b.g.position;a.g.position.set(q.x+1.2,0,q.z);a.tx=a.g.position.x;a.tz=a.g.position.z;a.wait=b.wait=8;a.g.arms[1].rotation.x=-1.6;b.down=9;b.g.rotation.x=-1.5;b.g.position.y=.3;say(pick(['Fight! Somebody just got dropped.','"Run me my money!"','Two dudes scrapping down the block.']),3);G.report('fight',a,a.g.position)}}
 for(const [key,t] of reports)if(T0-t>60)reports.delete(key);
 for(const b of bums)b.tick(dt);gangs(dt)});
