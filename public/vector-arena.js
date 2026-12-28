// Vector Strike III arena module: Nuketown + Crash maps, 20 perks (3 slots), killstreaks (UAV, helicopter, K9, flame), bot loadouts.
// Pure data + helpers; vector3d.js passes a context object `c` with the pieces it needs.
import {buildCity} from './vector-city.js?v=1';
export const CUSTOM_MAPS={
  Nuketown:{limit:40,ground:'#7f8a63',sky:'#bcd3e6',flat:true},
  Crash:{limit:64,ground:'#74767a',sky:'#c3d0dc',flat:true},
  'Green Valley':{limit:46,ground:'#7d9455',sky:'#b4cfe0',flat:true},
  Pinewood:{limit:46,ground:'#6d7d4c',sky:'#a9bfc4',flat:true},
  'Iron District':{limit:46,ground:'#6c6f73',sky:'#a9b8c6',flat:true},
  'Coastal Port':{limit:46,ground:'#9b988b',sky:'#a9c4ce',flat:true},
  'Neon District':{limit:46,ground:'#2c2f3a',sky:'#141a33',flat:true},
  Subway:{limit:42,ground:'#8d8f8a',sky:'#1b1d22',flat:true}
};
export const PERKS={
  1:[
    ['lightweight','Lightweight','Move 8% faster'],
    ['sleight','Sleight of Hand','Reload 40% faster'],
    ['hardline','Hardline','Streaks cost 25% less'],
    ['scavenger','Scavenger','Kills refill 15 reserve rounds'],
    ['flak','Flak Jacket','Half damage from helicopters and flames'],
    ['plate','Plate Carrier','Spawn with 80 armor'],
    ['bandolier','Bandolier','50% more reserve ammo']
  ],
  2:[
    ['stopping','Stopping Power','Deal 15% more damage'],
    ['steady','Steady Aim','30% less hip spread'],
    ['marksman','Marksman','Headshots deal 25% more'],
    ['ghost','Ghost','Invisible to enemy UAV'],
    ['cold','Cold-Blooded','Enemy helicopters and K9 ignore you'],
    ['ninja','Ninja','Enemies hear your shots from half as far'],
    ['hardhat','Hardhat','Take 10% less damage']
  ],
  3:[
    ['tenacity','Tenacity','Your kill streak survives death'],
    ['cheat','Second Chance','Survive a lethal hit once per life at 22 HP'],
    ['quickheal','Quick Heal','Health regen starts after 3s'],
    ['overclock','Overclock','Streak progress builds 40% faster'],
    ['juggernaut','Juggernaut','Spawn with 130 health'],
    ['vengeance','Vengeance','Respawn with 40 streak progress']
  ]
};
export const STREAKS={uav:{name:'UAV',cost:40},heli:{name:'Support helicopter',cost:120},dog:{name:'K9',cost:60},flame:{name:'Flame',cost:90},mortar:{name:'Mortar strike',cost:95},sentry:{name:'Auto sentry',cost:60},grenade:{name:'Grenade barrage',cost:105},armor:{name:'Armor drop',cost:70}};
const ALL=[...PERKS[1],...PERKS[2],...PERKS[3]].map(p=>p[0]);
export const perkCount=()=>ALL.length;

export function buildMap(name,c){buildCity(name,c,CUSTOM_MAPS[name]?.limit||46)}
 
