/* Intro montage, mainland sects/clans from murim-lore.json, and combo-flow combat. */
(function(root){let lore=null,combo=0,left=0,lastHp=0;const C=()=>root.MurimCore,el=id=>root.document?.getElementById(id);
const setLore=l=>lore=l;if(root.fetch)root.fetch('murim-lore.json').then(r=>r.json()).then(setLore).catch(()=>{});
const members=()=>lore?lore.alliances.flatMap(a=>a.members.map(m=>({clan:m,bloc:a.name}))):[];
/* Every mainlander belongs to a sect or clan; partners share a bloc and defend each other. */
function assign(s){const list=members();if(!list.length)return;for(const n of s.npcs){if(n.kind!=='invader'||n.clan)continue;const m=list[n.id%list.length];Object.assign(n,m);n.name=n.name+' · '+m.clan}}
function play(done){const box=el('story');if(!box||!lore){done();return}let i=0;const show=()=>{el('storyTitle').textContent=lore.intro[i][0];el('storyText').textContent=lore.intro[i][1];el('storyNext').textContent=i<lore.intro.length-1?'Next':'Awaken'};const end=()=>{box.hidden=true;done()};el('storyNext').onclick=()=>{if(++i<lore.intro.length)show();else end()};el('storySkip').onclick=end;box.hidden=false;show()}
/* Combo: chain hits without being hurt. At 5+, a weakened foe is finished in one blow. */
function add(){combo++;left=4;paint()}
function paint(){const e=el('combo');if(e){e.hidden=combo<2;e.textContent=combo+' HIT'+(combo>=5?' · EXECUTION READY':'')}}
function hit(s,n){if(combo>=5&&n.hp<n.maxHp*.35&&!n.boss){n.hp=1;combo=0;C().log(s,'Execution: '+n.name)}add()}
function tick(s,dt){if(s.hp<lastHp-.5){combo=0;paint()}lastHp=s.hp;if(combo&&(left-=dt)<=0){combo=0;paint()}assign(s)}
/* Strike flows to the nearest enemy, so you move between opponents. Returns the facing angle. */
function flow(s){const c=C();const n=s.npcs.filter(n=>c.living(n)&&(n.hostile||n.genesis?.threat>0)&&c.dist(s,n)<8).sort((a,b)=>(b.genesis?.windup>0)-(a.genesis?.windup>0)||c.dist(s,a)-c.dist(s,b))[0];if(!n)return null;const d=c.dist(s,n);if(d>2.2){s.x+=(n.x-s.x)*(d-2)/d;s.z+=(n.z-s.z)*(d-2)/d}return Math.atan2(n.x-s.x,n.z-s.z)}
root.MurimStory={play,assign,hit,tick,flow,parry:add,setLore,get combo(){return combo}}})(typeof window==='undefined'?globalThis:window);
