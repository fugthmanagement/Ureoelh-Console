/* Hate and on-combat system: remembers who hit you, lets factions hold grudges, and resets subordinates on load. */
(function(root){
 const C=root.MurimCore;
 const ACTIVE=45,COMBAT=12,WAR=25,RANGE=100;
 function init(s){
  const h=s.hate||(s.hate={});h.clock=+h.clock||0;h.combatUntil=+h.combatUntil||0;h.foes=h.foes||{};h.factions=h.factions||{};return h;
 }
 const factionKey=n=>String(n.memberOf||n.factionId||n.bloc||n.school||'');
 const ally=(s,n)=>!!(n.infernalUndead||n.companion||(s.followers||[]).includes(n.id));
 const atWar=(s,key)=>!!key&&(init(s).factions[key]?.score||0)>=WAR;
 function add(s,n,points,hitMe){
  if(!n||!Number.isFinite(n.id)||ally(s,n))return null;
  const h=init(s),f=h.foes[n.id]||(h.foes[n.id]={score:0,hits:0,at:0,hitMe:false});
  f.name=n.name;f.at=h.clock;h.combatUntil=h.clock+COMBAT;
  /* anyone who attacks you or yours, or is attacked, turns hostile */
  n.hostile=true;n.relation=Math.min(n.relation||0,-20);if(n.genesis)n.genesis.threat=Math.max(n.genesis.threat||0,30);
  if(hitMe&&f.hitMe&&h.clock-f.lastHit<1)return f;/* auras tick every frame: count them once a second */
  if(hitMe)f.lastHit=h.clock;f.score=Math.min(100,f.score+points);if(hitMe){f.hits++;f.hitMe=true}
  const key=factionKey(n);
  if(key&&n.kind!=='merchant'){const g=h.factions[key]||(h.factions[key]={score:0});g.score=Math.min(100,g.score+(hitMe?5:3))}
  return f;
 }
 /* Living enemy the subordinates should attack: whoever hit you most recently, then whoever you engaged, then war factions nearby. */
 function threat(s,live,range=RANGE){
  if(!s?.hate)return null;const h=s.hate;let best=null,bestRank=-Infinity;
  for(const n of live){
   if(!C.living(n)||ally(s,n)||n.region!==s.region||n.yielded)continue;
   const d=C.dist(n,s);if(d>range)continue;
   const f=h.foes[n.id],fresh=f&&h.clock-f.at<ACTIVE;
   let rank=fresh?(f.hitMe?2000:1000)-(h.clock-f.at)*10-d:atWar(s,factionKey(n))&&d<30?100-d:-Infinity;
   if(rank>bestRank){bestRank=rank;best=n}
  }
  return best;
 }
 const inCombat=s=>!!s?.hate&&s.hate.combatUntil>s.hate.clock;
 function tick(s,dt){
  const h=init(s);h.clock+=dt;
  for(const id of Object.keys(h.foes)){const n=s.npcs.find(q=>q.id===+id);if(!n||!C.living(n)||ally(s,n)||h.clock-h.foes[id].at>180)delete h.foes[id]}
  h.acc=(h.acc||0)+dt;if(h.acc<1)return;const step=h.acc;h.acc=0;
  if(!inCombat(s))for(const k of Object.keys(h.factions)){const g=h.factions[k];if(g.score<WAR){g.score-=step/20;if(g.score<=0)delete h.factions[k]}}
  for(const n of s.npcs)if(C.living(n)&&!ally(s,n)&&n.kind!=='merchant'&&n.region===s.region&&atWar(s,factionKey(n))&&C.dist(n,s)<30){n.hostile=true;if(n.genesis)n.genesis.threat=Math.max(n.genesis.threat||0,4)}
 }
 function peace(s,key){
  const h=init(s);delete h.factions[key];
  for(const n of s.npcs)if(factionKey(n)===key){delete h.foes[n.id];n.hostile=false;n.relation=Math.max(0,n.relation||0);n.relationship=Math.max(0,n.relationship||0);if(n.genesis){n.genesis.threat=0;n.genesis.target=null}}
 }
 /* Run on every load: subordinates drop stale targets and paths. Nobody is revived or newly bound. */
 function resetSubordinates(s){
  const h=init(s);h.foes={};h.combatUntil=0;let count=0;
  for(const n of s.npcs){
   if(!ally(s,n))continue;
   n.hostile=false;delete n._nav;delete n._navStuck;
   const g=n.genesis;if(g){Object.assign(g,{target:null,threat:0,windup:0,cool:0,stagger:0,walk:false,dest:null});delete g.rally;if(n.infernalUndead)g.goal='Protect the Infernal Cult leader'}
   if(n.infernalUndead&&C.living(n))n.arrived=true;
   count++;
  }
  return count;
 }
 /* Older saves numbered custom skills before Heavy Sword existed; shift them once. */
 function migrateSkills(s){
  const base=C.arts.length;
  if(s.artBase===undefined&&s.custom?.length&&root.MurimHeavySword){
   const move=id=>id>=base-1&&id<base-1+s.custom.length?id+1:id;
   s.learned=(s.learned||[]).map(move);if(s.hotkeys)s.hotkeys=s.hotkeys.map(move);
   if(s.mastery){const m={};for(const [k,v] of Object.entries(s.mastery))m[move(+k)]=v;s.mastery=m}
   for(const st of s.styles||[])if(st.ids)st.ids=st.ids.map(move);
  }
  s.artBase=base;
 }
 function panel(s){
  if(typeof document==='undefined')return;
  const h=init(s);let box=document.getElementById('hatePanel');
  if(!box){
   box=document.createElement('details');box.id='hatePanel';
   box.style.cssText='position:fixed;left:8px;top:calc(env(safe-area-inset-top) + 128px);z-index:6;max-width:220px;max-height:45vh;overflow:auto;background:#1a0d12e6;color:#ffe9e2;border:1px solid #a4434f;border-radius:10px;padding:6px 10px;font:12px system-ui';
   const sum=document.createElement('summary'),body=document.createElement('div');box.append(sum,body);document.body.append(box);
  }
  const foes=Object.values(h.foes).filter(f=>h.clock-f.at<ACTIVE).sort((a,b)=>b.at-a.at).slice(0,6),grudges=Object.entries(h.factions).sort((a,b)=>b[1].score-a[1].score).slice(0,6);
  box.hidden=!inCombat(s)&&!grudges.some(([,g])=>g.score>=WAR);
  const title=inCombat(s)?'⚔ IN COMBAT'+(foes[0]?' · '+foes[0].name:''):'☠ Faction war';
  if(box.firstChild.textContent!==title)box.firstChild.textContent=title;
  const sig=JSON.stringify([foes.map(f=>[f.name,f.hits]),grudges.map(([k,g])=>[k,Math.round(g.score)])]);
  if(box.dataset.sig===sig)return;box.dataset.sig=sig;const body=box.lastChild;body.replaceChildren();
  const line=t=>{const e=document.createElement('div');e.textContent=t;body.append(e);return e};
  for(const f of foes)line(f.name+(f.hits?' · hit you ×'+f.hits:' · engaged'));
  for(const [k,g] of grudges){const e=line(k+' · hate '+Math.round(g.score)+(g.score>=WAR?' · WAR':''));if(g.score>=WAR){const b=document.createElement('button');b.textContent='Make peace';b.onclick=()=>{peace(s,k);box.dataset.sig=''};e.append(' ',b)}}
 }
 const power=root.MurimPower;
 if(power?.hitPlayer){const base=power.hitPlayer;power.hitPlayer=function(s,n){const r=base.apply(this,arguments);if(n&&r!==0){add(s,n,12,true);s.lastAttackerId=n.id;s.lastAttackerName=n.name}return r}}
 const strike=C.strike;
 C.strike=function(s){
  const before=new Map((s.npcs||[]).map(n=>[n.id,n.hp])),r=strike.apply(this,arguments);
  if(r?.ok)for(const n of s.npcs)if(n.hp<before.get(n.id))add(s,n,8,false);
  return r;
 };
 root.MurimHate={init,add,threat,tick,peace,resetSubordinates,migrateSkills,inCombat,atWar,factionKey,panel,WAR};
})(typeof window==='undefined'?globalThis:window);
