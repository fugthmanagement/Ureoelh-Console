import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SCENERY_TIERS,GRASS_SOURCES,CACHE_CAP,generateScenicCell,scenicCells,selectScenery,visualGround,effectivePressure} from '../public/city-county-scenery-core.js';
import {tileAt,nearestCountyRoad,airfieldAt,waterDepthAt,heightAt,WATER_LEVEL} from '../public/city-county-terrain-core.js';
for(const id of GRASS_SOURCES)assert.ok(fs.existsSync(new URL('../public/assets/models/'+id+'.glb',import.meta.url)));
const focus={x:-1230,z:-480},cells=scenicCells(focus,46),candidates=cells.flatMap(c=>generateScenicCell(c.x,c.z));
assert.ok(candidates.length>300);assert.ok(candidates.some(c=>c.type==='flower'));assert.ok(candidates.some(c=>c.type==='grass'));
assert.deepEqual(generateScenicCell(cells[0].x,cells[0].z),generateScenicCell(cells[0].x,cells[0].z));
for(const p of candidates){assert.ok(p.size>=.1&&p.size<=1.2);assert.ok(!airfieldAt(p.x,p.z,5));assert.ok(!nearestCountyRoad(p.x,p.z)||nearestCountyRoad(p.x,p.z).distance>=7.5);assert.equal(p.tile,tileAt(p.x,p.z).id);if(p.type==='pad')assert.ok(Math.abs(p.y-WATER_LEVEL)<.03);else assert.ok(Math.abs(p.y-heightAt(p.x,p.z))<.03)}
const high=selectScenery(candidates,focus,{heading:{x:-1,z:0},pressure:0}),low=selectScenery(candidates,focus,{heading:{x:-1,z:0},pressure:3});
for(const [k,v] of Object.entries(high.out))assert.ok(v.length<=SCENERY_TIERS[0][k]);
assert.ok(high.out.grass.length>low.out.grass.length);assert.equal(effectivePressure(0,'Low'),2);assert.ok(CACHE_CAP>=cells.length);
const onlyTile=new Set([tileAt(focus.x,focus.z).id]),filtered=selectScenery(candidates,focus,{activeTiles:onlyTile});assert.ok(Object.values(filtered.out).flat().every(q=>onlyTile.has(q.tile)));
const wet={x:-1390,z:95},marsh=scenicCells(wet,46).flatMap(c=>generateScenicCell(c.x,c.z));assert.ok(marsh.some(c=>c.type==='reed'));assert.ok(marsh.some(c=>c.type==='pad'));assert.ok(marsh.filter(c=>c.type==='grass').every(c=>waterDepthAt(c.x,c.z)<=.08));
assert.deepEqual(visualGround(-1230,-480,'forest',.2),visualGround(-1230,-480,'forest',.2));assert.ok(visualGround(-1230,-480,'forest',.7).dry>visualGround(-1230,-480,'forest',.1).dry);
console.log('PASS bundled grass, natural scales, deterministic patch/shore placement, road/runway exclusion, pressure/cell/active-tile caps');
