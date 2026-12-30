import assert from 'node:assert/strict';import {chooseEntrance,transform,styleFor} from '../public/city-entrances.js';
const b={x:0,z:0,w:12,d:10,door:{x:0,z:6.15}};
const road={xs:[-22,22],zs:[-22,22]};
for(const [name,test] of [['south',(x,z)=>z>0],['north',(x,z)=>z<0],['east',(x,z)=>x>0],['west',(x,z)=>x<0]]){const e=chooseEntrance(b,road,(x,z)=>!test(x,z));assert.equal(e.side,name);assert.ok(e.street);assert.deepEqual(transform(...[0,1],e.heading),{x:e.normal.x,z:e.normal.z});}
assert.equal(chooseEntrance(b,road,()=>false,()=>false,false).side,'south');
assert.equal(styleFor({brandId:'corner',businessType:'grocery'}).key,'convenience');assert.equal(styleFor({name:'West Liquor Shop',kind:'store'}).key,'liquor');assert.equal(styleFor({businessType:'guns'}).key,'gun');assert.equal(styleFor({businessType:'electronics'}).key,'electronics');
console.log('PASS cardinal normal, clear street approaches, fixed authored orientation, themed category mapping');
