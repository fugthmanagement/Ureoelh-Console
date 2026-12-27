// Ancient island sects and big villages, living faction branches, a war report, and House Hebiupang as real people.
const hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const SECTS=[['Azure Sea Sword Sect','high',200,-90],['Nine Peaks Temple','high',300,20],['Black Lotus Valley','high',165,95],['Crimson Crane Hall','mid',260,-20],['Iron Bamboo Sect','mid',125,-85],['Thousand Leaf Manor','low',225,110]],
 VILLAGES=[['Salt Harbor Village',295,-95],['Rice Terrace Village',140,55],['Old Pine Town',215,30]],
 TIER={high:{n:24,boss:23,elder:18,disc:9},mid:{n:18,boss:18,elder:14,disc:8},low:{n:12,boss:13,elder:10,disc:5}};
export function init(Q,W){
 const {folk,EX,hero}=Q,S=()=>W.S,say=(t,s=5)=>Q.say(t,s),recs=()=>S().recs.filter(W.live),lore=()=>Q.state.lore||(Q.state.lore={skills:[],cult:[],flags:{}});
 function people(name,x,z,roles,extra){const st=S(),id='s'+(++st.nid),s=st.sites[id]={id,kind:'village',side:'village',x,z,name,status:'active',alert:0,morale:90,supplies:3,leaderAlive:true,reinf:4,raidCool:120,...extra};
  roles.forEach(([role,rank,nm],i)=>{const a=i/roles.length*6.283*2,d=4+(i%5)*2.2,r=W.newRec(id,'village',role,x+Math.cos(a)*d,z+Math.sin(a)*d,rank);if(nm)r.name=nm;r.boss=i===0;if(extra?.sect)r.clan=name});return s}
 function seed(){const st=S();if((st.sectT||0)>Q.clock&&st.sects)return;st.sectT=Q.clock+180;st.sects=1;const has=n=>Object.values(st.sites).some(s=>s.status==='active'&&s.name.startsWith(n));
  for(const [name,tier,x,z] of SECTS){if(has(name))continue;const t=TIER[tier];people(name,x,z,[...Array(t.n)].map((_,i)=>i===0?['captain',t.boss,'Sect Master '+pick(['Baek','Cheon','Seol','Gwak','Namra'])]:i<5?['guard',t.elder]:i===5?['scout',t.disc]:['guard',t.disc+(i%3)-1]),{sect:true,tier})}
  for(const [name,x,z] of VILLAGES)if(!has(name))people(name,x,z,[...Array(12)].map((_,i)=>i===0?['captain',Q.state.step]:i<6?['guard',Q.state.step-2+(i%4)]:i<8?['scout',Q.state.step-3]:i<10?['elder',Q.state.step+1]:['child',1]))}
 /* ---------- House Hebiupang: real people who think, then march home with you ---------- */
 function house(){const st=S();if(!st.house){st.house=1;if(!st.heb?.done){const s=people('House Hebiupang',100,-4,[...Array(10)].map((_,i)=>[i?'guard':'captain',i===0?14:i<3?13:9,i?null:'Hebiupang Jin']),{heb:true});for(const r of recs())if(r.site===s.id){r.clan='House Hebiupang';r.prestige=true}}}
  for(const a of EX.actors)if(!a.rec&&(a.name==='Hebiupang Jin'||a.name==='Hebiupang Soldier')){a.g.visible=false;a.pos.x=-500;a.undead=false}
  if(lore().flags.general&&!st.heb?.done)join();
  if(W.talk&&!W.talk.heb){const prev=W.talk;W.talk=g=>{const r=g.rec;if(r.clan!=='House Hebiupang'||r.side==='player')return prev(g);Q.chat(r.name,'"We are soldiers, not nobles. Who would ever call us great?"',[['I will recommend your house. Come to my village.',()=>{if(!lore().flags.cult)return say('Found your cult first.');lore().flags.general=1;join()}],['Just talk',()=>prev(g)]])};W.talk.heb=true}}
 function join(){const st=S(),list=recs().filter(r=>r.clan==='House Hebiupang'&&r.side!=='player');if(!list.length)return;
  const o=st.org||(st.org={type:'cult',name:'Inferno Cult',fame:0,loyalty:60,base:{x:-12,z:10},teams:[],escort:true,auto:true,subdue:false,nt:0}),team={id:++o.nt,name:'House Hebiupang'};o.teams.push(team);
  list.forEach((r,i)=>{if(r.site&&st.sites[r.site]?.heb)st.sites[r.site].status='gone';Object.assign(r,{side:'player',org:true,team:team.id,site:null,boss:false,role:'member',elder:i>0&&i<3,cunning:0,honor:1,bond:60,rel:{},hx:rnd(10,22),hz:rnd(-6,8),angry:false,task:null});r.order={x:r.hx,z:r.hz,until:Q.clock+90};if(!i)team.lead=r.id;W.unbody(r.id)});
  st.heb={done:true};say('House Hebiupang marches to your village: your first sub-faction.',8);Q.save()}
 /* ---------- branches: staffed, with their own missions ---------- */
 const list=()=>lore().branches||[],JOBS={patrol:'Patrol',collect:'Gather supplies',protect:'Guard the branch',train:'Train the undead'},undead=()=>Q.undead||[];
 const staffR=b=>recs().filter(r=>r.side==='player'&&r.branch===b.id),staffF=b=>folk.filter(n=>(b.folk||[]).includes(n.name)),staffU=b=>undead().filter(u=>u.branch===b.id);
 function mission(b){const has=staffU(b).length;b.job=pick(Object.keys(JOBS).filter(k=>k!=='train'||has));b.left=40;const a=rnd(0,6.28),d=b.job==='patrol'?16:b.job==='collect'?26:6;b.to={x:b.x+Math.cos(a)*d,z:b.z+Math.sin(a)*d*.7}}
 function manage(b){const i=list().indexOf(b)+1,u=staffU(b),free=undead().filter(x=>!x.branch),names=[...staffF(b).map(n=>n.name),...staffR(b).map(r=>r.name)],again=()=>manage(b),lv={};for(const x of free)lv[x.rank]=(lv[x.rank]||0)+1;
  Q.chat(`🏯 Branch ${i}`,`Mission: ${JOBS[b.job]||'none yet'} · done ${b.done||0}\nPeople (${names.length}): ${names.join(', ')||'none'}\nUndead team: ${u.length?u.map(x=>'Lv.'+(x.rank+1)).join(', '):'none'}`,[
   [`Assign 1 undead (${free.length} free)`,()=>{if(free[0]){free[0].branch=b.id;free[0].dom=false}again()}],
   ['Assign ALL free undead',()=>{for(const x of free){x.branch=b.id;x.dom=false}again()}],
   ...Object.keys(lv).map(k=>[`Assign undead Lv.${+k+1} (${lv[k]})`,()=>{const x=free.find(x=>x.rank==k);if(x){x.branch=b.id;x.dom=false}again()}]),
   ['Remove all undead',()=>{u.forEach(x=>x.branch=null);again()}],
   ...folk.filter(n=>lore().cult.includes(n.name)).map(n=>[`${(b.folk||[]).includes(n.name)?'✔':'○'} ${n.name}`,()=>{b.folk=(b.folk||[]).includes(n.name)?b.folk.filter(x=>x!==n.name):[...(b.folk||[]),n.name];for(const o of list())if(o!==b&&o.folk)o.folk=o.folk.filter(x=>x!==n.name);again()}]),
   ...recs().filter(r=>r.side==='player'&&(!r.branch||r.branch===b.id)).slice(0,30).map(r=>[`${r.branch?'✔':'○'} ${r.name} (Lv.${r.rank+1})`,()=>{r.branch=r.branch?null:b.id;r.order=null;again()}])])}
 const branches=()=>Q.chat('🏯 Branches',list().length?'Pick one to staff it.':'No branch yet. Build one under Seats and branches.',list().map((b,i)=>[`Branch ${i+1}: ${staffF(b).length+staffR(b).length} people, ${staffU(b).length} undead`,()=>manage(b)]));
 const walk=(a,to,v,dt)=>{const d=hyp(to.x-a.pos.x,to.z-a.pos.z);if(d<1.5)return true;Q.step(a,(to.x-a.pos.x)/d*v*dt,(to.z-a.pos.z)/d*v*dt);a.face=Math.atan2(a.pos.x-to.x,a.pos.z-to.z);return false};
 function branchTick(dt){for(const b of list()){const u=staffU(b),r=staffR(b),f=staffF(b),n=u.length+r.length+f.length;if(!n)continue;if(!b.job||(b.left-=dt)<=0){if(b.job){b.done=(b.done||0)+1;if(b.job==='collect'){Q.state.silver=(Q.state.silver||0)+4+n;Q.state.herbs=(Q.state.herbs||0)+1}if(b.job==='train')for(const x of u)if(x.rank<Q.maxStep){x.rank++;x.max=x.hp=100*Q.power(x.rank)}for(const m of r)if(Math.random()<.4&&m.rank<Q.maxStep)m.rank++}mission(b)}
   const foe=[...W.rigs.values()].find(g=>(g.rec.side==='bandit'||g.rec.side==='mainland')&&!(g.down>0)&&hyp(g.pos.x-b.x,g.pos.z-b.z)<28);
   for(const m of r)if(!m.foe)m.order={x:foe?foe.pos.x:b.to.x,z:foe?foe.pos.z:b.to.z,until:Q.clock+3};
   u.forEach((x,i)=>{x.hp=x.max;x.down=0;const to=foe?foe.pos:{x:b.to.x+(i%4)*1.5-2,z:b.to.z+(i/4|0)*1.5};if(walk(x,to,foe?4:2,dt)){if(foe){if((x.c2=(x.c2||0)-dt)<=0){x.c2=1.3;Q.attack(x);foe.hp-=8*Q.power(x.rank);if(foe.hp<=0){foe.hp=0;Q.fall(foe,hero)}}}else if(b.job==='train'&&Math.random()<dt)Q.attack(x)}});
   for(const m of f)m.bt={x:foe?foe.pos.x:b.to.x+1,z:foe?foe.pos.z:b.to.z+1,job:JOBS[b.job]}}
  for(const m of folk)if(!list().some(b=>(b.folk||[]).includes(m.name)))m.bt=null}
 const prev=EX.order;EX.order=(n,dt)=>{if(n.bt&&!S()?.all){walk(n,n.bt,2.8,dt);n.task=n.bt.job;return true}return prev?.(n,dt)};
 /* ---------- war report ---------- */
 function war(){const st=S(),out=[];for(const t of st.trips||[])out.push(`YOURS: ${t.keys.length} ${t.phase==='out'?(t.type==='scout'?'scouting':'attacking'):'returning from'} ${t.name} (${Math.ceil(t.t)}s)`);
  const march={};for(const r of recs())if(r.side==='mainland'&&r.obj&&st.sites[r.obj]){const k=`${r.house||'Mainland'} → ${st.sites[r.obj].name}`;march[k]=(march[k]||0)+1}for(const [k,n] of Object.entries(march))out.push(`${k} (${n} soldiers)`);
  for(const s of Object.values(st.sites))if(s.status==='active'&&s.alert>1){const by={};for(const r of recs())if(r.side!==s.side&&hyp(r.x-s.x,r.z-s.z)<24)by[r.side==='player'?'your people':r.house||r.side]=1;out.push(`FIGHT at ${s.name}: ${Object.keys(by).join(', ')||'unknown'} attacking`)}
  Q.chat('⚔ War report',[...out,'— recent —',...(st.tlog||[])].join('\n')||'All quiet.',[['Refresh',war]])}
 W.warReport=war;W.branches=branches;
 const near=document.createElement('button');near.textContent='🏯 Manage branch';near.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:150px;z-index:4;min-height:48px';near.hidden=true;document.body.append(near);let here=null;near.onclick=()=>here&&manage(here);
 let t=0;EX.tick.push(dt=>{const st=S();if(!st?.recs)return;branchTick(dt);here=list().find(b=>hyp(b.x-hero.pos.x,b.z-hero.pos.z)<9);near.hidden=!here;if((t-=dt)>0)return;t=1;seed();house()})}
