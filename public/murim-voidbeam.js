/* Void Beam: capture selected enemies in the Infernal Domain and run an escape gauntlet. */
(function(root){
 'use strict';
 const C=()=>root.MurimCore,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const power=n=>(n.realm||0)*100+(n.stage||0)*22+(n.strength||10)*2+(n.willpower||10);
 function state(s){const q=s.infernal||(s.infernal={version:1,boundIds:[],temporaryIds:[],qiLock:0});q.prisoners=q.prisoners||{};q.prisonClock=q.prisonClock||0;return q}
 function capture(s,id){
  const q=state(s),n=s.npcs.find(x=>String(x.id)===String(id));
  if(!n||!C()?.living(n))return{ok:false,reason:'Select a living target first'};
  if(n.infernalBound||n.infernalPrisoned)return{ok:false,reason:'That soul is already bound to the Domain'};
  const d=Math.hypot((n.x||0)-(s.x||0),(n.z||0)-(s.z||0));
  if(d>55)return{ok:false,reason:'Void Beam target is beyond 55 metres'};
  if((s.qi||0)<55)return{ok:false,reason:'Void Beam requires 55 Qi'};
  s.qi-=55;n.infernalPrisoned=true;n.hostile=false;n.arrived=false;n.region=-99;n.genesis=n.genesis||{};n.genesis.target=null;n.genesis.threat=0;n.genesis.walk=false;n.genesis.goal='Trapped in the Domain Plane';
  const servants=[...new Set([...(q.boundIds||[]),...(q.temporaryIds||[])])].map(uid=>s.npcs.find(x=>x.id===uid)).filter(x=>x&&x.infernalUndead&&!x.dead&&x.hp>0&&!x.vesselClaimed);
  const now=(s.day||1)*120+(s.time||0);q.prisoners[n.id]={id:n.id,hp:n.hp,maxHp:n.maxHp||100,nextBattle:now+2,nextAttempt:now+30,escapeAt:0,escapePoint:null,defenders:servants.map(x=>({id:x.id,hp:Math.max(1,x.hp||x.maxHp||100),maxHp:Math.max(1,x.maxHp||100),power:power(x)})),wins:0,attempts:0};
  root.MurimDialogue?.remember(n,'Was taken by the Void Beam','Imprisoned in the Infernal Domain');
  C()?.log(s,n.name+' was pulled into the Infernal Domain by the Void Beam.');
  return{ok:true,message:n.name+' was dragged into the Domain Plane. Their escape attempt will be reported.',npc:n};
 }
 function location(s,id){
  const spots=[{name:'Ash Village outskirts',x:18,z:22},{name:'Reed Village road',x:-85,z:-55},{name:'Jade Village road',x:80,z:-60},{name:'North Watch shore',x:-70,z:80},{name:'East Harbor docks',x:85,z:90}];
  if((s.realm||0)>=6||s.mainland?.peninsulaUnlocked)spots.push({name:'Peninsula frontier',x:330,z:145});
  return spots[(Math.abs((s.seed||1)*31+(id||0)*17+((s.day||1)*13)+Math.floor(s.time||0))|0)%spots.length];
 }
 function tick(s,dt){
  if(!s)return;const q=state(s),now=(s.day||1)*120+(s.time||0);
  for(const [key,p] of Object.entries(q.prisoners)){
   const n=s.npcs.find(x=>String(x.id)===String(key));if(!n){delete q.prisoners[key];continue}
   if(p.escapeAt){
    if(now>=p.escapeAt){const loc=p.escapePoint||location(s,n.id);n.infernalPrisoned=false;n.arrived=true;n.region=s.region||0;n.x=loc.x;n.z=loc.z;n.hostile=true;n.dead=0;n.hp=Math.max(1,Math.min(n.maxHp||100,p.hp||n.hp||1));n.genesis=n.genesis||{};n.genesis.goal='Escaped the Infernal Domain · fleeing';n.genesis.target=null;n.genesis.threat=0;n.genesis.walk=true;delete q.prisoners[key];root.MurimNotice?.(n.name+' escaped the Domain Plane and reappeared near '+loc.name+' (map X '+Math.round(loc.x)+', Z '+Math.round(loc.z)+'). Hunt them down.')}
    continue;
   }
   p.hp=n.hp=Math.max(0,Math.min(n.maxHp||100,p.hp??n.hp??100));
   const living=p.defenders.filter(d=>d.hp>0);
   if(!living.length){
    if(now>=p.nextAttempt){
     p.attempts++;if(Math.random()<.10){p.escapePoint=location(s,n.id);p.escapeAt=now+10;root.MurimNotice?.('VOID PRISON ALERT · '+n.name+' found a breach and is attempting to escape. Likely emergence: '+p.escapePoint.name+' · X '+Math.round(p.escapePoint.x)+' / Z '+Math.round(p.escapePoint.z)+'. You have 10 seconds to intercept.')}
     else{for(const d of p.defenders)d.hp=d.maxHp;p.nextAttempt=now+30;p.nextBattle=now+2;root.MurimNotice?.(n.name+' failed an escape attempt. Domain undead are reforming; another attempt is possible in 30 seconds.')}
    }continue;
   }
   if(now<p.nextBattle)continue;p.nextBattle=now+2;
   const defender=living.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0],enemyPower=power(n),ratio=enemyPower/Math.max(1,defender.power);
   const hitToDefender=clamp(Math.round(4+ratio*9),3,42),hitToPrisoner=clamp(Math.round(5+(1/Math.max(.2,ratio))*8),3,38);
   defender.hp=Math.max(0,defender.hp-hitToDefender);p.hp=Math.max(0,p.hp-hitToPrisoner);n.hp=p.hp;p.wins++;
   if(p.hp<=0){delete q.prisoners[key];n.infernalPrisoned=false;n.arrived=true;n.region=s.region||0;n.x=s.x+3;n.z=s.z+2;n.dead=0;n.active=true;n.hp=Math.max(1,Math.round((n.maxHp||100)*.5));n.hostile=false;n.infernalUndead=true;n.infernalTemporary=true;n.loyalty=100;n.relationship=100;n.relation=100;n.memberOf='Infernal Cult';s.followers=s.followers||[];if(!s.followers.includes(n.id))s.followers.push(n.id);q.temporaryIds=q.temporaryIds||[];if(!q.temporaryIds.includes(n.id))q.temporaryIds.push(n.id);if(n.genesis){n.genesis.goal='Serve the Infernal Cult';n.genesis.target=null}root.MurimNotice?.(n.name+' was torn apart by the Domain undead and rose as your servant.')}
   else if(!p.defenders.some(d=>d.hp>0)){p.nextAttempt=now+30;root.MurimNotice?.(n.name+' defeated the Domain defenders. Escape attempt in 30 seconds.')}
  }
 }
 function list(s){return Object.values(state(s).prisoners)}
 function render(c,s,tell,save,redraw){
  const q=state(s),el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
  c.append(el('b','VOID BEAM · DOMAIN PRISON'));
  const select=el('select');select.add(new Option('Select a living target',''));for(const n of s.npcs.filter(n=>C()?.living(n)&&!n.infernalBound&&!n.infernalPrisoned).slice(0,150))select.add(new Option(n.name+' · '+(C().realms[n.realm||0]||'Unknown'),n.id));c.append(select);
  const fire=el('button','Fire Void Beam · 55 Qi');fire.onclick=()=>{const r=capture(s,select.value);tell(r.message||r.reason);save();redraw()};c.append(fire);
  c.append(el('p','Captured souls fight your Domain servants. If they defeat every defender, they get one 10% escape chance every 30 seconds. A successful breach gives you a 10-second interception warning.'));
  for(const p of list(s)){const n=s.npcs.find(x=>x.id===p.id);c.append(el('p',(n?.name||'Unknown prisoner')+' · HP '+Math.ceil(p.hp)+' / '+p.maxHp+' · Undead standing '+p.defenders.filter(d=>d.hp>0).length+' / '+p.defenders.length+' · Escape attempts '+p.attempts+(p.escapeAt?' · BREACH IN PROGRESS':'')))}
 }
 root.MurimVoidBeam={capture,tick,list,render,location};
})(window);
