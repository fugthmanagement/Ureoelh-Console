// Saved fictional booking only; elapsed active game seconds, never real time.
export const STATION_CELLS=Object.freeze(['A','B','C','D']);
export function startBooking(save,record,fee=0){
 if(save.stationCustody?.state==='held')return null;
 const id=(Number(save.stationSeq)||0)+1,cell=STATION_CELLS[(id-1)%STATION_CELLS.length];save.stationSeq=id;
 const booking={id,state:'held',cell,remaining:8,fee:Math.max(0,Number(fee)||0),at:Number(save.clock)||0,charge:String(record.charge||'Public-order offence')};
 record.bookingId=id;record.station='Maverick Central Police';record.status='booked';record.cell=cell;save.stationCustody=booking;return booking
}
export function advanceBooking(save,dt){
 const c=save.stationCustody;if(!c||c.state!=='held')return false;
 c.remaining=Math.max(0,(Number.isFinite(c.remaining)?c.remaining:8)-Math.max(0,Math.min(10,Number(dt)||0)));
 if(c.remaining>0)return false;c.state='released';c.releasedAt=Number(save.clock)||0;
 const record=(save.arrests||[]).find(r=>r.bookingId===c.id);if(record){record.status='released';record.releasedAt=c.releasedAt}return true
}
