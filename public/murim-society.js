/* Starland faction society: NPC loyalty, belief, intimidation, rumor and autonomous recruitment. */
(function(C){
 const centers=[[0,0],[-85,-65],[80,-70],[-75,85],[85,85]],governments=['Ash survivors','Reed village council','Jade village council','North Watch council','East Harbor council'];
 const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
 function init(s){
  s.missions=s.missions||[];s.missionSeq=s.missionSeq||0;s.followers=s.followers||[];
  if(!s.nativeGovernanceV58){s.nativeGovernanceV58=true;for(const [i,t] of s.territories.entries())if(t.owner!==6){t.owner=0;t.control=i===0?15:80;t.prosperity=i===0?5:65}}
  if(!s.societyV57){s.societyV57=true;for(let i=1;i<5;i++){const [x,z]=centers[i];for(let j=0;j<5;j++)s.npcs.push({id:300+i*10+j,name:governments[i].split(' ')[0]+' '+(j===0?'Grand Elder':j===1?'Elder':'Guard '+(j-1)),kind:'local',native:true,homeSite:i,school:i,profession:'Warrior',rank:j===0?'Grand elder':j===1?'Elder':'Inner member',region:0,x:x+Math.cos(j*1.26)*18,z:z+Math.sin(j*1.26)*18,hp:150,maxHp:150,realm:j===0?3:j===1?2:1,arrived:true,active:true,dead:0,hostile:false,loyalty:65,xp:0,stationary:false})}}
  for(const n of s.npcs){if(n.kind==='local'){const site=n.homeSite??(n.spawnCorpse?0:Math.min(4,Math.floor(n.id/7)));n.homeSite=site;n.native=true;n.school=7+site;n.faction=0;if(n.id>=310&&n.id<=344)n.name=['Ash','Reed','Jade','North Watch','East Harbor'][site]+' '+(n.id%10===0?'Chief Elder':n.id%10===1?'Elder':'Guard '+(n.id%10-1));if(n.genesis){n.genesis.home=site;n.genesis.family='Starland · '+n.name.split(' ')[0]}}
   n.faith=n.faith||{rescue:0,protection:0,teaching:0,prestige:0};n.relationship=n.relationship||0;n.relation=n.relation||0;n.loyalty=n.loyalty??35;n.heardPower=n.heardPower||0;n.forcedJoin=!!n.forcedJoin}
  s.faction=s.faction||null;if(s.sect&&!s.faction){const type=['Sect','Clan','Cult','Family','Guild','Order','Alliance','Kingdom'].includes(s.factionType)?s.factionType:'Sect';s.factionType=type;s.faction={id:'starland-'+String(s.seed||'legacy')+'-'+String(s.sect).toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,18),name:s.sect,type,leader:s.name,createdDay:s.day||0,members:[]};for(const id of s.followers){const member=s.npcs.find(n=>n.id===id);if(member){member.memberOf=s.sect;member.factionType=type;member.loyalty=member.loyalty??55}}}s.recruitClock=s.recruitClock||0;
  return s
 }
 function belief(n){return clamp(Object.values(n.faith||{}).reduce((a,b)=>a+(Number(b)||0),0))}
 function level(n){const b=belief(n);return b>=85?'Pure believer':b>=60?'Devoted':b>=35?'Believer':b>=15?'Sympathizer':'Uncommitted'}
 function add(n,k,v){n.faith=n.faith||{};n.faith[k]=clamp((n.faith[k]||0)+v,0,k==='prestige'?40:40);return belief(n)}
 function playerPower(s){return (s.realm||0)*20+(s.stage||0)*5+(s.strength||10)*.45+(s.willpower||10)*.55+(s.reputation||0)*.08}
 function npcPower(n){return (n.realm||0)*20+(n.maxHp||100)*.08+(n.loyalty||0)*.12}
 function witnessPower(s,n,source='display'){if(!C.living(n)||C.dist(s,n)>55)return false;const gap=playerPower(s)-npcPower(n);if(gap<4)return false;const gain=clamp(3+gap*.16,3,18);add(n,'prestige',gain);n.witnessedRealm=Math.max(n.witnessedRealm??-1,s.realm);n.heardPower=Math.max(n.heardPower||0,playerPower(s));if(globalThis.MurimDialogue)globalThis.MurimDialogue.relation(s,n,Math.min(8,gain*.35),'Witnessed the player demonstrate power');else n.relationship=clamp((n.relationship||0)+Math.min(8,gain*.35));n.loyalty=clamp((n.loyalty||0)+Math.min(5,gain*.2));n.lastPowerWitness=s.day*120+s.time;n.lastPowerSource=source;return true}
 function hearRumor(s,n,source){if(!C.living(n)||!source||n.id===source.id)return false;const score=source.heardPower||playerPower(s);if(score<=(n.heardPower||0)+8)return false;n.heardPower=score;n.witnessedRealm=Math.max(n.witnessedRealm??-1,source.witnessedRealm??source.realm??0);add(n,'prestige',Math.min(8,2+Math.max(0,score-npcPower(n))*.04));n.rumorAbout=source.name||s.name;return true}
 function eligible(s,n){init(s);if(!C.living(n)||!s.sect||s.followers.includes(n.id))return false;return !n.hostile||!!n.yielded||n.hp<=n.maxHp*.6||playerPower(s)>=npcPower(n)*2}
 function fearsPlayer(s,n){const known=n.heardPower||0;return (known>=npcPower(n)+12&&known>=playerPower(s)*.65)||(belief(n)>=60&&playerPower(s)>npcPower(n)+5)}
 function brave(s,n,q){if(s.followers&&s.followers.includes(n.id)&&s.factionType==='Cult')return true;const witnessed=(n.heardPower||0)>=npcPower(q);return q.realm<=n.realm+1||((s.followers.includes(n.id)&&belief(n)>=85||n.missionDuty||witnessed)&&q.realm<=n.realm+2)}
 function createFaction(s,name,type='Sect'){init(s);name=String(name||'').trim().slice(0,32);if(s.sect)return {ok:false,reason:'You already lead a faction'};if(!name)return {ok:false,reason:'Enter a faction name'};if(s.silver<25)return {ok:false,reason:'Founding costs 25 silver'};if(!['Sect','Clan','Cult','Family','Guild','Order','Alliance','Kingdom'].includes(type))return {ok:false,reason:'Choose a faction type'};s.silver-=25;s.sect=name;s.factionType=type;s.faction={id:'starland-'+String(s.seed||Date.now())+'-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,18),name,type,leader:s.name,createdDay:s.day,members:[]};C.log(s,'Founded '+type+' '+name);return {ok:true,faction:s.faction}}
 function cap(s){return 60*Math.pow(2,(s.factionLevel||1)-1)}
function levelNeeds(s){const L=s.factionLevel||1,mem=s.npcs.filter(n=>s.followers.includes(n.id)&&C.living(n)),avg=f=>mem.length?mem.reduce((a,n)=>a+f(n),0)/mem.length:0,done=Object.keys((s.journal&&s.journal.done)||{}).length,out=[];out.push({t:'Members '+s.followers.length+' / '+cap(s),ok:s.followers.length>=cap(s)});if(s.factionType==='Cult'){const l=avg(n=>n.loyalty||0),b=avg(n=>belief(n));out.push({t:'Average loyalty '+Math.round(l)+' / '+(50+5*L),ok:l>=50+5*L});out.push({t:'Average belief '+Math.round(b)+' / '+(30+5*L),ok:b>=30+5*L})}else{out.push({t:'Missions completed '+done+' / '+(2*L),ok:done>=2*L});out.push({t:'Silver '+Math.floor(s.silver)+' / '+(100*L*L),ok:s.silver>=100*L*L})}return out}
function levelUp(s){init(s);const L=s.factionLevel||1;if(L>=6)return {ok:false,reason:'Highest faction level reached'};const n=levelNeeds(s);if(!n.every(x=>x.ok))return {ok:false,reason:'Requirements not met'};if(s.factionType!=='Cult')s.silver-=100*L*L;s.factionLevel=L+1;C.log(s,s.sect+' rose to faction level '+s.factionLevel+' (limit '+cap(s)+' members)');return {ok:true,message:s.sect+' is now level '+s.factionLevel}}
function join(s,n,forced=false){init(s);if(!s.sect||s.followers.length>=cap(s)||!C.living(n)||s.followers.includes(n.id)||C.dist(s,n)>14)return false;if(forced){if(!(n.yielded||n.injury?.down||n.hp<=n.maxHp*.35))return false;const gap=playerPower(s)-npcPower(n);n.forcedJoin=true;n.hostile=false;n.yielded=true;n.heardPower=Math.max(n.heardPower||0,playerPower(s));n.loyalty=clamp(8+Math.max(0,gap)*.35,5,42);n.relationship=clamp((n.relationship||0)+Math.max(3,gap*.15));n.memberOf=s.sect;n.factionType=s.factionType;s.followers.push(n.id);C.log(s,n.name+' was compelled to join '+s.sect+'; loyalty remains unproven');return true}
  if(!eligible(s,n)||s.silver<5)return false;s.silver-=5;s.followers.push(n.id);n.memberOf=s.sect;n.factionType=s.factionType;n.hostile=false;n.loyalty=clamp(Math.max(n.loyalty||0,35+(n.relationship||0)*.4),35,85);n.forcedJoin=false;n.relationship=clamp((n.relationship||0)+8);C.log(s,n.name+' joined '+s.sect);return true}
 function recruitByMember(s,recruiter,target){init(s);if(!s.sect||!s.followers.includes(recruiter.id)||!C.living(target)||s.followers.includes(target.id)||target.hostile||target.forcedJoin||s.followers.length>=cap(s))return false;const trust=(recruiter.loyalty||0)*.35+(recruiter.relationship||0)*.2+belief(recruiter)*.25+(target.relationship||0)*.2;if(trust<38||(target.relationship||0)<8||(s.factionType==='Cult'&&belief(target)<15))return false;s.followers.push(target.id);target.memberOf=s.sect;target.factionType=s.factionType;target.loyalty=clamp(32+trust*.35,30,72);if(globalThis.MurimDialogue)globalThis.MurimDialogue.relation(s,target,5,'Recruited by a faction member');else target.relationship=clamp((target.relationship||0)+5);target.recruitedBy=recruiter.id;C.log(s,recruiter.name+' recruited '+target.name+' into '+s.sect);return true}
 function train(s,n){init(s);if(!s.followers.includes(n.id)||!C.living(n)||s.silver<5)return false;s.silver-=5;const gap=playerPower(s)-npcPower(n);add(n,'teaching',gap>5?10:5);if(globalThis.MurimDialogue)globalThis.MurimDialogue.relation(s,n,4,'Received faction training');else n.relationship=clamp((n.relationship||0)+4);n.loyalty=clamp((n.loyalty||0)+4+(gap>5?5:0)+belief(n)*.03);n.xp=(n.xp||0)+6;n.trainingXp=(n.trainingXp||0)+6;const need=24+(n.realm||0)*18+(n.stage||0)*10;if(n.trainingXp>=need&&(n.realm||0)<C.realms.length-1){n.trainingXp-=need;n.stage=(n.stage||0)+1;if(n.stage>=4){n.stage=0;n.realm=(n.realm||0)+1;n.maxHp=(n.maxHp||100)+25;n.maxQi=(n.maxQi||100)+30;n.hp=n.maxHp;n.qi=n.maxQi;C.log(s,n.name+' advanced to '+C.realms[n.realm])}else{n.maxHp=(n.maxHp||100)+6;n.maxQi=(n.maxQi||100)+8;n.hp=Math.min(n.maxHp,(n.hp||0)+6);n.qi=Math.min(n.maxQi,(n.qi||0)+8)}}n.lastTrainingDay=s.day;if(n.forcedJoin&&n.loyalty>=65&&belief(n)>=45)n.forcedJoin=false;return true}
 function recruitNearest(s,recruiter){const target=s.npcs.filter(n=>C.living(n)&&n.kind==='local'&&!s.followers.includes(n.id)&&!n.hostile&&!n.forcedJoin&&C.dist(recruiter,n)<42).sort((a,b)=>((b.relationship||0)+(b.loyalty||0))-((a.relationship||0)+(a.loyalty||0)))[0];return target&&recruitByMember(s,recruiter,target)?target:null}
 function mission(s,n,kind='Protection'){init(s);let old=s.missions.find(m=>m.issuer===n.id&&m.kind===kind&&m.status==='Active');if(old)return old;let m={id:++s.missionSeq,issuer:n.id,kind,site:n.homeSite??0,status:'Active',start:s.xp,target:kind==='Protection'?30:15,deadline:s.day*120+s.time+360,reward:kind==='Protection'?30:15,assignee:null};s.missions.push(m);return m}
 function finish(s,m,skip=false){if(m.status!=='Active')return false;if(skip?!(s.realm>=2||s.reputation>=50):!(s.xp-m.start>=m.target||m.progress>=m.target))return false;m.status='Completed';s.silver+=m.reward;s.reputation+=8;const n=s.npcs.find(n=>n.id===m.issuer);if(n){if(globalThis.MurimDialogue)globalThis.MurimDialogue.relation(s,n,12,'Completed a faction protection mission');else n.relationship=clamp(n.relationship+12);add(n,'protection',8)}return true}
 /* One runtime per loaded world. Native mission assignment/XP and reward state
    remain part of the save alongside serializable Cardinal task records. */
 const worlds=new WeakMap(),writers=new WeakMap();
 function bindSave(s,fn){if(typeof fn==='function')writers.set(s,fn)}
 function missionRef(m){return typeof m.cardinalRef==='string'?m.cardinalRef:'faction-'+m.id+'-assignment-'+(m.cardinalAssignment||1)}
 function cardinal(s){
  if(!globalThis.CardinalCompanions)return null;
  if(worlds.has(s))return worlds.get(s);
  const engine=globalThis.CardinalCompanions.create({game:'murim',capabilities:['follow','hold','mission'],
   agents:()=>s.npcs.filter(n=>C.living(n)&&!n.injury?.down&&!n.possessed&&(s.followers.includes(n.id)||n.companion)).map(n=>({id:n.id,n})),
   dispatch:({command,actors,args})=>{
    const selected=actors.map(a=>a.n);
    if(command==='mission'){
     const m=s.missions.find(m=>String(m.id)===String(args.missionId)&&m.status==='Active');
     if(!m||selected.length!==1||!s.followers.includes(selected[0].id))return {ok:false,reason:'Choose one living faction disciple and an active mission'};
     const n=selected[0];
     if(m.assignee!==null&&m.assignee!==undefined)return {ok:false,reason:'Mission already has an assigned disciple'};
     if(s.missions.some(q=>q.status==='Active'&&q.assignee===n.id))return {ok:false,reason:'This disciple is working on another mission'};
     m.assignee=n.id;m.assignedXP=n.xp||0;m.progress=0;n.stay=false;n.missionDuty=true;m.cardinalAssignment=(Number.isSafeInteger(m.cardinalAssignment)?m.cardinalAssignment:0)+1;m.cardinalRef=null;m.cardinalRef=missionRef(m);
     return {ok:true,token:m,ref:m.cardinalRef};
    }
    if(selected.some(n=>s.missions.some(m=>m.status==='Active'&&m.assignee===n.id)))return {ok:false,reason:'Companion is already on a faction mission'};
    for(const n of selected)n.stay=command==='hold';
    return {ok:true,ref:'disciple-order-'+selected.map(n=>n.id).join('-')}
   },
   persist:record=>{s.cardinalCompanions=record;writers.get(s)?.()},
   resolve:task=>{
    if(task.command!=='mission'){const actors=s.npcs.filter(n=>task.actors.includes(String(n.id))&&C.living(n)&&(s.followers.includes(n.id)||n.companion));
     if(!actors.length)return {status:'failed',reason:'Saved companion no longer belongs to this world/party'};
     if(actors.some(n=>!!n.stay!==(task.command==='hold')))return {status:'cancelled',reason:'Native companion order was superseded'};
     return {token:null,status:'active'}
    }
    const m=s.missions.find(m=>missionRef(m)===task.ref);
    if(!m)return {status:'failed',reason:'Saved faction assignment no longer exists'};
    if(m.status==='Completed')return {status:'completed',step:'finish',reason:'Saved faction completion confirmed'};
    if(m.status!=='Active'||!task.actors.includes(String(m.assignee)))return {status:'failed',reason:'Saved assignment ended or changed'};
    return {token:m,status:'active',step:'objective'}
   },
   observeCommand:task=>{
    const members=s.npcs.filter(n=>task.actors.includes(String(n.id))&&C.living(n)&&(s.followers.includes(n.id)||n.companion));
    if(!members.length)return {status:'failed',reason:'Companion no longer available'};
    if(members.every(n=>n.injury?.down||n.possessed))return {status:'blocked',reason:'Waiting for companion recovery'};
    if(members.some(n=>!!n.stay!==(task.command==='hold')))return {status:'cancelled',reason:'Native order changed'};
    return {status:'active'}
   },
   observe:task=>{const m=task.token||s.missions.find(m=>missionRef(m)===task.ref);
    if(!m||missionRef(m)!==task.ref)return {status:'failed',reason:'Faction mission missing or reassigned'};
    if(m.status==='Completed')return {status:'completed',step:'finish',reason:'Faction controller confirmed mission completion'};
    if(m.status!=='Active'||!task.actors.includes(String(m.assignee)))return {status:'failed',reason:'Mission expired, ended or assigned disciple unavailable'};
    const n=s.npcs.find(n=>n.id===m.assignee&&C.living(n)&&s.followers.includes(n.id));
    if(!n)return {status:'failed',reason:'Assigned disciple is no longer a living faction member'};
    if(n.injury?.down||n.possessed)return {status:'blocked',step:'objective',reason:'Waiting for assigned disciple to recover'};
    return {status:'active',step:'objective'}
   },
   cancelNative:task=>{
    if(task.command!=='mission'){for(const n of s.npcs)if(task.actors.includes(String(n.id))&&C.living(n))n.stay=false;return {ok:true}}
    const m=task.token||s.missions.find(m=>missionRef(m)===task.ref);
    if(!m||m.status!=='Active'||!task.actors.includes(String(m.assignee))||missionRef(m)!==task.ref)return {ok:false,reason:'Assignment no longer active'};
    const n=s.npcs.find(n=>n.id===m.assignee);if(n)n.missionDuty=false;m.assignee=null;m.assignedXP=null;m.progress=0;
    return {ok:true,reason:'Disciple recalled; faction mission remains open'}
   }});
  worlds.set(s,engine);
  engine.restore(s.cardinalCompanions);
  // Legacy saves have assignments predating Cardinal. Adopt native rows without redispatch.
  for(const m of s.missions||[])if(m.status==='Active'&&m.assignee!=null){
   if(!Number.isSafeInteger(m.cardinalAssignment)||m.cardinalAssignment<1)m.cardinalAssignment=1;const ref=m.cardinalRef=missionRef(m);if(!engine.findNative(ref))engine.adopt({actorIds:[m.assignee],plan:globalThis.CardinalCompanions.plans.murim(m.id),ref,token:m})
  }
  return engine;
 }
 function command(s,kind,actorId,missionId){init(s);const runtime=cardinal(s);if(!runtime)return {ok:false,reason:'Cardinal unavailable'};
  if(kind==='mission'&&!s.missions.some(m=>String(m.id)===String(missionId)))return {ok:false,reason:'Choose an existing faction mission'};return runtime.issue(kind,{actorIds:[actorId],plan:kind==='mission'?globalThis.CardinalCompanions.plans.murim(missionId):null,args:{missionId}});
 }
 function tick(s,dt){init(s);s.recruitClock+=dt;for(const m of s.missions){if(m.status!=='Active')continue;if(s.day*120+s.time>m.deadline){m.status='Expired';continue}if(m.assignee!=null){const n=s.npcs.find(n=>n.id===m.assignee);if(!n||!C.living(n)||!s.followers.includes(n.id)){m.assignee=null;m.assignedXP=null;m.progress=0;continue}if(n.injury?.down||n.possessed)continue;if(!Number.isFinite(m.assignedXP))m.assignedXP=n.xp||0;m.progress=Math.max(0,(n.xp||0)-m.assignedXP);if(m.progress>=m.target)finish(s,m)}}
  for(const n of s.npcs){n.missionDuty=s.missions.some(m=>m.status==='Active'&&m.assignee===n.id);if(!s.followers.includes(n.id))continue;const b=belief(n),heard=n.heardPower||0,own=playerPower(s);if(n.forcedJoin){if(heard<own*.5&&b<35)n.loyalty=clamp(n.loyalty-dt*.035);else n.loyalty=clamp(n.loyalty+dt*.012);if(n.loyalty<=0){s.followers=s.followers.filter(id=>id!==n.id);n.memberOf=null;n.forcedJoin=false;n.hostile=true;n.relation=-10;C.log(s,n.name+' deserted '+s.sect)}}else{n.loyalty=clamp((n.loyalty||0)+dt*(b>=60?.012:.003));if(b>=35)n.relationship=clamp((n.relationship||0)+dt*.002)}}
  if(s.recruitClock>=50){s.recruitClock=0;if(s.followers.length<20){for(const id of s.followers){const r=s.npcs.find(n=>n.id===id&&C.living(n));if(!r||r.loyalty<40)continue;const target=s.npcs.filter(n=>C.living(n)&&!s.followers.includes(n.id)&&!n.hostile&&!n.forcedJoin&&n.kind==='local'&&C.dist(r,n)<32).sort((a,b)=>((b.relationship||0)+(b.loyalty||0))-((a.relationship||0)+(a.loyalty||0)))[0];if(target&&recruitByMember(s,r,target))break}}}
  cardinal(s)?.tick(dt);if(s.rumorClock===undefined)s.rumorClock=0;s.rumorClock+=dt;if(s.rumorClock>=18){s.rumorClock=0;const witnessed=s.npcs.filter(n=>C.living(n)&&(n.heardPower||0)>0);for(const source of witnessed){const target=s.npcs.find(n=>C.living(n)&&n.id!==source.id&&C.dist(source,n)<35&&(n.heardPower||0)<(source.heardPower||0)-8);if(target)hearRumor(s,target,source)}}}
 function governmentsInfo(){return governments}
 window.MurimSociety={init,cardinal,command,bindSave,belief,level,add,eligible,brave,cap,levelNeeds,levelUp,mission,finish,tick,createFaction,join,recruitByMember,recruitNearest,train,playerPower,npcPower,witnessPower,fearsPlayer,hearRumor,centers,governments:governmentsInfo()}
})(MurimCore);
