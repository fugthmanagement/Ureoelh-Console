const assert=require('node:assert/strict');
require('../public/cardinal-companions.js');
const C=global.CardinalCompanions,plan=C.plans.qicube('trip-a','scout');
let saves=[],dispatches=0,cancelled=0,loaded=false,outcome='active',native={ref:'expedition-99',remaining:44};
native.self=native;
const make=()=>C.create({game:'qicube',agents:()=>[{id:'resident-3'},{id:'resident-9'}],capabilities:['follow','mission'],
 persist:r=>saves.push(JSON.parse(JSON.stringify(r))),dispatch:({command})=>{dispatches++;return {ok:true,ref:command==='mission'?'expedition-99':'crew-order',token:native}},
 resolve:t=>!loaded?{status:'blocked',reason:'actor offscreen'}:{token:native,status:'active',step:'back'},
 observe:()=>({status:outcome,step:'back'}),cancelNative:()=>{cancelled++;return {ok:true}}});
const a=make(),f=a.issue('follow',{actorIds:['resident-3','resident-9']}),m=a.issue('mission',{actorIds:['resident-3'],plan});
assert.equal(dispatches,2);assert.ok(f.ok&&m.ok);assert.equal(a.actor('resident-3').taskId,m.id);assert.equal(a.actor('resident-9').taskId,f.id);
const checkpoint=JSON.parse(JSON.stringify(a.exportState()));assert.equal(checkpoint.version,1);assert.equal(checkpoint.game,'qicube');assert.equal(checkpoint.seq,m.id);assert.ok(!JSON.stringify(checkpoint).includes('remaining'));assert.ok(!JSON.stringify(checkpoint).includes('token'));
const b=make();assert.equal(b.restore(checkpoint),true);assert.equal(dispatches,2);b.tick(1.5);assert.equal(b.task(m.id).status,'blocked');assert.equal(dispatches,2);
loaded=true;b.tick(1.5);assert.equal(b.task(m.id).status,'active');assert.equal(b.task(m.id).step,'back');
assert.equal(b.adopt({ref:'expedition-99',actorIds:['resident-3'],plan,token:native}).id,m.id);assert.equal(dispatches,2);
outcome='completed';b.tick(1.5);assert.equal(b.task(m.id).status,'completed');assert.equal(b.snapshot().mission.completed,1);b.tick(1.5);assert.equal(b.snapshot().mission.completed,1);
const c=make();c.restore(b.exportState());c.tick(1.5);assert.equal(c.snapshot().mission.completed,1);assert.equal(c.cancel(m.id).ok,false);assert.equal(cancelled,0);
assert.equal(c.cancel(f.id).ok,true);assert.equal(cancelled,1);assert.equal(c.task(f.id).status,'cancelled');
assert.equal(c.restore({...checkpoint,game:'murim'}),false);assert.equal(c.listTasks().length,0);
// A native expedition found after a crash between game save and Cardinal commit supersedes
// the old generic group order, but not a different active mission on that actor.
const d=make();d.issue('follow',{actorIds:['resident-3']});const discovered=d.adopt({ref:'legacy-trip',actorIds:['resident-3'],plan,token:native});
assert.ok(discovered.ok);assert.equal(d.actor('resident-3').taskId,discovered.id);
assert.equal(d.adopt({ref:'duplicate-trip',actorIds:['resident-3'],plan,token:native}).ok,false);
const prior=dispatches;assert.equal(d.issue('follow',{actorIds:['resident-3',null]}).ok,false);assert.equal(dispatches,prior);
console.log('PASS Cardinal versioned checkpoint, no dispatch on restore/adopt, stable actor links, blocked recovery, terminal idempotence and cancellation')