// ---- perks, streaks, bot AI helpers ----
export function createArena(c){
  const {T,scene,box,V,rand}=c;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mesh=(parent,geometry,color,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m};
  const key='vector3d-perks';
  let loadout=['lightweight','stopping','tenacity'];
  try{const s=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(s)&&s.length===3)loadout=s}catch{}
  const uav=[0,0],helis=[],dogs=[],sentries=[],strikes=[];let now=0,msgAt=0;
  const has=(a,id)=>!!a?.perks?.includes(id);
  const streakDamage=(target,amount,owner,kind)=>{if(!target?.alive)return;const counted=target.credited;c.damage(target,amount,owner);if(!counted&&(target.credited||!target.alive)&&owner){owner.streakKills=(owner.streakKills||0)+1;owner.lastStreakKill=kind}};
  const pickBot=()=>{ // each bot has favourite perks it prefers to take
    const favs=Array.from({length:3},()=>rand(0,1));const out=[];
    for(let slot=1;slot<=3;slot++){const list=PERKS[slot];const w=list.map((_,i)=>.4+((i*.37+favs[slot-1])%1));let t=w.reduce((a,b)=>a+b,0)*Math.random(),i=0;for(;i<w.length-1&&(t-=w[i])>0;i++);out.push(list[i][0])}return out};
  const drones=[null,null];const limitFor=team=>c.mode==='Zombie Survival'&&team===0?3:1;
  const api={
    PERKS,STREAKS,loadout:()=>loadout.slice(),
    setLoadout(a){loadout=a.slice(0,3);try{localStorage.setItem(key,JSON.stringify(loadout))}catch{}},
    has,
    assign(p,bots){p.perks=loadout.slice();for(const b of bots){b.perks=pickBot();b.sup=rand(0,30);b.plan=['uav','heli','dog','flame'][Math.floor(rand(0,4))]}},
    reset(){uav[0]=uav[1]=0;for(const t of [0,1])if(drones[t]){scene.remove(drones[t].g);drones[t]=null}for(const h of helis.splice(0))scene.remove(h.g);for(const d of dogs.splice(0))scene.remove(d.g);for(const q of sentries.splice(0))scene.remove(q.g);strikes.length=0},
    speedMul:a=>has(a,'lightweight')?1.08:1,
    reloadMul:a=>has(a,'sleight')?.6:1,
    reserveMul:a=>has(a,'bandolier')?1.5:1,
    spreadMul:a=>has(a,'steady')?.7:1,
    hearMul:a=>has(a,'ninja')?.25:1,
    costOf(a,k){return Math.round(STREAKS[k].cost*(has(a,'hardline')?.75:1))},
    mod(a,n,by,crit){if(by&&by!==a){if(has(by,'stopping'))n*=1.15;if(crit&&has(by,'marksman'))n*=1.25}if(has(a,'hardhat'))n*=.9;a.hitAt=now;return n},
    flak:a=>has(a,'flak')?.5:1,
    cheat(a){if(has(a,'cheat')&&!a.usedCheat){a.usedCheat=true;return true}return false},
    keepStreak:a=>has(a,'tenacity')||a.usedCheat&&false,
    kill(by){if(!by||by===c.p)return;by.sup=(by.sup||0)+22*(has(by,'overclock')?1.4:1)},
    spawn(a){a.usedCheat=false;a.hitAt=-99;a.maxHp=has(a,'juggernaut')?130:100;a.hp=a.maxHp;if(has(a,'plate'))a.armor=80;a.baseSpeed??=a.speed;a.speed=a.baseSpeed*api.speedMul(a);
      if(has(a,'vengeance')){if(a===c.p)c.setSupport(Math.max(c.getSupport(),40));else a.sup=Math.max(a.sup||0,40)}},
    // streak activation (player or bot)
    call(kind,team,owner){
      if(kind==='uav'){uav[team]=25;if(owner===c.p)c.radio('UAV online');return true}
      if(kind==='heli'){if(helis.filter(h=>h.team===team).length>=limitFor(team))return false;const mode=arguments[3]||'offense',g=new T.Group();box(g,team===0?'#44596a':'#6a4a44',0,0,0,2.2,1.6,6);box(g,'#222a2d',0,.2,3.4,.5,.5,3);box(g,'#1c2224',0,1,0,13,.08,.5);box(g,'#1c2224',0,1,0,.5,.08,13);box(g,'#b7c2c0',-.75,.1,-.2,.35,.25,1.2);box(g,'#b7c2c0',.75,.1,-.2,.35,.25,1.2);scene.add(g);const enemies=allies=>allies.filter(e=>e.alive&&e.team!==team&&e.team<2);const near=enemies([c.p,...c.bots]).sort((a,b)=>a.pos.distanceToSquared(owner.pos)-b.pos.distanceToSquared(owner.pos));const center=near[0]?.pos||owner.pos;const spawn=near.length?center.clone().add(V(rand(-14,14),rand(18,25),rand(-14,14))):owner.pos.clone().add(V(rand(-18,18),rand(18,25),rand(-18,18)));g.position.copy(spawn);helis.push({team,owner,g,mode,t:rand(90,180),hp:300,ammo:mode==='offense'?72:48,fire:.8,goal:spawn.clone(),orbit:rand(0,Math.PI*2),repath:0,exit:false});if(owner===c.p)c.radio(mode==='offense'?'Offensive helicopter inbound':'Defensive helicopter on station');return true}
      if(kind==='dog'){if(dogs.filter(d=>d.team===team).length>=limitFor(team))return false;const g=new T.Group();box(g,'#78634b',0,.55,0,.45,.45,.9);box(g,'#514638',0,.73,-.55,.32,.34,.38);const legs=[];for(const x of [-.16,.16])for(const z of [-.3,.3])legs.push(box(g,'#66533d',x,.22,z,.12,.42,.14));scene.add(g);g.position.copy(owner.pos);dogs.push({team,owner,g,legs,time:Infinity,hit:0,hp:70});return true}
      if(kind==='grenade'){const targets=[c.p,...c.bots].filter(e=>e.alive&&e.team!==team&&e.team<2).sort((x,y)=>x.pos.distanceToSquared(owner.pos)-y.pos.distanceToSquared(owner.pos)).slice(0,3);for(const target of targets){const g=new T.Group();const shell=new T.Mesh(new T.SphereGeometry(.18,10,8),new T.MeshStandardMaterial({color:'#3c4840'}));g.add(shell);const cap=new T.Mesh(new T.CylinderGeometry(.055,.055,.12,8),new T.MeshStandardMaterial({color:'#b4a06a'}));cap.position.y=.19;g.add(cap);g.position.copy(owner.pos).add(V(rand(-2,2),1.2,rand(-2,2)));scene.add(g);strikes.push({target,owner,team,t:1.15,damage:54,grenade:g})}if(owner===c.p)c.msg('Grenade barrage incoming');return true}if(kind==='flame'){owner.flameT=14;return true}if(kind==='armor'){owner.armor=Math.min(100,(owner.armor||0)+60);if(owner===c.p)c.msg('Armor resupply delivered');return true}if(kind==='mortar'){const foes=[c.p,...c.bots].filter(e=>e.alive&&e.team!==team&&e.team<2).sort((a,b)=>a.pos.distanceToSquared(owner.pos)-b.pos.distanceToSquared(owner.pos)).slice(0,4);for(const e of foes)strikes.push({target:e,owner,team,t:1.5,damage:42});if(owner===c.p)c.msg('Mortar strike inbound');return true}if(kind==='sentry'){if(sentries.filter(q=>q.team===team).length>=limitFor(team)){if(owner===c.p)c.msg('Sentry limit reached');return false}const g=new T.Group();const base=new T.Group();mesh(base,new T.CylinderGeometry(.78,.92,.24,12),'#303b3e',0,.16,0,1,1,1);mesh(base,new T.CylinderGeometry(.48,.62,.24,10),'#59676a',0,.34,0,1,1,1);for(const ang of[0,Math.PI/2,Math.PI,Math.PI*1.5]){const leg=box(base,'#202a2d',Math.cos(ang)*.62,.09,Math.sin(ang)*.62,.13,.16,.62);leg.rotation.y=-ang}const ring=mesh(base,new T.CylinderGeometry(.42,.42,.12,12),'#8b9a98',0,.49,0,1,1,1);g.add(base);const turret=new T.Group();turret.position.y=.56;mesh(turret,new T.CylinderGeometry(.38,.48,.34,10),'#53646a',0,.12,0,1,1,1);box(turret,'#253238',0,.36,-.05,.58,.3,.58);box(turret,'#1a2429',-.17,.35,-.55,.12,.12,.92);box(turret,'#1a2429',.17,.35,-.55,.12,.12,.92);mesh(turret,new T.CylinderGeometry(.1,.1,.14,8),'#a8b4ae',0,.55,.12,1,1,1);const optic=mesh(turret,new T.SphereGeometry(.12,8,6),'#3db9d0',0,.42,-.18,1.2,.6,.5);g.add(turret);const forward=V(-Math.sin(owner.g.rotation.y),0,-Math.cos(owner.g.rotation.y)),right=V(-forward.z,0,forward.x),candidates=[owner.pos.clone().addScaledVector(forward,3.2),owner.pos.clone().addScaledVector(forward,2.2).addScaledVector(right,2),owner.pos.clone().addScaledVector(forward,2.2).addScaledVector(right,-2)];for(let ring=1;ring<=3;ring++)for(let step=0;step<12;step++){const angle=step*Math.PI/6;candidates.push(owner.pos.clone().add(V(Math.cos(angle)*ring*1.65,0,Math.sin(angle)*ring*1.65)))}let place=candidates.find(v=>c.free(v.x,v.z,.62)&&v.distanceTo(owner.pos)>1.45);if(!place){if(owner===c.p)c.msg('Sentry placement blocked · clear a little space');return false}place.y=c.height(place.x,place.z);scene.add(g);g.position.copy(place);g.rotation.y=owner.g.rotation.y;const mapTag={type:'sentry',x:place.x,z:place.z};c.mapObject?.(mapTag);sentries.push({g,turret,owner,team,t:90,fire:.25,hp:300,ammo:c.mode==='Zombie Survival'&&team===0?360:180,shotCount:0,range:64,mapTag});if(owner===c.p)c.msg('Auto sentry deployed · 180 rounds');return true}
      return false},
    heliHit(origin,dir,maxD,dmg,by){const hit=(pos,r)=>{const d=pos.clone().sub(origin),t=d.dot(dir);return t>0&&t<maxD+r&&d.addScaledVector(dir,-t).length()<r};
      for(const h of helis){if(h.team===by.team||!hit(h.g.position,3.6))continue;h.hp-=dmg;if(h.hp<=0){h.t=0;if(by===c.p)c.radio('Helicopter down')}return true}
      for(const d of dogs){if(d.team===by.team||!hit(d.g.position.clone().add(V(0,.6,0)),.9))continue;d.hp-=dmg;if(by===c.p)c.msg(d.hp<=0?'Enemy K9 down':'K9 hit');if(d.hp<=0)d.time=0;return true}
      for(const q of sentries){if(q.team===by.team||!hit(q.g.position.clone().add(V(0,.9,0)),1.1))continue;q.hp=(q.hp??220)-dmg;if(by===c.p)c.msg(q.hp<=0?'Enemy sentry destroyed':'Sentry hit');return true}
      for(let t=0;t<2;t++){const u=drones[t];if(!u||t===by.team||!hit(u.g.position,1.6))continue;u.hp-=dmg;if(by===c.p)c.msg(u.hp<=0?'Enemy UAV down':'UAV hit');if(u.hp<=0)uav[t]=0;return true}
      return false},
    get support(){return {helis,dogs,sentries,drones}},
    radarDots(ctx2,scale,myTeam){if(uav[myTeam]>0)for(const b of c.bots)if(b.alive&&b.team!==myTeam){ctx2.fillStyle='#ff6b55';ctx2.fillRect(69+b.pos.x*scale,69+b.pos.z*scale,3,3)}},
    uavTime:t=>uav[t],
    tick(dt){
      now+=dt;const p=c.p,bots=c.bots,all=[p,...bots],ms=c.mode!=='Battle Royale';
      for(let t=0;t<2;t++){if(uav[t]>0)uav[t]-=dt;let u=drones[t];if(uav[t]>0&&c.stage==='match'){if(!u){const g=new T.Group();box(g,t===0?'#6f93ad':'#c0503f',0,0,0,.5,.3,1.6);box(g,'#2b3336',0,0,0,2.8,.08,.45);box(g,'#2b3336',0,.3,.7,.08,.5,.4);scene.add(g);u=drones[t]={g,hp:90}}const ang=now*.35+t*3.14;u.g.position.set(p.pos.x+Math.cos(ang)*20,p.pos.y+14,p.pos.z+Math.sin(ang)*20);u.g.rotation.y=-ang}else if(u){scene.remove(u.g);drones[t]=null}}
      if(c.stage!=='match'){return}
      // overclock: boost the player's streak meter
      const s=c.getSupport();if(api._s!==undefined&&s>api._s&&has(p,'overclock'))c.setSupport(Math.min(150,s+(s-api._s)*.4));api._s=c.getSupport();
      // health regen (COD style)
      if(ms)for(const a of all){if(!a.alive)continue;const delay=has(a,'quickheal')?3:6,max=a.maxHp||100;if(!a.bleed&&now-(a.hitAt??-99)>delay&&a.hp<max)a.hp=Math.min(max,a.hp+dt*(has(a,'quickheal')?15:11))}
      // enemy UAV pings the player unless Ghost
      msgAt-=dt;if(uav[1]>0&&!has(p,'ghost')&&p.alive){if(msgAt<=0){msgAt=4;c.msg('ENEMY UAV ACTIVE')}for(const b of bots)if(b.alive&&b.team===1&&b.pos.distanceTo(p.pos)<60&&Math.random()<dt*.5){b.alert=3;b.heard=p.pos.clone()}}
      if(uav[0]>0)for(const b of bots)if(b.alive&&b.team===0&&Math.random()<dt*.3){const e=bots.find(x=>x.alive&&x.team===1&&!has(x,'ghost')&&x.pos.distanceTo(b.pos)<50);if(e){b.alert=3;b.heard=e.pos.clone()}}
      // bots earn and use streaks
      if(ms)for(const b of bots){if(!b.alive||b.team>1||b.isZombie||b.noStreaks||!b.plan)continue;b.sup=(b.sup||0)+dt*.45;const need=api.costOf(b,b.plan);if(b.sup>=need){const team=b.team;if(api.call(b.plan,team,b)){b.sup=0;if(team===1)c.msg('Enemy '+STREAKS[b.plan].name+' called in')}else b.sup=need*.6;b.plan=['uav','heli','dog','flame'][Math.floor(rand(0,4))]}}
      // flame on bots
      for(const b of bots){if(!(b.flameT>0)||!b.alive)continue;b.flameT-=dt;for(const e of all){if(!e.alive||e.team===b.team)continue;if(e.pos.distanceTo(b.pos)<6&&c.clearLine(b.pos.clone().add(V(0,1,0)),e.pos.clone().add(V(0,1,0))))streakDamage(e,dt*20*api.flak(e),b,'flame')}}
      // helicopters
      for(let i=helis.length-1;i>=0;i--){const h=helis[i];const burn=h.mode==='defense'?1.3:1;h.t-=dt*burn;h.fire-=dt;h.repath-=dt;const foes=all.filter(e=>e.alive&&e.team!==h.team&&e.team<2&&!has(e,'cold'));const tgt=foes.sort((a,b)=>a.pos.distanceToSquared(h.g.position)-b.pos.distanceToSquared(h.g.position))[0];if(h.repath<=0){h.repath=h.mode==='defense'?1.1:.7;if(h.mode==='defense'){const a=h.owner?.alive?h.owner:p;const ang=h.orbit;h.orbit+=.55;h.goal=a.pos.clone().add(V(Math.cos(ang)*11,22,Math.sin(ang)*11))}else if(tgt)h.goal=tgt.pos.clone().add(V(rand(-8,8),24,rand(-8,8)));else if(h.owner?.alive)h.goal=h.owner.pos.clone().add(V(rand(-15,15),23,rand(-15,15)))}const dest=h.goal.clone();dest.y=24+Math.sin(now*.9)*1.5;h.g.position.lerp(dest,Math.min(1,dt*(h.mode==='defense'?1.8:2.6)));h.g.rotation.y=Math.atan2(-(h.goal.x-h.g.position.x),-(h.goal.z-h.g.position.z));h.g.children[2].rotation.y+=dt*30;h.g.children[3].rotation.y+=dt*30;if(h.fire<=0&&h.ammo>0){h.fire=h.mode==='defense'?.48:.28;const target=foes.filter(e=>e.pos.distanceTo(h.g.position)<(h.mode==='defense'?42:78)).sort((a,b)=>a.pos.distanceToSquared(h.g.position)-b.pos.distanceToSquared(h.g.position))[0];if(target&&(target.isZombie||c.clearLine(h.g.position.clone(),target.pos.clone().add(V(0,1.4,0))))){h.ammo--;streakDamage(target,(h.mode==='defense'?7:11)*(target.isZombie?3:1)*api.flak(target),h.owner,'helicopter');c.tracer(h.g.position.clone(),target.pos.clone().add(V(0,1.2,0)))}}if(h.ammo<=0||h.t<=0||h.hp<=0){scene.remove(h.g);helis.splice(i,1);if(h.owner===c.p)c.msg(h.ammo<=0?'Helicopter out of ammunition · departing':'Helicopter support ended')}}
      for(let i=sentries.length-1;i>=0;i--){const q=sentries[i];q.t-=dt;q.fire-=dt;q.burstIn=(q.burstIn??4)-dt;q.burst=(q.burst||0)-dt;if(q.burstIn<=0){q.burstIn=10;q.burst=3}const bursting=q.burst>0,origin=q.g.position.clone().add(V(0,1.35,0)),rank=e=>Math.min(e.pos.distanceTo(q.g.position),q.owner?.alive?e.pos.distanceTo(q.owner.pos)*1.5:1e9),tgt=all.filter(e=>e.alive&&!e.downed&&e.team!==q.team&&e.team<2&&!has(e,'cold')&&!(e.emerge>0)&&e.pos.distanceTo(q.g.position)<(q.range||58)).sort((a,b)=>rank(a)-rank(b)).find(e=>c.clearLine(origin,e.pos.clone().add(V(0,.95,0))));let aligned=false;q.heat=Math.max(0,(q.heat||0)-dt*.45);q.kick=Math.max(0,(q.kick||0)-dt*8);
if(!q.fx){q.fx=[-.17,.17].map(x=>{const f=new T.Mesh(new T.ConeGeometry(.11,.34,6),new T.MeshBasicMaterial({color:'#ffd978'}));f.position.set(x,.35,-1.18);f.rotation.x=-Math.PI/2;f.visible=false;q.turret.add(f);return f});q.puffs=[]}
const turn=(want,rate)=>{const d=Math.atan2(Math.sin(want-q.turret.rotation.y),Math.cos(want-q.turret.rotation.y));q.turret.rotation.y+=clamp(d,-dt*rate,dt*rate);return Math.abs(d)};
if(tgt){const aim=tgt.pos.clone().add(V(0,.95,0)),direction=aim.clone().sub(origin);aligned=turn(Math.atan2(-direction.x,-direction.z)-q.g.rotation.y,7)<.22;q.turret.rotation.x+=(clamp(Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),-.3,.4)-q.turret.rotation.x)*Math.min(1,dt*9);
if(aligned&&q.fire<=0&&(q.ammo>0||bursting)){q.fire=bursting?.07:.22;if(!bursting)q.ammo--;q.shotCount++;q.kick=1;q.flash=.05;q.heat=Math.min(2.5,q.heat+.2);streakDamage(tgt,15*api.flak(tgt),q.owner,'sentry');c.tracer(q.turret.localToWorld(V(q.shotCount%2?.17:-.17,.35,-1.1)),aim)}}else{q.sweep=(q.sweep||0)+dt;turn(Math.sin(q.sweep*.8)*1.1,1.6);q.turret.rotation.x*=.9}
q.flash=(q.flash||0)-dt;for(const f of q.fx){f.visible=q.flash>0;f.scale.setScalar(.7+Math.random()*.7)}q.turret.position.z=0;q.turret.position.y=.56-q.kick*.025;
q.smoke=(q.smoke||0)-dt;if(q.heat>.35&&q.smoke<=0){q.smoke=aligned?.16:.09;for(const x of [-.17,.17]){const m=new T.Mesh(new T.SphereGeometry(.09,6,5),new T.MeshBasicMaterial({color:'#b8bfc0',transparent:true,opacity:.6,depthWrite:false}));m.position.copy(q.turret.localToWorld(V(x,.36,-1.05)));scene.add(m);q.puffs.push({m,t:1.1})}}
for(let k=q.puffs.length-1;k>=0;k--){const f=q.puffs[k];f.t-=dt;f.m.position.y+=dt*.8;f.m.scale.addScalar(dt*1.8);f.m.material.opacity=Math.max(0,f.t*.5);if(f.t<=0){scene.remove(f.m);q.puffs.splice(k,1)}}
if(q.t<=0||q.hp<=0||q.ammo<=0){scene.remove(q.g);for(const f of q.puffs||[])scene.remove(f.m);c.mapObject?.({type:'remove',ref:q.mapTag});sentries.splice(i,1);if(q.owner===c.p)c.msg(q.ammo<=0?'Auto sentry out of ammunition':'Auto sentry support ended')}}
      for(let i=strikes.length-1;i>=0;i--){const q=strikes[i];q.t-=dt;if(q.grenade&&q.target?.alive)q.grenade.position.lerp(q.target.pos.clone().add(V(0,.8,0)),Math.min(1,dt*2.8));if(q.t<=0){const center=q.target?.pos||q.grenade?.position;if(q.grenade&&center){for(const e of all)if(e.alive&&e.team!==q.team&&e.team<2&&e.pos.distanceTo(center)<5.5)streakDamage(e,q.damage*api.flak(e)*(1-e.pos.distanceTo(center)/12),q.owner,'grenade')}else if(q.target?.alive)streakDamage(q.target,q.damage*api.flak(q.target),q.owner,'mortar');if(q.grenade){const burst=new T.Mesh(new T.SphereGeometry(2.6,12,8),new T.MeshBasicMaterial({color:'#ffb34d',transparent:true,opacity:.7}));burst.position.copy(center);scene.add(burst);scene.remove(q.grenade);setTimeout(()=>scene.remove(burst),180)}strikes.splice(i,1)}}
      // dogs
      for(let i=dogs.length-1;i>=0;i--){const d=dogs[i];d.time-=dt;d.hit-=dt;const tgt=all.filter(e=>e.alive&&e.team!==d.team&&e.team<2&&!has(e,'cold')&&e.pos.distanceTo(d.g.position)<90&&!(e.dogSkip>now)).sort((a,b)=>a.pos.distanceToSquared(d.g.position)-b.pos.distanceToSquared(d.g.position))[0],goal=d.waypoint&&d.waypoint.distanceTo(d.g.position)>1.6?d.waypoint:(d.waypoint=null,tgt?.pos||d.owner.pos),v=goal.clone().sub(d.g.position);v.y=0;
        if(tgt){const gap=d.g.position.distanceTo(tgt.pos);if(d.prey!==tgt||gap<d.best-1){d.prey=tgt;d.best=gap;d.since=now}else if(gap>2&&now-d.since>4){tgt.dogSkip=now+8;d.prey=null;d.waypoint=null}}
        if(v.length()>1.3){v.normalize();let dir=v.clone(),q=d.g.position.clone().addScaledVector(dir,dt*8.5);if(!c.free(q.x,q.z,.35)){const sides=[new T.Vector3(-dir.z,0,dir.x),new T.Vector3(dir.z,0,-dir.x),new T.Vector3(-dir.x,0,-dir.z)];let found=null;for(const side of sides){const test=d.g.position.clone().addScaledVector(side,dt*8.5*1.35);if(c.free(test.x,test.z,.35)){found=test;dir=side;break}}if(found){q=found;d.stuck=0}else{d.stuck=(d.stuck||0)+dt;if(d.stuck>1.4){d.goal=goal.clone().add(V(rand(-9,9),0,rand(-9,9)));d.stuck=0;const alt=d.goal.clone().sub(d.g.position);alt.y=0;if(alt.lengthSq()>0)dir=alt.normalize();q=d.g.position.clone().addScaledVector(dir,dt*8.5)}}}else d.stuck=0;if(c.free(q.x,q.z,.35)){q.y=c.height(q.x,q.z);d.g.position.copy(q)}d.g.rotation.y=Math.atan2(-dir.x,-dir.z);d.legs.forEach((l,k)=>l.rotation.x=Math.sin(now*15+k*Math.PI)*.5)}else if(tgt&&d.hit<=0&&c.clearLine(d.g.position.clone().add(V(0,.8,0)),tgt.pos.clone().add(V(0,1,0)))){streakDamage(tgt,18*api.flak(tgt)*2,d.owner,'k9');d.hit=1.1}
        const foes=all.filter(e=>e.alive&&e.team!==d.team&&e.team<2&&e.pos.distanceTo(d.g.position)<30&&c.clearLine(d.g.position.clone().add(V(0,.8,0)),e.pos.clone().add(V(0,1.2,0))));d.hp-=dt*5*foes.length;if(tgt)for(const m of all)if(m.alive&&m.team===d.team&&m.pos.distanceTo(d.g.position)<60&&m!==tgt){m.alert=3;m.heard=tgt.pos.clone()}if(d.hp<=0||d.time<=0){scene.remove(d.g);dogs.splice(i,1);if(d.team===0)c.msg('Enemy K9 down')}}
      api.refreshUi()},
    // ---- UI ----
    initUi(){
      if(document.getElementById('streakDock'))return;
      const st=document.createElement('style');st.textContent='#streakDock{position:fixed;left:8px;top:168px;z-index:6;display:flex;flex-direction:column;gap:4px;width:118px;font:11px system-ui;color:#fff}#streakDock button{padding:5px 6px;border-radius:8px;border:1px solid #fff4;background:#0009;color:#fff;font-size:11px;text-align:left}#streakDock button:disabled{opacity:.45}#streakDock button.ready{border-color:#a7ff54;color:#a7ff54}#streakDock i{display:block;height:5px;border-radius:3px;background:#fff3;overflow:hidden}#streakDock i b{display:block;height:100%;background:#a7ff54}#perkPanel{position:fixed;inset:0;z-index:30;background:#000d;display:flex;align-items:center;justify-content:center}#perkPanel[hidden]{display:none}#perkPanel .box{background:#10161b;border:1px solid #a7ff5455;border-radius:16px;padding:18px;max-width:94vw;width:620px;max-height:92vh;overflow:auto;color:#eef;font:14px system-ui}#perkPanel h2{margin:0 0 4px}#perkPanel .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0}#perkPanel .cols>div>b{display:block;margin-bottom:6px;color:#a7ff54}#perkPanel .cols button{display:block;width:100%;text-align:left;margin:0 0 5px;padding:7px 9px;border-radius:8px;border:1px solid #fff3;background:#18222a;color:#fff;font-size:12px}#perkPanel .cols button.on{border-color:#a7ff54;background:#243a1c}#perkPanel .cols small{display:block;opacity:.7;font-size:10px}';document.head.append(st);
      const dock=document.createElement('div');dock.id='streakDock';dock.hidden=true;dock.innerHTML='<i><b id="sdBar"></b></i>'+Object.entries(STREAKS).map(([k,v])=>'<button data-streak="'+k+'">'+v.name+' <span></span></button>').join('')+'<div id="sdPerks" style="opacity:.7;font-size:10px"></div>';document.body.append(dock);
      dock.onclick=e=>{const b=e.target.closest('button');if(b){if(b.dataset.streak==='heli'){openHeliChoice(b);return}c.useStreak(b.dataset.streak)}};
      const openHeliChoice=api.chooseHeli=(anchor)=>{let old=document.getElementById('heliChoice');old?.remove();const m=document.createElement('div');m.id='heliChoice';m.style.cssText='position:fixed;z-index:40;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;gap:8px;padding:14px;background:#101a22f2;border:1px solid #d6c47b;border-radius:12px;box-shadow:0 10px 40px #000b;color:white;min-width:220px';m.innerHTML='<b>HELICOPTER SUPPORT</b><button data-mode="offense">OFFENSE · hunt enemies</button><button data-mode="defense">DEFENSE · protect me</button><button data-mode="cancel">CANCEL</button>';m.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.mode!=='cancel'){if(c.getSupport()>=api.costOf(c.p,'heli')&&api.call('heli',c.p.team,c.p,b.dataset.mode))c.setSupport(c.getSupport()-api.costOf(c.p,'heli'));else c.msg('Helicopter unavailable or insufficient points')}m.remove()};document.body.append(m)};

      const panel=document.createElement('div');panel.id='perkPanel';panel.hidden=true;document.body.append(panel);
      const draw=()=>{panel.innerHTML='<div class="box"><h2>PERKS</h2><small>Pick one perk in each slot. Bots pick their own.</small><div class="cols">'+[1,2,3].map(s=>'<div><b>SLOT '+s+' · '+['GEAR','COMBAT','SURVIVAL'][s-1]+'</b>'+PERKS[s].map(([id,n,d])=>'<button data-perk="'+id+'" data-slot="'+s+'" class="'+(loadout[s-1]===id?'on':'')+'">'+n+'<small>'+d+'</small></button>').join('')+'</div>').join('')+'</div><button id="perkClose" style="padding:10px 18px;border-radius:10px;border:0;background:#a7ff54;color:#071018;font-weight:800">DONE</button></div>'};
      panel.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='perkClose'){panel.hidden=true;return}const l=loadout.slice();l[b.dataset.slot-1]=b.dataset.perk;api.setLoadout(l);draw()};
      api.openPerks=()=>{draw();panel.hidden=false};
      const lobby=document.querySelector('#lobby .brand');if(lobby){const btn=document.createElement('button');btn.id='perkOpen';btn.textContent='★ PERKS';btn.onclick=api.openPerks;lobby.append(btn)}
      const pause=document.getElementById('pause');},
    refreshUi(){const d=document.getElementById('streakDock');if(!d||!document.getElementById('sdBar'))return;/* the HUD script owns its own dock */d.hidden=c.stage!=='match';if(d.hidden)return;const s=c.getSupport();document.getElementById('sdBar').style.width=(s/150*100)+'%';
      for(const b of d.querySelectorAll('button')){const k=b.dataset.streak,cost=api.costOf(c.p,k);b.hidden=!c.abilityOk(k);b.querySelector('span').textContent=cost;b.disabled=s<cost||!c.p.alive;b.classList.toggle('ready',!b.disabled)}
      document.getElementById('sdPerks').textContent=loadout.map(id=>ALL.includes(id)?[...PERKS[1],...PERKS[2],...PERKS[3]].find(x=>x[0]===id)[1]:id).join(' · ')+(uav[0]>0?' · UAV '+Math.ceil(uav[0]):'')}
  };
  return api;
}
