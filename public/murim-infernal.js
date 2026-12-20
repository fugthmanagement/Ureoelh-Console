/* Dark Mother Gift Art, Infernal Cult persistence, disciple gathering and the Domain Plane. */
(function(root){
 const C=()=>root.MurimCore,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.z||0)-(b.z||0));
 const ARTS=[
  {id:100,name:'Raise Undead',cost:18,realm:0,range:14,type:'Necromancy'},
  {id:101,name:'Undead Ascension',cost:24,realm:0,range:14,type:'Necromancy'},
  {id:102,name:'True Life',cost:40,realm:0,range:14,type:'Necromancy'},
  {id:103,name:'Infernal Summons',cost:12,realm:0,range:0,type:'Domain'},
  {id:104,name:'Recall to Domain',cost:0,realm:0,range:0,type:'Domain'}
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
  for(const id of q.boundIds){
   const n=s.npcs.find(n=>n.id===id);
   if(n){n.infernalBound=true;n.infernalCult='Infernal Cult';n.memberOf='Infernal Cult';n.factionType='Cult';n.rank='Bound Undead';n.hostile=false;n.loyalty=100;if(!s.followers.includes(id))s.followers.push(id)}
  }
  return q;
 }
 const art=id=>ARTS.find(a=>a.id===+id)||null;
 function needType(s){if((s.wood||0)<10)return 'wood';if((s.silver||0)<50)return 'silver';if((s.herbs||0)<10)return 'herb';return 'stone';}
 function nearestUndead(s,r=14){return s.npcs.filter(n=>n.infernalUndead&&C().living(n)&&dist(s,n)<=r).sort((a,b)=>dist(s,a)-dist(s,b))[0]||null}
 function raise(s){
  const q=init(s),C0=C(),room=3+(s.realm||0)*2,per=18;if(s.qi<per)return {ok:false,reason:'Raise Undead requires '+per+' Qi'};
  const bodies=s.npcs.filter(n=>!C0.living(n)&&!n.possessed&&n.region===s.region&&dist(n,s)<=18).sort((a,b)=>dist(a,s)-dist(b,s));
  if(!bodies.length)return {ok:false,reason:'No dead bodies within 18 metres (bodies and bones can be raised again and again)'};
  let k=0,first=null;
  for(const n of bodies){if(k>=room||s.qi<per)break;
   const age=n.deadAt!=null?Math.max(0,(s.day*120+s.time)-n.deadAt):0,rot=Math.min(.6,age/500)+(n.bones?.1:0);
   n.spawnCorpse=false;if(!C0.resurrect(s,n))continue;n.deadAt=null;n.vanished=false;
   s.qi-=per;n.infernalUndead=true;n.infernalTemporary=!n.infernalBound;n.hostile=false;n.loyalty=100;n.relationship=100;n.bones=false;n.hp=Math.max(1,Math.round((n.maxHp||100)*(.6-rot)));n.infernalResummonAt=0;
   n.genesis=n.genesis||{};n.genesis.goal='Serve the Infernal Cult';n.genesis.target=null;n.genesis.threat=0;n.genesis.memory=n.genesis.memory||[];
   if(!s.followers.includes(n.id))s.followers.push(n.id);if(!n.infernalBound&&!q.temporaryIds.includes(n.id))q.temporaryIds.push(n.id);first=first||n;k++}
  if(!k)return {ok:false,reason:'Those bodies cannot be raised'};
  C0.log(s,'The Dark Mother raises '+k+' servant(s).');return {ok:true,message:k+' servant(s) risen. Bodies and bones can be raised again after death.',npc:first};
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
  cure(n);n.infernalBound=true;n.infernalTemporary=false;n.infernalCult='Infernal Cult';n.memberOf='Infernal Cult';n.factionType='Cult';n.rank='Bound Undead';n.hostile=false;n.loyalty=100;
  q.temporaryIds=q.temporaryIds.filter(id=>id!==n.id);if(!q.boundIds.includes(n.id))q.boundIds.push(n.id);if(!s.followers.includes(n.id))s.followers.push(n.id);
  C().log(s,n.name+' has sworn True Life to the Infernal Cult. Qi recovery sealed for '+lock+' seconds.');
  return {ok:true,message:n.name+' is now a permanent Infernal Cult member. Qi recovery sealed for '+lock+' seconds.'};
 }
 function summon(s,count=1){
  const q=init(s),ids=q.boundIds.slice(0,Math.max(0,count|0));let done=0,waiting=0;const cost=ids.length*12;if(s.qi<cost)return {ok:false,reason:'Summoning '+ids.length+' servant(s) requires '+cost+' Qi'};s.qi-=cost;
  for(const id of ids){const n=s.npcs.find(n=>n.id===id);if(!n)continue;
   if(!C().living(n)){const now=s.day*120+s.time;if((n.infernalResummonAt||0)>now){waiting++;continue}cure(n);n.deadAt=null;n.vanished=false;n.bones=false;n.dead=0;n.active=true;n.hp=n.maxHp;delete n.corpsePosition;n.injury=n.injury||{bleed:0,limbs:[],down:false};n.injury.down=false}
   n.region=s.region;n.x=s.x+Math.cos(done*2.4)* (3+done%3);n.z=s.z+Math.sin(done*2.4)*(3+done%3);n.hostile=false;n.infernalBound=true;n.infernalUndead=true;n.infernalTemporary=false;n.infernalCult='Infernal Cult';n.memberOf='Infernal Cult';n.factionType='Cult';n.rank='Bound Undead';n.loyalty=100;
   if(!s.followers.includes(id))s.followers.push(id);n.genesis=n.genesis||{};n.genesis.goal='Protect the Infernal Cult leader';n.genesis.target=null;n.genesis.threat=0;done++;
  }
  return {ok:done>0,message:done+' bound servant(s) summoned to your side.'+(waiting?' '+waiting+' fallen servant(s) still on resummon cooldown.':'')};
 }
 function returnAll(s){const q=init(s);let n=0;for(const id of q.boundIds){const p=s.npcs.find(x=>x.id===id);if(!p)continue;p.region=-1;p.x=-9999;p.z=-9999;p.stay=true;if(p.genesis){p.genesis.target=null;p.genesis.threat=0;p.genesis.goal='Waiting in the Domain Plane'}s.followers=s.followers.filter(x=>x!==id);n++}return {ok:n>0,message:n+' bound servant(s) returned to the Domain Plane.'}}
 function preserveRespawn(old,fresh){
  const q=init(old),oldIds=q.boundIds.slice(),mapping=new Map();fresh.infernal=JSON.parse(JSON.stringify(q));fresh.npcs=fresh.npcs||[];fresh.followers=[];
  let next=Math.max(0,...fresh.npcs.map(n=>Number(n.id)||0))+1;
  for(const n of old.npcs.filter(n=>oldIds.includes(n.id))){const copy=JSON.parse(JSON.stringify(n));const previous=copy.id;copy.id=next++;mapping.set(previous,copy.id);copy.active=true;copy.dead=0;copy.hp=Math.max(1,Math.round((copy.maxHp||100)*.45));copy.region=0;copy.x=8+fresh.npcs.length%7*2;copy.z=8+fresh.npcs.length%5*2;copy.hostile=false;copy.infernalBound=true;copy.infernalUndead=true;copy.infernalTemporary=false;copy.infernalCult='Infernal Cult';copy.memberOf='Infernal Cult';copy.factionType='Cult';copy.rank='Bound Undead';fresh.npcs.push(copy);fresh.followers.push(copy.id)}
  fresh.infernal.boundIds=oldIds.map(id=>mapping.get(id)).filter(id=>id!==undefined);fresh.infernal.temporaryIds=[];return fresh;
 }
 function tick(s,dt,resources=[]){
  if(!s||s.soul)return;const q=init(s);
  if(q.qiLock>0){q.qiLock=Math.max(0,q.qiLock-dt);s.qi=Math.min(s.qi,Number.isFinite(q.lastQi)?q.lastQi:s.qi);q.lastQi=s.qi;q.qiLocked=true}else{q.qiLocked=false;q.lastQi=s.qi;}
  /* Disciples travel to a resource node, harvest it, and return the goods to the leader. */
  for(const [key,task] of Object.entries(q.gather)){
   const n=s.npcs.find(x=>String(x.id)===String(key));
   if(!n||!C().living(n)||!s.followers.includes(n.id)){delete q.gather[key];continue}
   if(task.auto){const want=needType(s);task.type=want==='silver'?'stone':want;task.silverOnly=want==='silver'}
   if(n.genesis&&(n.genesis.target!=null||n.genesis.threat>0)||n.injury&&n.injury.down)continue;
   if(task.phase==='return'){
    const d=dist(n,s);if(d>3){const k=Math.min(1,3.5*dt/Math.max(.01,d));n.x+=(s.x-n.x)*k;n.z+=(s.z-n.z)*k}
    else{for(const [k,v] of Object.entries(task.cargo||{}))s[k]=(s[k]||0)+v;task.cargo={};task.phase='gather';task.node=null}
    continue;
   }
   let node=task.node&&resources.find(r=>r.id===task.node&&!s.gathered[r.id]);
   if(!node)node=resources.filter(r=>r.type===task.type&&!s.gathered[r.id]).sort((a,b)=>dist(n,a)-dist(n,b))[0];
   if(!node){task.waiting=true;continue}task.waiting=false;task.node=node.id;
   const d=dist(n,node);if(d>2.2){const k=Math.min(1,3.2*dt/Math.max(.01,d));n.x+=(node.x-n.x)*k;n.z+=(node.z-n.z)*k; n.genesis=n.genesis||{};n.genesis.goal='Gathering '+task.type;continue}
   const amount=node.tree?Math.max(3,node.amount||5):1;task.cargo=task.cargo||{};if(task.silverOnly)task.cargo.silver=(task.cargo.silver||0)+amount*3;else{const field=node.type==='wood'?'wood':node.type==='stone'?'stones':'herbs';task.cargo[field]=(task.cargo[field]||0)+amount}s.gathered[node.id]=true;if(node.o)node.o.visible=false;task.phase='return';task.node=null;n.genesis=n.genesis||{};n.genesis.goal='Returning resources to the leader';
  }
  /* Frailty recovers over time (3x faster while resting); dead bodies rot to bones at 150 s and vanish at 300 s but the grave stays raisable. */
  q.acc=(q.acc||0)+dt;
  if(q.acc>=1){const step=q.acc;q.acc=0;const now=s.day*120+s.time;
   for(const n of s.npcs){
    if(n.frailBase&&C().living(n)){n.frailT-=step*(n.stay||n.meditate||(n.genesis&&n.genesis.goal==='Hold position')?3:1);if(n.frailT<=0){const r=n.hp/n.maxHp;n.maxHp=n.frailBase;n.hp=Math.min(n.maxHp,Math.round(n.maxHp*r));delete n.frailBase;n.frailT=0}}
    if(!C().living(n)){if(n.deadAt==null)n.deadAt=now;const age=now-n.deadAt;
     if(n.infernalBound&&!n.infernalResummonAt)n.infernalResummonAt=now+60;
     if(age>150)n.bones=true;
     if(age>300&&!n.vanished&&!n.infernalBound&&!(s.followers||[]).includes(n.id))n.vanished=true;
    }
   }
  }
  /* Temporary dead servants stay dead when killed; permanent members remain on the roster. */
  for(const id of q.temporaryIds.slice()){const n=s.npcs.find(x=>x.id===id);if(!n||!C().living(n)){q.temporaryIds=q.temporaryIds.filter(x=>x!==id);s.followers=s.followers.filter(x=>x!==id)}}
 }
 function cast(s,id){if(+id===100)return raise(s);if(+id===101)return ascend(s);if(+id===102)return trueLife(s);if(+id===103)return summon(s,Math.max(1,init(s).boundIds.length));if(+id===104)return returnAll(s);return {ok:false,reason:'Unknown Dark Mother Gift Art technique'}}
 function render(c,env){
  const {s,tell,save,redraw}=env,q=init(s),el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e},btn=(txt,fn)=>{const b=el('button',txt);b.onclick=()=>{const r=fn();tell(r.message||r.reason||txt);save();redraw()};c.append(b);return b};
  c.append(el('b','DARK MOTHER GIFT ART · INFERNAL CULT'));
  c.append(el('p','Raise nearby corpses, strengthen undead by sacrificing their maximum health, bind chosen servants permanently, and command your Domain Plane.'));
  for(const a of ARTS){const row=el('div',a.name+' · '+a.cost+' Qi · '+a.type);row.style.cssText='padding:7px;margin:5px 0;border:1px solid #68436d;border-radius:8px';c.append(row);
   for(let i=0;i<3;i++){const b=el('button','Bind to skill slot '+(i+1));b.onclick=()=>{s.hotkeys=s.hotkeys||[8,9,10];s.hotkeys[i]=a.id;save();redraw();tell(a.name+' bound to slot '+(i+1))};row.append(b)}
  }
  c.append(el('hr'));
  btn('Raise nearest dead body · 18 Qi',()=>raise(s));
  btn('Ascend nearest undead · halve max health · 24 Qi',()=>ascend(s));
  btn('True Life · permanent Infernal Cult binding · 40 Qi',()=>trueLife(s));
  const range=el('input');range.type='range';range.min=1;range.max=Math.max(1,q.boundIds.length);range.value=Math.min(1,q.boundIds.length);range.style.width='100%';c.append(el('label','Summon bound servants: '+q.boundIds.length+' available'));c.append(range);
  const count=el('div','1 servant selected');range.oninput=()=>count.textContent=range.value+' servant(s) selected';c.append(count);
  btn('Summon selected',()=>summon(s,+range.value));
  btn('Return all to Domain Plane',()=>returnAll(s));
  btn('Enter the Domain Plane',()=>{openDomain(s);return {ok:true,message:'Entering the Domain Plane.'}});
  c.append(el('p','Permanent members: '+q.boundIds.length+' · Temporary raised servants: '+q.temporaryIds.length+' · Qi recovery lock: '+Math.ceil(q.qiLock)+'s'));
  for(const id of q.boundIds){const n=s.npcs.find(x=>x.id===id);if(n)c.append(el('div',n.name+' · '+(C().living(n)?'Bound / alive':'Bound / fallen')+' · '+C().realms[n.realm||0]));}

 }
 function renderGathering(c,env){
  const {s,tell,save,redraw}=env,q=init(s),el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
  c.append(el('b','DISCIPLE RESOURCE ASSIGNMENTS'));
  c.append(el('p','Send followers to gather and return resources to your inventory. Auto mode prioritizes whichever resource your faction is short on.'));
  const members=s.followers.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&C().living(n));
  if(!members.length)c.append(el('p','Recruit disciples first, then assign them here.'));
  for(const n of members){const task=q.gather[n.id],row=el('div',n.name+' · '+(task?(task.auto?'Faction needs (Auto)':task.silverOnly?'Silver':task.type):'Idle'));row.style.cssText='border:1px solid #ffffff30;border-radius:8px;padding:7px;margin:5px 0';
   const sel=el('select');for(const [v,label] of [['auto','Faction needs (Auto)'],['wood','Wood'],['silver','Silver'],['herb','Herbs'],['stone','Stone']])sel.add(new Option(label,v));sel.value=task?(task.auto?'auto':task.silverOnly?'silver':task.type):'auto';row.append(sel);
   const go=el('button',task?'Change assignment':'Send to gather');go.onclick=()=>{q.gather[n.id]={type:sel.value==='silver'?'stone':sel.value==='auto'?'auto':sel.value,phase:'gather',cargo:{},node:null,silverOnly:sel.value==='silver',auto:sel.value==='auto'};save();redraw();tell(n.name+' assigned to '+sel.options[sel.selectedIndex].text)};row.append(go);
   if(task){const status=el('small',task.phase==='return'?'Returning cargo to you':task.waiting?'Waiting for a matching resource':'Gathering '+(task.auto?'faction needs':task.silverOnly?'silver':task.type));row.append(status);const stop=el('button','Recall');stop.onclick=()=>{delete q.gather[n.id];save();redraw();tell(n.name+' recalled')};row.append(stop)}
   c.append(row);
  }
 }
 function openDomain(s){
  if(document.getElementById('infernalDomain'))return;
  const q=init(s),overlay=document.createElement('div');overlay.id='infernalDomain';overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#020106;color:#eee;overflow:hidden;font:14px system-ui';
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block';overlay.append(canvas);
  const title=document.createElement('div');title.textContent='THE DOMAIN PLANE · INFERNAL CULT';title.style.cssText='position:absolute;top:18px;left:0;right:0;text-align:center;letter-spacing:.18em;color:#c9a4d5;text-shadow:0 0 18px #8a36a5';overlay.append(title);
  const close=document.createElement('button');close.textContent='Return to the Living World';close.style.cssText='position:absolute;bottom:24px;left:50%;transform:translateX(-50%);padding:12px 20px;background:#24152a;color:#fff;border:1px solid #9465a4;border-radius:9px';close.onclick=()=>{overlay.remove();};overlay.append(close);document.body.append(overlay);
  const ctx=canvas.getContext('2d'),people=[...new Set([...q.boundIds,...q.temporaryIds])].map((id,i)=>({id,x:Math.random(),y:.48+Math.random()*.35,phase:Math.random()*6.28,speed:.004+Math.random()*.008}));let raf=0;
  function draw(t){if(!overlay.isConnected)return;const w=canvas.width=Math.max(1,Math.floor(innerWidth*devicePixelRatio)),h=canvas.height=Math.max(1,Math.floor(innerHeight*devicePixelRatio));ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);const W=innerWidth,H=innerHeight;
   const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#020108');g.addColorStop(.52,'#100817');g.addColorStop(1,'#030205');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   for(let i=0;i<70;i++){const x=(i*97.3+t*.002)%W,y=(i*53.7)%Math.max(1,H*.65);ctx.fillStyle='rgba(173,111,194,.18)';ctx.fillRect(x,y,1.5,1.5)}
   ctx.fillStyle='#130d19';ctx.beginPath();ctx.moveTo(0,H*.78);for(let x=0;x<=W;x+=24)ctx.lineTo(x,H*.72+Math.sin(x*.009+t*.0003)*18+Math.cos(x*.017)*8);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
   for(let i=0;i<people.length;i++){const p=people[i];p.x+=Math.sin(t*.0003+p.phase)*p.speed*.12;p.y+=Math.cos(t*.0002+p.phase)*.00008;if(p.x<-.05)p.x=1.05;if(p.x>1.05)p.x=-.05;const x=p.x*W,y=p.y*H,scale=.55+(i%7)*.08;ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle='#09080c';ctx.shadowColor='#9a4bb5';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(0,-28,9,0,Math.PI*2);ctx.fill();ctx.fillRect(-8,-20,16,36);ctx.fillRect(-13,12,9,25);ctx.fillRect(4,12,9,25);ctx.fillRect(-18,-16,7,28);ctx.fillRect(11,-16,7,28);ctx.restore()}
   ctx.fillStyle='rgba(208,177,220,.65)';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(people.length+' bound souls roam this plane',W/2,H*.9);raf=requestAnimationFrame(draw);
  }raf=requestAnimationFrame(draw);close.addEventListener('click',()=>cancelAnimationFrame(raf),{once:true});
 }
 root.MurimInfernal={ARTS,art,init,raise,ascend,trueLife,summon,returnAll,preserveRespawn,tick,render,renderGathering,openDomain,cast};
})(window);
