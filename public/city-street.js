// Police traffic stops, named districts, and life around the projects.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,person,panel,say,save} from './city3d.js?v=14';
const S=()=>G.s,HALF=166;
/* ---------- traffic stops: patrol -> violation -> lights -> pull over or run -> warning, ticket or arrest ---------- */
let stop=null,cool=20;
function end(){if(!stop)return;const c=stop.cruiser;c.parked=false;c.road=stop.road;c.p=c.vertical?c.g.position.z:c.g.position.x;G.stopAt=null;if(stop.man)G.scene.remove(stop.man);if(stop.man2)G.scene.remove(stop.man2);stop=null;cool=45}
function flee(why){end();G.crime?.(2,why)}
function inspect(){const c=G.car,s=S(),stolen=c.hot&&!c.mine_reg,damaged=c.hp<50,armed=s.weapon&&s.weapon!=='Fists';
 const why=stolen?'This ride is not yours.':armed?'Is that a weapon?':damaged?'Your car is falling apart.':'You know how fast you were going?';
 const o=[];if(stolen||armed){o.push(['Talk your way out',()=>{if(Math.random()<Math.min(.6,.15+s.rep*.04)){say('Officer: …Get out of here.');end()}else{end();G.busted?.('Arrested at a traffic stop.')}}],['Let them arrest you',()=>{end();G.busted?.('Arrested at a traffic stop.')}])}
 else if(Math.random()<.4)o.push(['Take the warning',()=>{say('Officer: Slow it down.');end()}]);else o.push(['Pay the $30 ticket',()=>{s.cash=Math.max(0,s.cash-30);say('Ticket paid.');end();save()}]);
 o.push(['Drive off!',()=>flee('Fled a traffic stop.')]);panel('Traffic stop',why,o);stop.state='inspect'}
G.hooks.push(dt=>{const car=G.car;cool-=dt;
 if(!stop){if(!car||G.wanted||cool>0)return;const cruiser=(G.police?.cruisers||[]).find(c=>c!==car&&c.g.position.distanceTo(car.g.position)<26);if(!cruiser)return;
  const violation=Math.abs(car.v)>19||car.hp<40||(car.hot&&Math.abs(car.v)>4&&Math.random()<dt*.15);if(!violation)return;stop={cruiser,state:'lights',t:9,road:cruiser.road};cruiser.parked=true;say('🚨 Police behind you. Pull over (stop the car).',5);return}
 if(!car||car.dead){return flee('Ran from a traffic stop.')}
 const c=stop.cruiser.g,a=car.g.rotation.y,tx=car.g.position.x-Math.sin(a)*7,tz=car.g.position.z-Math.cos(a)*7,dx=tx-c.position.x,dz=tz-c.position.z,d=Math.hypot(dx,dz)||1,v=Math.min(d,24*dt);c.position.x+=dx/d*v;c.position.z+=dz/d*v;c.rotation.y=a;
 if(stop.state==='lights'){stop.t-=dt;if(Math.abs(car.v)<2){stop.state='walk';G.stopAt={x:car.g.position.x,z:car.g.position.z};stop.man=person('#1b2a55');stop.man.position.set(tx,0,tz);stop.man2=person('#1b2a55');stop.man2.position.set(car.g.position.x-Math.cos(a)*2.4,0,car.g.position.z+Math.sin(a)*2.4);stop.man2.rotation.y=a+Math.PI/2}else if(stop.t<0||c.position.distanceTo(car.g.position)>60)flee('You did not pull over.')}
 else{if(Math.abs(car.v)>4)return flee('Drove off during a stop.');if(stop.state==='walk'){const p=stop.man.position,qx=car.g.position.x+Math.cos(a)*2,qz=car.g.position.z-Math.sin(a)*2,ex=qx-p.x,ez=qz-p.z,e=Math.hypot(ex,ez);if(e<.5)inspect();else{p.x+=ex/e*2.6*dt;p.z+=ez/e*2.6*dt;stop.man.rotation.y=Math.atan2(ex,ez)}}
  else if(document.getElementById('panel').hidden){say('Officer: Stay safe.');end()}}});
