// Fictional city property keys attached to genuine generated unit IDs.
const DAY=960,finite=n=>Number.isFinite(n);
export const housingState=s=>{const q=s.housing??={v:1,keys:{},trespass:null};q.keys=q.keys&&typeof q.keys==='object'?q.keys:{};return q};
export function activeKey(s,id,clock=s.clock||0){const k=housingState(s).keys[id];return !!(k&&(k.mode==='owned'||finite(k.expires)&&clock<k.expires))}
export function priceFor(row,mode){const area=Math.max(12,Math.min(100,Number(row.area)||25));return mode==='hotel'?Math.round(95+area*.75):mode==='owned'?Math.round(1800+area*22):Math.round(320+area*4)}
export function grantKey(s,row,mode,clock=s.clock||0){if(!row?.id||!row.buildingId||!Number.isInteger(row.floor)||row.floor<0||!Number.isInteger(row.number)||!['owned','rented','hotel'].includes(mode)||(mode==='hotel')!==!!row.hotel||!finite(clock))return false;const q=housingState(s),prior=q.keys[row.id];if(prior?.mode==='owned')return false;
 const key={id:row.id,buildingId:row.buildingId,number:row.number,floor:row.floor,mode,hotel:!!row.hotel,price:priceFor(row,mode),at:clock,expires:mode==='owned'?null:Math.max(clock,prior?.mode===mode&&finite(prior.expires)?prior.expires:clock)+(mode==='hotel'?DAY:DAY*7)};q.keys[row.id]=key;return key}
export function reservedIds(s){return Object.keys(housingState(s).keys).filter(id=>activeKey(s,id))}
export function trespassActive(s,id,clock=s.clock||0){const t=housingState(s).trespass;return t?.id===id&&finite(t.until)&&clock<t.until}
