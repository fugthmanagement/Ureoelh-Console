/* Dark Mother Gift Art, Infernal Cult persistence, disciple gathering and the Domain Plane. */
(function(root){
 const bodyAlive=n=>!!n&&!n.dead&&n.hp>0&&n.active!==false&&!n.vesselClaimed&&!n.possessed&&!n.infernalPrisoned;
 const C=()=>root.MurimCore,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.z||0)-(b.z||0));
 const ARTS=[
  {id:100,name:'Raise Undead',cost:18,realm:0,range:14,type:'Necromancy'},
  {id:101,name:'Undead Ascension',cost:24,realm:0,range:14,type:'Necromancy'},
  {id:102,name:'True Life',cost:40,realm:0,range:14,type:'Necromancy'},
  {id:103,name:'Infernal Summons',cost:12,realm:0,range:0,type:'Domain'},
  {id:104,name:'Recall to Domain',cost:0,realm:0,range:0,type:'Domain'},
  {id:105,name:'Void Beam',cost:55,realm:0,range:55,type:'Domain Prison'}
 ];
 function init(s){
  const q=s.infernal||(s.infernal={version:1,boundIds:[],temporaryIds:[],gather:{},qiLock:0,domain:false});
  q.boundIds=Array.isArray(q.boundIds)?q.boundIds:[];
  q.temporaryIds=Array.isArray(q.temporaryIds)?q.temporaryIds:[];
  q.gather=q.gather||{};q.qiLock=Math.max(0,+q.qiLock||0);
  s.followers=s.followers||[];s.gathered=s.gathered||{};
  s.styles=s.styles||[];
  if(!s.styles.some(x=>x.name==='Dark Mother Gift Art')){
   s.styles.push({name:'Dark Mother Gift Art',color:'#34142f',ids:ARTS.map(a=>a.id),realm:0});
  }
  {const st=s.styles.find(x=>x.name==='Dark Mother Gift Art');if(st)st.ids=ARTS.map(a=>a.id)}
  const ids=new Set([...q.boundIds,...q.temporaryIds]),boundSet=new Set(q.boundIds),temporarySet=new Set(q.temporaryIds),byId=new Map(s.npcs.map(n=>[n.id,n]));const followers=new Set(s.followers);
  for(const n of s.npcs){
   if(!(n.infernalUndead||ids.has(n.id))||n.vesselClaimed||n.possessed||n.infernalPrisoned)continue;
   n.infernalUndead=true;n.infernalNoInfighting=true;n.hostile=false;n.loyalty=100;n.relationship=100;n.relation=Math.max(0,n.relation||0);n.genesis=n.genesis||{};
   if(boundSet.has(n.id)||n.infernalBound){n.infernalBound=true;n.infernalCult='Infernal Cult';n.memberOf='Infernal Cult';n.factionType='Cult';n.rank='Bound Undead';if(!boundSet.has(n.id)){q.boundIds.push(n.id);boundSet.add(n.id)}}
   else if(bodyAlive(n)&&!temporarySet.has(n.id)){q.temporaryIds.push(n.id);temporarySet.add(n.id)}
   if(n.region!==-1&&bodyAlive(n)&&n.arrived)followers.add(n.id);else followers.delete(n.id);
   if(q.aiSyncVersion!==3&&bodyAlive(n)&&n.region!==-1){n.arrived=true;n.stay=false;clearAI(n,'Protect the Infernal Cult leader');followers.add(n.id)}
  }
  q.aiSyncVersion=3;q.boundIds=[...new Set(q.boundIds)].filter(id=>byId.has(id)&&!byId.get(id).vesselClaimed);q.temporaryIds=[...new Set(q.temporaryIds)].filter(id=>!boundSet.has(id)&&bodyAlive(byId.get(id)));s.followers=[...followers];
  return q;
 }
 const art=id=>ARTS.find(a=>a.id===+id)||null;
 function needType(s){if((s.wood||0)<10)return 'wood';if((s.silver||0)<50)return 'silver';if((s.herbs||0)<10)return 'herb';return 'stone';}
 function nearestUndead(s,r=14){return s.npcs.filter(n=>n.infernalUndead&&C().living(n)&&dist(s,n)<=r).sort((a,b)=>dist(s,a)-dist(s,b))[0]||null}
 function raise(s){
  const q=init(s),C0=C(),per=18;if(s.qi<per)return {ok:false,reason:'Raise Undead requires '+per+' Qi'};
  const bodies=s.npcs.filter(n=>!C0.living(n)&&!n.possessed&&!n.vesselClaimed&&!n.infernalPrisoned&&n.region!==-1&&(n.region===s.region||n.graveRegion===s.region||n.corpseRegion===s.region)&&(()=>{const p=n.corpsePosition||n.gravePosition||n.lastPosition||n;return Math.hypot((p.x??n.x??0)-(s.x||0),(p.z??n.z??0)-(s.z||0))<=18})()).sort((a,b)=>{const p=a.corpsePosition||a.gravePosition||a.lastPosition||a,q=b.corpsePosition||b.gravePosition||b.lastPosition||b;return Math.hypot((p.x??a.x??0)-(s.x||0),(p.z??a.z??0)-(s.z||0))-Math.hypot((q.x??b.x??0)-(s.x||0),(q.z??b.z??0)-(s.z||0))});
  if(!bodies.length)return {ok:false,reason:'No dead bodies within 18 metres (bodies and bones can be raised again and again)'};
  let k=0,first=null;
  for(const n of bodies){if(s.qi<per)break;
   const age=n.deadAt!=null?Math.max(0,(s.day*120+s.time)-n.deadAt):0,rot=Math.min(.6,age/500)+(n.bones?.1:0);
   const grave=n.corpsePosition||n.gravePosition||n.lastPosition;if(grave&&Number.isFinite(grave.x)&&Number.isFinite(grave.z)){n.x=grave.x;n.z=grave.z}n.region=s.region;n.spawnCorpse=false;if(!C0.resurrect(s,n))continue;clearAI(n,'Serve the Infernal Cult');n.injury={bleed:0,limbs:Array.isArray(n.injury?.limbs)?n.injury.limbs:[],down:false};n.deadAt=null;n.vanished=false;n.graveRaisedAt=s.day*120+s.time;
   s.qi-=per;n.infernalUndead=true;n.infernalColor=s.aura||'#62e5ca';n.arrived=true;n.region=s.region;n.infernalTemporary=!n.infernalBound;n.infernalNoInfighting=true;n.hostile=false;n.loyalty=100;n.relationship=100;n.bones=false;n.hp=Math.max(1,Math.round((n.maxHp||100)*(.6-rot)));n.infernalResummonAt=0;
   n.genesis=n.genesis||{};n.genesis.goal='Serve the Infernal Cult';n.genesis.target=null;n.genesis.threat=0;n.genesis.memory=n.genesis.memory||[];
   if(!s.followers.includes(n.id))s.followers.push(n.id);if(!n.infernalBound&&!q.temporaryIds.includes(n.id))q.temporaryIds.push(n.id);first=first||n;k++}
  if(!k)return {ok:false,reason:'Those bodies cannot be raised'};
  q.totalRaised=(q.totalRaised||0)+k;q.undeadPopulation=(q.undeadPopulation||0)+k;C0.log(s,'The Dark Mother raises '+k+' servant(s).');return {ok:true,message:k+' servant(s) risen. Undead population: '+q.undeadPopulation+'. No faction roster cap applies.',npc:first};
 }
 function frail(n,add){if(!n.frailBase)n.frailBase=n.maxHp||100;n.maxHp=Math.max(1,Math.floor(n.frailBase*.5));n.frailT=Math.min(1800,(n.frailT||0)+add)}
 function cure(n){if(n.frailBase){n.maxHp=n.frailBase;delete n.frailBase;n.frailT=0}}
 function ascend(s,n=nearestUndead(s)){
  if(!n||!n.infernalUndead||!C().living(n))return {ok:false,reason:'Choose one of your living raised undead nearby'};
  if(s.qi<24)return {ok:false,reason:'Undead Ascension requires 24 Qi'};
  s.qi-=24;frail(n,150);n.hp=Math.min(n.maxHp,Math.max(1,Math.floor(n.maxHp*.8)));
  if((n.stage||0)<3)n.stage=(n.stage||0)+1;else{n.stage=0;n.realm=Math.min(C().realms.length-1,(n.realm||0)+1)}
  n.infernalAscensions=(n.infernalAscensions||0)+1;n.genesis=n.genesis||{};n.genesis.goal='Ascended undead servant';
  C().log(s,n.name+' ascended; frail for '+Math.round(n.frailT)+' s (stacks, heals faster while resting).');
  return {ok:true,message:n.name+' ascended to '+C().stages[n.stage]+' '+C().realms[n.realm]+'. Frailty debuff '+Math.round(n.frailT)+' s; rest to recover faster.'};
 }
 function trueLife(s,n=nearestUndead(s)){
  const q=init(s);if(!n||!n.infernalUndead||!C().living(n))return {ok:false,reason:'Choose a living raised undead nearby'};
  if(n.infernalBound||q.boundIds.includes(n.id))return {ok:false,reason:'This servant is already permanently bound'};
  if(s.qi<40)return {ok:false,reason:'True Life requires 40 Qi'};
  s.qi-=40;const lock=30+Math.floor(Math.random()*61);q.qiLock=Math.max(q.qiLock,lock);q.lastQi=s.qi;
  cure(n);n.infernalBound=true;n.infernalTemporary=false;n.infernalTrueLife=true;n.infernalUndead=true;n.infernalNoInfighting=true;n.infernalCult='Infernal Cult';n.memberOf='Infernal Cult';n.factionType='Cult';n.rank='Bound Undead';n.hostile=false;n.loyalty=100;n.relationship=100;n.relation=Math.max(0,n.relation||0);n.genesis=n.genesis||{};n.genesis.target=null;n.genesis.threat=0;n.genesis.goal='Protect the Infernal Cult leader';
  q.temporaryIds=q.temporaryIds.filter(id=>id!==n.id);if(!q.boundIds.includes(n.id))q.boundIds.push(n.id);if(!s.followers.includes(n.id))s.followers.push(n.id);
  C().log(s,n.name+' has sworn True Life to the Infernal Cult. Qi recovery sealed for '+lock+' seconds.');
  return {ok:true,message:n.name+' is now a permanent Infernal Cult member. Qi recovery sealed for '+lock+' seconds.'};
 }
 function clearAI(n,goal){const g=n.genesis||(n.genesis={});Object.assign(g,{target:null,threat:0,windup:0,cool:0,stagger:0,guard:0,walk:false,dest:null,goal,hunger:0});for(const k of ['rally','feud','lastKillId'])delete g[k];if(!Array.isArray(g.memory))g.memory=[];if(!Number.isFinite(g.silver))g.silver=0;if(!Number.isFinite(g.kills))g.kills=0;delete n._nav;delete n._navStuck;delete n.mindS;delete n.eatTask;delete n.carryTask;n._infernalAiReset=(n._infernalAiReset||0)+1}
 function detachDuties(s,n){n.strikeOrder=null;delete n.conquestDuty;delete n.campRole;delete n.campOrder;delete n.missionDuty;delete n.branchDuty;delete n._tasked;delete n._stayPrev;delete n.leash;for(const c of s.conquest?.camps||[]){c.members=(c.members||[]).filter(id=>id!==n.id);if(c.leaderId===n.id)c.leaderId=null}for(const t of s.teams||[]){t.members=(t.members||[]).filter(id=>id!==n.id);if(t.leaderId===n.id)t.leaderId=t.members[0]??null}delete n.teamId}
 function resetServant(s,n,heal=true){if(!bodyAlive(n)||n.region===-1)return false;n.infernalUndead=true;n.infernalNoInfighting=true;n.hostile=false;n.loyalty=100;n.relationship=100;n.active=true;n.arrived=true;n.stay=false;n.dead=0;n.vanished=false;n.maxHp=Math.max(1,n.maxHp||100);if(heal)n.hp=n.maxHp;n.injury=n.injury||{bleed:0,limbs:[],down:false};n.injury.down=false;n.injury.bleed=0;n.yielded=false;n.interrogated=false;n.stationary=false;clearAI(n,'Protect the Infernal Cult leader');if(!s.followers.includes(n.id))s.followers.push(n.id);return true}
 function resetAll(s){init(s);let count=0;for(const n of s.npcs)if(n.infernalUndead&&n.region!==-1&&bodyAlive(n)){detachDuties(s,n);if(resetServant(s,n))count++}return {ok:count>0,message:'AI reset and protection resynchronized for '+count+' deployed undead.'}}
 function summon(s,count=1,chosen){
  const q=init(s),now=(s.day||1)*120+(s.time||0),pool=roster(s,'summon'),ids=Array.isArray(chosen)?new Set(chosen.map(Number)):null;let done=0,waiting=0,short=0;
  const selected=ids?pool.filter(n=>ids.has(n.id)):pool.slice(0,Math.max(0,count|0));
  for(const n of selected){const bound=q.boundIds.includes(n.id);if(!bodyAlive(n)){if(!bound)continue;if(!n.infernalResummonAt)n.infernalResummonAt=now+60;if(n.infernalResummonAt>now){waiting++;continue}}
   if(s.qi<12){short++;continue}if(!bodyAlive(n)){cure(n);n.deadAt=null;n.vanished=false;n.bones=false;n.dead=0;n.active=true;n.arrived=true;n.hp=n.maxHp;delete n.corpsePosition;n.injury={bleed:0,limbs:[],down:false};n.infernalResummonAt=0}
   s.qi-=12;detachDuties(s,n);n.region=s.region;const pos={x:s.x+Math.cos(done*2.4)*(3+done%3),z:s.z+Math.sin(done*2.4)*(3+done%3)};const free=root.MurimSolid?.free?.(pos.x,pos.z)||pos;n.x=free.x;n.z=free.z;n.infernalUndead=true;n.infernalBound=bound;n.infernalTemporary=!bound;n.infernalColor=s.aura||'#62e5ca';if(bound){n.infernalCult='Infernal Cult';n.memberOf='Infernal Cult';n.factionType='Cult';n.rank='Bound Undead'}
   resetServant(s,n,false);done++;
  }
  return {ok:done>0,message:done+' servant(s) summoned to your side.'+(waiting?' '+waiting+' fallen bound servant(s) still on cooldown.':'')+(short?' '+short+' need more Qi.':'')};
 }
 function returnAll(s,keepIds=[],autoKeep=0){init(s);const all=roster(s,'recall'),keep=new Set((Array.isArray(keepIds)?keepIds:[]).map(Number));if(!keep.size&&autoKeep>0)all.slice(0,autoKeep).forEach(n=>keep.add(n.id));let recalled=0,stayed=0;for(const p of all){if(keep.has(p.id)){detachDuties(s,p);resetServant(s,p,false);stayed++;continue}detachDuties(s,p);p.region=-1;p.x=-9999;p.z=-9999;p.stay=true;p.hostile=false;p.active=true;p.arrived=true;clearAI(p,'Waiting in the Domain Plane');s.followers=s.followers.filter(x=>x!==p.id);recalled++}return {ok:recalled>0||stayed>0,message:recalled+' undead recalled to the Domain Plane · '+stayed+' kept at your side.'}}
