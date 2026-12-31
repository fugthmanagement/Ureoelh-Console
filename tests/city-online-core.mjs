import assert from 'node:assert/strict';import {normalizeProfile,arrivalPoint,inheritAvatar,avatar,roomCode,compactState,peerState,blendPeer} from '../public/city-online-core.js';
assert.equal(normalizeProfile({name:'<Player@123>'}).name,'Player123');assert.deepEqual(inheritAvatar(0,1),inheritAvatar(0,1));assert.notDeepEqual(inheritAvatar(0,1),inheritAvatar(2,3));assert.equal(avatar({skin:-1}).skin,inheritAvatar().skin);assert.equal(avatar({face:99}).face,inheritAvatar().face);assert.notEqual(inheritAvatar(0,1).face,inheritAvatar(1,2).face);assert.equal(normalizeProfile({relativeA:1,relativeB:2,avatar:{skin:1}}).avatar.face,inheritAvatar(1,2).face);assert.equal(roomCode('ABCD234'),'ABCD234');assert.equal(roomCode('bad!'),null);
assert.equal(normalizeProfile({origin:'flight',affiliation:'lantern'}).origin,'flight');assert.equal(normalizeProfile({origin:'invalid',affiliation:'invalid'}).affiliation,'none');assert.deepEqual(arrivalPoint('boat'),{x:-396,z:164});assert.deepEqual(arrivalPoint('boat',null,{x:-25,z:170}),{x:-25,z:164});assert.deepEqual(arrivalPoint('flight',{x:220,z:-566}),{x:220,z:-562});
const t=100000,v={x:22,z:22,y:0,yaw:9,move:'walk',avatar:inheritAvatar(),name:'Tester',t,seq:1,ignored:{cash:999},visible:true};
const p=peerState(v,t);assert.equal(p.name,'Tester');assert.equal(p.ignored,undefined);assert.equal(peerState({...v,x:9999},t),null);assert.equal(peerState({...v,t:t-26000},t),null);assert.equal(peerState({...v,seq:-1},t),null);assert.equal(compactState({...v,visible:false}).visible,false);const b=blendPeer({x:0,z:0,y:0,yaw:3.1},{x:10,z:0,y:0,yaw:-3.1},.1);assert.ok(b.x>0&&b.x<10&&Math.abs(b.yaw)>3);console.log('PASS validated compact city presence, avatar inheritance, stale/bounds rejection and interpolation');
import {BIRTHPLACES,BIRTHPLACE_NAMES,regionalArrival,safeRegionalPoint,onlineRegionAt,ONLINE_WORLD_BOUNDS} from '../public/city-online-core.js';
import {waterDepthAt,featureBlocked,heightAt} from '../public/city-county-terrain-core.js';
assert.equal(normalizeProfile({origin:'boat',avatar:{skin:2}}).birthplace,'maverick');
assert.equal(normalizeProfile({birthplace:'lantern',origin:'flight'}).birthplace,'lantern');assert.equal(normalizeProfile({birthplace:'XXX'}).birthplace,'maverick');assert.equal(Object.keys(BIRTHPLACE_NAMES).length,4);
for(const region of BIRTHPLACES)for(const origin of ['local','flight','boat']){
 const plan=regionalArrival({birthplace:region,origin});assert.equal(plan.region,region);assert.equal(plan.mode,origin);assert.equal(onlineRegionAt(plan.x,plan.z),region);
 const q=safeRegionalPoint(plan,{valid:(x,z)=>waterDepthAt(x,z)<.12&&!featureBlocked(x,z,.5)});assert.ok(q,region+' '+origin);assert.equal(onlineRegionAt(q.x,q.z),region)
 if(region==='ashen'&&origin==='boat')assert.equal(plan.via,'Verdant Landing');
}
assert.equal(regionalArrival({birthplace:'ashen',origin:'flight'}).place,'Ashen County Airstrip');assert.equal(regionalArrival({birthplace:'lantern',origin:'boat'}).place,'Lantern Key Pier');assert.equal(regionalArrival({birthplace:'verdant',origin:'flight'}).place,'Verdant County Airfield');
for(const [region,x,z,y] of [['maverick',-640,-735,0],['verdant',-850,-550,25],['ashen',-545,-1340,56],['lantern',-1180,365,1],['water',-1400,290,-.5]]){
 const remote=peerState({...v,x,z,y,region:'fake',birthplace:'fake',affiliation:'lantern'},t);assert.equal(remote.region,region);assert.equal(remote.birthplace,undefined);assert.equal(remote.affiliation,undefined);
}
assert.equal(onlineRegionAt(501,22),null);assert.equal(peerState({...v,x:501,z:22},t),null);assert.equal(peerState({...v,x:-1600,z:-1300,y:200},t),null);assert.equal(safeRegionalPoint({x:22,z:22,region:'maverick'},{valid:()=>false}),null);
console.log('PASS four persistent birthplace options, twelve valid regional arrival routes, region-derived full-map peer presence and privacy');
