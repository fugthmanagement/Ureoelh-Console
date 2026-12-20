/* Faction-owned disciple gathering. Deliberately independent of MurimInfernal. */
(function(root){
 'use strict';
 const C=()=>root.MurimCore,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.z||0)-(b.z||0));
 function init(s){
  const q=s.factionGathering||(s.factionGathering={version:1,tasks:{},deliveries:0});
  q.tasks=q.tasks||{};
  // One-time migration from the old Infernal Cult-owned implementation.
  const legacy=s.infernal?.gather;
  if(legacy&&typeof legacy==='object'){
   for(const [id,task] of Object.entries(legacy))if(!q.tasks[id])q.tasks[id]=JSON.parse(JSON.stringify(task));
   s.infernal.gather={};
  }
  return q;
 }
 function needType(s){if((s.wood||0)<10)return 'wood';if((s.silver||0)<50)return 'silver';if((s.herbs||0)<10)return 'herb';if((s.stones||0)<12)return 'stone';return 'wood'}
 function assign(s,id,type='auto'){
  const q=init(s),n=s.npcs.find(x=>String(x.id)===String(id));
  if(!n||!C()?.living(n)||!s.followers.includes(n.id))return{ok:false,reason:'Choose a living faction disciple first'};
  if(!['auto','wood','silver','herb','stone'].includes(type))return{ok:false,reason:'Unknown resource assignment'};
  q.tasks[n.id]={type:type==='silver'?'stone':type,phase:'gather',cargo:{},node:null,silverOnly:type==='silver',auto:type==='auto',waiting:false};
  return{ok:true,message:n.name+' assigned to '+(type==='auto'?'Faction needs (Auto)':type)};
 }
 function recall(s,id){const q=init(s);if(!q.tasks[id])return{ok:false,reason:'No gathering assignment'};delete q.tasks[id];return{ok:true,message:'Disciple recalled'};}
 function tick(s,dt,resources=[]){
  if(!s||s.soul)return;const q=init(s),core=C();s.gathered=s.gathered||{};
  for(const [key,task] of Object.entries(q.tasks)){
   const n=s.npcs.find(x=>String(x.id)===String(key));
   if(!n||!core?.living(n)||!s.followers.includes(n.id)){delete q.tasks[key];continue}
   if(task.auto){const want=needType(s);task.type=want==='silver'?'stone':want;task.silverOnly=want==='silver'}
   if(n.genesis&&(n.genesis.target!=null||n.genesis.threat>0)||n.injury?.down)continue;
   if(task.phase==='return'){
    const d=dist(n,s);
    if(d>3){const k=Math.min(1,3.5*dt/Math.max(.01,d));n.x+=(s.x-n.x)*k;n.z+=(s.z-n.z)*k}
    else{for(const [k,v] of Object.entries(task.cargo||{}))s[k]=(s[k]||0)+v;task.cargo={};task.phase='gather';task.node=null;task.waiting=false;q.deliveries++}
    continue;
   }
   let node=task.node&&resources.find(r=>r.id===task.node&&!s.gathered[r.id]);
   if(!node)node=resources.filter(r=>r.type===task.type&&!s.gathered[r.id]).sort((a,b)=>dist(n,a)-dist(n,b))[0];
   if(!node){task.waiting=true;n.genesis=n.genesis||{};n.genesis.goal='Waiting for '+task.type+' resources';continue}
   task.waiting=false;task.node=node.id;const d=dist(n,node);
   if(d>2.2){const k=Math.min(1,3.2*dt/Math.max(.01,d));n.x+=(node.x-n.x)*k;n.z+=(node.z-n.z)*k;n.genesis=n.genesis||{};n.genesis.goal='Gathering '+task.type;continue}
   const amount=node.tree?Math.max(3,node.amount||5):1;task.cargo=task.cargo||{};
   if(task.silverOnly)task.cargo.silver=(task.cargo.silver||0)+amount*3;
   else{const field=node.type==='wood'?'wood':node.type==='stone'?'stones':'herbs';task.cargo[field]=(task.cargo[field]||0)+amount}
   s.gathered[node.id]=true;if(node.o)node.o.visible=false;task.phase='return';task.node=null;n.genesis=n.genesis||{};n.genesis.goal='Returning faction resources';
  }
 }
 function render(c,env){
  const {s,tell,save,redraw}=env,q=init(s),el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
  c.append(el('b','FACTION RESOURCE ASSIGNMENTS'));
  c.append(el('p','Disciple gathering belongs to your faction. It is independent of Dark Mother Gift Art and Infernal Cult membership.'));
  const members=s.followers.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&C()?.living(n));
  if(!members.length)c.append(el('p','Recruit faction disciples first, then assign resource work.'));
  for(const n of members){
   const task=q.tasks[n.id],row=el('div',n.name+' · '+(task?(task.auto?'Faction needs (Auto)':task.silverOnly?'Silver':task.type):'Idle'));
   row.style.cssText='border:1px solid #ffffff30;border-radius:8px;padding:7px;margin:5px 0';
   const sel=el('select');for(const [v,label] of [['auto','Faction needs (Auto)'],['wood','Wood'],['silver','Silver'],['herb','Herbs'],['stone','Stone']])sel.add(new Option(label,v));
   sel.value=task?(task.auto?'auto':task.silverOnly?'silver':task.type):'auto';row.append(sel);
   const go=el('button',task?'Change assignment':'Send to gather');
   go.onclick=()=>{const r=assign(s,n.id,sel.value);tell(r.message||r.reason);save();redraw()};row.append(go);
   if(task){row.append(el('small',task.phase==='return'?'Returning gathered resources to you':task.waiting?'Waiting for a matching resource':'Gathering '+(task.auto?'faction needs':task.silverOnly?'silver':task.type)));const stop=el('button','Recall');stop.onclick=()=>{const r=recall(s,n.id);tell(r.message||r.reason);save();redraw()};row.append(stop)}
   c.append(row);
  }
 }
 root.MurimGathering={init,assign,recall,tick,render,needType};
})(window);