/* ---------- districts ---------- */
const D=[
 {name:'THE PROJECTS',hit:(x,z)=>x>HALF&&z<-10,note:'Police take their time out here.',heat:-.5},
 {name:'THE SUBURBS',hit:(x,z)=>x>HALF&&z>=-10,note:'Neighbors call the police fast.',heat:.5},
 {name:'THE YARDS',hit:(x,z)=>x<-44&&z<-44,note:'Garages, warehouses, no questions.',heat:-.5},
 {name:'DOWNTOWN',hit:(x,z)=>Math.abs(x)<=66&&Math.abs(z)<=66,note:'Cameras everywhere.',heat:.5},
 {name:'THE STRIP',hit:(x,z)=>x>66,note:'Shops and traffic.',heat:0},
 {name:'WESTGATE',hit:()=>true,note:'County is around the corner.',heat:0}];
const where=(x,z)=>D.find(d=>d.hit(x,z));
const tag=document.createElement('div');tag.style.cssText='position:fixed;right:12px;bottom:170px;font:italic 900 22px Georgia;color:#fff;text-shadow:0 2px 6px #000;pointer-events:none;transition:opacity .6s;opacity:0';document.body.append(tag);
let here=null,show=0;
const crime=G.crime;G.crime=(stars,why)=>crime?.(Math.max(.5,stars+(here?.heat||0)),why);
G.hooks.push(dt=>{const h=(G.car?G.car.g:G.hero).position;show-=dt;tag.style.opacity=show>0?1:0;if(h.x>400)return;const d=where(h.x,h.z);if(d!==here){here=d;tag.textContent=d.name;show=4;if(G.playing)say(d.name+': '+d.note,3)}});
G.districtLabels=[['DOWNTOWN',0,-20],['THE YARDS',-120,-120],['THE STRIP',120,20],['WESTGATE',-110,70]];
/* ---------- the projects: stairs, dumpsters, parked trouble, neighbors on the steps ---------- */
const bx=(c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshStandardMaterial({color:c,roughness:.8}));m.position.set(x,y,z);G.scene.add(m)};
for(let i=0;i<3;i++){const x=HALF+34+i*40+14;for(let f=0;f<4;f++){for(let k=0;k<6;k++)bx('#55565e',x,f*2.8+k*.47+.2,-90-k*.9+(f%2?-4.5+k*1.8:0),2.2,.2,.8);bx('#3b3c43',x,f*2.8+2.8,-95,2.6,.15,3)}
 bx('#2f5d3a',x-30,.8,-82,2.6,1.6,1.6);bx('#1d1f24',x-30,1.7,-82,2.7,.2,1.7)}
const talk=['Heard you just got home.','Your mama kept your room.','Watch them boys by the fence.','Police rolled through twice today.','You still owe me from before.'];
const sitters=[[HALF+66,-86],[HALF+68,-86.6],[HALF+104,-84],[HALF+40,-85]].map(([x,z])=>{const g=person(['#8a1f2d','#2d6cc0','#3a3f4d','#b8862b'][Math.random()*4|0]);g.position.set(x,-.45,z);g.legs[0].rotation.x=g.legs[1].rotation.x=-1.35;return g});
G.hooks.push(()=>{if(G.car)return;const h=G.hero.position;for(const g of sitters)if(Math.hypot(g.position.x-h.x,g.position.z-h.z)<2.6){G.action={label:'Neighbor',run:()=>say('Neighbor: '+talk[Math.random()*talk.length|0])};break}});
/* mission board inside the apartment */
let pinned=false;G.hooks.push(()=>{if(pinned)return;const m=rooms.find(r=>r.id==='home'&&r.spots);if(!m)return;pinned=true;const b=new T.Mesh(new T.BoxGeometry(.15,1.6,2.2),new T.MeshStandardMaterial({color:'#b98c4a'}));b.position.set(-7.8,2,2);m.g.add(b);m.spots.push({x:m.x-6.6,z:(m.z||0)+2,label:'Mission board',run:()=>G.missionMenu?.()})});
