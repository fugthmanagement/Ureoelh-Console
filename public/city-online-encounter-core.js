// Local-only optional Online neighborhood groups. No shared mission authority,
// no street tactics; participants are actual persistent game residents.
const int=n=>Math.max(0,Math.min(99800,Math.floor(Number(n)||0))),goodId=n=>Number.isInteger(n)&&n>=0;
export const groupDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const groupPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:p.x,z:p.z}:null;
export function onlineNeighborhood(save){
 const s=save.onlineNeighborhood??={version:1,xp:0,met:[],history:[],active:null,serial:0};s.version=1;s.xp=int(s.xp);s.serial=int(s.serial);if(!Array.isArray(s.met))s.met=[];if(!Array.isArray(s.history))s.history=[];return s;
}
export const neighborhoodLevel=save=>1+Math.floor(onlineNeighborhood(save).xp/100);
export function chooseGroup(rows,focus,{valid=()=>true,size=3}={}){
 const seen=new Set(),eligible=(rows||[]).filter(r=>goodId(r.id)&&!seen.has(r.id)&&seen.add(r.id)&&groupPoint(r)&&groupDistance(r,focus)<=45).sort((a,b)=>groupDistance(a,focus)-groupDistance(b,focus));
 for(const leader of eligible){const others=eligible.filter(r=>r!==leader&&groupDistance(r,leader)<=16).sort((a,b)=>groupDistance(a,leader)-groupDistance(b,leader));const group=[leader,...others].slice(0,Math.max(2,Math.min(4,size)));if(group.length<2)continue;
  const center={x:group.reduce((a,r)=>a+r.x,0)/group.length,z:group.reduce((a,r)=>a+r.z,0)/group.length};if(!valid(center)||groupDistance(center,focus)<2)continue;
  const spots=group.map((r,i)=>({id:r.id,x:center.x+Math.sin(i*2*Math.PI/group.length)*1.55,z:center.z+Math.cos(i*2*Math.PI/group.length)*1.55}));if(spots.every(valid))return{members:group.map(r=>r.id),center,spots};
 }return null
}
export function recordMeeting(save,id){if(!goodId(id))return false;const s=onlineNeighborhood(save);if(s.met.includes(id))return false;s.met.push(id);s.met=s.met.slice(-180);return true}
export function beginGroup(save,members,target,clock=0,kind='meetup'){const s=onlineNeighborhood(save),ids=[...new Set(members)].filter(goodId),q=groupPoint(target);if(s.active||!q||ids.length<2||ids.length>4)return null;const entry={id:'online-neighborhood:'+Number(clock||0).toFixed(2)+':'+(++s.serial),members:ids,target:q,kind:kind==='crew-story'?'crew-story':'meetup',started:Number(clock)||0};s.active=entry;return entry}
export function groupArrived(mission,hero,observations){return !!(mission&&groupPoint(hero)&&groupDistance(mission.target,hero)<4&&mission.members.length>=2&&mission.members.every(id=>{const p=observations.get(id);return groupPoint(p)&&groupDistance(mission.target,p)<4.5}))}
export function finishGroup(save,id,hero,observations){const s=onlineNeighborhood(save),m=s.active;if(!m||m.id!==id||s.history.some(h=>h.id===id)||!groupArrived(m,hero,observations))return null;const reward=25,entry={...m,xp:reward,outcome:'completed'};s.history.push(entry);s.history=s.history.slice(-80);s.xp=int(s.xp+reward);s.active=null;return entry}
export function cancelGroup(save,id){const s=onlineNeighborhood(save);if(s.active?.id!==id)return false;s.active=null;return true}
