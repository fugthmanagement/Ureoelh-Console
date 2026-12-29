// CARDINAL: the city director. State -> District -> Street (city-goap) -> Agent. Shared events, records, residents, police budget.
import {G,person,panel,say,save} from './city3d.js?v=18';
import {agent} from './goap.js?v=1';
/* ---------- 700 residents with stable IDs, built from a seed; only what changes is saved ---------- */
const rng=n=>{let x=Math.sin(n*9301+49297)*233280;return x-Math.floor(x)},of=(a,n)=>a[Math.floor(rng(n)*a.length)];
const FIRST=['Dre','Tasha','Marcus','Keisha','Luis','Nia','Jamal','Rosa','Tone','Mia','Andre','Kiana','Ray','Lena','Devon','Sky','Carlos','Imani','Trey','Vee','Omar','Jade','Cedric','Nina','Black','Yara'],LAST=['Carter','Brooks','Nguyen','Reyes','Banks','Hayes','Pope','Cole','Santos','Price','Ward','Ellis','Moss','Grant','Fuller','Diaz','Boone','Harper'],DIST=['Projects','Downtown','Yards','Suburbs','Strip','Westgate'];
export const POP=[...Array(700)].map((_,i)=>{const role=i<100?'named':i<500?'resident':i<600?'service':'police';return{id:i,role,name:`${of(FIRST,i+1)} ${of(LAST,i+801)}`,district:of(DIST,i+1601),family:Math.floor(i/4),cash:Math.floor(rng(i+2400)**3*900)+5,job:role==='police'?'officer':role==='service'?of(['medic','mechanic','driver','clerk'],i+3):of(['cook','dealer','student','barber','warehouse','unemployed','guard','hustler'],i+4)}});
const S=()=>{const c=G.s.card||={};c.grudge||={};c.log||=[];c.fines||=[];return c};
const log=t=>{const l=S().log;l.unshift(t);l.length=Math.min(l.length,12)};
/* ---------- shared event network ---------- */
const listeners={},systemFeed=(()=>{try{return new BroadcastChannel('ureoelh-systems')}catch{return null}})();
const plain=d=>{try{return JSON.parse(JSON.stringify(d,(k,v)=>{if(k==='g'||k==='mesh'||k==='scene'||k==='camera')return undefined;if(v&&v.isVector3)return{x:v.x,y:v.y,z:v.z};if(v&&v.isObject3D)return undefined;return v}))}catch{return{summary:String(d?.why||d?.event||'City event')}}};
G.events={on:(k,f)=>(listeners[k]||=[]).push(f),emit:(k,d={})=>{for(const f of listeners[k]||[])f(d);systemFeed?.postMessage({type:'cardinal',game:'Maverick City',event:k,t:Date.now(),data:plain(d)})}};
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,district=()=>{const p=me();return p.x>166?(p.z<-10?'Projects':'Suburbs'):p.z<-66?'Yards':p.x>66?'Strip':p.x<-66?'Westgate':'Downtown'};
/* ---------- State level: finite police ---------- */
const U=G.units={officers:40,cruisers:9,out:[]};let tick=0,revengeT=0;
/* ---------- District level: each district keeps its own security with its own goals ---------- */
const districts=DIST.map(name=>{const d={name,heat:0,patrols:name==='Downtown'?3:1};d.brain=agent(d,{facts:{quiet:true,covered:true},goals:[{priority:2,want:{quiet:true},when:a=>!a.facts.quiet},{priority:1,want:{covered:true},when:a=>!a.facts.covered}],
 actions:[{name:'reinforce',pre:{},eff:{quiet:true},run:()=>{if(U.officers>10){d.patrols=Math.min(5,d.patrols+1)}d.heat=Math.max(0,d.heat-2);return d.heat<2}},{name:'standDown',pre:{},eff:{covered:true},run:()=>{d.patrols=Math.max(1,d.patrols-1);return true}}]});return d});
