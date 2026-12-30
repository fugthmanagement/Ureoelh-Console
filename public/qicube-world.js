// Island war: sites, camps, villages, mainland landings and GOAP-driven people.
// People are plain records saved with the game; a 3D body is only built when you are close (kind to phones).
import './cardinal-habitat.js?v=1';
import {plan,goalFor,ACTIONS} from './qicube-goap.js?v=2';
const LOW=-29,hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NAMES=['Vex','Jin','Raka','Tor','Dael','Ko','Han','Muyeol','Seok','Yun','Gwang','Lian','Shen','Bo','Ryu','Hae','Cheon','Dan','Mira','Sora'];
/* what each village survivor says, by danger and by your shame */
const LINES={
 'Elder Mok':[['Five of us breathe. Keep the fire lit and we will hold this cliff.','The cliff keeps the sea out. Discipline will keep the rest.'],['You spared the storm only to bring the butcher\'s blade to our hearth.'],['Lanterns down. They are moving on the switchback!'],['Behind Hwan! Do not let them break the line twice.'],['Even in terror, I know what kind of monster walks with us.']],
 'Seo Rin':[['Clear wind off the sea. If they scout the road, I will catch the glint.','Smoke from the lower forest means they have not packed up.'],['Keep your eyes off me. I have seen that look on raiders before.'],['Three, maybe more, past the stakes. They are coming up.'],['Watch the flanks! One is trying to slip past the huts.'],['Do your worst to them. Do not expect me to cover your back.']],
 'Old Smith Bae':[['Cold iron still remembers the hammer. Bring timber when you can.'],['My apprentice died clean. Do not ask me to temper steel for you.'],['Forge banked. If they reach the gate, grab what you can.'],['Hold the center! I will keep the posts standing!'],['You cut down men on their knees. You are no better than the camp.']],
 'Little Dal':[['The thunder is quieter when you are here. Are we staying?'],['Don\'t come near the well... please.'],['Someone is shouting down the road! Elder Mok!'],['I am staying down here! Hurry back!'],['You are the scary one now...']],
 'Guard Hwan':[['Want to learn not to die again? Spar beside any of us.','Footwork saves qi. Panic wastes it.'],['Your stance is sharp, kid, but your soul is turning crooked.'],['Sword out. Nobody crosses the choke without bleeding.'],['On your left! Keep them off the huts!'],['Save the executioner act. Fight like a martial artist!']]};
