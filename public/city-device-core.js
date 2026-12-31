// Fictional inventory devices. Actual owned items are stored in the existing
// inventory array; legacy electronics strings migrate once without charging.
// Three original in-universe platforms share one city account, one handset,
// one battery and one wallet. The model determines the launcher and connector.
export const PHONE_MODELS=Object.freeze({
 'novex-one':Object.freeze({id:'novex-one',brand:'NOVEX',model:'One',os:'Orbit OS',layout:'grid',port:'type-c',price:45,color:'#5289fb',desc:'Classic app grid, search and three-button navigation.'}),
 'vireo-tile':Object.freeze({id:'vireo-tile',brand:'VIREO',model:'Tile 2',os:'Mosaic OS',layout:'tile',port:'pin-8',price:75,color:'#25b5a0',desc:'Flexible live tiles, alphabetical app list and Start navigation.'}),
 'aura-flow':Object.freeze({id:'aura-flow',brand:'AURA',model:'Flow 3',os:'Glide OS',layout:'gesture',port:'magnetic',price:105,color:'#d78ef0',desc:'Gesture-first launcher, dock and swipe-up app drawer.'})
});
export const PORTS=Object.freeze({'type-c':'Type-C','pin-8':'8-pin','magnetic':'Magnetic dock'});
export const DEFAULT_PHONE='novex-one';
const modelSafe=id=>Object.hasOwn(PHONE_MODELS,id);
export const DEVICES=Object.freeze({
 'old-phone':{name:'Old phone',price:0},smartphone:{name:'Smartphone',price:45},earbuds:{name:'Earbuds',price:18},headphones:{name:'Headphones',price:28},'power-bank':{name:'Power bank',price:22,input:'type-c'},laptop:{name:'Laptop computer',price:160,bag:'backpack'},computer:{name:'Desktop computer',price:240,bag:'duffel'},'car-charger-type-c':{name:'Type-C car charger',price:15,port:'type-c'},'car-charger-pin-8':{name:'8-pin car charger',price:18,port:'pin-8'},'car-charger-magnetic':{name:'Magnetic car dock',price:25,port:'magnetic'}
});
export const inventoryCapacity=s=>({none:4,backpack:14,duffel:30})[s.bag||'none']||4;
export const isPhone=i=>i?.type==='electronics'&&['old-phone','smartphone'].includes(i.id);
const safe=id=>Object.hasOwn(DEVICES,id);
const newItem=id=>({id,type:'electronics',name:DEVICES[id].name,price:DEVICES[id].price,c:'#44566b',...(['smartphone','power-bank'].includes(id)?{charge:100}:{}),...(id==='smartphone'?{model:DEFAULT_PHONE}:{})});
const clampCharge=n=>Math.max(0,Math.min(100,Number.isFinite(n)?n:100));
const stores=s=>[s.items,s.stash,s.trunk,s.ditched?.items].filter(Array.isArray);
function find(s,id){return stores(s).flat().find(i=>i?.type==='electronics'&&i.id===id)}
export function normalizeDevices(s){
 const list=s.items??=[];
 if(s.deviceInventoryVersion!==1){
  const legacy=Array.isArray(s.electronics)?s.electronics:[];
  for(const name of legacy){const id=Object.keys(DEVICES).find(k=>DEVICES[k].name.toLowerCase()===String(name).toLowerCase()||k===String(name));if(id&&!find(s,id))list.push(newItem(id))}
  s.deviceInventoryVersion=1;
 }
 // Preserve the story's legacy smartphone acquisition/grants while making the
 // current physical handset a real, singular carried item. It cannot be lost
 // by putting all backpack contents into a car or ditching a bag.
 const wanted=s.phone||find(s,'smartphone')?'smartphone':'old-phone';s.phone=wanted==='smartphone';
 const prior=list.find(i=>isPhone(i)&&i.id===wanted)||find(s,wanted),boxes=stores(s);
 if(!prior||!list.includes(prior)||boxes.reduce((n,box)=>n+box.filter(isPhone).length,0)!==1){
  for(const box of boxes){for(let i=box.length-1;i>=0;i--)if(isPhone(box[i]))box.splice(i,1)}
  list.unshift(prior||newItem(wanted));
 }
 // Legacy duplicate purchases are normalized to the single device, not new money.
 const seen=new Set;for(const box of stores(s))for(let i=0;i<box.length;i++){const it=box[i];if(it?.type!=='electronics'||!safe(it.id))continue;if(seen.has(it.id)){box.splice(i--,1);continue}seen.add(it.id);it.name=DEVICES[it.id].name;if(['smartphone','power-bank'].includes(it.id))it.charge=clampCharge(it.charge);if(it.id==='smartphone'&&!modelSafe(it.model))it.model=DEFAULT_PHONE}
 if(!list.some(i=>i.id===s.equippedHeadphones&&['earbuds','headphones'].includes(i.id)))s.equippedHeadphones=null;
 s.electronics=[...new Set(stores(s).flat().filter(i=>i?.type==='electronics'&&!isPhone(i)).map(i=>i.name))];
 return list;
}
export function carried(s,id){return normalizeDevices(s).find(i=>i?.type==='electronics'&&i.id===id)||null}
export function ownsDevice(s,id){normalizeDevices(s);return !!find(s,id)}
export function phoneModel(s){const p=carried(s,'smartphone');return p?PHONE_MODELS[modelSafe(p.model)?p.model:DEFAULT_PHONE]:null}
// Branch-specific stable quotes. Flagship keeps release prices; ordinary
// general stores stock a small accessories selection rather than full phones.
export function retailShop(shop=null){const id=String(shop?.id||'flagship-sae').slice(0,100),type=shop?.businessType||shop?.type||'electronics';return {id,type,name:String(shop?.name||'S.A.E. Electronics').slice(0,90),brandId:String(shop?.brandId||'sae'),factor:id==='flagship-sae'?1:.85+(hash32('retail:'+id)%36)/100}}
export function retailCatalog(shop){const q=retailShop(shop);if(q.type==='electronics')return Object.keys(DEVICES).filter(id=>!['old-phone','smartphone'].includes(id));if(['market','grocery','hardware'].includes(q.type))return ['earbuds','power-bank','car-charger-type-c'];return []}
export function retailPrice(id,shop=null){const base=PHONE_MODELS[id]?.price??DEVICES[id]?.price??(id==='recharge'?3:null);if(!Number.isFinite(base))return null;return Math.max(1,Math.round(base*retailShop(shop).factor))}
export function storeHas(id,shop=null){const type=retailShop(shop).type;return id==='recharge'?type==='electronics':modelSafe(id)||id==='smartphone'?type==='electronics':retailCatalog(shop).includes(id)}
export function phonePrice(s,id,shop=null){const next=PHONE_MODELS[id],prior=phoneModel(s);if(!next||!storeHas(id,shop))return null;if(prior?.id===id)return 0;const price=retailPrice(id,shop);return prior?Math.max(1,price-Math.floor(prior.price*.32)):price}
function claimPrepaid(s,receipt,price){const r=receipt&&s.economy?.receipts?.find(x=>x.id===receipt.id);if(!r||r.status!=='paid'||r.amount!==price||r.claimed)return false;r.claimed=true;return true}
export function buyPhoneModel(s,id,shop=null,paidReceipt=null){
 if(!modelSafe(id)||!storeHas(id,shop))return {ok:false,reason:'unknown'};normalizeDevices(s);const prior=phoneModel(s),d=PHONE_MODELS[id];if(prior?.id===id)return {ok:false,reason:'owned'};
 const price=phonePrice(s,id,shop);if(paidReceipt?!claimPrepaid(s,paidReceipt,price):!Number.isFinite(s.cash)||s.cash<price)return {ok:false,reason:'cash'};
 const percent=prior?phoneBattery(s):100;if(!paidReceipt)s.cash-=price;s.phone=true;normalizeDevices(s);
 const p=carried(s,'smartphone');p.model=id;p.charge=percent;p.price=retailPrice(id,shop);p.purchase={store:retailShop(shop).id,price,verified:true};
 // Only the physical model changes. Existing contacts, photos, messages, apps,
 // music preferences, wallet, and battery state remain on the same save.
 return {ok:true,price,item:p,model:d,tradeIn:prior?.id||null};
}
export function phoneBattery(s){const p=carried(s,'smartphone');return p?clampCharge(p.charge):0}
export function headset(s){if(!['earbuds','headphones'].includes(s.equippedHeadphones))return null;return (s.items||[]).some(i=>i?.type==='electronics'&&i.id===s.equippedHeadphones)?s.equippedHeadphones:null}
export function handsetState(s){const r=s.handsetState??={on:true,airplane:false,lineRevision:0,storyFlag:'normal'};r.on=r.on!==false;r.airplane=!!r.airplane;r.lineRevision=Math.max(0,Math.min(9999,Math.floor(Number(r.lineRevision)||0)));r.storyFlag=r.storyFlag==='service-notice'?'service-notice':'normal';return r}
export function setHandsetPower(s,on){const r=handsetState(s);if(on&&phoneBattery(s)<=.01)return false;r.on=!!on;return true}
export function setAirplane(s,on){const r=handsetState(s);if(!r.on)return false;r.airplane=!!on;return true}
export function resetStoryLine(s){const r=handsetState(s);if(!r.on||r.lineRevision>=9999)return false;r.lineRevision++;r.storyFlag='normal';return true}
export function canUsePhone(s){return !!carried(s,'smartphone')&&handsetState(s).on&&phoneBattery(s)>0.01}
export function canPlayMusic(s){return canUsePhone(s)&&!handsetState(s).airplane&&!!headset(s)}
export function buyDevice(s,id,shop=null,paidReceipt=null){if(!storeHas(id,shop))return {ok:false,reason:'unknown'};if(id==='smartphone')return phoneModel(s)?{ok:false,reason:'owned'}:buyPhoneModel(s,DEFAULT_PHONE,shop,paidReceipt);const list=normalizeDevices(s),d=DEVICES[id];if(!d||id==='old-phone')return {ok:false,reason:'unknown'};if(ownsDevice(s,id))return {ok:false,reason:'owned'};
 if(d.bag==='backpack'&&!['backpack','duffel'].includes(s.bag)||d.bag==='duffel'&&s.bag!=='duffel')return {ok:false,reason:'bag'};
 if(id!=='smartphone'&&list.length>=inventoryCapacity(s))return {ok:false,reason:'full'};
 const price=retailPrice(id,shop);if(paidReceipt?!claimPrepaid(s,paidReceipt,price):!Number.isFinite(s.cash)||s.cash<price)return {ok:false,reason:'cash'};if(!paidReceipt)s.cash-=price;
 const item=newItem(id);item.price=price;item.purchase={store:retailShop(shop).id,price,verified:true};list.push(item);
 if(['earbuds','headphones'].includes(id)&&!s.equippedHeadphones)s.equippedHeadphones=id;
 normalizeDevices(s);return {ok:true,price,item:carried(s,id)}
}
export function equipHeadset(s,id){if(id===null){s.equippedHeadphones=null;return true}if(!['earbuds','headphones'].includes(id)||!carried(s,id))return false;s.equippedHeadphones=id;return true}
export function powerBankTransfer(s){const p=carried(s,'smartphone'),b=carried(s,'power-bank');if(!p||!b)return {ok:false,reason:'missing'};const amount=Math.min(25,100-p.charge,b.charge);if(amount<=.01)return {ok:false,reason:b.charge<=.01?'empty':'full'};p.charge=clampCharge(p.charge+amount);b.charge=clampCharge(b.charge-amount);return {ok:true,amount,battery:p.charge,reserve:b.charge}}
export function chargeDevices(s){const p=carried(s,'smartphone'),b=carried(s,'power-bank');if(!p&&!b)return false;if(p)p.charge=100;if(b)b.charge=100;return true}
// Fixed app categories only: never capture messages, names, photos or text.
const APP_RATES=Object.freeze({'Home':.006,'Calls':.01,'Messages':.009,'Bank':.008,'Buzz':.013,'Shenanigans':.013,'Camera':.026,'Gallery':.016,'Music':.010,'Police Dispatch':.014,'Vehicle Power':.008,'Battery':.007,'Settings':.007,'Cabby':.012,'No Step':.012,'Garage':.009,'Missions':.009,'Side jobs':.009,'Stash':.009,'Contacts':.007,'Contracts':.009,'Citations':.008,'Web':.014,'Other':.009});
export function appCategory(app){return Object.hasOwn(APP_RATES,app)?app:app==='Profile'?'Buzz':app==='Photo'?'Gallery':app==='Public Safety'?'Web':app==='Stash · Side hustle'?'Stash':null}
export function batteryRate({music=false,screen=false,app=null}={}){return .0025+(music?.011:0)+(screen?(APP_RATES[appCategory(app)||'Other']):0)}
export function batteryUsage(s){
 const raw=s.batteryUsage||{},data={};for(const app of Object.keys(APP_RATES)){const n=Number(raw[app]);if(Number.isFinite(n)&&n>0)data[app]=Math.min(2592000,n)}
 s.batteryUsage=data;return data
}
export function recordUsage(s,seconds,{app=null,music=false}={}){
 if(!canUsePhone(s))return;const dt=Math.max(0,Math.min(10,Number(seconds)||0)),key=appCategory(app),data=batteryUsage(s);
 for(const category of new Set([key,music?'Music':null].filter(Boolean)))data[category]=Math.min(2592000,(data[category]||0)+dt)
}
export function drainBattery(s,seconds,usage={}){const p=carried(s,'smartphone');if(!p)return 0;if(!handsetState(s).on)return p.charge;const dt=Math.max(0,Math.min(10,Number(seconds)||0));p.charge=clampCharge(p.charge-batteryRate(usage)*dt*(handsetState(s).airplane?.66:1));return p.charge}
export function estimatedRuntime(s,usage={}){return Math.floor(phoneBattery(s)/(batteryRate(usage)*(handsetState(s).airplane?.66:1))/60)}


