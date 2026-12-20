/* Genesis Animals: expanded biome roster, herds, predator packs and habitat-driven respawn. */
(function(root){
 const EXTRA={
  dog:{name:'Village Dog',kind:'farm',hp:32,speed:5.8,realm:0,meat:1,hide:1,price:10,size:.55,color:'#aa8b6b'},
  cat:{name:'Wild Cat',kind:'wild',hp:22,speed:7.5,realm:0,meat:1,hide:1,price:8,size:.42,color:'#8b7560'},
  snake:{name:'Marsh Snake',kind:'wild',hp:28,speed:4.4,realm:0,meat:1,hide:0,price:9,size:.38,color:'#547342'},
  rabbit:{name:'Moon Rabbit',kind:'wild',hp:14,speed:8.2,realm:0,meat:1,hide:0,price:6,size:.3,color:'#d5d0c6'},
  monkey:{name:'Bamboo Monkey',kind:'wild',hp:40,speed:6.6,realm:0,meat:1,hide:1,price:15,size:.48,color:'#9b7250'},
  eagle:{name:'Mountain Eagle',kind:'wild',hp:46,speed:9,realm:1,meat:2,hide:1,price:24,size:.62,color:'#6e6453'},
  crocodile:{name:'River Crocodile',kind:'wild',hp:118,speed:3.8,realm:1,meat:4,hide:4,price:55,size:1.05,color:'#53634c'},
  yak:{name:'Highland Yak',kind:'farm',hp:130,speed:2.6,realm:0,meat:5,hide:4,price:70,size:1.2,color:'#4e443c'},
  crane:{name:'White River Crane',kind:'wild',hp:38,speed:7.1,realm:0,meat:1,hide:1,price:18,size:.7,color:'#d8d9d0'},
  turtle:{name:'Stoneback Turtle',kind:'wild',hp:90,speed:1.6,realm:0,meat:2,hide:2,price:22,size:.62,color:'#65795c'}
 };
 const BIOMES=[
  {name:'Temperate forest',bounds:{x0:-170,x1:170,z0:-170,z1:170},species:['deer','wolf','rabbit','cat','dog','monkey']},
  {name:'Bamboo forest',bounds:{x0:-160,x1:20,z0:-155,z1:30},species:['monkey','rabbit','snake','wolf','deer']},
  {name:'River valley',bounds:{x0:25,x1:165,z0:-40,z1:155},species:['deer','crane','turtle','snake','cat']},
  {name:'Coastal marsh',bounds:{x0:320,x1:600,z0:-5,z1:250},species:['crocodile','snake','crane','dog','turtle']},
  {name:'Highland meadow',bounds:{x0:320,x1:600,z0:120,z1:250},species:['yak','eagle','rabbit','deer','wolf']},
  {name:'Whispering Fang Isle',bounds:{x0:-222,x1:-158,z0:-137,z1:-73},species:['wolf','fox','bear','eagle','snake']},
  {name:'Jade Spirit Isle',bounds:{x0:118,x1:182,z0:118,z1:182},species:['tiger','deer','boar','monkey','crane']}
 ];
 function biomeAt(x,z){return BIOMES.find(b=>x>=b.bounds.x0&&x<=b.bounds.x1&&z>=b.bounds.z0&&z<=b.bounds.z1)?.name||'Temperate forest'}
 function init(s){
  const f=root.MurimFauna.init(s);Object.assign(root.MurimFauna.species,EXTRA);
  s.genesisAnimals=s.genesisAnimals||{seeded:false,clock:0,nextSpawn:9,seq:0,packs:[],biomes:BIOMES.map(b=>({name:b.name,population:0}))};
  const q=s.genesisAnimals;q.packs=q.packs||[];q.biomes=q.biomes||BIOMES.map(b=>({name:b.name,population:0,species:[]}));
  if(!q.seeded){for(const b of BIOMES){const count=b.name==='Coastal marsh'||b.name==='Highland meadow'?18:12;
    for(let i=0;i<count;i++){const sp=b.species[Math.floor(hash(s.seed,i,q.seq+13)*b.species.length)];spawn(s,q,sp,b,i)}}
   q.seeded=true}
  return q
 }
 function hash(seed,a,b){let x=Math.sin((Number(seed)||1)*73.3+a*117.2+b*331.3)*47291.3;return x-Math.floor(x)}
 function spawn(s,q,sp,b,i){
  const def=root.MurimFauna.species[sp];if(!def)return null;const id='genanimal-'+(++q.seq),a=hash(s.seed,i,q.seq)*Math.PI*2,r=3+hash(s.seed,i+4,q.seq)*26,cx=(b.bounds.x0+b.bounds.x1)/2,cz=(b.bounds.z0+b.bounds.z1)/2;
  const x=Math.max(b.bounds.x0+2,Math.min(b.bounds.x1-2,cx+Math.cos(a)*r)),z=Math.max(b.bounds.z0+2,Math.min(b.bounds.z1-2,cz+Math.sin(a)*r));
  const animal={id,species:sp,name:def.name,wild:def.kind!=='farm',farm:def.kind==='farm',beast:def.kind==='beast',homeSite:-1,biome:b.name,realm:def.realm,hp:def.hp,maxHp:def.hp,speed:def.speed,x,z,homeX:x,homeZ:z,stamina:100,maxStamina:100,state:'graze',tamed:false,caught:false,dead:false,respawn:0,thinkAt:0,attackAt:0,loot:{meat:def.meat,hide:def.hide},color:def.color,size:def.size};
  root.MurimFauna.init(s).animals.push(animal);return animal
 }
 function tick(s,dt){
  const q=init(s);q.clock+=dt;q.nextSpawn-=dt;
  if(q.nextSpawn<=0){q.nextSpawn=22;const f=root.MurimFauna.init(s),live=f.animals.filter(a=>!a.dead&&!a.caught);
   for(const b of BIOMES){const count=live.filter(a=>a.biome===b.name).length,goal=b.name==='Coastal marsh'||b.name==='Highland meadow'?28:18;if(count<goal){for(let k=0;k<Math.min(4,goal-count);k++)spawn(s,q,b.species[Math.floor(hash(s.seed,q.seq,k+q.clock)*b.species.length)],b,k)}}}
  const f=root.MurimFauna.init(s),alive=f.animals.filter(a=>!a.dead&&!a.caught);
  q.packs=[];const wolves=alive.filter(a=>a.species==='wolf'||a.species==='dog'),used=new Set();
  for(const a of wolves){if(used.has(a.id))continue;const pack=wolves.filter(b=>!used.has(b.id)&&b.biome===a.biome&&Math.hypot(b.x-a.x,b.z-a.z)<25).slice(0,6);pack.forEach(b=>used.add(b.id));if(pack.length>1)q.packs.push({id:'pack-'+a.id,leader:a.id,members:pack.map(b=>b.id),biome:a.biome,goal:'Hunt and defend territory'})}
  for(const a of alive){a.biome=a.biome||biomeAt(a.x,a.z);if(a.species==='crocodile'||a.species==='snake'){a.ambush=(a.ambush||0)+dt;if(a.ambush>22){a.ambush=0;a.state='graze'}}
   if(a.species==='eagle'||a.species==='crane'){a.flying=true;a.altitude=3+Math.sin(q.clock*.9+(Number(String(a.id).replace(/\D/g,''))||1))*.8}
   if(a.species==='dog'&&a.tamed)a.state='guard';
  }
  q.biomes=BIOMES.map(b=>({name:b.name,population:alive.filter(a=>a.biome===b.name).length,species:Array.from(new Set(alive.filter(a=>a.biome===b.name).map(a=>a.species)))}));
 }
 function spawnAll(s){const q=init(s),f=root.MurimFauna.init(s);for(const b of BIOMES)for(let i=0;i<8;i++)spawn(s,q,b.species[i%b.species.length],b,i);return f.animals.length}
 function stats(s){const q=init(s);return{biomes:q.biomes,packs:q.packs.length,population:root.MurimFauna.init(s).animals.filter(a=>!a.dead&&!a.caught).length,species:Object.keys(root.MurimFauna.species)}}
 root.MurimGenesisAnimals={species:EXTRA,biomes:BIOMES,biomeAt,init,tick,spawnAll,stats};
})(typeof window==='undefined'?globalThis:window);
