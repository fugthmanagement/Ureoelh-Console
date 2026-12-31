// Fictional game inventory: all numeric values are internal balance settings,
// not real equipment specifications. Legacy IDs remain stable for old saves.
const list=[
 ['Pistol','Pistol','Pistol','pistol',60,32,.42,120,24],
 ['Harbor Nine','Pistol','Pistol','pistol-2',54,30,.34,145,24],
 ['Aster Compact','Pistol','Pistol','pistol-3',48,29,.30,155,24],
 ['Revolver','Pistol','Revolver','revolver-2',72,38,.62,160,18],
 ['Cinder Six','Pistol','Revolver','revolver-3',66,36,.52,185,18],
 ['Uzi','SMG','Uzi','submachine-gun-2',35,28,.14,220,60],
 ['SMG','SMG','SMG','submachine-gun',38,30,.12,285,60],
 ['Nightline','SMG','SMG','submachine-gun-2',33,31,.11,310,60],
 ['Shotgun','Shotgun','Shotgun','shotgun',82,19,.82,280,24],
 ['Moss Guard','Shotgun','Shotgun','shotgun-2',75,23,.72,340,24],
 ['Briar Scout','Shotgun','Shotgun','shotgun-short-stock',68,20,.65,305,24],
 ['Carbine','Rifle','Carbine','assault-rifle',58,42,.22,360,90],
 ['Ridge Atlas','Rifle','Carbine','assault-rifle-2',62,44,.28,410,90],
 ['Vale Runner','Rifle','Carbine','bullpup',52,38,.19,385,90],
 ['Iron Mesa','LMG','Carbine','assault-rifle-3',43,46,.17,520,90],
 ['Cobalt Field','LMG','Carbine','assault-rifle-2',47,48,.21,580,90],
 ['Longview','Sniper','Carbine','sniper-rifle',84,75,1.05,620,18,.38],
 ['Skyglass','Sniper','Carbine','sniper-rifle-2',78,70,.88,690,18,.45],
 ['Northstar','Sniper','Carbine','sniper-rifle-3',90,80,1.25,760,18,.32]
];
export const WEAPON_PROFILES=Object.freeze(Object.fromEntries(list.map(([id,category,art,asset,dmg,reach,rate,price,ammo,scope])=>[id,Object.freeze({id,category,art,asset:'guns/'+asset+'.glb',dmg,reach,rate,price,ammo,scope:scope||0,gun:true,twoHanded:category!=='Pistol',audio:category==='Sniper'?'Sniper':category==='LMG'?'LMG':art})])));
export const WEAPON_CATEGORIES=Object.freeze(['Pistol','SMG','Shotgun','Rifle','LMG','Sniper']);
export const FIREARM_IDS=Object.freeze(Object.keys(WEAPON_PROFILES));
export const weaponProfile=id=>WEAPON_PROFILES[id]||null;
export const isFirearm=id=>!!weaponProfile(id);
export const twoHanded=id=>!!weaponProfile(id)?.twoHanded;
export const categoryItems=category=>FIREARM_IDS.filter(id=>WEAPON_PROFILES[id].category===category);
export const ownedCategory=(owned,category)=>categoryItems(category).filter(id=>owned?.includes(id));
