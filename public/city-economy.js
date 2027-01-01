import {spendGameCash,creditGameCash,cleanCash,spendCleanCash} from './city-campaign-money.js?v=323';
// Maverick City fictional money ledger. All balances and prices are integer game dollars.
export const BANKS=['Harbor Trust','Neon Credit Union','Vault & Co'];
export const COMPANIES=[
 {id:'MVT',name:'Maverick Transit',base:32,sector:'transport'},
 {id:'NSP',name:'Neon Street Products',base:24,sector:'retail'},
 {id:'SAE',name:'S.A.E. Electronics',base:45,sector:'technology'},
 {id:'HBL',name:'Harbor Building League',base:61,sector:'property'}
];
const cap=1e12, integer=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(cap,Math.floor(Number(v)))):0;
const signed=v=>Number.isFinite(Number(v))?Math.max(-cap,Math.min(cap,Math.floor(Number(v)))):0;
const attached=new WeakSet();
const sum=e=>BANKS.reduce((n,k)=>n+integer(e.accounts[k]),0);
const primary=e=>BANKS.includes(e.active)&&Object.hasOwn(e.accounts,e.active)?e.active:BANKS.find(k=>Object.hasOwn(e.accounts,k))||BANKS[0];
function distribute(e,delta){delta=signed(delta);const k=primary(e);e.active=k;e.accounts[k]??=0;
 if(delta>=0){if(sum(e)+delta>cap)return false;e.accounts[k]+=delta;return true}
 if(sum(e)<-delta)return false;
 let left=-delta;for(const a of [k,...BANKS.filter(b=>b!==k)]){const v=Math.min(left,integer(e.accounts[a]));if(Object.hasOwn(e.accounts,a))e.accounts[a]-=v;left-=v;if(!left)break}return true}
