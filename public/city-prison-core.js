// Fictional custody simulation. All times are game-calendar units, not real legal sentencing.
import {CLOCK_DAY,calendarAt} from './city-calendar.js?v=325';
import {plan} from './goap.js';
export function createPrisonBlueprint({id,name,x,z,road=[],access={x:x+62,z},floors=3,w=116,d=100,county='ashen',island=false}={}){if(!id||!name||!Number.isFinite(x+z))throw Error('Invalid prison site');floors=Math.max(2,Math.min(4,Math.round(floors)||3));return Object.freeze({id,name,x,z,w,d,county,island,scaleX:w/116,scaleZ:d/100,access:Object.freeze({...access}),road:Object.freeze(road.map(p=>Object.freeze([...p]))),blocks:Object.freeze([{id:'men',name:'Men’s residential block',x:-32,z:-7,w:28,d:60,floors},{id:'women',name:'Women’s residential block',x:32,z:-7,w:28,d:60,floors},{id:'services',name:'Cafeteria & services',x:0,z:34,w:46,d:22,floors:1}].map(Object.freeze))})}
export const PRISON=createPrisonBlueprint({id:'ashen-correctional',name:'Ashen County Correctional Center',x:-700,z:-945,road:[[-550,-945],[-638,-945]]});

export const PRISON_SITES=Object.freeze([
 PRISON,
 createPrisonBlueprint({id:'maverick-correctional',name:'Maverick County Correctional Center',county:'maverick',x:242,z:-660,access:{x:242,z:-604},road:[[242,-550],[242,-604]]}),
 createPrisonBlueprint({id:'verdant-correctional',name:'Verdant County Correctional Center',county:'verdant',x:-1150,z:-619,access:{x:-1150,z:-563},road:[[-1150,-550],[-1150,-563]]}),
 createPrisonBlueprint({id:'lantern-correctional',name:'Lantern Key Correctional Center',county:'verdant',island:true,x:-1041,z:414,w:74,d:82,access:{x:-1084,z:414},road:[[-1180,430],[-1100,430],[-1084,414]]})
]);
export const siteById=id=>PRISON_SITES.find(s=>s.id===id)||PRISON;
export const sitePadDistance=(s,x,z)=>Math.hypot(Math.max(0,Math.abs(x-s.x)-s.w/2),Math.max(0,Math.abs(z-s.z)-s.d/2));
export const prisonPadDistance=(x,z)=>Math.min(...PRISON_SITES.map(s=>sitePadDistance(s,x,z)));
export const siteRegion=p=>p&&p.z>252&&p.x>=-1370&&p.x<=-990?'island':p&&p.z<-742?'ashen':p&&p.x<-650?'verdant':'maverick';
export function nearestPrison(p,sites=PRISON_SITES){if(!p||!Number.isFinite(p.x+p.z))return sites[0]||null;const region=siteRegion(p),local=sites.filter(s=>region==='island'?s.island:!s.island&&s.county===region),pool=local.length?local:sites;return [...pool].sort((a,b)=>Math.hypot(a.access.x-p.x,a.access.z-p.z)-Math.hypot(b.access.x-p.x,b.access.z-p.z))[0]||null}
export const prisonObjectId=(site,suffix)=>'prison-'+site.id+'-'+suffix;

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function sentenceFor(record){const o=record?.offense||{},stars=clamp(Number(o.stars)||0,0,5);if(record?.type==='warrant'||stars<3)return 0;if(stars<4&&!o.violent&&record?.type!=='violent')return 0;return clamp(Math.round(1+(stars-3)*5+(o.violent?2:0)),1,14)}
export function admit(s,record,days=sentenceFor(record),site=PRISON){if(!days||s.prisonCustody?.state==='held')return null;days=clamp(Math.round(Number(days)||1),1,14);const clock=Number(s.clock)||0,id=(s.prisonSeq||0)+1;s.prisonSeq=id;const c={v:1,id,state:'held',site:site.id,block:'men',floor:days>=10?2:days>=5?1:0,cell:(id-1)%8,area:'men:'+(days>=10?2:days>=5?1:0),at:clock,releaseAt:clock+days*CLOCK_DAY,days,reason:String(record?.charge||'Serious game offence').slice(0,150)};s.prisonCustody=c;if(record){record.prisonId=id;record.station=site.name;record.status='imprisoned';record.sentenceDays=days;record.cell=String(c.cell+1)}return c}
export function remaining(s,c=s.prisonCustody){return Math.max(0,(Number(c?.releaseAt)||0)-(Number(s.clock)||0))}
export function release(s){const c=s.prisonCustody;if(c?.state!=='held'||remaining(s,c)>0)return false;c.state='released';c.releasedAt=Number(s.clock)||0;const r=s.arrests?.find(r=>r.prisonId===c.id);if(r){r.status='released';r.releasedAt=c.releasedAt}return true}
export function restUntil(s,hours){const c=s.prisonCustody;if(c?.state!=='held')return false;s.clock=Math.min(c.releaseAt,(Number(s.clock)||0)+clamp(Number(hours)||0,1,8)*40);return true}
export const SCHEDULE=Object.freeze([{hour:0,goal:'sleep'},{hour:6,goal:'shower'},{hour:7,goal:'meal'},{hour:8,goal:'exercise'},{hour:11,goal:'meal'},{hour:13,goal:'leisure'},{hour:16,goal:'exercise'},{hour:18,goal:'meal'},{hour:19,goal:'leisure'},{hour:21,goal:'sleep'}]);
export function scheduleAt(clock,block){const at=calendarAt(Math.max(0,clock-(block==='women'?20:0)));return SCHEDULE.findLast(x=>x.hour<=at.hour)||SCHEDULE[0]}
const first=['Darius','Kendall','Luis','Marcus','Elias','Omar','Jonah','Dwayne','Amara','Nia','Elena','Lena','Mika','Brianna','Sofia','Selene'],last=['West','Bennett','Flores','Price','Young','Khan','Santos','Reed'];
export function residents(s){if(!Array.isArray(s.prisonResidents))s.prisonResidents=[];const initialized=s.prisonSiteSeeds??={};for(const [k,site] of PRISON_SITES.entries()){if(initialized[site.id])continue;const existing=s.prisonResidents.filter(r=>(r.site||PRISON.id)===site.id);for(const r of existing)r.site=site.id;if(!existing.length){for(let i=0;i<16;i++){const name=first[(i+k*3)%16],id=k===0?'prison-'+i:'prison-'+site.id+'-'+i;s.prisonResidents.push({id,name:name+' '+last[(i+k*3)%last.length],block:i<8?'men':'women',site:site.id,temperament:['calm','restless','reserved','social'][i%4],severity:1+i%3,floor:i%3,cell:i%8,reason:['Game property case','Game disorder case','Game fictional court sentence'][i%3],releaseAt:(Number(s.clock)||0)+(2+i%12)*CLOCK_DAY,goal:'sleep',activity:null})}}initialized[site.id]=true}return s.prisonResidents}

