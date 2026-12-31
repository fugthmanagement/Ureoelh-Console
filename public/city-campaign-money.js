// Fictional game-cash provenance. No real banking or tracing: an explicit
// FIFO bookkeeping convention for the single in-game wallet. Untracked cash
// remains unknown; never attribute it to a wage or an incident by inference.
const money=n=>Math.max(0,Math.floor(Number(n)||0)),CATEGORIES=['wages','questionable','cheat','unknown'];
const source=x=>CATEGORIES.includes(x)?x:'unknown';
function compact(q){q.batches=q.batches.filter(x=>x.amount>0);while(q.batches.length>48){const a=q.batches.shift(),b=q.batches.shift();q.batches.unshift({kind:a.kind===b.kind?a.kind:'unknown',amount:a.amount+b.amount})}}
function append(q,kind,amount){if(!amount)return;const end=q.batches.at(-1);if(end?.kind===kind)end.amount+=amount;else q.batches.push({kind,amount});compact(q)}
function ledger(s,balance=money(s.cash)){const q=s.campaignCash??={v:1,batches:balance?[{kind:'unknown',amount:balance}]:[],balance};q.batches=Array.isArray(q.batches)?q.batches.filter(x=>x&&CATEGORIES.includes(x.kind)&&money(x.amount)>0).map(x=>({kind:x.kind,amount:money(x.amount)})):[];q.balance=q.batches.reduce((n,b)=>n+b.amount,0);return q}
function take(q,amount){const out={wages:0,questionable:0,cheat:0,unknown:0};let left=money(amount);for(const b of q.batches){const n=Math.min(b.amount,left);b.amount-=n;left-=n;out[b.kind]+=n;if(!left)break}if(left)out.unknown+=left;compact(q);q.balance=q.batches.reduce((n,b)=>n+b.amount,0);return out}
export function reconcileCash(s,balance=money(s.cash)){const q=ledger(s,balance),delta=money(balance)-q.balance;if(delta>0)append(q,'unknown',delta);else if(delta<0)take(q,-delta);q.balance=money(balance);return q}
export function creditGameCash(s,amount,kind,before=money(s.cash)-money(amount)){amount=money(amount);const q=reconcileCash(s,Math.max(0,before));const actual=Math.min(amount,Math.max(0,money(s.cash)-money(before)));append(q,source(kind),actual);q.balance=q.batches.reduce((n,b)=>n+b.amount,0);return reconcileCash(s,money(s.cash))}
export function spendGameCash(s,amount){const q=reconcileCash(s);return take(q,Math.min(money(amount),money(s.cash)))}
export function rentSources(c){const out={wages:0,questionable:0,cheat:0,unknown:0};let remaining=Math.min(c?.rentDue===150?150:2500,money(c?.rent));for(const p of c?.rentPayments||[]){let left=Math.min(remaining,money(p.amount));remaining-=left;for(const k of ['wages','questionable','cheat','unknown']){const n=Math.min(left,money(p.source?.[k]));out[k]+=n;left-=n}out.unknown+=left;if(!remaining)break}out.unknown+=remaining;return out}
export function rentTone(c){const v=rentSources(c);return v.cheat>0?'cheat':v.questionable>0?'concern':v.unknown>0?'uncertain':'wages'}

const MOD_KEYS=['godMode','infiniteAmmo','noWanted','superSpeed','vehicleGodMode','infiniteCash','allWeapons','fastClock','noReload'];
export function markModUse(s,key){if(!MOD_KEYS.includes(key))return false;const q=s.modUse??={v:1,first:null,keys:{},cashGranted:0};q.keys??={};if(q.keys[key])return false;const row={key,clock:Number(s.clock)||0};q.keys[key]=row;if(!q.first)q.first={...row};return true}
export function noteCheatGrant(s,amount){if(!(amount>0))return;markModUse(s,'infiniteCash');const q=s.modUse;q.cashGranted=Math.min(1e9,money(q.cashGranted)+money(amount));q.firstCashGrant??={amount:money(amount),clock:Number(s.clock)||0}}

// Earned receipts are a separate game story resource, not a wallet cap.
// Normal purchases keep FIFO; protected family obligations may spend only wages.
export function cleanCash(s){return reconcileCash(s).batches.reduce((n,b)=>n+(b.kind==='wages'?b.amount:0),0)}
export function spendCleanCash(s,amount){amount=money(amount);const q=reconcileCash(s);if(amount>cleanCash(s))return null;let left=amount;for(const b of q.batches){if(b.kind!=='wages')continue;const n=Math.min(left,b.amount);b.amount-=n;left-=n;if(!left)break}compact(q);q.balance=q.batches.reduce((n,b)=>n+b.amount,0);return {wages:amount,questionable:0,cheat:0,unknown:0}}
