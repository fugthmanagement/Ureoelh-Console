/* Transcendent Heavy Sword: artificial mass, ambient aura pressure, and endurance-linked Mental Image passive. */
(function(root){
 const C=root.MurimCore,Life=root.MurimLife;
 if(!C||!Life)throw new Error('Heavy Sword requires MurimCore and MurimLife');
 let skillId=C.arts.findIndex(a=>a.name==='Heaven-Crushing Heavy Sword');
 if(skillId<0){skillId=C.arts.length;C.arts.push({name:'Heaven-Crushing Heavy Sword',cost:52,realm:4,range:7,power:118,element:'earth',type:'Area Domain',heavySword:true})}
 const RANKS=['Unformed','Focused','Condensed','Immovable','World-Bearing'],NEED=[0,30,85,165,285],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function ensure(s){
  s.endurance=Number.isFinite(s.endurance)?Math.max(1,s.endurance):10;
  const h=s.mentalImage||(s.mentalImage={xp:0});h.xp=Math.max(0,Number(h.xp)||0);
  h.level=NEED.reduce((n,v,i)=>h.xp>=v?i:n,0);h.rank=RANKS[h.level];
  h.progress=h.level>=NEED.length-1?100:Math.round((h.xp-NEED[h.level])/(NEED[h.level+1]-NEED[h.level])*100);
  if((s.realm||0)>=4){s.styles=s.styles||[];const f=s.styles.find(x=>x.name==='Foundational Sword Intent')||s.styles[0];if(f&&!f.ids.includes(skillId))f.ids.push(skillId)}
  return h;
 }
 function trainMentalImage(s){
  if(s.soul)return {ok:false,reason:'You need an awakened vessel to train Mental Image'};
  const h=ensure(s);if((s.qi||0)<8)return {ok:false,reason:'Need 8 Qi to focus your image'};
  s.qi-=8;const gain=5+(s.endurance||10)*.65+(s.willpower||10)*.15;h.xp+=gain;ensure(s);
  s.endurance=clamp((s.endurance||10)+.08,1,100);
  return {ok:true,message:'Mental Image +'+gain.toFixed(1)+' XP · Endurance +0.08 · '+h.rank};
 }
 function study(s){
  if((s.realm||0)<4)return {ok:false,reason:'Heaven-Crushing Heavy Sword requires Transcendent. Zenith is not sufficient.'};
  const h=ensure(s);if(s.learned.includes(skillId))return {ok:false,reason:'Heaven-Crushing Heavy Sword is already learned'};
  if((s.qi||0)<12)return {ok:false,reason:'Need 12 Qi to practice artificial mass'};
  s.qi-=12;s.heavySwordStudy=(s.heavySwordStudy||0)+12+(s.endurance||10)*.35+h.level*2;
  if(s.heavySwordStudy>=100){s.learned.push(skillId);s.mastery[skillId]=0;return {ok:true,message:'Heaven-Crushing Heavy Sword learned · equip it from Foundational Sword Intent'}}
  return {ok:true,message:'Heavy Sword study '+Math.min(99,Math.floor(s.heavySwordStudy))+'% · continue visualizing artificial mass'};
 }
 function pressure(s,targets,h){
  const mental=h.level,endurance=s.endurance||10,force=38+(s.realm||0)*11+endurance*1.8+mental*15+(s.mastery?.[skillId]||0)*.5;
  let crushed=0,pressed=0;
  for(const n of s.npcs||[]){
   if(!C.living(n)||!n.hostile&&n.kind!=='monster'||n.region!==s.region||C.dist(s,n)>10)continue;
   const resist=(n.realm||0)*12+(n.willpower||10)*2.2+(n.lord||n.boss?20:0);
   n.heavyPressureUntil=(s.time||0)+1.8+mental*.35;
   n.heavyPressure=force;
   if(force>=resist){crushed++;if(n.genesis){n.genesis.stagger=Math.max(n.genesis.stagger||0,.65+mental*.2);n.genesis.windup=0;n.genesis.guard=Math.max(0,(n.genesis.guard||0)-force*.25);n.genesis.goal='Pinned beneath Heavy Sword pressure';n.genesis.walk=false}}
   else{pressed++;if(n.genesis){n.genesis.stagger=Math.max(n.genesis.stagger||0,.2);n.genesis.windup=0}}
   if(n.ward>0)n.ward=Math.max(0,n.ward-force*.18);
  }
  return {crushed,pressed,force};
 }
 const baseStrike=C.strike;
 C.strike=function(s,id,targets,locked,combo){
  if(id!==skillId)return baseStrike.apply(this,arguments);
  const h=ensure(s),art=C.arts[id],oldPower=art.power,oldCost=art.cost;
  const control=1+h.level*.045+Math.max(0,(s.endurance||10)-10)*.006;
  art.power=Math.round(oldPower*clamp(control,.9,1.42));
  art.cost=Math.max(18,Math.round(oldCost*(1-h.level*.035)));
  let result;
  try{result=baseStrike.apply(this,arguments)}finally{art.power=oldPower;art.cost=oldCost}
  if(result?.ok){const p=pressure(s,targets,h);h.xp+=Math.max(1,result.hits*1.4+(s.endurance||10)*.05);ensure(s);s.heavySwordUses=(s.heavySwordUses||0)+1;result.heavyPressure=p;result.artName=art.name}
  return result;
 };
 const originalRender=root.MurimArts?.render;
 if(originalRender)root.MurimArts.render=function(c,env){ensure(env.s);return originalRender.call(this,c,env)};
 root.MurimHeavySword={skillId,ensure,trainMentalImage,study,pressure,RANKS,NEED};
})(typeof window==='undefined'?globalThis:window);