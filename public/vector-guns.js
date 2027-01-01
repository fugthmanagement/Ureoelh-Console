// Weapon designs and finishes. Each design reshapes the class's base model and trades stats.
// Order of classes matches the engine: sidearm, assault, lmg, sniper, smg, shotgun.
// design: [id, name, {dmg, rate, mag, range}, {barrel: length x, body: thickness x, stock: 'none'|'skeleton'|'heavy', mag: 'drum'|'long'|'short', add: [...], color}]
export const DESIGNS=[
  [['p9','P9 Service',{},{}],['talon','Talon .45',{dmg:1.3,mag:.75,rate:1.2},{body:1.25,barrel:1.3}],['wasp','Wasp Auto',{dmg:.7,rate:.55,mag:1.6},{mag:'long',add:['comp']}],['judge','Judge Revolver',{dmg:1.8,mag:.5,rate:1.6,range:1.2},{body:1.1,barrel:2.6,add:['drum-cyl'],color:'#8b9196'}],['whisper','Whisper SD',{dmg:.92,range:.9},{add:['suppressor']}],['sparrow','Sparrow Scout',{dmg:.85,rate:.82,mag:1.2,range:.92},{body:.88,barrel:.82,add:['comp'],color:'#4d5461'}]],
  [['ar1','Vanguard AR',{},{}],['k47','Kodiak 47',{dmg:1.18,rate:1.15},{body:1.05,mag:'curve',color:'#2b2a27'}],['carbine','Ridge Carbine',{rate:.9,range:.85,dmg:.95},{barrel:.6,stock:'skeleton',add:['foregrip']}],['bullpup','Hornet Bullpup',{range:1.1,mag:.85},{stock:'none',bullpup:true,add:['carry']}],['marks','Longbow DMR',{dmg:1.6,rate:1.9,range:1.3,mag:.67},{barrel:1.45,add:['scope','bipod']}],['hush','Nightfall SD',{dmg:.9,range:.95,rate:.95},{barrel:.7,add:['suppressor','foregrip'],color:'#1d2226'}],['sentinel','Sentinel Patrol',{dmg:1.1,rate:1.12,mag:1.13,range:1.05},{body:1.1,stock:'skeleton',add:['carry','foregrip'],color:'#444b44'}]],
  [['mk60','Bulwark LMG',{},{}],['saw','Ripsaw SAW',{rate:.82,dmg:.9,mag:1.25},{barrel:.85,mag:'drum',add:['carry','bipod']}],['anvil','Anvil HMG',{dmg:1.35,rate:1.35,mag:.8},{body:1.25,barrel:1.25,stock:'heavy',add:['shroud','bipod']}],['storm','Storm Support',{dmg:.91,rate:.92,mag:1.42,range:.89},{body:1.15,barrel:.7,mag:'drum',add:['carry','foregrip'],color:'#3d4f5a'}]],
  [['bolt','Recon Bolt',{},{}],['amr','Titan .50',{dmg:1.45,rate:1.5,mag:.8,range:1.15},{body:1.3,barrel:1.3,stock:'heavy',add:['muzzle','bipod']}],['semi','Viper Semi',{dmg:.66,rate:.45,mag:2},{barrel:.85,mag:'long',stock:'skeleton'}],['ghost','Ghost SD',{dmg:.9,range:.9},{add:['suppressor','bipod'],color:'#d9dee0'}],['northstar','Northstar Scout',{dmg:.78,rate:.74,mag:1.2,range:.8},{body:.9,barrel:.7,stock:'skeleton',add:['scope'],color:'#626c6e'}]],
  [['smg5','Sting SMG',{},{}],['mp','Courier MP',{rate:.85,dmg:.92},{barrel:1.4,add:['shroud']}],['p90','Halo PDW',{mag:1.8,dmg:.9},{body:1.15,stock:'none',mag:'top'}],['vector','Kriss Vector',{rate:.75,dmg:.95,mag:.85},{body:1.1,stock:'skeleton',add:['foregrip'],color:'#20252b'}],['uzi','Brick Uzi',{dmg:1.1,rate:1.05,range:.85},{barrel:.5,stock:'none',mag:'long'}],['dash','Dash Compact',{dmg:.83,rate:.87,mag:1.1,range:.85},{body:.87,barrel:.75,stock:'none',add:['comp'],color:'#545c59'}]],
  [['pump','Breacher Pump',{},{}],['auto','Rattler Auto',{dmg:.62,rate:.5,mag:1.5},{mag:'drum',add:['foregrip']}],['double','Twin Barrel',{dmg:1.35,mag:.34,rate:.6,range:.85},{barrel:.75,add:['twin']}],['slug','Slug Hunter',{dmg:.95,range:1.7,rate:1.15},{barrel:1.3,add:['scope']}],['breakwater','Breakwater Guard',{dmg:1.15,rate:1.1,mag:1.33,range:.9},{body:1.15,barrel:1.1,stock:'heavy',mag:'long',add:['shroud'],color:'#49626b'}]]
];
export const FINISHES={stock:['Factory',null],black:['Matte black','#15181a'],steel:['Worn steel','#6f777b'],tan:['Desert tan','#b59a6a'],woodland:['Woodland green','#4d6135'],silver:['Brushed silver','#c3c9cc'],redline:['Redline','#8f1f1f'],rust:['Rusted industrial','#7a4a2b'],arctic:['Arctic slate','#a9b7c5'],night:['Midnight graphite','#252d42'],copper:['Copper dusk','#966347']};
// Original, earned cosmetic finishes. They never change gameplay statistics.
export const EARNED_FINISHES={
 'ops-ember':['Ember Signal','#4a2933','#f09272','#a54354'],
 'ops-verdant':['Verdant Circuit','#184b47','#83c7a0','#276f62'],
 'ops-lunar':['Lunar Drift','#353552','#bfb2de','#716a9b'],
 'ops-sunrise':['Sunrise Relay','#514133','#ffcf83','#b36645'],
 'winter-evergreen':['Evergreen Ribbon','#1d483d','#db9d77','#943b42'],
 'winter-glacier':['Glacier Circuit','#406078','#c9ecf1','#91bfdb'],
 'winter-aurora':['Aurora Veil','#243c58','#82ddc2','#9e80cb'],
 'winter-midnight':['Midnight Countdown','#211d36','#f5d27b','#765baa']
};
const BODY=['receiver','frame','slide','guard','stock','wood'];
export function buildWeapon(base,i,designId,finishId){
  const list=DESIGNS[i]||[],d=list.find(x=>x[0]===designId)||list[0];if(!d)return base;
  const [id,name,stat,look]=d,rewardFinish=EARNED_FINISHES[finishId],tint=(rewardFinish||FINISHES[finishId])?.[1]||null;
  let parts=base.parts.map(p=>p.slice());
  if(i===0&&!parts.some(p=>p[0]==='magazine')&&id!=='judge')parts.push(['magazine',0,-.235,-.028,.071,.065,.095,'#353c42']);
  if(i===5&&['auto','breakwater'].includes(id)&&!parts.some(p=>p[0]==='magazine'))parts.push(['magazine',0,-.18,-.24,.13,.19,.12,'#39464a']);
  const find=n=>parts.find(p=>p[0]===n),barrel=find('barrel'),mag=find('magazine');
  const front=barrel?barrel[3]+barrel[6]/2:0; // rear end of the barrel stays fixed
  if(barrel&&look.barrel){barrel[6]*=look.barrel;barrel[3]=front-barrel[6]/2}
  if(look.body)for(const p of parts)if(BODY.includes(p[0])&&p[0]!=='stock'){p[4]*=look.body;p[5]*=look.body}
  if(look.color)for(const p of parts)if(BODY.includes(p[0]))p[7]=look.color;
  const stock=find('stock');
  if(look.stock==='none')parts=parts.filter(p=>p[0]!=='stock');
  else if(stock&&look.stock==='skeleton'){stock[5]=.04;stock[2]+=.05;parts.push(['stock',0,stock[2]-.11,stock[3],.05,.04,stock[6],stock[7]],['stock',0,stock[2]-.055,stock[3]+stock[6]/2,.07,.15,.04,stock[7]])}
  else if(stock&&look.stock==='heavy'){stock[5]*=1.35;stock[4]*=1.2;parts.push(['pad',0,stock[2],stock[3]+stock[6]/2,.17,.24,.05,'#17191a'])}
  if(look.bullpup&&mag)mag[3]=.02;
  if(mag&&look.mag==='drum'){mag[4]=.22;mag[5]=.22;mag[6]=.22}
  if(mag&&look.mag==='long'){mag[2]-=mag[5]*.3;mag[5]*=1.6}
  if(mag&&look.mag==='curve'){mag[5]*=.7;parts.push(['magazine',0,mag[2]-mag[5]*.8,mag[3]-.05,mag[4],mag[5]*.8,mag[6]*.9,mag[7]])}
  if(mag&&look.mag==='top'){mag[2]=.11;mag[5]=.05;mag[6]=.34}
  const b=find('barrel'),tip=b?b[3]-b[6]/2:-.4,by=b?b[2]:.04,dark='#14181a';
  for(const a of look.add||[]){
    if(a==='suppressor')parts.push(['barrel',0,by,tip-.11,.09,.09,.22,dark]);
    if(a==='comp'||a==='muzzle')parts.push(['muzzle',0,by,tip-.04,a==='muzzle'?.13:.08,.08,.08,dark]);
    if(a==='foregrip')parts.push(['foregrip',0,-.14,-.55,.06,.14,.07,dark]);
    if(a==='carry')parts.push(['carry',0,.17,-.34,.03,.03,.26,dark],['carry',0,.13,-.23,.03,.08,.03,dark],['carry',0,.13,-.45,.03,.08,.03,dark]);
    if(a==='scope')parts.push(['optic',0,.15,-.3,.09,.09,.3,'#232d32']);
    if(a==='bipod')parts.push(['bipod',-.06,-.14,tip+.22,.025,.22,.025,dark],['bipod',.06,-.14,tip+.22,.025,.22,.025,dark]);
    if(a==='shroud')parts.push(['shroud',0,by,tip+.16,.11,.11,.2,'#3a4246']);
    if(a==='twin')for(const p of parts.filter(p=>p[0]==='barrel')){p[1]=-.04;parts.push(['barrel',.04,p[2],p[3],p[4],p[5],p[6],p[7]])}
    if(a==='drum-cyl')parts.push(['cylinder',0,0,-.13,.13,.12,.11,'#a7adb1']);
  }
  if(tint)for(const p of parts)if(BODY.includes(p[0])||p[0]==='cylinder'||p[0]==='shroud')p[7]=tint;
  if(rewardFinish){const [,baseColor,accent,detail]=rewardFinish;for(const p of parts){if(['magazine','grip','foregrip','pad'].includes(p[0]))p[7]=detail;else if(p[0]==='muzzle'||p[0]==='carry')p[7]=accent}
    const shell=parts.find(p=>['receiver','frame','slide','guard'].includes(p[0]));
    if(shell){for(const side of [-1,1])for(let j=0;j<3;j++){const dz=(j-1)*shell[6]*.13;parts.push(['finish-panel',shell[1]+side*(shell[4]/2+.002),shell[2],shell[3]+dz,.006,shell[5]*.73,shell[6]*.055,j===1?accent:detail])}}
  }
  const m=(v,k)=>v*(stat[k]??1);
  return {...base,design:id,name,parts,mag:Math.max(2,Math.round(m(base.mag,'mag'))),damage:Math.round(m(base.damage,'dmg')),rate:+m(base.rate,'rate').toFixed(3),range:Math.round(m(base.range,'range'))};
}

// Local visual muzzle marker for the rendered scene, including extended fictional barrels.
export function muzzlePart(w){return w?.parts?.filter(p=>p[0]==='muzzle'||p[0]==='barrel').reduce((a,b)=>!a||b[3]-b[6]/2<a[3]-a[6]/2?b:a,null)}