export const TASKS=Object.freeze({sleep:['bed'],shower:['shower'],meal:['tray'],exercise:['dumbbell','pushup','squat'],leisure:['bench']});
export function targetArea(r,goal){return goal==='meal'?'services:0':goal==='exercise'||goal==='leisure'?'yard:'+r.block:r.block+':'+r.floor}
export function admitResident(s,r,record,site=PRISON){if(!Number.isInteger(r?.id)||residents(s).some(q=>q.residentId===r.id&&q.releaseAt>s.clock))return null;const days=sentenceFor(record);if(!days)return null;const floor=days>=10?2:days>=5?1:0,block=r.gender==='female'||r.sex==='female'?'women':'men',list=residents(s),c={id:'prison-resident-'+r.id,residentId:r.id,name:r.name,site:site.id,block,floor,cell:(r.id%8),severity:days>=10?3:days>=5?2:1,temperament:r.temperament||'unknown',reason:String(record.charge||'Game case'),releaseAt:(Number(s.clock)||0)+days*CLOCK_DAY,goal:'sleep',activity:null,factionId:r.factionId||null};const prior=list.findIndex(q=>q.residentId===r.id);if(prior>=0)list.splice(prior,1);if(list.length>=128)return null;list.push(c);return c}
export function scheduleResident(r,clock){if(clock>=r.releaseAt){r.goal='released';return r}const goal=scheduleAt(clock,r.block).goal;if(goal!==r.goal){r.goal=goal;r.activity=null}return r}
// Shared planner supplies a travel/use plan for tagged objects. Only allowed
// and available objects are passed in; no inaccessible cross-block targets.
export function planActivity(r,offers){const need=r.goal,actions=[];for(const a of offers.filter(a=>TASKS[need]?.includes(a.kind))){actions.push({name:'approach:'+a.id,cost:Math.max(1,a.distance||1),pre:{done:false},eff:{at:a.id},target:a.id});actions.push({name:'use:'+a.id,cost:1,pre:{at:a.id,done:false},eff:{done:true},target:a.id})}return plan({at:r.activity||'',done:false},{done:true},actions,2)||[]}
