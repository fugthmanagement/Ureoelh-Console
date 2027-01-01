// CARDINAL: the city director. State -> District -> Street (city-goap) -> Agent. Shared events, records, residents, police budget.
import {G,person,panel,say,save} from './city3d.js?v=325';
import {agent} from './goap.js?v=1';
import {POP,DISTRICTS as DIST} from './city-population.js?v=325';
export {POP};
const S=()=>{const c=G.s.card||={};c.grudge||={};c.log||=[];c.fines||=[];return c};
const log=t=>{const l=S().log;l.unshift(t);l.length=Math.min(l.length,12)};
/* ---------- shared event network ---------- */
const listeners={},systemFeed=(()=>{try{return new BroadcastChannel('ureoelh-systems')}catch{return null}})();
// The synchronous event bus retains original simulation references for its
// listeners. Only the cross-console BroadcastChannel needs a plain snapshot.
// Serializing a live car used to traverse its driver, route, signal claims and
// cyclic crash/parking records, causing collision-time stalls and lost events.
const plain=d=>{const seen=new WeakSet();try{return JSON.parse(JSON.stringify(d,(k,v)=>{
 if(k==='g'||k==='mesh'||k==='scene'||k==='camera')return undefined;
 if(v?.isVector3)return{x:v.x,y:v.y,z:v.z};if(v?.isObject3D)return undefined;
 if(v?.g?.isObject3D){const p=v.g.position;return{...('trafficId' in v?{trafficId:v.trafficId,kind:v.kind?.name,driverId:v.driverRecord?.id,registeredOwnerId:v.registeredOwnerId,speed:v.v??v.roll,waitReason:v.trafficWaitReason}:{rid:v.rid,name:v.name,goal:v.goal,role:v.record?.role}),hp:v.hp,dead:!!v.dead,down:v.down,damageSource:v.damageSource,position:{x:p.x,y:p.y,z:p.z}}}
 if(v&&typeof v==='object'){if(seen.has(v))return undefined;seen.add(v)}return v
 }))}catch{return{summary:String(d?.why||d?.event||'City event')}}};
G.events={on:(k,f)=>(listeners[k]||=[]).push(f),emit:(k,d={})=>{for(const f of listeners[k]||[])f(d);systemFeed?.postMessage({type:'cardinal',game:'Maverick City',event:k,t:Date.now(),data:plain(d)})}};
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,district=()=>{const p=me();return G.police?.jurisdictionAt?.(p)?.precinct||(p.x<-220?(p.z<-22?'Maple Heights':'Foundry Quarter'):p.x<-154?'Westwood':p.x>166?(p.z<-10?'Projects':'Suburbs'):p.z<-66?'Yards':p.x>66?'Strip':p.x<-66?'Westgate':'Downtown')};
/* ---------- State level: finite police ---------- */
const U=G.units={officers:50,cruisers:11,out:[]};let tick=0,revengeT=0;
/* ---------- District level: each district keeps its own security with its own goals ---------- */
const districts=DIST.map(name=>{const d={name,heat:0,patrols:name==='Downtown'?3:1};d.brain=agent(d,{facts:{quiet:true,covered:true},goals:[{priority:2,want:{quiet:true},when:a=>!a.facts.quiet},{priority:1,want:{covered:true},when:a=>!a.facts.covered}],
 actions:[{name:'reinforce',pre:{},eff:{quiet:true},run:()=>{if(U.officers>10){d.patrols=Math.min(5,d.patrols+1)}d.heat=Math.max(0,d.heat-2);return d.heat<2}},{name:'standDown',pre:{},eff:{covered:true},run:()=>{d.patrols=Math.max(1,d.patrols-1);return true}}]});return d});
G.events.on('crime',({stars})=>{const d=districts.find(d=>d.name===district())||districts[0];d.heat+=stars||0;d.brain.facts.quiet=false;log(`${d.name}: ${stars>1?'serious':'minor'} offence reported`)});
const crime=G.crime;G.crime=(stars,why,...rest)=>{crime?.(stars,why,...rest);G.events.emit('crime',{stars,why})};
/* ---------- people remember: hurt someone and their family holds it against you ---------- */
G.events.on('hurt',n=>{const r=POP[n.rid],g=S().grudge;if(!r)return;const player=n.damageSource==='player';G.population?.remember(r.id,player?'hurt-by-player':'hurt-in-city',player?-18:0);if(player){g[r.family]=(g[r.family]||0)+1;log(`${r.name} (${r.job}) was hurt. The ${r.name.split(' ')[1]} family will remember.`)}else log(`${r.name} was injured during city activity.`);if(U.officers>0&&n.officer){U.officers--;U.out.push(90)}save()});
function revenge(){const g=S().grudge,p=me();if(G.car||G.ride)return;const f=Object.keys(g).find(k=>g[k]>=2);if(f===undefined)return;
 const n=(G.people||[]).find(n=>POP[n.rid]?.family===+f&&!n.down&&!n.angry&&n.g.position.distanceTo(p)<35);if(!n)return;g[f]=0;G.population?.remember(n.rid,'family-conflict',-8);say(n.name+': "I heard what happened to my family."',3)}
G.events.on('resident-interaction',e=>{for(const id of e.actors||[])if(POP[id])G.population?.remember(id,e.kind||'conversation')});
G.events.on('traffic-incident',e=>{if(e.playerResponsible)return;const id=e.driverId,m=POP[id]&&G.population?.memory(id);if(!m)return;m.trafficIncidents=(m.trafficIncidents||0)+1;G.population.remember(id,e.kind||'traffic event');});
/* ---------- the law: a petty offence gets a ticket or a court date, not a shootout ---------- */

