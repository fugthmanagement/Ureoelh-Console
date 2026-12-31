import {creditGameCash} from './city-campaign-money.js?v=321';
const money=n=>Math.max(0,Math.floor(Number(n)||0)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function cabState(s){const q=s.cabWork??={version:1,unlocked:false,ridesSeen:0,seq:0,completed:0,earned:0,receipts:[],rating:5};q.receipts=Array.isArray(q.receipts)?q.receipts.slice(-60):[];return q}
export function cabOffer(s){const q=cabState(s);if(q.unlocked)return false;q.ridesSeen=(q.ridesSeen||0)+1;if(q.ridesSeen%3!==0)return false;q.unlocked=true;return true}
export function cabQuote(distance){return clamp(8+Math.round(Math.max(0,Number(distance)||0)/12),8,95)}
export function settleCab(s,trip,mem,record){const q=cabState(s);if(!trip?.id||trip.phase!=='arrived'||trip.rid!==record?.id||q.receipts.some(r=>r.id===trip.id)||q.activeId!==trip.id)return null;
 const wallet=money(mem.cash??record.cash),fare=Math.min(wallet,cabQuote(trip.distance)),quality=clamp(Number(trip.quality)||0,0,1),generosity=clamp(Number(record.traits?.social)||0,0,1);
 const tip=Math.min(wallet-fare,Math.round(Math.min(12,fare*.35)*generosity*quality)),amount=fare+tip;
 const before=money(s.cash);mem.cash=wallet-amount;s.cash=before+amount;creditGameCash(s,amount,'wages',before);
 const r={id:trip.id,rid:record.id,amount,fare,tip,clock:Number(s.clock)||0,rating:Math.round((1+4*quality)*10)/10};q.receipts.push(r);q.receipts=q.receipts.slice(-60);q.completed=(q.completed||0)+1;q.earned=(q.earned||0)+amount;q.rating=Math.round(((q.rating||5)*.8+r.rating*.2)*10)/10;delete q.activeId;return r
}
