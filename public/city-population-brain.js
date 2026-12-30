import {plan} from './goap.js?v=1';
// Four shared subsystems: perception -> persistent memory -> GOAP / bounded learning -> action intent.
export function sense(actor,{hour=12,wet=false,near=false}={}){return {hour,wet,near,down:!!actor.down,angry:!!actor.angry,calling:!!actor.calling};}
export function recall(registry,actor){return registry.memory(actor.rid);}
export function choose(actor,identity,perception,memory,random=Math.random){
 if(perception.down)return {kind:'recover',engine:'GOAP'};
 if(perception.calling)return {kind:'report',engine:'GOAP'};
 if(perception.angry)return {kind:'respond',engine:'GOAP'};
 const h=perception.hour,shift=identity.shiftStart,end=identity.shiftEnd,onShift=shift<end?h>=shift&&h<end:h>=shift||h<end;
 const goal=identity.role==='police'&&onShift?'patrol':onShift?'work':h<6||h>=23?'home':perception.wet?'shelter':h<10?'errands':'social';
 const actions=['patrol','work','home','shelter','errands','social'].map(kind=>({name:kind,pre:{ready:true},eff:{at:kind},cost:1}));
 const planned=plan({ready:true,at:null},{at:goal},actions)?.[0]?.name||goal;
 // Occasional learning chooses only among harmless routine alternatives; daily and safety goals stay GOAP.
 if((planned==='social'||planned==='errands')&&random()<.12){const q=memory.q||={};const a=q.social||0,b=q.errands||0;return {kind:random()<.15?(random()<.5?'social':'errands'):(a>=b?'social':'errands'),engine:'Q-learning'};}
 return {kind:planned,engine:'GOAP'};
}
export function reward(memory,kind,value){const q=memory.q||={};q[kind]=(q[kind]||0)+.18*(Math.max(-1,Math.min(1,value))-(q[kind]||0));}
export function intent(actor,record,ctx,registry){const perception=sense(actor,ctx),memory=recall(registry,actor),decision=choose(actor,record,perception,memory);return {...decision,memory,perception};}

// Sidewalk graph: two curb lines per street, connected only across walkable segments.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function clearWalk(a,b,blocked,spacing=2){const n=Math.max(1,Math.ceil(gap(a,b)/spacing));for(let i=0;i<=n;i++){const t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.5))return false}return true}
export function pedestrianGraph(xs,zs,blocked){
 const curb=a=>[...new Set(a.flatMap(v=>[v-7,v+7]))].sort((x,y)=>x-y),X=curb(xs),Z=curb(zs),nodes=[],grid=[];
 for(let i=0;i<X.length;i++){grid[i]=[];for(let j=0;j<Z.length;j++){const p={x:X[i],z:Z[j],edges:[]};if(blocked(p.x,p.z,.5))continue;p.id=nodes.length;grid[i][j]=p;nodes.push(p)}}
 for(let i=0;i<X.length;i++)for(let j=0;j<Z.length;j++){const a=grid[i][j];if(!a)continue;for(const b of [grid[i+1]?.[j],grid[i]?.[j+1]])if(b&&clearWalk(a,b,blocked)){const cost=gap(a,b);a.edges.push([b,cost]);b.edges.push([a,cost])}}
 Object.defineProperty(nodes,'roadAxes',{value:{xs:[...xs],zs:[...zs]},enumerable:false});return nodes;
}
// A straight shortcut or anchor must not cut across a street between zebras.
// The generated sidewalk graph already uses the two curb paths at +/-7.
function crossingSafe(a,b,axes){if(!axes)return true;const dx=b.x-a.x,dz=b.z-a.z;
 const permitted=(u,v,primary,other)=>{const d=v-u;if(Math.abs(d)<.2)return true;for(const road of primary){const t=(road-u)/d;if(t<=.02||t>=.98)continue;const side=primary===axes.xs?a.z+dz*t:a.x+dx*t;if(!other.some(r=>Math.abs(r-side)<=9.3))return false}return true};
 return permitted(a.x,b.x,axes.xs,axes.zs)&&permitted(a.z,b.z,axes.zs,axes.xs)
}
export function sidewalkRoute(from,to,nodes,blocked){
 const start={x:from.x,z:from.z},end={x:to.x,z:to.z},axes=nodes.roadAxes;
 if(gap(start,end)<9&&crossingSafe(start,end,axes)&&clearWalk(start,end,blocked))return [end];
 const anchors=p=>nodes.filter(n=>Math.abs(n.x-p.x)<55&&Math.abs(n.z-p.z)<55).map(n=>({n,d:gap(p,n)})).filter(a=>a.d<55).sort((a,b)=>a.d-b.d).slice(0,24).filter(a=>crossingSafe(p,a.n,axes)&&clearWalk(p,a.n,blocked)).slice(0,4);
 const starts=anchors(start),ends=anchors(end);
 if(!starts.length||!ends.length)return crossingSafe(start,end,axes)&&clearWalk(start,end,blocked)?[end]:[];
 const terminals=new Map(ends.map(a=>[a.n.id,a.d])),open=[],costs=new Map(),parent=new Map();
 // Binary heap instead of sorting the entire frontier at each step: scales to outer districts.
 const push=v=>{let i=open.length;open.push(v);while(i>0){const p=(i-1)>>1;if(open[p].f<=v.f)break;open[i]=open[p];i=p;open[i]=v}};
 const pop=()=>{const a=open[0],v=open.pop();if(open.length){let i=0;open[0]=v;while(true){let l=i*2+1;if(l>=open.length)break;if(l+1<open.length&&open[l+1].f<open[l].f)l++;if(open[l].f>=v.f)break;open[i]=open[l];i=l;open[i]=v}}return a};
 for(const a of starts){costs.set(a.n.id,a.d);push({n:a.n,c:a.d,f:a.d+gap(a.n,end)})}
 let finish=null,finishCost=Infinity;
 while(open.length){const cur=pop();if(cur.c!==costs.get(cur.n.id))continue;if(cur.f>=finishCost)break;
  if(terminals.has(cur.n.id)){const total=cur.c+terminals.get(cur.n.id);if(total<finishCost){finish=cur.n;finishCost=total}}
  for(const [next,w] of cur.n.edges){const c=cur.c+w;if(c>=(costs.get(next.id)??Infinity))continue;costs.set(next.id,c);parent.set(next.id,cur.n);push({n:next,c,f:c+gap(next,end)})}
 }
 if(!finish)return [];
 const path=[];for(let p=finish;p;p=parent.get(p.id))path.unshift({x:p.x,z:p.z});path.push(end);
 return path.filter((p,i)=>gap(i?path[i-1]:start,p)>.35);
}