export function wallet(s){
 if(attached.has(s))return s.economy;
 const legacy=integer(s.bank),old=s.economy,e=old&&old.version===1?old:{version:1,accounts:{},active:BANKS.includes(s.bankName)?s.bankName:BANKS[0],positions:{},prices:{},news:[],eventClock:{}};
 e.accounts??={};e.positions??={};e.prices??={};e.news??=[];e.eventClock??={};
 let remaining=cap;for(const k of BANKS)if(Object.hasOwn(e.accounts,k)){e.accounts[k]=Math.min(remaining,integer(e.accounts[k]));remaining-=e.accounts[k]}
 if(!old||old.version!==1)e.accounts[e.active]=legacy;
 e.active=primary(e);e.accounts[e.active]??=0;
 for(const c of COMPANIES){e.prices[c.id]=Math.max(1,Math.min(c.base*5,integer(e.prices[c.id]??c.base)));e.positions[c.id]=integer(e.positions[c.id])}
 s.economy=e;s.cash=integer(s.cash);
 // Existing jobs and courts read/write this legacy total. Keep all money in one ledger.
 Object.defineProperty(s,'bank',{enumerable:true,configurable:true,get:()=>sum(e),set:v=>{const next=integer(v);distribute(e,next-sum(e))}});
 Object.defineProperty(s,'bankName',{enumerable:true,configurable:true,get:()=>e.active,set:k=>{if(BANKS.includes(k)){e.accounts[k]??=0;e.active=k}}});
 attached.add(s);return e
}
export function totals(s){const e=wallet(s),portfolio=COMPANIES.reduce((n,c)=>n+e.positions[c.id]*e.prices[c.id],0);return {cash:integer(s.cash),bank:sum(e),portfolio}}
export function openAccount(s,k){const e=wallet(s);if(!BANKS.includes(k))return false;e.accounts[k]??=0;e.active=k;return true}
const SOURCES=['wages','questionable','cheat','unknown'],emptySource=()=>({wages:0,questionable:0,cheat:0,unknown:0});
function addParts(a,b){for(const k of SOURCES)a[k]+=integer(b?.[k]);return a}
function bankLots(e,k){const store=e.bankProvenance??={},q=store[k]??=[];const clean=q.filter(x=>x&&SOURCES.includes(x.kind)&&integer(x.amount)>0).map(x=>({kind:x.kind,amount:integer(x.amount)}));store[k]=clean;let delta=integer(e.accounts[k])-clean.reduce((n,b)=>n+b.amount,0);if(delta>0)clean.push({kind:'unknown',amount:delta});else if(delta<0){for(const b of clean){const n=Math.min(b.amount,-delta);b.amount-=n;delta+=n;if(!delta)break}}return store[k]=clean.filter(b=>b.amount>0)}
function appendBank(e,k,parts){const q=bankLots(e,k);for(const name of SOURCES){const amount=integer(parts?.[name]);if(!amount)continue;const tail=q.at(-1);if(tail?.kind===name)tail.amount+=amount;else q.push({kind:name,amount})}while(q.length>48){const a=q.shift(),b=q.shift();q.unshift({kind:a.kind===b.kind?a.kind:'unknown',amount:a.amount+b.amount})}}
function takeBank(e,k,amount){const q=bankLots(e,k),out=emptySource();let left=amount;for(const b of q){const n=Math.min(left,b.amount);b.amount-=n;left-=n;out[b.kind]+=n;if(!left)break}if(left)out.unknown+=left;e.bankProvenance[k]=q.filter(b=>b.amount>0);return out}
function cleanBank(e,k){return bankLots(e,k).reduce((n,b)=>n+(b.kind==='wages'?b.amount:0),0)}
function takeCleanBank(e,k,amount){const q=bankLots(e,k);let left=amount;for(const b of q){if(b.kind!=='wages')continue;const n=Math.min(b.amount,left);b.amount-=n;left-=n;if(!left)break}e.bankProvenance[k]=q.filter(b=>b.amount>0);return {...emptySource(),wages:amount}}
export function cleanFunds(s){const e=wallet(s);return {cash:cleanCash(s),bank:BANKS.reduce((n,k)=>n+cleanBank(e,k),0),total:cleanCash(s)+BANKS.reduce((n,k)=>n+cleanBank(e,k),0)}}
function creditCashParts(s,parts){for(const k of SOURCES){const n=integer(parts[k]);if(n){const before=integer(s.cash);s.cash=before+n;creditGameCash(s,n,k,before)}}}
export function transfer(s,kind,k,amount){
 const e=wallet(s);if(!Object.hasOwn(e.accounts,k)||!BANKS.includes(k)||!Number.isSafeInteger(amount)||amount<=0)return false;
 const cash=integer(s.cash);
 if(kind==='deposit'&&cash>=amount&&sum(e)+amount<=cap){const source=spendGameCash(s,amount);appendBank(e,k,source);s.cash=cash-amount;e.accounts[k]+=amount;return true}
 if(kind==='withdraw'&&e.accounts[k]>=amount&&cash+amount<=cap){const source=takeBank(e,k,amount);e.accounts[k]-=amount;creditCashParts(s,source);return true}return false
}
export function trade(s,kind,id,count){
 const e=wallet(s),p=e.prices[id],balance=e.accounts[e.active];if(!COMPANIES.some(c=>c.id===id)||!Number.isSafeInteger(count)||count<=0)return false;
 const cost=p*count;if(!Number.isSafeInteger(cost)||cost>cap)return false;
 if(kind==='buy'&&balance>=cost&&e.positions[id]+count<=cap){e.accounts[e.active]-=cost;e.positions[id]+=count;return true}
 if(kind==='sell'&&e.positions[id]>=count&&sum(e)+cost<=cap){e.positions[id]-=count;e.accounts[e.active]+=cost;return true}return false
}
export function marketEvent(s,{kind,sector,amount=1,clock=0}={}){
 const e=wallet(s),valid=['shopping','business-sale','business-open','traffic-disruption','business-disruption','property-income'];if(!valid.includes(kind))return false;
 const target=sector||({shopping:'retail','traffic-disruption':'transport','property-income':'property'}[kind]);const c=COMPANIES.find(c=>c.sector===target);if(!c)return false;
 const t=Number.isFinite(clock)?clock:0,key=kind+':'+c.id;if(Object.hasOwn(e.eventClock,key)&&t-e.eventClock[key]<10)return false;
 e.eventClock[key]=t;const prev=e.prices[c.id],delta=(['traffic-disruption','business-disruption'].includes(kind)?-1:1)*Math.max(1,Math.min(3,Math.floor(integer(amount)/100)||1));e.prices[c.id]=Math.max(1,Math.min(c.base*5,prev+delta));
 if(prev!==e.prices[c.id]){e.news.unshift({name:c.name,kind,from:prev,to:e.prices[c.id],clock:t});e.news.length=Math.min(12,e.news.length)}return true
}

