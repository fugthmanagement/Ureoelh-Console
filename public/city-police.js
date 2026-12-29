// Officers on foot (patrol, SWAT, military), street patrols with chatter, police cars in traffic.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,say,save} from './city3d.js?v=18';
import {cops,spawnCar} from './city-cars.js?v=20';
const unit=new T.BoxGeometry(1,1,1),pick=a=>a[Math.random()*a.length|0],mats={};
const part=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.6}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const JOKES=['"I told him the donut was evidence." "Was it?" "Was."','"Twelve hours and not one crime." "Do not say that out loud."','"Your report has a smiley face on it." "It was a happy arrest."','"You drive like my grandma." "Your grandma outran me twice."','"Who ate my lunch?" "Fifth Amendment."'];
function officer(tier,x,z){const g=person(tier>=6?'#4d5a32':tier===5?'#7a6a45':tier===4?'#15171c':'#1b2a55');g.position.set(x,0,z);
 if(tier>=4){part(g,tier>=6?'#39421f':'#0b0c10',0,2.3,0,.55,.34,.55);part(g,tier>=6?'#39421f':'#0b0c10',0,1.35,0,.82,.8,.5);part(g,'#2a2f36',0,1.5,.27,.5,.3,.06)}else part(g,'#10162e',0,2.28,.05,.46,.16,.52);
 if(tier>=4){part(g,'#05060a',0,2.12,.3,.46,.13,.08);part(g,'#20242a',0,1.35,-.38,.55,.65,.25);part(g,'#111318',-.2,.55,.18,.22,.2,.08);part(g,'#111318',.2,.55,.18,.22,.2,.08);for(const x of [-.22,0,.22])part(g,'#111318',x,1.15,.3,.16,.22,.08)}
 const shotgun=tier>=4?Math.random()<.35:Math.random()<.3;part(g.arms[1],'#111318',0,-.82,shotgun?.3:.12,.09,.1,shotgun?.95:.3);
 return {g,tier,shotgun,hp:tier>=6?160:tier>=4?120:70,cool:1+Math.random(),down:0,helper:null}}
let spawnT=3,squad=[],patrols=[],cars=null,jokeT=8,lastAmmo=null;
const gone=o=>G.scene.remove(o.g);
function patrolSetup(){patrols=[[-66,-66],[22,22],[66,-22]].map(([x,z])=>({x,z,t:Math.random()*4,men:[officer(1,x,z),officer(1,x+1.3,z)]}));
 cars=[0,1].map(i=>{const road=i?-22:66,c=spawnCar(0,'#101418',road,0);part(c.g,'#e8ecf4',0,.82,0,2.03,.4,1.6);part(c.g,'#2f6fff',0,1.75,-.3,1.2,.18,.4);c.vertical=!!i===false;c.dir=i?-1:1;c.road=road+c.dir*3;c.p=i*80-40;c.speed=9;c.parked=false;c.driver=person('#1b2a55');c.g.add(c.driver);c.driver.position.set(-.4,-.05,0);c.driver.legs[0].rotation.x=c.driver.legs[1].rotation.x=-1.4;return c})}
const toward=(o,x,z,speed,dt)=>{const p=o.g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)||1,bx=p.x,bz=p.z;move(p,dx/d*speed*dt,dz/d*speed*dt);if(Math.hypot(p.x-bx,p.z-bz)<speed*dt*.3)move(p,-dz/d*speed*dt,dx/d*speed*dt)};
function shot(h,face){const fx=Math.sin(face),fz=Math.cos(face);let best=null,bd=30;for(const o of [...squad,...patrols.flatMap(p=>p.men)]){if(o.down)continue;const dx=o.g.position.x-h.x,dz=o.g.position.z-h.z,d=Math.hypot(dx,dz)||1;if(d<bd&&(dx*fx+dz*fz)/d>.95&&G.los(h,o.g.position)){bd=d;best=o}}
 if(!best)return;best.hp-=G.s.weapon==='Uzi'?28:45;G.crime?.(1,'You shot an officer.',true);if(best.hp<=0){best.down=14;best.g.rotation.x=-1.5;best.g.position.y=.3}
 else if(best.hp<60){say('"I am hit!" "I got you, fall back!"',2);const buddy=squad.filter(o=>o!==best&&!o.down).sort((a,b)=>a.g.position.distanceTo(best.g.position)-b.g.position.distanceTo(best.g.position))[0];best.retreat=6;if(buddy){buddy.drag=best;buddy.retreat=6}}}
