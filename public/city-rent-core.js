// The story's rent is a separate obligation, never the player's wallet balance.
import {creditGameCash,spendGameCash} from './city-campaign-money.js?v=310';
export const RENT_DUE=150;
const cashInt=n=>Math.max(0,Math.floor(Number(n)||0));
const paidInt=n=>Math.min(RENT_DUE,cashInt(n));
export function normalizeRent(c){
 if(!c||typeof c!=='object')return null;
 c.rent=paidInt(c.rent);c.earned=cashInt(c.earned);
 c.delivered=Array.isArray(c.delivered)?[...new Set(c.delivered.filter(x=>typeof x==='string'))]:[];
 c.workRound=cashInt(c.workRound);c.rentPayments=Array.isArray(c.rentPayments)?c.rentPayments.filter(p=>p&&Number.isFinite(p.amount)&&p.amount>0):[];
 return c;
}
export function rentStatus(c,wallet=0){
 const paid=paidInt(c?.rent);return {due:RENT_DUE,paid,remaining:RENT_DUE-paid,earned:cashInt(c?.earned),wallet:cashInt(wallet),deliveries:c?.delivered?.length||0};
}
export function creditDelivery(c,state,task){
 if(!c||!state||!task||typeof task.id!=='string'||c.cargo!==task.id||!Number.isFinite(task.pay)||task.pay<=0)return false;
 normalizeRent(c);if(c.delivered.includes(task.id))return false;
 const amount=cashInt(task.pay);if(amount<=0)return false;
 const before=cashInt(state.cash);state.cash=before+amount;creditGameCash(state,amount,'wages',before);c.earned+=amount;c.delivered.push(task.id);return true;
}
export function payRent(c,state,request){
 if(!c||!state||!Number.isFinite(request)||request<=0)return 0;
 normalizeRent(c);const amount=Math.min(cashInt(request),cashInt(state.cash),RENT_DUE-c.rent);if(!amount)return 0;
 const source=spendGameCash(state,amount);state.cash=cashInt(state.cash)-amount;c.rent+=amount;c.rentPayments.push({amount,source,clock:Number(state.clock)||0});return amount;
}
export const canFinishRent=c=>rentStatus(c).remaining===0;
