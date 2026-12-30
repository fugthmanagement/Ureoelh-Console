// Fictional inventory devices. Actual owned items are stored in the existing
// inventory array; legacy electronics strings migrate once without charging.
export const DEVICES=Object.freeze({
 'old-phone':{name:'Old phone',price:0},smartphone:{name:'Smartphone',price:45},earbuds:{name:'Earbuds',price:18},headphones:{name:'Headphones',price:28},'power-bank':{name:'Power bank',price:22},laptop:{name:'Laptop computer',price:160,bag:'backpack'},computer:{name:'Desktop computer',price:240,bag:'duffel'}
});
export const inventoryCapacity=s=>({none:4,backpack:14,duffel:30})[s.bag||'none']||4;
export const isPhone=i=>i?.type==='electronics'&&['old-phone','smartphone'].includes(i.id);
const safe=id=>Object.hasOwn(DEVICES,id);
const newItem=id=>({id,type:'electronics',name:DEVICES[id].name,price:DEVICES[id].price,c:'#44566b',...(['smartphone','power-bank'].includes(id)?{charge:100}:{})});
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
 const seen=new Set;for(const box of stores(s))for(let i=0;i<box.length;i++){const it=box[i];if(it?.type!=='electronics'||!safe(it.id))continue;if(seen.has(it.id)){box.splice(i--,1);continue}seen.add(it.id);it.name=DEVICES[it.id].name;if(['smartphone','power-bank'].includes(it.id))it.charge=clampCharge(it.charge)}
 if(!list.some(i=>i.id===s.equippedHeadphones&&['earbuds','headphones'].includes(i.id)))s.equippedHeadphones=null;
 s.electronics=[...new Set(stores(s).flat().filter(i=>i?.type==='electronics'&&!isPhone(i)).map(i=>i.name))];
 return list;
}
export function carried(s,id){return normalizeDevices(s).find(i=>i?.type==='electronics'&&i.id===id)||null}
export function ownsDevice(s,id){normalizeDevices(s);return !!find(s,id)}
export function phoneBattery(s){const p=carried(s,'smartphone');return p?clampCharge(p.charge):0}
export function headset(s){if(!['earbuds','headphones'].includes(s.equippedHeadphones))return null;return (s.items||[]).some(i=>i?.type==='electronics'&&i.id===s.equippedHeadphones)?s.equippedHeadphones:null}
export function canUsePhone(s){return !!carried(s,'smartphone')&&phoneBattery(s)>0.01}
export function canPlayMusic(s){return canUsePhone(s)&&!!headset(s)}
export function buyDevice(s,id){const list=normalizeDevices(s),d=DEVICES[id];if(!d||id==='old-phone')return {ok:false,reason:'unknown'};if(ownsDevice(s,id))return {ok:false,reason:'owned'};
 if(d.bag==='backpack'&&!['backpack','duffel'].includes(s.bag)||d.bag==='duffel'&&s.bag!=='duffel')return {ok:false,reason:'bag'};
 if(id!=='smartphone'&&list.length>=inventoryCapacity(s))return {ok:false,reason:'full'};
 if(!Number.isFinite(s.cash)||s.cash<d.price)return {ok:false,reason:'cash'};s.cash-=d.price;
 if(id==='smartphone'){s.phone=true;normalizeDevices(s)}else list.push(newItem(id));
 if(['earbuds','headphones'].includes(id)&&!s.equippedHeadphones)s.equippedHeadphones=id;
 normalizeDevices(s);return {ok:true,price:d.price,item:carried(s,id)}
}
export function equipHeadset(s,id){if(id===null){s.equippedHeadphones=null;return true}if(!['earbuds','headphones'].includes(id)||!carried(s,id))return false;s.equippedHeadphones=id;return true}
export function powerBankTransfer(s){const p=carried(s,'smartphone'),b=carried(s,'power-bank');if(!p||!b)return {ok:false,reason:'missing'};const amount=Math.min(25,100-p.charge,b.charge);if(amount<=.01)return {ok:false,reason:b.charge<=.01?'empty':'full'};p.charge=clampCharge(p.charge+amount);b.charge=clampCharge(b.charge-amount);return {ok:true,amount,battery:p.charge,reserve:b.charge}}
export function chargeDevices(s){const p=carried(s,'smartphone'),b=carried(s,'power-bank');if(!p&&!b)return false;if(p)p.charge=100;if(b)b.charge=100;return true}
export function drainBattery(s,seconds,{music=false,screen=false}={}){const p=carried(s,'smartphone');if(!p)return 0;const dt=Math.max(0,Math.min(10,Number(seconds)||0)),rate=.0025+(music?.011:0)+(screen?.01:0);p.charge=clampCharge(p.charge-rate*dt);return p.charge}