// Scarce vehicle equipment is deterministic by physical car identity. A registered
// garage record is authoritative across saves. Inspection doesn't reroll inventory.
const vehicleKit=new WeakMap();
function hash32(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0}
export function seededCharger(identity){const n=hash32('city-charge-v1:'+identity)%1000;if(n>=300)return null;return {type:Object.keys(PORTS)[Math.floor(n/100)],factory:true}}
export function chargeableVehicle(c){return !!c&&!c.dead&&!c.sunk&&!c.sinking&&!c.kind?.bike&&c.g?.parent!=null&&c.g.visible!==false}
function recordFor(s,c){return Number.isInteger(c?.reg)&&c.reg>=0?s.garage?.[c.reg]||null:null}
function streetKit(s,c){let k=vehicleKit.get(c);if(k?.save!==s){k={save:s,searched:false,charger:seededCharger([c.trafficId||'car',c.kindIndex??c.kind?.name??'',c.previousOwnerId??c.registeredOwnerId??''].join('|'))};vehicleKit.set(c,k)}return k}
export function vehicleCharger(s,c){if(!chargeableVehicle(c))return null;const record=recordFor(s,c);if(record){
  if(!Object.hasOwn(record,'charger')){const previous=vehicleKit.get(c);record.charger=previous?.save===s?previous.charger:seededCharger(['garage',c.reg,record.kind,record.color].join('|'));record.chargerSearched=previous?.save===s?!!previous.searched:false}
  return {charger:record.charger&&Object.hasOwn(PORTS,record.charger.type)?record.charger:null,searched:!!record.chargerSearched,registered:true}
 }
 const k=streetKit(s,c);return {charger:k.charger,searched:k.searched,registered:false}
}
export function inspectVehicle(s,c){const status=vehicleCharger(s,c);if(!status)return {ok:false,reason:'vehicle'};
 const record=recordFor(s,c);if(record)record.chargerSearched=true;else streetKit(s,c).searched=true;return {ok:true,...status,searched:true}}
