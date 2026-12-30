import assert from 'node:assert/strict';
import {resolveGameImpact as hit,GAME_HIT_REGIONS} from '../public/city-injury-core.js';
const r=GAME_HIT_REGIONS.map(region=>hit({hp:100,armor:60,amount:40,region}));assert.ok(r.every(x=>x.damage===r[0].damage&&x.hp===78&&x.armorAbsorbed===18&&x.armor===42));assert.equal(r[0].down,1.2);assert.ok(r[0].movement>2&&r[1].stagger>.3&&r[2].stagger<r[1].stagger);
const saved=hit({hp:20,armor:0,amount:40,region:'edge'});assert.equal(saved.hp,0);assert.equal(saved.down,8);assert.equal(hit({hp:0,amount:40}).accepted,false);assert.equal(hit({hp:100,amount:-100}).accepted,false);assert.equal(hit({hp:100,amount:20,scale:.5}).damage,10);
let hp=100,armor=2;for(let i=0;i<8;i++){let q=hit({hp,armor,amount:7});assert.ok(q.armor>=0);hp=q.hp;armor=q.armor}assert.equal(armor,0);assert.equal(hp,46);console.log('PASS fictional equal HP across hit regions, equipment absorption, movement/stagger duration, no HP underflow, bounded scale, exact resource depletion');
