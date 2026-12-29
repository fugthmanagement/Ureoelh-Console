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
export function transfer(s,kind,k,amount){
 const e=wallet(s);if(!Object.hasOwn(e.accounts,k)||!BANKS.includes(k)||!Number.isSafeInteger(amount)||amount<=0)return false;
 const cash=integer(s.cash);
 if(kind==='deposit'&&cash>=amount&&sum(e)+amount<=cap){s.cash=cash-amount;e.accounts[k]+=amount;return true}
 if(kind==='withdraw'&&e.accounts[k]>=amount&&cash+amount<=cap){e.accounts[k]-=amount;s.cash=cash+amount;return true}return false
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
