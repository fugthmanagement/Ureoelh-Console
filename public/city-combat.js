// Punching, weapons and ammo, residents who bark and fight back.
import * as T from './vendor/three.module.js';
import {G,PLACES,walk,move,say,panel,save} from './city3d.js?v=11';
const pick=a=>a[Math.random()*a.length|0],barks=['What you looking at?','You just got out, huh?','Nice fit.','Move around.','Heard the dice is hot tonight.','Watch the police on Main.','Long time, fam.','You got a light?'];
const fists={Fists:{dmg:20,reach:2.4},Bat:{dmg:40,reach:3},Pistol:{dmg:60,reach:32,gun:true},Uzi:{dmg:35,reach:28,gun:true,rate:.14},Umbrella:{dmg:14,reach:2.6}};
const acts=document.getElementById('acts'),btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;acts.append(b);return b};
const hitBtn=btn('Punch',attack),swapBtn=btn('Weapon',()=>{const o=G.s.owned||['Fists'];G.s.weapon=o[(o.indexOf(G.s.weapon||'Fists')+1)%o.length];save()});
const bubble=document.createElement('div');bubble.style.cssText='position:fixed;transform:translate(-50%,-100%);background:#000c;border-radius:9px;padding:4px 9px;font:700 12px system-ui;pointer-events:none;white-space:nowrap';bubble.hidden=true;document.body.append(bubble);
const tracer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#fff2a0'}));tracer.visible=false;tracer.frustumCulled=false;G.scene.add(tracer);
let cool=0,swing=0,shotT=0,speaker=null,bubbleT=0,quiet=3;
function bark(n,text){speaker=n;bubble.textContent=text;bubbleT=2.6}
G.hurt=(n,dmg,car)=>{n.hp=(n.hp??100)-dmg;n.brave??=Math.random()<.45;
 if(n.hp<=0){n.down=8;n.angry=false;n.g.rotation.x=-1.5;n.g.position.y=.3;bark(n,'Ughh…');if(car)G.crime?.(1,'Hit and run.')}
 else if(n.brave){n.angry=true;bark(n,pick(['Oh, you want smoke?','Big mistake!','Catch these hands!']))}else{n.angry=false;n.speed=6;bark(n,'Help! Somebody!')}};
function attack(){if(!G.playing||G.car||cool>0)return;if(G.swim==='moving')return say('Tread still to shoot.',1);G.assist?.(fists[G.s.weapon||'Fists']);const w=fists[G.s.weapon||'Fists'],h=G.hero.position,face=G.hero.rotation.y,fx=Math.sin(face),fz=Math.cos(face);
 if(w.gun){if(!G.s.ammo)return say('Out of ammo. Ammo & Supply sells more.',2);G.s.ammo--;G.deadlyForceUntil=Date.now()+15000}cool=w.rate||(w.gun?.45:.4);swing=.28;
 let best=null,bd=w.reach;for(const n of G.people||[]){if(n.down)continue;const dx=n.g.position.x-h.x,dz=n.g.position.z-h.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>(w.gun?.96:.3)){bd=d;best=n}}
 if(w.gun){const end=best?best.g.position:{x:h.x+fx*w.reach,z:h.z+fz*w.reach};tracer.geometry.setFromPoints([new T.Vector3(h.x,1.6,h.z),new T.Vector3(end.x,1.6,end.z)]);tracer.visible=true;shotT=.08;G.crime?.(1,'Shots fired.')}
 if(best){G.hurt(best,w.dmg);if(w.gun||G.s.weapon==='Bat')G.deadlyForceUntil=Date.now()+15000;if(!w.gun&&Math.random()<.12)G.crime?.(1,'Assault.')}}
