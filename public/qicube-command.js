// One Command button, numbered camps, and off-screen expeditions (scout / attack) that travel, fight and come home.
const hyp=Math.hypot,SPEED=12,HOME={x:-3,z:13};
export function init(Q,W){
 const {folk}=Q,S=()=>W.S,say=(t,s=5)=>Q.say(t,s),pw=rank=>Math.round(Q.power(rank)**2*100+rank*40);
 const site=id=>S().sites[id],crew=id=>W.membersOf(id),sitePower=id=>crew(id).reduce((t,r)=>t+pw(r.rank),0);
 const trips=()=>S().trips||(S().trips=[]),log=t=>{const l=S().tlog||(S().tlog=[]);l.unshift(t);l.length=Math.min(8,l.length);say(t,6);Q.save()};
 const info=id=>{const s=site(id);return{dist:Math.round(hyp(s.x-Q.hero.pos.x,s.z-Q.hero.pos.z)),power:sitePower(id),count:crew(id).length,intel:s.intel}};
 /* who can be sent: the cult core, then faction members */
 const core=()=>folk.filter(n=>Q.state.lore?.cult?.includes(n.name)&&n.hp>0&&!n.down&&!n.away),busy=k=>trips().some(t=>t.keys.includes(k));
 const UD=()=>Q.undead||[],uid=u=>u.uid||(u.uid=Math.random().toString(36).slice(2,8)),ud=k=>UD().find(u=>'u:'+uid(u)===k),uteams=()=>(Q.state.lore||{}).uteams||[];
 function people(){if(!S()?.recs)return [];return[...UD().filter(u=>!u.away&&!u.recalled&&!u.dom&&u.hp>0&&!u.down).map(u=>({k:'u:'+uid(u),name:'Undead',rank:u.rank,team:null})),...core().map(n=>({k:'f:'+n.name,name:n.name,rank:n.rank,team:null})),...S().recs.filter(r=>r.side==='player'&&!r.dead&&!r.yielded&&(!r.gone||r.away)).map(r=>({k:'r:'+r.id,name:r.name,rank:r.rank,team:r.team}))].filter(p=>!busy(p.k))}
 const rec=k=>S().recs.find(r=>'r:'+r.id===k),man=k=>folk.find(n=>'f:'+n.name===k),rankOf=k=>(rec(k)||man(k)||ud(k))?.rank||0;
 function hide(k){const u=ud(k);if(u){u.away=true;u.g.visible=false;u.pos.set(-500,u.pos.y,0);return}const n=man(k);if(n){n.away=true;n.g.visible=false;n.foe=null;n.pos.set(-500,n.pos.y,0);return}const r=rec(k);if(r&&!r.away){r.away=r.gone=true;r.order=r.obj=r.foe=null;W.unbody(r.id)}}
 function back(k){const u=ud(k);if(u){u.away=false;u.g.visible=true;u.pos.set(HOME.x+Math.random()*6-3,u.pos.y,HOME.z+Math.random()*6-3);return}const n=man(k);if(n){n.away=false;n.g.visible=true;n.pos.set(HOME.x+Math.random()*6-3,n.pos.y,HOME.z+Math.random()*6-3);n.task='Back from the road';return}const r=rec(k);if(r&&r.away){r.away=r.gone=false;r.x=r.hx=HOME.x+Math.random()*6-3;r.z=r.hz=HOME.z+Math.random()*6-3}}
 const kill=r=>{r.dead=true;r.gone=true;W.unbody(r.id)};
 function send(type,id,keys){const s=site(id);if(!s||s.status!=='active'||!keys.length)return null;const t=Math.max(10,Math.round(hyp(s.x-HOME.x,s.z-HOME.z)/SPEED));keys.forEach(hide);const trip={type,site:id,name:s.name,keys:[...keys],t,leg:t,phase:'out',cardinalOutcome:null};trips().push(trip);log(`${keys.length} set out to ${type==='scout'?'scout':'attack'} ${s.name}. ${t}s each way.`);return trip}
 /* a hostile camp near the straight path: slip past it, or clash */
 function road(t){const s=site(t.site);if(!s)return;const dx=s.x-HOME.x,dz=s.z-HOME.z,l=dx*dx+dz*dz||1;
  const near=Object.entries(S().sites).find(([id,o])=>id!==t.site&&o.status==='active'&&o.kind!=='village'&&crew(id).length&&(k=>hyp(HOME.x+dx*k-o.x,HOME.z+dz*k-o.z)<28)(Math.max(0,Math.min(1,((o.x-HOME.x)*dx+(o.z-HOME.z)*dz)/l))));
  if(!near)return;const [id,o]=near,mine=t.keys.reduce((a,k)=>a+pw(rankOf(k)),0),theirs=sitePower(id);
  if(Math.random()<(t.type==='scout'||mine<theirs?.75:.4)){t.t+=8;return log(`Your people slipped around ${o.name}.`)}
  if(mine*(.7+Math.random()*.7)>theirs*.5){const foe=crew(id).find(r=>!r.boss);if(foe)kill(foe);o.morale=Math.max(0,o.morale-12);log(`Clash near ${o.name}: your people broke through.`)}
  else{hurt(t,1);t.phase='back';t.t=t.leg;t.cardinalOutcome='failed';log(`Ambushed by ${o.name}. Your people are falling back.`)}}
 function hurt(t,n){for(let i=0;i<n&&t.keys.length;i++){const k=t.keys[Math.random()*t.keys.length|0],r=rec(k),m=man(k);if(m)m.hp=m.max*.3;else if(r){if(Math.random()<.4){kill(r);r.away=false;t.keys.splice(t.keys.indexOf(k),1);say(`${r.name} did not survive.`)}else r.hp=.3}}}
 function arrive(t){if(!t.keys.length){t.cardinalOutcome='failed';return log('No surviving party to complete '+t.name)}const s=site(t.site);if(!s||s.status!=='active'){t.cardinalOutcome='failed';return log(`${t.name} is already empty.`)}const foes=crew(t.site),theirs=sitePower(t.site);
  if(t.type==='scout'){const top=Math.max(0,...foes.map(r=>pw(r.rank)));s.intel={count:foes.length,power:theirs,top};t.cardinalOutcome='completed';return log(`Scouts report ${s.name}: ${foes.length} people, total ${theirs.toLocaleString()} power, strongest ${top.toLocaleString()}.`)}
  const mine=t.keys.reduce((a,k)=>a+pw(rankOf(k)),0),win=mine*(.75+Math.random()*.6)>theirs;
  for(const r of foes)if(win||Math.random()<Math.min(.5,mine/(theirs*2||1)))kill(r);
  if(win){t.cardinalOutcome='completed';s.status='ruined';s.alert=0;hurt(t,theirs>mine*.6?1:0);const pay=30+foes.length*12;Q.state.silver=(Q.state.silver||0)+pay;Q.gain(pay);W.fame?.(5,5);log(`Victory: ${s.name} is destroyed. +${pay} silver.`)}
  else{t.cardinalOutcome='failed';hurt(t,2);s.morale=Math.max(0,s.morale-10);log(`Defeat at ${s.name}. Send more, or stronger.`)}}
 Q.EX.tick.push(dt=>{const st=S();if(!st?.recs)return;
  for(const s of Object.values(st.sites))if(!s.no){s.no=st.campNo=(st.campNo||0)+1;s.name+=' #'+s.no}
  for(let i=trips().length-1;i>=0;i--){const t=trips()[i];t.keys.forEach(hide);
   if((t.t-=dt)>0){if(t.phase==='out'&&!t.road&&t.t<t.leg/2){t.road=1;road(t)}continue}
   if(t.phase==='out'){arrive(t);t.phase='back';t.t=t.leg}else{t.keys.forEach(back);t.cardinalReturned=true;trips().splice(i,1);log(`Your people are home from ${t.name}.`)}}});
 /* Shared Cardinal command layer. Expeditions still use their actual native travel/result/return simulation. */
 let scope=Q.state;
 const cardinal=CardinalCompanions.create({game:'qicube',capabilities:['follow','hold','work','mission'],
  agents:()=>people().map(p=>({id:p.k,...p})),
  dispatch:({command,actors,args})=>{
   if(command==='mission'){if(!['scout','attack'].includes(args.type))return {ok:false,reason:'Choose a scout or camp assignment'};
    const t=send(args.type,args.site,actors.map(p=>p.k));return t?{ok:true,token:t}:{ok:false,reason:'Site or companions are unavailable'}}
   if(!W.everyone||actors.some(p=>p.k[0]==='u')||actors.length!==people().filter(p=>p.k[0]!=='u').length)return {ok:false,reason:'Choose available living faction members'};
   W.everyone({follow:'follow',hold:'guard',work:''}[command]);return {ok:true}
  },
  observe:task=>{const t=task.token;if(!t)return {status:'failed',reason:'Expedition missing'};
   if(t.cardinalReturned)return {status:t.cardinalOutcome==='completed'?'completed':'failed',step:'back',reason:t.cardinalOutcome==='completed'?'Assignment resolved and party returned':'Expedition returned without resolving assignment'};
   if(!trips().includes(t))return {status:'failed',reason:'Expedition no longer in this world'};
   return {status:'active',step:t.phase==='back'?'back':t.phase==='out'?'out':'work'}
  }});
 W.cardinalCompanions=cardinal;
 Q.EX.tick.push(dt=>{if(scope!==Q.state){scope=Q.state;cardinal.reset()}if(S()?.recs)cardinal.tick(dt)});
 function orderGroup(command){const actorIds=people().filter(p=>p.k[0]!=='u').map(p=>p.k),r=cardinal.issue(command,{actorIds});if(!r.ok)say(r.reason)}
 /* ---------- choosing who goes ---------- */
 const picks=new Set();
 function pick(type,id){const s=site(id),list=people(),f=info(id),teams=S().org?.teams||[],mine=[...picks].reduce((a,k)=>a+pw(rankOf(k)),0);
  Q.chat(`${type==='scout'?'👁 Scout mission':'⚔ Camp mission'} ${s.name}`,`${f.dist}m away · ${f.intel?`scouted: ${f.intel.count} people, ${f.intel.power.toLocaleString()} power`:`about ${f.count} people, ${f.power.toLocaleString()} power`} · chosen ${picks.size}: ${mine.toLocaleString()} power`,[
   [`▶ Send ${picks.size||'nobody yet'}`,()=>{if(!picks.size){say('Choose who goes first.');return pick(type,id)}const r=cardinal.issue('mission',{actorIds:[...picks],plan:CardinalCompanions.plans.qicube(type+':'+id,type),args:{type,site:id}});if(!r.ok){say(r.reason);return pick(type,id)}picks.clear()}],
   ['💀 Choose all undead',()=>{list.filter(p=>p.k[0]==='u').forEach(p=>picks.add(p.k));pick(type,id)}],
   ...uteams().map(t=>[`💀 Team ${t.name}`,()=>{list.filter(p=>p.k[0]==='u'&&t.uids.includes(p.k.slice(2))).forEach(p=>picks.add(p.k));pick(type,id)}]),
   ['💾 Save chosen undead as a team',()=>{const ids=[...picks].filter(k=>k[0]==='u').map(k=>k.slice(2));if(!ids.length)say('Choose some undead first.');else{const L=Q.state.lore||(Q.state.lore={skills:[],cult:[],flags:{}}),T=L.uteams||(L.uteams=[]);T.push({name:'Grave '+(T.length+1),uids:ids});Q.save();say('Undead team saved.')}pick(type,id)}],
   ['Choose everyone',()=>{list.forEach(p=>picks.add(p.k));pick(type,id)}],
   ...teams.map(t=>[`Team ${t.name}`,()=>{list.filter(p=>p.team===t.id).forEach(p=>picks.add(p.k));pick(type,id)}]),
   ...list.map(p=>[`${picks.has(p.k)?'✔':'○'} ${p.name} (${pw(p.rank).toLocaleString()} power)`,()=>{picks.has(p.k)?picks.delete(p.k):picks.add(p.k);pick(type,id)}])])}
 W.command={info,pick:(type,id)=>{picks.clear();pick(type,id)}};
 /* ---------- one button for every order ---------- */
 const OLD=['⚔ Orders','🏯 Seats','⚑ Faction','📜 Destiny'],old=t=>[...document.querySelectorAll('button')].find(b=>b.textContent===t);
 const main=document.createElement('button');main.id='commandBtn';main.textContent='⚑ Command';main.style.cssText='position:fixed;right:92px;top:8px;z-index:4';main.hidden=true;document.body.append(main);
 function menu(){Q.chat('⚑ Command',trips().length?trips().map(t=>`${t.name}: ${t.phase==='out'?'going':'returning'} (${Math.ceil(t.t)}s)`).join(' · '):'Nobody is on the road.',[
  ['⚔ War report: who attacks who',()=>W.warReport?.()],['🏯 Branches: staff and missions',()=>W.branches?.()],['📣 Living faction: follow me',()=>orderGroup('follow')],['📣 Living faction: guard the village',()=>orderGroup('hold')],['📣 Living faction: back to work',()=>orderGroup('work')],['🌌 Domain plane',()=>Q.domain?.menu()],
  ...[['Village orders','⚔ Orders'],['Faction, teams and reports','⚑ Faction'],['Seats and branches','🏯 Seats'],['Destiny','📜 Destiny']].map(([label,t])=>[label,()=>old(t)?.click()]),
  ...Object.entries(S().sites).filter(([,s])=>s.status==='active'&&s.kind!=='village').map(([id,s])=>[`🎯 ${s.name} · ${info(id).dist}m · ${info(id).power.toLocaleString()} power`,()=>Q.chat(s.name,`${info(id).count} people`,[['👁 Scout it',()=>W.command.pick('scout',id)],['⚔ Attack it',()=>W.command.pick('attack',id)]])]),
  ...(S().tlog||[]).slice(0,4).map(t=>['• '+t,menu])])}
 main.onclick=()=>{if(Q.mode==='play')menu()};
 Q.EX.tick.push(()=>{main.hidden=false;for(const t of OLD){const b=old(t);if(b)b.style.display='none'}})}
