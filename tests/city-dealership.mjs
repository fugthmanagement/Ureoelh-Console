import assert from 'node:assert/strict';
import {DEALERS,availableStock,dealerMarket,dealerQuote,commitDealerSale,DEALER_SLOTS,marketDay} from '../public/city-dealership-core.js';
import {wallet,chargePayment} from '../public/city-economy.js';
import {countyAt,heightAt,waterDepthAt,featureBlocked,COUNTY_ROADS} from '../public/city-county-terrain-core.js';
assert.equal(DEALERS.length,4);assert.deepEqual(new Set(DEALERS.map(d=>d.county)),new Set(['maverick','verdant','ashen']));
const s={cash:5000,bank:4000,clock:0};wallet(s);
for(const d of DEALERS){assert.equal(countyAt(d.x,d.z).id,d.county);assert.ok(Math.abs(heightAt(d.x,d.z))<.03);assert.equal(waterDepthAt(d.access.x,d.access.z),0);assert.equal(featureBlocked(d.x,d.z,.8),false);assert.equal(availableStock(s,d.id).length,DEALER_SLOTS.length);assert.ok(COUNTY_ROADS.nodes.some(p=>Math.hypot(p.x-d.access.x,p.z-d.access.z)<.1))}
const a=dealerQuote(s,'maverick-autos',0),b=dealerQuote(s,'skyline-motors',4);assert.equal(a.model,b.model);assert.ok(a.price<b.price);const before=s.cash,r=chargePayment(s,a.price,'cash',{description:'dealer payment'});assert.ok(r.ok&&commitDealerSale(s,a,r.receipt));assert.equal(s.cash,before-a.price);assert.equal(availableStock(s,a.dealer).length,4);assert.equal(commitDealerSale(s,a,r.receipt),false);
const next=dealerQuote(s,'maverick-autos',3);assert.ok(next.demand>0&&next.available===4);s.clock=960;const restored=JSON.parse(JSON.stringify(s));assert.equal(availableStock(restored,a.dealer).length,5);assert.ok(dealerQuote(restored,a.dealer,0).serial>a.serial);
const ash=dealerQuote(restored,'ashen-motors',0),p=chargePayment(restored,ash.price,'bank:'+wallet(restored).active,{description:'bank dealer payment'});assert.ok(p.ok&&commitDealerSale(restored,ash,p.receipt));restored.clock+=960;assert.equal(availableStock(restored,ash.dealer).length,4);restored.clock+=1920;assert.equal(availableStock(restored,ash.dealer).length,5);
console.log('PASS four actual county dealer lot coordinates, persistent unique inventory serials, local stock/demand prices, cash/bank receipts and delayed rural replenishment');
