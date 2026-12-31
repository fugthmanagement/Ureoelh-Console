import assert from 'node:assert/strict';
import {MAIN,MISC,CHAPTER_COUNTS} from '../public/city-season-data.js?v=319';
import {seasonState,nextEpisode,seasonCounts,eligible,beginSeason,briefSeason,collectSeason,verifySeason,travelStep,finishSeason,dropSeason,priorContext,freshReceipt} from '../public/city-season-core.js?v=319';
assert.equal(MAIN.length,69);assert.equal(MISC.length,33);
assert.deepEqual(CHAPTER_COUNTS,[23,30,16]);assert.deepEqual(MAIN.map(x=>x.n),Array.from({length:69},(_,i)=>i+1));assert.equal(new Set([...MAIN,...MISC].map(x=>x.id)).size,102);
const s={mission:0,clock:1,cash:100};assert.equal(nextEpisode(s).id,'main-1');assert.equal(beginSeason(s,'main-6'),false);assert.equal(beginSeason(s,'misc-1'),false);
s.mission=5;assert.deepEqual(seasonCounts(s).chapters,[5,0,0]);assert.equal(beginSeason(s,'main-7'),false);
let legitimate=0,relations=0;
for(const m of MAIN.slice(5)){
 assert.equal(nextEpisode(s).id,m.id);assert(eligible(s,m.id));assert(beginSeason(s,m.id));assert(!beginSeason(s,'misc-1'));
 assert(!briefSeason(s,m.id,false));assert(briefSeason(s,m.id,true));assert(!finishSeason(s,m.id,'care',true));assert(!verifySeason(s,m.id,false));
 if(m.type==='carry'){assert(!verifySeason(s,m.id,true));assert(!collectSeason(s,m.id,false));assert(collectSeason(s,m.id,true));assert(!collectSeason(s,m.id,true))}
 if(m.type==='travel'){assert(!verifySeason(s,m.id,true));assert(!travelStep(s,m.id,100,'vehicle'));for(let i=0;i<6;i++)assert(travelStep(s,m.id,2,'vehicle'));}
 if(m.type==='work'){assert(!freshReceipt(s));assert(!verifySeason(s,m.id,true));(s.employment??={receipts:[]}).receipts.push({id:'real-'+m.n,amount:40});assert(freshReceipt(s));legitimate++}
 assert(verifySeason(s,m.id,true));assert(!verifySeason(s,m.id,true));
 const saved=JSON.parse(JSON.stringify(s));assert.equal(seasonState(saved).active.phase,'resolve');assert(!finishSeason(s,m.id,'fake-choice',true));assert(!finishSeason(s,m.id,'care',false));assert(finishSeason(s,m.id,m.n%4?'care':'independent',true));assert(!finishSeason(s,m.id,'care',true));if(priorContext(s,m))relations++;s.clock++;
}
assert.equal(legitimate,4);assert(relations>15);assert.equal(s.mission,5);assert.deepEqual(seasonCounts(s).chapters,[23,30,16]);assert.equal(seasonCounts(s).main,69);assert.equal(nextEpisode(s),null);assert.equal(seasonState(s).ending.id,'home-together');assert.equal(s.cash,100);assert.equal(Object.keys(seasonState(s).usedReceipts).length,4);
const reload=JSON.parse(JSON.stringify(s));assert.equal(seasonCounts(reload).main,69);
for(const m of MISC){assert(beginSeason(reload,m.id));assert(briefSeason(reload,m.id,true));assert(collectSeason(reload,m.id,true));assert(verifySeason(reload,m.id,true));const r=finishSeason(reload,m.id,'independent',true);assert.equal(r.pay,m.pay);assert(!finishSeason(reload,m.id,'independent',true));}
assert.equal(seasonCounts(reload).misc,33);assert.equal(seasonCounts(reload).main,69);
const r={mission:5};assert(beginSeason(r,'main-6'));assert(dropSeason(r));assert(beginSeason(r,'main-6'));assert(!beginSeason(r,'main-7'));r.season.active.id='bad';assert.equal(seasonState(r).active,null);
console.log('PASS 69 mission story, 33 independent physical quest state machines, 3 chapters, all ordered transitions, choice/receipt persistence, replay protection, and ending.');
