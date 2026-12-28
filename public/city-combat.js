// Punching, weapons and ammo, residents who bark and fight back.
import * as T from './vendor/three.module.js';
import {G,PLACES,walk,move,say,panel,save} from './city3d.js?v=15';
const pick=a=>a[Math.random()*a.length|0],barks=['What you looking at?','You just got out, huh?','Nice fit.','Move around.','Heard the dice is hot tonight.','Watch the police on Main.','Long time, fam.','You got a light?'];
const fists={Fists:{dmg:20,reach:2.4},Bat:{dmg:40,reach:3},Pistol:{dmg:60,reach:32,gun:true,rate:.42},Revolver:{dmg:72,reach:38,gun:true,rate:.62},Uzi:{dmg:35,reach:28,gun:true,rate:.14},SMG:{dmg:38,reach:30,gun:true,rate:.12},Shotgun:{dmg:82,reach:19,gun:true,rate:.82},Carbine:{dmg:58,reach:42,gun:true,rate:.22},Umbrella:{dmg:14,reach:2.6}};
const FIREARMS=['Pistol','Revolver','Uzi','SMG','Shotgun','Carbine'];
function ammoFor(w=G.s.weapon){G.s.ammoByWeapon??={};if(!G.s._ammoMigrated){const current=G.s.weapon||'Fists';if(G.s.ammoByWeapon[current]==null)G.s.ammoByWeapon[current]=G.s.ammo||0;G.s._ammoMigrated=true}return G.s.ammoByWeapon[w]??0}
function addAmmo(w,n){G.s.ammoByWeapon??={};G.s.ammoByWeapon[w]=(G.s.ammoByWeapon[w]??0)+n;if(w===G.s.weapon)G.s.ammo=G.s.ammoByWeapon[w]}
function spendAmmo(w){G.s.ammoByWeapon[w]=Math.max(0,ammoFor(w)-1);if(w===G.s.weapon)G.s.ammo=G.s.ammoByWeapon[w]}
const acts=document.getElementById('acts'),btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;acts.append(b);return b};
const hitBtn=btn('Punch',attack),swapBtn=btn('Weapon',()=>{const o=G.s.owned||['Fists'];G.s.weapon=o[(o.indexOf(G.s.weapon||'Fists')+1)%o.length];save()});G.attack=attack;
const bubble=document.createElement('div');bubble.style.cssText='position:fixed;transform:translate(-50%,-100%);background:#000c;border-radius:9px;padding:4px 9px;font:700 12px system-ui;pointer-events:none;white-space:nowrap';bubble.hidden=true;document.body.append(bubble);
const tracer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#fff2a0'}));tracer.visible=false;tracer.frustumCulled=false;G.scene.add(tracer);
let cool=0,swing=0,shotT=0,speaker=null,bubbleT=0,quiet=3;
function bark(n,text){speaker=n;bubble.textContent=text;bubbleT=2.6}
G.hurt=(n,dmg,car)=>{n.hp=(n.hp??100)-dmg;n.brave??=Math.random()<.45;
 if(n.hp<=0){n.down=8;n.angry=false;n.g.rotation.x=-1.5;n.g.position.y=.3;bark(n,'Ughh…');if(car)G.crime?.(1,'Hit and run.')}
 else if(n.brave){n.angry=true;bark(n,pick(['Oh, you want smoke?','Big mistake!','Catch these hands!']))}else{n.angry=false;n.speed=6;bark(n,'Help! Somebody!')}};
