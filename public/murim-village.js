/* Village layout, households, daily schedules and militia. Pure logic: the renderer or NPC AI reads these answers.
   Villages come from murim-frontier.js VILLAGES. Nothing here is stored; it is derived from the world each time. */
(function(root){
const VIL=[{name:'Ash Village',x:0,z:0},{name:'Reed Village',x:-85,z:-65},{name:'Jade Village',x:80,z:-70},{name:'North Watch Village',x:-75,z:85},{name:'East Harbor Village',x:85,z:85}];
const hash=(a)=>{let h=2166136261;for(const c of String(a)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)/4294967295};
/* fixed lot plan: smithy, market, well, drill yard and a ring of homes */
function layout(v,homes=8){const L={village:v.name,smithy:{x:v.x+12,z:v.z+6,kind:'smithy'},market:{x:v.x+4,z:v.z-4,kind:'market'},well:{x:v.x-2,z:v.z+2,kind:'well'},drill:{x:v.x-7,z:v.z-7,kind:'drill'},homes:[]};
 for(let i=0;i<homes;i++){const a=i/homes*Math.PI*2;L.homes.push({id:i,x:v.x+Math.cos(a)*9-2,z:v.z+Math.sin(a)*9,kind:'home'})}return L}
const villageOf=name=>VIL.find(v=>v.name===name)||VIL[0];
/* households: NPCs share a home by stable hash of their id, so a home never changes owner on reload */
function homeFor(npc,L){return L.homes[Math.floor(hash('home'+npc.id)*L.homes.length)]}
const hour=t=>((t%24)+24)%24;
/* schedule: where an NPC should be at world time t (hours). Role decides the destination. */
function schedule(npc,t,L){const h=hour(t),job=npc.job||npc.profession||'';
 if(h>=21||h<5)return {at:'home',place:homeFor(npc,L),why:'sleeping'};
 if(job==='Warrior'||job==='Guard'){if(h>=18&&h<20)return {at:'patrol',place:L.drill,why:'militia drill'};return {at:'patrol',place:{x:L.drill.x+(hash(npc.id+h)-.5)*16,z:L.drill.z+(hash(npc.id+'p'+h)-.5)*16},why:'militia patrol'}}
 if(job==='Blacksmith'||job==='Smith'){if(h>=5&&h<18)return {at:'work',place:L.smithy,why:'forge work'};return {at:'home',place:homeFor(npc,L),why:'rest'}}
 if(job==='Merchant'){if(h>=8&&h<19)return {at:'market',place:L.market,why:'trading'};return {at:'home',place:homeFor(npc,L),why:'rest'}}
 if(job==='Farmer'){if(h>=6&&h<17)return {at:'field',place:{x:L.well.x-14,z:L.well.z+(hash(npc.id)-.5)*18},why:'fields'};return {at:'home',place:homeFor(npc,L),why:'rest'}}
 if(h>=11&&h<13)return {at:'market',place:L.market,why:'midday market'};return {at:'idle',place:{x:L.well.x+(hash(npc.id+h)-.5)*14,z:L.well.z+(hash(npc.id+'z'+h)-.5)*14},why:'out and about'}}
/* militia: a village fields roughly one fighter in seven, never fewer than two when it has people */
function militia(pop,{wounded=0}={}){const want=pop<=0?0:Math.max(2,Math.ceil(pop/7));return {want,ready:Math.max(0,want-wounded)}}
/* smithy capacity: each working smith can finish one commission per day at quality set by its skill */
function smithyCapacity(npcs,v){const smiths=npcs.filter(n=>n&&(n.job==='Blacksmith'||n.job==='Smith')&&n.dead!==1&&n.village===v.name);return {smiths:smiths.length,perDay:smiths.length*2}}
/* civilians: how many wanderers a village should show, scaled by population and war heat (fewer when raided) */
function civilians(pop,heat=0){return Math.max(0,Math.min(40,Math.round(pop*(1-Math.min(.6,heat))*.6)))}
root.MurimVillage={VIL,layout,villageOf,homeFor,schedule,militia,smithyCapacity,civilians,hour};
})(typeof window==='undefined'?globalThis:window);
