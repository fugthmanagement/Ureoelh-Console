// Fictional game dealer inventory and economy: bounded lots, persistent serials,
// real supply and demand, and the same transport market used by the city wallet.
const models=[
 ['town-sedan','Townline S4','Sedan',0,'cars/car',490,22],
 ['heritage','Heritage Coupe','Lowrider',1,'cars/car-2',790,21],
 ['vector','Vector GT','Sports car',2,'cars/sports-car',1650,32],
 ['falcone','Falcone V12','Sports car',2,'cars/sports-car-2',2500,32],
 ['ridge','Ridge Utility','Utility SUV',0,'cars/suv',980,22],
 ['courier','Courier M1','Motorcycle',3,'city/moto',420,30]
];
export const DEALER_MODELS=Object.freeze(Object.fromEntries(models.map(([id,name,category,kind,asset,base,max])=>[id,Object.freeze({id,name,category,kind,asset,base,max})])));
export const DEALER_ASSETS=Object.freeze([...new Set(models.map(m=>m[4]))]);
const specs=[
 ['maverick-autos','Maverick Value Motors','maverick','Northgate Commons',-334,-616,-Math.PI/2,.91,1,['town-sedan','courier','heritage','town-sedan','ridge']],
 ['skyline-motors','Skyline Performance','maverick','Gateway District',-80,-620,-Math.PI/2,1.12,1,['vector','falcone','heritage','vector','town-sedan']],
 ['verdant-motors','Verdant Valley Motors','verdant','Birch Crossing outskirts',-680,-60,-Math.PI/2,.98,2,['ridge','town-sedan','courier','ridge','heritage']],
 ['ashen-motors','Ashen Trail Motors','ashen','Redridge Highway',245,-1460,0,1.04,3,['ridge','courier','town-sedan','ridge','vector']]
];
export const DEALERS=Object.freeze(specs.map(([id,name,county,district,x,z,yaw,multiplier,deliveryDays,catalog])=>Object.freeze({id,name,county,district,x,z,yaw,multiplier,deliveryDays,catalog:Object.freeze(catalog),address:name+' · '+district,access:Object.freeze({x:x+Math.sin(yaw)*22,z:z+Math.cos(yaw)*22})})));
export const DEALER_ROADS=Object.freeze([ [[-374,-616],[-356,-616]], [[-110,-550],[-110,-620],[-102,-620]], [[-704,-110],[-704,-60],[-702,-60]], [[245,-1420],[245,-1438]] ]);
export function dealerPadDistance(x,z){let d=Infinity;for(const a of DEALERS){if(a.county==='maverick')continue;const dx=x-a.x,dz=z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw),u=dx*c-dz*s,v=dx*s+dz*c;d=Math.min(d,Math.hypot(Math.max(0,Math.abs(u)-21),Math.max(0,Math.abs(v)-24)))}return d}
export function dealerPoint(site,x,z){const c=Math.cos(site.yaw),s=Math.sin(site.yaw);return{x:site.x+x*c+z*s,z:site.z-x*s+z*c}}
export const DEALER_SLOTS=Object.freeze([[-12,6],[-6,6],[6,6],[12,6],[-12,-2]].map(Object.freeze));
export const DEALER_MAX_OWNED=40;
const colors=['#4f657d','#b63b31','#d3d0c4','#30443c','#222b35','#b28f60','#55756e','#837786'];
const hash=v=>{let h=2166136261;for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),integer=v=>Math.max(0,Math.floor(Number(v)||0));
export const marketDay=clock=>Math.max(0,Math.floor(((Number(clock)||0)+640)/960));
function makeStock(site,slot,serial,day){const h=hash(site.id+':'+slot+':'+serial),model=serial===0?site.catalog[slot]:site.catalog[h%site.catalog.length],premium=site.id==='skyline-motors',hp=premium?94+h%7:72+h%29;return {serial,slot,model,color:colors[(h>>>7)%colors.length],condition:hp,arrivedDay:day,soldDay:null}}
function siteState(save,site,day){const store=save.dealershipMarket??={version:1,locations:{},receipts:[]};store.locations??={};if(!Array.isArray(store.receipts))store.receipts=[];store.receipts=store.receipts.slice(-80);let row=store.locations[site.id];if(!row||!Array.isArray(row.stock)||row.stock.length!==DEALER_SLOTS.length){row=store.locations[site.id]={day,stock:DEALER_SLOTS.map((_,i)=>makeStock(site,i,0,day)),demand:{},sales:0,restocks:0,revenue:0}}row.demand??={};const elapsed=Math.max(0,day-integer(row.day));
 if(elapsed){for(const k of Object.keys(DEALER_MODELS))row.demand[k]=Math.max(0,(Number(row.demand[k])||0)-elapsed*.08);row.day=day;for(const [i,s] of row.stock.entries())if(s.soldDay!==null&&day-integer(s.soldDay)>=site.deliveryDays){row.stock[i]=makeStock(site,i,integer(s.serial)+1,day);row.restocks=integer(row.restocks)+1}}
 return row;
}
export function dealerMarket(save,id,clock=save.clock){const site=DEALERS.find(q=>q.id===id);if(!site)return null;return siteState(save,site,marketDay(clock))}
export function availableStock(save,id,clock=save.clock){const row=dealerMarket(save,id,clock);return row?row.stock.filter(s=>s.soldDay===null&&DEALER_MODELS[s.model]):[]}
export const stockKey=(id,s)=>id+':'+s.slot+':'+s.serial;
export function dealerQuote(save,id,slot,clock=save.clock){const site=DEALERS.find(q=>q.id===id),row=site&&dealerMarket(save,id,clock),stock=row?.stock?.[slot],model=stock&&DEALER_MODELS[stock.model];if(!stock||stock.soldDay!==null||!model)return null;
 const count=row.stock.filter(s=>s.soldDay===null).length,modelCount=row.stock.filter(s=>s.soldDay===null&&s.model===stock.model).length,scarcity=1+(5-count)*.045+(modelCount===1?.035:0),demand=1+clamp(Number(row.demand[stock.model])||0,0,.45),transport=clamp((Number(save.economy?.prices?.MVT)||32)/32,.82,1.35),condition=.64+stock.condition*.0036,price=Math.max(100,Math.round(model.base*site.multiplier*condition*scarcity*demand*(.75+transport*.25)/5)*5);
 return {id:stockKey(id,stock),dealer:id,slot,serial:stock.serial,model:model.id,name:model.name,category:model.category,kind:model.kind,asset:model.asset,color:stock.color,condition:stock.condition,price,available:count,modelCount,demand:Math.round((demand-1)*100),restockDays:site.deliveryDays};
}
export function canCommitDealerSale(save,quote,receipt,clock=save.clock){const row=quote&&dealerMarket(save,quote.dealer,clock),stock=row?.stock?.[quote.slot];if(!stock||stock.soldDay!==null||stockKey(quote.dealer,stock)!==quote.id||receipt?.amount!==quote.price||receipt?.status!=='paid'||!receipt.id)return false;return !save.dealershipMarket.receipts.some(r=>r.id===receipt.id||r.stock===quote.id)}
export function commitDealerSale(save,quote,receipt,clock=save.clock){if(!canCommitDealerSale(save,quote,receipt,clock))return false;const row=dealerMarket(save,quote.dealer,clock),stock=row.stock[quote.slot],store=save.dealershipMarket;
 stock.soldDay=marketDay(clock);row.sales=integer(row.sales)+1;row.revenue=integer(row.revenue)+quote.price;row.demand[stock.model]=clamp((Number(row.demand[stock.model])||0)+.12,0,.45);store.receipts.push({id:receipt.id,stock:quote.id,dealer:quote.dealer,model:quote.model,amount:quote.price,source:receipt.source,day:stock.soldDay});store.receipts=store.receipts.slice(-80);return true;
}