function attack(){if(!G.playing||G.car||cool>0)return;if(G.swim==='moving')return say('Tread still to shoot.',1);G.assist?.(fists[G.s.weapon||'Fists']);const w=fists[G.s.weapon||'Fists'],h=G.hero.position,face=G.hero.rotation.y,fx=Math.sin(face),fz=Math.cos(face);
 if(w.gun){if(!ammoFor())return say('Out of ammo. Ammo & Supply sells more.',2);spendAmmo(G.s.weapon);G.deadlyForceUntil=Date.now()+15000;G.recoil=1}cool=w.rate||(w.gun?.45:.4);swing=.28;
 let best=null,bd=w.reach;for(const n of G.people||[]){if(n.down)continue;const dx=n.g.position.x-h.x,dz=n.g.position.z-h.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>(w.gun?.96:.3)){bd=d;best=n}}
 if(w.gun){const end=best?best.g.position:{x:h.x+fx*w.reach,z:h.z+fz*w.reach};tracer.geometry.setFromPoints([new T.Vector3(h.x,1.6,h.z),new T.Vector3(end.x,1.6,end.z)]);tracer.visible=true;shotT=.08;G.crime?.(1,'Shots fired.',true)}
 if(best){G.hurt(best,w.dmg);if(w.gun||G.s.weapon==='Bat')G.deadlyForceUntil=Date.now()+15000;if(!w.gun&&Math.random()<.12)G.crime?.(1,'Assault.')}}
addEventListener('keydown',e=>{if(e.key==='f')attack()});
const shop=()=>panel('AMMO & SUPPLY','Firearms, ammunition and optional sight upgrades. Every firearm includes usable iron sights at no extra cost.',[
 ['Pistol + 24 rounds — $120',()=>buy('Pistol',120,24)],['Revolver + 18 rounds — $160',()=>buy('Revolver',160,18)],['Uzi + 60 rounds — $220',()=>buy('Uzi',220,60)],['SMG + 60 rounds — $285',()=>buy('SMG',285,60)],['Shotgun + 24 rounds — $280',()=>buy('Shotgun',280,24)],['Carbine + 90 rounds — $360',()=>buy('Carbine',360,90)],['Bat — $20',()=>buy('Bat',20)],['Ammo for equipped firearm — $25',()=>buy(null,25,24)],['Red-dot optic — $95',()=>buyAttachment('optic','Red Dot',95)],['2× optic — $160',()=>buyAttachment('optic','2× Scope',160)],['Holographic sight — $125',()=>buyAttachment('optic','Holographic',125)],['🎯 Shooting range — $5',()=>range()],['Snack (restore health) — $5',()=>{if(G.s.cash<5)return say('Not enough cash.');G.s.cash-=5;G.s.hp=100;save()}]]);
