import assert from 'node:assert/strict';
import {receive,beginStock,takeBox,returnBox,placeBox,inventory} from '../public/city-stock-core.js';
const s={};
assert(receive(s,'store','truck-1',6,'grocery'));
assert(!receive(s,'store','truck-1',6,'grocery'));
assert.equal(inventory(s,'store').boxes.length,6);
assert(beginStock(s,'store','shift1','grocery'));
assert.equal(inventory(s,'store').boxes.length,6);
const b=takeBox(s,'store');assert.equal(b.category,'Pantry');assert.equal(takeBox(s,'store'),null);assert.equal(placeBox(s,'store','Drinks'),null);assert(returnBox(s,'store'));assert.equal(takeBox(s,'store').id,b.id);assert.equal(placeBox(s,'store','Pantry').id,b.id);assert.equal(inventory(s,'store').shelves.Pantry,1);assert.equal(inventory(s,'store').boxes.length,5);const r=JSON.parse(JSON.stringify(s));assert(!beginStock(r,'store','shift1','grocery'));assert(!receive(r,'store','truck-1',6,'grocery'));assert.equal(inventory(r,'store').boxes.length,5);console.log('PASS retail delivery dedup, actual carton pickup, wrong-shelf rejection, return and persistence');
