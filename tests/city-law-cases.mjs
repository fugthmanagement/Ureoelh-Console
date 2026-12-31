import assert from 'node:assert/strict';
import {caseStore,caseSync,casePlan,reviewCases,CASE_AGENCIES} from '../public/city-law-cases.js';
const s=caseStore({}), base={kind:'crime',charge:'Fictional incident',state:'reported',position:{x:0,z:0},department:'central',precinct:'Central'};
assert.equal(caseSync(s,{...base,id:1},1),null);
for(const [i,stars,tier,days] of [[1,1,'day',1],[2,2,'week',7],[3,4,'month',30],[4,5,'year',365]]){
 const m={...base,id:i,stars,actorId:42,reporter:'resident',identified:i!==1,evidence:[{source:'witness',known:i!==1}]};
 const c=caseSync(s,m,10);assert.equal(c.tier,tier);assert.equal(c.reviewAt,10+1440*days);assert.equal(c.subject,i===1?null:42);assert.equal(c.evidence.length,1);
 m.state='expired';m.outcome='time-limit';caseSync(s,m,11);assert.equal(c.state,'reviewing');
}
assert.equal(s.files[3].agency,CASE_AGENCIES.intelligence);
assert.equal(s.files[2].agency,CASE_AGENCIES.interior);
assert.equal(s.files[3].linkedCases.length,2);
assert.equal(reviewCases(s,1449).length,0);assert.equal(reviewCases(s,1450).length,1);assert.equal(reviewCases(s,10+365*1440).length,3);
const restored=JSON.parse(JSON.stringify(s));assert.equal(restored.files.length,4);assert.equal(restored.files[0].subject,null);
console.log('Persistent cases: evidence gate, four durations, linked subjects, review, roundtrip passed');

assert.equal(casePlan({...base,id:20,stars:4,caseSeverity:4,violent:true}).minutes,120*1440);assert.equal(casePlan({...base,id:21,stars:4,caseSeverity:4,violent:true}).minutes,150*1440);console.log('PASS extended fictional four- and five-month reviews for qualifying cases');
