import assert from 'node:assert/strict';
import {nearTiles, heightAt, heightTile, warmHeightTile, heightFieldStats} from '../public/city-county-terrain-core.js';
import {pedestrianGraph,sidewalkRoute} from '../public/city-population-brain.js';
const locations=[{x:-1170,z:-480},{x:-374,z:-1060},{x:-1180,z:315}];
const before=heightFieldStats();const samples=[];
for(const p of locations){const t=nearTiles(p,24,4).find(t=>p.x>=t.minX&&p.x<=t.maxX&&p.z>=t.minZ&&p.z<=t.maxZ);assert.ok(t);const points=[];for(let i=0;i<6;i++){const x=Math.min(t.maxX-1,p.x+i*1.23),z=Math.min(t.maxZ-1,p.z+i*.87);points.push({x,z,h:heightAt(x,z)})}samples.push({t,points})}
const sparse=heightFieldStats();assert.equal(sparse.full,before.full,'physics sampling alone must not synchronously generate full tiles');assert.ok(sparse.sparsePoints-before.sparsePoints<=locations.length*6*3);
for(const {t,points} of samples){warmHeightTile(t,1);for(const p of points)assert.equal(heightAt(p.x,p.z),p.h,'partial tile must use identical exact vertex values');heightTile(t);for(const p of points)assert.equal(heightAt(p.x,p.z),p.h,'full visual tile must preserve collision height exactly')}
assert.ok(heightFieldStats().full>=before.full+3);
const blocked=()=>false,graph=pedestrianGraph([-22,22,66],[-22,22,66],blocked);
assert.ok(graph.anchorBuckets.buckets.size>0);let calls=0;
const from={x:-29,z:-29},to={x:73,z:73};
const indexed=sidewalkRoute(from,to,graph,(...a)=>{calls++;return blocked(...a)});
const brute=graph.slice();Object.defineProperty(brute,'roadAxes',{value:graph.roadAxes});
assert.deepEqual(indexed,sidewalkRoute(from,to,brute,blocked));assert.ok(indexed.length);
console.log('PASS sparse exact Float32 contact heights before/after visual completion, indexed pedestrian anchors preserve routes');
