/* Weapons: per-type stats, weapon Qi reserve drawn per slash, and a Aura/Weapon output split.
   Pure logic on window.MurimWeapons. Old saves hydrate lazily: no weapon means fist, aura mode. */
(function(root){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TYPES={
  sword:{name:'Sword',atk:1,pen:.8,speed:1,reach:2.6,dur:1,resonance:1,stab:1,skill:'balanced'},
  saber:{name:'Saber',atk:1.2,pen:.9,speed:.85,reach:2.4,dur:1.1,resonance:.9,stab:.95,skill:'heavy'},
  spear:{name:'Spear',atk:.85,pen:1.2,speed:.9,reach:3.6,dur:.95,resonance:1,stab:1.05,skill:'thrust'},
  dagger:{name:'Dagger',atk:.7,pen:1.45,speed:1.5,reach:1.8,dur:.8,resonance:1.1,stab:.85,skill:'quick'},
  staff:{name:'Staff',atk:.8,pen:.6,speed:1,reach:3,dur:1.2,resonance:1.05,stab:1.3,skill:'guard'}
};
const RANKS=[['Itoeh',0,99],['Mitoeh',100,499],['Estoch',500,999],['Kinueh',1000,Infinity]];
const QUALITIES=['Low','Mid','High','Peak'];
const rankOf=q=>{for(const [n,a,b] of RANKS)if(q>=a&&q<=b)return n;return 'Itoeh'};
/* Make a weapon. reserveMax is its own Qi pool; the player's Qi never pays for weapon skills. */
function make(type='sword',o={}){const t=TYPES[type]||TYPES.sword,invested=o.invested??0,q=QUALITIES.includes(o.quality)?o.quality:'Mid';
  return{id:o.id||('w'+Date.now().toString(36)+Math.floor(Math.random()*999)),type:TYPES[type]?type:'sword',name:o.name||t.name,rank:rankOf(invested),quality:q,
    invested,reserveMax:Math.max(0,invested),reserve:Math.max(0,o.reserve??invested),
    atk:Math.round(20*t.atk*(1+QUALITIES.indexOf(q)*.12)),pen:Math.round(10*t.pen*(1+QUALITIES.indexOf(q)*.1)),
    dur:Math.round(150*t.dur),durMax:Math.round(150*t.dur),speed:t.speed,reach:t.reach,resonance:Math.round(50*t.resonance),stability:Math.round(60*t.stab),
    skills:[],keyCost:o.keyCost??Math.max(10,Math.round(invested*.05)),history:[]};
}
/* Output split. s.output is the aura slider (5–100); s.weaponOutput is the weapon slider.
   powerSource chooses which one the single slider edits. Weapon output is capped by reserve. */
function mode(s){return s.powerSource==='weapon'?'weapon':'aura'}
function setOutput(s,v){const n=clamp(Math.round(+v||0),5,100);if(mode(s)==='weapon')s.weaponOutput=n;else s.output=n;return n}
function getOutput(s,m=mode(s)){return m==='weapon'?clamp(s.weaponOutput??40,5,100):clamp(s.output??40,5,100)}
/* Cost of one weapon slash at the chosen weapon output. Basic strikes cost nothing from the reserve. */
function slashCost(w,weaponPct){if(!w)return 0;return Math.round(w.keyCost*clamp(weaponPct,5,100)/100)}
/* Draw from the weapon reserve. Returns how much was actually spent; never goes below zero. */
function draw(w,want){if(!w||want<=0)return 0;const spent=Math.min(w.reserve,want);w.reserve-=spent;return spent}
/* Player Qi refills the reserve; it cannot exceed reserveMax. */
function refill(w,amount){if(!w)return 0;const add=Math.min(w.reserveMax-w.reserve,Math.max(0,amount));w.reserve+=add;return add}
/* Damage for one weapon strike, scaled by weapon output and weapon quality/stats. */
function strikeDamage(w,weaponPct){if(!w)return 0;const q=clamp(weaponPct,5,100)/100;return w.atk*q*w.speed*(w.stability/60)}
/* Hydrate older saves: no weapon object yet, so the fist is used. */
function hydrate(s){if(!s)return s;if(s.powerSource!=='weapon')s.powerSource='aura';if(s.weaponOutput==null)s.weaponOutput=40;if(s.weapon===undefined)s.weapon=null;return s}
root.MurimWeapons={TYPES,RANKS,QUALITIES,rankOf,make,mode,setOutput,getOutput,slashCost,draw,refill,strikeDamage,hydrate};
})(typeof window==='undefined'?globalThis:window);
