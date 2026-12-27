// Every faction runs itself: hold territory, gather wood, build huts, grow, train, patrol, and found branches.
const hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),PER=10;
export function init(Q,W){
 const {T,scene,hero}=Q,S=()=>W.S,recs=()=>S().recs.filter(W.live),lore=()=>Q.state.lore||(Q.state.lore={skills:[],cult:[],flags:{}}),say=(t,s=5)=>Q.say(t,s);
 const radius=s=>Math.min(62,22+(s.huts||1)*4+(s.tier&&typeof s.tier==='number'?s.tier*6:0)+(s.sect?10:0));
 const home=()=>S().home||(S().home={x:-3,z:13,wood:0,huts:1,name:'Ash Village'});
 /* one entry per faction seat: island sites, your village and your branches */
 function seats(){const all=recs(),out=Object.entries(S().sites).filter(([,s])=>s.status==='active').map(([id,s])=>({id,s,list:all.filter(r=>r.site===id),side:s.side}));
  out.push({id:'home',s:home(),list:all.filter(r=>r.side==='player'&&!r.branch),side:'player'});(lore().branches||[]).forEach(b=>out.push({id:'b'+b.id,s:b,list:all.filter(r=>r.side==='player'&&r.branch===b.id),side:'player'}));return out}
 let cache=new Map();
 const foeOf=(side,r)=>r.side!==side&&!(side==='player'&&r.side==='village')&&!(side==='village'&&r.side==='player');
 /* the leader hands out work: defend first, then house people, stock wood, patrol the border, train */
 function think(e,all){const s=e.s;s.huts??=Math.max(1,Math.ceil(e.list.length/PER));s.wood??=0;e.R=radius(s);e.cap=s.huts*PER;
  e.intruder=all.find(r=>foeOf(e.side,r)&&hyp(r.x-s.x,r.z-s.z)<e.R);
  if(e.intruder&&e.id!=='home'){let n=0;for(const m of e.list){if(m.role==='child'||m.role==='elder'||m.foe)continue;m.order={x:e.intruder.x,z:e.intruder.z,until:Q.clock+8};if(++n>=8)break}if(s.alert!==undefined)s.alert=Math.max(s.alert,1)}
  e.need=e.list.length>=e.cap&&s.huts<14;
  e.list.forEach((m,i)=>{const k=i%10;m.duty=m.role==='child'?'train':e.need&&s.wood>=20&&k<3?'build':(e.need||s.wood<30)&&k<6?'wood':k===6||k===7?'patrol':'train'})}
 function grow(e){const s=e.s;if((s.grow=(s.grow||0)+1)<45)return;s.grow=0;if(e.side==='player'||e.id==='home')return;
  if(e.list.length&&e.list.length<Math.min(e.cap,s.sect?30:22))W.newRec(e.id,e.side,'guard',s.x+rnd(-5,5),s.z+rnd(-5,5),Math.max(1,Math.round(e.list.reduce((t,r)=>t+r.rank,0)/e.list.length)-3))}
 /* a long expedition: a crowded, stocked faction plants its own small branch */
 function expand(e){const s=e.s;if(e.side==='player'||e.side==='mainland'||e.list.length<18||s.wood<40||s.child||Object.values(S().sites).filter(q=>q.status==='active').length>=28)return;
  for(let n=0;n<14;n++){const a=rnd(0,6.28),d=rnd(45,70),x=s.x+Math.cos(a)*d,z=s.z+Math.sin(a)*d;if(x<130||x>310||Math.abs(z)>110||Object.values(S().sites).some(q=>q.status==='active'&&hyp(q.x-x,q.z-z)<34))continue;
   const id='s'+(++S().nid),name=s.name.replace(/ #\d+$/,'').replace(/ Branch$/,'')+' Branch';s.wood-=40;s.child=(s.child||0)+1;S().sites[id]={id,kind:s.kind,side:e.side,x,z,name,status:'active',alert:0,morale:85,supplies:3,leaderAlive:true,reinf:2,raidCool:120,huts:1,wood:0,sect:s.sect,tier:s.sect?s.tier:0,house:s.house,child:1};
   e.list.filter(r=>!r.boss).slice(0,7).forEach((r,i)=>{r.site=id;r.boss=!i;if(!i)r.role='captain';r.order={x,z,until:Q.clock+60};r.task=null});say(`${name} is founded.`,4);return}}
 /* your branches: they send their own people out to hold more ground */
 function offshoot(){const l=lore().branches||[];for(const b of l){if(l.length>=10)return;const mine=recs().filter(r=>r.branch===b.id);if(mine.length<8||(b.wood||0)<40||b.child)continue;
   const a=rnd(0,6.28),n={id:Date.now(),x:Math.max(20,Math.min(300,b.x+Math.cos(a)*42)),y:b.y,z:Math.max(-105,Math.min(105,b.z+Math.sin(a)*42)),folk:[],child:1};n.y=Q.ground(n.x);b.wood-=40;b.child=1;l.push(n);mine.slice(0,4).forEach(r=>{r.branch=n.id;r.order={x:n.x,z:n.z,until:Q.clock+60}});say('Your branch founds its own outpost to hold more ground.',6);return}}
 /* doing the work */
 function work(r,g,dt){const e=cache.get(r.branch?'b'+r.branch:r.side==='player'?'home':r.site);if(!e)return false;const s=e.s,c={x:s.x,z:s.z},d=r.duty||'train';
  if(r.job2!==d){r.job2=d;r.to=null;r.load=0}
  const spot=(min,max)=>{const a=rnd(0,6.28),k=rnd(min,max);return{x:c.x+Math.cos(a)*k,z:c.z+Math.sin(a)*k*.8}};
  if(!r.to)r.to=d==='wood'?spot(16,e.R):d==='patrol'?spot(e.R*.8,e.R):d==='build'?spot(8,12):spot(3,9);
  if(!W.go(r,g,r.to.x,r.to.z,2.7,dt))return true;
  if(d==='wood'){if(r.load){s.wood+=r.load;r.load=0;r.to=null}else{r.pose='train';if((r.got=(r.got||0)+dt)>6){r.got=0;r.load=10;r.to=spot(2,5)}}}
  else if(d==='build'){r.pose='pushup';s.build=(s.build||0)+dt;if(s.build>30&&s.wood>=20){s.build=0;s.wood-=20;s.huts++;r.to=null}}
  else if(d==='patrol'){if((r.got=(r.got||0)+dt)>2){r.got=0;r.to=null}}
  else{r.pose=r.id%2?'train':'sit';r.xp=(r.xp||0)+dt;if(r.xp>55+r.rank*18&&r.rank<Q.maxStep){r.xp=0;r.rank++;if(g){g.rank=r.rank;g.max=W.maxHp(r);g.hp=g.max}}r.hp=Math.min(1,r.hp+dt*.03);if((r.got=(r.got||0)+dt)>20){r.got=0;r.to=null}}
  return true}
 W.faction={work,radius,seats,of:s=>[...cache.values()].find(e=>e.s===s)};
 /* huts you can see */
 const built=new Map();
 function huts(e){const n=Math.max(0,(e.s.huts||1)-1),key=e.s.x+','+e.s.z,old=built.get(key);if(old?.n===n)return;if(old)scene.remove(old.g);const g=new T.Group();for(let i=0;i<n;i++){const a=i*2.4,k=9+i*.55,x=Math.cos(a)*k,z=Math.sin(a)*k;Q.box(g,'#6b4a30',x,.8,z,2,1.6,2);Q.box(g,'#3a241a',x,1.8,z,2.5,.35,2.5)}g.position.set(e.s.x,Q.ground(e.s.x),e.s.z);scene.add(g);built.set(key,{g,n,e})}
 /* war: close rival seats keep attacking until one takes the other */
 let warT=0;
 function war(list){const move=(r,e)=>{r.order={x:e.s.x+rnd(-6,6),z:e.s.z+rnd(-6,6),until:Q.clock+40}};
  for(const d of list){if(d.id==='home')continue;
   for(const a of list){if(a===d||!foeOf(a.side,{side:d.side})||a.list.length<6||hyp(a.s.x-d.s.x,a.s.z-d.s.z)>110)continue;if(Q.clock>(a.s.nextWar||0)){a.s.nextWar=Q.clock+90;a.list.filter(r=>r.role!=='child'&&r.role!=='elder').slice(0,Math.ceil(a.list.length*.6)).forEach(r=>move(r,d));if(a.side==='player'||d.side==='player')say(`${a.s.name} marches on ${d.s.name}.`,4)}}
   const near=r=>hyp(r.x-d.s.x,r.z-d.s.z)<d.R,att=recs().filter(r=>foeOf(d.side,r)&&near(r));if(!att.length)continue;
   const def=d.list.filter(near),guard=d.side==='player'?(Q.undead||[]).filter(u=>'b'+u.branch===d.id).length:0;
   if(hyp(d.s.x-hero.pos.x,d.s.z-hero.pos.z)>80){const pa=att.reduce((t,r)=>t+Q.power(r.rank),0),pd=def.reduce((t,r)=>t+Q.power(r.rank),guard*3);const lose=pa>pd*rnd(.7,1.4)?def:att,v=lose[Math.random()*lose.length|0];if(v){v.hp-=.25;if(v.hp<=0){v.hp=0;v.dead=true;W.unbody?.(v.id)}}}
   if(att.length>=3&&!d.list.some(r=>!r.dead&&near(r))&&!guard)take(d,att)}}
 function take(d,att){const win=att[0],owner=win.side,l=lore().branches||(lore().branches=[]),name=d.s.name;
  if(d.side==='player'){const i=l.findIndex(b=>'b'+b.id===d.id);if(i<0)return;l.splice(i,1);d.list.forEach(r=>r.branch=null);(Q.undead||[]).forEach(u=>{if('b'+u.branch===d.id)u.branch=null});const id='s'+(++S().nid);S().sites[id]={id,kind:'camp',side:owner,x:d.s.x,z:d.s.z,name,status:'active',alert:0,morale:85,supplies:3,leaderAlive:true,reinf:2,raidCool:120,huts:d.s.huts||1,wood:d.s.wood||0};att.forEach(r=>r.site=id)}
  else if(owner==='player'){d.s.status='taken';const id=Date.now();l.push({id,x:d.s.x,y:Q.ground(d.s.x),z:d.s.z,folk:[],name,huts:d.s.huts,wood:d.s.wood});att.forEach(r=>{r.branch=id;r.site=null})}
  else{d.s.side=owner;d.s.house=S().sites[win.site]?.house;att.forEach(r=>r.site=d.id)}
  att.forEach(r=>r.order=null);say(`${name} is taken over!`,6)}
 let t=0;Q.EX.tick.push(dt=>{const st=S();if(!st?.recs||(t-=dt)>0)return;t=1.5;const all=recs(),list=seats();
  for(const e of list){think(e,all);if(e.id!=='home'){grow(e);expand(e)}else if(e.cap<=e.list.length&&e.s.wood>=20&&!e.list.length){e.s.huts++}huts(e)}
  cache=new Map(list.map(e=>[e.id,e]));offshoot();if(Q.clock>warT){warT=Q.clock+3;war(list)}const live=new Set(list.map(e=>e.s.x+','+e.s.z));for(const [k,v] of built)if(!live.has(k)){scene.remove(v.g);built.delete(k)}})}
