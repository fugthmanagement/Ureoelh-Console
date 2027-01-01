// Vector Strike arcade handling & animation profile. All numbers are game-balance
// multipliers and scene units, not real-world firearm specifications.
import {HANDLING} from './vector-fx.js';
const n=(v,a,b)=>Math.max(a,Math.min(b,v));
const MODES={
  p9:{},talon:{kick:1.2,side:1.1,move:.95},wasp:{kick:.8,hip:1.18,bloom:1.35},judge:{kick:1.4,reload:1.24,move:.9},whisper:{noise:.6,flash:.65},sparrow:{adsTime:.78,reload:.85,kick:.82,move:1.05},
  ar1:{},k47:{kick:1.22,side:1.15},carbine:{kick:1.04,move:1.04,adsTime:.83},bullpup:{move:1.03,reload:1.12},marks:{kick:1.45,hip:1.15,adsTime:1.18,zoom:.82},hush:{noise:.65,flash:.65,adsTime:1.08},sentinel:{move:.96,adsTime:1.08,hip:.92},
  mk60:{},saw:{move:1.02,adsTime:.94,bloom:1.18},anvil:{kick:1.44,move:.86,adsTime:1.2},storm:{reload:1.18,adsTime:1.06,hip:1.08},
  bolt:{},amr:{kick:1.34,move:.91,adsTime:1.17},semi:{kick:.7,bloom:1.08,adsTime:.9},ghost:{noise:.65,flash:.65},northstar:{adsTime:.8,move:1.08,zoom:1.22,kick:.85},
  smg5:{},mp:{hip:.92,adsTime:.89},p90:{reload:1.25,bloom:1.16},vector:{kick:.83,hip:1.08},uzi:{hip:1.1,side:1.16},dash:{move:1.08,adsTime:.8,range:.9},
  pump:{},auto:{kick:.72,hip:1.15,bloom:1.2},double:{kick:1.35,reload:.86,move:1.03},slug:{pellets:1,hip:.55,ads:.35,zoom:.86,head:1.1},breakwater:{reload:1.18,kick:1.18,move:.94}
};
const ADS_TIME=[.12,.19,.30,.32,.13,.23],ZOOM=[47,42,45,13,47,46];
export const GEAR_OPTIONS=[
 ['Basic optic',0,'Clearer sight · normal zoom'],['Standard plus magazine',0,'More rounds · slight weight'],
 ['Basic grip',0,'Steadier view · normal mobility'],['Laser sight',60,'Tighter hip-fire · visible side light'],
 ['Reflex optic',90,'Wider sight picture · closer zoom'],['Extended magazine',120,'More rounds · slower reload'],
 ['High capacity magazine',240,'Largest reserve in magazine · slower handling'],['Field finish',45,'Cosmetic finish'],
 ['Quick swap magazine',100,'Faster reload · no capacity bonus'],['Compact stock',100,'Faster movement and ADS · less control'],
 ['Balanced stock',115,'Steadier aim · slower sprint'],['Steady grip',85,'More control · slower ADS']
];
export function gearGroup(name){return /magazine/i.test(name)?'magazine':/optic/i.test(name)?'optic':/grip/i.test(name)?'grip':/stock/i.test(name)?'stock':name}
export function customArt(design,finish,gear={}){return !!(finish&&finish!=='stock'||Object.values(gear).some(Boolean)||['sparrow','sentinel','storm','northstar','dash','breakwater'].includes(design))}
export function gameWeaponProfile(i,design,gear={}){
 const h=HANDLING[i]||HANDLING[1],d=MODES[design]||{};
 let o={...h,adsTime:ADS_TIME[i]||.19,fov:ZOOM[i]||42,noise:1,flash:1,hipMul:1};
 for(const k of ['kick','side','hip','ads','bloom','reload','head','move','adsTime'])o[k]*=(d[k]??1);
 o.fov*=d.zoom??1;o.noise=d.noise??1;o.flash=d.flash??1;o.pellets=d.pellets??h.pellets;
 if(gear['Basic grip']){o.kick*=.83;o.side*=.85;o.hip*=.9}
 else if(gear['Steady grip']){o.kick*=.72;o.side*=.74;o.hip*=.92;o.adsTime*=1.10}
 if(gear['Laser sight'])o.hip*=.78;
 if(gear['Reflex optic']&&i!==3){o.fov=35;o.adsTime*=1.06}
 else if(gear['Basic optic']&&i!==3)o.fov*=.94;
 if(gear['High capacity magazine']){o.reload*=1.25;o.move*=.91;o.adsTime*=1.13}
 else if(gear['Extended magazine']){o.reload*=1.13;o.move*=.96}
 else if(gear['Standard plus magazine'])o.reload*=1.05;
 else if(gear['Quick swap magazine'])o.reload*=.76;
 if(gear['Compact stock']){o.move*=1.06;o.adsTime*=.82;o.kick*=1.14;o.side*=1.12}
 else if(gear['Balanced stock']){o.move*=.96;o.kick*=.85;o.side*=.88}
 o.adsTime=n(o.adsTime,.09,.45);o.fov=n(o.fov,12,55);o.move=n(o.move,.72,1.18);o.reload=n(o.reload,.55,4.25);
 return o;
}
export function gameWeaponBars(w,i,h,capacity){
 return [['Power',n(w.damage*(i===5&&h.pellets>1?1.4:1.25),0,100)],['Tempo',n(9/w.rate+6,0,100)],['Reach',n(w.range/1.8,0,100)],['Control',n(100-h.kick*1900,8,100)],['Agility',n((h.move-.68)*208,0,100)],['Reload',n(110-h.reload*24,0,100)],['Capacity',n(capacity/84*100,0,100)]];
}
export function aimAdvance(value,aiming,dt,duration){const dir=aiming?1:0;return dir+(value-dir)*Math.exp(-Math.max(0,dt)*4/Math.max(.01,duration))}
export const aimCurve=t=>{t=n(t,0,1);return t*t*(3-2*t)};
export function reloadPose(remaining,total,kind){
 if(remaining<=0||total<=0)return {phase:0,dip:0,roll:0,hand:0,mag:0};
 const x=n(1-remaining/total,0,1),dip=Math.sin(Math.PI*x),mag=kind===5?0:n(Math.min((x-.12)/.20,(.82-x)/.19),0,1),hand=kind===5?Math.abs(Math.sin(x*Math.PI*3))*dip:n(Math.min(x/.28,(1-x)/.22),0,1);
 return {phase:x,dip,roll:dip*(kind===2?.55:kind===5?.27:.35),hand,mag};
}