export function installCarCharger(s,c,id){const status=vehicleCharger(s,c),record=recordFor(s,c),device=DEVICES[id];
 if(!status||!record)return {ok:false,reason:'registered'};if(!device?.port)return {ok:false,reason:'unknown'};
 const item=carried(s,id);if(!item)return {ok:false,reason:'missing'};if(status.charger?.type===device.port)return {ok:false,reason:'same'};
 s.items.splice(s.items.indexOf(item),1);record.charger={type:device.port,factory:false};record.chargerSearched=true;normalizeDevices(s);
 return {ok:true,charger:record.charger}
}
export function connectCarCharger(s,c){const kit=vehicleCharger(s,c),model=phoneModel(s);
 if(!model)return {ok:false,reason:'phone'};if(!kit?.searched)return {ok:false,reason:'search'};
 if(!kit.charger)return {ok:false,reason:'none'};if(model.port!==kit.charger.type)return {ok:false,reason:'mismatch'};
 return {ok:true,connection:{save:s,vehicle:c,model:model.id,type:kit.charger.type}}
}
export function activeVehicleCharge(s,current,c){if(!c||c.save!==s||current!==c.vehicle||!chargeableVehicle(current))return false;const model=phoneModel(s),kit=vehicleCharger(s,current);return !!(model&&model.id===c.model&&kit?.searched&&kit.charger?.type===model.port&&model.port===c.type)}
export function chargeFromVehicle(s,current,c,seconds){if(!activeVehicleCharge(s,current,c))return {ok:false,reason:'disconnected'};const p=carried(s,'smartphone'),dt=Math.max(0,Math.min(10,Number(seconds)||0));p.charge=clampCharge(p.charge+dt*.18);return {ok:true,battery:p.charge}}

