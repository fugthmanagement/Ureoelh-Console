// Small GOAP planner for QI Cube. Pure logic: facts in, list of action ids out. qicube-world.js runs them.
const A=(id,cost,pre,eff)=>({id,cost,pre,eff});
export const ACTIONS={
 bandit:[A('yield',.5,{canYield:true},{safe:true}),A('flee',1,{broken:true},{escaped:true,safe:true}),A('retreat',1,{shaken:true},{safe:true}),
  A('alarm',1,{lookout:true,warned:false},{warned:true}),A('fight',1,{warned:true,hasFoe:true},{foeDown:true}),A('draw',.5,{lookout:false},{warned:true}),
  A('march',2,{suppliesLow:true},{atTarget:true}),A('plunder',1,{atTarget:true},{supplied:true}),
  A('watch',1,{lookout:true},{duty:true}),A('patrol',1,{patroller:true},{duty:true}),A('command',1,{captain:true},{duty:true}),A('camp',2,{},{duty:true})],
 village:[A('hide',1,{child:true},{safe:true}),A('shelter',2,{child:false},{safe:true}),A('warn',1,{scout:true},{warned:true}),
  A('rally',1,{fighter:true},{ready:true}),A('fight',1,{ready:true,hasFoe:true},{defended:true}),A('hold',2,{ready:true,hasFoe:false},{defended:true}),A('daily',3,{},{duty:true})],
 mainland:[A('yield',.5,{canYield:true},{safe:true}),A('fight',1,{hasFoe:true},{foeDown:true}),A('march',1,{},{atTarget:true}),A('sack',1,{atTarget:true},{taken:true})]};
const ok=(s,c)=>Object.keys(c).every(k=>!!s[k]===c[k]);
let decisions=0,plans=0,steps=0,failed=0,diagAt=0;
function observe(path,success){decisions++;if(success){plans++;steps+=path.length}else failed++;const now=Date.now(),bus=globalThis.UreoelhDiagnostics;if(bus&&now-diagAt>=1000){diagAt=now;bus.publish('qicube','goap',{decisions,plans,steps,failed})}return path}
export function plan(facts,goal,actions){
 const open=[{s:facts,p:[],c:0}],seen=new Set();
 while(open.length){open.sort((a,b)=>a.c-b.c);const n=open.shift();if(ok(n.s,goal))return observe(n.p,true);const key=JSON.stringify(n.s);if(seen.has(key)||n.p.length>3)continue;seen.add(key);
  for(const a of actions)if(ok(n.s,a.pre))open.push({s:{...n.s,...a.eff},p:[...n.p,a.id],c:n.c+a.cost})}
 return observe([],false)}
export function goalFor(side,f){
 if(side==='village')return f.alert>1&&!f.fighter?{safe:true}:f.alert&&f.scout?{warned:true}:f.alert&&f.fighter?{defended:true}:{duty:true};
 if(f.canYield)return{safe:true};
 if(side==='mainland')return f.hasFoe?{foeDown:true}:{taken:true};
 if(f.broken)return{escaped:true};if(f.shaken)return{safe:true};if(f.hasFoe)return{foeDown:true};if(f.suppliesLow&&f.bold)return{supplied:true};return{duty:true}}
