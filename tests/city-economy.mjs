import assert from 'node:assert/strict';
import {wallet,totals,openAccount,transfer,trade,marketEvent,BANKS} from '../public/city-economy.js';
const s={cash:100,bank:50.8,bankName:BANKS[0]};const e=wallet(s);assert.deepEqual(totals(s),{cash:100,bank:50,portfolio:0});
assert.ok(openAccount(s,BANKS[1]));assert.ok(transfer(s,'deposit',BANKS[1],60));assert.ok(transfer(s,'withdraw',BANKS[0],20));assert.deepEqual(totals(s),{cash:60,bank:90,portfolio:0});
assert.equal(transfer(s,'withdraw',BANKS[0],999),false);assert.equal(transfer(s,'deposit',BANKS[1],-20),false);assert.equal(transfer(s,'deposit',BANKS[1],1.5),false);
s.bank+=20;assert.equal(e.accounts[BANKS[1]],80);s.bank-=90;assert.equal(s.bank,20);assert.equal(e.accounts[BANKS[0]],20);assert.equal(e.accounts[BANKS[1]],0);
const restored=JSON.parse(JSON.stringify(s));wallet(restored);assert.equal(restored.bank,20);assert.equal(restored.economy.accounts[BANKS[0]],20);assert.equal(restored.economy.accounts[BANKS[1]],0);
assert.ok(transfer(restored,'deposit',BANKS[1],60));const before=totals(restored);assert.ok(trade(restored,'buy','NSP',1));assert.equal(totals(restored).bank,before.bank-24);assert.equal(trade(restored,'buy','NSP',1000),false);assert.ok(marketEvent(restored,{kind:'shopping',clock:120}));assert.equal(marketEvent(restored,{kind:'shopping',clock:121}),false);assert.equal(restored.economy.prices.NSP,25);assert.ok(trade(restored,'sell','NSP',1));assert.equal(totals(restored).bank,before.bank+1);assert.equal(trade(restored,'sell','NSP',1),false);
assert.ok(marketEvent(restored,{kind:'traffic-disruption',clock:130}));assert.equal(restored.economy.prices.MVT,31);
console.log('City economy: multi-account migration, aggregate legacy balance, conservation, event reaction, trade and reload pass.');

assert.ok(marketEvent(restored,{kind:'business-disruption',sector:'retail',amount:200,clock:140}));assert.equal(restored.economy.prices.NSP,23);
