import assert from 'node:assert/strict';
import {pointedReaction,aimReactionActive} from '../public/city-civic-reaction-core.js';
import {setCrewTone,setCrewCommand,crewState,commitCrew,settleCrew} from '../public/city-crew-scenario.js';
assert.equal(pointedReaction({caution:.95}),'cower');assert.equal(pointedReaction({caution:.5}),'hands-up');assert.equal(pointedReaction({officer:true}),'challenge');
const playing={playing:true,aiming:true,weapon:true,visible:true};assert.equal(aimReactionActive(playing),true);for(const k of ['blocked','vehicle','down','modal'])assert.equal(aimReactionActive({...playing,[k]:true}),false);
const h={id:'story',actorId:8,status:'on',stage:'go',target:{x:0,z:0},left:100};assert.equal(setCrewTone(h,'loud'),true);assert.equal(setCrewCommand(h,'wait'),true);assert.equal(crewState(h).mode,'wait');assert.equal(setCrewCommand(h,'protect'),true);assert.equal(setCrewCommand(h,'complete'),true);assert.equal(crewState(h).mode,'lead');assert.equal(commitCrew(h,{player:{x:0,z:0},partner:{x:1,z:0}}),true);assert.equal(setCrewTone(h,'mid'),false);const s={cash:0};assert.equal(settleCrew(s,h,'completed',40,{player:{x:60,z:0},partner:{x:61,z:0},heatClear:true}).tone,'loud');assert.equal(s.cash,40);
console.log('PASS fictional reaction choice, invalid state guards, crew command and tone persistence, no altered scene settlement conditions');
