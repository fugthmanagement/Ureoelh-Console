import assert from 'node:assert/strict';
import {creditDelivery,payRentReceipt,canFinishRent,rentStatus} from '../public/city-rent-core.js';
import {rentSources} from '../public/city-campaign-money.js';
import {BANKS,openAccount,transfer,chargePayment,totals} from '../public/city-economy.js';
const c={stage:'rent',rent:0,cargo:'confirmed-wage'},s={cash:0,bank:0,clock:100};
assert.ok(creditDelivery(c,s,{id:c.cargo,pay:2500}));assert.ok(openAccount(s,BANKS[0]));assert.ok(transfer(s,'deposit',BANKS[0],2500));assert.equal(totals(s).cash,0);assert.equal(totals(s).bank,2500);
const r=chargePayment(s,2500,'bank:'+BANKS[0],{description:'Mama · family rent'});
assert.ok(r.ok);assert.equal(payRentReceipt(c,s,r.receipt),2500);assert.equal(totals(s).bank,0);assert.equal(totals(s).cash,0);assert.ok(canFinishRent(c));assert.equal(rentStatus(c).due,2500);assert.deepEqual(rentSources(c),{wages:2500,questionable:0,cheat:0,unknown:0});assert.equal(payRentReceipt(c,s,r.receipt),0);
console.log('PASS actual wage deposit→bank debit→Mama receipt, one payment, no second wallet debit, exact wage source');
