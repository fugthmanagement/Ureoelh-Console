// Vector Strike III arena module: Nuketown + Crash maps, 20 perks (3 slots), killstreaks (UAV, helicopter, K9, flame), bot loadouts.
// Pure data + helpers; vector3d.js passes a context object `c` with the pieces it needs.
import {attachCityProps} from './vector-city-glb.js?v=303';
import {dress,usePack,sentrySkin,SENTRY_STATS} from './vector-pack.js?v=328';
import {buildCity} from './vector-city.js?v=327';
import {dressMap} from './vector-maps.js?v=326';
export const CUSTOM_MAPS={
  Nuketown:{limit:40,ground:'#b9a06a',sky:'#d8cfb6',flat:true},
  Crash:{limit:64,ground:'#c2a86e',sky:'#dcc9a0',flat:true},
  'Green Valley':{limit:46,ground:'#7d9455',sky:'#b4cfe0',flat:true},
  Pinewood:{limit:46,ground:'#6d7d4c',sky:'#a9bfc4',flat:true},
  'Iron District':{limit:46,ground:'#777b78',sky:'#a6b1b4',flat:true},
  'Coastal Port':{limit:46,ground:'#9b988b',sky:'#a9c4ce',flat:true},
  'Neon District':{limit:46,ground:'#2c2f3a',sky:'#141a33',flat:true},
  'Mid-City':{limit:58,ground:'#555b5d',sky:'#91a7b5',flat:true},
  'Downtown':{limit:66,ground:'#454b51',sky:'#8298a7',flat:true},
  'Subway':{limit:54,ground:'#343b40',sky:'#76828a',flat:true},
  'Neighborhood':{limit:58,ground:'#6e755f',sky:'#a8b8bd',flat:true}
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
    ['ghost','Ghost','Invisible to enemy UAV · hides the scope warning icon'],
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
const STREAK_KEYS=Object.keys(STREAKS),randomStreak=()=>STREAK_KEYS[Math.floor(Math.random()*STREAK_KEYS.length)];
const ALL=[...PERKS[1],...PERKS[2],...PERKS[3]].map(p=>p[0]);
export const perkCount=()=>ALL.length;

export function buildMap(name,c){
  const limit=CUSTOM_MAPS[name]?.limit||46;
  if(usePack()&&['Mid-City','Downtown','Subway','Neighborhood'].includes(name))return buildCity(name,c,limit);
  dressMap(name,c,limit);
  const {T,scene,box,wall,obstacle,addLoot,V}=c;const tag=(type,x,z,props={})=>c.mapObject?.({type,x,z,...props});
  const slab=(x,z,w,d,h,col)=>{wall(scene,x,h/2,z,w,h,d,col)};
  const gap=2.6;
  // house with one 2.6m doorway on `door` side (n,s,e,w); `door==='all'` opens every side
  const house=(x,z,w,d,h,col,door,roof='#59514a')=>{tag('building',x,z,{w,d,h,style:0});
    const sideX=(sgn,open)=>{if(!open)return slab(x+sgn*w/2,z,.4,d,h,col);const seg=(d-gap)/2;slab(x+sgn*w/2,z-(gap+seg)/2,.4,seg,h,col);slab(x+sgn*w/2,z+(gap+seg)/2,.4,seg,h,col)};
    const sideZ=(sgn,open)=>{if(!open)return slab(x,z+sgn*d/2,w,.4,h,col);const seg=(w-gap)/2;slab(x-(gap+seg)/2,z+sgn*d/2,seg,.4,h,col);slab(x+(gap+seg)/2,z+sgn*d/2,seg,.4,h,col)};
    sideX(-1,door==='w'||door==='all');sideX(1,door==='e'||door==='all');sideZ(-1,door==='n'||door==='all');sideZ(1,door==='s'||door==='all');
    box(scene,roof,x,h+.12,z,w+.8,.25,d+.8);box(scene,'#514f49',x,.1,z,w,.2,d);
    // Exterior trims and dark inset shutters describe the shell without fake open
    // windows or extra collision. Doors retain their original clear 2.6m opening.
    for(const sg of[-1,1]){
      const openZ=door==='all'||door===(sg<0?'n':'s'),openX=door==='all'||door===(sg<0?'w':'e');
      box(scene,'#51504b',x,h-.14,z+sg*(d/2+.205),w,.20,.065);
      box(scene,'#51504b',x+sg*(w/2+.205),h-.14,z,.065,.20,d);
      if(!openZ)box(scene,'#635c50',x,.25,z+sg*(d/2+.205),w,.23,.055);
      if(!openX)box(scene,'#635c50',x+sg*(w/2+.205),.25,z,.055,.23,d);
      // Shutter panels are explicitly closed; players can see apertures vs solid cover.
      for(const q of[-1,1]){
        const wx=x+q*w*.32,wz=z+q*d*.31;
        box(scene,'#756e61',wx,h*.55,z+sg*(d/2+.215),1.42,1.28,.055);
        box(scene,'#40515a',wx,h*.55,z+sg*(d/2+.251),1.19,1.04,.025);
        box(scene,'#5e655e',wx,h*.55,z+sg*(d/2+.27),.055,1.02,.02);
        box(scene,'#756e61',x+sg*(w/2+.215),h*.55,wz,.055,1.28,1.42);
        box(scene,'#40515a',x+sg*(w/2+.251),h*.55,wz,.025,1.04,1.19);
      }
      if(openZ){for(const q of[-1,1])box(scene,'#b1a08a',x+q*(gap/2+.075),h*.5,z+sg*d/2,.13,h,.47)}
      if(openX){for(const q of[-1,1])box(scene,'#b1a08a',x+sg*w/2,h*.5,z+q*(gap/2+.075),.47,h,.13)}
    }
    // Low HVAC/mechanical detail is located on the inaccessible roof, not the walkable area.
    box(scene,'#6e766f',x+w*.22,h+.46,z-d*.18,1.28,.52,.95);box(scene,'#4c5556',x+w*.22,h+.737,z-d*.18,1.16,.035,.82);
    addLoot(V(x,0,z),(Math.abs(x)+Math.abs(z))%5|0,true)};
  const car=(x,z,col,along='x')=>{const long=along==='x',w=long?4.2:2.3,d=long?2.3:4.2;tag('vehicle',x,z,{w,d,h:1.55});
    const P=(c,l,y,t,len,h,width)=>box(scene,c,x+(long?l:t),y,z+(long?t:l),long?len:width,h,long?width:len);
    P('#252e32',0,.35,0,3.92,.34,1.96);P(col,0,.72,0,4.12,.78,2.20);P(col,.12,1.04,0,3.88,.24,2.12);
    P('#293c47',.38,1.34,0,2.05,.52,1.84);P(col,.38,1.64,0,1.96,.12,1.88);
    for(const f of[-1,1]){P('#30373a',f*2.035,.49,0,.13,.20,2.19);for(const t of[-1,1]){P(f>0?'#dccf9d':'#9a4a38',f*2.06,.87,t*.74,.06,.18,.36);P('#22282a',f*1.30,.30,t*.96,.72,.58,.27);P('#7d8584',f*1.30,.30,t*1.105,.36,.35,.045)}}
    for(const t of[-1,1]){P('#232d30',.38,1.32,t*.945,.09,.49,.05);P('#4b4945',.63,.96,t*1.105,.34,.06,.045)}
    obstacle(x,z,w,d)};
  const crate=(x,z,s=1.6,col='#7d6a45')=>{
    tag('crate',x,z,{size:s});box(scene,col,x,s/2,z,s*.96,s*.96,s*.96);
    for(const sg of[-1,1]){const n=sg*s*.46;box(scene,'#534f45',x,s*.15,z+n,s,.17,.08);box(scene,'#534f45',x,s*.86,z+n,s,.16,.08);box(scene,'#534f45',x+n,s*.15,z,.08,.17,s);box(scene,'#534f45',x+n,s*.86,z,.08,.16,s);
      for(const a of[-1,1]){box(scene,'#645d48',x+a*s*.40,s*.50,z+n,.12,s,.085);box(scene,'#645d48',x+n,s*.50,z+a*s*.40,.085,s,.12)}
    }
    box(scene,'#a49d7b',x,s*.988,z,s*.74,.045,s*.70);box(scene,'#d0bd86',x,s*.52,z+s*.487,s*.30,s*.15,.024);obstacle(x,z,s,s)};
  const barrier=(x,z,along='x',col='#a7a79b')=>{const long=along==='x',w=long?4:1,d=long?1:4;tag('barrier',x,z,{w,d,h:1.3});
    // Jersey-style concrete silhouette is always within the same collision footprint.
    box(scene,'#858984',x,.17,z,w,.34,d);box(scene,col,x,.65,z,long?w:.70,.68,long?.70:d);box(scene,'#92958f',x,1.12,z,long?w:.49,.36,long?.49:d);
    for(const sg of[-1,1])for(const t of[-1.45,-.95,.95,1.45])box(scene,'#d0b56a',x+(long?t:sg*.355),.76,z+(long?sg*.355:t),long?.28:.018,.24,long?.018:.28);
    obstacle(x,z,w,d)};
  const fence=(x0,x1,z,col='#8a7e66')=>{for(let x=x0;x<x1;x+=4){box(scene,col,x+2,.8,z,4,1.6,.2);obstacle(x+2,z,4,.2)}};
  if(name==='Nuketown'){
    house(-25,-9,14,10,4.4,'#6f9a62','e');house(25,9,14,10,4.4,'#d8c25a','w');
    house(-26,13,8,7,3.6,'#a9a28c','e','#4d4b46');house(26,-13,8,7,3.6,'#a9a28c','w','#4d4b46');
    box(scene,'#d6b23a',0,1.6,0,10,2.8,3);box(scene,'#2b2f31',0,2.4,0,9.4,.9,3.05);obstacle(0,0,10,3);
    car(-9,14,'#7b3f35');car(9,-14,'#3b5a73');car(-4,-12,'#8d8d6a','z');car(5,12,'#6a7a5e','z');
    for(const [x,z] of [[-6,-5],[6,5],[-13,2],[13,-2],[0,-8],[0,8]])crate(x,z);
    fence(-36,-8,-25);fence(8,36,-25);fence(-36,-8,25);fence(8,36,25);
    for(const [x,z] of [[-30,0],[30,0],[-16,-18],[16,18]])addLoot(V(x,0,z),(x+z)&3,true);
  }else if(name==='Crash'){
    // central compound
    house(0,0,22,15,5.2,'#b3a68a','all','#5b5648');
    slab(-4,0,.4,7,5.2,'#9e927a');slab(5,3.5,.4,5,5.2,'#9e927a');
    // crashed helicopter wreck
    box(scene,'#4b5a4b',0,1.6,-24,3.4,2.8,9);box(scene,'#3a463a',1.4,2.2,-31,.8,.8,8);box(scene,'#2b2f2d',0,3.4,-24,12,.12,.5);obstacle(0,-24,3.6,9.2);
    for(const [x,z] of [[-42,-20],[-42,20]])house(x,z,12,9,4.6,'#a0836a','e');
    for(const [x,z] of [[42,-20],[42,20]])house(x,z,12,9,4.6,'#8d9a8a','w');
    box(scene,'#6d6a5e',0,3,36,5,6,5);obstacle(0,36,5,5);box(scene,'#6d6a5e',0,3,-40,5,6,5);obstacle(0,-40,5,5);
    for(const z of [-11,11])for(const x of [-30,-24,24,30])barrier(x,z,'x');
    for(const x of [-16,16])for(const z of [-30,30])barrier(x,z,'z');
    for(const [x,z,col,a] of [[-18,-4,'#7c5a3f','z'],[18,4,'#44606b','z'],[-30,14,'#8a7d52','x'],[30,-14,'#5b6a49','x'],[10,-14,'#6f6f6a','x'],[-10,15,'#7a4a40','x']])car(x,z,col,a);
    for(const [x,z] of [[-52,0],[52,0],[-20,40],[20,-44],[-34,-46],[34,46]]){box(scene,'#8d7a59',x,1.5,z,4,3,4);obstacle(x,z,4,4)}
    for(const [x,z] of [[-8,-14],[8,14],[-24,24],[24,-24],[0,24],[0,-4]])crate(x,z,1.8,'#6d6a45');
    for(const [x,z] of [[-46,0],[46,0],[0,46],[0,-46]])addLoot(V(x,0,z),(x+z)&3,true);

  }else if(['Mid-City','Downtown','Subway','Neighborhood'].includes(name)){
    // Urban combat districts: playable street-level geometry stays light; distant skyline is a single flat silhouette.
    const downtown=name==='Downtown',subway=name==='Subway',hood=name==='Neighborhood',L=limit-5;
    const road=(x,z,w,d)=>{box(scene,'#30373b',x,.025,z,w,.05,d);for(let p=-Math.floor(w/8)*4;p<w/2;p+=8)box(scene,'#d2b878',x+p,.06,z,.12,.025,d*.72)};
    if(usePack())attachCityProps(scene,L).catch(()=>{});road(0,0,L*1.85,subway?15:18);road(0,-L*.48,L*1.85,8);road(0,L*.48,L*1.85,8);
    const tower=(x,z,w,d,h,col,door='s')=>{
      const gap=2.6,seg=(w-gap)/2,depth=(d-gap)/2;
      const wallY=h/2;
      slab(x-w/2,z, .45,d,h,col);slab(x+w/2,z,.45,d,h,col);
      if(door==='s'||door==='n'){const zz=z+(door==='s'?1:-1)*d/2;slab(x-seg/2,zz,seg,.45,h,col);slab(x+seg/2,zz,seg,.45,h,col);box(scene,'#171e22',x,h*.42,zz,.95,h*.72,.08)}
      else {const xx=x+(door==='e'?1:-1)*w/2;slab(xx,z-depth/2,.45,depth,h,col);slab(xx,z+depth/2,.45,depth,h,col);box(scene,'#171e22',xx,h*.42,z,.08,h*.72,.95)}
      box(scene,'#30373d',x,h+.18,z,w+.8,.36,d+.8);
      const floors=Math.max(2,Math.floor(h/3.2));
      for(let f=0;f<floors;f++)for(let k=0;k<Math.max(2,Math.floor(w/3.4));k++){
        const wx=x-w/2+1.6+k*3.4,wy=2+f*3.1;
        box(scene,downtown?'#7da2b2':'#8ca6ac',wx,wy,z-d/2-.24,.95,1.25,.06);
        box(scene,'#242c31',wx,wy,z-d/2-.28,1.08,1.38,.05);
      }
      for(let k=0;k<3;k++)box(scene,'#262d32',x-w/2+1.3+k*1.15,.95,z-d/2-.3,.7,1.85,.08);
      tag('building',x,z,{w,d,h,style:hood?3:2});
    };
    const car=(x,z,col,along='x')=>{const w=along==='x'?4.4:2.2,d=along==='x'?2.2:4.4;tag('vehicle',x,z,{w,d,rotation:along==='x'?Math.PI/2:0});box(scene,col,x,.55,z,w,.95,d);box(scene,'#2b414b',x,1.23,z,along==='x'?2.05:1.9,.58,along==='x'?1.9:2.05);for(const dx of[-w*.30,w*.30])for(const dz of[-d*.30,d*.30])box(scene,'#263235',x+dx,.27,z+dz,.53,.55,.53);obstacle(x,z,w,d)};
    for(const side of[-1,1])for(const z of[-L*.62,L*.02,L*.62]){
      const x=side*(downtown?L*.62:L*.58),w=downtown?15:hood?12:13,d=hood?13:14,h=hood?7:downtown?22:13;
      tower(x,z,w,d,h,hood?'#9b8b73':side<0?'#777d80':'#8b8980',side<0?'e':'w');
      if(!hood){tower(x*.62,z+8,12,12,downtown?17:11,'#747e83',side<0?'s':'n')}
    }
    for(const x of[-L*.38,L*.38])for(const z of[-L*.4,L*.4]){box(scene,'#697176',x,2.1,z,.22,4.2,.22);box(scene,'#f3d48a',x,4.35,z,.8,.28,.8)}
    for(const [x,z,c,a]of[[-18,-12,'#526b7c','x'],[17,16,'#7c4d42','z'],[-31,27,'#6e756b','z'],[32,-28,'#8a8b80','x']])car(x,z,c,a);
    for(const [x,z]of[[-9,-26],[9,26],[-29,-5],[29,5]])barrier(x,z,'x','#858b8d');
    const cityCrosswalk=(x,z)=>{for(let k=-4;k<=4;k++)box(scene,'#d7d8d0',x+k*1.2,.075,z,.65,.035,4.2)};
    cityCrosswalk(-L*.43,0);cityCrosswalk(L*.43,0);
    const citySignal=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);box(g,'#343b40',0,2.4,0,.18,4.8,.18);box(g,'#272e33',0,4.35,0,.72,1.9,.48);for(const [y,col]of[[4.88,'#ed433b'],[4.35,'#eebc43'],[3.82,'#55c878']]){const lamp=new T.Mesh(new T.SphereGeometry(.2,10,8),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.45}));lamp.position.set(0,y,.26);g.add(lamp)}scene.add(g);tag('traffic-light',x,z)};
    citySignal(-L*.48,-8);citySignal(L*.48,8);
    const coneProp=(x,z)=>{const base=new T.Mesh(new T.CylinderGeometry(.42,.52,.12,8),new T.MeshStandardMaterial({color:'#242a2d'}));base.position.set(x,.08,z);scene.add(base);const c=new T.Mesh(new T.CylinderGeometry(.06,.34,.9,8),new T.MeshStandardMaterial({color:'#f07828'}));c.position.set(x,.57,z);scene.add(c);const stripe=new T.Mesh(new T.CylinderGeometry(.19,.25,.13,8),new T.MeshStandardMaterial({color:'#f5e7cb'}));stripe.position.set(x,.55,z);scene.add(stripe);tag('cone',x,z,{w:.7,d:.7})};
    for(const [x,z]of[[-L*.32,-9],[-L*.32,-7],[-L*.32,-5],[L*.31,7],[L*.31,9],[L*.31,11]])coneProp(x,z);
    const rubble=(x,z)=>{for(let i=0;i<15;i++){const q=box(scene,i%3?'#6f7472':'#85817a',x+(Math.random()-.5)*8,.35+Math.random()*.6,z+(Math.random()-.5)*7,.7+Math.random()*2,.5+Math.random()*1.5,.7+Math.random()*2);q.rotation.set(Math.random()*.25,Math.random()*Math.PI,Math.random()*.25)}box(scene,'#42494b',x,1.3,z,5,.3,2.2);tag('rubble',x,z,{w:9,d:8})};
    rubble(-L*.38,L*.68);

    if(subway){
      // A sunken station throat with open ends, rails, platform lips, and a static parked train.
      for(const x of[-7.2,7.2])slab(x,0,.45,34,7,'#3c454b');
      slab(0,-17,14,.45,7,'#3c454b');slab(0,17,14,.45,7,'#3c454b');
      box(scene,'#242a2e',0,6.5,0,14,.5,34);box(scene,'#8a8f8e',-4,.22,0,2,.35,32);box(scene,'#8a8f8e',4,.22,0,2,.35,32);
      for(const x of[-1.1,1.1])box(scene,'#b6a77e',x,.16,0,.12,.12,32);
      box(scene,'#596a72',0,1.6,-3,4.6,2.8,17);box(scene,'#283b45',0,2.1,-3,4.7,1.1,15);
      for(let z=-9;z<=4;z+=3)box(scene,'#b2d0d6',-2.36,1.9,z,.06,1.05,1.5);
      for(let z=-12;z<=12;z+=6)for(const x of[-4.8,4.8])box(scene,'#e4d29a',x,6,z,.65,.16,.65);
      tag('subway',0,0,{w:14,d:34});
    }else if(downtown){
      // A raised central plaza and glass atrium make the downtown lane read as a real city core.
      box(scene,'#626a70',0,.25,0,13,.5,13);box(scene,'#8c989b',0,4.8,0,10,9,10);box(scene,'#303e48',0,4.8,-5.05,8.8,7.8,.08);
      for(const x of[-3.1,0,3.1])box(scene,'#b7d3d8',x,4.7,-5.12,1.9,7.2,.05);
    }else if(hood){
      for(const [x,z]of[[-34,-35],[34,-35],[-34,35],[34,35]]){box(scene,'#6c5544',x,2,z,2.8,4,2.8);box(scene,'#416344',x,4.2,z,5,1.2,5)}
      for(const [x,z]of[[-22,0],[22,0],[0,-37],[0,37]]){box(scene,'#9b8d70',x,.65,z,2,1.3,2);obstacle(x,z,2,2)}
    }
    for(const [x,z]of[[-L*.35,-L*.18],[L*.35,L*.18],[0,-L*.38],[0,L*.38]])crate(x,z,1.8,'#6c665b');
    for(let i=0;i<12;i++){const x=(i%4-1.5)*13,z=(Math.floor(i/4)-1)*20;box(scene,'#252d31',x,.9,z,.25,1.8,.25);box(scene,'#e8c982',x,1.9,z,.6,.25,.6)}
  }else{
    // Compact three-lane arena. One half is laid out and mirrored, so both teams get the same cover.
    const TH={'Green Valley':{a:'#c9b088',b:'#9fb0a0',roof:'#8a4a3c',box:'#7d6a45',wall:'#8d8a78',trees:8,cont:['#5d7a4a','#8a6a44']},
      Pinewood:{a:'#8d6f52',b:'#9a9278',roof:'#4a4a3c',box:'#6f5838',wall:'#6f6450',trees:16,cont:['#56604a','#7a5a3e']},
      'Iron District':{a:'#7b8583',b:'#8a8174',roof:'#454e50',box:'#6c716d',wall:'#5f676a',trees:0,cont:['#526d70','#7b5549','#6c6650']},
      'Coastal Port':{a:'#8b8172',b:'#7a8584',roof:'#3f4a52',box:'#6f765e',wall:'#6f7776',trees:0,cont:['#2f6f8f','#b4552f','#3f7a56','#c29a2f']},
      'Neon District':{a:'#3b3f55',b:'#4a3550',roof:'#1d2030',box:'#4b4f66',wall:'#282c40',trees:0,cont:['#27305a','#4a2a55']}}[name]||{a:'#b3a68a',b:'#8d9a8a',roof:'#59514a',box:'#7d6a45',wall:'#8d8a78',trees:4,cont:['#6c6650']};
    const L=44;
    for(const s of[-1,1]){slab(0,s*L,L*2,1,5,TH.wall);slab(s*L,0,1,L*2,5,TH.wall)}
    const both=f=>{f(1);f(-1)};
    const cont=(x,z,along,i)=>{const col=TH.cont[i%TH.cont.length],w=along==='x'?8:2.8,d=along==='x'?2.8:8;tag('container',x,z,{w,d});box(scene,col,x,1.5,z,w,3,d);
      for(let k=-3;k<=3;k++)box(scene,'#3d4141',along==='x'?x+k:x,1.5,along==='x'?z:z+k,along==='x'?.085:w+.04,2.68,along==='x'?d+.04:.085);for(const y of[.15,2.85])box(scene,'#45484a',x,y,z,w+.035,.12,d+.035);obstacle(x,z,w,d)};
    house(0,0,13,10,4.6,TH.a,'all',TH.roof);crate(0,0,1.4,TH.box);
    both(m=>{
      house(-17*m,-22*m,11,9,4.2,TH.a,m>0?'s':'n',TH.roof);
      house(17*m,-21*m,10,9,4.2,TH.b,m>0?'w':'e',TH.roof);
      cont(0,-33*m,'x',0);cont(-33*m,-33*m,'x',1);cont(31*m,-31*m,'z',2);
      cont(-27*m,-9*m,'z',3);cont(-13*m,8*m,'x',1);
      car(-6*m,-17*m,TH.cont[0],'x');car(27*m,4*m,'#6a6f72','z');
      barrier(-35*m,-14*m,'z');barrier(-35*m,13*m,'z');barrier(-20*m,0,'z');barrier(5*m,-10*m,'x');
      for(const[x,z]of[[-9,-4],[-11,-30],[9,-27],[24,-13],[-23,18],[-40,-26],[38,16]])crate(x*m,z*m,1.7,TH.box);
      for(const[x,z]of[[-21,-13],[13,-14]]){box(scene,'#b3a472',x*m,.55,z*m,3.4,1.1,.8);obstacle(x*m,z*m,3.4,.8)}
      addLoot(V(-22*m,0,4*m),1,true);addLoot(V(0,0,-26*m),2,true);addLoot(V(36*m,0,-22*m),3,true);
    });
    for(let i=0;i<TH.trees;i++){const x=(i%2?1:-1)*(10+(i*13)%31),z=(i%4<2?1:-1)*(39+(i%3));c.tree?.(x,z)}
    if(name==='Coastal Port')both(m=>{box(scene,'#d8a12f',40*m,5,30*m,1,10,1);obstacle(40*m,30*m,1,1);box(scene,'#d8a12f',34*m,10,30*m,14,.6,.8)});
    if(name==='Iron District')both(m=>{box(scene,'#5a5f62',-40*m,6,-40*m,2.4,12,2.4);obstacle(-40*m,-40*m,2.4,2.4)});
    if(name==='Coastal Port'){box(scene,'#1f5d78',0,.06,50,96,.1,10);box(scene,'#1f5d78',0,.06,-50,96,.1,10)}
    if(name==='Green Valley')both(m=>{box(scene,'#d8d2c0',39*m,4,2*m,3,8,3);box(scene,'#8a4a3c',39*m,8.6,2*m,4,1.2,4);obstacle(39*m,2*m,3,3)});
    if(name==='Pinewood')both(m=>{for(const dx of[-1,1])for(const dz of[-1,1])box(scene,'#6f5838',-40*m+dx,3,38*m+dz,.3,6,.3);box(scene,'#4a4a3c',-40*m,6.3,38*m,3.4,1.6,3.4);obstacle(-40*m,38*m,2.4,2.4)});
    if(name==='Neon District'){const glow=['#ee5ecf','#49cde4','#e6c94d','#65cf8b'];let g=0;const lit=new Map();
      const neon=(col,x,y,z,w,h,d)=>{const m=box(scene,col,x,y,z,w,h,d);if(!lit.has(col))lit.set(col,new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.58,roughness:.54}));m.material=lit.get(col);return m};
      // Real emissive signs with no point-light or shadow render passes.
      for(const [x,z] of[[0,0],[-17,-22],[17,21],[-17,21],[17,-21]]){neon('#68cbdf',x,3.12,z,3.2,.10,.13);neon('#d8e6db',x,3.14,z+.8,1.6,.075,.12)}
      both(m=>{for(const[x,z,w,d]of[[-17*m,-22*m,11.6,9.6],[17*m,-21*m,10.6,9.6],[0,0,13.6,10.6]]){const col=glow[g++%4];for(const s of[-1,1]){neon(col,x,3.6,z+s*d/2,w,.065,.18);neon(col,x+s*w/2,3.6,z,.18,.065,d)}}
        for(const[x,z]of[[-40,-8],[-24,32],[9,-40],[40,24]]){box(scene,'#2a2d3c',x*m,2.6,z*m,.3,5.2,.3);neon(glow[g++%4],x*m,5.4,z*m,1.1,.5,1.1);obstacle(x*m,z*m,.4,.4)}
        for(let k=-30;k<=30;k+=10)box(scene,'#c9cbe0',k,.08,12*m,4,.04,.25)})}
  }
}
 