// Explicit in-game payment sources. All amounts are fictional integer game
// dollars; no real bank/payment details, automatic fallback or overdraft.
const safeAmount=v=>Number.isSafeInteger(v)&&v>0&&v<=cap;
function payments(s){const e=wallet(s);e.receipts=Array.isArray(e.receipts)?e.receipts.slice(-80):[];e.paySeq=Math.max(0,Math.floor(Number(e.paySeq)||0));return e}
export function paymentSources(s,amount){const e=wallet(s),n=safeAmount(amount)?amount:Infinity,rows=[{id:'cash',label:'Cash',available:integer(s.cash),enabled:integer(s.cash)>=n},...BANKS.filter(k=>Object.hasOwn(e.accounts,k)).map(k=>({id:'bank:'+k,label:k,available:integer(e.accounts[k]),enabled:integer(e.accounts[k])>=n}))];if(rows.filter(r=>r.id.startsWith('bank:')).length>1)rows.push({id:'bank-total',label:'Combined bank balances',available:sum(e),enabled:sum(e)>=n});return rows}
export function paymentReceipt(s,id){return payments(s).receipts.find(r=>r.id===id)||null}
export function chargePayment(s,amount,source='cash',{description='Game purchase',key=null}={}){if(!safeAmount(amount))return {ok:false,reason:'amount'};const e=payments(s),prior=key&&e.receipts.find(r=>r.key===key);if(prior)return {ok:false,reason:'duplicate',receipt:prior};const eligible=paymentSources(s,amount).find(r=>r.id===source&&r.enabled);if(!eligible)return {ok:false,reason:'funds'};let allocation=[],provenance=emptySource();if(source==='cash'){const part=spendGameCash(s,amount);s.cash-=amount;allocation=[{source:'cash',amount,provenance:part}];addParts(provenance,part)}else if(source==='bank-total'){let left=amount;for(const k of [primary(e),...BANKS.filter(b=>b!==primary(e))]){const take=Math.min(left,integer(e.accounts[k]));if(take>0){const part=takeBank(e,k,take);e.accounts[k]-=take;allocation.push({source:'bank:'+k,amount:take,provenance:part});addParts(provenance,part);left-=take}if(!left)break}}else{const k=source.slice(5);const part=takeBank(e,k,amount);e.accounts[k]-=amount;allocation=[{source,amount,provenance:part}];addParts(provenance,part)}
 const receipt={id:'MC-PAY-'+String(++e.paySeq).padStart(6,'0'),key:key?String(key).slice(0,100):null,description:String(description).slice(0,120),source,method:source,amount,allocation,provenance,status:'paid',clock:Number(s.clock)||0};e.receipts.push(receipt);if(e.receipts.length>80)e.receipts=e.receipts.slice(-80);return {ok:true,receipt}}
