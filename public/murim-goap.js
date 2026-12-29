/* GOAP layer for Starland NPCs: explicit goals, preconditions, action plans and habitat missions. */
(function(root){
 const C=()=>root.MurimCore,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const GOALS={
  survive:{priority:100,desc:'Preserve life and recover from danger'},
  hunger:{priority:90,desc:'Find food before starvation'},
  defend:{priority:85,desc:'Defend home and allied civilians'},
  shelter:{priority:82,desc:'Reach shelter during a raid'},
  heal:{priority:80,desc:'Seek treatment for injuries'},
  raid:{priority:62,desc:'Raid a rival habitat for supplies'},
  kidnap:{priority:58,desc:'Seize a rival for a forbidden rite'},
  sacrifice:{priority:55,desc:'Complete a cult ascension rite'},
  train:{priority:42,desc:'Train to improve martial ability'},
  trade:{priority:30,desc:'Trade supplies between settlements'},
  patrol:{priority:24,desc:'Patrol the local road network'},
  socialize:{priority:12,desc:'Strengthen family and faction bonds'}
 };
 function init(s){s.goap=s.goap||{version:1,clock:0,next:0,missions:[],seq:0,history:[]};s.goap.missions=s.goap.missions||[];return s.goap}
 function goal(n){const g=n.genesis||{},h=Number(g.hunger??n.hunger??0),hp=(n.hp||0)/(n.maxHp||100);if(n.kidnappedTo)return'sacrifice';if(n.injury?.down||hp<.22)return'survive';if(h>68)return'hunger';if(hp<.62||n.injury?.bleed>0)return'heal';if(g.target!=null||g.threat>0||n.hostile&&n.kind==='local')return n.profession==='Warrior'||g.target!=null?'defend':'shelter';if(n.factionType==='Cult'&&/Sacrifice/.test(n.factionDoctrine||''))return Math.random()<.5?'raid':'kidnap';if((n.xp||0)<(n.realm||0)*40+50)return'train';if(n.profession==='Merchant'&&Math.random()<.2)return'trade';return'patrol'}
 function action(n,g,q,s){
  const Cc=C();const home=s.civilization&&[...s.civilization.cities,...s.civilization.villages].find(h=>h.id===n.homeHabitatId);
  if(q==='hunger'){
   if(home&&(home.food||0)>1){const take=Math.min(4,home.food);home.food-=take;g.hunger=Math.max(0,(g.hunger||0)-take*12);g.food=(g.food||0)+take;g.goal='Eat at '+home.name;return true}
   if((g.food||0)>0){g.food--;g.hunger=Math.max(0,(g.hunger||0)-22);g.goal='Eat';return true}
   if((g.silver||0)>3){g.silver-=3;g.hunger=Math.max(0,(g.hunger||0)-28);g.goal='Buy food';return true}
   if(n.kind==='local'&&((n.age||g.age||20)>=55&&g.hunger>75&&(g.silver||0)<5||g.hunger>88&&(g.silver||0)<2)&&Math.random()<.2){n.banditOriginFactionId=n.factionId||null;n.kind='bandit';n.hostile=true;n.native=false;n.banditCause='famine-and-poverty';n.factionType=null;n.factionId=null;n.independentFactionId=null;n.memberOf=null;n.factionName=null;n.genesis.goal='Rob for food and silver';n.genesis.personality='Desperate';n.genesis.threat=0;n.rank='Outlaw';return true}
   g.goal='Search for food';g.dest=home?{x:home.x,z:home.z}:{x:n.x+8,z:n.z+8};return false
  }
  if(q==='heal'){g.goal='Seek the village healer';if(home)g.dest={x:home.x,z:home.z};if(n.injury){n.injury.bleed=Math.max(0,(n.injury.bleed||0)-.1);n.hp=Math.min(n.maxHp,n.hp+.4)}return true}
  if(q==='defend'){const existing=s.npcs.find(x=>x.id===g.target&&Cc.living(x)&&dist(x,n)<60&&!x.yielded);g.goal='Defend '+(home?.name||'the habitat');const foe=existing||s.npcs.filter(x=>x!==n&&Cc.living(x)&&x.hostile&&!x.yielded&&(!n.factionId||x.factionId!==n.factionId)&&dist(x,n)<24).sort((a,b)=>dist(a,n)-dist(b,n))[0];if(foe){g.target=foe.id;g.dest={x:foe.x,z:foe.z}}else if(home)g.dest={x:home.x,z:home.z};return false}
  if(q==='shelter'){g.goal='Shelter civilians in '+(home?.name||'the village');if(home)g.dest={x:home.x,z:home.z};return false}
  if(q==='train'){if(g.target!=null||g.threat>0)return false;g.goal='Cultivate and train';g.walk=false;n.xp=(n.xp||0)+.12;n.trainingXp=(n.trainingXp||0)+.08;return true}
  if(q==='patrol'){if(home){g.goal='Patrol '+home.name;const a=(s.goap.clock+(n.id||0))*0.13;g.dest={x:home.x+Math.cos(a)*home.radius*.7,z:home.z+Math.sin(a)*home.radius*.7}}else{g.goal='Wander';g.dest={x:n.homeX||n.x,z:n.homeZ||n.z}}return false}
  if(q==='raid'||q==='kidnap'){
   const faction=s.civilization?.factions?.find(f=>f.id===n.factionId);if(!faction||faction.type!=='Cult'||(faction.ritual?.nextNpcRaid||0)>s.civilization.clock||s.npcs.some(x=>x.kidnappedTo===faction.id&&Cc.living(x))){g.goal='Search for a purpose';return false}
   const target=s.npcs.filter(x=>x!==n&&Cc.living(x)&&!x.infernalUndead&&!s.followers?.includes(x.id)&&x.kind!=='monster'&&x.factionId!==faction.id&&!x.kidnappedTo&&dist(x,n)<18).sort((a,b)=>dist(a,n)-dist(b,n))[0];
   if(target){if(dist(n,target)>4){g.goal='Approach a rival';g.dest={x:target.x,z:target.z};return false}if(q==='kidnap'){if(root.MurimCivilization?.capture(s,target,faction)){g.goal='Return captive to altar';g.dest=home?{x:home.x,z:home.z}:{x:n.x,z:n.z}}}else{g.target=target.id;g.goal='Raid for provisions';target.genesis=target.genesis||{};target.genesis.target=n.id;target.genesis.feud={id:n.id,until:q.clock+25};g.feud={id:target.id,until:q.clock+25};faction.ritual.nextNpcRaid=s.civilization.clock+35}return false}
   return false
  }
  if(q==='sacrifice'){g.goal='Held captive · awaiting rescue';g.dest=null;g.target=null;g.walk=false;return true}
  if(q==='curse'){g.goal='Perform a curse ritual';const f=s.civilization?.factions?.find(x=>x.id===n.factionId);if(f){f.curse={target:n.genesis?.target||null,started:q.clock,power:(f.curse?.power||0)+1};f.history.unshift('A curse ritual was begun');return true}return false}
  if(q==='trade'){g.goal='Carry goods between settlements';if(home)g.dest={x:home.x+18,z:home.z};return false}
  if(q==='socialize'){g.goal='Visit family';return true}
  return false
 }
 function mission(s,type,habitatId){
  const q=init(s),h=[...(s.civilization?.cities||[]),...(s.civilization?.villages||[])].find(x=>x.id===habitatId)||s.civilization?.villages?.[0];
  if(!h)return null;const templates={curse:['Complete a curse rite','curse',1,110],defend:['Repel the raiders','defend',3,80],supply:['Deliver provisions','supply',5,55],hunt:['Cull dangerous beasts','hunt',4,65],escort:['Escort a family caravan','escort',1,90],investigate:['Investigate the cursed shrine','curse',1,110]};
  const t=templates[type]||templates.defend,m={id:'goap-'+(++q.seq),title:t[0]+' · '+h.name,type:t[1],habitatId:h.id,target:{x:h.x,z:h.z},progress:0,goal:t[2],reward:{silver:t[3],renown:8,qi:24},status:'available',created:q.clock,plan:[{action:'gather-intel',preconditions:['habitat-known'],effects:['target-known']},{action:t[1],preconditions:['target-known'],effects:['objective-complete']},{action:'return-report',preconditions:['objective-complete'],effects:['reward-paid']}]};
  q.missions.unshift(m);q.missions=q.missions.slice(0,80);return m
 }
 function tick(s,dt){
  const q=init(s);q.clock+=dt;q.t=(q.t||0)+dt;if(q.t<1.25)return;q.t=0;
  for(const n of s.npcs){if(!C().living(n)||n.kind==='monster'||n.infernalUndead||n.possessed||s.followers?.includes(n.id)||n.companion||n.missionDuty)continue;
   const g=n.genesis||(n.genesis={goal:'Live',hunger:0,memory:[],plan:[]});g.hunger=clamp((g.hunger||n.hunger||0)+.12,0,100);n.hunger=g.hunger;
   const target=goal(n),spec=GOALS[target];if(!spec)continue;
   if(!g.goap||g.goap.goal!==target||!Array.isArray(g.goap.plan)){g.goap={goal:target,plan:[{action:target,priority:spec.priority}],since:q.clock}}
   action(n,target,g,q,s);
   g.goap.updated=q.clock;
  }
  if(q.clock>=(q.nextMission||25)){
   q.nextMission=q.clock+36;const habitats=[...(s.civilization?.cities||[]),...(s.civilization?.villages||[])];if(habitats.length){const h=habitats[Math.floor(Math.random()*habitats.length)];mission(s,['defend','supply','hunt','escort','investigate'][Math.floor(Math.random()*5)],h.id)}
  }
 }
 function complete(s,id){const q=init(s),m=q.missions.find(x=>x.id===id&&x.status==='available');if(!m)return{ok:false,reason:'Mission unavailable'};if(C().dist(s,m.target)>28)return{ok:false,reason:'Travel to the marked habitat first'};const nearby=s.npcs.filter(n=>C().living(n)&&n.hostile&&dist(n,m.target)<28);if(m.type==='defend'&&nearby.length)return{ok:false,reason:'Threats remain near '+m.title};if(m.type==='supply'){if((s.food||0)<m.goal)return{ok:false,reason:'Need '+m.goal+' food'};s.food-=m.goal;const h=[...(s.civilization?.cities||[]),...(s.civilization?.villages||[])].find(h=>h.id===m.habitatId);if(h)h.food=(h.food||0)+m.goal}if(m.type==='hunt'&&s.npcs.filter(n=>n.kind==='monster'&&n.dead&&Math.hypot((n.x||0)-m.target.x,(n.z||0)-m.target.z)<40).length<m.goal)return{ok:false,reason:'Hunt more beasts near the marked habitat'};if(m.type==='curse'){const target=s.npcs.filter(n=>C().living(n)&&Math.hypot(n.x-m.target.x,n.z-m.target.z)<28).sort((a,b)=>dist(a,m.target)-dist(b,m.target))[0];if(!target)return{ok:false,reason:'No living target is within the cursed shrine'};target.curse={until:q.clock+90,power:Math.max(1,(s.realm||0)+1),source:'Cursed shrine'};target.maxHp=Math.max(1,Math.floor(target.maxHp*.8));target.hp=Math.min(target.hp,target.maxHp);q.history.unshift({at:q.clock,message:target.name+' was marked by a curse ritual'});q.history=q.history.slice(0,50)}m.status='complete';s.silver=(s.silver||0)+m.reward.silver;s.reputation=(s.reputation||0)+m.reward.renown;s.qi=Math.min(s.maxQi,s.qi+m.reward.qi);return{ok:true,message:'GOAP objective complete: '+m.title}}
 function goals(){return GOALS}
 root.MurimGOAP={init,tick,mission,complete,goals};
})(typeof window==='undefined'?globalThis:window);
