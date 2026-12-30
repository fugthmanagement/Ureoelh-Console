import assert from 'node:assert/strict';
import {publicVenue,venueKind,staffEligible,venueScore,venueCapacity,venueHours} from '../public/city-venue-core.js';
const branch={id:'local',ownerId:5},record={id:5,role:'civilian',job:'retail worker',shiftStart:8,shiftEnd:17},n={rid:5,record,goal:'work',goalTarget:{businessId:'local'}};
assert.equal(venueKind('home'),null);assert.equal(venueKind('station'),null);assert.equal(venueKind('phone'),'electronics');assert.equal(publicVenue('apartment'),false);assert.equal(publicVenue('clinic'),false);assert.equal(publicVenue('electronics'),true);
assert.equal(staffEligible(record,branch,10,'electronics'),true);assert.equal(staffEligible(record,branch,20,'electronics'),false);assert.ok(Number.isFinite(venueScore(n,branch,'electronics',12,10,true)));assert.equal(venueScore(n,branch,'electronics',12,10,false),Infinity);
assert.equal(venueScore({...n,goal:'court'},branch,'electronics',12,2,false),Infinity);assert.equal(venueScore({...n,goal:'social'},branch,'electronics',12,30,false),Infinity);assert.ok(venueScore({...n,goal:'errands'},branch,'electronics',12,8,false)<venueScore({...n,goal:'social',goalTarget:null},branch,'electronics',12,8,false));assert.equal(venueCapacity('electronics'),4);assert.equal(venueHours('electronics',2),false);
console.log('PASS public venues only, actual staff shift/identity, bounded local attendance policy');