function fire(o,d,dt){if((o.cool-=dt)>0)return;o.cool=o.shotgun?1.6:o.tier>=4?.6:1.1;const range=o.shotgun?9:o.tier>=4?24:16;if(!G.lethal?.()||d>range||!G.los(o.g.position,(G.car?.g||G.ride?.g||G.hero).position))return;o.g.arms[1].rotation.x=-1.9;
 if(Math.random()<(o.shotgun?.55:.35)){G.cityAudio?.sfx('gun',o.shotgun?'Shotgun':'Pistol');const dmg=(o.shotgun?9:4)+(o.tier>=6?3:0);if(G.car)G.car.hp-=dmg;else{G.s.hp=(G.s.hp??100)-dmg;if(G.s.hp<=0){G.hospital?.('Shot by the police.')}}}}
G.hooks.push((dt,t)=>{if(!cars)patrolSetup();const stars=Math.ceil(G.wanted||0),me=(G.car?.g||G.ride?.g||G.hero).position;
 if(G.car&&squad.length){for(const o of squad){if(o.car)o.car.userData.officersOnFoot=false;gone(o)}squad=[];for(const k of cops)k.out=false;}
 /* officers step out of pursuit cars once they are close */
 if(stars&&G.dispatch?.identified){for(const k of cops){if(!k.responding||!k.g.visible){k.out=false;continue}if(!k.out&&k.g.position.distanceTo(me)<34&&(!G.car||Math.abs(G.car.v)<8)&&squad.length<(stars>=4?10:6)){k.out=true;for(const s of [-1,1]){const o=officer(stars,k.g.position.x+s*2.2,k.g.position.z);o.car=k.g;squad.push(o)}say(stars>=6?'Soldiers deploying!':stars>=4?'SWAT team out! Move!':'"Out of the car! Hands up!"',2)}}}
 for(const o of squad){if(me.x>500)break;const p=o.g.position,d=p.distanceTo(me);
  if(o.down){o.down-=dt;continue}
  if(!stars||!G.dispatch?.identified){o.leave=(o.leave||0)+dt;toward(o,p.x*2-me.x,p.z*2-me.z,3,dt);walk(o.g,true,t);continue}
  if(G.handsUp&&!G.car){if(d>1.8){toward(o,me.x,me.z,1.3,dt);walk(o.g,true,t)}else{G.handsUp=false;G.busted?.('You put your hands up and surrendered.')}continue}
  let moving=false;if(o.retreat>0){o.retreat-=dt;const cx=o.car.position.x+(o.car.position.x-me.x>0?2:-2),cz=o.car.position.z+(o.car.position.z-me.z>0?2:-2);if(Math.hypot(cx-p.x,cz-p.z)>1){toward(o,cx,cz,3.2,dt);moving=true}
    if(o.drag&&!o.drag.down){o.drag.g.position.lerp(p,Math.min(1,dt*2.5))}if(o.retreat<=0){o.drag=null;o.hp=Math.max(o.hp,60)}}
  else{const sees=G.los(p,me);if(sees&&d<5&&stars<4&&(!G.car||Math.abs(G.car.v)<2)&&G.handsUp){G.held=true;say('"HANDS UP! Do not move!"',.6)}const lead=squad.filter(q=>!q.down&&q.g.position.distanceTo(me)<d).length;const want=!sees?1:stars<4?(lead<1?2.2:lead<2?3.1:4.2+lead):o.shotgun?6+lead%3*2:11+lead%4*2;// squad tactics at 3+ stars: take turns advancing, others hold from cover or swing around the sides
    const k=squad.indexOf(o),role=k%4,push=((t/3|0)+k)%2===0;const known=sees?me:(G.zone||me);let gx=known.x,gz=known.z,hold=false;
    if(stars>=3){const ex=me.x-p.x,ez=me.z-p.z,l=Math.hypot(ex,ez)||1;if(role===1||role===2){const side=role===1?1:-1;gx+=-ez/l*9*side;gz+=ex/l*9*side}else if(!push&&o.car&&o.car!==o.g&&o.car.visible&&d<22){gx=o.car.position.x+(o.car.position.x-me.x>0?2:-2);gz=o.car.position.z+(o.car.position.z-me.z>0?2:-2);hold=true}}
    if((d>want&&Math.hypot(gx-p.x,gz-p.z)>1.5)||(hold&&Math.hypot(gx-p.x,gz-p.z)>1.5)){toward(o,gx,gz,!G.car&&d<24?5.5:o.tier>=4?5:4,dt);moving=true}else if(d<4&&G.car){toward(o,p.x*2-me.x,p.z*2-me.z,3,dt);moving=true}
    for(const q of squad){if(q===o||q.down)continue;const ax=p.x-q.g.position.x,az=p.z-q.g.position.z,g=Math.hypot(ax,az);if(g<2&&g>.01)move(p,ax/g*(2-g)*.5,az/g*(2-g)*.5)}}
  o.g.rotation.y=Math.atan2(me.x-p.x,me.z-p.z);walk(o.g,moving,t);o.g.arms[1].rotation.x=-1.45;if(!o.retreat||o.retreat<=0)fire(o,d,dt)}
 /* reinforcements: more stars, more officers on you */
 if(stars&&G.dispatch?.identified&&!G.car&&me.x<500&&(spawnT-=dt)<=0){spawnT=Math.max(3,8-stars);if(squad.filter(o=>!o.down).length<stars*2){const k=cops.find(k=>k.responding&&k.g.visible&&k.g.position.distanceTo(me)<45);if(k){const o=officer(stars,k.g.position.x+2.2,k.g.position.z);o.car=k.g;squad.push(o)}}}
 squad=squad.filter(o=>{if((o.down&&o.down<1)||o.leave>6||o.g.position.distanceTo(me)>90){gone(o);return false}return true});
 /* beat officers stroll in pairs and crack jokes */
 jokeT-=dt;for(const b of patrols){b.t+=dt;const dir=(b.t/12|0)%2?-1:1;b.men.forEach((o,i)=>{if(o.down){if((o.down-=dt)<=0){o.down=0;o.hp=70;o.g.rotation.x=0;o.g.position.y=0}return}const p=o.g.position,d=p.distanceTo(me);
   const aggressor=(G.people||[]).find(n=>n.angry&&!n.down&&!n.cop&&n.g.position.distanceTo(p)<16&&G.los(p,n.g.position));
   if(aggressor){const q=aggressor.g.position;toward(o,q.x,q.z,4,dt);o.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);walk(o.g,true,t);if(p.distanceTo(q)<2.5){aggressor.angry=false;aggressor.wait=10;say('Officer: Break it up.',2)}}
   else if(stars&&G.dispatch?.identified&&d<30&&G.los(p,me)){toward(o,me.x,me.z,4,dt);o.g.rotation.y=Math.atan2(me.x-p.x,me.z-p.z);walk(o.g,true,t);fire(o,d,dt)}else{const talking=(b.t%12)>8;if(!talking){move(p,0,dir*1.5*dt);o.g.rotation.y=dir>0?0:Math.PI}else o.g.rotation.y=i?-1.57:1.57;walk(o.g,!talking,t)}});
  if(!stars&&jokeT<=0&&(b.t%12)>8&&b.men[0].g.position.distanceTo(me)<14){jokeT=25;say(pick(JOKES),5)}}
 for(const c of cars)if(c!==G.car&&!c.dead)c.speed=stars?0:9});
G.police={get cruisers(){return cars||[]},get squad(){return squad},get patrols(){return patrols}};

/* vehicle health */
const vh=document.createElement('div');vh.style.cssText='position:fixed;right:12px;top:132px;width:118px;height:8px;border:2px solid #000a;background:#0008;z-index:6;pointer-events:none';vh.innerHTML='<i style="display:block;height:100%"></i>';vh.hidden=true;document.body.append(vh);
G.hooks.push(()=>{const c=G.car;vh.hidden=!c||!G.playing;if(c){const h=Math.max(0,c.hp??100),i=vh.firstChild;i.style.width=h+'%';i.style.background=h>60?'#3ee07a':h>30?'#ffc23c':'#ff3c4c'}});