// Automatic connection: the player must already be seated in the actual vehicle.
// Type-C input on this power bank cannot magically draw from other connectors.
export function automaticVehiclePower(s,current){
 const kit=vehicleCharger(s,current),model=phoneModel(s),p=carried(s,'smartphone'),bank=carried(s,'power-bank'),type=kit?.charger?.type;
 return {phone:!!(type&&p&&model?.port===type),bank:!!(type&&bank&&DEVICES['power-bank'].input===type),type:type||null}
}
export function automaticVehicleCharge(s,current,seconds){
 const power=automaticVehiclePower(s,current),dt=Math.max(0,Math.min(10,Number(seconds)||0)),p=carried(s,'smartphone'),bank=carried(s,'power-bank');
 if(power.phone)p.charge=clampCharge(p.charge+dt*.18);
 if(power.bank)bank.charge=clampCharge(bank.charge+dt*.10);
 return {...power,battery:p?.charge||0,reserve:bank?.charge||0}
}

// Fictional city telecom subscription, no external payment or personal details.
// A plan pays for the current calendar month once; plan changes take effect at
// the following renewal, cancellation preserves the already-paid month.
export const PHONE_PLANS=Object.freeze({
 basic:Object.freeze({name:'Basic',price:1,speed:2,delay:650}),
 standard:Object.freeze({name:'Standard',price:3,speed:15,delay:280}),
 premium:Object.freeze({name:'Premium',price:5,speed:50,delay:80})
});
export const validPlan=id=>Object.hasOwn(PHONE_PLANS,id);
const monthSafe=x=>typeof x==='string'&&/^\d{4,6}-(0[1-9]|1[0-2])$/.test(x);
export function serviceState(s){
 const raw=s.phoneService||{},state=raw.version===1?raw:{version:1,plan:null,paidPlan:null,paidMonth:null,attemptMonth:null,autopay:false,wifi:true,data:true};
 if(!validPlan(state.plan))state.plan=null;if(!validPlan(state.paidPlan))state.paidPlan=null;if(!monthSafe(state.paidMonth))state.paidMonth=null;if(!monthSafe(state.attemptMonth))state.attemptMonth=null;
 state.autopay=!!state.autopay;state.wifi=state.wifi!==false;state.data=state.data!==false;s.phoneService=state;return state
}
export function fallbackMonth(s){const d=new Date(Date.UTC(2018,3,27,16)+Math.floor(Math.max(0,Number(s.clock)||0)*1.5+1e-8)*60000);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')}
export function activePlan(s,month){const r=serviceState(s);return r.paidMonth===month&&validPlan(r.paidPlan)?PHONE_PLANS[r.paidPlan]:null}
export function setPlan(s,id,autopay=false){if(id!==null&&!validPlan(id))return false;const r=serviceState(s);r.plan=id;r.autopay=!!id&&autopay;return true}
export function payService(s,month,{method='cash',automatic=false}={}){
 const r=serviceState(s);if(!monthSafe(month))return {ok:false,reason:'month'};if(r.paidMonth===month)return {ok:false,reason:'paid'};if(!r.plan)return {ok:false,reason:'plan'};
 if(automatic&&(!r.autopay||method!=='bank'||r.attemptMonth===month))return {ok:false,reason:'attempted'};
 if(automatic)r.attemptMonth=month;
 const p=PHONE_PLANS[r.plan],key=method==='bank'?'bank':'cash';if(!Number.isFinite(s[key])||s[key]<p.price)return {ok:false,reason:'funds',price:p.price};
 s[key]-=p.price;r.paidMonth=month;r.paidPlan=r.plan;r.attemptMonth=month;return {ok:true,price:p.price,plan:r.paidPlan,month}
}
export function networkState(s,month,wifiAvailable=false){
 const r=serviceState(s),p=activePlan(s,month),h=handsetState(s);if(!h.on)return {online:false,label:'Powered off',speed:0,delay:0};if(s.phone&&phoneBattery(s)<=.01)return {online:false,label:'Battery empty',speed:0,delay:0};if(h.airplane)return {online:false,label:'Airplane mode',speed:0,delay:0};return r.wifi&&wifiAvailable?{online:true,label:'Wi-Fi',speed:100,delay:50}:r.data&&p?{online:true,label:p.name+' data',speed:p.speed,delay:p.delay}:{online:false,label:'Offline',speed:0,delay:0}
}

export function addUnverifiedDevice(s,modelId){if(!modelSafe(modelId)||!Array.isArray(s.items)||s.items.length>=inventoryCapacity(s))return null;
 const key='unverified:'+modelId;if(s.items.some(i=>i.id===key&&i.type==='sealed-device'))return null;
 const item={id:key,type:'sealed-device',name:'Sealed story device · '+PHONE_MODELS[modelId].brand+' '+PHONE_MODELS[modelId].model,model:modelId,price:0,locked:true,c:'#6a7180'};s.items.push(item);return item}
export function residentDevicePurchase(memory,record,shop,taskId,at=0){
 if(!record||record.role!=='civilian'||!Number.isInteger(record.id)||memory?.deceased||!shop||retailShop(shop).type!=='electronics'||!taskId)return {ok:false,reason:'invalid'};
 const state=memory.retailDevices??={items:[],receipts:[]};if(!Array.isArray(state.items)||!Array.isArray(state.receipts))return {ok:false,reason:'invalid'};
 if(state.receipts.some(x=>x.taskId===taskId)||state.items.length>=6)return {ok:false,reason:'owned'};
 const catalog=[...Object.keys(PHONE_MODELS).filter(()=>!state.items.some(x=>modelSafe(x.id))),...['earbuds','headphones','power-bank','laptop','computer']].filter(id=>!state.items.some(x=>x.id===id)),cash=Number(memory.cash??record.cash)||0;
 const options=catalog.filter(id=>retailPrice(id,shop)<=cash);if(!options.length)return {ok:false,reason:'funds'};
 const selected=options[hash32(record.id+':'+taskId)%options.length],price=retailPrice(selected,shop),model=PHONE_MODELS[selected],item={id:selected,name:model?model.brand+' '+model.model:DEVICES[selected].name,price,store:retailShop(shop).id,verified:true};
 memory.cash=cash-price;state.items.push(item);state.receipts.push({taskId:String(taskId).slice(0,100),item:item.id,price,store:item.store,at:Number(at)||0});state.receipts=state.receipts.slice(-12);return {ok:true,price,item}
}
