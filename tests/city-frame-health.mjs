import assert from 'node:assert/strict';
import {createFrameHealth,orphanedSimulation,createWorldTimers} from '../public/city-frame-health.js';
let now=0,n=0,reports=[],ok=0,fail=true;
const h=createFrameHealth({clock:()=>now,report:(i,e)=>reports.push([i,e])}),good=()=>ok++,bad=()=>{n++;if(fail)throw Error('test world hook')};
h.frameStart();assert.equal(h.hook(bad,0,[]),false);assert.equal(h.hook(good,1,[]),true);h.frameComplete();
now=16;assert.equal(h.hook(bad,0,[]),false);assert.equal(h.hook(good,1,[]),true);assert.equal(h.snapshot().backoff.length,1);now=20;assert.equal(h.hook(bad,0,[]),false);assert.equal(n,2);
now=600;fail=false;assert.equal(h.hook(bad,0,[]),true);assert.equal(h.snapshot().backoff.length,0);assert.equal(ok,2);assert.equal(reports[0][0].message,'test world hook');
h.frameStart();assert.equal(h.frameFailed(Error('core 1')),0);h.frameStart();h.frameFailed(Error('core 2'));h.frameStart();assert.ok(h.frameFailed(Error('core 3'))>0);h.frameComplete();assert.equal(h.snapshot().coreFailures,0);
for(let i=0;i<20;i++){now+=10000;fail=true;h.hook(bad,0,[])}assert.equal(h.snapshot().recent.length,12);console.log('PASS bounded visible fault reporting, recoverable parallel world hooks and main-frame retry');

const G={started:true,playing:false,paused:true},none=()=>false;assert.equal(orphanedSimulation(G,none),true);for(const id of ['gs','mvpause','bigmap','missionComplete','cityGameOverlay','cityPokerHUD','panel','loading'])assert.equal(orphanedSimulation(G,v=>v===id),false);assert.equal(orphanedSimulation({...G,onlineMode:true},none),false);assert.equal(orphanedSimulation({...G,missionResultOpen:true},none),false);assert.equal(orphanedSimulation({...G,minigameActive:true},none),false);assert.equal(orphanedSimulation({...G,switchingWorld:true},none),false);h.recoveredOrphan();assert.equal(h.snapshot().orphanRecoveries,1);

const timers=createWorldTimers(),old={},fresh={};let fired=0;timers.defer(old,350,()=>fired++);timers.tick(old,.1);assert.equal(fired,0);timers.tick(old,0);assert.equal(fired,0);timers.tick(old,.25);assert.equal(fired,1);timers.defer(old,1,()=>fired++);timers.tick(fresh,.1);assert.equal(fired,1);const id=timers.defer(fresh,4,()=>fired++);assert.equal(timers.cancel(id),true);timers.tick(fresh,.1);assert.equal(fired,1);
