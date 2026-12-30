// Owned clothes and portable outfit presets. These are combinations of clothing
// already purchased in Threads, not items awarded by saving a preset.
import {G,panel,say,save} from './city3d.js?v=311';
export const SLOTS=Object.freeze(['shirt','pants','shoes','hat','glasses','mask','belt','necklace']);
const labels={shirt:'Top',pants:'Pants',shoes:'Shoes',hat:'Headwear',glasses:'Eyewear',mask:'Face covering',belt:'Belt',necklace:'Necklace'};
const defaultFit='Release fit',safeColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export function normalizeLook(look={}){const next={};for(const k of SLOTS)if(safeColor(look?.[k]))next[k]=look[k];return next}
export function outfit(s){return {fit:typeof s.fit==='string'?s.fit:defaultFit,look:normalizeLook(s.look)}}
const signature=o=>JSON.stringify(outfit(o));
function ownedName(s,type,color){return (s.wardrobe||[]).find(i=>i.type===type&&i.c===color)?.name}
export function outfitLabel(s,o=outfit(s)){return SLOTS.map(k=>ownedName(s,k,o.look?.[k])).filter(Boolean).join(' / ')||o.fit||defaultFit}
export function addPreset(s,list,limit){if(!Array.isArray(list)||list.length>=limit)return {ok:false,reason:'full'};const o=outfit(s);if(list.some(p=>signature(p)===signature(o)))return {ok:false,reason:'same'};list.push(o);return {ok:true,outfit:o}}
export function equipPreset(s,o){if(!o||typeof o!=='object')return false;const look=normalizeLook(o.look),owned=Array.isArray(s.wardrobe)?s.wardrobe:[];if(Object.entries(look).some(([k,c])=>!owned.some(i=>i.type===k&&i.c===c)))return false;s.fit=o.fit||defaultFit;s.look=look;return true}
export function bagPresets(s){return s.bag==='backpack'||s.bag==='duffel'?(s.bagOutfits??=[]):null}
export function bagLimit(s){return s.bag==='duffel'?6:s.bag==='backpack'?3:0}
// A saved registered garage slot is authoritative across loads. Street cars
// retain the bundle with that physical car object while it is in the simulation;
// don't treat recycled traffic mesh IDs as a different person's persistent trunk.
const streetBundles=new WeakMap();
export function vehiclePresets(s,c){if(!c||c.dead||c.sunk)return null;if(Number.isInteger(c.reg)&&c.reg>=0){
 const reg=s.garage?.[c.reg];if(reg){const list=reg.outfits??=[];const old=streetBundles.get(c);if(old?.save===s){for(const p of old.list)if(list.length<6&&!list.some(q=>signature(q)===signature(p)))list.push(p);streetBundles.delete(c)}return list}}
 let old=streetBundles.get(c);if(old?.save!==s){old={save:s,list:[]};streetBundles.set(c,old)}return old.list;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),me=()=>G.hero.position;
