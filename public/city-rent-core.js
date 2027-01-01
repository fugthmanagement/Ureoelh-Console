// The story's rent is a separate obligation, never the player's wallet balance.
import {creditGameCash,spendGameCash,cleanCash,spendCleanCash} from './city-campaign-money.js?v=322';
export const RENT_DUE=2500,LEGACY_RENT_DUE=150;
const cashInt=n=>Math.max(0,Math.floor(Number(n)||0));
export function rentDue(c){if(c?.rentDue===RENT_DUE||c?.rentDue===LEGACY_RENT_DUE)return c.rentDue;return cashInt(c?.rent)>=LEGACY_RENT_DUE&&['closing','done'].includes(c?.stage)?LEGACY_RENT_DUE:RENT_DUE}
const paidInt=(n,due)=>Math.min(due,cashInt(n));
export function normalizeRent(c){
 if(!c||typeof c!=='object')return null;
 c.rentDue=rentDue(c);c.rent=paidInt(c.rent,c.rentDue);c.earned=cashInt(c.earned);
 c.delivered=Array.isArray(c.delivered)?[...new Set(c.delivered.filter(x=>typeof x==='string'))]:[];
 c.workRound=cashInt(c.workRound);c.rentPayments=Array.isArray(c.rentPayments)?c.rentPayments.filter(p=>p&&Number.isFinite(p.amount)&&p.amount>0):[];
 return c;
}
export function rentStatus(c,wallet=0){
 const due=rentDue(c),paid=paidInt(c?.rent,due);return {due,paid,remaining:due-paid,earned:cashInt(c?.earned),wallet:cashInt(wallet),deliveries:c?.delivered?.length||0};
}
export function creditDelivery(c,state,task){
 if(!c||!state||!task||typeof task.id!=='string'||c.cargo!==task.id||!Number.isFinite(task.pay)||task.pay<=0)return false;
 normalizeRent(c);if(c.delivered.includes(task.id))return false;
 const amount=cashInt(task.pay);if(amount<=0)return false;
 const before=cashInt(state.cash);state.cash=before+amount;creditGameCash(state,amount,'wages',before);c.earned+=amount;c.delivered.push(task.id);return true;
}
export function payRent(c,state,request){
 if(!c||!state||!Number.isFinite(request)||request<=0)return 0;
 normalizeRent(c);const amount=Math.min(cashInt(request),(c.cleanOnly?cleanCash(state):cashInt(state.cash)),c.rentDue-c.rent);if(!amount)return 0;
 const source=c.cleanOnly?spendCleanCash(state,amount):spendGameCash(state,amount);state.cash=cashInt(state.cash)-amount;c.rent+=amount;c.rentPayments.push({amount,source,clock:Number(state.clock)||0});return amount;
}
export const canFinishRent=c=>rentStatus(c).remaining===0;
// A game payment receipt has already debited its selected cash/bank source.
// Apply exactly once to this obligation; preserve tracked allocation or mark
// any untracked portion unknown. Never subtract the wallet a second time.
export function payRentReceipt(c,state,receipt){
 if(!c||!state||receipt?.status!=='paid'||receipt.claimed||typeof receipt.id!=='string'||!Number.isInteger(receipt.amount)||receipt.amount<=0)return 0;
 normalizeRent(c);const amount=receipt.amount;if(c.cleanOnly&&cashInt(receipt.provenance?.wages)!==amount)return 0;if(amount>c.rentDue-c.rent||c.rentPayments.some(p=>p.receiptId===receipt.id))return 0;
 let remaining=amount;const source={wages:0,questionable:0,cheat:0,unknown:0};
 for(const k of Object.keys(source)){const n=Math.min(remaining,cashInt(receipt.provenance?.[k]));source[k]=n;remaining-=n}source.unknown+=remaining;
 receipt.claimed=true;c.rent+=amount;c.rentPayments.push({amount,source,method:String(receipt.method||receipt.source||'game-payment').slice(0,60),receiptId:receipt.id,clock:Number(state.clock)||0});return amount
}