function buy(item,cost,ammo=0){if(G.s.cash<cost)return say('You need $'+cost+'.');const target=item||G.s.weapon;if(ammo&&!FIREARMS.includes(target))return say('Buy a firearm before purchasing ammunition.');const o=G.s.owned||=['Fists'];if(item&&o.includes(item)&&!ammo)return say('You already have it.');G.s.cash-=cost;if(item){if(!o.includes(item))o.push(item);if(FIREARMS.includes(item))G.s.weapon=item}if(ammo)addAmmo(target,ammo);G.s.ammo=ammoFor();save();say((item||'Ammo for '+target)+' purchased.')}
function buyAttachment(slot,value,cost){const w=G.s.weapon;if(!FIREARMS.includes(w)||!(G.s.owned||[]).includes(w))return say('Buy and equip a firearm first.');if(G.s.cash<cost)return say('You need $'+cost+'.');G.s.attachments??={};G.s.attachments[w]??={optic:'Iron Sights'};if(G.s.attachments[w][slot]===value)return say('That upgrade is already installed.');G.s.cash-=cost;G.s.attachments[w][slot]=value;save();say(value+' installed on your '+w+'.')}
G.hooks.push((dt,t)=>{cool-=dt;const h=G.hero.position;hitBtn.hidden=swapBtn.hidden=true;G.combatLabel=fists[G.s.weapon]?.gun?'Shoot':G.s.weapon==='Bat'?'Swing':'Punch';G.s.ammo=ammoFor();
 const held=G.car?'':G.s.weapon;for(const k in models)models[k].visible=k===held;if(models[held]){const idle=Math.sin(t*1.35)*.035,two=['Uzi','SMG','Shotgun','Carbine'].includes(held);G.hero.arms[1].rotation.x=(held==='Bat'?-.7:two?-1.05:-1.35)+idle;G.hero.arms[0].rotation.x=two?-.8+idle*.6:0;}if(swing>0){swing-=dt;G.hero.arms[1].rotation.x=-1.6}if(shotT>0&&(shotT-=dt)<=0)tracer.visible=false;
 if(!G.car){const d=PLACES.guns.door;if(Math.hypot(d.x-h.x,d.z-h.z)<4.5)G.action={label:'Shop',run:shop}}
 let near=null,nd=7;for(const n of G.people||[]){const p=n.g.position;
  if(n.down){if((n.down-=dt)<=0){n.down=0;n.hp=100;n.g.rotation.x=0;p.y=0;n.tx=p.x;n.tz=p.z}continue}
  const dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;
  if(n.angry&&n.armed&&d<16&&!G.car){n.g.rotation.y=Math.atan2(dx,dz);n.g.arms[1].rotation.x=-1.55;walk(n.g,false,t);n.cool=(n.cool||1)-dt;if(n.cool<=0){n.cool=1.4;if(Math.random()<.55){G.s.hp=(G.s.hp??100)-9;say('Shots! You are hit.',1)}else say('A shot flies past.',1)}continue}
  if(n.angry){if(d>24||G.car){n.angry=false;n.tx=p.x;n.tz=p.z;continue}n.g.rotation.y=Math.atan2(dx,dz);if(d>1.6)move(p,dx/d*5.5*dt,dz/d*5.5*dt);walk(n.g,d>1.6,t);n.cool=(n.cool||0)-dt;n.g.arms[1].rotation.x=n.cool>.7?-1.6:-.9;if(d<=1.9&&n.cool<=0){n.cool=1;G.s.hp=(G.s.hp??100)-5;say('You got hit!',1);G.report?.('assault',n,n.g.position);G.events?.emit('crime',{stars:1,why:`${n.name||'An NPC'} assaulted the player.`,source:'npc-assault'});G.events?.emit('assault',{attacker:n,victim:'player',position:{x:h.x,z:h.z}});if(G.s.hp<=0){n.angry=false;G.hospital?.('You got knocked out.')}}}
  else if(d<nd){nd=d;near=n}}
 if((quiet-=dt)<0&&near){bark(near,pick(barks));quiet=5+Math.random()*6}
 if((G.s.hp??100)<100&&!(G.people||[]).some(n=>n.angry))G.s.hp=Math.min(100,(G.s.hp??100)+dt*2);
 bubbleT-=dt;bubble.hidden=bubbleT<=0||!speaker;if(!bubble.hidden){const v=speaker.g.position.clone();v.y+=2.8;v.project(G.camera);bubble.hidden=v.z>1;bubble.style.left=(v.x*.5+.5)*innerWidth+'px';bubble.style.top=(.5-v.y*.5)*innerHeight+'px'}});

