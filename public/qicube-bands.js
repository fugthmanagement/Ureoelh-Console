// Homeless bandits settle, gather, train and grow their camp; allies answer alarms; aim, levels, the Domain plane, House Hebiupang.
const hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),TIER=['Camp','Hideout','Stronghold'],COST=[{wood:30,gold:15},{wood:80,gold:45}];
export function init(Q,W){
 const {T,hero,folk,EX,scene}=Q,S=()=>W.S,say=(t,s=5)=>Q.say(t,s),recs=()=>S().recs.filter(W.live),lore=()=>Q.state.lore||{flags:{},cult:[]};
 /* ---------- a day's work instead of standing ---------- */
 const work=(r,g,s,dt)=>{
  if(r.side!=='bandit'&&r.side!=='player')return false;
  const night=(Q.state.time%240)/240>.75;
  if(r.side==='player'){const i=Q.huts.findIndex(h=>!h.done);if(i>=0&&r.id%3){const h=Q.huts[i];if(W.go(r,g,h.x+r.id%3-1,h.z+2,2.6,dt)){r.pose='train';h.prog+=dt*.6;if(h.prog>35&&Q.repair){(Q.state.built||=[]).push(i);Q.repair(h,i);say('Your people rebuilt a home.')}}return true}}
  if(!r.task||(r.tt-=dt)<=0){const n=Math.random();r.task=night?(n<.6?'sleep':'guard'):r.side==='bandit'&&s&&n<.45?'wood':r.side==='bandit'&&s&&n<.6?'gold':n<.8?'train':'cultivate';r.tt=rnd(25,45);const c=s||{x:r.hx,z:r.hz},far=r.task==='wood'?22:r.task==='gold'?30:7,a=rnd(0,6.28);r.to={x:c.x+Math.cos(a)*far,z:c.z+Math.sin(a)*far*.6};r.carry=0}
  if(!W.go(r,g,r.to.x,r.to.z,r.carry?2.2:2.6,dt))return true;
  const t=r.task;
  if((t==='wood'||t==='gold')&&s){if(r.carry){s[t]=(s[t]||0)+r.carry;r.carry=0;r.task=null}else{r.pose='train';if((r.got=(r.got||0)+dt)>6){r.got=0;r.carry=t==='wood'?5:3;r.to={x:s.x+rnd(-4,4),z:s.z+rnd(-4,4)}}}return true}
  r.pose=t==='sleep'?'sit':t==='train'?'train':t==='cultivate'?'sit':'';
  if(t==='train'||t==='cultivate'){r.xp=(r.xp||0)+dt;if(r.xp>60+r.rank*20&&r.rank<Q.maxStep){r.xp=0;r.rank++;if(g){g.rank=r.rank;g.max=W.maxHp(r);g.hp=g.max}}}
  r.hp=Math.min(1,r.hp+dt*.02);return true};
 W.schedule=work;
 /* homeless bandits make their own camp */
 function settle(band){const before=S().nid,x=band.reduce((a,r)=>a+r.x,0)/band.length,z=band.reduce((a,r)=>a+r.z,0)/band.length,s=W.found('camp',{x:Math.max(130,Math.min(290,x)),z:Math.max(-100,Math.min(100,z))},'bandit',null,true);
  S().recs=S().recs.filter(r=>r.id<=before||r.site!==s.id);s.wood=0;s.gold=0;s.tier=0;s.supplies=0;band.forEach((r,i)=>{r.site=s.id;r.role=i===0?'captain':i===1?'lookout':i%2?'patrol':'guard';r.boss=i===0;r.obj=null;r.task=null});say(`A band of outlaws makes camp: ${s.name}.`,5)}
 const walls=new Map();
 function grow(id,s){const c=COST[s.tier||0];if(!c||(s.wood||0)<c.wood||(s.gold||0)<c.gold)return;s.wood-=c.wood;s.gold-=c.gold;s.tier=(s.tier||0)+1;s.name=s.name.replace(/Camp|Hideout/,TIER[s.tier]);s.morale=100;
  for(let i=0;i<2;i++)W.newRec(id,s.side,'guard',s.x+rnd(-5,5),s.z+rnd(-5,5),Q.state.step+s.tier);say(`${s.name}: they built it up into a ${TIER[s.tier].toLowerCase()}.`,5)}
 function fort(id,s){if(!s.tier||walls.get(id)?.tier===s.tier)return;const old=walls.get(id);if(old)scene.remove(old.g);const g=new T.Group(),n=26,rad=13,h=1.2+s.tier;for(let i=0;i<n;i++){if(i%13<2)continue;const a=i/n*6.283;Q.box(g,'#4a3524',Math.cos(a)*rad,h/2,Math.sin(a)*rad,.5,h,.5)}if(s.tier>1)Q.box(g,'#2b1d14',0,3,-rad,2.5,6,2.5);g.position.set(s.x,Q.ground(s.x),s.z);scene.add(g);walls.set(id,{g,tier:s.tier})}
 /* one is attacked, all who are near come */
 const lastHp=new Map();
 function alarm(){for(const r of recs()){const was=lastHp.get(r.id);lastHp.set(r.id,r.hp);if(was===undefined||r.hp>=was-.001)continue;const byYou=hyp(hero.pos.x-r.x,hero.pos.z-r.z)<14&&r.side!=='player';
   for(const m of recs()){if(m.side!==r.side||m.role==='child'||hyp(m.x-r.x,m.z-r.z)>45)continue;if(byYou)m.angry=true;m.order={x:r.x,z:r.z,until:Q.clock+15};m.think=0}if(r.site&&S().sites[r.site])S().sites[r.site].alert=2}}
 /* ---------- House Hebiupang ---------- */
 const soldiers=[],JIN=()=>({x:100,z:-3});
 function hebiupang(dt){const st=S(),jin=EX.actors.find(a=>!a.rec&&a.name==='Hebiupang Jin');
  if(st.heb?.done){for(const a of [jin,...soldiers])if(a){a.g.visible=false;a.pos.x=-500}return}
  if(!soldiers.length)for(let i=0;i<6;i++){const p=Q.person('#7a5a1e','Hebiupang Soldier'),x=JIN().x+2+(i%3)*1.6;p.pos.set(x,Q.ground(x),Q.roadZ(x)+(i<3?-4.5:-6));p.rank=Q.state.step-2;p.hp=p.max=100*Q.power(p.rank);soldiers.push(p)}
  for(const p of soldiers)if(!EX.actors.includes(p))EX.actors.push(p);
  if(!lore().flags.general)return;if(!st.heb){st.heb={t:30};say('Jin: "My house marches with you. Give me a moment to bring my soldiers to your village."',7)}
  if((st.heb.t-=dt)>0)return;
  const o=st.org||(st.org={type:'cult',name:'Inferno Cult',fame:0,loyalty:60,base:{x:-12,z:10},teams:[],escort:true,auto:true,subdue:false,nt:0}),team={id:++o.nt,name:'House Hebiupang'};o.teams.push(team);
  for(let i=0;i<10;i++){const lead=!i,r=W.newRec(null,'player','member',rnd(12,24),rnd(-6,8),Q.state.step+(lead?0:i<3?-1:-3),{org:true,team:team.id,clan:'House Hebiupang',prestige:true,cunning:0,honor:1,bond:60,rel:{},elder:i>0&&i<3});if(lead){r.name='Hebiupang Jin';team.lead=r.id}}
  st.heb.done=true;say('House Hebiupang arrives: Jin, two elders and seven soldiers. Your first sub-faction.',8);Q.save()}
 /* ---------- orders to everybody ---------- */
 const everyone=m=>{S().all=m;for(const r of recs())if(r.side==='player'){r.order=null;r.obj=null;r.task=null}say({follow:'Everyone: with me.',guard:'Everyone: hold the village.','':'Everyone: back to your work.'}[m]);Q.save()};
 W.everyone=everyone;
 const prevOrder=EX.order;EX.order=(n,dt)=>{const m=S()?.all;if(m&&lore().cult.includes(n.name)){const to=m==='follow'?hero.pos:{x:6,z:2},d=hyp(to.x-n.pos.x,to.z-n.pos.z);if(d>4){Q.step(n,(to.x-n.pos.x)/d*3.6*dt,(to.z-n.pos.z)/d*3.6*dt);n.face=Math.atan2(n.pos.x-to.x,n.pos.z-to.z)}n.task=m==='follow'?'Following you':'Guarding';return true}return prevOrder?.(n,dt)};
 /* ---------- aim ---------- */
 let aim=null;const ring=new T.Mesh(new T.RingGeometry(.9,1.15,24),new T.MeshBasicMaterial({color:'#ff3b4e',side:T.DoubleSide,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
 const all=()=>[...folk,...Q.raiders,...EX.actors].filter(a=>a.g.visible&&a.hp>0&&!(a.down>0));
 const mk=(text,css)=>{const e=document.createElement('button');e.textContent=text;e.style.cssText='position:fixed;z-index:4;'+css;e.hidden=true;document.body.append(e);return e};
 const bAim=mk('🎯 Aim','right:10px;top:30%;min-height:44px'),info=mk('','left:50%;transform:translateX(-50%);bottom:28px;white-space:nowrap;pointer-events:none;background:#160b10e6;border:1px solid #ff3b4e;color:#fff');
 bAim.onclick=()=>{const l=all().filter(a=>a.pos.distanceTo(hero.pos)<40).sort((a,b)=>a.pos.distanceTo(hero.pos)-b.pos.distanceTo(hero.pos));aim=l.length?l[(l.indexOf(aim)+1)%l.length]:null;if(!aim)say('Nobody to aim at.',2)};
 addEventListener('pointerup',e=>{if(e.target.tagName!=='CANVAS'||Q.mode!=='play')return;let best=null,bd=55;for(const a of all()){const p=a.pos.clone();p.y+=1.2;p.project(Q.camera);if(p.z>1)continue;const d=hyp((p.x*.5+.5)*innerWidth-e.clientX,(-p.y*.5+.5)*innerHeight-e.clientY);if(d<bd){bd=d;best=a}}if(best)aim=best});
 function aimTick(){bAim.hidden=false;if(aim){const dead=aim.hp<=0||aim.rec?.dead,gone=!all().includes(aim)||aim.pos.distanceTo(hero.pos)>60;if(dead||gone){if(dead)say(`☠ ${aim.name} has died.`,3);else if(aim.down>0)say(`${aim.name} is down.`,3);aim=null}}
  ring.visible=info.hidden=!!aim;info.hidden=!aim;if(!aim)return;ring.position.set(aim.pos.x,aim.pos.y+.15,aim.pos.z);info.textContent=`🎯 ${aim.name} · Lv.${(aim.rank|0)+1} ${Q.rankName(aim.rank|0)} · HP ${Math.ceil(aim.hp)}/${Math.ceil(aim.max)}`;
  if(hero.swing>0&&!hero.down&&aim.pos.distanceTo(hero.pos)<6)hero.face=Math.atan2(hero.pos.x-aim.pos.x,hero.pos.z-aim.pos.z)}
 W.onDeath?.push(r=>{if(hyp(r.x-hero.pos.x,r.z-hero.pos.z)<45)say(`☠ ${r.name} has died.`,3)});
 /* ---------- the Domain plane: the same land, purple, only your dead ---------- */
 let inside=false;const veil=document.createElement('div');veil.style.cssText='position:fixed;inset:0;background:#6a1fd0;mix-blend-mode:color;opacity:.75;pointer-events:none;display:none';document.querySelector('canvas').after(veil);
 const undead=()=>Q.undead||[];
 function enter(v){inside=v;veil.style.display=v?'block':'none';aim=null;if(!v){for(const a of [...folk,...Q.raiders,...EX.actors])if(!a.undead)a.g.visible=!a.away}say(v?'You step into your Domain.':'You return to the living world.')}
 function toDomain(u){u.dom=true;u.pos.set(rnd(-14,20),Q.ground(0),rnd(-14,16))}
 function banish(){const a=aim;if(!a)return say('Aim at someone first (🎯 or tap them).');if(a.undead){toDomain(a);aim=null;return say('Sent to the Domain.')}
  if(!(a.enemy||a.rec&&(a.rec.side==='bandit'||a.rec.side==='mainland')))return say('Only enemies and your undead can be sent.');if((a.rank|0)>Q.state.step+2)return say(`${a.name} is too strong to drag across.`);
  const rank=a.rank|0;if(a.rec){a.rec.dead=true;W.unbody(a.rec.id)}else Q.fall(a,hero);aim=null;const u=Q.raiseUndead?.(rank);if(u)toDomain(u);say(`${a.name} is dragged into your Domain and rises as yours.`,5);Q.save()}
 function menu(){Q.chat('🌌 Domain',`${undead().length} undead · ${undead().filter(u=>u.dom).length} in the Domain`,[[inside?'Leave the Domain':'Enter the Domain',()=>enter(!inside)],[`Send my aimed target${aim?': '+aim.name:''}`,banish],['Send all my undead there',()=>{undead().forEach(toDomain);say('Your dead return to the Domain.')}],['Call my undead to me',()=>{for(const u of undead()){u.dom=false;u.pos.set(hero.pos.x+rnd(-4,4),hero.pos.y,hero.pos.z+rnd(-4,4))}}]])}
 Q.domain={menu};
 let restored=false;
 function undeadTick(dt){const st=S();if(!restored&&Q.raiseUndead){restored=true;for(const d of st.undead||[]){const u=Q.raiseUndead(d.rank);if(u&&d.dom)toDomain(u)}}if(restored)st.undead=undead().map(u=>({rank:u.rank,dom:!!u.dom}));
  for(const u of undead()){u.undead=true;u.g.visible=!!u.dom===inside;if(u.dom){if(!u.to||u.pos.distanceTo(u.to)<1||(u.wt-=dt)<0){u.to=new T.Vector3(rnd(-14,24),u.pos.y,rnd(-16,18));u.wt=8}const d=u.pos.distanceTo(u.to)||1;Q.step(u,(u.to.x-u.pos.x)/d*1.4*dt,(u.to.z-u.pos.z)/d*1.4*dt);u.face=Math.atan2(u.pos.x-u.to.x,u.pos.z-u.to.z)}}}
 EX.after.push(()=>{if(!inside)return;for(const a of [...folk,...Q.raiders,...EX.actors])if(!a.undead){a.g.visible=false;a.tag.hidden=true;a.swing=0}});
 /* ---------- clock ---------- */
 let t=0,first=true;
 Q.EX.tick.push(dt=>{const st=S();if(!st?.recs)return;
  undeadTick(dt);hebiupang(dt);aimTick();
  for(const [id,s] of Object.entries(st.sites))if(s.status==='active'&&s.kind==='camp')fort(id,s);for(const [id,w] of walls){const s=st.sites[id];w.g.visible=s?.status==='active'}
  if(st.all==='follow')for(const r of recs())if(r.side==='player'&&!r.foe)r.order={x:hero.pos.x,z:hero.pos.z,until:Q.clock+2};
  if((t-=dt)>0)return;t=1;alarm();
  for(const a of [...folk,...Q.raiders,...EX.actors])if(!a.rec&&!folk.includes(a))a.label=`[Lv.${(a.rank|0)+1}] ${a.undead?'Undead Retainer':a.name}\n${Q.rankName(a.rank|0)}`;
  for(const [id,s] of Object.entries(st.sites))if(s.status==='active'&&s.kind==='camp'&&s.side==='bandit')grow(id,s);
  if(first&&!st.seeded){st.seeded=1;for(let i=0;i<5;i++)W.newRec(null,'bandit','patrol',190+i*2,-20+i,Q.state.step-2+(i?0:2))}first=false;
  const loose=recs().filter(r=>r.side==='bandit'&&(!r.site||st.sites[r.site]?.status!=='active'));if(loose.length>=3)settle(loose.slice(0,8))})}
