import assert from 'node:assert/strict';
import {RESORT,RESORT_LOTS,RESORT_PATHS,RESORT_OUTFITS,resortLotAt,resortPadDistance,isResortBeach} from '../public/city-resort-core.js';
import {AIRFIELDS,ISLAND,heightAt,waterDepthAt,featureBlocked,biomeAt} from '../public/city-county-terrain-core.js';
import {DOCKS} from '../public/city-ferry-core.js';
import {grantKey,activeKey} from '../public/city-home-rentals-core.js';
assert.equal(ISLAND.name,'Lantern Key');const airport=AIRFIELDS.find(a=>a.id==='airport-island'),dock=DOCKS.find(a=>a.id==='lantern-pier');
assert.deepEqual(dock.land,{x:-1180,z:349});assert.deepEqual(airport.access,{x:-1180,z:421});
assert.equal(RESORT_LOTS.length,3);const IDs=new Set(RESORT_LOTS.map(b=>b.id));assert.equal(IDs.size,3);
for(const b of RESORT_LOTS){assert.equal(resortLotAt(b.x,b.z)?.id,b.id);assert.equal(heightAt(b.x,b.z),0);assert.equal(heightAt(b.door.x,b.door.z),0);assert.equal(featureBlocked(b.door.x,b.door.z,.5),false);assert.ok(b.z+b.d/2<airport.runway.z-airport.runway.width/2-10);assert.ok(Math.abs(b.x-airport.terminal.x)>b.w/2+airport.terminal.w/2);}
for(const p of RESORT_PATHS.flat())assert.ok(waterDepthAt(p.x,p.z)<.12&&!featureBlocked(p.x,p.z,.4));
assert.ok(resortPadDistance(-1180,365)<.01);assert.ok(isResortBeach(-1180,350));assert.equal(biomeAt(-1180,350),'coast');assert.ok(!isResortBeach(airport.runway.x,airport.runway.z));assert.equal(heightAt(airport.runway.x,airport.runway.z),0);
const a={clock:0},q={id:'lantern-hotel:floor:1:unit:0',buildingId:'lantern-hotel',floor:1,number:201,hotel:true,area:25};assert.equal(activeKey(a,q.id),false);assert.ok(grantKey(a,q,'hotel'));assert.ok(activeKey(a,q.id));assert.equal(activeKey(a,q.id,960),false);
for(const o of RESORT_OUTFITS){assert.equal(o.items.length,3);assert.ok(o.items.some(x=>/shorts/i.test(x.name)));assert.ok(o.price>0)}console.log('Lantern Key terrain, intact transport, real lot positions, keys and outfits: passed');
