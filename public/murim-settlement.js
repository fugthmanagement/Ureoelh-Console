/* Rebuild Ash Village: persistent multi-stage restoration quest with material costs and site checks. */
(function(root){const C=root.MurimCore;
 const stages=[
  {title:'Find the Ash survivors',hint:'Speak with the four survivors scattered around the ruined village.',goal:4},
  {title:'Gather rebuilding supplies',hint:'Collect 8 wood and 5 herbs, then deliver them at the village pyre.',goal:13},
  {title:'Drive out the remaining bandits',hint:'Defeat or subdue three bandits threatening the settlement.',goal:3},
  {title:'Restore the village homes',hint:'Repair three damaged buildings near the village center.',goal:3},
  {title:'Recruit new residents',hint:'Bring three willing islanders into your faction or settlement.',goal:3},
  {title:'Defend the rebuilt village',hint:'Clear one raider raid near Ash Village and secure the pyre.',goal:1}
 ];
 function init(s){if(!s.ashRebuild)s.ashRebuild={stage:0,deliveredWood:0,deliveredHerbs:0,built:[],raidDefended:0,completed:false};const q=s.ashRebuild;q.stage=Math.max(0,Math.min(stages.length-1,q.stage||0));q.built=q.built||[];return q}
 function progress(s){const q=init(s),stage=stages[q.stage];if(q.completed)return {stage:q.stage,title:'Ash Village restored',hint:'The settlement is rebuilding and its people are returning.',have:6,goal:6,complete:true};let have=0;
  if(q.stage===0)have=s.npcs.filter(n=>n.survivor&&root.MurimIntel?.knows(s,n)).length;
  if(q.stage===1)have=(q.deliveredWood||0)+(q.deliveredHerbs||0);
  if(q.stage===2)have=s.npcs.filter(n=>(n.kind==='bandit'||n.kind==='invader')&&(n.dead||n.interrogated||n.yielded)&&n.playerHit).length;
  if(q.stage===3)have=q.built.length;
  if(q.stage===4)have=(s.npcs||[]).filter(n=>n.memberOf==='Ash Village'&&C.living(n)||n.settlementResident==='Ash Village').length;
  if(q.stage===5)have=q.raidDefended||0;
  return {...stage,stage:q.stage,have:Math.min(stage.goal,have),complete:false}
 }
 function advance(s){const q=init(s),p=progress(s);if(p.have<p.goal)return false;q.stage++;if(q.stage>=stages.length){q.completed=true;q.stage=stages.length-1;s.reputation+=30;s.silver+=100;C.log(s,'Ash Village has been rebuilt. The survivors can begin a new life.');return true}C.log(s,'Ash Village project: '+stages[q.stage].title);return true}
 function deliver(s){const q=init(s);if(q.stage!==1)return {ok:false,reason:'The village is not collecting supplies right now'};const wood=Math.min(s.wood,8-(q.deliveredWood||0)),herbs=Math.min(s.herbs,5-(q.deliveredHerbs||0));if(wood+herbs<=0)return {ok:false,reason:'Bring wood and herbs to the village'};q.deliveredWood=(q.deliveredWood||0)+wood;q.deliveredHerbs=(q.deliveredHerbs||0)+herbs;s.wood-=wood;s.herbs-=herbs;advance(s);return {ok:true,wood,herbs}}
 function build(s){const q=init(s);if(q.stage!==3)return {ok:false,reason:'Home restoration is not the active project'};if(Math.hypot(s.x,s.z)>42)return {ok:false,reason:'Return to Ash Village to repair its homes'};if(q.built.length>=3)return {ok:false,reason:'All three homes are repaired'};if(s.wood<4||s.herbs<2)return {ok:false,reason:'Each repair costs 4 wood and 2 herbs'};s.wood-=4;s.herbs-=2;const names=['Healer’s shelter','Blacksmith workshop','Survivor homes'];q.built.push(names[q.built.length]);C.log(s,'Repaired '+names[q.built.length-1]);advance(s);return {ok:true,name:names[q.built.length-1]}}
 function recruit(s,n){const q=init(s);if(q.stage!==4||!C.living(n)||n.hostile||C.dist(s,n)>9||q.stage!==4)return false;if(s.sect){if(!root.MurimSociety?.join(s,n,false))return false}else{if((n.relationship||0)<12||s.silver<5)return false;s.silver-=5;n.relationship=Math.min(100,(n.relationship||0)+12);n.loyalty=Math.max(45,n.loyalty||0);n.memberOf='Ash Village';n.settlementResident='Ash Village';s.followers.push(n.id)}n.settlementResident='Ash Village';advance(s);return true}
 function defend(s){const q=init(s);if(q.stage!==5||Math.hypot(s.x,s.z)>48)return false;const threats=s.npcs.some(n=>C.living(n)&&(n.hostile||n.kind==='bandit'||n.kind==='invader')&&C.dist(s,n)<48);if(threats)return false;q.raidDefended=1;return advance(s)}
 function tick(s){const q=init(s);if(q.stage===0||q.stage===2){const p=progress(s);if(p.have>=p.goal)advance(s)}}
 root.MurimSettlement={init,stages,progress,advance,deliver,build,recruit,defend,tick}
})(typeof window==='undefined'?globalThis:window);
