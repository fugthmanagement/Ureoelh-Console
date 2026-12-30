/* Administration UI. No privileged database access: simulation observations are local,
 * developer-instrumented game counters and must not be mistaken for authoritative analytics. */
(function(root){
 'use strict';
 const $=id=>document.getElementById(id), eventName='ureoelh-admin-state';
 let verified=false,generation=0,lastCheck=0,checkedUser=null;
 const session=()=>root.UreoelhCloud?.user||null;
 function announce(value){
  verified=value===true;
  if(!verified&&$('adminBody'))$('adminBody').replaceChildren();
  root.dispatchEvent(new CustomEvent(eventName));
 }
 async function verify({force=false}={}){
  const u=session(),uid=u?.uid;
  if(!uid){generation++;checkedUser=null;lastCheck=0;announce(false);return false}
  if(checkedUser!==uid){generation++;checkedUser=uid;lastCheck=0;announce(false)}
  if(!force&&lastCheck&&Date.now()-lastCheck<60000)return verified;
  const id=++generation;
  try{
   const allowed=await root.UreoelhCloud.checkAdministrator();
   if(id!==generation||session()?.uid!==uid)return false;
   lastCheck=Date.now();announce(allowed===true);return verified;
  }catch{
   if(id===generation){lastCheck=0;announce(false)}
   return false;
  }
 }
 // An auth event is a prompt for verification, never proof of administrator status.
 root.addEventListener('ureoelh-auth-state',()=>{generation++;lastCheck=0;verified=false;if($('adminBody'))$('adminBody').replaceChildren();announce(false);void verify({force:true})});
 root.addEventListener('focus',()=>{void verify()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void verify()});
 setInterval(()=>{if(!document.hidden)void verify({force:true})},5*60*1000);

 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e};
 const label=k=>({npcCount:'NPCs',stateCount:'Learned states',qValues:'Q-value entries',qMin:'Lowest observed Q',qMax:'Highest observed Q',qMean:'Mean observed Q',goap:'GOAP',alive:'Alive',down:'Down',blueprints:'Blueprints',generated:'Generated',registered:'Registered',decisions:'Decisions',enabled:'Enabled',connected:'Adapter connected'}[k]||k.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,m=>m.toUpperCase()));
 const descriptions={
  genesis:'Actors and simulation output from instrumented games.',
  goap:'Observed goal selection and plans; no invented per-game agents.',
  qlearning:'Tabular reward updates or learned preference values. Not a neural network.',
  neural:'No trained neural-network runtime has been connected. No weights, training or predictions are reported.',
  habitat:'Compact blueprint and instantiated-room counters from adapters.',
  mission:'Mission state transitions and completion counters from adapters.',
  companion:'Command and companion task counters from adapters.'
 };
 const reviewed={citybreakout:['genesis','goap','qlearning','habitat','mission','companion'],qicube:['goap','habitat','mission','companion'],murim:['genesis','goap','qlearning','habitat','mission','companion'],fps:['companion','mission']};
 function render(catalog){
  const body=$('adminBody');if(!body||!verified||$('administration')?.hidden)return;
  const bus=root.UreoelhDiagnostics,observed=bus?.snapshots()||[],titles=new Map((catalog||[]).map(x=>[x.id,x.title]));
  body.replaceChildren();
  const top=node('div',null,'admin-kpis');
  for(const [n,name] of [[(catalog||[]).length,'Console titles'],[new Set(observed.map(x=>x.game)).size,'Games reporting on this device'],[observed.filter(x=>x.status==='recent').length,'Recent subsystem reports'],[root.Genesis?.tools?.list?.().length||0,'Registered Genesis sandbox tools']]){
   const k=node('div',null,'admin-stat');k.append(node('strong',n),node('span',name));top.append(k)
  }
  body.append(top);
  const selection=$('adminSystem')?.value||'all';
  if(selection==='all'||selection==='brain'){
   const brain=node('section',null,'admin-card');brain.append(node('h2','NPC brain · front-lobe view'),node('p','Simulation analogy, not a biological brain or neural network. Current goal and decision engine come from the actual City resident planner. A bounded local sample contains only fictional numeric resident IDs; no account or player records.'));
   const report=bus?.brainSnapshot?.();if(report){
    const mark=node('div',null,'admin-report-head');mark.append(node('b','Maverick City · '+report.rows.length+' of '+report.observed+' observed decisions'),node('span',report.status,report.status==='recent'?'admin-recent':'admin-stale'));brain.append(mark,node('small','Observed '+new Date(report.at).toLocaleString()));
    for(const npc of report.rows){
     const row=node('article',null,'admin-report'),head=node('div',null,'admin-report-head');head.append(node('b','Resident #'+npc.id),node('span',npc.engine,'admin-recent'));row.append(head,node('small','Goal: '+(npc.goal==='unclassified'?'Other / not classified':npc.goal)));if(npc.taskPhase)row.append(node('small','Saved task: '+npc.taskPhase+(npc.taskOutcome?' · '+npc.taskOutcome.replace(/-/g,' '):'')));
     if(npc.q){let m=node('dl',null,'admin-metrics');for(const [k,v] of Object.entries(npc.q))m.append(node('dt',label(k)),node('dd',v));row.append(m)}
     else row.append(node('small','No Q-table summary observed for this resident.'));
     brain.append(row);
    }
    if(!report.rows.length)brain.append(node('p','No classified resident decision in the latest sample.'));
   }else brain.append(node('p','No City brain sample available. Play Maverick City with the current build.','admin-missing'));
   brain.append(node('p','QI Cube, Starland Wuxia and Vector Strike: individual brain observations not connected. Use their aggregate subsystem reports.','admin-missing'));body.append(brain);
  }
  for(const system of bus?.systems||[]){
   if(selection!=='all'&&selection!==system)continue;
   const section=node('section',null,'admin-card'), heading=node('h2',bus.labels[system]);
   section.append(heading,node('p',descriptions[system]||''));
   const rows=observed.filter(x=>x.system===system);
   const candidates=(bus?.games||[]).filter(g=>reviewed[g]?.includes(system)||rows.some(x=>x.game===g));
   if(!candidates.length)section.append(node('p','No game instrumentation connected.','admin-missing'));
   for(const game of candidates){
    const row=rows.find(x=>x.game===game),card=node('article',null,'admin-report');
    const title=node('div',null,'admin-report-head');title.append(node('b',titles.get(game)||game),node('span',row?row.status:'No report',{recent:'admin-recent','last observed':'admin-stale'}[row?.status]||'admin-missing'));card.append(title);
    if(row){
     card.append(node('small','Observed '+new Date(row.at).toLocaleString()));
     const metrics=node('dl',null,'admin-metrics');
     for(const [k,v] of Object.entries(row.summary)){metrics.append(node('dt',label(k)),node('dd',typeof v==='boolean'?(v?'Yes':'No'):v))}
     card.append(metrics)
    }else card.append(node('small','Play this game with the latest build to see instrumented activity. Absence is not a zero reading.'));
    section.append(card)
   }
   body.append(section)
  }
  const games=node('section',null,'admin-card');games.append(node('h2','Game registry'),node('p','Catalog from the current build. A listed game is not necessarily connected to Cardinal.'));
  for(const item of catalog||[]){const names=observed.filter(x=>x.game===item.id).map(x=>bus.labels[x.system]);const line=node('div',null,'admin-registry');line.append(node('b',item.title),node('span',names.length?names.join(' · '):'No local subsystem report'));games.append(line)}
  body.append(games);
  const tools=node('section',null,'admin-card');tools.append(node('h2','Genesis tool registry'),node('p','Actual named tools registered in the isolated Genesis simulation toolkit. This list does not imply every game executes those tools.'));
  const list=node('ul',null,'admin-tools');for(const id of root.Genesis?.tools?.list?.()||[])list.append(node('li',id));tools.append(list);body.append(tools)
 }
 root.UreoelhAdmin=Object.freeze({isVerified:()=>verified,verify,render});
})(window);
