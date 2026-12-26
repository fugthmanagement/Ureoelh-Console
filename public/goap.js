// Small reusable GOAP planner: any game can use it.
// action = {name, cost, pre:{fact:value}, eff:{fact:value}, run(agent, dt) -> true when finished}
export function plan(state,goal,actions,depth=6){const ok=(s,c)=>Object.entries(c).every(([k,v])=>s[k]===v),open=[{s:{...state},path:[],cost:0}],seen=new Set();
 while(open.length){open.sort((a,b)=>a.cost-b.cost);const n=open.shift();if(ok(n.s,goal))return n.path;const key=JSON.stringify(n.s);if(seen.has(key)||n.path.length>=depth)continue;seen.add(key);
  for(const a of actions)if(ok(n.s,a.pre||{}))open.push({s:{...n.s,...a.eff},path:[...n.path,a],cost:n.cost+(a.cost||1)})}return null}
export function agent(body,{facts,goals,actions}){let queue=[],goal=null;const self={body,facts:{...facts},get doing(){return queue[0]?.name||'idle'},
 update(dt){const top=goals.filter(g=>g.when(self)).sort((a,b)=>b.priority-a.priority)[0];if(!top)return;if(top!==goal||!queue.length){goal=top;queue=plan(self.facts,top.want,actions)||[]}
  const a=queue[0];if(!a)return;if(!Object.entries(a.pre||{}).every(([k,v])=>self.facts[k]===v)){queue=[];return}if(a.run(self,dt)){Object.assign(self.facts,a.eff);queue.shift()}}};return self}
