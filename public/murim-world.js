/* Living island: Ash survivors, lords, guards, local sects, relationships, sect ranks, lord jobs, fighting styles. */
(function(root){const C=()=>root.MurimCore;
const SURVIVORS=[['Lin Mei','Healer'],['Old Han','Blacksmith'],['Tao Ren','Scout'],['Su Yin','Scholar']];
const SECTS=[null,['Reed Martial Guard','Ferry Merchants','Marsh Medicine Hall'],['Jade Sword Court','Herb Alchemists','Stonecutters Guild'],['North Watch Banner','Hunters Lodge','Iron Forge Hall'],['Harbor Fists','Salt Traders','Tide Healers']];
const RANKS=['Outer Disciple','Inner Disciple','Elder','Protector'];
const STYLES=[[/Tang|Poison|Black Water/,'Hidden Needle Poison','poison',.8],[/Wudang|Mount Hua|Namgung|Sword/,'Flowing Sword','sword',1.25],[/Shaolin|Fist|Zhuge/,'Iron Body Palm','stagger',1],[/Blade|Cult|Hao/,'Blood Blade','drain',1.1],[/Beggar/,'Dog-Beating Staff','knock',1]];
const style=n=>{const x=STYLES.find(([r])=>r.test((n.clan||'')+' '+(n.localSect||'')));return x?{name:x[1],kind:x[2],power:x[3]}:{name:'Plain forms',kind:'plain',power:1}};
const village=n=>n.homeSite??Math.min(4,Math.floor(n.id/7));
function tie(s,a,b,type){if(a&&b&&a!==b)s.web.push([a.id,b.id,type])}
function init(s){if(s.living)return s.living;const L=s.living={job:null,jobsDone:0,found:false};s.web=[];const locals=s.npcs.filter(n=>n.kind==='local'&&!n.spawnCorpse&&!n.dead);
const ash=locals.filter(n=>village(n)===0&&!n.companion&&!s.followers.includes(n.id));ash.forEach((n,i)=>{if(i<SURVIVORS.length){const [name,role]=SURVIVORS[i];Object.assign(n,{name,profession:role,survivor:true,arrived:true})}else n.arrived=false});const sur=ash.slice(0,4);tie(s,sur[0],sur[1],'family');tie(s,sur[1],sur[2],'master');tie(s,sur[2],sur[3],'friend');
let id=Math.max(0,...s.npcs.map(n=>n.id))+1;const lords=[];for(let v=1;v<5;v++){const people=locals.filter(n=>village(n)===v);if(!people.length)continue;const lord=people[0];lord.lord=true;lord.profession='City Lord';lords.push(lord);people.forEach((n,i)=>{n.localSect=SECTS[v][i%3];if(i){tie(s,lord,n,i===1?'family':'commands');tie(s,people[i-1],n,i%2?'rival':'friend')}});const base=people[people.length-1];for(let g=0;g<2;g++){const guard=JSON.parse(JSON.stringify(base));Object.assign(guard,{id:id++,name:'Guard '+['Wen','Bao','Kai','Shen','Rui','Fang','Jun','Lei'][(v-1)*2+g],profession:'City Guard',guard:true,lord:false,x:base.x+3+g*3,z:base.z+3,localSect:SECTS[v][0],realm:Math.max(1,base.realm||0)});s.npcs.push(guard);tie(s,lord,guard,'commands')}}
lords.forEach((l,i)=>{tie(s,l,lords[i+1],'ally');tie(s,l,sur[i],'old friend')});return L}
/* "knows X, who is tied to Y" */
function ties(s,n){const of=id=>(s.web||[]).filter(e=>e[0]===id||e[1]===id).map(e=>({other:s.npcs.find(q=>q.id===(e[0]===id?e[1]:e[0])),type:e[2]})).filter(x=>x.other);const first=of(n.id)[0];if(!first)return '';const second=of(first.other.id).find(x=>x.other.id!==n.id);root.MurimIntel?.reveal(s,first.other);if(second)root.MurimIntel?.reveal(s,second.other);return ' Ties: '+first.type+' of '+first.other.name+(second?', who is '+second.type+' with '+second.other.name:'')+'.'}
const goods=s=>s.herbs+s.wood+s.stones,slain=s=>s.npcs.filter(n=>n.kind==='invader'&&(n.dead||n.interrogated)).map(n=>n.id);
/* City Lord jobs alternate between supplies and catching mainlanders (beaten or interrogated). */
function takeJob(s){const L=init(s);if(L.job)return L.job;L.job=L.jobsDone%2?{type:'scout',goal:2,have:0,seen:slain(s),title:'Capture or defeat 2 mainland scouts'}:{type:'supply',goal:4,have:0,last:goods(s),title:'Bring 4 herbs, wood or stones'};return L.job}
function talk(s,n){init(s);let out=ties(s,n);if(n.lord&&!s.living.job)out+=' City Lord '+n.name+' asks: '+takeJob(s).title+'.';return out}
function tick(s){const L=init(s),out=[];const sur=s.npcs.filter(n=>n.survivor);if(!L.found&&sur.length&&sur.every(n=>s.intel?.known[n.id])){L.found=true;s.reputation+=20;s.silver+=60;out.push('All Ash survivors found. They will help rebuild.')}
const j=L.job;if(j){if(j.type==='supply'){const g=goods(s);if(g>j.last)j.have+=g-j.last;j.last=g}else for(const id of slain(s))if(!j.seen.includes(id)){j.seen.push(id);j.have++}if(j.have>=j.goal){L.job=null;L.jobsDone++;s.silver+=50;s.xp+=25;s.reputation+=8;out.push('City Lord job complete · +50 silver')}}
for(const n of s.npcs){if(n.poison>0){n.poison-=1;n.hp=Math.max(1,n.hp-2)}const post=n.hold||(n.guard?n.post||(n.post={x:n.x,z:n.z}):null);if(post&&n.genesis&&n.genesis.target==null&&!(n.genesis.threat>0)&&C().living(n)){n.genesis.dest={x:post.x,z:post.z};n.genesis.goal=n.hold?'Holding position':'Guarding the town'}}
if(s.poison>0){s.poison-=1;s.hp=Math.max(1,s.hp-2)}return out}
/* Each faction's blows behave differently, for NPCs against each other and against the player. */
function blow(s,n,q,damage){const st=style(n);if(st.kind==='poison')q.poison=5;if(st.kind==='stagger'&&q.genesis)q.genesis.stagger=.6;if(st.kind==='drain')n.hp=Math.min(n.maxHp,n.hp+damage*.3);if(st.kind==='knock'){const d=Math.hypot(q.x-n.x,q.z-n.z)||1;q.x+=(q.x-n.x)/d*1.5;q.z+=(q.z-n.z)/d*1.5}return damage*st.power*(1+(n.realm||0)*.05)}
/* Sword Qi: with a weapon drawn and aura on, a hit spends Qi for damage that grows with rank. */
function qiEdge(s){if(!s.auraOn||s.weapon==='Unarmed'||s.qi<3)return 1;s.qi-=3;s.slash=(s.slash||0)+1;return 1.2+s.realm*.08}
function promote(n){n.sectRank=RANKS[Math.min(RANKS.length-1,RANKS.indexOf(n.sectRank)+1)];return n.sectRank}
function hold(s,n){n.hold=n.hold?null:{x:s.x,z:s.z}}
root.MurimWorld={init,tick,talk,ties,takeJob,blow,qiEdge,style,promote,hold,RANKS}})(typeof window==='undefined'?globalThis:window);