// Protected family payments only. Game ledger allocations are explicit and idempotent.
export function chargeCleanPayment(s,amount,{description='Family rent',key=null}={}){if(!safeAmount(amount))return {ok:false,reason:'amount'};const e=payments(s),prior=key&&e.receipts.find(r=>r.key===key);if(prior)return {ok:false,reason:'duplicate',receipt:prior};if(cleanFunds(s).total<amount)return {ok:false,reason:'clean-funds'};let left=amount,allocation=[];const cash=Math.min(left,cleanCash(s));if(cash){const provenance=spendCleanCash(s,cash);s.cash-=cash;left-=cash;allocation.push({source:'cash',amount:cash,provenance})}for(const k of BANKS){const n=Math.min(left,cleanBank(e,k));if(!n)continue;const provenance=takeCleanBank(e,k,n);e.accounts[k]-=n;left-=n;allocation.push({source:'bank:'+k,amount:n,provenance})}const receipt={id:'MC-PAY-'+String(++e.paySeq).padStart(6,'0'),key,description,source:'clean',method:'clean',amount,allocation,provenance:{...emptySource(),wages:amount},status:'paid',clock:Number(s.clock)||0};e.receipts.push(receipt);e.receipts=e.receipts.slice(-80);return {ok:true,receipt}}
export function refundPayment(s,id){const e=payments(s),r=e.receipts.find(x=>x.id===id);if(!r||r.status!=='paid')return false;for(const a of r.allocation){if(a.source==='cash')creditCashParts(s,a.provenance||{unknown:a.amount});else{const k=a.source.slice(5);if(BANKS.includes(k)){appendBank(e,k,a.provenance||{unknown:a.amount});e.accounts[k]=(e.accounts[k]||0)+a.amount}}}r.status='refunded';return true}
export function claimPrepaid(s,receipt,amount){const r=receipt&&paymentReceipt(s,receipt.id);if(!r||r.status!=='paid'||r.amount!==amount||r.claimed)return false;r.claimed=true;return true}
export function paymentReceipts(s){return payments(s).receipts.slice().reverse()}
export function bankTransfer(s,from,to,amount,{key=null}={}){const e=payments(s);if(!BANKS.includes(from)||!BANKS.includes(to)||from===to||!Object.hasOwn(e.accounts,from)||!Object.hasOwn(e.accounts,to)||!safeAmount(amount)||e.accounts[from]<amount||key&&e.receipts.some(r=>r.key===key))return false;const provenance=takeBank(e,from,amount);appendBank(e,to,provenance);e.accounts[from]-=amount;e.accounts[to]+=amount;const r={id:'MC-PAY-'+String(++e.paySeq).padStart(6,'0'),key:key||null,description:'Game bank transfer to '+to,source:'bank:'+from,destination:'bank:'+to,amount,status:'transferred',clock:Number(s.clock)||0};e.receipts.push(r);e.receipts=e.receipts.slice(-80);return r}
export function contactBank(memory,record){if(!memory||!record)return null;if(memory.gameBank&&BANKS.includes(memory.gameBank.bank)&&Number.isFinite(memory.gameBank.balance)){memory.gameBank.balance=integer(memory.gameBank.balance);return memory.gameBank}const id=Number.isInteger(record.id)?record.id:0,cash=integer(memory.cash??record.cash),portion=Math.floor(cash*.4),bank=BANKS[Math.abs(id)%BANKS.length];memory.cash=cash-portion;return memory.gameBank={bank,balance:portion}}
const FAMILY=Object.freeze({Mama:{bank:BANKS[0],balance:45},Dad:{bank:BANKS[0],balance:75},Tay:{bank:BANKS[1],balance:90},Tasha:{bank:BANKS[2],balance:30}});
export const isFamilyContact=name=>Object.hasOwn(FAMILY,name);
export function migrateFamilyContacts(s){const names=s.contacts;if(!Array.isArray(names)||names.includes('Dad')||!names.includes('Mama')||!names.includes('Tasha')||!names.includes('Tay')||!(s.ks?.step==='done'||Number(s.chapter)>1))return false;names.push('Dad');return true}
export function familyBank(s,name){migrateFamilyContacts(s);if(!Object.hasOwn(FAMILY,name)||!s.contacts?.includes(name))return null;const all=s.familyGameBanks??={};const a=all[name]??={...FAMILY[name]};a.balance=integer(a.balance);if(!BANKS.includes(a.bank))a.bank=FAMILY[name].bank;return a}
export function transferContact(s,account,amount,direction,{name='Game contact',key=null}={}){const e=payments(s);if(!account||!BANKS.includes(account.bank)||!Object.hasOwn(e.accounts,account.bank)||!safeAmount(amount)||!['send','request'].includes(direction)||key&&e.receipts.some(r=>r.key===key))return false;const k=account.bank,balance=integer(account.balance);if(direction==='send'){if(e.accounts[k]<amount||balance+amount>cap)return false;takeBank(e,k,amount);e.accounts[k]-=amount;account.balance=balance+amount}else{if(balance<amount||sum(e)+amount>cap)return false;account.balance=balance-amount;appendBank(e,k,{unknown:amount});e.accounts[k]+=amount}const r={id:'MC-PAY-'+String(++e.paySeq).padStart(6,'0'),key:key||null,description:(direction==='send'?'Game transfer to ':'Game transfer from ')+String(name).slice(0,70),source:direction==='send'?'bank:'+k:'game contact',destination:direction==='send'?'game contact':'bank:'+k,amount,status:'transferred',clock:Number(s.clock)||0};e.receipts.push(r);e.receipts=e.receipts.slice(-80);return r}
export function accountFeeMonth(s,month){const e=wallet(s);if(typeof month!=='string'||!/^\d{4,6}-(0[1-9]|1[0-2])$/.test(month))return [];const prior=e.feeMonth;if(prior&&prior>=month)return [];e.feeMonth=month;if(!prior)return [];const paid=[];for(const k of BANKS)if(e.accountFees?.[k]===true&&Object.hasOwn(e.accounts,k)&&e.accounts[k]>=2){const r=chargePayment(s,2,'bank:'+k,{description:k+' optional monthly game account fee',key:'account-fee:'+month+':'+k});if(r.ok)paid.push(r.receipt)}return paid}
