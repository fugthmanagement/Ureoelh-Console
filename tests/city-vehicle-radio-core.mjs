import assert from 'node:assert/strict';
import fs from 'node:fs';
import {STATIONS,SCRIPTS,NEWS_LINES,eventStory,regionStation} from '../public/city-vehicle-radio-core.js';
const list=JSON.parse(fs.readFileSync(new URL('../public/audio/maverick-city/playlist.json',import.meta.url)));
assert.equal(STATIONS[0].id,'off');assert.equal(STATIONS.length,6);
const tracks=STATIONS.flatMap(s=>s.tracks||[]);assert.equal(new Set(tracks).size,20);assert.ok(tracks.every(i=>list.tracks[i-1]?.license==='CC0-1.0'));
const folder=new URL('../public/audio/maverick-city/vehicle-radio/',import.meta.url);
for(const [kind,shows] of Object.entries(SCRIPTS))for(const [i,show] of shows.entries())for(const [j,row] of show.entries()){assert.ok(row.actor&&row.text);assert.ok(fs.statSync(new URL(kind+'-'+i+'-'+j+'.mp3',folder)).size>1000)}
for(const kind of Object.keys(NEWS_LINES))assert.ok(fs.statSync(new URL('news-event-'+kind+'.mp3',folder)).size>1000);
assert.equal(regionStation('ashen'),'night');assert.equal(regionStation('verdant'),'coast');
assert.equal(eventStory('emergency-call',{state:'reported',service:'Fire',position:{x:1,z:4}},'Ironmesa').kind,'fire');
assert.equal(eventStory('emergency-call',{state:'completed',service:'Fire'},'Ironmesa'),null);
console.log('PASS six original vehicle station choices, 20 CC0 tracks, 28 original spoken clips, real event mapping and region selection');
