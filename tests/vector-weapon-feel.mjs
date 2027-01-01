import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DESIGNS,FINISHES,buildWeapon,muzzlePart} from '../public/vector-guns.js';
import {GEAR_OPTIONS,gearGroup,customArt,gameWeaponProfile,gameWeaponBars,aimAdvance,aimCurve,reloadPose} from '../public/vector-weapon-feel.js';
const classes=['sidearm','assault','lmg','sniper','smg','shotgun'];
let variants=0;
for(const [i,name] of classes.entries()){
 const base=JSON.parse(fs.readFileSync(new URL('../public/vector-models/'+name+'.json',import.meta.url),'utf8'));
 const original=JSON.stringify(base);
 for(const [id] of DESIGNS[i]){
  variants++;const a=buildWeapon(base,i,id,'arctic'),h=gameWeaponProfile(i,id);
  assert.ok(a.parts.length>=4&&a.damage>0&&a.rate>0&&a.mag>0);
  assert.equal(a.design,id);assert.ok(h.adsTime>=.09&&h.reload>0&&h.move>0);
  const b=muzzlePart(a); assert.ok(b&&b[3]-b[6]/2<=0);
  assert.ok(gameWeaponBars(a,i,h,a.mag).every(([,v])=>v>=0&&v<=100));
 }
 assert.equal(JSON.stringify(base),original,'variant building must not mutate shared model data');
}
assert.ok(variants>=33);assert.equal(Object.keys(FINISHES).length,11);
assert.ok(GEAR_OPTIONS.every(r=>r[2]&&r[1]>=0));assert.equal(gearGroup('Quick swap magazine'),'magazine');
assert.equal(gearGroup('Balanced stock'),gearGroup('Compact stock'));
const baseline=gameWeaponProfile(1,'ar1'),fast=gameWeaponProfile(1,'ar1',{'Quick swap magazine':true,'Compact stock':true}),
 heavy=gameWeaponProfile(1,'ar1',{'High capacity magazine':true,'Balanced stock':true});
assert.ok(fast.adsTime<baseline.adsTime&&fast.reload<baseline.reload&&fast.move>baseline.move&&fast.kick>baseline.kick);
assert.ok(heavy.reload>baseline.reload&&heavy.move<baseline.move&&heavy.kick<baseline.kick);
assert.ok(gameWeaponProfile(1,'ar1',{'Laser sight':true}).hip<baseline.hip);
assert.ok(gameWeaponProfile(3,'northstar').adsTime<gameWeaponProfile(3,'amr').adsTime);
assert.equal(gameWeaponProfile(5,'slug').pellets,1);assert.equal(gameWeaponProfile(5,'pump').pellets,9);
assert.equal(customArt('ar1','stock',{}),false);assert.equal(customArt('sentinel','stock',{}),true);
assert.equal(customArt('ar1','arctic',{}),true);assert.equal(customArt('ar1','stock',{'Laser sight':true}),true);
assert.equal(aimCurve(0),0);assert.equal(aimCurve(1),1);assert.ok(aimAdvance(0,true,.1,.1)>.9);
assert.ok(aimAdvance(1,false,.1,.1)<.03);
const slow=reloadPose(1.5,3,2),quick=reloadPose(.5,1,0);assert.equal(slow.phase,quick.phase);assert.equal(slow.mag,quick.mag);
assert.equal(reloadPose(0,3,2).dip,0);assert.equal(reloadPose(1,3,5).mag,0);
console.log('PASS fictional game handling variants, gear trade-offs, muzzle markers, ADS and reload animation profiles');