addEventListener('keydown',e=>{if(e.key==='f')attack()});
const shop=()=>panel('Ammo & Supply','Fictional gear for this city.',[['Bat — $20',()=>buy('Bat',20)],['Pistol + 24 rounds — $120',()=>buy('Pistol',120,24)],['Uzi + 60 rounds — $220',()=>buy('Uzi',220,60)],['🎯 Shooting range — $5',()=>range()],['24 rounds — $25',()=>buy(null,25,24)],['Snack (restore health) — $5',()=>{if(G.s.cash<5)return say('Not enough cash.');G.s.cash-=5;G.s.hp=100}]]);
function buy(item,cost,ammo=0){if(G.s.cash<cost)return say('You need $'+cost+'.');const o=G.s.owned||=['Fists'];if(item&&o.includes(item)&&!ammo)return say('You already have it.');G.s.cash-=cost;if(item){if(!o.includes(item))o.push(item);G.s.weapon=item}G.s.ammo=(G.s.ammo||0)+ammo;say((item||'Ammo')+' purchased.')}
G.hooks.push((dt,t)=>{cool-=dt;const h=G.hero.position;hitBtn.hidden=swapBtn.hidden=!!G.car;hitBtn.textContent=fists[G.s.weapon]?.gun?'Shoot':G.s.weapon==='Bat'?'Swing':'Punch';
 const held=G.car?'':G.s.weapon;for(const k in models)models[k].visible=k===held;if(models[held])G.hero.arms[1].rotation.x=held==='Bat'?-.7:-1.35;if(swing>0){swing-=dt;G.hero.arms[1].rotation.x=-1.6}if(shotT>0&&(shotT-=dt)<=0)tracer.visible=false;
 if(!G.car){const d=PLACES.guns.door;if(Math.hypot(d.x-h.x,d.z-h.z)<4.5)G.action={label:'Shop',run:shop}}
 let near=null,nd=7;for(const n of G.people||[]){const p=n.g.position;
  if(n.down){if((n.down-=dt)<=0){n.down=0;n.hp=100;n.g.rotation.x=0;p.y=0;n.tx=p.x;n.tz=p.z}continue}
  const dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;
  if(n.angry){if(d>24||G.car){n.angry=false;n.tx=p.x;n.tz=p.z;continue}n.g.rotation.y=Math.atan2(dx,dz);if(d>1.6)move(p,dx/d*5.5*dt,dz/d*5.5*dt);walk(n.g,d>1.6,t);n.cool=(n.cool||0)-dt;n.g.arms[1].rotation.x=n.cool>.7?-1.6:-.9;if(d<=1.9&&n.cool<=0){n.cool=1;G.s.hp=(G.s.hp??100)-5;say('You got hit!',1);G.report?.('assault',n,n.g.position);G.events?.emit('crime',{stars:1,why:`${n.name||'An NPC'} assaulted the player.`,source:'npc-assault'});G.events?.emit('assault',{attacker:n,victim:'player',position:{x:h.x,z:h.z}});if(G.s.hp<=0){n.angry=false;G.hospital?.('You got knocked out.')}}}
  else if(d<nd){nd=d;near=n}}
 if((quiet-=dt)<0&&near){bark(near,pick(barks));quiet=5+Math.random()*6}
 if((G.s.hp??100)<100&&!(G.people||[]).some(n=>n.angry))G.s.hp=Math.min(100,(G.s.hp??100)+dt*2);
 bubbleT-=dt;bubble.hidden=bubbleT<=0||!speaker;if(!bubble.hidden){const v=speaker.g.position.clone();v.y+=2.8;v.project(G.camera);bubble.hidden=v.z>1;bubble.style.left=(v.x*.5+.5)*innerWidth+'px';bubble.style.top=(.5-v.y*.5)*innerHeight+'px'}});

