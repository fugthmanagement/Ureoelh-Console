const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const E=require('../public/city-police-evidence.js');
const p=(x,z,y=0)=>({x,y,z});
assert.equal(E.lineOfSight(p(0,0),p(6,0,3.25),()=>false),false,'different floors occlude');
assert.equal(E.lineOfSight(p(0,0),p(6,0),(x,z,r,y)=>Math.abs(x-3)<.24),false,'wall sampled at actual floor');
assert.equal(E.lineOfSight(p(0,0,3.25),p(6,0,3.25),(x,z,r,y)=>y<1),true,'same upstairs floor does not use ground geometry');
assert.deepEqual(E.appearance({shirt:'Red',pants:'Blue',skin:'Ignored',ethnicity:'Ignored',height:190,name:'Ignored'}),{shirt:'red',pants:'blue'});
assert.equal(E.visualMatch({look:{shirt:'red',pants:'blue',shoes:'white'}},{look:{shirt:'black',pants:'blue',shoes:'white'}}).score,2/3);
const npc=(rid,x,z)=>({rid,record:{traits:{caution:.9,respect:.8}},g:{position:p(x,z),visible:true,parent:{},arms:[{}, {rotation:{}}]},down:0});
const cops=[{...npc(100,50,0),init:true},{...npc(101,70,0),init:true},{...npc(102,90,0),init:true}];
const witness=npc(7,3,0),events=[],confirmed=[];
let closed=false;
const G={hero:{position:p(0,0)},playing:true,hooks:[],s:{record:[],clock:0},people:[witness],wanted:0,los:()=>true,blocked:(x,z,r,y)=>closed&&Math.abs(x-9)<.25,wardrobe:{description:{shirt:'red',pants:'blue',shoes:'white'}},crime:(stars,why,violent,position)=>{confirmed.push({stars,why,position});G.wanted=stars;G.zone={...position,r:40}},events:{emit:(type,e)=>events.push({type,...e}),on:()=>{}}};
const ctx=vm.createContext({G,cops,say:()=>{},save:()=>{},Math:Object.assign(Object.create(Math),{random:()=>.1}),Set,document:{getElementById:()=>({hidden:false})}});
Object.assign(ctx,vm.runInContext('(()=>{'+fs.readFileSync(require('node:path').join(__dirname,'../public/city-law-cases.js'),'utf8').replace(/^export /gm,'')+';return {caseStore,caseSync,reviewCases};})()',ctx));
for(const f of ['city-police-evidence.js','city-dispatch.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../public',f),'utf8').replace(/^import .*$/gm,''),ctx);
const tick=dt=>G.hooks.forEach(fn=>fn(dt));
G.crime(2,'Witnessed scene incident',true);assert.equal(G.dispatch.calls.length,1);tick(3);const m=G.dispatch.missions[0];
assert.equal(m.description.look.shirt,'red');assert.ok(m.unitId&&m.interview?.unitId&&m.unitId!==m.interview.unitId,'a separate finite responding unit interviews');
const unit=cops[Number(m.unitId.split('-')[1])],secondary=cops[Number(m.interview.unitId.split('-')[1])];
unit.g.position=p(0,0);secondary.g.position=p(3,0);
closed=true;G.hero.position=p(20,0);G.wardrobe.description={shirt:'black',pants:'black',shoes:'black'};
tick(.1);tick(.1);tick(.1);assert.equal(G.dispatch.hasContact(unit),false);assert.equal(m.position.x,0);assert.equal(m.description.look.shirt,'red');assert.equal(m.search?.phase,'searching');assert.ok(G.dispatch.isInterview(secondary,m));
tick(2);assert.equal(m.interview.status,'cooperated');assert.equal(m.interview.unitId,null,'interview officer released');assert.ok(m.evidence.some(e=>e.source==='interview'&&e.position.x===0&&e.description.look.shirt==='red'));
G.s.citySocial={posts:[{id:'post-test',kind:'police',author:7,participants:['player'],at:0,place:'Reported scene'}]};
tick(5);assert.ok(m.evidence.some(e=>e.source==='social-post'&&e.position.x===0&&!e.known));
closed=false;assert.equal(G.dispatch.hasContact(unit),false,'old visual description cannot identify unmatched costume without continuity');assert.equal(m.position.x,0,'no magic coordinate update');
// Simulated patrol physically reaches each recorded scene point. The queue
// alone cannot claim a searched scene when the unit has not walked anywhere.
for(let i=0;i<6;i++){if(m.search?.point)unit.g.position=p(m.search.point.x,m.search.point.z,m.search.point.y);tick(5)}
assert.equal(m.state,'resolved');assert.equal(m.outcome,'searched-scene');assert.ok(m.search.visited>0);assert.ok(events.some(e=>e.type==='police-search-step'));assert.equal(G.dispatch.missionFor(unit),undefined);assert.equal(G.wanted,0);assert.equal(confirmed.length,1);
const snapshot=G.dispatch.capturePlayerReport(p(20,0),42);G.wardrobe.description={shirt:'green',pants:'green',shoes:'green'};const delayed=G.dispatch.reportPlayer('Vehicle witnessed scene',p(20,0),42,snapshot);assert.equal(delayed.description.look.shirt,'black','driver report strictly snapshots incident appearance');assert.equal(JSON.parse(JSON.stringify(G.s)).card.dispatch.missions.at(-1).description.look.shirt,'black');
assert.ok(m.evidence.length<=E.MAX_EVIDENCE);console.log('PASS game-only 3D occlusion, observed clothing match, last-known scene search, finite witness interview, social corroboration and delayed snapshot');