// ---- perks, streaks, bot AI helpers ----
// Entirely fictional arcade support items: points, cooldowns and visual shields only.
export const AIR_COUNTERS=Object.freeze({
  pulse:{label:'Pulse Counter',points:52,wait:7,bypass:false,level:1},
  arc:{label:'Arc Breaker',points:78,wait:5.5,bypass:false,level:5},
  phase:{label:'Phase Charge',points:94,wait:5,bypass:true,level:12}
});
export function createArena(c){
  const {T,scene,box,V,rand}=c;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mesh=(parent,geometry,color,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m};
  const key='vector3d-perks';
  let loadout=['lightweight','stopping','tenacity'];
  try{const s=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(s)&&s.length===3)loadout=s}catch{}
  const uav=[0,0],helis=[],dogs=[],sentries=[],strikes=[];let now=0,msgAt=0,airCheckAt=0;
  const has=(a,id)=>!!a?.perks?.includes(id);
  const streakDamage=(target,amount,owner,kind)=>{if(!target?.alive)return;const counted=target.credited;c.damage(target,amount,owner);if(!counted&&(target.credited||!target.alive)&&owner){if(kind==='helicopter'&&target!==c.p&&!target.isZombie&&!target.remote)target.airDefeats=(target.airDefeats||0)+1;owner.streakKills=(owner.streakKills||0)+1;owner.lastStreakKill=kind}};
  const pickBot=()=>{ // each bot has favourite perks it prefers to take
    const favs=Array.from({length:3},()=>rand(0,1));const out=[];
    for(let slot=1;slot<=3;slot++){const list=PERKS[slot];const w=list.map((_,i)=>.4+((i*.37+favs[slot-1])%1));let t=w.reduce((a,b)=>a+b,0)*Math.random(),i=0;for(;i<w.length-1&&(t-=w[i])>0;i++);out.push(list[i][0])}return out};
  const drones=[null,null];const limitFor=team=>c.mode==='Zombie Survival'&&team===0?3:1;
  const fxSphere=new T.SphereGeometry(1,8,6),fxCylinder=new T.CylinderGeometry(1,1,1,6);
  function gameEffect(q){
    const st=q.stats,group=new T.Group(),glow=new T.MeshBasicMaterial({color:st.color,transparent:true,opacity:.88,depthWrite:false});
    const beam=new T.Mesh(fxCylinder,glow),orb=new T.Mesh(fxSphere,glow),pulse=new T.Mesh(fxSphere,new T.MeshBasicMaterial({color:st.color,transparent:true,opacity:.15,depthWrite:false,wireframe:true}));
    const points=new Float32Array(6*3),lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.BufferAttribute(points,3));const line=new T.Line(lineGeo,new T.LineBasicMaterial({color:st.color,transparent:true,opacity:.9,depthWrite:false}));line.frustumCulled=false;
    const dots=Array.from({length:5},()=>new T.Mesh(fxSphere,glow));group.add(beam,orb,pulse,line,...dots);scene.add(group);group.visible=false;
    return q.gameFx={group,beam,orb,pulse,line,dots,glow,points,from:V(),to:V(),left:0,duration:st.linger,lastAnchor:V()};
  }
  function removeGameEffect(q){const f=q.gameFx;if(!f)return;scene.remove(f.group);f.glow.dispose();f.pulse.material.dispose();f.line.material.dispose();f.line.geometry.dispose();q.gameFx=null}
  function castGameEffect(q,from,to){const f=q.gameFx||gameEffect(q);f.from.copy(from);f.to.copy(to);f.left=f.duration=q.stats.linger;f.group.visible=true;updateGameEffect(q,0)}
  function updateGameEffect(q,dt){const f=q.gameFx;if(!f)return;if((f.left-=dt)<=0){f.group.visible=false;return}f.group.visible=true;const p=1-f.left/f.duration,kind=q.stats.effect,dir=V().subVectors(f.to,f.from),span=dir.length(),u=span>.001?dir.clone().multiplyScalar(1/span):V(0,1,0);f.glow.opacity=Math.max(.28,1-p*.65);
    const thick=kind==='beam'?.072:kind==='plasma'?.04:kind==='rapid'?.018:.027;
    const useBeam=['beam','plasma','rapid','cannon','guard'].includes(kind);f.beam.visible=useBeam;f.beam.position.copy(f.from).lerp(f.to,.5);f.beam.quaternion.setFromUnitVectors(V(0,1,0),u);f.beam.scale.set(thick,span,thick);
    f.orb.visible=['orb','plasma'].includes(kind);f.orb.position.copy(f.from).lerp(f.to,kind==='plasma'?1:Math.min(1,p*2));f.orb.scale.setScalar(kind==='plasma'?.34+.14*p:.2+.12*p);
    f.pulse.visible=['orb','pulse','guard'].includes(kind);f.pulse.position.copy(kind==='guard'?q.g.position:f.to);f.pulse.scale.setScalar((kind==='guard'?1.2:kind==='pulse'?.6:.2)+p*(kind==='pulse'?3.6:2));f.pulse.material.opacity=.26*(1-p);
    f.line.visible=kind==='arc';if(f.line.visible){const side=V(-u.z,0,u.x);for(let i=0;i<6;i++){const v=f.from.clone().lerp(f.to,i/5);if(i>0&&i<5)v.addScaledVector(side,Math.sin(i*3+now*17)*.48).add(V(0,Math.cos(i*5+now*13)*.34,0));f.points.set([v.x,v.y,v.z],i*3)}f.line.geometry.attributes.position.needsUpdate=true}
    f.dots.forEach((d,i)=>{d.visible=['flame','swarm'].includes(kind);if(!d.visible)return;const t=(i+1)/6;d.position.copy(f.from).lerp(f.to,Math.min(1,t+p*.24)).add(V(Math.sin(now*6+i)*.24,Math.cos(now*7+i*2)*.25,Math.sin(i*3)*.2));d.scale.setScalar(kind==='flame'?.17+t*.31:.12)});
  }
  const api={
    PERKS,STREAKS,AIR_COUNTERS,loadout:()=>loadout.slice(),
    setLoadout(a){loadout=a.slice(0,3);try{localStorage.setItem(key,JSON.stringify(loadout))}catch{}},
    has,
    assign(p,bots){p.perks=loadout.slice();for(const b of bots){b.perks=pickBot();b.sup=rand(15,42);b.plan=randomStreak()}},
    reset(){airCheckAt=0;uav[0]=uav[1]=0;for(const t of [0,1])if(drones[t]){scene.remove(drones[t].g);drones[t]=null}for(const h of helis.splice(0))scene.remove(h.g);for(const d of dogs.splice(0))scene.remove(d.g);for(const q of sentries.splice(0)){scene.remove(q.g);removeGameEffect(q)};strikes.length=0},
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
    kill(by){if(!by||by===c.p)return;by.sup=(by.sup||0)+28*(has(by,'overclock')?1.4:1)},
    spawn(a){if(a===c.p){const selected=c.playerCounter?.()||'pulse',item=AIR_COUNTERS[selected];a.airCounter=item&&item.level<=(c.playerLevel?.()||1)?selected:null;a.airCounterCharges=a.airCounter?3:0;a.airCounterAt=now}a.usedCheat=false;a.hitAt=-99;a.maxHp=has(a,'juggernaut')?130:100;a.hp=a.maxHp;if(a!==c.p){a.plan=randomStreak();a.sup=Math.max(a.sup||0,rand(12,36));
        if(!a.isZombie&&!a.remote&&(a.airDefeats||0)>=2){const rank=a.arcadeLoadout?.rank||1;a.airCounter=rank>=3&&a.airDefeats>=3?'phase':rank>=2?'arc':'pulse';a.airCounterAt=now+1.5;a.airCounterCharges=3;if(a.arcadeLoadout)a.arcadeLoadout.airCounter=AIR_COUNTERS[a.airCounter].label}
      }if(has(a,'plate'))a.armor=80;a.baseSpeed??=a.speed;a.speed=a.baseSpeed*api.speedMul(a);
      if(has(a,'vengeance')){if(a===c.p)c.setSupport(Math.max(c.getSupport(),40));else a.sup=Math.max(a.sup||0,40)}},
    // streak activation (player or bot)
    call(kind,team,owner){
      if(kind==='uav'){uav[team]=25;if(owner===c.p)c.radio('UAV online');return true}
      if(kind==='heli'){if(helis.filter(h=>h.team===team).length>=limitFor(team))return false;const mode=arguments[3]||'offense',g=new T.Group();box(g,team===0?'#44596a':'#6a4a44',0,0,0,2.2,1.6,6);box(g,'#222a2d',0,.2,3.4,.5,.5,3);box(g,'#1c2224',0,1,0,13,.08,.5);box(g,'#1c2224',0,1,0,.5,.08,13);box(g,'#b7c2c0',-.75,.1,-.2,.35,.25,1.2);box(g,'#b7c2c0',.75,.1,-.2,.35,.25,1.2);dress(g,'military/helicopter',{len:8,y:-1.4,keep:o=>o.position.y===1});scene.add(g);const enemies=allies=>allies.filter(e=>e.alive&&e.team!==team&&e.team<2);const near=enemies([c.p,...c.bots]).sort((a,b)=>a.pos.distanceToSquared(owner.pos)-b.pos.distanceToSquared(owner.pos));const center=near[0]?.pos||owner.pos;const spawn=near.length?center.clone().add(V(rand(-14,14),rand(18,25),rand(-14,14))):owner.pos.clone().add(V(rand(-18,18),rand(18,25),rand(-18,18)));g.position.copy(spawn);const shieldFx=new T.Mesh(new T.SphereGeometry(3.5,10,8),new T.MeshBasicMaterial({color:'#ffd783',transparent:true,opacity:.45,wireframe:true,depthWrite:false}));shieldFx.visible=false;g.add(shieldFx);helis.push({team,owner,g,mode,t:rand(90,180),hp:300,shields:3,shieldFx,shieldFlash:0,ammo:mode==='offense'?72:48,fire:.8,goal:spawn.clone(),orbit:rand(0,Math.PI*2),repath:0,exit:false});if(owner===c.p)c.radio(mode==='offense'?'Offensive helicopter inbound':'Defensive helicopter on station');return true}
      if(kind==='dog'){if(dogs.filter(d=>d.team===team).length>=limitFor(team))return false;const g=new T.Group();box(g,'#78634b',0,.55,0,.45,.45,.9);box(g,'#514638',0,.73,-.55,.32,.34,.38);const legs=[];for(const x of [-.16,.16])for(const z of [-.3,.3])legs.push(box(g,'#66533d',x,.22,z,.12,.42,.14));scene.add(g);g.position.copy(owner.pos);dogs.push({team,owner,g,legs,time:Infinity,hit:0,hp:70});return true}
      if(kind==='grenade'){const targets=[c.p,...c.bots].filter(e=>e.alive&&e.team!==team&&e.team<2).sort((x,y)=>x.pos.distanceToSquared(owner.pos)-y.pos.distanceToSquared(owner.pos)).slice(0,3);for(const target of targets){const g=new T.Group();const shell=new T.Mesh(new T.SphereGeometry(.18,10,8),new T.MeshStandardMaterial({color:'#3c4840'}));g.add(shell);const cap=new T.Mesh(new T.CylinderGeometry(.055,.055,.12,8),new T.MeshStandardMaterial({color:'#b4a06a'}));cap.position.y=.19;g.add(cap);g.position.copy(owner.pos).add(V(rand(-2,2),1.2,rand(-2,2)));scene.add(g);strikes.push({target,owner,team,t:1.15,damage:54,grenade:g})}if(owner===c.p)c.msg('Grenade barrage incoming');return true}if(kind==='flame'){owner.flameT=14;return true}if(kind==='armor'){owner.armor=Math.min(100,(owner.armor||0)+60);if(owner===c.p)c.msg('Armor resupply delivered');return true}if(kind==='mortar'){const foes=[c.p,...c.bots].filter(e=>e.alive&&e.team!==team&&e.team<2).sort((a,b)=>a.pos.distanceToSquared(owner.pos)-b.pos.distanceToSquared(owner.pos)).slice(0,4);for(const e of foes)strikes.push({target:e,owner,team,t:1.5,damage:42});if(owner===c.p)c.msg('Mortar strike inbound');return true}if(kind==='sentry'){if(sentries.filter(q=>q.team===team).length>=limitFor(team)){if(owner===c.p)c.msg('Sentry limit reached');return false}const sid=owner===c.p?sentrySkin():(owner.sentryStyle||'gun-cannon'),stats=SENTRY_STATS[sid]||SENTRY_STATS['gun-cannon'];const g=new T.Group();const base=new T.Group();mesh(base,new T.CylinderGeometry(.78,.92,.24,12),'#303b3e',0,.16,0,1,1,1);mesh(base,new T.CylinderGeometry(.48,.62,.24,10),'#59676a',0,.34,0,1,1,1);for(const ang of[0,Math.PI/2,Math.PI,Math.PI*1.5]){const leg=box(base,'#202a2d',Math.cos(ang)*.62,.09,Math.sin(ang)*.62,.13,.16,.62);leg.rotation.y=-ang}const ring=mesh(base,new T.CylinderGeometry(.42,.42,.12,12),'#8b9a98',0,.49,0,1,1,1);g.add(base);const turret=new T.Group();turret.position.y=.56;mesh(turret,new T.CylinderGeometry(.38,.48,.34,10),'#53646a',0,.12,0,1,1,1);box(turret,'#253238',0,.36,-.05,.58,.3,.58);box(turret,'#1a2429',-.17,.35,-.55,.12,.12,.92);box(turret,'#1a2429',.17,.35,-.55,.12,.12,.92);mesh(turret,new T.CylinderGeometry(.1,.1,.14,8),'#a8b4ae',0,.55,.12,1,1,1);const optic=mesh(turret,new T.SphereGeometry(.12,8,6),'#3db9d0',0,.42,-.18,1.2,.6,.5);
// Distinct block-built silhouettes remain available when optional 3D packs are disabled.
const cube=(col,x,y,z,w,h,d)=>box(turret,col,x,y,z,w,h,d);
if(sid==='gatelng-gun'){for(const x of[-.24,-.08,.08,.24])cube('#8e989b',x,.35,-.82,.065,.07,1.05);cube('#39464c',0,.48,-.25,.48,.18,.42)}
else if(sid==='rail-gun'){cube('#29353b',0,.36,-.78,.28,.22,1.55);cube('#31d6ff',0,.52,-.86,.09,.08,1.45)}
else if(sid==='missile'){for(const x of[-.35,.35])for(const y of[.28,.55]){cube('#58683e',x,y,-.35,.22,.2,.72);cube('#d84a32',x,y,-.73,.14,.14,.12)}}
else if(sid==='plasma'){cube('#9a49d1',0,.57,-.25,.34,.28,.34);cube('#e4baff',0,.37,-1.03,.22,.2,.2)}
else if(sid==='flamethrower'){for(const x of[-.34,.34])cube('#a8442e',x,.34,-.3,.22,.4,.25);cube('#ff9a2e',0,.38,-.95,.22,.18,.2)}
else if(sid==='lighting'){cube('#c5d0d4',0,.74,0,.1,.78,.1);for(const y of[.7,.95,1.2])cube('#ffe94d',0,y,0,.34,.05,.34)}
else if(sid==='emp'){cube('#286fbe',0,.65,0,.78,.08,.78);cube('#9fd0ff',0,.82,0,.3,.18,.3)}
else if(sid==='shield'){for(const x of[-.55,0,.55])cube('#4fd1c5',x,.43,-.5,.38,.7,.06)}
else if(sid==='hive'){for(const [x,y] of[[-.3,.72],[.3,.72],[0,.94],[-.15,.5],[.15,.5]])cube('#e0a526',x,y,.12,.2,.16,.2)}
g.add(turret);dress(turret,'turrets/'+sid,{height:1.65,max:2.05,y:-.56,tint:'#343d42',hide:base,turret:sid});const forward=V(-Math.sin(owner.g.rotation.y),0,-Math.cos(owner.g.rotation.y)),right=V(-forward.z,0,forward.x),candidates=[owner.pos.clone().addScaledVector(forward,3.2),owner.pos.clone().addScaledVector(forward,2.2).addScaledVector(right,2),owner.pos.clone().addScaledVector(forward,2.2).addScaledVector(right,-2)];for(let ring=1;ring<=3;ring++)for(let step=0;step<12;step++){const angle=step*Math.PI/6;candidates.push(owner.pos.clone().add(V(Math.cos(angle)*ring*1.65,0,Math.sin(angle)*ring*1.65)))}let place=candidates.find(v=>c.free(v.x,v.z,.62)&&v.distanceTo(owner.pos)>1.45);if(!place){if(owner===c.p)c.msg('Sentry placement blocked · clear a little space');return false}place.y=c.height(place.x,place.z);scene.add(g);g.position.copy(place);g.rotation.y=owner.g.rotation.y;const mapTag={type:'sentry',x:place.x,z:place.z};c.mapObject?.(mapTag);sentries.push({g,turret,owner,team,stats,variant:sid,t:90,fire:.25,hp:stats.hp,ammo:stats.ammo*(c.mode==='Zombie Survival'&&team===0?2:1),shotCount:0,range:stats.range,mapTag});if(owner===c.p)c.msg('Sentry deployed · '+stats.role+' · '+stats.damage+' damage');return true}
      return false},
    playerCounterStatus(){const p=c.p,item=AIR_COUNTERS[p?.airCounter];if(!item||!p?.alive||p.downed)return null;const available=helis.some(h=>h.team!==p.team&&h.hp>0&&h.t>0&&Math.hypot(h.g.position.x-p.pos.x,h.g.position.z-p.pos.z)<38);return {id:p.airCounter,label:item.label,charges:p.airCounterCharges||0,cooldown:Math.max(0,(p.airCounterAt||0)-now),available}},
    playerUseCounter(){if(c.canUseCounter?.()===false)return false;const status=api.playerCounterStatus();if(!status?.available||!status.charges||status.cooldown>0)return false;const used=api.arcadeAirCounter(c.p);if(used)c.msg(status.label+' used · '+c.p.airCounterCharges+' charges left');return used},
    arcadeAirCounter(bot){
      const item=AIR_COUNTERS[bot?.airCounter];if(!item||!bot.alive||bot.downed||bot.remote||bot.isZombie||!(bot.airCounterCharges>0)||(bot.airCounterAt||0)>now)return false;
      const h=helis.find(q=>q.team!==bot.team&&q.hp>0&&q.t>0&&Math.hypot(q.g.position.x-bot.pos.x,q.g.position.z-bot.pos.z)<38);
      if(!h)return false;
      bot.airCounterCharges--;bot.airCounterAt=now+item.wait;
      c.tracer(bot.pos.clone().add(V(0,1.5,0)),h.g.position);
      if(h.shields>0&&!item.bypass){h.shields--;h.shieldFlash=1;if(h.owner===c.p)c.msg('Air support shield used · '+h.shields+' remaining')}
      else{h.hp=Math.max(0,h.hp-item.points);h.shieldFlash=.35;if(h.hp<=0){h.t=0;if(h.owner===c.p)c.msg('Air support defeated by '+item.label)}}
      return true;
    },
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
      if(ms)for(const b of bots){if(!b.alive||b.team>1||b.isZombie||b.noStreaks||!b.plan)continue;b.sup=(b.sup||0)+dt*.85;const need=api.costOf(b,b.plan);if(b.sup>=need){const team=b.team;if(api.call(b.plan,team,b)){b.sup=0;if(team===1)c.msg('Enemy '+STREAKS[b.plan].name+' called in')}else b.sup=need*.6;b.plan=randomStreak()}}
      // flame on bots
      for(const b of bots){if(!(b.flameT>0)||!b.alive)continue;b.flameT-=dt;for(const e of all){if(!e.alive||e.team===b.team)continue;if(e.pos.distanceTo(b.pos)<6&&c.clearLine(b.pos.clone().add(V(0,1,0)),e.pos.clone().add(V(0,1,0))))streakDamage(e,dt*20*api.flak(e),b,'flame')}}
      // Run support equipment decisions on a dedicated low-frequency arcade clock.
      if(now>=airCheckAt){airCheckAt=now+.4;const teams=new Set();for(const b of bots){if(teams.has(b.team))continue;if(api.arcadeAirCounter(b))teams.add(b.team)}}
      // helicopters
      for(let i=helis.length-1;i>=0;i--){const h=helis[i];h.shieldFlash=Math.max(0,(h.shieldFlash||0)-dt);if(h.shieldFx){h.shieldFx.visible=h.shieldFlash>0;h.shieldFx.material.opacity=Math.min(.5,h.shieldFlash*.55);h.shieldFx.scale.setScalar(1+(1-h.shieldFlash)*.45)}const burn=h.mode==='defense'?1.3:1;h.t-=dt*burn;h.fire-=dt;h.repath-=dt;const foes=all.filter(e=>e.alive&&e.team!==h.team&&e.team<2&&!has(e,'cold'));const tgt=foes.sort((a,b)=>a.pos.distanceToSquared(h.g.position)-b.pos.distanceToSquared(h.g.position))[0];if(h.repath<=0){h.repath=h.mode==='defense'?1.1:.7;if(h.mode==='defense'){const a=h.owner?.alive?h.owner:p;const ang=h.orbit;h.orbit+=.55;h.goal=a.pos.clone().add(V(Math.cos(ang)*11,22,Math.sin(ang)*11))}else if(tgt)h.goal=tgt.pos.clone().add(V(rand(-8,8),24,rand(-8,8)));else if(h.owner?.alive)h.goal=h.owner.pos.clone().add(V(rand(-15,15),23,rand(-15,15)))}const dest=h.goal.clone();dest.y=24+Math.sin(now*.9)*1.5;const travel=dest.clone().sub(h.g.position),distance=travel.length(),maxSpeed=h.mode==='defense'?6.5:8;h.velocity??=V(0,0,0);const desired=distance>.001?travel.normalize().multiplyScalar(Math.min(maxSpeed,distance*1.15)):V(0,0,0);h.velocity.lerp(desired,1-Math.exp(-dt*1.8));const step=h.velocity.clone().multiplyScalar(dt);if(step.length()>distance)step.setLength(distance);h.g.position.add(step);const heading=Math.atan2(-h.velocity.x,-h.velocity.z),turn=Math.atan2(Math.sin(heading-h.g.rotation.y),Math.cos(heading-h.g.rotation.y));h.g.rotation.y+=clamp(turn,-dt*1.4,dt*1.4);h.g.children[2].rotation.y+=dt*30;h.g.children[3].rotation.y+=dt*30;if(h.fire<=0&&h.ammo>0){h.fire=h.mode==='defense'?.48:.28;h.g.updateMatrixWorld(true);const muzzle=h.g.userData.packMuzzleAnchor?.getWorldPosition(V())||h.g.localToWorld(V(0,.05,-3.1)),target=foes.filter(e=>e.pos.distanceTo(h.g.position)<(h.mode==='defense'?42:78)&&c.clearLine(muzzle,e.pos.clone().add(V(0,1.2,0)))).sort((a,b)=>a.pos.distanceToSquared(h.g.position)-b.pos.distanceToSquared(h.g.position))[0];if(target){const impact=target.pos.clone().add(V(0,1.2,0));h.ammo--;streakDamage(target,(h.mode==='defense'?7:11)*(target.isZombie?3:1)*api.flak(target),h.owner,'helicopter');c.tracer(muzzle,impact)}}if(h.ammo<=0||h.t<=0||h.hp<=0){scene.remove(h.g);helis.splice(i,1);if(h.owner===c.p)c.msg(h.ammo<=0?'Helicopter out of ammunition · departing':'Helicopter support ended')}}
      for(const e of all)if(e.alive&&(e.burnUntil||0)>now)streakDamage(e,dt*5, e.burnOwner||null,'sentry-burn');
      for(let i=sentries.length-1;i>=0;i--){const q=sentries[i],st=q.stats||SENTRY_STATS['gun-cannon'];q.t-=dt;q.fire-=dt;q.kick=Math.max(0,(q.kick||0)-dt*8);q.turret.position.y=.56-q.kick*.025;updateGameEffect(q,dt);
        // Cache the game actor scan briefly; animation and visual packets still update smoothly.
        q.scanIn=(q.scanIn||0)-dt;q.turret.updateMatrixWorld(true);const origin=q.turret.userData.packMuzzleAnchor?.getWorldPosition(V())||q.turret.localToWorld(V(0,.35,-1.1)),beamType=['beam','plasma'].includes(st.effect);
        if(q.scanIn<=0||(q.focus&&(!q.focus.alive||q.focus.downed))){q.scanIn=.18;const list=all.filter(e=>e.alive&&!e.downed&&e.team!==q.team&&e.team<2&&!has(e,'cold')&&!(e.emerge>0)&&e.pos.distanceToSquared(q.g.position)<st.range*st.range).sort((a,b)=>a.pos.distanceToSquared(q.g.position)-b.pos.distanceToSquared(q.g.position));q.focus=list.find(e=>c.clearLine(origin,e.pos.clone().add(V(0,.95,0))))||(beamType&&c.damageBuildingRay?list[0]:null)}
        const tgt=q.focus;
        const turn=(want,rate)=>{const d=Math.atan2(Math.sin(want-q.turret.rotation.y),Math.cos(want-q.turret.rotation.y));q.turret.rotation.y+=clamp(d,-dt*rate,dt*rate);return Math.abs(d)};
        if(st.armor){q.aura=(q.aura||0)-dt;if(q.aura<=0){q.aura=1;for(const e of all)if(e.alive&&e.team===q.team&&e.pos.distanceToSquared(q.g.position)<81)e.armor=Math.min(100,(e.armor||0)+st.armor)}}
        if(tgt){const aim=tgt.pos.clone().add(V(0,.95,0)),direction=aim.clone().sub(origin),aligned=turn(Math.atan2(-direction.x,-direction.z)-q.g.rotation.y,7)<.22;
          q.turret.rotation.x+=(clamp(Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),-.3,.4)-q.turret.rotation.x)*Math.min(1,dt*9);
          if(aligned&&q.fire<=0&&q.ammo>0){const direct=c.clearLine(origin,aim);let contact=null;if(beamType&&!direct)contact=c.damageBuildingRay?.(origin,aim,st.damage);
            if(direct||contact){q.fire=st.rate;q.ammo--;q.shotCount++;q.kick=1;castGameEffect(q,origin,contact?.point||aim);
              if(direct){streakDamage(tgt,st.damage*api.flak(tgt),q.owner,'sentry');if(st.splash)for(const e of all)if(e!==tgt&&e.alive&&!e.downed&&e.team!==q.team&&e.team<2&&e.pos.distanceTo(tgt.pos)<st.splash)streakDamage(e,st.damage*.5*api.flak(e),q.owner,'sentry');
                if(st.chain||st.pierce){const nearby=all.filter(e=>e!==tgt&&e.alive&&!e.downed&&e.team!==q.team&&e.team<2&&e.pos.distanceTo(tgt.pos)<(st.pierce?4.5:10)&&c.clearLine(origin,e.pos.clone().add(V(0,.95,0)))).slice(0,Math.max(0,(st.chain||st.pierce)-1));for(const e of nearby)streakDamage(e,st.damage*(st.pierce?.72:.62)*api.flak(e),q.owner,'sentry')}
                if(st.stun)tgt.stunUntil=Math.max(tgt.stunUntil||0,now+st.stun);if(st.burn){tgt.burnUntil=Math.max(tgt.burnUntil||0,now+st.burn);tgt.burnOwner=q.owner}
              }
            }else q.fire=.18
          }
        }else{q.sweep=(q.sweep||0)+dt;turn(Math.sin(q.sweep*.8)*1.1,1.6);q.turret.rotation.x*=.9}
        if(q.t<=0||q.hp<=0||q.ammo<=0){scene.remove(q.g);removeGameEffect(q);c.mapObject?.({type:'remove',ref:q.mapTag});sentries.splice(i,1);if(q.owner===c.p)c.msg(q.ammo<=0?'Auto sentry out of ammunition':'Auto sentry support ended')}}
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
