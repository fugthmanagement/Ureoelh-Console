/* Living world groundwork: lives and families for villagers, and security for player-held villages.
   Pure logic apart from render(). All state is in s.lives, created lazily so old saves load unchanged. */
(function(root){
 'use strict';
 const SITES=[[0,0],[-85,-65],[80,-70],[-75,85],[85,85]],VILLAGES=['Ash Village','Reed Village','Jade Village','North Watch','East Harbor'];
 const YEAR=12,ADULT=18,SECURE=70,NEEDED=8,MAX_CATCHUP=30,MAX_PEOPLE=300;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Deterministic noise so a reload gives the same world.
 function roll(a,b,c){const x=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return x-Math.floor(x)}
 const num=id=>typeof id==='number'?id:1e5+Number(String(id).slice(1));
 const TRAITS=['ambition','courage','aggression','loyalty','warmth'];
 const human=n=>n.kind==='local'&&!n.infernalUndead&&!n.spawnCorpse&&!n.companion;
 const gone=n=>!n||!!n.dead||n.hp<=0;
 const homeOf=n=>n.genesis?.home??n.homeSite??0;

 function init(s){
  const w=s.lives||(s.lives={version:1,day:s.day||1,seq:0,people:{},history:[]});
  for(const n of s.npcs||[]){
   if(!human(n)||w.people[n.id]||gone(n))continue;
   const id=num(n.id),traits={};TRAITS.forEach((t,i)=>traits[t]=Math.round(20+60*roll(id,i,1)));
   w.people[n.id]={id:n.id,name:n.name,home:homeOf(n),sex:roll(id,0,2)<.5?'f':'m',age:18+Math.floor(roll(id,0,3)*30),born:null,traits,spouse:null,parents:[],children:[],bonds:{},dead:false};
  }
  return w;
 }
 function note(w,day,text){w.history.unshift({day,text});w.history.length=Math.min(w.history.length,80)}
 const related=(a,b)=>a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(p=>b.parents.includes(p));
 const alive=w=>Object.values(w.people).filter(p=>!p.dead);

 function deaths(s,w,day){
  const byId=new Map((s.npcs||[]).map(n=>[String(n.id),n]));
  for(const p of alive(w)){
   if(typeof p.id!=='number')continue;
   const n=byId.get(String(p.id));
   if(n&&!gone(n))continue;
   p.dead=true;
   const spouse=w.people[p.spouse];if(spouse)spouse.spouse=null;
   // Inheritance moves existing silver to living heirs; nothing is created.
   const heirs=[p.spouse,...p.children].map(id=>byId.get(String(id))).filter(h=>h&&!gone(h));
   if(n&&heirs.length&&n.silver>0){const share=Math.floor(n.silver/heirs.length);for(const h of heirs)h.silver=(h.silver||0)+share;n.silver-=share*heirs.length}
   if(spouse||p.children.length)note(w,day,p.name+' died, leaving a household behind');
  }
 }
 function socialise(w,day){
  for(let v=0;v<SITES.length;v++){
   const here=alive(w).filter(p=>p.home===v&&p.age>=ADULT);
   if(here.length<2)continue;
   here.forEach((a,i)=>{
    const b=here[(i+1+Math.floor(roll(num(a.id),day,4)*(here.length-1)))%here.length];
    if(a===b)return;
    const gap=Math.abs(a.traits.warmth-b.traits.warmth)+Math.abs(a.traits.ambition-b.traits.ambition);
    const delta=gap<45?6:gap>80?-5:2;
    const before=a.bonds[b.id]||0,after=clamp(before+delta,-100,100);
    a.bonds[b.id]=b.bonds[a.id]=after;
    if(before>-40&&after<=-40)note(w,day,a.name+' and '+b.name+' became rivals');
    if(after>=60&&a.spouse===null&&b.spouse===null&&!related(a,b)&&a.sex!==b.sex){a.spouse=b.id;b.spouse=a.id;note(w,day,a.name+' married '+b.name+' in '+VILLAGES[v])}
   });
  }
 }
 function births(w,day){
  for(const m of alive(w)){
   const f=w.people[m.spouse];
   if(m.sex!=='f'||!f||f.dead||m.age>45||m.children.length>=4||Object.keys(w.people).length>=MAX_PEOPLE)continue;
   if(roll(num(m.id),day,5)>=.04)continue;
   const id='c'+(++w.seq),traits={};
   TRAITS.forEach((t,i)=>traits[t]=Math.round(clamp((m.traits[t]+f.traits[t])/2+(roll(w.seq,day,10+i)-.5)*30,0,100)));
   const sex=roll(w.seq,day,6)<.5?'f':'m',name=f.name.split(' ')[0]+' '+['Yun','An','Bo','Rui','Mei','Lian','Kai','Shu'][Math.floor(roll(w.seq,day,7)*8)];
   w.people[id]={id,name,home:m.home,sex,age:0,born:day,traits,spouse:null,parents:[m.id,f.id],children:[],bonds:{},dead:false};
   m.children.push(id);f.children.push(id);
   note(w,day,m.name+' and '+f.name+' had a child, '+name);
  }
 }
 function step(s,w,day){
  deaths(s,w,day);
  if(day%YEAR===0)for(const p of alive(w))p.age++;
  socialise(w,day);births(w,day);
 }

 function held(s,i){const f=s.villageFlags?.flags?.find(f=>f.site===i);return !!(f&&f.claimed&&!f.flagDestroyed)}
 function security(s,i){
  const [x,z]=SITES[i],near=(n,r)=>Math.hypot((n.x||0)-x,(n.z||0)-z)<r,live=(s.npcs||[]).filter(n=>!gone(n));
  const guards=live.filter(n=>((n.kind==='local'&&homeOf(n)===i&&['Warrior','Guard'].includes(n.profession))||s.followers?.includes(n.id))&&near(n,40));
  const power=guards.reduce((a,n)=>a+1+(n.realm||0),0),coverage=Math.min(1,power/NEEDED);
  const threat=live.filter(n=>['invader','bandit','monster'].includes(n.kind)&&near(n,40)).length;
  const mine=held(s,i),rating=Math.round(clamp((mine?30:0)+70*coverage-5*threat,0,100));
  return {village:VILLAGES[i],held:mine,guards:guards.length,coverage:Math.round(coverage*100),threat,rating};
 }
 /** True when raiders should not target this village: it is yours and well defended. */
 function deters(s,i){return held(s,i)&&security(s,i).rating>=SECURE}

 function tick(s){
  const w=init(s),today=s.day||1;
  // Banner planting uses owner 1, which the core treats as raider-held; mark our villages apart.
  for(let i=0;i<SITES.length;i++){const t=s.territories?.[i];if(t)t.playerHeld=held(s,i)}
  if(today<w.day)w.day=today;
  for(let d=Math.max(w.day+1,today-MAX_CATCHUP+1);d<=today;d++)step(s,w,d);
  w.day=today;
 }
 function render(c,s){
  const w=init(s),line=(t,tag='p')=>{const e=document.createElement(tag);e.textContent=t;c.append(e)};
  line('TERRITORY SECURITY','b');
  SITES.forEach((_,i)=>{const q=security(s,i);line(q.village+' · '+(q.held?'YOURS':'not yours')+' · security '+q.rating+' · guards '+q.guards+' · threats nearby '+q.threat+(deters(s,i)?' · raiders stay away':''))});
  line('A village of yours at security '+SECURE+' or higher is not picked for mainland raids.');
  const people=alive(w);
  line('HOUSEHOLDS','b');
  line(people.length+' people · '+Math.floor(people.filter(p=>p.spouse).length/2)+' married couples · '+people.filter(p=>p.born!==null).length+' children born');
  if(!w.history.length)line('No family events yet. They build up as days pass.');
  for(const h of w.history.slice(0,20))line('Day '+h.day+' · '+h.text);
 }
 root.MurimLiving={init,tick,security,deters,held,render};
})(typeof window!=='undefined'?window:globalThis);
