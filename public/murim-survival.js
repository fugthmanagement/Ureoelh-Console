/* Starland survival: shared settlement/camp food stocks, timed bonfire cooking, rank-priority serving and hunger effects. */
(function(root){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function init(s,d){
  const q=s.survival||(s.survival={version:1,meals:0,cooking:[],clock:0,playerHunger:0,served:0});
  q.cooking=q.cooking||[];q.meals=q.meals||0;q.clock=q.clock||0;q.playerHunger=q.playerHunger||0;
  if(d){d.camp=d.camp||{supplies:90,treasury:120,level:0,raidAt:0,teams:[]};d.camp.foodStock=d.camp.foodStock??Math.max(0,d.camp.supplies||0);d.villages=d.villages||[];for(const v of d.villages)v.food=Math.max(0,v.food||0)}
  return q
 }
 function cook(s,d,kind='stew'){
  const q=init(s,d),fauna=root.MurimFauna?.init(s),meat=fauna?.resources?.meat||0;
  if((s.wood||0)<1)return{ok:false,reason:'Need 1 wood for the bonfire'};
  if(meat>=2){fauna.resources.meat-=2}else if((s.herbs||0)>=2){s.herbs-=2}else return{ok:false,reason:'Need 2 meat or 2 herbs'};
  s.wood--;q.cooking.push({id:(q.seq=(q.seq||0)+1),kind,progress:0,duration:12,meals:3,state:'Prepping'});
  return{ok:true,message:'Bonfire cooking started · Prepping · 12 seconds'}
 }
 function serve(s,d){
  const q=init(s,d);if(q.meals<1)return{ok:false,reason:'No cooked meals are ready'};
  const home=d.villages?.[0],locals=s.npcs.filter(n=>!n.dead&&n.hp>0&&n.kind==='local'&&(n.homeSite??0)===0&&!s.followers.includes(n.id));
  const disciples=s.followers.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&!n.dead&&n.hp>0);
  const priority=n=>({Emperor:8,'Grand elder':7,Elder:6,Protector:5,'Core disciple':4,'Inner member':3,'Inner Disciple':3,'Outer member':2,'Outer Disciple':2}[n.rank]||1);
  const queue=[...disciples,...locals].sort((a,b)=>priority(b)-priority(a));
  let fed=0;for(const n of queue){if(q.meals<=0)break;const hunger=n.genesis?.hunger??n.hunger??0;if(hunger<20)continue;q.meals--;fed++;if(n.genesis)n.genesis.hunger=Math.max(0,hunger-35);else n.hunger=Math.max(0,hunger-35);n.hp=Math.min(n.maxHp||100,(n.hp||100)+5);if(s.followers.includes(n.id)){n.loyalty=Math.min(100,(n.loyalty||0)+.5);root.MurimSociety?.add(n,'protection',.5)}}
  const camp=root.MurimCamp?.init(s).camps.find(c=>c.owner==='Player Faction'&&!c.burned);const reserve=Math.min(q.meals,12);q.meals-=reserve;if(camp)camp.foodStock=(camp.foodStock||0)+reserve;else if(home)home.food+=reserve;
  q.served+=fed;return{ok:true,fed,reserve,message:'Served '+fed+' people · '+q.meals+' meals remain'}
 }
 function feedPlayer(s){const q=init(s);if(q.meals<1)return{ok:false,reason:'No cooked meal in your pack'};q.meals--;q.playerHunger=Math.max(0,q.playerHunger-38);s.hp=Math.min(s.maxHp,s.hp+8);return{ok:true,message:'A warm meal restores your strength'}}
 function tick(s,d,dt){
  const q=init(s,d);q.clock+=dt;if(!s.soul)q.playerHunger=clamp(q.playerHunger+dt*.18,0,100);
  for(const c of q.cooking){c.progress+=dt;c.state=c.progress<5?'Prepping':c.progress<c.duration?'Almost Done':'Done'}
  const ready=q.cooking.filter(c=>c.progress>=c.duration);for(const c of ready){q.meals+=c.meals;if(d?.camp)d.camp.foodStock=(d.camp.foodStock||0)+1}
  q.cooking=q.cooking.filter(c=>c.progress<c.duration);
  if(!s.soul&&q.playerHunger>92){s.hp=Math.max(1,s.hp-dt*.12);s.stamina=Math.max(0,(s.stamina||100)-dt*.4)}
  if(!s.soul&&q.playerHunger>70)s.qi=Math.max(0,s.qi-dt*.03);
 }
 function damageScale(n){const h=n?.genesis?.hunger??n?.hunger??0;return h>85?.58:h>65?.78:h>40?.92:1}
 function speedScale(n){const h=n?.genesis?.hunger??n?.hunger??0;return h>85?.62:h>65?.8:1}
 function status(s,d){const q=init(s,d);return{hunger:Math.round(q.playerHunger),meals:q.meals,cooking:q.cooking.map(c=>({state:c.state,seconds:Math.max(0,Math.ceil(c.duration-c.progress))})),villageFood:d?.villages?.map(v=>Math.floor(v.food||0))||[],campFood:root.MurimCamp?.init(s).camps.filter(c=>c.owner==='Player Faction'&&!c.burned).reduce((v,c)=>v+(c.foodStock||0),0)||d?.camp?.foodStock||0}}
 root.MurimSurvival={init,cook,serve,feedPlayer,tick,damageScale,speedScale,status};
})(typeof window==='undefined'?globalThis:window);