G.events.on('crime',({stars})=>{const d=districts.find(d=>d.name===district());d.heat+=stars;d.brain.facts.quiet=false;log(`${d.name}: ${stars>1?'serious':'minor'} offence reported`)});
const crime=G.crime;G.crime=(stars,why,...rest)=>{crime?.(stars,why,...rest);G.events.emit('crime',{stars,why})};
/* ---------- people remember: hurt someone and their family holds it against you ---------- */
G.events.on('hurt',n=>{const r=POP[n.rid],g=S().grudge;g[r.family]=(g[r.family]||0)+1;log(`${r.name} (${r.job}) was hurt. The ${r.name.split(' ')[1]} family will remember.`);if(U.officers>0&&n.officer){U.officers--;U.out.push(90)}save()});
function revenge(){const g=S().grudge,f=Object.keys(g).find(k=>g[k]>=2);if(f===undefined||G.car)return;const kin=POP[+f*4+1],p=me();g[f]=0;const n=(G.people||[]).find(n=>!n.down&&!n.angry&&n.g.position.distanceTo(p)<60);if(!n)return;n.rid=kin.id;n.name=kin.name;n.g.position.set(p.x+9,0,p.z+4);n.angry=true;n.brave=true;say(`${kin.name}: "You touched my family!"`,4)}
/* ---------- the law: a petty offence gets a ticket or a court date, not a shootout ---------- */
let ticketed=false;
function citation(){const c=S();ticketed=true;
 panel('Officer approaches','The officer walks over, asks you to stop, and takes out a citation pad.',[
  ['Wait and listen',()=>panel('Officer: "Here is the charge."','You are being cited for a minor public-order offence. This is a non-lethal stop; the officer explains the amount before you choose.',[
   ['Pay $50 now',()=>{if(G.s.cash<50)return say('Not enough cash. You can request a court date.');G.s.cash-=50;G.wanted=0;G.zone=null;log('Paid a $50 citation.');save();say('Citation paid. You are free to go.',4)}],
   ['Request court date — $75 due later',()=>{c.fines.push({amt:75,due:240,charge:'Public-order offence'});G.wanted=0;G.zone=null;log('Court date set: $75 due.');save();say('Court date recorded. Check Citations on your phone.',4)}],
   ['Decline and walk away',()=>{say('Officer: "You are refusing the citation. That may escalate."',4);G.crime(1,'Ignored a citation.')}]
  ])]
 ])}

function records(){const c=S(),due=c.fines.reduce((a,f)=>a+f.amt,0),d=district();
 panel('📋 City records',`${d} · officers ${U.officers}/40 · fines owed $${due} · population ${POP.length}`,[
  ...(due?[[`Pay fines $${due}`,()=>{if(G.s.cash<due)return say('Not enough cash.');G.s.cash-=due;c.fines=[];save();say('Fines cleared.')}]]:[]),
  ['Recent events',()=>panel('Recent events',c.log.join(' • ')||'Quiet so far.',[['Close',()=>{}]])],
  ['Who lives here',()=>{const l=POP.filter(r=>r.district===d&&r.role==='named').slice(0,8);panel(d+' residents',l.map(r=>`${r.name}, ${r.job}, $${r.cash}`).join(' • '),[['Close',()=>{}]])}],['Close',()=>{}]])}
G.records=records;
G.hooks.push(dt=>{if(!G.playing)return;const c=S();
 (G.people||[]).forEach((n,i)=>{n.rid??=i%500;if(n.name===undefined)n.name=POP[n.rid].name;if(n.down>0&&!n.noted){n.noted=true;G.events.emit('hurt',n)}else if(!(n.down>0))n.noted=false});
 for(const o of G.police?.squad||[])if(o.down>0&&!o.noted){o.noted=true;U.officers=Math.max(0,U.officers-1);U.out.push(90)}else if(!(o.down>0))o.noted=false;
 for(let i=U.out.length;i--;)if((U.out[i]-=dt)<=0){U.out.splice(i,1);U.officers=Math.min(40,U.officers+1)}
 U.cruisers=Math.max(1,Math.min(9,Math.ceil(U.officers/4)));
 for(const f of c.fines)if((f.due-=dt)<=0&&!f.warrant){f.warrant=true;log('Warrant: you missed a fine.');G.crime(2,'Warrant for a missed court date.')}
 if(!G.wanted)ticketed=false;else if(G.wanted===1&&!ticketed&&!G.car&&document.getElementById('panel').hidden&&(G.police?.squad||[]).some(o=>!o.down&&o.g.visible&&o.g.position.distanceTo(me())<4&&G.los(o.g.position,me())))citation();
 if((tick-=dt)<0){tick=4;for(const d of districts){d.heat=Math.max(0,d.heat-.3);if(d.heat<1&&d.patrols>1)d.brain.facts.covered=false;d.brain.update(4)}}
 if((revengeT-=dt)<0){revengeT=45;revenge()}});

/* ---------- Genesis actor bridge + live Cardinal telemetry ---------- */
const genesisTools=globalThis.Genesis?.tools,genesisWorld=genesisTools?.init(G.genesisState||(G.genesisState={}));let feedClock=0;
G.hooks.push(dt=>{if(!G.playing||!systemFeed)return;if((feedClock-=dt)>0)return;feedClock=2;const actors=(G.people||[]).map((n,i)=>{const id=String(n.rid??n.id??i);if(genesisTools){try{genesisTools.run('entity.ensure',genesisWorld,{id,name:n.name||id,traits:{persona:n.persona||'resident',job:n.job||'resident'}})}catch{}}return{id,kind:'human',hp:n.down?0:n.hp??100,max:100,alive:!n.down,brain:'Genesis / Cardinal',goal:n.angry?'confront':n.tx!==undefined?'daily-routine':'idle'}});systemFeed.postMessage({type:'genesis',game:'Maverick City',actors,stats:{residents:actors.length,active:actors.filter(a=>a.alive).length,down:actors.filter(a=>!a.alive).length,officers:U.officers}})});
