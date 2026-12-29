import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../public/vendor/three.module.js';
import {CITY_WEAPON_ART,replaceCityWeaponArt} from '../public/city-weapon-art.js';
globalThis.ProgressEvent=class{constructor(type,opts){Object.assign(this,{type},opts)}};
globalThis.fetch=async request=>new Response(fs.readFileSync(new URL(typeof request==='string'?request:request.url)));
for(const name of Object.keys(CITY_WEAPON_ART)){
 for(const firstPerson of [false,true]){
  const host=new T.Group(),fallback=new T.Mesh(new T.BoxGeometry(1,1,1));host.add(fallback);
  assert.equal(await replaceCityWeaponArt(host,name,{firstPerson}),true,name);
  assert.equal(fallback.visible,false);
  assert.equal(host.userData.cityAsset,CITY_WEAPON_ART[name][0]);
  assert.ok(host.children[1].name.startsWith('console-art:'));
  const size=new T.Box3().setFromObject(host.children[1]).getSize(new T.Vector3());
  assert.ok(Math.abs(Math.max(size.x,size.y,size.z)-CITY_WEAPON_ART[name][1])<.0001);
 }
}
const host=new T.Group(),fallback=new T.Mesh(new T.BoxGeometry(1,1,1));host.add(fallback);
assert.equal(await replaceCityWeaponArt(host,'Bat'),false);
assert.equal(fallback.visible,true);
console.log('City art: all six existing GLBs loaded in both views; fallback remains for unmapped props.');
