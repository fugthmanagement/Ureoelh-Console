// Nobody knows anything for free. Someone has to see or sense it, stop to write, and the message has to travel.
const hyp=Math.hypot,COURIER=12,COMPOSE=1.5;
export function init(Q,W){
 const {hero}=Q,S=()=>W.S;
 const key=r=>r.side==='player'?'org':r.site;
 const home=k=>k==='org'?S().org?.base:k==='you'?{x:-3,z:13}:S().sites[k];
 const nameOf=k=>k==='org'?S().org?.name:k==='you'?'you':S().sites[k]?.name||'a camp';
 const power=(rank,boss)=>Q.power(rank)**2*100*(boss?1.5:1)+rank*40;
 function sees(o,t){const d=hyp(o.x-t.x,o.z-t.z),sight=o.role==='lookout'?(Q.storm?18:40):o.role==='patrol'||o.role==='scout'?24:14;
  return d<sight||t.rank-o.rank>=4&&d<sight+22}                  /* strong qi is felt from far away */
 /* ---------- spot, write, send ---------- */
 let scanT=0;
 function scan(){const st=S(),now=Q.clock;st.packets||=[];st.heard||={};
  const people=st.recs.filter(W.live),watchers=people.filter(r=>!r.shadow&&!r.foe&&!r.held&&(r.side==='player'?S().org:r.site&&r.side!=='mainland'));
  for(const o of watchers){const k=key(o);if((st.heard[k]||0)>now)continue;
   const seen=people.filter(t=>t.side!==o.side&&!t.shadow&&W.hostileRec(o,t)&&sees(o,t));
   const you=!hero.down&&(o.side==='bandit'||o.side==='mainland')&&sees(o,{x:hero.pos.x,z:hero.pos.z,rank:Q.state.step});
   if(!seen.length&&!you)continue;st.heard[k]=now+75;
   const list=seen.map(t=>power(t.rank,t.boss));if(you)list.push(power(Q.state.step));const at=seen[0]||{x:hero.pos.x,z:hero.pos.z};
   const h=home(k)||o;const p={to:k,from:o.id,x:at.x,z:at.z,count:list.length,power:Math.round(Math.max(...list)),compose:COMPOSE,transit:Math.max(1,hyp(o.x-h.x,o.z-h.z)/COURIER),hero:you};
   st.packets.push(p);o.held=p.compose}
  /* villages that trust you send for help */
  for(const s of Object.values(st.sites))if(s.kind==='village'&&s.status==='active'&&s.alert>1&&(st.heard['you'+s.id]||0)<now&&(Q.state.shame||0)<3){const o=W.membersOf(s.id).find(r=>!r.held);if(!o)continue;st.heard['you'+s.id]=now+120;
    st.packets.push({to:'you',from:o.id,x:s.x,z:s.z,count:st.recs.filter(r=>W.live(r)&&r.side!=='village'&&hyp(r.x-s.x,r.z-s.z)<30).length,power:0,compose:COMPOSE,transit:hyp(s.x+3,s.z-13)/COURIER,village:s.name});o.held=COMPOSE}}
 function deliver(p){const st=S();st.missions||=[];
  const type=p.village?'rescue':p.to==='org'&&p.count<=2?'intercept':'defend';
  const m={id:++st.nid,for:p.to,type,x:p.x,z:p.z,count:p.count,power:p.power,status:'open',ttl:240,hero:p.hero,village:p.village};st.missions.push(m);
  if(p.to==='you'){Q.say(`📨 ${p.village} begs for help: about ${p.count} attackers. (⚑ Faction → Reports)`,6);return}
  if(p.to==='org'){Q.say(`📨 Report: ${p.count} intruder${p.count>1?'s':''} seen, strongest about ${p.power.toLocaleString()} power. (⚑ Faction → Reports)`,6);return}
  route(m)}
 /* ---------- a captain reads the report and decides who goes ---------- */
 function route(m){const mem=W.membersOf(m.for),cap=mem.find(r=>r.boss),others=mem.filter(r=>!r.boss&&r.role!=='lookout'&&r.role!=='child'&&r.role!=='elder').sort((a,b)=>b.rank-a.rank);if(!mem.length)return;
  const threat=m.power*m.count,strength=others.reduce((t,r)=>t+power(r.rank),0);
  let send=others.slice(0,Math.min(others.length,m.count+1));m.who='a squad';
  if(cap&&(threat>strength||m.power>power(cap.rank-2))){send=[cap,...others];m.who=m.count>3?'everyone':'the captain in person'}
  for(const r of send){r.order={x:m.x,z:m.z,until:Q.clock+45};r.think=0}
  const s=S().sites[m.for];if(s){s.alert=Math.max(s.alert,1);if(hyp(s.x-hero.pos.x,s.z-hero.pos.z)<70)Q.say(`${s.name} got word and sends ${m.who}.`,4)}
  if(m.hero&&cap)for(const r of send)r.angry=r.angry||(Q.state.shame||0)>2}
 /* ---------- your choices ---------- */
 function order(m,list,who){for(const r of list){r.order={x:m.x,z:m.z,until:Q.clock+90};r.obj=null;r.think=0}m.status='sent';Q.say(`${who} moves out.`,3);Q.save()}
 function choose(m){const o=S().org,mine=o?W.mine():[],opts=[['I will go myself',()=>{m.status='mine';mark(m);Q.say('Follow the red pillar.',3)}]];
  for(const e of mine.filter(r=>r.elder).slice(0,4))opts.push([`Send Elder ${e.name} and guards`,()=>order(m,[e,...mine.filter(r=>r.guardOf===e.id)],`Elder ${e.name}`)]);
  for(const t of o?.teams||[])opts.push([`Send team ${t.name}`,()=>{const l=mine.filter(r=>r.team===t.id);if(o.escort&&!l.some(r=>r.temp)){W.escort(l.find(r=>r.id===t.lead)||l[0],t.id,1)}order(m,W.mine().filter(r=>r.team===t.id),t.name)}]);
  opts.push(['Ignore it',()=>{m.status='closed';W.fame(m.type==='rescue'?-3:0,m.for==='org'?-3:0)}]);
  Q.chat(m.village?`Help ${m.village}`:'Intruders reported',`${m.count} seen${m.power?`, strongest about ${m.power.toLocaleString()} power`:''}. ${Math.round(hyp(m.x-hero.pos.x,m.z-hero.pos.z))}m from you.`,opts)}
 W.intelMenu=()=>{const l=(S().missions||[]).filter(m=>(m.for==='you'||m.for==='org')&&m.status!=='closed'),way=S().packets?.filter(p=>p.to==='you'||p.to==='org').length||0;
  Q.chat('Reports and missions',`${l.length} waiting · ${way} still on the way`,l.slice(-8).map(m=>[`${m.status==='open'?'❗':'▶'} ${m.village?'Help '+m.village:'Intruders'} (${m.count})`,()=>choose(m)]))};
 const pillar=new Q.T.Mesh(new Q.T.CylinderGeometry(.7,.7,46,8,1,true),new Q.T.MeshBasicMaterial({color:'#ff5b6e',transparent:true,opacity:.3,depthWrite:false,side:Q.T.DoubleSide}));pillar.visible=false;Q.scene.add(pillar);
 let marked=null;const mark=m=>{marked=m.id;pillar.position.set(m.x,Q.ground(m.x)+23,m.z)};
 /* ---------- clock ---------- */
 Q.EX.tick.push(dt=>{const st=S();if(!st?.recs)return;st.packets||=[];st.missions||=[];
  if((scanT-=dt)<=0){scanT=1;scan()}
  for(const r of st.recs)if(r.held){r.pose='sit';if((r.held-=dt)<=0)r.held=0}
  for(let i=st.packets.length-1;i>=0;i--){const p=st.packets[i],from=st.recs.find(r=>r.id===p.from);if(!from||from.dead||from.yielded){st.packets.splice(i,1);continue}
   if(p.compose>0){p.compose-=dt;continue}if((p.transit-=dt)<=0){st.packets.splice(i,1);deliver(p)}}
  pillar.visible=false;
  for(let i=st.missions.length-1;i>=0;i--){const m=st.missions[i];if((m.ttl-=dt)<=0||m.status==='closed'){st.missions.splice(i,1);continue}
   if(m.for!=='you'&&m.for!=='org'){if(m.ttl<190)st.missions.splice(i,1);continue}
   if(m.id===marked)pillar.visible=true;
   if(m.status==='open')continue;
   const there=hyp(hero.pos.x-m.x,hero.pos.z-m.z)<14&&m.status==='mine'||st.recs.some(r=>r.side==='player'&&W.live(r)&&hyp(r.x-m.x,r.z-m.z)<10);if(there)m.reached=true;
   if(m.reached&&!st.recs.some(r=>W.live(r)&&(r.side==='bandit'||r.side==='mainland')&&hyp(r.x-m.x,r.z-m.z)<22)){const pay=25+m.count*10;Q.state.silver=(Q.state.silver||0)+pay;Q.gain(pay);W.fame(m.type==='rescue'?8:3,4);st.missions.splice(i,1);Q.say(`Mission done: the ground is clear. +${pay} silver.`,5);Q.save()}}})}