export function accessibleCars(){if(G.car||G.ride)return [G.car||G.ride].filter(c=>!c.kind?.bike&&!c.dead&&!c.sunk);return (G.cars||[]).filter(c=>c.g?.parent&&c.g.visible!==false&&!c.kind?.bike&&!c.dead&&!c.sunk&&(c.reg!=null||c.mine||!c.driver||c.parked)&&Math.abs(c.v||c.roll||0)<1&&Math.abs(c.g.position.y-me().y)<1.8&&distance(c.g.position,me())<5).sort((a,b)=>distance(a.g.position,me())-distance(b.g.position,me())).slice(0,5)}
const carName=c=>c.kind?.name+(c.reg!=null?' #'+(c.reg+1):c===G.ride?' · ride':' · nearby');
const descriptionColor=(k,s,profile)=>normalizeLook(s.look)[k]||({shirt:profile.online&&profile.shirt?profile.shirt:s.fit==='Streetwear'?'#22b8a6':s.fit==='Designer'?'#d9b23a':'#d96b2b',pants:profile.pants,shoes:profile.shoe})[k];
const colorNames=[['black',12,12,12],['white',239,239,239],['gray',130,133,137],['brown',91,57,39],['tan',182,154,109],['red',178,29,43],['orange',217,107,43],['yellow',221,185,49],['green',54,117,70],['teal',35,162,145],['blue',37,91,158],['purple',124,75,173],['pink',231,118,163]];
export function colorName(value){if(!safeColor(value))return '';const rgb=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16));let best='',d=Infinity;for(const [name,...c] of colorNames){const q=c.reduce((v,x,i)=>v+(x-rgb[i])**2,0);if(q<d){d=q;best=name}}return best}
export function describeLook(s,profile={}){return Object.fromEntries(SLOTS.map(k=>[k,colorName(descriptionColor(k,s,profile))]).filter(([,c])=>c))}
export function installWardrobe({apply,inspect}){
 const current=()=>G.s;
 function notify(){apply?.();save();G.events?.emit?.('player-outfit',{look:normalizeLook(current().look)});}
 const wear=item=>{const s=current();if(!SLOTS.includes(item?.type)||!safeColor(item.c)||!(s.wardrobe||[]).some(i=>i.type===item.type&&i.c===item.c))return false;(s.look??={})[item.type]=item.c;notify();return true};
 const restore=o=>{if(!equipPreset(current(),o)){say('That outfit includes clothing you no longer own.');return false}notify();return true};
 function slotMenu(k){const s=current(),own=(s.wardrobe||[]).filter(i=>i.type===k);panel(labels[k],own.length?'Choose from your purchased clothing.':'No purchased items for this slot. Browse Threads.',[...own.map(o=>[(s.look?.[k]===o.c?'✓ ':'')+o.name,()=>{wear(o);slotMenu(k)}]),['Default / remove',()=>{delete (s.look??={})[k];notify();slotMenu(k)}],['Back to closet',closet]])}
 function closet(){const s=current();panel('Wardrobe · entire outfit',outfitLabel(s),[...SLOTS.map(k=>[labels[k]+': '+(ownedName(s,k,s.look?.[k])||'Default / none'),()=>slotMenu(k)]),...(inspect?[['Inspect current outfit',inspect]]:[]),['Reset to release fit',()=>{s.look={};s.fit=defaultFit;notify();closet()}],['Outfit storage',openStorage]])}
 function storageContext(kind,c){const s=current();if(kind==='bag'){const list=bagPresets(s);return list&&{list,max:bagLimit(s),title:s.bag==='duffel'?'Duffel wardrobe':'Backpack wardrobe',note:'Carried with your purchased bag.'}}
 if(kind==='car'&&accessibleCars().includes(c)){const list=vehiclePresets(s,c);return list&&{list,max:6,title:carName(c)+' wardrobe',note:c.reg!=null?'Saved with this registered vehicle.':'Kept in this vehicle while it remains in the city. Register it to save across loads.'}}
 return null;}
 function storage(kind,c){const a=storageContext(kind,c);if(!a)return say('Your bag or vehicle is no longer accessible.');const s=current();panel(a.title,a.note+' '+a.list.length+'/'+a.max+' slots.',[
 ['Save current outfit',()=>{const check=storageContext(kind,c);if(!check)return say('Storage unavailable.');const result=addPreset(s,check.list,check.max);if(result.ok){if(kind==='car')c.trafficRetained=true;save();say('Outfit saved.')}else say(result.reason==='same'?'Already saved here.':'Outfit storage is full.');storage(kind,c)}],
 ...a.list.flatMap((o,i)=>[[`Wear ${i+1}: ${outfitLabel(s,o)}`,()=>{if(storageContext(kind,c)?.list.includes(o))restore(o);storage(kind,c)}],[`Remove saved outfit ${i+1}`,()=>{const b=storageContext(kind,c);if(b?.list.includes(o)){b.list.splice(b.list.indexOf(o),1);save()}storage(kind,c)}]]),['Back to storage',openStorage]])}
 function openStorage(){const s=current(),vehicles=accessibleCars();panel('Outfit storage','Save combinations of clothing in an owned backpack or nearby vehicle. Registered car wardrobes persist in saves.',[
 ...(bagPresets(s)?[[s.bag==='duffel'?'Duffel wardrobe':'Backpack wardrobe',()=>storage('bag')]]:[['No bag owned · shop at Threads',()=>say('Purchase a backpack or duffel bag at Threads.')]]),
 ...vehicles.map(c=>[carName(c),()=>storage('car',c)]),['Back to closet',closet]])}
 function maskChoice(){const s=current(),owned=(s.wardrobe||[]).find(o=>o.type==='mask'&&safeColor(o.c));if(!owned)return null;return [s.look?.mask?'Remove face covering':'Wear owned face covering',()=>{const q=current();if(q.look?.mask){delete q.look.mask;notify()}else wear(owned)}]}
 G.wardrobe={closet,openStorage,storage,wear,restore,maskChoice,refresh:()=>apply?.(),get current(){return outfit(current())},get description(){return describeLook(current(),{...(G.hero.h7?.profile||{}),online:!!G.onlineMode})},get label(){return outfitLabel(current())},get packCount(){return bagPresets(current())?.length??0}};
 return G.wardrobe;
}