/* ---------- visible, hand-fitted third-person weapon models ---------- */
const part=(g,c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,metalness:.35,roughness:.55}));m.position.set(x,y,z);g.add(m);return m};
const models={};
function makeModel(name){const g=new T.Group(),metal='#394452',dark='#171d27',wood='#8b6847';if(name==='Bat'){part(g,wood,0,-.45,.15,.18,.18,1.15);part(g,'#d4b27a',0,.1,.15,.26,.25,.28)}else if(name==='Umbrella'){part(g,'#444',0,-.35,.1,.08,.08,.8);part(g,'#222',0,.08,.1,.5,.08,.5)}else{const long=['Shotgun','Carbine'].includes(name),smg=['Uzi','SMG'].includes(name),len=long?1.15:smg?.72:.48;part(g,metal,0,-.12,-.12,smg?.3:.24,.2,len);part(g,dark,0,-.28,-.02,.16,.28,.22);part(g,metal,0,-.08,-.12,.08,.08,len+.35);part(g,dark,0,-.39,-.02,.09,.28,.12);part(g,metal,0,-.02,-len*.48,.13,.08,.1);if(long)part(g,wood,0,-.12,.38,.22,.18,.48);if(name==='Revolver')part(g,dark,0,-.06,.04,.24,.2,.2);if(name==='Shotgun')part(g,dark,0,-.28,.15,.12,.25,.28)}return g}
for(const n of ['Bat','Pistol','Revolver','Uzi','SMG','Shotgun','Carbine','Umbrella']){models[n]=makeModel(n);models[n].visible=false;G.hero.arms[1].add(models[n])}
/* ---------- San Andreas style weapon wheel ---------- */
const wheel=document.createElement('div');wheel.hidden=true;wheel.style.cssText='position:fixed;inset:0;z-index:16;background:#000a';document.body.append(wheel);
const ICON={Fists:'👊',Bat:'🏏',Pistol:'🔫',Revolver:'🎯',Uzi:'💥',SMG:'⚡',Shotgun:'🛡️',Carbine:'🎯',Umbrella:'☂️'};
swapBtn.onclick=()=>{if(G.car||!G.playing)return;const own=G.s.owned||['Fists'],names=Object.keys(ICON);wheel.replaceChildren();
 const mid=document.createElement('div');mid.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;font:800 13px system-ui';mid.innerHTML=`${G.s.weapon||'Fists'}<br>Ammo ${ammoFor()}`;wheel.append(mid);
 names.forEach((n,i)=>{const a=i/names.length*6.283-1.571,b=document.createElement('button'),has=own.includes(n);b.style.cssText=`position:absolute;left:calc(50% + ${Math.cos(a)*120}px - 40px);top:calc(50% + ${Math.sin(a)*120}px - 40px);width:80px;height:80px;border-radius:50%;font-size:12px;opacity:${has?1:.4};border:3px solid ${n===(G.s.weapon||'Fists')?'#ffc93c':'#fff5'}`;b.innerHTML=`<span style="font-size:26px">${ICON[n]}</span><br>${n}`;b.onclick=e=>{e.stopPropagation();if(!has)return say('Buy the '+n+' at Ammo & Supply (orange light).');G.s.weapon=n;wheel.hidden=true;save()};wheel.append(b)});
 wheel.hidden=false};
wheel.onclick=()=>wheel.hidden=true;G.openWheel=()=>swapBtn.onclick();
/* ---------- the gun store you can see from anywhere ---------- */
{const d=PLACES.guns.door,col=new T.Mesh(new T.CylinderGeometry(.9,.9,44,10,1,true),new T.MeshBasicMaterial({color:'#ff8a3d',transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false,fog:false}));col.position.set(d.x,28,d.z);G.scene.add(col)}
/* ---------- shooting range mini game ---------- */
function range(){if(G.s.cash<5)return say('The range costs $5.');G.s.cash-=5;const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:17;background:#101722f8;touch-action:none;font:800 16px system-ui';document.body.append(box);
 const top=document.createElement('div'),tg=document.createElement('button');top.style.cssText='text-align:center;padding:10px';tg.textContent='🎯';tg.style.cssText='position:absolute;width:70px;height:70px;border-radius:50%;font-size:40px;padding:0';box.append(top,tg);
 let hits=0,shots=0,left=20;const jump=()=>{tg.style.left=Math.random()*(innerWidth-90)+10+'px';tg.style.top=Math.random()*(innerHeight-130)+50+'px'},text=()=>top.textContent=`Range · ${left}s · Hits ${hits}/${shots}`;
 box.onpointerdown=e=>{if(left<=0)return;shots++;if(e.target===tg){hits++;jump()}text()};jump();text();
 const move=setInterval(jump,1100),clock=setInterval(()=>{left--;text();if(left>0)return;clearInterval(move);clearInterval(clock);const pay=hits>=12?hits*2:0;G.s.cash+=pay;save();top.textContent=`${hits} hits. ${pay?'Paid $'+pay:'12 hits to get paid.'} Tap to leave.`;tg.remove();setTimeout(()=>box.onpointerdown=()=>box.remove(),600)},1000)}
