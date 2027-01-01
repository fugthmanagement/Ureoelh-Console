import assert from 'node:assert/strict';
import {cabState,cabOffer,cabQuote,settleCab} from '../public/city-cab-work-core.js?v=323';
const s={cash:20,clock:10},m={cash:35},r={id:19,cash:12,traits:{social:.9}};
assert(!cabOffer(s));assert(!cabOffer(s));assert(cabOffer(s));assert(!cabOffer(s));
assert.equal(cabQuote(120),18);assert.equal(cabQuote(0),8);
cabState(s).activeId='cab-1';
const trip={id:'cab-1',rid:19,distance:120,quality:1,phase:'pickup'};assert.equal(settleCab(s,trip,m,r),null);
trip.phase='arrived';const paid=settleCab(s,trip,m,r);assert.equal(paid.fare,18);assert.equal(paid.tip,6);assert.equal(m.cash,11);assert.equal(s.cash,44);assert.equal(s.campaignCash.batches.reduce((n,b)=>n+(b.kind==='wages'?b.amount:0),0),24);assert.equal(settleCab(s,trip,m,r),null);
const again=JSON.parse(JSON.stringify(s));assert.equal(settleCab(again,trip,m,r),null);assert.equal(again.cash,44);console.log('PASS cab offer, actual wallet debit, quality tip, clean wage provenance, no pickup or duplicate payout');
