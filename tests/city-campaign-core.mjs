import assert from 'node:assert/strict';
import {CHAPTERS,SIDE,campaignState,beginCampaign,collectCampaign,finishCampaign,chaptersFor} from '../public/city-campaign-core.js';
import {creditGameCash,reconcileCash,rentSources,rentTone,markModUse,noteCheatGrant} from '../public/city-campaign-money.js';
import {creditDelivery,payRent} from '../public/city-rent-core.js';
assert.equal(CHAPTERS.length,5);assert.equal(Object.keys(SIDE).length,10);let s={mission:0,cash:12,clock:10,storyLive:-1,storySelected:-1};
assert.equal(beginCampaign(s,'home-mail'),false);
s.mission=1;assert.equal(beginCampaign(s,'home-mail'),true);assert.equal(beginCampaign(s,'home-neighbor'),false);
assert.equal(finishCampaign(s,'home-mail','bad',true),false);assert.equal(collectCampaign(s,'home-mail',false),false);assert.equal(collectCampaign(s,'home-mail',true),true);assert.equal(collectCampaign(s,'home-mail',true),false);
s=JSON.parse(JSON.stringify(s));assert.equal(campaignState(s).active.carry,'Family letter');assert.equal(finishCampaign(s,'home-mail','fixture',false),false);assert.ok(finishCampaign(s,'home-mail','delivered',true));assert.equal(finishCampaign(s,'home-mail','duplicate',true),false);
assert.equal(chaptersFor(s)[0].finished,2);assert.ok(beginCampaign(s,'home-neighbor'));assert.ok(finishCampaign(s,'home-neighbor','resident-18',true));assert.equal(chaptersFor(s)[0].finished,3);assert.equal(s.mission,1);assert.equal(s.storyLive,-1);
const old={mission:5,storyLive:-1,storySelected:-1,cash:120};assert.equal(chaptersFor(old).reduce((n,c)=>n+c.finished,0),5);assert.ok(chaptersFor(old).every(c=>c.missions.every(m=>m.unlocked)));
const rent={rentDue:150,rent:0,earned:0,cargo:'a'},w={cash:0,clock:50};creditDelivery(rent,w,{id:'a',pay:100});const before=w.cash;w.cash+=70;creditGameCash(w,70,'questionable',before);assert.equal(payRent(rent,w,150),150);assert.equal(w.cash,20);assert.deepEqual(rentSources(rent),{wages:100,questionable:50,cheat:0,unknown:0});assert.equal(rentTone(rent),'concern');assert.equal(payRent(rent,w,50),0);
const legacy={rent:125,earned:200,rentPayments:[{amount:50}]};assert.deepEqual(rentSources(legacy),{wages:0,questionable:0,cheat:0,unknown:125});assert.equal(rentTone(legacy),'uncertain');
const cash={cash:25};reconcileCash(cash);cash.cash=10;reconcileCash(cash);cash.cash+=25;creditGameCash(cash,25,'wages',10);const c={rent:0,earned:0};assert.equal(payRent(c,cash,35),35);assert.deepEqual(rentSources(c),{wages:25,questionable:0,cheat:0,unknown:10});
console.log('PASS five chapters, fifteen stable entries, unlocks, save/carry, one completion, legacy authored progression, real wallet credits and rent allocations');

const mod={cash:12,clock:8};assert.ok(markModUse(mod,'godMode'));assert.equal(markModUse(mod,'godMode'),false);assert.equal(mod.modUse.first.key,'godMode');markModUse(mod,'infiniteCash');assert.equal(mod.modUse.first.key,'godMode');mod.cash=999999;creditGameCash(mod,999987,'cheat',12);noteCheatGrant(mod,999987);const cheatRent={rentDue:150,rent:0,earned:0};assert.equal(payRent(cheatRent,mod,150),150);assert.deepEqual(rentSources(cheatRent),{wages:0,questionable:0,cheat:138,unknown:12});assert.equal(rentTone(cheatRent),'cheat');assert.equal(mod.modUse.firstCashGrant.amount,999987);assert.equal(mod.modUse.cashGranted,999987);
assert.equal(rentTone({rent:150,rentPayments:[{amount:150,source:{wages:150,cheat:0}}]}),'wages');
console.log('PASS first enabled mod recorded once, actual cash grant tagged cheat, rent source separate and no inference from unknown');