/* Summon / recall picker: the slider picks how many (strongest first), the checkmarks pick exactly who. */
 const power=n=>(n.realm||0)*100+(n.stage||0)*20+(n.maxHp||0)*.08;
 function roster(s,mode){const q=init(s);return s.npcs.filter(n=>!n.vesselClaimed&&!n.possessed&&!n.infernalPrisoned&&(mode==='summon'?(q.boundIds.includes(n.id)||q.temporaryIds.includes(n.id)&&n.region===-1&&bodyAlive(n)):n.infernalUndead&&n.region!==-1&&bodyAlive(n))).sort((a,b)=>power(b)-power(a))}
 function openPicker(s,mode){
  if(typeof document==='undefined')return false;const list=roster(s,mode);if(!list.length)return false;
  document.getElementById('servantPicker')?.remove();
  const summoning=mode==='summon',el=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e};
  const back=el('div');back.id='servantPicker';back.style.cssText='position:fixed;inset:0;z-index:100000;background:#000a;display:flex;align-items:center;justify-content:center;font:14px system-ui;color:#f2e9f7';
  const box=el('div');box.style.cssText='width:min(440px,92vw);max-height:88vh;display:flex;flex-direction:column;gap:8px;background:#1b1022;border:1px solid #9465a4;border-radius:12px;padding:12px';
  const count=el('b'),range=el('input'),items=el('div');range.type='range';range.min=0;range.max=list.length;range.value=summoning?list.length:Math.ceil(list.length/2);range.style.width='100%';
  items.style.cssText='overflow:auto;flex:1;min-height:80px;border-block:1px solid #4a3255';
  const checks=list.map(n=>{const row=el('label');row.style.cssText='display:flex;gap:10px;align-items:center;padding:8px 2px';const cb=el('input');cb.type='checkbox';cb.value=n.id;cb.style.cssText='width:22px;height:22px';
   row.append(cb,el('span',n.name+' · '+C().realms[n.realm||0]+' · '+(bodyAlive(n)?Math.ceil(n.hp)+' HP':'fallen')+(n.region===s.region?' · here':'')));items.append(row);return cb});
  const go=el('button'),cancel=el('button','Cancel'),bar=el('div');bar.style.cssText='display:flex;gap:8px';
  for(const b of [go,cancel])b.style.cssText='flex:1;padding:11px;border-radius:9px;border:1px solid #9465a4;background:#2c1a36;color:#fff';
  const picked=()=>checks.filter(c=>c.checked).map(c=>+c.value);
  const update=()=>{const k=picked().length;range.value=k;count.textContent=summoning?'Summon '+k+' of '+list.length+' · '+k*12+' Qi':'Keep '+k+' here · recall '+(list.length-k);go.textContent=summoning?'Summon':'Recall the rest';go.disabled=summoning&&!k};
  const fill=k=>checks.forEach((c,i)=>c.checked=i<k);
  range.oninput=()=>{fill(+range.value);update()};items.onchange=update;cancel.onclick=()=>back.remove();
  go.onclick=()=>{const r=summoning?summon(s,0,picked()):returnAll(s,picked(),0);back.remove();root.MurimUI?.tell(r.message||r.reason);root.MurimUI?.save();root.MurimUI?.redraw?.()};
  fill(+range.value);update();bar.append(go,cancel);box.append(el('b',summoning?'Summon servants · checked ones come to you':'Recall servants · checked ones stay with you'),count,range,items,bar);back.append(box);document.body.append(back);return true;
 }
 function preserveRespawn(old,fresh){
  const q=init(old),oldIds=q.boundIds.slice(),mapping=new Map();fresh.infernal=JSON.parse(JSON.stringify(q));fresh.npcs=fresh.npcs||[];fresh.followers=[];
  let next=Math.max(0,...fresh.npcs.map(n=>Number(n.id)||0))+1;
  for(const n of old.npcs.filter(n=>oldIds.includes(n.id))){const copy=JSON.parse(JSON.stringify(n));const previous=copy.id;copy.id=next++;mapping.set(previous,copy.id);copy.active=true;copy.dead=0;copy.hp=Math.max(1,Math.round((copy.maxHp||100)*.45));copy.region=0;copy.x=8+fresh.npcs.length%7*2;copy.z=8+fresh.npcs.length%5*2;copy.hostile=false;copy.infernalBound=true;copy.infernalUndead=true;copy.infernalColor=old.aura||'#62e5ca';copy.infernalTemporary=false;copy.infernalCult='Infernal Cult';copy.memberOf='Infernal Cult';copy.factionType='Cult';copy.rank='Bound Undead';fresh.npcs.push(copy);fresh.followers.push(copy.id)}
  fresh.infernal.boundIds=oldIds.map(id=>mapping.get(id)).filter(id=>id!==undefined);fresh.infernal.temporaryIds=[];return fresh;
 }
 function tick(s,dt,resources=[]){
  if(!s)return;const q=s.infernal||init(s);root.MurimVoidBeam?.tick(s,dt);
  if(q.qiLock>0){q.qiLock=Math.max(0,q.qiLock-dt);s.qi=Math.min(s.qi,Number.isFinite(q.lastQi)?q.lastQi:s.qi);q.lastQi=s.qi;q.qiLocked=true}else{q.qiLocked=false;q.lastQi=s.qi;}
  /* Frailty recovers over time (3x faster while resting); dead bodies rot to bones at 150 s and vanish at 300 s but the grave stays raisable. */
  q.acc=(q.acc||0)+dt;
  if(q.acc>=1){const step=q.acc;q.acc=0;init(s);const now=s.day*120+s.time;
   for(const n of s.npcs){
    if(n.infernalUndead&&!n.vesselClaimed){n.infernalColor=s.aura||n.infernalColor||'#62e5ca';n.hostile=false;n.infernalNoInfighting=true;n.loyalty=100;n.relationship=100;if(bodyAlive(n)){if(n.region===-1)n.hp=Math.min(n.maxHp,n.hp+step*2);else n.hp=Math.min(n.maxHp,n.hp+step*.35);if(n.genesis)n.genesis.hunger=0}}
    if(n.frailBase&&bodyAlive(n)){n.frailT-=step*(n.stay||n.meditate||(n.genesis&&n.genesis.goal==='Hold position')?3:1);if(n.frailT<=0){const r=n.hp/n.maxHp;n.maxHp=n.frailBase;n.hp=Math.min(n.maxHp,Math.round(n.maxHp*r));delete n.frailBase;n.frailT=0}}
    if(!n.vesselClaimed&&!n.possessed&&!n.infernalPrisoned&&n.region!==-1&&(n.dead||n.hp<=0||n.active===false)){if(n.deadAt==null)n.deadAt=now;const age=now-n.deadAt;
     if(n.infernalBound&&!n.infernalResummonAt)n.infernalResummonAt=now+60;
     if(age>150)n.bones=true;
     if(age>300&&!n.vanished&&!n.infernalBound&&!(s.followers||[]).includes(n.id))n.vanished=true;
    }
   }
  }
  /* Temporary dead servants stay dead when killed; permanent members remain on the roster. */
  for(const id of q.temporaryIds.slice()){const n=s.npcs.find(x=>x.id===id);if(!n||!bodyAlive(n)){q.temporaryIds=q.temporaryIds.filter(x=>x!==id);s.followers=s.followers.filter(x=>x!==id)}}
 }
 function cast(s,id,targetId){if(+id===100)return raise(s);if(+id===101)return ascend(s);if(+id===102)return trueLife(s);if(+id===103&&openPicker(s,'summon'))return {ok:true,message:'Choose who to summon'};if(+id===104&&openPicker(s,'recall'))return {ok:true,message:'Choose who stays'};if(+id===103)return summon(s,roster(s,'summon').length);if(+id===104)return returnAll(s,[],0);if(+id===105)return root.MurimVoidBeam?.capture(s,targetId??s.targetId)??{ok:false,reason:'Void Beam module unavailable'};return {ok:false,reason:'Unknown Dark Mother Gift Art technique'}}
 function render(c,env){
  const {s,tell,save,redraw}=env,q=init(s),el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e},btn=(txt,fn)=>{const b=el('button',txt);b.onclick=()=>{const r=fn();tell(r.message||r.reason||txt);save();redraw()};c.append(b);return b};
  c.append(el('b','DARK MOTHER GIFT ART · INFERNAL CULT'));c.append(el('p','UNDEAD POPULATION: '+q.boundIds.length+' permanently bound · '+q.temporaryIds.length+' temporary. This is separate from the living faction roster and has no faction-member cap.'));
  c.append(el('p','Raise nearby corpses, strengthen undead by sacrificing their maximum health, bind chosen servants permanently, and command your Domain Plane.'));
  for(const a of ARTS){const row=el('div',a.name+' · '+a.cost+' Qi · '+a.type);row.style.cssText='padding:7px;margin:5px 0;border:1px solid #68436d;border-radius:8px';c.append(row);
   for(let i=0;i<3;i++){const b=el('button','Bind to skill slot '+(i+1));b.onclick=()=>{s.hotkeys=s.hotkeys||[8,9,10];s.hotkeys[i]=a.id;save();redraw();tell(a.name+' bound to slot '+(i+1))};row.append(b)}
  }
  c.append(el('hr'));
  btn('Raise nearest dead body · 18 Qi',()=>raise(s));
  btn('Ascend nearest undead · halve max health · 24 Qi',()=>ascend(s));
  btn('True Life · permanent Infernal Cult binding · 40 Qi',()=>trueLife(s));
  btn('Summon servants · choose who and how many',()=>openPicker(s,'summon')?{ok:true,message:'Choose who to summon'}:{ok:false,reason:'No recalled or permanently bound servants yet'});
  btn('Reset deployed undead AI · clear stuck targets / restore protection',()=>resetAll(s));
  btn('Recall servants · choose who stays',()=>openPicker(s,'recall')?{ok:true,message:'Choose who stays'}:{ok:false,reason:'No servants deployed'});
  btn('Enter the Domain Plane',()=>{openDomain(s);return {ok:true,message:'Entering the Domain Plane.'}});
  root.MurimVoidBeam?.render(c,s,tell,save,redraw);
  c.append(el('p','Permanent members: '+q.boundIds.length+' · Temporary raised servants: '+q.temporaryIds.length+' · Qi recovery lock: '+Math.ceil(q.qiLock)+'s'));
  for(const id of q.boundIds){const n=s.npcs.find(x=>x.id===id);if(n)c.append(el('div',n.name+' · '+(bodyAlive(n)?(n.region===-1?'Bound / in Domain':'Bound / alive'):'Bound / fallen')+' · '+C().realms[n.realm||0]));}

 }
 function openDomain(s){
  if(root.MurimDomain3D?.open){root.MurimDomain3D.open(s);return}
  if(document.getElementById('infernalDomain'))return;
  const q=init(s),overlay=document.createElement('div');overlay.id='infernalDomain';overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#020106;color:#eee;overflow:hidden;font:14px system-ui';
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block';overlay.append(canvas);
  const title=document.createElement('div');title.textContent='THE DOMAIN PLANE · INFERNAL CULT';title.style.cssText='position:absolute;top:18px;left:0;right:0;text-align:center;letter-spacing:.18em;color:#c9a4d5;text-shadow:0 0 18px #8a36a5';overlay.append(title);
  const close=document.createElement('button');close.textContent='Return to the Living World';close.style.cssText='position:absolute;bottom:24px;left:50%;transform:translateX(-50%);padding:12px 20px;background:#24152a;color:#fff;border:1px solid #9465a4;border-radius:9px';close.onclick=()=>{overlay.remove();};overlay.append(close);document.body.append(overlay);
  const ctx=canvas.getContext('2d'),people=[...new Set([...q.boundIds,...q.temporaryIds])].map((id,i)=>({id,prisoner:false,x:Math.random(),y:.48+Math.random()*.35,phase:Math.random()*6.28,speed:.004+Math.random()*.008})).concat(Object.keys(q.prisoners||{}).map((id,i)=>({id,prisoner:true,x:.15+(i%5)*.16,y:.45+Math.random()*.28,phase:Math.random()*6.28,speed:.002})));let raf=0;
  function draw(t){if(!overlay.isConnected)return;const w=canvas.width=Math.max(1,Math.floor(innerWidth*devicePixelRatio)),h=canvas.height=Math.max(1,Math.floor(innerHeight*devicePixelRatio));ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);const W=innerWidth,H=innerHeight;
   const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#020108');g.addColorStop(.52,'#100817');g.addColorStop(1,'#030205');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   for(let i=0;i<70;i++){const x=(i*97.3+t*.002)%W,y=(i*53.7)%Math.max(1,H*.65);ctx.fillStyle='rgba(173,111,194,.18)';ctx.fillRect(x,y,1.5,1.5)}
   ctx.fillStyle='#130d19';ctx.beginPath();ctx.moveTo(0,H*.78);for(let x=0;x<=W;x+=24)ctx.lineTo(x,H*.72+Math.sin(x*.009+t*.0003)*18+Math.cos(x*.017)*8);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
   for(let i=0;i<people.length;i++){const p=people[i];p.x+=Math.sin(t*.0003+p.phase)*p.speed*.12;p.y+=Math.cos(t*.0002+p.phase)*.00008;if(p.x<-.05)p.x=1.05;if(p.x>1.05)p.x=-.05;const x=p.x*W,y=p.y*H,scale=.55+(i%7)*.08;ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle=p.prisoner?'#4a101b':'#09080c';ctx.shadowColor=p.prisoner?'#ed435b':'#9a4bb5';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(0,-28,9,0,Math.PI*2);ctx.fill();ctx.fillRect(-8,-20,16,36);ctx.fillRect(-13,12,9,25);ctx.fillRect(4,12,9,25);ctx.fillRect(-18,-16,7,28);ctx.fillRect(11,-16,7,28);ctx.restore()}
   ctx.fillStyle='rgba(208,177,220,.65)';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(people.filter(p=>!p.prisoner).length+' bound souls · '+people.filter(p=>p.prisoner).length+' prisoners fight for escape',W/2,H*.9);raf=requestAnimationFrame(draw);
  }raf=requestAnimationFrame(draw);close.addEventListener('click',()=>cancelAnimationFrame(raf),{once:true});
 }
 root.MurimInfernal={openPicker,roster,ARTS,art,init,raise,ascend,trueLife,summon,returnAll,resetAll,resetServant,preserveRespawn,tick,render,openDomain,cast};
})(window);
