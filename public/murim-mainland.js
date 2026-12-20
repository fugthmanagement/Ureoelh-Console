/* Mainland lore and roster: New Empire, Dark Mother remnants, Imperial-Murim alliance and sealed clan records. */
(function(root){
 const DATA=[
  {id:'new-empire',name:'The New Empire',kind:'Imperial dynasty',status:'Expanding',known:true,home:'Central Plains',leader:'The Jade Throne',lore:'A new imperial house rose after the peninsula wars. It seeks to bind the Central Plains under one court, but its generals still negotiate with the Murim schools.',stance:'Cautious; values order and tribute.',relations:[42,38,48,35,44]},
  {id:'dark-mother-remnants',name:'Dark Mother Remnants',kind:'Exiled cult coalition',status:'Hostile',known:true,home:'Peninsula ruins',leader:'The Veiled Matriarchs',lore:'Survivors of the Dark Heavenly Mother movement withdrew into ruined fortresses and hidden valleys. They preserve forbidden rites and contest the New Empire’s claim to the peninsula.',stance:'Hostile to imperial expansion and rival sects.',relations:[8,12,5,18,10]},
  {id:'imperial-murim-alliance',name:'Imperial–Murim Alliance',kind:'Treaty coalition',status:'Uneasy alliance',known:true,home:'Central Plains border',leader:'The Concord Council',lore:'Imperial officers and recognized Murim sects formed a practical alliance after the peninsula conflict. Their cooperation is real, but individual clans still pursue private rivalries.',stance:'Diplomatic; protects trade routes and recognized schools.',relations:[72,68,75,64,70]},
  {id:'sealed-clans',name:'Uncatalogued Clans · ###',kind:'Classified houses',status:'Unknown',known:false,home:'Unmapped territories',leader:'Unknown',lore:'Records are sealed. Names, locations, and allegiances remain unconfirmed until scouts, envoys, or captured commanders reveal them.',stance:'Unknown.',relations:[50,50,50,50,50]}
 ];
 function init(s){
  const m=s.mainland||(s.mainland={version:1,known:['new-empire','dark-mother-remnants','imperial-murim-alliance'],history:[],relations:{}});
  m.known=m.known||['new-empire','dark-mother-remnants','imperial-murim-alliance'];m.relations=m.relations||{};
  for(const f of DATA){m.relations[f.id]=m.relations[f.id]||f.relations.slice()}
  const inv=s.npcs.filter(n=>n.kind==='invader').sort((a,b)=>a.id-b.id);
  for(let i=0;i<inv.length;i++){const n=inv[i],f=DATA[i<11?0:i<22?1:2];n.factionId=n.factionId||f.id;n.factionName=n.factionName||f.name;n.leaderLoyalty=n.leaderLoyalty??(42+(n.id%7)*8);n.factionLoyalty=n.factionLoyalty??(48+(n.id%6)*7);if(n.genesis?.occupation==='Captain'){n.profession='Captain';n.rank='Faction Captain';n.lord=true;n.commandFactionId=n.factionId}}
  return m
 }
 function roster(s){const m=init(s);return DATA.map(f=>({...f,known:m.known.includes(f.id),relations:m.relations[f.id]||f.relations}))}
 function relation(s,id,site){const f=roster(s).find(x=>x.id===id);return f?.relations?.[site]??50}
 function discover(s,id,source='scouting'){const m=init(s),f=DATA.find(x=>x.id===id);if(!f)return false;if(!m.known.includes(id))m.known.push(id);m.history.unshift({day:s.day||1,message:'Faction record uncovered: '+f.name+' · '+source});m.history=m.history.slice(0,50);return true}
 function between(s,from,to){init(s);if(from===to)return 100;const table={'new-empire':{'dark-mother-remnants':8,'imperial-murim-alliance':62},'dark-mother-remnants':{'new-empire':5,'imperial-murim-alliance':12},'imperial-murim-alliance':{'new-empire':68,'dark-mother-remnants':7}};return table[from]?.[to]??50}function conquer(s,id){const m=init(s),f=DATA.find(x=>x.id===id);if(!f)return false;m.conquered=m.conquered||[];if(!m.conquered.includes(id))m.conquered.push(id);m.history.unshift({day:s.day||1,message:f.name+' was subjugated by a captured commander'});return true}
 function setRelation(s,id,site,value){const m=init(s);if(!m.relations[id])return false;m.relations[id][site]=Math.max(0,Math.min(100,value));return true}
 root.MurimMainland={data:DATA,init,roster,relation,between,conquer,discover,setRelation};
})(typeof window==='undefined'?globalThis:window);
