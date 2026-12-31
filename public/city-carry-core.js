// Entirely fictional Maverick City economy/state. These are game UI rules,
// not laws, screening procedures or advice for acquiring or carrying real weapons.
import {FIREARM_IDS,twoHanded} from './city-weapon-catalog.js?v=317';
export const GAME_GEAR=FIREARM_IDS;
const LARGE=new Set(GAME_GEAR.filter(twoHanded)),COMPACT=new Set(GAME_GEAR.filter(id=>!twoHanded(id)));
export const PERMIT_FEE=25;
export const GAME_QUIZ=Object.freeze([
 {question:'Which Maverick City screen changes your character’s selected equipment?',options:['The equipment wheel','The taxi map','The weather display'],correct:0},
 {question:'The game prompts you to stop a practice drill. Which menu lets you pause play?',options:['The contacts list','The pause menu','The stock exchange'],correct:1},
 {question:'Does a fictional equipment permit erase consequences for harming another character?',options:['Yes, always','Only during a mission','No, normal game consequences still apply'],correct:2},
 {question:'Where can you review the game permit and purchase receipts?',options:['Personal gear / wallet','A vehicle mirror','The radio playlist'],correct:0}
]);
export function gearState(s){let g=s.gameGear;if(!g||typeof g!=='object'||Array.isArray(g))g=s.gameGear={};if(!Array.isArray(g.receipts))g.receipts=[];if(g.receipts.length>40)g.receipts=g.receipts.slice(-40);if(!g.vendors||typeof g.vendors!=='object'||Array.isArray(g.vendors))g.vendors={};g.seq=Math.max(0,Math.floor(Number(g.seq)||0));return g}
export function permitStatus(s){const g=gearState(s);if(g.review==='pending')return {active:false,reason:'Game services review pending',permit:g.permit||null};const p=g.permit;return p?.kind==='maverick-game-carry'&&p.active===true&&typeof p.id==='string'?{active:true,reason:'Game permit active',permit:p}:{active:false,reason:'Game permit not issued',permit:null}}
export function issueGamePermit(s,answers){const g=gearState(s);if(permitStatus(s).active)return {ok:true,existing:true,permit:g.permit};if(g.review==='pending')return {ok:false,reason:'Game services review pending'};if(!Array.isArray(answers)||answers.length!==GAME_QUIZ.length||GAME_QUIZ.some((q,i)=>q.correct!==answers[i]))return {ok:false,reason:'Complete the game quiz'};if(!Number.isFinite(s.cash)||s.cash<PERMIT_FEE)return {ok:false,reason:'Not enough game credits'};s.cash-=PERMIT_FEE;const p=g.permit={id:'MC-GEAR-'+String(++g.seq).padStart(5,'0'),kind:'maverick-game-carry',active:true,issuedAt:Number(s.clock)||0};return {ok:true,permit:p}}
export function vendorStatus(s,id='ammo-supply'){const q=gearState(s).vendors[String(id)]||{};return {id:String(id),licensed:q.licensed!==false,review:q.review==='pending'?'pending':'clear'}}
export function purchaseCheck(s,id='ammo-supply',{licensed=true,review='clear'}={}){const vendor=vendorStatus(s,id);if(!licensed||!vendor.licensed)return {ok:false,reason:'This game vendor is not licensed'};if(review==='pending'||vendor.review==='pending')return {ok:false,reason:'Game vendor review pending'};const permit=permitStatus(s);return {ok:true,permit:permit.active?permit.permit:null,vendor}}
export function recordGamePurchase(s,{item,amount,quantity=1,vendor='ammo-supply',permitId=null,quality=null,paymentSource=null,paymentId=null}={}){if(typeof item!=='string'||!GAME_GEAR.some(w=>item===w||item==='Ammo for '+w||item.startsWith(w+' · '))||!Number.isFinite(amount)||amount<=0||Math.floor(amount)!==amount)return null;const g=gearState(s),record={id:'MC-RECEIPT-'+String(++g.seq).padStart(6,'0'),item,amount,quantity:Math.max(1,Math.min(200,Math.floor(quantity)||1)),vendor:String(vendor).slice(0,100),permitId:typeof permitId==='string'?permitId:null,issuedAt:Number(s.clock)||0,gameAcknowledged:true,quality:typeof quality==='string'?quality:null,paymentSource:typeof paymentSource==='string'?paymentSource:null,paymentId:typeof paymentId==='string'?paymentId:null};g.receipts.push(record);if(g.receipts.length>40)g.receipts=g.receipts.slice(-40);return record}
export function carriedGameGear(s){const own=Array.isArray(s.owned)?s.owned:[],g=gearState(s),current=s.weapon||'Fists';if(own.includes(current)&&LARGE.has(current))g.lastLarge=current;if(own.includes(current)&&COMPACT.has(current))g.lastCompact=current;const choose=(set,last)=>own.includes(last)&&last!==current&&set.has(last)?last:own.find(x=>x!==current&&set.has(x))||null;return {back:choose(LARGE,g.lastLarge),hip:choose(COMPACT,g.lastCompact),current,permit:permitStatus(s).active}}

// Retail inventory is a fictional per-save storefront. Tiers are cosmetic
// product grades, never alterations to item performance or real-world gear.
const stockHash=value=>{let n=2166136261;for(const c of String(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0};
const stockDay=s=>Math.max(0,Math.floor((Number(s.clock)||0)/960));
const stockKey=k=>String(k).slice(0,100);
export function inventoryQuote(s,id,sku,base){if(!Number.isSafeInteger(base)||base<1||!sku)return null;const g=gearState(s),key=stockKey(id),item=stockKey(sku),day=stockDay(s);g.inventory??={};const branch=g.inventory[key]??={};let q=branch[item];
 if(!q||!Number.isInteger(q.day)||day>q.day){const seed=stockHash(key+':'+item),standard=key==='ammo-supply',quality=['Standard','Display grade','Collector finish'][standard?0:seed%3],rate=standard?1:[.9,1,1.12][(seed>>>4)%3],available=standard?4:1+(seed+day)%4;q=branch[item]={day,available,price:Math.max(1,Math.round(base*rate)),quality,revision:0}}
 return {vendor:key,sku:item,day:q.day,stock:q.available,price:q.price,quality:q.quality,revision:q.revision}
}
export function consumeInventory(s,quote,base){if(!quote)return false;const fresh=inventoryQuote(s,quote.vendor,quote.sku,base);if(!fresh||fresh.day!==quote.day||fresh.revision!==quote.revision||fresh.price!==quote.price||fresh.stock<1)return false;const item=gearState(s).inventory[fresh.vendor][fresh.sku];item.available--;item.revision++;return true}
