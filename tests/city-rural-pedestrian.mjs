import assert from 'node:assert/strict';
import {pedestrianGraph,sidewalkRoute,clearWalk,offRoadRoute} from '../public/city-population-brain.js';
import {mergeRoads,featureBlocked,waterDepthAt,LEGACY_BOUNDS} from '../public/city-county-terrain-core.js';
const world=mergeRoads({xs:Array.from({length:24},(_,i)=>-638+i*44),zs:Array.from({length:21},(_,i)=>-726+i*44),bounds:LEGACY_BOUNDS});
const obstacle=(x,z,r)=>featureBlocked(x,z,r)||waterDepthAt(x,z)>.12;
const graph=pedestrianGraph(world.xs,world.zs,obstacle,world);
const remote=graph.filter(p=>p.x<-650||p.z<-742);assert.ok(remote.length>60);
const paths=[sidewalkRoute({x:-845,z:-103},{x:-1060,z:-103},graph,obstacle),sidewalkRoute({x:-367,z:-820},{x:-367,z:-1040},graph,obstacle)];
assert.ok(paths.every(p=>p.length>1));
for(const [i,p] of paths.entries()){const first=i?{x:-367,z:-820}:{x:-845,z:-103};assert.ok(p.every((q,j)=>clearWalk(j?p[j-1]:first,q,obstacle)));assert.ok(p.every(q=>q.x<-650||q.z<-742))}
const rock=(x,z,r)=>Math.hypot(x-10,z)<1.8+r,path=offRoadRoute({x:0,z:0},{x:20,z:0},rock);assert.ok(path.length>=3);assert.ok(path.every((q,i)=>clearWalk(i?path[i-1]:{x:0,z:0},q,rock,.5)));
console.log('PASS sparse county sidewalk nodes and two actual rural curb routes avoid terrain props; bounded offroad detour',remote.length,paths.map(p=>p.length));