/* ---------- weapons you can actually see ---------- */
const part=(g,c,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));m.position.set(0,y,z);g.add(m)};
const models={Bat:new T.Group(),Pistol:new T.Group(),Uzi:new T.Group()};
part(models.Bat,'#c99a5b',-.8,.65,.18,.18,1.3);
part(models.Pistol,'#d5dbe6',-1.05,.04,.16,.6,.2);part(models.Pistol,'#2a2f3a',-.82,-.14,.14,.2,.34);
part(models.Uzi,'#59616f',-1.1,.06,.24,.8,.28);part(models.Uzi,'#20242c',-.95,-.3,.14,.22,.55);part(models.Uzi,'#d5dbe6',-1.62,.06,.1,.3,.1);
for(const g of Object.values(models)){g.visible=false;G.hero.arms[1].add(g)}
/* ---------- San Andreas style weapon wheel ---------- */
const wheel=document.createElement('div');wheel.hidden=true;wheel.style.cssText='position:fixed;inset:0;z-index:16;background:#000a';document.body.append(wheel);
const ICON={Fists:'👊',Bat:'🏏',Pistol:'🔫',Uzi:'💥',Umbrella:'☂️'};
swapBtn.onclick=()=>{if(G.car||!G.playing)return;const own=G.s.owned||['Fists'],names=Object.keys(ICON);wheel.replaceChildren();
 const mid=document.createElement('div');mid.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;font:800 13px system-ui';mid.innerHTML=`${G.s.weapon||'Fists'}<br>Ammo ${G.s.ammo||0}`;wheel.append(mid);
 names.forEach((n,i)=>{const a=i/names.length*6.283-1.571,b=document.createElement('button'),has=own.includes(n);b.style.cssText=`position:absolute;left:calc(50% + ${Math.cos(a)*120}px - 40px);top:calc(50% + ${Math.sin(a)*120}px - 40px);width:80px;height:80px;border-radius:50%;font-size:12px;opacity:${has?1:.4};border:3px solid ${n===(G.s.weapon||'Fists')?'#ffc93c':'#fff5'}`;b.innerHTML=`<span style="font-size:26px">${ICON[n]}</span><br>${n}`;b.onclick=e=>{e.stopPropagation();if(!has)return say('Buy the '+n+' at Ammo & Supply (orange light).');G.s.weapon=n;wheel.hidden=true;save()};wheel.append(b)});
 wheel.hidden=false};
wheel.onclick=()=>wheel.hidden=true;
/* ---------- the gun store you can see from anywhere ---------- */
{const d=PLACES.guns.door,col=new T.Mesh(new T.CylinderGeometry(.9,.9,44,10,1,true),new T.MeshBasicMaterial({color:'#ff8a3d',transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false,fog:false}));col.position.set(d.x,28,d.z);G.scene.add(col)}
/* ---------- shooting range mini game ---------- */
function range(){if(G.s.cash<5)return say('The range costs $5.');G.s.cash-=5;const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:17;background:#101722f8;touch-action:none;font:800 16px system-ui';document.body.append(box);
 const top=document.createElement('div'),tg=document.createElement('button');top.style.cssText='text-align:center;padding:10px';tg.textContent='🎯';tg.style.cssText='position:absolute;width:70px;height:70px;border-radius:50%;font-size:40px;padding:0';box.append(top,tg);
 let hits=0,shots=0,left=20;const jump=()=>{tg.style.left=Math.random()*(innerWidth-90)+10+'px';tg.style.top=Math.random()*(innerHeight-130)+50+'px'},text=()=>top.textContent=`Range · ${left}s · Hits ${hits}/${shots}`;
 box.onpointerdown=e=>{if(left<=0)return;shots++;if(e.target===tg){hits++;jump()}text()};jump();text();
 const move=setInterval(jump,1100),clock=setInterval(()=>{left--;text();if(left>0)return;clearInterval(move);clearInterval(clock);const pay=hits>=12?hits*2:0;G.s.cash+=pay;save();top.textContent=`${hits} hits. ${pay?'Paid $'+pay:'12 hits to get paid.'} Tap to leave.`;tg.remove();setTimeout(()=>box.onpointerdown=()=>box.remove(),600)},1000)}
