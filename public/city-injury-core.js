// Fictional character-game balance only. Regions describe broad rendered rig
// colliders, NOT real anatomy. Equal HP damage across all regions; differences
// are short presentation/movement states and an equipment resource.
export const GAME_HIT_REGIONS=Object.freeze(['movement','core','edge']);
export const normalizeRegion=r=>GAME_HIT_REGIONS.includes(r)?r:'core';
const finite=(x,fallback=0)=>Number.isFinite(Number(x))?Number(x):fallback;
export const cap=(x,min,max)=>Math.max(min,Math.min(max,x));
export function resolveGameImpact({hp=100,armor=0,amount,region='core',scale=1,priorMovement=0,kinetic=false,canFall=true,nonlethal=false}={}){
 hp=cap(finite(hp,100),0,100);armor=cap(finite(armor),0,100);region=normalizeRegion(region);
 const input=cap(finite(amount)*cap(finite(scale,1),0,2),0,200);
 // A fixed fictional resource absorbs at most 45% of each hit. It never
 // changes hit accuracy, never eliminates all damage, and drains exactly once.
 if(!input||hp<=0)return{accepted:false,hp,armor,damage:0,armorAbsorbed:0,region,movement:0,stagger:0,down:0,force:0};
 const armorAbsorbed=Math.min(armor,input*.45),damage=Math.min(nonlethal?Math.max(0,hp-1):hp,input-armorAbsorbed),next=cap(hp-damage,0,100),movement=region==='movement'?cap(2.3+input*.018+Math.min(2,Math.max(0,priorMovement))*.5,2.3,5.5):0;
 const stagger=region==='core'?cap(.30+input*.004,.3,.62):region==='movement'?.22:.18;
 const hardFall=canFall&&(kinetic||region==='movement'&&(priorMovement>0||input>=28)||input>=88);
 // Temporary movement stumble <= 1.20s; a genuine knockout is a different
 // long-lived state for the existing medical service. No instant kill zones.
 const down=next<=0?8:hardFall?1.20:0;
 return{accepted:true,hp:next,armor:armor-armorAbsorbed,damage,armorAbsorbed,region,movement,stagger,down,force:cap(1.5+input*.045,1.5,6.5)}
}