function records(){const c=S(),playerCases=(G.court?.cases||c.fines).filter(f=>(f.actorId??'player')==='player'),due=playerCases.filter(f=>!f.paid).reduce((a,f)=>a+(f.amt||0),0),d=district();
 panel('📋 City records',`${d} · officers ${U.officers}/50 · your fines owed $${due} · population ${POP.length}`,[
  ['Your citations and court dates',()=>{if(G.court?.openPhone)G.court.openPhone();else say('Court docket is unavailable right now.')}],
  ['Police departments & precincts',()=>panel('County jurisdictions',(G.police?.departments||[]).map(d=>d.name+' · '+d.precincts.join(', ')).join(' • '),[['Current precinct',()=>say(G.police?.jurisdictionAt(me()).name+' · '+G.police?.jurisdictionAt(me()).precinct)],['Back',records]])],
  ['Arrest record',()=>panel('Arrest history',(G.s.arrests||[]).slice(-12).reverse().map(a=>a.type+' · '+a.charge+' · '+a.precinct).join(' • ')||'No arrests recorded.',[['Back',records]])],
  ['Police dispatch',()=>panel('Cardinal dispatch',((G.dispatch?.missions||[]).slice(-12).reverse().map(m=>'#'+m.id+' '+m.charge+' · '+(m.precinct||'City')+' · '+m.state+(m.outcome?' · '+m.outcome:'')+((m.unitId||m.lastUnitId)?' · '+(m.unitId||m.lastUnitId):'')).join(' • '))||'No calls.',[['Close',()=>{}]])],
  ['Recent events',()=>panel('Recent events',c.log.join(' • ')||'Quiet so far.',[['Close',()=>{}]])],
  ['Who lives here',()=>{const l=POP.filter(r=>r.district===d&&r.role==='civilian').slice(0,8);panel(d+' residents',l.map(r=>`${r.name}, ${r.job}, $${r.cash}`).join(' • '),[['Close',()=>{}]])}],['Close',()=>{}]])}
G.records=records;
G.hooks.push(dt=>{if(!G.playing)return;const c=S();
 (G.people||[]).forEach(n=>{if(n.rid===undefined)G.population?.bind(n);if(n.rid===undefined)return;if(n.down>0&&!n.noted){n.noted=true;G.events.emit('hurt',n)}else if(!(n.down>0))n.noted=false});
 for(const o of G.police?.squad||[])if(o.down>0&&!o.noted){o.noted=true;U.officers=Math.max(0,U.officers-1);U.out.push(90)}else if(!(o.down>0))o.noted=false;
 for(let i=U.out.length;i--;)if((U.out[i]-=dt)<=0){U.out.splice(i,1);U.officers=Math.min(50,U.officers+1)}
 U.cruisers=Math.max(1,Math.min(9,Math.ceil(U.officers/4)));
 if((tick-=dt)<0){tick=4;for(const d of districts){d.heat=Math.max(0,d.heat-.3);if(d.heat<1&&d.patrols>1)d.brain.facts.covered=false;d.brain.update(4)}}
 if((revengeT-=dt)<0){revengeT=45;revenge()}});

/* ---------- Genesis actor bridge + live Cardinal telemetry ---------- */
const genesisTools=globalThis.Genesis?.tools,genesisWorld=genesisTools?.init(G.genesisState||(G.genesisState={}));let feedClock=0;const knownGenesis=new Set();
G.hooks.push(dt=>{if(!G.playing)return;if((feedClock-=dt)>0)return;feedClock=3;const byId=new Map((G.people||[]).map(n=>[n.rid,n]));const actors=POP.map(r=>{const g=G.population?.active.get(r.id),n=byId.get(r.id),id=String(r.id);if(genesisTools&&!knownGenesis.has(id)){try{genesisTools.run('entity.ensure',genesisWorld,{id,name:r.name,traits:{persona:r.role,job:r.job}});knownGenesis.add(id)}catch{}}return{id,name:r.name,kind:'human',role:r.role,district:r.district,hp:n?.down?0:n?.hp??100,max:100,alive:!n?.down,active:!!g,brain:'Genesis / Cardinal',goal:n?.goal||'offscreen-routine',decision:n?.brainEngine||'GOAP'}});const D=globalThis.UreoelhDiagnostics;if(D){const active=actors.filter(a=>a.active),brainActors=[...byId.values()].filter(n=>n.brainEngine==='GOAP'||n.brainEngine==='Q-learning');const memories=Object.values(G.s.population||{});D.publish('citybreakout','genesis',{agents:actors.length,active:active.length,down:active.filter(a=>!a.alive).length,registered:knownGenesis.size});D.publish('citybreakout','goap',{agents:brainActors.filter(n=>n.brainEngine==='GOAP').length,active:districts.filter(d=>d.brain.doing!=='idle').length});D.publish('citybreakout','qlearning',{agents:brainActors.filter(n=>n.brainEngine==='Q-learning').length,...D.summarizeQ(memories.map(m=>m.q))});D.publishBrains?.('citybreakout',brainActors.map(n=>({id:n.rid,goal:n.goal,engine:n.brainEngine,taskPhase:G.residentAI?.getTask(n.rid)?.phase,taskOutcome:G.residentAI?.getTask(n.rid)?.outcome,...(G.s.population?.[n.rid]?.q?{q:D.summarizeQ([G.s.population[n.rid].q])}:{})})));}systemFeed?.postMessage({type:'genesis',game:'Maverick City',actors,stats:{residents:actors.length,active:actors.filter(a=>a.active).length,down:actors.filter(a=>!a.alive).length,officers:50,civilians:POP.filter(r=>r.role==='civilian').length}})});
