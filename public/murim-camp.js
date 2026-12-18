/* Shared MurimCamp layer: persistent war/conquest camps, tent capacity/layout, guards, morale and captured-faction orders. */
(function(root){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const sites=[[0,0],[-85,-65],[80,-70],[-75,85],[85,85]],names=['Ash Village','Reed Hamlet','Jade Shrine','North Watch','East Harbor'];
 function state(s){const q=s.campSystem||(s.campSystem={version:1,camps:[],seq:0,orders:[],history:[]});q.camps=q.camps||[];q.orders=q.orders||[];q.history=q.history||[];return q}
 function add(q,c){let old=q.camps.find(x=>x.id===c.id);if(old)return old;const v=Object.assign({flagMax:420,flagHp:420,flagDestroyed:false,burned:false,morale:100,population:5,owner:'Mainland Raiders',ownerFactionId:null,kind:'raider',history:[],guardIds:[]},c);q.camps.push(v);return v}
 function layout(c){
  const pop=clamp(c.population||5,1,75),lord=c.kind==='lord'||c.leaderId!=null;
  if(lord){const cap=clamp(5+Math.floor(pop/5),5,15);return[{role:'commander',name:'Commander tent',capacity:cap,x:0,z:0},{role:'guard',name:'Guard tent',capacity:5,x:-7,z:5},{role:'guard',name:'Guard tent',capacity:5,x:7,z:5},{role:'supply',name:'Supply tent',capacity:5,x:0,z:-8}]}
  const caps=pop<=1?[1]:pop<=3?[2]:pop<=8?[5]:[5,5,2,1];let out=[{role:'commander',name:'Commander tent',capacity:1,x:0,z:0}];let angle=0;for(let i=0;i<caps.length;i++){angle=i*2.4;out.push({role:i===0?'disciple':'quarters',name:caps[i]===1?'Single tent':caps[i]===2?'Double tent':'Five-person tent',capacity:caps[i],x:Math.cos(angle)*(i?6+Math.floor(i/3)*4:7),z:Math.sin(angle)*(i?6+Math.floor(i/3)*4:7)})}return out
 }
 function init(s){
  const q=state(s),war=root.MurimWar?.init(s),conq=root.MurimConquest?.init(s);
  if(conq)for(const c of conq.camps)add(q,{id:'conquest:'+c.id,sourceId:c.id,source:'conquest',name:c.name,x:c.x,z:c.z,kind:'lord',owner:c.owner,ownerFactionId:c.ownerFactionId,flagHp:c.flagHp,flagMax:c.flagMax,flagDestroyed:c.flagDestroyed,burned:c.burned,population:Math.max(5,c.members?.length||5),leaderId:c.leaderId,color:c.color});
  if(war)for(const c of war.camps)add(q,{id:'war:'+c.id,sourceId:c.id,source:'war',name:'Mainland Raider Outpost '+c.id,x:c.x,z:c.z,kind:'raider',population:Math.max(5,Math.min(30,s.npcs.filter(n=>n.kind==='invader'&&dist(n,c)<30).length)),owner:'Mainland Raiders',flagHp:c.flagHp??420,flagMax:c.flagMax??420});
  for(const c of q.camps){c.tents=layout(c);c.guardIds=c.guardIds||[];c.morale=clamp(c.morale??100,0,100)}
  return q
 }
 function record(s,c,msg){const q=state(s);q.history.unshift({day:s.day||1,message:msg,camp:c.id});q.history=q.history.slice(0,60);c.history.unshift(msg);c.history=c.history.slice(0,12);root.MurimCore?.log(s,msg)}
 function targetCamp(s){const q=init(s);return q.camps.filter(c=>!c.burned&&dist(s,c)<c.radius+10).sort((a,b)=>dist(s,a)-dist(s,b))[0]||null}
 function damageFlag(s,amount=60){const c=targetCamp(s);if(!c||c.source==='conquest'||c.flagDestroyed||c.owner==='Player Faction')return{ok:false};const before=c.flagHp;c.flagHp=Math.max(0,c.flagHp-amount);if(!c.flagHp){c.flagDestroyed=true;c.morale=Math.max(0,c.morale-35);record(s,c,'The outpost banner was destroyed. Its defenders are shaken.')}return{ok:true,damage:before-c.flagHp,hp:c.flagHp,max:c.flagMax,destroyed:c.flagDestroyed,camp:c}}
 function damageTent(s,role='commander',amount=80){const c=targetCamp(s);if(!c)return{ok:false,reason:'No camp structure nearby'};const t=c.tents.find(t=>t.role===role)||c.tents[0];t.hp=t.hp??(role==='commander'?500:260);t.hp=Math.max(0,t.hp-amount);if(t.hp===0){t.destroyed=true;if(role==='commander'){c.morale=Math.max(0,c.morale-60);for(const n of s.npcs.filter(n=>n.campId===c.id))n.genesis&&(n.genesis.goal='Leader tent destroyed · morale broken',n.genesis.threat=0);record(s,c,'The commander tent collapsed. Outpost morale shattered.')}else{c.morale=Math.max(0,c.morale-15);record(s,c,'A camp tent was destroyed.')}}return{ok:true,tent:t,morale:c.morale}}
 function plant(s,c=targetCamp(s)){if(!c||c.burned||!c.flagDestroyed)return{ok:false,reason:'Destroy the outpost flag before claiming it'};if(!s.faction)return{ok:false,reason:'Create your Sect, Clan or Cult first'};c.owner='Player Faction';c.ownerFactionId=s.faction.id;c.factionName=s.faction.name;c.color=s.aura||'#62e5ca';c.flagDestroyed=false;c.flagHp=c.flagMax;c.morale=100;c.population=Math.max(5,s.followers.length);record(s,c,s.faction.name+' claimed '+c.name);return{ok:true,message:'Faction flag planted at '+c.name}}
 function burn(s,c=targetCamp(s)){if(!c||c.burned)return{ok:false,reason:'No standing camp nearby'};if((s.wood||0)<5)return{ok:false,reason:'Need 5 wood to burn the camp'};s.wood-=5;c.burned=true;c.flagDestroyed=true;c.flagHp=0;c.morale=0;c.tents.forEach(t=>t.destroyed=true);for(const n of s.npcs.filter(n=>n.campId===c.id)){n.campRole=null;n.campId=null;if(n.genesis)n.genesis.goal='Fleeing the burning camp'}record(s,c,'The entire camp was burned down. Its flag, tents and stores are gone.');return{ok:true,message:c.name+' burned to the ground'}}
 function captureLeader(s,n){if(!n||!(n.mindBound||n.forcedJoin||n.yielded)||!(n.lord||n.profession==='Captain'||n.rank?.toLowerCase().includes('leader')||n.kind==='invader'&&n.genesis?.occupation==='Captain'))return{ok:false,reason:'Subdue a faction commander or leader first'};n.commandedByPlayer=true;n.commandFactionId=n.kind==='local'?'site-'+(n.homeSite??0):'mainland-raiders';n.loyaltyToPlayer=clamp(n.loyaltyToPlayer??Math.max(25,root.MurimSociety?.belief(n)||0),0,100);n.hostile=false;n.yielded=false;if(n.genesis){n.genesis.target=null;n.genesis.threat=0;n.genesis.goal='Mind-bound commander · awaiting orders'};record(s,{id:'leader:'+n.id},n.name+' has been bound as a faction commander.');return{ok:true,message:n.name+' is under your command. Their faction has not joined yours.'}}
 function order(s,leaderId,targetSite,mode='attack'){
  const leader=s.npcs.find(n=>n.id===leaderId);if(!leader?.commandedByPlayer)return{ok:false,reason:'Control the faction leader first'};
  const site=clamp(+targetSite,0,4),relation=clamp(s.factionRelations?.[site]??50,0,100),q=state(s),id=++q.seq;
  const order={id,leaderId,targetSite:site,targetName:names[site],mode,relation,status:'Active',issuedDay:s.day||1,obeyed:[],refused:[]};q.orders.push(order);q.orders=q.orders.slice(-30);leader.factionOrder={id,leader:true,targetSite:site,mode};
  const group=s.npcs.filter(n=>n.id!==leader.id&&((leader.commandFactionId==='mainland-raiders'&&n.kind==='invader')||(leader.commandFactionId?.startsWith('site-')&&n.kind==='local'&&(n.homeSite??0)===site)));
  for(const n of group){n.leaderLoyalty=n.leaderLoyalty??(42+(n.id%7)*8);const obedience=relation<35?1:relation<60?.65:clamp(n.leaderLoyalty/100,.08,.9);const roll=((n.id*97+id*43+(s.day||1)*13)%100)/100;if(roll<obedience){n.factionOrder={id,leaderId,targetSite:site,mode};order.obeyed.push(n.id)}else{n.factionOrder=null;order.refused.push(n.id)}}
  record(s,{id:'order:'+id},leader.name+' ordered '+order.obeyed.length+' troops to '+(mode==='conquer'?'conquer ':'attack ')+names[site]+'. '+order.refused.length+' refused.');
  return{ok:true,order,message:'Orders issued · '+order.obeyed.length+' obey · '+order.refused.length+' refuse'}
 }
 function tick(s,dt){
  const q=init(s);for(const c of q.camps){
   if(c.source==='conquest'){const base=root.MurimConquest?.init(s).camps.find(x=>x.id===c.sourceId);if(base){c.flagHp=base.flagHp;c.flagMax=base.flagMax;c.flagDestroyed=base.flagDestroyed;c.burned=base.burned;c.owner=base.owner;c.ownerFactionId=base.ownerFactionId;c.morale=base.burned?0:c.morale}}
   const troops=s.npcs.filter(n=>!n.dead&&n.hp>0&&((c.source==='war'&&n.kind==='invader'&&dist(n,c)<32)||(c.source==='conquest'&&s.followers.includes(n.id)&&n.conquestDuty?.campId===c.sourceId)));
   c.population=Math.max(c.population||1,troops.length);const lordTent=c.tents.find(t=>t.role==='commander');if(lordTent&&!lordTent.destroyed){const guards=troops.filter(n=>n.guard||n.profession==='Captain'||n.profession==='Warrior').slice(0,Math.min(4,Math.max(2,Math.floor(c.population/4))));c.guardIds=guards.map(n=>n.id);guards.forEach((n,i)=>{n.campId=c.id;n.campRole='guard';n.guardPost={x:c.x+Math.cos(i*Math.PI/2)*5,z:c.z+Math.sin(i*Math.PI/2)*5};if(n.genesis&&n.genesis.target==null){n.genesis.dest=n.guardPost;n.genesis.goal='Guarding commander tent'}})}
   if(c.morale<25&&c.source==='war'){for(const n of troops)if(n.genesis){n.genesis.threat=0;n.genesis.goal='Rout · leader tent lost';n.genesis.dest={x:c.x+25,z:c.z+25}}}
  }
  for(const o of q.orders.filter(o=>o.status==='Active')){const leader=s.npcs.find(n=>n.id===o.leaderId);if(!leader||leader.dead||leader.hp<=0){o.status='Leader lost';continue}const troops=s.npcs.filter(n=>n.factionOrder?.id===o.id&&!n.dead&&n.hp>0);for(const n of troops){const a=n.genesis;if(!a)continue;const [x,z]=sites[o.targetSite];a.commandTarget={x,z,site:o.targetSite,mode:o.mode};a.goal=(o.mode==='conquer'?'Conquer ':'Attack ')+names[o.targetSite];}if(!troops.length)o.status='No troops remaining'}
 }
 function controlledLeader(s){return s.npcs.filter(n=>n.commandedByPlayer&&!n.dead&&n.hp>0)}
 function getOrders(s){return state(s).orders}
 root.MurimCamp={init,layout,targetCamp,damageFlag,damageTent,plant,burn,captureLeader,order,tick,controlledLeader,getOrders};
})(typeof window==='undefined'?globalThis:window);
