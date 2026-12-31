import assert from 'node:assert/strict';
import {FIREARM_IDS,WEAPON_CATEGORIES,weaponProfile,categoryItems,ownedCategory} from '../public/city-weapon-catalog.js';
import {actionFor} from '../public/city-melee-core.js';
import {recordGamePurchase,carriedGameGear} from '../public/city-carry-core.js';
assert.equal(FIREARM_IDS.length,19);
for(const category of WEAPON_CATEGORIES){const items=categoryItems(category);assert.ok(items.length>=2);for(const id of items){const p=weaponProfile(id);assert.equal(actionFor({weapon:id,aim:true}),'Shoot');assert.ok(p.price>0&&p.ammo>0);assert.equal(!!p.scope,category==='Sniper')}}
const state={owned:['Fists','Longview','Skyglass','Harbor Nine'],weapon:'Longview',ammoByWeapon:{Longview:7,Skyglass:12},clock:0};assert.deepEqual(ownedCategory(state.owned,'Sniper'),['Longview','Skyglass']);assert.equal(carriedGameGear(state).back,'Skyglass');assert.equal(carriedGameGear(state).hip,'Harbor Nine');assert.ok(recordGamePurchase(state,{item:'Longview',amount:620}));assert.ok(recordGamePurchase(state,{item:'Ammo for Skyglass',amount:25,quantity:18}));assert.equal(JSON.parse(JSON.stringify(state)).ammoByWeapon.Longview,7);assert.ok(weaponProfile('Pistol'));assert.equal(weaponProfile('Fists'),null);console.log('PASS 19 fictional variants across six categories, legacy IDs, independent receipts/ammo, carry and action logic');
