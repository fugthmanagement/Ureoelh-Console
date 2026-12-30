// Fictional city schedule, tickets and passengers. No real passenger records,
// airline services, transport procedures or security simulation.
export const AIRPORT_IDS=Object.freeze(['airport','airport-verdant','airport-island']);
export const SLOT_LENGTH=240, SLOTS_PER_DAY=4, LIVE_PASSENGER_CAP=16;
const NAMES=['Riley','June','Noah','Ari','Drew','Sage','Nico','Piper','Mika','Mira','Emery','Rowan','Taylor','Milo','Dana','Jo','Robin','Cameron','Casey','Alex','Harper','Luca','Finley','Morgan','River','Quinn','Remy','Phoenix','Sienna','Avery','Sam','Jules'],LAST=['Arden','Vale','Mercer','Linden','Calder','Marlow','Bell','Rowe','Stone','Finch','Lane','Keene','Reed','Cole','Gray','Fields','Marin','Foster','Parker','Solis','Bennett','Blake','Martin','Woods','Ash','Clark','Diaz','Rivers','Allen','Fletcher','Perry','Brooks'];
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function slotAt(clock){return Math.max(0,Math.floor((Number(clock)||0)/SLOT_LENGTH))}
export function phaseAt(clock){return clamp(((Number(clock)||0)-slotAt(clock)*SLOT_LENGTH)/SLOT_LENGTH,0,.999999)}
export function stageAt(phase){return phase<.08?'to-stand':phase<.20?'parked':phase<.30?'boarding':phase<.40?'taxi-out':phase<.50?'departure':phase<.66?'in-flight':phase<.77?'landing':phase<.89?'taxi-in':'arrived'}
export function flightFor(slot,from,enabled=AIRPORT_IDS){const pool=AIRPORT_IDS.filter(id=>enabled.includes(id)),i=pool.indexOf(from);if(i<0||pool.length<2||!Number.isInteger(slot)||slot<0)return null;
 const dir=slot%2===0?1:-1,to=pool[(i+dir+pool.length)%pool.length],originIndex=AIRPORT_IDS.indexOf(from),destIndex=AIRPORT_IDS.indexOf(to),start=slot*SLOT_LENGTH;
 return {id:'domestic-'+slot+'-'+from,slot,from,to,departAt:start+SLOT_LENGTH*.40,boardAt:start+SLOT_LENGTH*.20,closeAt:start+SLOT_LENGTH*.30,arriveAt:start+SLOT_LENGTH*.89,fare:to==='airport-island'||from==='airport-island'?16:9,outGate:'A',inGate:'B',outStand:'departure',inStand:'arrival',passengerCount:60+hash(slot+':'+originIndex+':'+destIndex)%19};
}
export function schedule(slot,enabled=AIRPORT_IDS){return enabled.map(a=>flightFor(slot,a,enabled)).filter(Boolean)}
export function dailyCohort(day,enabled=AIRPORT_IDS){const records=[];for(let i=0;i<SLOTS_PER_DAY;i++){const slot=Math.max(0,Math.floor(day)||0)*SLOTS_PER_DAY+i;for(const f of schedule(slot,enabled))for(let n=0;n<f.passengerCount;n++){const seed=hash(f.id+':'+n),first=NAMES[seed%NAMES.length],last=LAST[Math.floor(seed/NAMES.length)%LAST.length];records.push({id:f.id+':traveler-'+n,flightId:f.id,slot,origin:f.from,destination:f.to,name:first+' '+last,gate:f.outGate,sequence:n,visitRestaurant:seed%3===0,visitBathroom:seed%5===0})}}return records}
export function gateReservations(slot,enabled=AIRPORT_IDS){const reservations={};for(const f of schedule(slot,enabled)){reservations[f.from+':'+f.outStand]=f.id;reservations[f.to+':'+f.inStand]=f.id}return reservations}
export function passengerPhase(record,phase){if(phase<.055)return 'check-in';if(phase<.13&&record.visitRestaurant)return 'restaurant';if(phase<.17&&record.visitBathroom)return 'bathroom';if(phase<.20)return 'waiting';if(phase<.30)return 'boarding';return phase<.89?'in-flight':'arrival'}
export function travelRestricted(save){if(save?.storyTravelHold===true||(save?.probation===true||save?.probation?.travelRestricted===true)||save?.airportTravelRestricted===true||save?.airportEquipmentRestricted===true)return true;return (save?.card?.fines||[]).some(f=>f?.actorId==='player'&&(f.status==='warrant'||f.warrant===true&&f.status!=='closed'))}
export function airportState(save){const q=save.airport??={pass:false,visitorFlight:-1,arrivalSerial:0,lastArrival:-1};q.terminals??={};q.receipts??=[];if(!Array.isArray(q.receipts))q.receipts=[];if(q.receipts.length>24)q.receipts=q.receipts.slice(-24);return q}
export function terminalState(save,id){const q=airportState(save);if(id==='airport')return q;return q.terminals[id]??={pass:false,cleared:false}}
export function nextFlight(clock,from,enabled=AIRPORT_IDS){const slot=slotAt(clock),now=Number(clock)||0,f=flightFor(slot,from,enabled);return f&&now<f.closeAt?f:flightFor(slot+1,from,enabled)}
export function buyTicket(save,flight,clock,method='cash',enabled=AIRPORT_IDS){
 const q=airportState(save),now=Number(clock)||0;if(!flight||travelRestricted(save)||!['cash','bank'].includes(method))return{ok:false,reason:'restricted'};
 const f=flightFor(flight.slot,flight.from,enabled);if(!f||f.id!==flight.id||now>=f.closeAt||f.slot>slotAt(now)+1||f.slot<slotAt(now))return {ok:false,reason:'schedule'};
 if(q.ticket&&['paid','boarded'].includes(q.ticket.status))return {ok:false,reason:'ticket'};
 const funds=Number(save[method]);if(!Number.isFinite(funds)||funds<f.fare)return {ok:false,reason:'funds'};
 save[method]-=f.fare;q.ticket={...f,status:'paid',method,paidAt:now};q.receipts.push({id:f.id,from:f.from,to:f.to,amount:f.fare,method,at:now});q.receipts=q.receipts.slice(-24);return {ok:true,ticket:q.ticket}
}
export function cancelTicket(save,clock){const t=airportState(save).ticket,now=Number(clock)||0;if(!t||t.status!=='paid'||now>=t.closeAt)return false;save[t.method]=(Number(save[t.method])||0)+t.fare;t.status='canceled';return true}
export function boardTicket(save,airport,clock){const q=airportState(save),t=q.ticket,now=Number(clock)||0;if(!t||t.status!=='paid'||t.from!==airport||now<t.boardAt||now>=t.closeAt||travelRestricted(save)||!terminalState(save,airport).cleared)return false;t.status='boarded';t.boardedAt=now;return true}
export function completeTicket(save,clock){const t=airportState(save).ticket;if(!t||t.status!=='boarded'||Number(clock)<t.arriveAt)return null;t.status='arrived';t.arrivedAt=Number(clock);return t}
export function expireTicket(save,clock){const t=airportState(save).ticket;if(t?.status==='paid'&&Number(clock)>=t.closeAt){t.status='missed';return true}return false}
