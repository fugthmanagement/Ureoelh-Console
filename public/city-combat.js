// Punching, weapons and ammo, residents who bark and fight back.
import * as T from './vendor/three.module.js';
import {G,PLACES,walk,move,say,panel,save} from './city3d.js?v=6';
const pick=a=>a[Math.random()*a.length|0],barks=['What you looking at?','You just got out, huh?','Nice fit.','Move around.','Heard the dice is hot tonight.','Watch the police on Main.','Long time, fam.','You got a light?'];
const fists={Fists:{dmg:20,reach:2.4},Bat:{dmg:40,reach:3},Pistol:{dmg:60,reach:32,gun:true}};
const acts=document.getElementById('acts'),btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;acts.append(b);return b};
const hitBtn=btn('Punch',attack),swapBtn=btn('Weapon',()=>{const o=G.s.owned||['Fists'];G.s.weapon=o[(o.indexOf(G.s.weapon||'Fists')+1)%o.length];save()});
const bubble=document.createElement('div');bubble.style.cssText='position:fixed;transform:translate(-50%,-100%);background:#000c;border-radius:9px;padding:4px 9px;font:700 12px system-ui;pointer-events:none;white-space:nowrap';bubble.hidden=true;document.body.append(bubble);
const tracer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#fff2a0'}));tracer.visible=false;tracer.frustumCulled=false;G.scene.add(tracer);
let cool=0,swing=0,shotT=0,speaker=null,bubbleT=0,quiet=3;
function bark(n,text){speaker=n;bubble.textContent=text;bubbleT=2.6}
G.hurt=(n,dmg,car)=>{n.hp=(n.hp??100)-dmg;n.brave??=Math.random()<.45;
 if(n.hp<=0){n.down=8;n.angry=false;n.g.rotation.x=-1.5;n.g.position.y=.3;bark(n,'Ughh…');if(car)G.crime?.(1,'Hit and run.')}
 else if(n.brave){n.angry=true;bark(n,pick(['Oh, you want smoke?','Big mistake!','Catch these hands!']))}else{n.angry=false;n.speed=6;bark(n,'Help! Somebody!')}};
function attack(){if(!G.playing||G.car||cool>0)return;const w=fists[G.s.weapon||'Fists'],h=G.hero.position,face=G.hero.rotation.y,fx=Math.sin(face),fz=Math.cos(face);
 if(w.gun){if(!G.s.ammo)return say('Out of ammo. Ammo & Supply sells more.',2);G.s.ammo--}cool=w.gun?.45:.4;swing=.28;
 let best=null,bd=w.reach;for(const n of G.people||[]){if(n.down)continue;const dx=n.g.position.x-h.x,dz=n.g.position.z-h.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>(w.gun?.96:.3)){bd=d;best=n}}
 if(w.gun){const end=best?best.g.position:{x:h.x+fx*w.reach,z:h.z+fz*w.reach};tracer.geometry.setFromPoints([new T.Vector3(h.x,1.6,h.z),new T.Vector3(end.x,1.6,end.z)]);tracer.visible=true;shotT=.08;G.crime?.(1,'Shots fired.')}
 if(best){G.hurt(best,w.dmg);if(!w.gun&&Math.random()<.12)G.crime?.(1,'Assault.')}}
addEventListener('keydown',e=>{if(e.key==='f')attack()});
const shop=()=>panel('Ammo & Supply','Fictional gear for this city.',[['Bat — $20',()=>buy('Bat',20)],['Pistol + 24 rounds — $120',()=>buy('Pistol',120,24)],['24 rounds — $25',()=>buy(null,25,24)],['Snack (restore health) — $5',()=>{if(G.s.cash<5)return say('Not enough cash.');G.s.cash-=5;G.s.hp=100}]]);
function buy(item,cost,ammo=0){if(G.s.cash<cost)return say('You need $'+cost+'.');const o=G.s.owned||=['Fists'];if(item&&o.includes(item)&&!ammo)return say('You already have it.');G.s.cash-=cost;if(item){if(!o.includes(item))o.push(item);G.s.weapon=item}G.s.ammo=(G.s.ammo||0)+ammo;say((item||'Ammo')+' purchased.')}
G.hooks.push((dt,t)=>{cool-=dt;const h=G.hero.position;hitBtn.hidden=swapBtn.hidden=!!G.car;hitBtn.textContent=G.s.weapon==='Pistol'?'Shoot':G.s.weapon==='Bat'?'Swing':'Punch';
 if(swing>0){swing-=dt;G.hero.arms[1].rotation.x=-1.6}if(shotT>0&&(shotT-=dt)<=0)tracer.visible=false;
 if(!G.car){const d=PLACES.guns.door;if(Math.hypot(d.x-h.x,d.z-h.z)<4.5)G.action={label:'Shop',run:shop}}
 let near=null,nd=7;for(const n of G.people||[]){const p=n.g.position;
  if(n.down){if((n.down-=dt)<=0){n.down=0;n.hp=100;n.g.rotation.x=0;p.y=0;n.tx=p.x;n.tz=p.z}continue}
  const dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;
  if(n.angry){if(d>24||G.car){n.angry=false;n.tx=p.x;n.tz=p.z;continue}n.g.rotation.y=Math.atan2(dx,dz);if(d>1.6)move(p,dx/d*5.5*dt,dz/d*5.5*dt);walk(n.g,d>1.6,t);n.cool=(n.cool||0)-dt;n.g.arms[1].rotation.x=n.cool>.7?-1.6:-.9;if(d<=1.9&&n.cool<=0){n.cool=1;G.s.hp=(G.s.hp??100)-5;say('You got hit!',1);if(G.s.hp<=0){n.angry=false;G.hospital?.('You got knocked out.')}}}
  else if(d<nd){nd=d;near=n}}
 if((quiet-=dt)<0&&near){bark(near,pick(barks));quiet=5+Math.random()*6}
 if((G.s.hp??100)<100&&!(G.people||[]).some(n=>n.angry))G.s.hp=Math.min(100,(G.s.hp??100)+dt*2);
 bubbleT-=dt;bubble.hidden=bubbleT<=0||!speaker;if(!bubble.hidden){const v=speaker.g.position.clone();v.y+=2.8;v.project(G.camera);bubble.hidden=v.z>1;bubble.style.left=(v.x*.5+.5)*innerWidth+'px';bubble.style.top=(.5-v.y*.5)*innerHeight+'px'}});
