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
 const wallet=n=>n.genesis&&typeof n.genesis.silver==='number'?n.genesis:n;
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
   if(n&&heirs.length&&wallet(n).silver>0){const share=Math.floor(wallet(n).silver/heirs.length);for(const h of heirs)wallet(h).silver=(wallet(h).silver||0)+share;wallet(n).silver-=share*heirs.length}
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
 // ---- nobles and treasuries: silver only moves between wallets, it is never created ----
 function court(w){return w.court||(w.court=SITES.map(()=>({treasury:0,stability:60,lord:null,paid:true})))}
 function govern(s,w,day,villages){
  const byId=new Map((s.npcs||[]).map(n=>[String(n.id),n]));
  court(w).forEach((c,i)=>{
   const here=alive(w).filter(p=>p.home===i&&typeof p.id==='number').map(p=>({p,n:byId.get(String(p.id))})).filter(x=>x.n&&!gone(x.n));
   const rank=x=>x.p.traits.ambition+x.p.traits.loyalty+10*(x.n.realm||0);
   if(!here.some(x=>x.p.id===c.lord)){
    const heir=w.people[c.lord]?.children.map(id=>here.find(x=>x.p.id===id)).find(x=>x&&x.p.age>=ADULT);
    const next=heir||here.filter(x=>x.p.age>=ADULT).sort((a,b)=>rank(b)-rank(a))[0];
    if(next){if(c.lord!==null)note(w,day,next.p.name+' now leads '+VILLAGES[i]);c.lord=next.p.id}else c.lord=null;
   }
   // Wages come out of the village's trade income, so silver circulates instead of draining away.
   const v=villages?.[i];if(v)for(const x of here){if(v.silver<1)break;if(x.p.age<ADULT||['Warrior','Guard'].includes(x.n.profession))continue;v.silver-=1;const m=wallet(x.n);m.silver=(m.silver||0)+1}
   for(const x of here){const m=wallet(x.n);if((m.silver||0)>5){m.silver-=1;c.treasury+=1}}
   let owed=0,unpaid=0;
   for(const x of here.filter(x=>['Warrior','Guard'].includes(x.n.profession))){owed++;if(c.treasury>=2){const m=wallet(x.n);m.silver=(m.silver||0)+2;c.treasury-=2}else unpaid++}
   c.paid=!unpaid;c.stability=clamp(c.stability+(unpaid?-5:owed?3:1),0,100);
  });
 }
 /** Your noble title, from how many villages fly your banner. */
 function title(s){const n=SITES.filter((_,i)=>held(s,i)).length;return n>=5?'Duke':n>=3?'Count':n>=1?'Baron':'Commoner'}
 function collect(s,i){
  const c=court(init(s))[i];if(!held(s,i))return {ok:false,reason:'That village is not yours'};
  const take=Math.max(0,c.treasury-20);if(!take)return {ok:false,reason:'The treasury is keeping its 20 silver reserve'};
  c.treasury-=take;s.silver=(s.silver||0)+take;return {ok:true,silver:take};
 }

 // ---- smiths: NPCs forge for the village and take your orders ----
 const PRICE=40;
 function smithsOf(s,i){return (s.npcs||[]).filter(n=>!gone(n)&&n.kind==='local'&&homeOf(n)===i&&(n.genesis?.occupation||n.profession)==='Blacksmith')}
 function craft(s,w,day,villages){
  w.armory||=SITES.map(()=>0);w.orders||=[];
  SITES.forEach((_,i)=>{
   if(!smithsOf(s,i).length||day%3)return;
   const v=villages?.[i];if(v&&v.wood<2)return;if(w.armory[i]>=8)return;
   if(v)v.wood-=2;w.armory[i]++;
  });
  for(const o of w.orders.filter(o=>!o.done&&!o.ready&&day>o.day)){o.ready=true;note(w,day,'Your '+o.recipe+' is ready in '+VILLAGES[o.village])}
 }
 function order(s,i,recipe){
  const w=init(s);w.orders||=[];const smith=smithsOf(s,i)[0],F=root.MurimForge;
  if(!smith)return {ok:false,reason:'No smith works in '+VILLAGES[i]};
  if(!F?.RECIPES?.[recipe])return {ok:false,reason:'Unknown weapon'};
  if(w.orders.some(o=>!o.done&&o.village===i))return {ok:false,reason:'The smith already has your order'};
  if((s.silver||0)<PRICE)return {ok:false,reason:'An order costs '+PRICE+' silver'};
  s.silver-=PRICE;const m=wallet(smith);m.silver=(m.silver||0)+PRICE;
  w.orders.push({village:i,recipe,day:s.day||1,smith:smith.name,ready:false,done:false});return {ok:true};
 }
 function pickUp(s,i){
  const w=init(s),o=(w.orders||[]).find(o=>o.village===i&&o.ready&&!o.done),F=root.MurimForge;
  if(!o||!F)return {ok:false,reason:'Nothing is ready here'};
  const rec=F.RECIPES[o.recipe],weapon=F.makeWeapon(s,{rtype:o.recipe,rec,q:1,invested:0,purity:.5,serious:false,score:.6,rng:()=>.5,penalty:0,ores:['iron']});
  weapon.creator=o.smith;weapon.creatorId='npc';weapon.history[0].by=o.smith;
  F.init(s).weapons.push(weapon);o.done=true;w.orders=w.orders.filter(x=>!x.done);return {ok:true,weapon};
 }

 // ---- daily routine for villagers who are not busy ----
 const cache=new WeakMap();
 const hourOf=s=>(12+(s.time||0)/5)%24; // s.time 0 is noon, 60 is midnight
 function household(w,p){
  if(p.born!==null){const m=w.people[p.parents[0]];if(m&&!m.dead&&p.age<ADULT)return household(w,m)}
  const q=w.people[p.spouse];return q&&!q.dead&&String(q.id)<String(p.id)?q.id:p.id;
 }
 function routine(s,n){
  const V=root.MurimVillage,w=s.lives;if(!V||!w||!human(n)||gone(n))return null;
  if(n.stationary||n.missionDuty||n.conquestDuty||n.mounted||s.followers?.includes(n.id))return null;
  const i=homeOf(n),p=w.people[n.id];if(!p||!SITES[i]||Math.hypot(n.x-SITES[i][0],n.z-SITES[i][1])>60)return null;
  const h=Math.floor(hourOf(s)),hit=cache.get(n);if(hit&&hit.h===h&&hit.day===s.day)return hit.r;
  const L=V.layout(V.VIL[i]),who={id:household(w,p),job:n.genesis?.occupation||n.profession};
  let r=V.schedule(who,h,L);
  // Household members share a door; elsewhere each person takes their own spot.
  if(r.at!=='home'){r=V.schedule({id:n.id,job:who.job},h,L);if(r.at==='home')r={...r,place:V.homeFor(who,L)}}
  if((n.genesis?.hunger||0)>=70&&h>=6&&h<21)r={at:'market',place:L.market,why:'finding food'};
  cache.set(n,{h,day:s.day,r});return r;
 }
 /** Children under 18 near the player, for the renderer. */
 function childrenNear(s,range=60){
  const V=root.MurimVillage,w=s.lives;if(!V||!w)return [];
  const h=Math.floor(hourOf(s)),out=[];
  for(const p of Object.values(w.people)){
   if(p.dead||p.born===null||p.age>=ADULT||out.length>=12)continue;
   const v=V.VIL[p.home];if(!v||Math.hypot((s.x||0)-v.x,(s.z||0)-v.z)>range)continue;
   const L=V.layout(v),door=V.homeFor({id:household(w,p)},L),k=Number(p.id.slice(1));
   if(h>=19||h<7)continue; // indoors
   out.push({id:p.id,name:p.name,age:p.age,x:door.x+Math.cos(k*2.4+h)*2,z:door.z+Math.sin(k*2.4+h)*2});
  }
  return out;
 }

 function step(s,w,day,villages){
  deaths(s,w,day);
  if(day%YEAR===0)for(const p of alive(w))p.age++;
  socialise(w,day);births(w,day);govern(s,w,day,villages);craft(s,w,day,villages);
 }

 function held(s,i){const f=s.villageFlags?.flags?.find(f=>f.site===i);return !!(f&&f.claimed&&!f.flagDestroyed)}
 function security(s,i){
  const [x,z]=SITES[i],near=(n,r)=>Math.hypot((n.x||0)-x,(n.z||0)-z)<r,live=(s.npcs||[]).filter(n=>!gone(n));
  const guards=live.filter(n=>((n.kind==='local'&&homeOf(n)===i&&['Warrior','Guard'].includes(n.profession))||s.followers?.includes(n.id))&&near(n,40));
  const power=guards.reduce((a,n)=>a+1+(n.realm||0),0),c=s.lives?.court?.[i],coverage=Math.min(1,(power+(s.lives?.armory?.[i]||0)*.5*Math.min(1,guards.length))/NEEDED)*(c&&c.stability<30?.7:1);
  const threat=live.filter(n=>['invader','bandit','monster'].includes(n.kind)&&near(n,40)).length;
  const mine=held(s,i),rating=Math.round(clamp((mine?30:0)+70*coverage-5*threat,0,100));
  return {village:VILLAGES[i],held:mine,guards:guards.length,coverage:Math.round(coverage*100),threat,rating};
 }
 /** True when raiders should not target this village: it is yours and well defended. */
 function deters(s,i){return held(s,i)&&security(s,i).rating>=SECURE}

 function tick(s,villages){
  const w=init(s),today=s.day||1;
  // Banner planting uses owner 1, which the core treats as raider-held; mark our villages apart.
  for(let i=0;i<SITES.length;i++){const t=s.territories?.[i];if(t)t.playerHeld=held(s,i)}
  if(today<w.day)w.day=today;
  for(let d=Math.max(w.day+1,today-MAX_CATCHUP+1);d<=today;d++)step(s,w,d,villages);
  w.day=today;
 }
 function render(c,s,env){
  const w=init(s),line=(t,tag='p')=>{const e=document.createElement(tag);e.textContent=t;c.append(e)};
  const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const r=fn();if(env){env.tell(r.ok?(r.silver?'Collected '+r.silver+' silver':'Done'):r.reason);if(r.ok)env.save();env.redraw()}};c.append(b)};
  line('NOBILITY · you are a '+title(s),'b');
  court(w).forEach((q,i)=>{const lord=held(s,i)?'You':w.people[q.lord]?.name||'No one';line(VILLAGES[i]+' · led by '+lord+' · treasury '+q.treasury+' silver · stability '+q.stability+(q.paid?'':' · guards unpaid'));if(held(s,i))btn('Collect taxes from '+VILLAGES[i],()=>collect(s,i))});
  line('VILLAGE SMITHS','b');
  SITES.forEach((_,i)=>{const smith=smithsOf(s,i)[0],o=(w.orders||[]).find(o=>o.village===i&&!o.done);if(!smith&&!o)return;line(VILLAGES[i]+' · '+(smith?smith.name:'no smith')+' · armory '+(w.armory?.[i]||0));
   if(o)o.ready?btn('Pick up your '+o.recipe,()=>pickUp(s,i)):line('Forging your '+o.recipe+' · ready next day');
   else for(const k of ['sword','spear','dagger','staff'])btn('Order '+k+' · '+PRICE+' silver',()=>order(s,i,k))});
  line('TERRITORY SECURITY','b');
  SITES.forEach((_,i)=>{const q=security(s,i);line(q.village+' · '+(q.held?'YOURS':'not yours')+' · security '+q.rating+' · guards '+q.guards+' · threats nearby '+q.threat+(deters(s,i)?' · raiders stay away':''))});
  line('A village of yours at security '+SECURE+' or higher is not picked for mainland raids.');
  const people=alive(w);
  line('HOUSEHOLDS','b');
  line(people.length+' people · '+Math.floor(people.filter(p=>p.spouse).length/2)+' married couples · '+people.filter(p=>p.born!==null).length+' children born');
  if(!w.history.length)line('No family events yet. They build up as days pass.');
  for(const h of w.history.slice(0,20))line('Day '+h.day+' · '+h.text);
 }
 root.MurimLiving={init,tick,security,deters,held,render,routine,childrenNear,title,collect,order,pickUp,household,hourOf};
})(typeof window!=='undefined'?window:globalThis);
