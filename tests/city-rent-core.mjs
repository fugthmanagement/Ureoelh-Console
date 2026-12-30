import assert from 'node:assert/strict';
import {rentStatus,normalizeRent,creditDelivery,payRent,canFinishRent} from '../public/city-rent-core.js';
const c={rentDue:150,stage:'deliver',cargo:'crate-1',earned:0,rent:0},s={cash:12,clock:20},task={id:'crate-1',pay:50};
assert.equal(rentStatus(c,s.cash).paid,0);assert.equal(creditDelivery(c,s,task),true);assert.equal(s.cash,62);assert.equal(c.earned,50);assert.equal(creditDelivery(c,s,task),false);assert.equal(s.cash,62);assert.equal(creditDelivery(c,s,{id:'crate-2',pay:50}),false);
assert.equal(payRent(c,s,75),62);assert.equal(s.cash,0);assert.equal(c.rent,62);assert.equal(canFinishRent(c),false);assert.equal(payRent(c,s,150),0);assert.equal(c.rent,62);
const saved=JSON.parse(JSON.stringify(c));normalizeRent(saved);assert.equal(creditDelivery(saved,s,task),false);saved.cargo='crate-1:extra-1';assert.equal(creditDelivery(saved,s,{id:saved.cargo,pay:100}),true);assert.equal(payRent(saved,s,150),88);assert.equal(s.cash,12);assert.equal(saved.rent,150);assert.equal(canFinishRent(saved),true);assert.equal(payRent(saved,s,20),0);assert.equal(s.cash,12);
assert.equal(rentStatus({rentDue:150,earned:50,rent:200}).paid,150);assert.equal(rentStatus({earned:100,rent:0},500).remaining,2500);
console.log('PASS rent ledger: authentic earned cash, duplicate guard, partial payments, persisted receipts, additional work, exact cap and no repeat payment');
