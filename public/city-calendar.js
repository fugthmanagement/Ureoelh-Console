// The legacy saved clock is forty units per simulated hour. New real-time
// pacing preserves all stored schedules, cases, resident memory and sleep skips.
export const CLOCK_HOUR=40,CLOCK_DAY=960,GAME_EPOCH=Date.UTC(2018,3,27,16),CALENDAR_VERSION=2,STORY_RELEASE_DATE="2018-04-27";
const pad=n=>String(n).padStart(2,'0');
export function advanceClock(clock,dt,fast=false){return Math.max(0,Number(clock)||0)+Math.max(0,Number(dt)||0)*(fast?8:1)/3}
function calendarAtEpoch(clock,epoch){
 const c=Math.max(0,Number(clock)||0),minutes=Math.floor(c*1.5+1e-8),d=new Date(epoch+minutes*60000),year=d.getUTCFullYear(),month=d.getUTCMonth()+1,day=d.getUTCDate(),
 hour=d.getUTCHours(),minute=d.getUTCMinutes(),monthKey=year+'-'+pad(month),dateKey=monthKey+'-'+pad(day);
 return {year,month,day,dayIndex:Math.floor((c+640)/960),monthKey,dateKey,time:pad(hour)+':'+pad(minute),hour,minute,weekday:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getUTCDay()]};
}
export function calendarAt(clock){return calendarAtEpoch(clock,GAME_EPOCH)}
// Earlier builds displayed a 2025 epoch. Relative clocks, court dates,
// housing expiry and rent receipts are unchanged. Remap only the legacy
// monthly benefit/attempt/fee stamps relative to the old current month,
// so a paid month remains paid and the next *new* month can renew normally.
const LEGACY_EPOCH=Date.UTC(2025,0,1,16);
const monthOrdinal=key=>{const m=/^(\d{4,6})-(0[1-9]|1[0-2])$/.exec(key||'');return m?Number(m[1])*12+Number(m[2])-1:null};
const ordinalMonth=n=>Math.floor(n/12)+'-'+pad(n%12+1);
export function migrateCalendarState(s){
 if(!s||s.calendarVersion===CALENDAR_VERSION)return false;
 const clock=Math.max(0,Number(s.clock)||0),old=monthOrdinal(calendarAtEpoch(clock,LEGACY_EPOCH).monthKey),current=monthOrdinal(calendarAt(clock).monthKey);
 const shift=key=>{const n=monthOrdinal(key);return n===null?key:ordinalMonth(Math.max(12,current+(n-old)))};
 if(s.phoneService){for(const key of ['paidMonth','attemptMonth'])if(typeof s.phoneService[key]==='string')s.phoneService[key]=shift(s.phoneService[key]);}
 if(s.economy&&typeof s.economy.feeMonth==='string')s.economy.feeMonth=shift(s.economy.feeMonth);
 s.calendarVersion=CALENDAR_VERSION;return true;
}
export function createCalendar(read){return {now:()=>calendarAt(read()),at:calendarAt,monthKey:()=>calendarAt(read()).monthKey,dateKey:()=>calendarAt(read()).dateKey,dayKey:()=>calendarAt(read()).dayIndex}}
export const weatherAt=c=>{const m=((c%720)+720)%720;return m>=300&&m<480?'rain':m>=255&&m<525?'cloudy':'clear'};
// Water collects only during a storm, remains after it, then dries. The same
// clock/location always yields the same patch, including after a save/reload.
export function groundWetness(c){const m=((c%720)+720)%720;return m<300?0:m<480?Math.min(1,(m-300)/12):Math.max(0,1-(m-480)/45)}
export function sunlight(hour){
 const a=(hour-6)/12*Math.PI,altitude=Math.sin(a),daylight=Math.max(0,altitude);return {x:-Math.cos(a),y:Math.max(.08,altitude*.9),z:-.38,altitude,daylight};
}
const rnd=(x,z,k)=>((Math.imul(x+913,73856093)^Math.imul(z-721,19349663)^Math.imul(k+17,83492791))>>>0)/4294967296;
export function localPuddles(focus,accept,limit=32){
 const size=12,cx=Math.floor(focus.x/size),cz=Math.floor(focus.z/size),out=[];
 for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){
  const px=(x+rnd(x,z,1)*.68+.16)*size,pz=(z+rnd(x,z,3)*.68+.16)*size,rx=.85+rnd(x,z,4)*.85,rz=.7+rnd(x,z,7)*.85;
  const d=Math.hypot(px-focus.x,pz-focus.z),p={id:x+','+z,x:px,z:pz,rx,rz,d};
  if(d<=37&&accept(p))out.push(p)
 }return out.sort((a,b)=>a.d-b.d).slice(0,limit);
}
export const puddleAt=(p,patches)=>patches.find(q=>((p.x-q.x)/q.rx)**2+((p.z-q.z)/q.rz)**2<=1)||null;
export function contactPuddle(previous,p,patches,eligible=true,wetness=1){
 const q=eligible&&wetness>.08?puddleAt(p,patches):null, moved=previous&&Math.hypot(p.x-previous.x,p.z-previous.z)>.10;
 return {x:p.x,z:p.z,id:q?.id??null,splash:!!(q&&previous&&moved&&(!previous.id||previous.id!==q.id||Math.hypot(p.x-previous.sx,p.z-previous.sz)>.62)),sx:previous?.sx??p.x,sz:previous?.sz??p.z};
}
