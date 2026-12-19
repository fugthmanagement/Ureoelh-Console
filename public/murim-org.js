/* Faction org trees (rank, superiors, bodyguards), family life (gender, couples, births, ageing) and offline catch-up. Pure logic. */
(function(root){const C=root.MurimCore,So=()=>root.MurimSociety;
const TITLES=['Leader','Elder','Captain','Senior','Disciple','Outer member'],CAP=4,GUARDS=[3,2,1],YEAR=60,ADULT=16;
const hash=str=>{let h=2166136261;for(const ch of String(str)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const power=n=>So()?So().npcPower(n):(n.realm||0)*20+(n.maxHp||100)*.08;
function build(s,key){let list,leader;if(key==='player'){if(!s.sect)return null;leader={id:'player',name:s.name,power:So()?So().playerPower(s):0,player:true};list=s.npcs.filter(n=>s.followers.includes(n.id)&&C.living(n)).map(n=>({id:n.id,name:n.name,power:power(n),npc:n}))}
 else{const g=s.npcs.filter(n=>C.living(n)&&String(n.school)===String(key)&&!(s.followers||[]).includes(n.id));if(!g.length)return null;g.sort((a,b)=>power(b)-power(a));const top=g[0];leader={id:top.id,name:top.name,power:power(top),npc:top};list=g.slice(1).map(n=>({id:n.id,name:n.name,power:power(n),npc:n}))}
 list.sort((a,b)=>b.power-a.power);leader.depth=0;leader.subs=[];leader.guards=[];const nodes=[leader],order=[leader];
 for(const m of list){m.subs=[];m.guards=[];const boss=order.find(o=>o.subs.length<CAP);m.boss=boss.id;m.depth=boss.depth+1;boss.subs.push(m);order.push(m);nodes.push(m)}
 for(const o of order){const k=GUARDS[o.depth];if(!k)continue;o.guards=o.subs.slice(0,k).map(x=>x.id)}
 for(const m of nodes)m.title=TITLES[Math.min(m.depth,TITLES.length-1)];return {leader,nodes,size:nodes.length}}
function apply(s,tree){if(!tree)return;const by={};for(const n of tree.nodes)by[n.id]=n;for(const n of tree.nodes){if(!n.npc)continue;n.npc.rankTitle=n.title;n.npc.guardOf=null}for(const n of tree.nodes)for(const gid of n.guards){const g=by[gid];if(g&&g.npc)g.npc.guardOf=n.id}}
function guardMove(s,dt){for(const n of s.npcs){if(!n.guardOf||!C.living(n)||n.hostile)continue;const boss=n.guardOf==='player'?s:s.npcs.find(q=>q.id===n.guardOf);if(!boss||(boss.hp!==undefined&&boss.hp<=0))continue;if(n.genesis&&(n.genesis.target||n.genesis.windup>0))continue;const d=C.dist(n,boss);if(d>5&&d<90){const k=Math.min(1,3.2*dt/d);n.x+=(boss.x-n.x)*k;n.z+=(boss.z-n.z)*k}}}
function rebuild(s){const o=s.org=s.org||{t:0,trees:{}};o.trees.player=build(s,'player');apply(s,o.trees.player);return o}
function describe(s,key,max=24){const t=key==='player'?(s.org&&s.org.trees.player)||build(s,'player'):build(s,key);if(!t)return [];const out=[];const walk=(n,d)=>{if(out.length>=max)return;out.push('  '.repeat(d)+(d?'└ ':'')+n.name+' · '+n.title+(n.guards.length?' · 🛡'+n.guards.length:''));for(const x of n.subs)walk(x,d+1)};walk(t.leader,0);if(t.size>max)out.push('… +'+(t.size-max)+' more');return out}
function stance(s){const fr=s.factionRelations||{},out=[];for(const k of Object.keys(fr))out.push({school:k,v:fr[k],label:fr[k]>=30?'Allied':fr[k]<=-30?'Hostile':'Neutral'});return out}
/* ---- family ---- */
const NAMES_M=['Wen','Jun','Bo','Hao','Lei','Tian'],NAMES_F=['Mei','Lan','Xia','Yue','Ning','Rui'];
const years=(s,n)=>((n.genesis&&n.genesis.age)??20)+Math.max(0,Math.floor(((s.day||1)-(n.bornDay||1))/YEAR))*(n.bornDay?1:0)+(n.bornDay?0:Math.floor((s.day||1)/YEAR));
function tag(s,n){if(!n.gender)n.gender=hash(n.id)%2?'F':'M';if(n.genesis&&n.genesis.age==null)n.genesis.age=18+hash('a'+n.id)%32;return n}
function livingNatives(s){return s.npcs.filter(n=>C.living(n)&&n.native&&n.kind==='local')}
function daily(s){const f=s.family=s.family||{births:0,couples:0,lastDay:s.day||1,log:[]},pop=livingNatives(s);pop.forEach(n=>tag(s,n));
 for(const n of pop){if(n.child&&years(s,n)>=ADULT){n.child=false;n.maxHp=Math.max(n.maxHp,90);n.hp=Math.min(n.maxHp,n.hp+30)}}
 if(pop.length>=140)return;
 const women=pop.filter(n=>n.gender==='F'&&!n.child&&!n.spouse&&!n.pregnantUntil&&years(s,n)<48),men=pop.filter(n=>n.gender==='M'&&!n.child&&!n.spouse);
 for(const w of women){const m=men.find(m=>!m.spouse&&m.genesis&&w.genesis&&m.genesis.home===w.genesis.home);if(m&&hash(w.id+':'+s.day)%100<9){w.spouse=m.id;m.spouse=w.id;f.couples++;w.pregnantUntil=(s.day||1)+9;f.log.unshift('Day '+s.day+' · '+w.name+' and '+m.name+' wed')}}
 for(const w of pop){if(w.pregnantUntil&&(s.day||1)>=w.pregnantUntil){w.pregnantUntil=0;const id=Math.max(0,...s.npcs.map(n=>n.id))+1,g=hash(id)%2?'F':'M',nm=(g==='F'?NAMES_F:NAMES_M)[hash(id+'n')%6]+' '+(w.name.split(' ').pop());const hp=40;s.npcs.push({id,name:nm,kind:'local',native:true,child:true,gender:g,bornDay:s.day||1,mother:w.id,father:w.spouse,region:w.region,x:w.x+1,z:w.z+1,hp,maxHp:hp,realm:0,school:w.school,arrived:true,active:true,dead:0,loyalty:50,profession:'Child',rank:'Child',xp:0,relationship:10,genesis:{age:0,family:w.genesis&&w.genesis.family||'Village family',occupation:'Child',personality:'Curious',hunger:0,silver:0,food:1,qi:5,goal:'Rest',memory:[],kills:0,team:null,target:null,threat:0,windup:0,cool:0,home:w.genesis&&w.genesis.home}});f.births++;f.log.unshift('Day '+s.day+' · '+nm+' was born to '+w.name);if(root.MurimCore&&C.log)C.log(s,nm+' was born in the village')}}
 f.log.length=Math.min(f.log.length,20)}
let lastDay=null;
function tick(s,dt){const o=rebuild0(s);if(!o.tagged){o.tagged=1;livingNatives(s).forEach(n=>tag(s,n))}o.t+=dt;if(o.t>=6){o.t=0;rebuild(s)}guardMove(s,dt);const d=Math.floor(s.day||1);if(lastDay===null)lastDay=d;if(d>lastDay){const n=Math.min(5,d-lastDay);for(let i=0;i<n;i++)daily(s);lastDay=d}}
function rebuild0(s){return s.org=s.org||{t:99,trees:{}}}
/* offline: world keeps moving while the game is closed (capped) */
function catchUp(s,now=Date.now()){const last=s.lastSeen;s.lastSeen=now;if(!last)return null;const sec=Math.max(0,Math.min(60*60*6,(now-last)/1000));if(sec<120)return null;const days=Math.min(60,Math.floor(sec/120));s.day=(s.day||1)+days;for(let i=0;i<Math.min(days,12);i++)daily(s);let news=0;if(root.MurimWar&&s.war){for(let i=0;i<Math.min(60,Math.ceil(sec/20));i++){try{root.MurimWar.tick(s,5)}catch{break}news++}}lastDay=Math.floor(s.day);if(C.log)C.log(s,'Time passed while you were away: '+days+' day(s)');return {days,sec}}
const calendar=s=>{const d=Math.floor(s.day||1),y=Math.floor((d-1)/YEAR)+1,doy=(d-1)%YEAR+1,season=['Spring','Summer','Autumn','Winter'][Math.floor((doy-1)/(YEAR/4))];const h=Math.floor(((s.time||0)/120)*24);return 'Year '+y+' · '+season+' day '+((doy-1)%(YEAR/4)+1)+' · '+String(h).padStart(2,'0')+':00'};
root.MurimOrg={TITLES,build,apply,rebuild,describe,stance,tick,daily,catchUp,tag,calendar,years,guardMove}})(window);
