// Fictional city booking and optional game-money bail. These are original
// arcade rules, not laws, real bail amounts or lending terms.
export const STATION_CELLS=Object.freeze(['A','B','C','D']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),integer=n=>Math.max(0,Math.round(Number(n)||0));
export function quoteGameBail(record,offense={}){
 const charge=String(record.charge||offense.charge||'Public-order offence'),type=String(record.type||offense.outcome||'pursuit');
 const serious=!!offense.violent||/assault|shooting|robbery|violence|shots/i.test(charge),property=/vehicle|theft|stolen|carjack/i.test(charge),warrant=type==='warrant'||/warrant/i.test(charge);
 const raw=Number(offense.stars),severity=clamp(Number.isFinite(raw)&&raw>0?Math.ceil(raw):serious?3:property?2:1,1,3);
 const amount=clamp([0,65,160,320][severity]+(serious?75:0)+(property?35:0)+(warrant?25:0)-(type==='surrender'?15:0),45,550);
 return {v:1,amount,severity,charge,offenseId:offense.missionId??null,reason:type,status:'pending',method:null,receiptId:null,waitRemaining:18}
}
const recordFor=(save,booking)=>Array.isArray(save.arrests)?save.arrests.find(r=>r.bookingId===booking.id):null;
function syncBail(save,c){const r=recordFor(save,c);if(r&&c.bail)r.bail={...c.bail}}
export function startBooking(save,record,options=0){
 if(save.stationCustody?.state==='held')return null;
 const id=(Number(save.stationSeq)||0)+1,cell=STATION_CELLS[(id-1)%STATION_CELLS.length];save.stationSeq=id;
 const booking={id,state:'held',cell,remaining:8,fee:typeof options==='number'?integer(options):0,at:Number(save.clock)||0,charge:String(record.charge||'Public-order offence')};
 // Numeric fee path is preserved for legacy save migration / old callers;
 // new bookings always use the explicit game-offense quotation.
 if(options&&typeof options==='object'){booking.bail=quoteGameBail(record,options.offense||record.offense||{});if(Number.isFinite(options.waitSeconds))booking.bail.waitRemaining=clamp(Math.round(options.waitSeconds),180,600);record.bail={...booking.bail}}
 const station=options&&typeof options==='object'?options.station:null;if(station?.id&&station?.name){booking.stationId=String(station.id);booking.stationName=String(station.name)}record.bookingId=id;record.station=booking.stationName||'Maverick Central Police';if(booking.stationId)record.stationId=booking.stationId;record.status='booked';record.cell=cell;save.stationCustody=booking;return booking
}
const pending=save=>save.stationCustody?.state==='held'&&save.stationCustody.bail?.status==='pending'?save.stationCustody:null;
const debts=save=>save.gameBailDebts??=[];
function addDebt(save,c,data){const list=debts(save);if(list.filter(d=>d.status==='open'||d.returnPending).length>=8)return null;const d={id:'bail-debt-'+c.id,bookingId:c.id,amount:c.bail.amount,status:'open',at:Number(save.clock)||0,...data};if(list.some(x=>x.id===d.id))return null;list.push(d);while(list.length>30){const i=list.findIndex(x=>x.status==='settled'&&!x.returnPending);if(i<0)break;list.splice(i,1)}return d}
export function settleBailPayment(save,bookingId,receipt){
 const c=pending(save);if(!c||c.id!==bookingId||!receipt?.id||integer(receipt.amount)!==c.bail.amount||typeof receipt.source!=='string'||!(receipt.source==='cash'||receipt.source==='bank-total'||receipt.source.startsWith('bank:')))return false;
 c.bail.status='paid';c.bail.method=receipt.source;c.bail.receiptId=receipt.id;syncBail(save,c);return true
}
export function eligibleCollateral(save,amount){return (save.items||[]).map((item,index)=>({item,index})).filter(({item})=>item&&typeof item.name==='string'&&['electronics','tool','equipment'].includes(item.type)&&!['phone','smartphone','wallet','keys'].includes(item.id)&&integer(item.price)>=Math.max(30,Math.ceil(amount*.4)))}
export function pledgeGameCollateral(save,bookingId,index,expectedId){
 const c=pending(save);if(!c||c.id!==bookingId||!Number.isInteger(index))return false;const found=eligibleCollateral(save,c.bail.amount).find(v=>v.index===index&&v.item.id===expectedId);if(!found)return false;
 const d=addDebt(save,c,{kind:'collateral',item:{...found.item},label:'Property pledge · '+found.item.name});if(!d)return false;
 save.items.splice(index,1);c.bail.status='bonded';c.bail.method='game-property-pledge';c.bail.debtId=d.id;syncBail(save,c);return true
}
export function eligibleSupport(save){return (save.contacts||[]).filter(n=>typeof n==='string'&&(n==='Tay'||n==='Mama'||n==='Tasha'||save.contactProfiles?.[n]?.type==='friend')&&!debts(save).some(d=>d.kind==='contact'&&d.contact===n&&d.status==='open')).slice(0,5)}
export function requestGameSupport(save,bookingId,contact){
 const c=pending(save);if(!c||c.id!==bookingId||!eligibleSupport(save).includes(contact))return false;
 const d=addDebt(save,c,{kind:'contact',contact,label:'Fictional support from '+contact});if(!d)return false;
 c.bail.status='supported';c.bail.method='game-contact-support';c.bail.debtId=d.id;syncBail(save,c);return true
}
export function repayGameBailDebt(save,id,receipt,capacity=4){
 const d=debts(save).find(d=>d.id===id&&d.status==='open');if(!d||!receipt?.id||integer(receipt.amount)!==d.amount||typeof receipt.source!=='string'||!(receipt.source==='cash'||receipt.source==='bank-total'||receipt.source.startsWith('bank:')))return false;
 d.status='settled';d.receiptId=receipt.id;d.settledAt=Number(save.clock)||0;d.returnPending=!!d.item;
 if(d.returnPending)collectGameCollateral(save,id,capacity);return true
}
export function collectGameCollateral(save,id,capacity=4){
 const d=debts(save).find(d=>d.id===id);if(!d||d.status!=='settled'||!d.returnPending||!d.item)return false;const items=save.items??=[];if(items.length>=capacity)return false;
 items.push(d.item);delete d.item;d.returnPending=false;return true
}
export function advanceBooking(save,dt){
 const c=save.stationCustody;if(!c||c.state!=='held')return false;
 const elapsed=clamp(Number(dt)||0,0,10),old=Number.isFinite(c.remaining)?c.remaining:8;c.remaining=Math.max(0,old-elapsed);
 if(c.remaining>0)return false;
 if(c.bail?.status==='pending'){
  c.bail.waitRemaining=Math.max(0,(Number.isFinite(c.bail.waitRemaining)?c.bail.waitRemaining:18)-Math.max(0,elapsed-old));
  if(c.bail.waitRemaining>0){syncBail(save,c);return false}
  c.bail.status='time-served';c.bail.method='game-time';syncBail(save,c)
 }
 c.state='released';c.releasedAt=Number(save.clock)||0;const record=recordFor(save,c);if(record){record.status='released';record.releasedAt=c.releasedAt}
 return true
}
