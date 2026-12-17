/* Starland contract loop: accept -> fight/gather/cultivate -> reward -> boon -> harder cycle. Pure logic, no DOM. */
(function(root){const C=root.MurimCore,RESPAWN=45,REGROW=60,ORDER=['hunt','gather','beast','cultivate','raid','warlord'],camps=s=>root.MurimWar?root.MurimWar.init(s).camps:[];
const boons={might:{label:'Might · strength +2',apply:s=>s.strength+=2},vitality:{label:'Vitality · max health +15',apply:s=>{s.maxHp+=15;s.hp=s.maxHp}},spirit:{label:'Spirit · max Qi +12',apply:s=>{s.maxQi+=12;s.qi=s.maxQi}}};
const gathered=s=>s.herbs+s.wood+s.stones;
function contract(s,q){const c=q.cycle,type=ORDER[q.step];return {type,have:0,goal:type==='hunt'?2+Math.min(c,4):type==='gather'?3+Math.min(c,5):type==='beast'?1+Math.min(c-1,3):1,silver:15+c*10+(type==='warlord'?30:0),xp:10+c*5,
title:{hunt:'Break the bandit patrols',gather:'Restock Ash Village',beast:'Cull the Face Eaters',cultivate:'Temper your meridians',warlord:'Slay the bandit warlord',raid:'Break a raider camp'}[type],
hint:{hunt:'Defeat bandits',gather:'Gather herbs, wood or Qi stones (Interact)',beast:'Defeat Human-face Eaters in the western forest',cultivate:'Meditate until full, then stabilize your Qi',warlord:'Find the warlord and defeat him',raid:'Clear the guards, then stand in the camp (red flag) for 3 seconds'}[type]}}
function crown(s,q){const n=s.npcs.find(n=>n.kind==='bandit');if(!n)return;revive(n);n.boss={name:n.name,maxHp:n.maxHp,realm:n.realm};n.name='Warlord Gu Kang';n.maxHp=n.hp=160+q.cycle*60;n.realm=Math.min(7,n.realm+Math.floor(q.cycle/2));q.warlord=n.id}
function dethrone(s,q){const n=s.npcs.find(n=>n.id===q.warlord);if(n&&n.boss){n.name=n.boss.name;n.maxHp=n.boss.maxHp;n.realm=n.boss.realm;delete n.boss}q.warlord=null}
function revive(n){n.dead=0;n.active=true;n.hp=n.maxHp;delete n.corpsePosition;delete n.lootItems;delete n.playerHit;delete n.downAt;n.looted=false;if(n.injury)n.injury={bleed:0,limbs:[],down:false};if(n.home){n.x=n.home.x;n.z=n.home.z}if(n.genesis){n.genesis.goal='Patrol';n.genesis.target=null;n.genesis.dest=null;n.genesis.threat=0;n.genesis.windup=0}}
function begin(s,q){q.contract=contract(s,q);q.seen=gathered(s);q.rank=s.realm*4+s.stage;if(q.contract.type==='warlord')crown(s,q);q.hold=0}
function raid(s,q,dt){const list=camps(s);if(!list.length&&root.MurimWar)list.push({id:++s.war.seq,x:60,z:-30});const i=list.findIndex(c=>C.dist(s,c)<8&&!s.npcs.some(n=>n.kind==='invader'&&C.living(n)&&C.dist(n,c)<15));q.hold=i<0?0:(q.hold||0)+dt;if(q.hold>=3){list.splice(i,1);q.hold=0;q.contract.have=1}}
function init(s){let q=s.loop;if(!q){q=s.loop={cycle:1,step:0,completed:0,boons:0,time:0,regrow:{},warlord:null};begin(s,q)}for(const n of s.npcs)if((n.kind==='bandit'||n.kind==='monster')&&!n.home)n.home={x:n.x,z:n.z};return q}
function complete(s,q){const k=q.contract;s.silver+=k.silver;s.xp+=k.xp;s.reputation+=4;q.completed++;const out={title:k.title,silver:k.silver,xp:k.xp,cycle:false};if(k.type==='warlord'){q.boons++;q.cycle++;q.step=0;out.cycle=true}else q.step++;C.log(s,'Contract complete: '+k.title);begin(s,q);return out}
function tick(s,dt){const q=init(s);if(s.soul)return null;q.time+=dt;let k=q.contract,done=false;
for(const n of s.npcs){if(n.kind!=='bandit'&&n.kind!=='monster')continue;if(!n.dead){delete n.downAt;continue}
if(n.downAt===undefined){n.downAt=q.time;const boss=n.id===q.warlord;if(n.playerHit&&((k.type==='hunt'&&n.kind==='bandit')||(k.type==='beast'&&n.kind==='monster')||(k.type==='warlord'&&boss)))k.have++;if(boss){dethrone(s,q);if(!n.playerHit)done='lost'}}
else if(q.time-n.downAt>=RESPAWN&&C.dist(s,n)>30)revive(n)}
if(done==='lost')crown(s,q);
for(const n of s.npcs)if(n.interrogated&&!n.questDone){n.questDone=true;if((k.type==='hunt'&&n.kind==='bandit')||(k.type==='warlord'&&n.id===q.warlord))k.have++}if(k.type==='raid')raid(s,q,dt);const g=gathered(s);if(k.type==='gather'&&g>q.seen)k.have+=g-q.seen;q.seen=g;if(k.type==='cultivate'&&s.realm*4+s.stage>q.rank)k.have=1;
for(const id in s.gathered){if(q.regrow[id]===undefined)q.regrow[id]=q.time+REGROW;else if(q.time>=q.regrow[id]){delete s.gathered[id];delete q.regrow[id]}}
return k.have>=k.goal?complete(s,q):null}
function claimBoon(s,key){const q=init(s);if(!q.boons||!boons[key])return false;q.boons--;boons[key].apply(s);return true}
function target(s){const q=init(s),k=q.contract;let list=[];if(k.type==='hunt')list=s.npcs.filter(n=>n.kind==='bandit'&&C.living(n));else if(k.type==='beast')list=s.npcs.filter(n=>n.kind==='monster'&&C.living(n));else if(k.type==='warlord')list=s.npcs.filter(n=>n.id===q.warlord&&C.living(n));if(k.type==='raid')list=camps(s).slice();return list.sort((a,b)=>C.dist(s,a)-C.dist(s,b))[0]||null}
root.MurimQuests={init,tick,claimBoon,target,boons,RESPAWN,REGROW}})(typeof window==='undefined'?globalThis:window);