export function init(Q){
 const {T,scene,box,put,unit,ball,V,hero,folk,EX}=Q;
 const H=globalThis.CardinalHabitat,habitats=H.createRegistry({maxPlans:24});const W=Q.world={habitats,rigs:new Map(),props:new Map(),hooks:[],onSeen:[],social:null,identity:null,onDeath:[],alert:0,ashMorale:60};
 let cur=null,S=null;
 const ground=x=>Q.ground(x);
 /* ---------- the lower island ---------- */
 box(scene,'#3b5030',219,-30.06,0,222,2,262);box(scene,'#c2ad7d',322,-29.9,0,18,2,262);
 for(let i=0;i<90;i++){const x=rnd(195,305),z=rnd(-126,126);box(scene,'#4a3222',x,LOW+1.1,z,.5,2.2,.5);put(scene,new T.ConeGeometry(1,1,7),'#24452f',x,LOW+3.4,z,2,3.6,2)}
 /* mainland beachheads: stakes, banners and a signal fire that burns hotter before a landing */
 const BEACH=[-60,0,60].map((z,i)=>{const g=new T.Group();g.position.set(312,LOW,z);for(const s of [-1,1]){box(g,'#4b3322',-1.8,1.4,s*2.8,.26,2.8,.26);box(g,'#8b1e2b',-1.5,2.3,s*2.8,.08,1.1,.85)}
  box(g,'#474c54',0,.25,0,2.4,.5,2.4);const flame=put(g,ball,'#ff7b29',0,1.3,0,.4,.7,.4,'#ff4500');scene.add(g);return{x:312,z,flame,i}});
 /* ---------- site scoring ---------- */
 const NODES=[];for(const x of [144,190,236,282])for(const z of [-90,-45,0,45,90])NODES.push({id:`${x}_${z}`,x,z});
 function score(n,kind){const near=Object.values(S.sites).filter(s=>s.status==='active').reduce((m,s)=>Math.min(m,hyp(s.x-n.x,s.z-n.z)),999);
  if(near<40)return-999;return 50+(kind==='village'?(n.x<200?20:0)+(Math.abs(n.z)<50?12:0)+Math.min(20,near/5):(n.x>180?14:0)+(Math.abs(n.z)>40?16:0))+rnd(0,8)}
 /* ---------- anchors and scenery ---------- */
 const A=(s,k)=>{const o={gate:[-24,0],watch:[-17,-8],fire:[0,0],crate:[8,6],leader:[13,-4],tentA:[2,-13],tentB:[4,13],escape:[30,0],rally:[-5,0]}[k];return{x:s.x+o[0],z:s.z+o[1]}};
 function fireProp(g,x,z){for(let a=0;a<6.28;a+=.8)box(g,'#55524a',x+Math.cos(a)*1.4,.22,z+Math.sin(a)*1.4,.5,.44,.45);put(g,ball,'#ff7b29',x,.7,z,.5,.8,.5,'#ff4500')}
 function tent(g,x,z,w,h,c){const t=new T.Group();t.position.set(x,0,z);for(const s of [-1,1]){const r=box(t,c,s*w*.27,h*.7,0,w*.7,.2,w);r.rotation.z=-s*.6}box(t,'#3a281d',0,h*1.02,0,.2,.2,w+.3);box(t,c,0,h*.4,-w*.45,w*.9,h*.8,.18);g.add(t)}
 function build(s){const g=new T.Group(),ruin=new T.Group(),crates=[],puffs=[];g.position.set(s.x,LOW,s.z);ruin.position.copy(g.position);
  if(s.kind==='camp'){const red=s.side==='mainland'?'#31405c':'#6b2429';
   for(const z of [-4.2,4.2])box(g,'#3b2416',-24,1.9,z,.42,3.8,.42);box(g,'#4d3221',-24,3.6,0,.32,.32,9);box(g,s.side==='mainland'?'#8b1e2b':'#7a1f2b',-23.8,2.6,0,.08,1.4,1.2);
   for(const [x,z] of [[-18.3,-9.3],[-15.7,-9.3],[-18.3,-6.7],[-15.7,-6.7]])box(g,'#3b2416',x,2.4,z,.22,4.8,.22);box(g,'#6e5239',-17,3.3,-8,3.1,.24,3.1);put(g,ball,'#ffb347',-15.8,4.6,-6.8,.22,.3,.22,'#ff8822');
   fireProp(g,0,0);tent(g,13,-4,6,3,red);tent(g,2,-13,4.2,2.2,'#5c5246');tent(g,4,13,4.2,2.2,'#4d4842');
   for(const [x,z,w] of [[8,6,1.3],[9.7,6.8,1],[8.6,4.4,1.1]])crates.push(box(g,'#7b5838',x,w/2,z,w,w,w));box(g,'#3b2416',6.4,.9,7.6,1.8,.14,.16);for(let i=0;i<4;i++)box(g,'#cfd8e3',5.9+i*.35,1.3,7.6,.08,1.1,.04);
   for(const z of [-3,3]){box(g,'#4a3222',30,1.1,z,.22,2.2,.22);put(g,ball,'#ff9a3c',30,2.3,z,.18,.24,.18,'#ff6a00')}}
  else{const village=H.village({id:s.id,name:s.name,x:0,z:0,homes:4,radius:12});for(const lot of village.homes){const b=habitats.register(lot),[w,d,h]=b.size,x=lot.x,z=lot.z,house=new T.Group();house.position.set(x,0,z);house.userData.habitatId=b.id;box(house,b.palette[0],0,h/2,0,w,h,d);box(house,b.palette[2],0,h+.4,0,w+.6,.75,d+.6);box(house,b.palette[2],0,1.1,d/2+.05,1.15,2.2,.12);for(const side of [-1,1])box(house,b.palette[3],side*w*.3,1.65,d/2+.06,.8,.8,.11);g.add(house)}fireProp(g,0,0);for(const x of [-13,13])box(g,'#ffd98a',x,2,0,.3,.3,.3)}
  box(ruin,'#231f20',0,.1,0,7,.2,6);for(const [x,z,h] of [[-2.4,-2,1.4],[2.5,-1.8,1],[-2,2.3,1.2],[2.3,2.2,.7]]){const p=box(ruin,'#1b1718',x,h/2,z,.26,h,.26);p.rotation.z=x*.08}box(ruin,'#261d1a',.2,.3,.9,3.4,.22,.24);
  const smoke=new T.MeshBasicMaterial({color:'#373b42',transparent:true,opacity:.35,depthWrite:false});for(let i=0;i<5;i++){const m=new T.Mesh(ball,smoke);ruin.add(m);puffs.push(m)}
  scene.add(g,ruin);return{g,ruin,crates,puffs}}
 /* ---------- records ---------- */
 const siteOf=r=>S.sites[r.site],live=r=>!r.dead&&!r.gone&&!r.yielded;
 const membersOf=id=>S.recs.filter(r=>r.site===id&&live(r));
 function newRec(site,side,role,x,z,rank,extra={}){const r={id:++S.nid,site,side,role,x,z,hx:x,hz:z,rank:clamp(rank|0,0,Q.maxStep),hp:1,boss:role==='captain',name:pick(NAMES)+' '+pick(NAMES),...extra};S.recs.push(r);return r}
 function found(kind,node,side,name,quiet){const id='s'+(++S.nid),s=S.sites[id]={id,kind,side,x:node.x,z:node.z,name:name||(kind==='village'?pick(['Reed','Pine','Salt','Crane','Stone','Willow'])+' Hamlet':pick(['Black Fang','Red Creek','Night Owl','Broken Spear','Iron Ridge'])+' Camp'),status:'active',alert:0,morale:kind==='village'?65:85,supplies:3,leaderAlive:true,reinf:2,raidCool:120};
  const base=Math.max(0,Q.state.step-1),roles=kind==='village'?['guard','guard','scout','elder','child']:['captain','lookout','patrol','patrol','guard','guard'];
  roles.forEach((role,i)=>{const at=kind==='village'?{x:s.x+rnd(-9,9),z:s.z+rnd(-9,9)}:A(s,{captain:'leader',lookout:'watch',patrol:i%2?'gate':'fire',guard:i%2?'crate':'tentA'}[role]);newRec(id,side,role,at.x,at.z,base+(role==='captain'?3:role==='child'?-9:i%2))});
  if(!quiet)Q.say(`${s.name} rises on the island.`,4);return s}
 function fresh(){const s={nid:0,sites:{},recs:[],timer:240,wave:0,ashMorale:60,aimed:null,life:0};S=s;
  found('camp',{x:144,z:0},'bandit','Iron Road Camp',true);const cap=s.recs.find(r=>r.boss);cap.name='Iron-Jaw Ko';
  found('camp',{x:236,z:90},'bandit',null,true);found('village',{x:236,z:-45},'village','Reed Hamlet',true);return s}
 function reset(){for(const [id,rig] of W.rigs){scene.remove(rig.g);rig.tag.remove();const i=EX.actors.indexOf(rig);if(i>=0)EX.actors.splice(i,1)}W.rigs.clear();for(const p of W.props.values())scene.remove(p.g,p.ruin);W.props.clear();
  cur=Q.state;S=cur.world?.recs?(cur.world):(cur.world=fresh());for(const r of S.recs){r.foe=null;r.think=0;r.plan=null;if(r.order&&Number.isFinite(r.order.until))r.order.until=Q.clock+5}W.S=S}
 /* ---------- bodies ---------- */
 const maxHp=r=>(r.side==='village'?80:70)*Q.power(r.rank)*(r.boss?1.65:1)*(r.role==='child'?.4:1);
 const robe=r=>r.side==='mainland'?'#1f2633':r.side==='village'?'#385e73':r.boss?'#591a22':'#2d2529';
 function body(r){const g=Q.person(robe(r),r.name);g.rec=r;g.pos.set(r.x,ground(r.x),r.z);g.rank=r.rank;g.max=maxHp(r);g.hp=g.max*r.hp;g.armed=r.role!=='child'&&r.role!=='elder';g.sword.visible=g.armed;if(r.boss)g.g.scale.setScalar(1.14);if(r.role==='child')g.g.scale.setScalar(.7);W.rigs.set(r.id,g);EX.actors.push(g);return g}
 function unbody(id){const g=W.rigs.get(id);if(!g)return;scene.remove(g.g);g.tag.remove();W.rigs.delete(id);const i=EX.actors.indexOf(g);if(i>=0)EX.actors.splice(i,1)}
 /* ---------- who fights whom ---------- */
 const sideOf=a=>a===hero?'hero':a.rec?a.rec.side:a.enemy?'bandit':'village';
 function hostile(r,t){const a=r.side,b=sideOf(t);if(t.rec&&(!live(t.rec)||t.rec===r))return false;if(t.down>0)return false;if(a==='mainland'&&b==='mainland')return !!(t.rec&&feud(r.house,t.rec.house));if(a===b)return false;
  if(b==='hero')return !!r.angry;if(t.rec&&(r.org&&t.rec.org===r.org))return false;
  if(a==='player')return b==='mainland'||b==='bandit';if(b==='player')return a!=='village';return true}
 EX.targets=a=>{const out=[];for(const g of W.rigs.values()){if(g===a||g.down>0||!g.g.visible)continue;
   if(a===hero){if(g.rec.side!=='player'&&!(g.rec.side==='village'&&!g.rec.angry))out.push(g);else if(Q.sparring===g)out.push(g)}
   else if(a.rec){if(Q.sparring===a?false:hostile(a.rec,g))out.push(g)}}
  if(a.rec){if(Q.sparring===a||a.rec.angry)out.push(hero);if(a.rec.side!=='village'&&a.rec.side!=='player')out.push(...folk,...Q.raiders.filter(()=>a.rec.side==='mainland'))}
  if(a===hero?false:a.rec&&a.rec.side!=='village'&&a.rec.side!=='player')out.push(...(Q.undead||[]).filter(u=>!u.away&&!u.dom&&!(u.down>0)));
  return out};
 EX.foes=a=>[...W.rigs.values()].filter(g=>(g.rec.side==='mainland'||g.rec.side==='bandit')&&live(g.rec));
 /* ---------- morale ---------- */
 const morale=(s,d)=>{if(s)s.morale=clamp(s.morale+d,0,100)};
 function die(r,by){const s=siteOf(r);r.dead=true;r.hp=0;if(s){if(r.boss){s.leaderAlive=false;morale(s,-35);Q.say(`${r.name}, captain of ${s.name}, falls! Their nerve breaks.`,4.5)}else morale(s,-15)}
  if(r.boss&&s?.name==='Iron Road Camp')(Q.state.cleared||={})[3]=1e9;for(const f of W.onDeath)f(r,by);for(const m of membersOf(r.site))m.think=0}
 EX.fall=(g,by)=>{const r=g.rec;g.hp=0;
  if(Q.sparring===g){Q.spar(null);g.hp=g.max;Q.say(`${r.name}: "Enough. Well fought."`,4);Q.gain(30+r.rank*8);r.bond=(r.bond||0)+10;return}
  if(by===hero&&r.subdue){r.yielded=true;r.subdued=true;r.angry=false;g.hp=g.max*.1;r.hp=.1;const s=siteOf(r);if(r.boss&&s){s.leaderAlive=false;s.morale=Math.min(s.morale,25);if(s.name==='Iron Road Camp')(Q.state.cleared||={})[3]=1e9}Q.say(`You subdue ${r.name} without killing them.`,4);Q.gain(20+r.rank*10);Q.save();return}
  if(r.yielded&&by===hero){const s=siteOf(r);Q.state.shame=(Q.state.shame||0)+1;Q.state.step=Math.max(Q.state.step&~3,Q.state.step-1);Q.state.qi=Math.floor((Q.state.qi||0)*.5);hero.rank=Q.state.step;hero.max=100*Q.power(Q.state.step);hero.hp=Math.min(hero.hp,hero.max);morale(s,s?.leaderAlive?10:-20);Q.say(`You killed someone who had yielded. Shame: ${Q.shameName()}. You lose some cultivation, never your realm.`,6)}
  else if(by===hero){Q.gain(25+r.rank*10);Q.state.silver=(Q.state.silver||0)+3+r.rank*2+(r.boss?60:0);if(Math.random()<.4||r.boss)Q.state.herbs=(Q.state.herbs||0)+1}
  die(r,by);g.down=4;setTimeout(()=>{if(r.dead)unbody(r.id)},4000);Q.save()};
 /* ---------- movement: the only way up the mountain is the road ---------- */
 function via(x,tx,tz){if(tx<108&&x>=108)return[106,Q.roadZ(106)];if(tx<x-6&&x<108&&x>50)return[x-5,Q.roadZ(x-5)];if(x<52&&tx>=108)return[54,0];if(x>=52&&x<108&&tx>x+6)return[x+5,Q.roadZ(x+5)];return[tx,tz]}
 function go(r,g,tx,tz,v,dt){const [wx,wz]=via(r.x,tx,tz),dx=wx-r.x,dz=wz-r.z,d=hyp(dx,dz);if(hyp(tx-r.x,tz-r.z)<1.3)return true;if(d<.01)return false;const k=Math.min(d,v*dt)/d;if(g){Q.step(g,dx*k,dz*k);g.face=Math.atan2(-dx,-dz);r.x=g.pos.x;r.z=g.pos.z}else{r.x+=dx*k;r.z+=dz*k}return false}
 /* ---------- thinking ---------- */
 function seeFoe(r){let best=null,bd=r.side==='mainland'?30:r.angry||r.side==='player'?22:16;const storm=Q.storm;if(r.role==='lookout')bd=storm?14:32;
  for(const o of S.recs){if(o===r||!live(o)||o.side===r.side)continue;const d=hyp(o.x-r.x,o.z-r.z);if(d<bd&&hostileRec(r,o)){bd=d;best=o}}
  const hd=hyp(hero.pos.x-r.x,hero.pos.z-r.z);if(r.angry&&!hero.down&&hd<Math.max(bd,r.role==='lookout'?bd:20)){best='hero'}
  return best}
 function hostileRec(a,b){if(a.org&&a.org===b.org)return false;if(a.side==='mainland'||b.side==='mainland')return true;if(a.side==='player')return b.side==='bandit';if(b.side==='player')return a.side==='bandit';return a.side==='bandit'&&b.side==='village'||a.side==='village'&&b.side==='bandit'}
 function facts(r,s,foe){return{alert:s?.alert||0,canYield:r.hp<.3&&!r.boss&&r.side!=='village'&&r.side!=='player'&&(s?.morale??50)<65,broken:!!s&&(s.morale<20||!s.leaderAlive&&s.morale<45),shaken:!!s&&s.morale<40&&r.hp>=.3&&r.side==='bandit',
  lookout:r.role==='lookout',patroller:r.role==='patrol',captain:r.boss,scout:r.role==='scout',child:r.role==='child',fighter:r.role==='guard'||r.role==='captain',hasFoe:!!foe,warned:r.role==='lookout'&&(s?.alert||0)>1,suppliesLow:!!s&&s.supplies<1,bold:(s?.morale??60)>60,ready:false,atTarget:false}}
 function target(r){const s=r.obj&&S.sites[r.obj];if(s&&s.status==='active')return s;const list=Object.values(S.sites).filter(q=>q.status==='active'&&q.side!==r.side);list.sort((a,b)=>hyp(a.x-r.x,a.z-r.z)-hyp(b.x-r.x,b.z-r.z));r.obj=list[0]?.id||null;return list[0]||{x:6,z:0,id:null}}
 function act(r,g,dt){const s=siteOf(r);r.think=(r.think||0)-dt;
  if(r.think<=0){r.think=.8+Math.random()*.3;r.foe=seeFoe(r);const f=facts(r,s,r.foe);r.plan=plan(f,goalFor(r.side==='player'?'village':r.side,r.side==='player'?{...f,alert:f.hasFoe?1:0,fighter:true}:f),ACTIONS[r.side==='player'?'village':r.side])}
  if(r.hp<(r.seen??r.hp)-.001&&!r.foe){r.think=0;let bd=20;for(const o of S.recs)if(o!==r&&live(o)&&o.side!==r.side&&hostileRec(r,o)){const d=hyp(o.x-r.x,o.z-r.z);if(d<bd){bd=d;r.foe=o}}}r.seen=r.hp;
  if(r.foe&&r.foe!=='hero'&&!live(r.foe))r.foe=null;
  let id=r.plan?.[0];if(r.foe&&r.role!=='child'&&id!=='yield'&&id!=='flee'&&id!=='alarm')id='fight';if(!r.foe&&!['march','sack','plunder','yield','flee','retreat','hide','shelter','alarm'].includes(id)&&!(r.side==='mainland'&&r.obj)&&W.faction?.work(r,g,dt))return;if(!id)return;const foe=r.foe==='hero'?hero:r.foe?W.rigs.get(r.foe.id):null;
  if(id==='fight'&&r.foe){if(g&&foe){Q.fight(g,foe,dt,[g]);r.x=g.pos.x;r.z=g.pos.z}else if(r.foe!=='hero'){const o=r.foe;if(go(r,g,o.x,o.z,3,dt)||hyp(o.x-r.x,o.z-r.z)<2){o.hp-=dt*.12*Q.power(r.rank)/Q.power(o.rank);o.angry=true;if(o.hp<=0&&!o.dead)die(o,r)}}return}
  if(id==='yield'){r.yielded=true;r.angry=false;if(g){g.block=false;g.swing=0;g.foe=null}morale(s,-6);Q.say(`${r.name}: "I yield!"`,4);return}
  if(id==='flee'){const e=s?A(s,'escape'):{x:320,z:r.z};if(go(r,g,e.x,e.z,4.4,dt)){r.gone=true;if(g)unbody(r.id)}return}
  if(id==='retreat'&&s){const p=A(s,'fire');go(r,g,p.x+3,p.z,3.6,dt);return}
  if(id==='alarm'&&s){s.alert=2;r.plan=null;r.think=.1;Q.say(`${r.name} sounds the alarm at ${s.name}!`,3);for(const m of membersOf(s.id)){m.think=0;if(r.foe==='hero')m.angry=true}return}
  if(id==='march'){const t=target(r);if(go(r,g,t.x+r.id%5-2,t.z+r.id%7-3,3.2,dt))r.plan.shift();return}
  if(id==='sack'||id==='plunder'){const t=target(r);if(!t.id){return}t.alert=2;if((r.loot=(r.loot||0)+dt)>18&&!membersOf(t.id).some(m=>m.role!=='child'&&m.role!=='elder')){r.loot=0;if(t.supplies>0){t.supplies--;if(s)s.supplies=Math.min(3,s.supplies+1)}else ruin(t,r.side)}return}
  if(id==='patrol'&&s){const route=[A(s,'gate'),A(s,'fire'),{x:s.x-34,z:s.z+(s.x<160?0:6)}];if(r.wait>0){r.wait-=dt;return}const p=route[(r.wp||0)%3];if(go(r,g,p.x,p.z,2.2,dt)){r.wp=(r.wp||0)+1;r.wait=1.4}return}
  if(id==='watch'&&s){const p=A(s,'watch');if(go(r,g,p.x+1.8,p.z+1.8,2.4,dt)&&g)g.face=Math.PI/2;return}
  if(id==='command'&&s){const p=A(s,'leader');go(r,g,p.x-4,p.z,2,dt);return}
  if(id==='hide'||id==='shelter'){const p=s?{x:s.x+(id==='hide'?2:-8),z:s.z+(id==='hide'?2:-8)}:r;if(go(r,g,p.x,p.z,3.4,dt)&&g)r.pose='cower';return}
  if(id==='warn'||id==='rally'){const p=s?{x:s.x-12,z:s.z}:r;go(r,g,p.x,p.z,3.2,dt);if(s)s.alert=Math.max(s.alert,1);return}
  daily(r,g,s,dt)}
 /* calm life: the same things you can do (W.social adds sparring, lessons, inspecting) */
 function daily(r,g,s,dt){if(W.social?.(r,g,s,dt))return;if(W.schedule?.(r,g,s,dt))return;r.t=(r.t||0)-dt;if(r.t<=0){r.t=rnd(14,34);r.job=pick(['cultivate','pushup','train','rest','stroll']);const c=s?{x:s.x,z:s.z}:{x:r.hx,z:r.hz};r.to={x:c.x+rnd(-7,7),z:c.z+rnd(-7,7)}}
  if(r.to&&!go(r,g,r.to.x,r.to.z,1.8,dt))return;r.pose=r.job==='cultivate'||r.job==='rest'?'sit':r.job==='pushup'?'pushup':r.job==='train'?'train':'';
  if(r.job!=='rest'&&r.job!=='stroll'){r.xp=(r.xp||0)+dt*(r.job==='cultivate'?1:.6);if(r.xp>90+r.rank*30&&r.rank<Q.maxStep){r.xp=0;r.rank++;if(g){g.rank=r.rank;g.max=maxHp(r)}}}
  r.hp=Math.min(1,r.hp+dt*.02)}
 /* ---------- lifecycle ---------- */
 function ruin(s,by){if(s.status!=='active')return;s.status='ruined';s.ruinT=0;s.alert=0;for(const r of S.recs)if(r.site===s.id&&live(r)){r.site=null;r.gone=false}for(const r of S.recs)if(r.obj===s.id){r.obj=null;r.think=0}Q.say(`${s.name} has fallen into ruins.`,4.5);
  if(by==='mainland'&&Math.random()<.6&&Object.values(S.sites).filter(q=>q.status==='active'&&q.side==='mainland').length<6){const out=found('camp',{x:s.x,z:s.z},'mainland','Mainland Outpost',true);s.status='gone';out.morale=80}}
 /* mainland powers: the Emperor fears the champion. Army and Namgung tolerate each other; the Tang trust nobody */
 const HOUSES=['Imperial Army','Namgung Clan','Sichuan Tang Clan'],SPOTS=[[270,-70],[280,45],[210,-95],[255,100],[195,70],[290,-15],[170,-60]];
 const feud=(a,b)=>!!(a&&b&&a!==b&&(a==='Sichuan Tang Clan'||b==='Sichuan Tang Clan'));
 function settle(house){const mine=Object.values(S.sites).filter(s=>s.status==='active'&&s.house===house);if(mine.length>=2)return;const spot=SPOTS.find(([x,z])=>Object.values(S.sites).every(s=>s.status!=='active'||hyp(s.x-x,s.z-z)>38));if(!spot)return;
  const s=found('camp',{x:spot[0],z:spot[1]},'mainland',`${house} ${mine.length?'Branch':'Main Seat'}`,true);s.house=house;for(const r of S.recs)if(r.site===s.id)r.house=house;Q.say(`The ${house} raises a ${mine.length?'branch':'main seat'} on the island!`,6)}
 function wave(){S.wave++;const house=HOUSES[(S.wave-1)%3];settle(house);const beach=BEACH[(S.wave-1)%3],n=Math.min(5,2+(S.wave>>1)),alive=S.recs.filter(r=>r.side==='mainland'&&live(r)).length;if(alive>9)return;
  const list=Object.values(S.sites).filter(s=>s.status==='active'&&s.side!=='mainland').sort((a,b)=>b.x-a.x),t=list[0];
  for(let i=0;i<n;i++){const r=newRec(null,'mainland',i?'raider':'vanguard',beach.x-i*1.6,beach.z+(i-2)*2,Q.state.step+Math.min(3,S.wave/3|0),{obj:t?.id||null,house});r.boss=!i&&S.wave%3===0}
  Q.say(`${house}: wave ${S.wave} lands on the east shore${t?' and marches on '+t.name:''}!`,6)}
 function director(dt){S.timer-=dt;if(S.timer<=0){wave();S.timer=Math.max(90,210-S.wave*8)}
  if((S.life+=dt)<2)return;const step=S.life;S.life=0;const sites=Object.values(S.sites);
  for(const s of sites){if(s.status!=='active')continue;const foes=S.recs.filter(r=>live(r)&&r.side!==s.side&&hyp(r.x-s.x,r.z-s.z)<22),mine=membersOf(s.id);
   if(foes.length){s.alert=2;morale(s,-step*.4)}else{s.alert=0;if(s.morale<(s.supplies>1?100:80))morale(s,step*.5)}
   if(!mine.length&&(s.ruinT=(s.ruinT||0)+step)>20)ruin(s,foes.some(f=>f.side==='mainland')?'mainland':'');
   if(s.kind==='camp'&&foes.length&&mine.length<3&&s.reinf>0){s.reinf--;const p=A(s,'escape');newRec(s.id,s.side,'patrol',p.x,p.z,Q.state.step)}}
  S.recs=S.recs.filter(r=>!r.dead&&!r.gone||r.keep||r.away&&!r.dead);
  const act=sites.filter(s=>s.status==='active');S.born=(S.born||0)+step;
  if(S.born>150){S.born=0;const kind=act.filter(s=>s.kind==='village').length<2&&(Q.state.shame||0)<3?'village':act.filter(s=>s.side==='bandit').length<2?'camp':null;
   if(kind){const best=NODES.map(n=>[score(n,kind),n]).sort((a,b)=>b[0]-a[0])[0];if(best&&best[0]>0)found(kind,best[1],kind==='village'?'village':'bandit')}}
  for(const id of Object.keys(S.sites))if(S.sites[id].status!=='active'&&(S.sites[id].ruinT+=step)>600){const p=W.props.get(id);if(p)scene.remove(p.g,p.ruin);W.props.delete(id);delete S.sites[id]}}
 /* ---------- Ash Village on the cliff ---------- */
 function ash(dt){const bad=Q.raiders.filter(r=>!r.down&&!r.yielded),inv=S.recs.filter(r=>live(r)&&(r.side==='mainland'||r.angry)&&r.x<108),xs=[...bad.map(r=>r.pos.x),...inv.map(r=>r.x)];
  const lvl=xs.some(x=>x<44)?2:xs.some(x=>x<=108&&x<52+40)&&Q.raiders.some(r=>r.camp===undefined)||inv.length?1:0;
  if(lvl>W.alert)Q.say(lvl>1?'Guard Hwan: "On your left! Keep them off the huts!"':'Seo Rin: "Scouts on the bend! They are coming up!"',5);
  if(lvl){if(!W.was)W.shame0=Q.state.shame||0;W.was=true;W.clear=0;if(Q.raiders.some(r=>r.yielded))W.mercy=true}else if(W.was&&(W.clear+=dt)>10){W.was=false;S.ashMorale=clamp(S.ashMorale+(hero.down?-18:12),0,100);const spared=W.mercy&&(Q.state.shame||0)===W.shame0;W.mercy=false;S.outcome=hero.down?'raided':spared?'spared':'won';Q.say(hero.down?'The raiders broke through the village.':spared?'Sparing those who yielded earned quiet respect.':'The village holds. Survivors gather by the fire.',5)}
  W.alert=lvl;const shame=Q.state.shame||0;
  folk.forEach(n=>{const L=LINES[n.name];if(!L)return;n.line=S.outcome==='spared'&&shame<2?'Mercy bought us breathing room today.':pick(shame>1?L[1]:L[0]);
   n.goap=lvl>0&&!n.foe&&n.name!=='Guard Hwan'&&!n.down&&!n.hurtIn;if(n.goap){const p={'Elder Mok':[14,-18],'Seo Rin':lvl<2?[32,0]:[4,21],'Old Smith Bae':[1,8],'Little Dal':[6,9]}[n.name],d=hyp(p[0]-n.pos.x,p[1]-n.pos.z);n.working=false;if(d>.6){const k=Math.min(d,3*dt)/d;Q.step(n,(p[0]-n.pos.x)*k,(p[1]-n.pos.z)*k);n.face=Math.atan2(n.pos.x-p[0],n.pos.z-p[1])}n.cower=d<=.6&&lvl>1}else{n.cower=false;
    const d=hyp(n.pos.x-hero.pos.x,n.pos.z-hero.pos.z);if(shame>1&&!n.armed&&d<2.6&&d>.1)Q.step(n,(n.pos.x-hero.pos.x)/d*dt*1.6,(n.pos.z-hero.pos.z)/d*dt*1.6)}})}
 let crateT=0;
 function loot(){for(const [id,p] of W.props){const s=S.sites[id];if(!s||s.kind!=='camp'||s.status!=='active')continue;for(const c of p.crates){if(!c.visible)continue;if(hyp(s.x+c.position.x-hero.pos.x,s.z+c.position.z-hero.pos.z)>2.6)continue;
    s.supplies=Math.max(0,s.supplies-1);morale(s,-10);s.alert=1;const got=15+(Math.random()*12|0);Q.state.silver=(Q.state.silver||0)+got;Q.state.herbs=(Q.state.herbs||0)+1;Q.boom(.45,900);Q.say(`You take a supply crate from ${s.name}: +${got} silver, +1 herb.`,4);Q.save();return true}}return false}
 /* ---------- every frame ---------- */
 let was=false,fell=false,auraT=0,habitatReport=0;
 EX.tick.push(dt=>{if(Q.state!==cur||!S)reset();director(dt);ash(dt);
  const close=Object.values(S.sites).filter(s=>s.status==='active'&&s.side!=='village'&&hyp(s.x-hero.pos.x,s.z-hero.pos.z)<28);
  if(hero.down>0&&!fell)close.forEach(s=>morale(s,12));fell=hero.down>0;
  if((auraT-=dt)<=0&&Q.aura){auraT=20;for(const s of close)if(membersOf(s.id).every(r=>r.rank<Q.state.step)){morale(s,-8);Q.say(`${s.name} feels your qi and wavers.`,3)}}
  const eye=(EX.view?.()&&EX.look)||hero.pos;
  for(const s of Object.values(S.sites)){const near=hyp(s.x-eye.x,s.z-eye.z)<130;let p=W.props.get(s.id);if(!p&&near){p=build(s);W.props.set(s.id,p)}if(!p)continue;const on=s.status==='active';p.g.visible=near&&on;p.ruin.visible=near&&!on&&s.status==='ruined';
   p.crates.forEach((c,i)=>c.visible=i<s.supplies);if(p.ruin.visible)p.puffs.forEach((m,i)=>{const t=(Q.clock*.16+i/5)%1;m.position.set(t*1.4,1+t*6,Math.sin(t*5+i)*.5);m.scale.setScalar(.4+t)})}
  if((habitatReport-=dt)<0){habitatReport=3;globalThis.UreoelhDiagnostics?.publish('qicube','habitat',{...habitats.stats(),active:[...W.props.values()].filter(p=>p.g.visible).length,rooms:0,doors:0,streamed:W.props.size})}
  const soon=clamp(1-S.timer/15,0,1);for(const b of BEACH){const k=b.i===S.wave%3?1+soon:.7;b.flame.scale.set(.4*k,.7*k*(1+Math.sin(Q.clock*9+b.i)*.2),.4*k)}
  if(hero.swing>0&&!was&&(crateT-=0)<=0)loot();was=hero.swing>0;
  const near=S.recs.filter(r=>!r.dead&&!r.gone&&hyp(r.x-eye.x,r.z-eye.z)<75&&Math.abs(ground(r.x)-ground(eye.x))<20).sort((a,b)=>hyp(a.x-eye.x,a.z-eye.z)-hyp(b.x-eye.x,b.z-eye.z)).slice(0,16),keep=new Set(near.map(r=>r.id));
  for(const id of W.rigs.keys())if(!keep.has(id)&&!W.rigs.get(id).down&&Q.sparring!==W.rigs.get(id))unbody(id);
  for(const r of near)if(!W.rigs.has(r.id))body(r);
  for(const r of S.recs){if(r.dead||r.gone)continue;const g=W.rigs.get(r.id);r.pose='';
   if(g){r.x=g.pos.x;r.z=g.pos.z;r.hp=Math.max(0,g.hp/g.max)}
   if(r.yielded||r.held){if(r.yielded)r.pose='kneel';continue}
   if(g&&(Q.sparring===g)){if(!hero.down)Q.fight(g,hero,dt,[g]);continue}
   if(g&&g.down>0)continue;
   if(r.obj&&r.side==='player'&&!r.foe){const t=S.sites[r.obj];if(t){go(r,g,t.x,t.z,3.4,dt);r.think=(r.think||0)-dt;if(r.think<=0){r.think=1;r.foe=seeFoe(r);r.plan=r.foe?['fight']:null}continue}}
   if(r.order&&!r.foe){if(Q.clock>r.order.until)r.order=null;else{go(r,g,r.order.x+r.id%5-2,r.order.z+r.id%3-1,3.4,dt);if((r.think=(r.think||0)-dt)<=0){r.think=1;r.foe=seeFoe(r);r.plan=r.foe?['fight']:null}continue}}
   act(r,g,dt)}
  for(const f of W.hooks)f(dt)});
 EX.after=[()=>{for(const g of EX.actors){const r=g.rec,b=g.body;if(!r)continue;b.position.y=0;if(g.down>0)continue;const p=r.pose;
    if(p==='kneel'){b.position.y=-.45;g.arms[0].rotation.x=g.arms[1].rotation.x=2.8;g.sword.visible=false}else{g.sword.visible=g.armed&&p!=='sit';if(p==='sit')b.position.y=-.45;else if(p==='cower'){b.position.y=-.35;b.rotation.x=.55;g.arms[0].rotation.x=g.arms[1].rotation.x=1.9}else if(p==='pushup'){b.rotation.x=-1.4;b.position.y=.3+Math.sin(Q.clock*5)*.14}else if(p==='train')g.arms[1].rotation.x=1.4+Math.sin(Q.clock*5+r.id)*1.1}}
  for(const n of folk)if(n.cower&&!n.down){n.body.position.y=-.35;n.body.rotation.x=.55}}];
 EX.talk=n=>{if(loot())return true;const g=[...W.rigs.values()].filter(q=>q.g.visible&&!q.rec.dead&&hyp(q.pos.x-hero.pos.x,q.pos.z-hero.pos.z)<4).sort((a,b)=>a.pos.distanceTo(hero.pos)-b.pos.distanceTo(hero.pos))[0];
  if(g&&(!n||g.pos.distanceTo(hero.pos)<n.pos.distanceTo(hero.pos))){g.face=Math.atan2(g.pos.x-hero.pos.x,g.pos.z-hero.pos.z);(W.talk||(q=>Q.say(`${q.rec.name}: "..."`,2)))(g);return true}
  if(n&&W.alert){const L=LINES[n.name];if(L){Q.say(`${n.name}: "${L[(Q.state.shame||0)>1&&W.alert>1?4:W.alert>1?3:2][0]}"`,4);return true}}return false};
 Object.assign(W,{live,siteOf,membersOf,newRec,found,die,go,A,morale,hostileRec,maxHp,unbody,wave,ruin,BEACH,LOW});
 for(const f of ['qicube-people.js?v=2','qicube-intel.js?v=1','qicube-screens.js?v=3','qicube-command.js?v=6','qicube-bands.js?v=51','qicube-power.js?v=3','qicube-sects.js?v=2','qicube-map.js?v=3','qicube-arts.js?v=1','qicube-factions.js?v=2'])import('./'+f).then(m=>m.init(Q,W)).catch(()=>{});
 if(location.search.includes('debug'))window.W=W}
