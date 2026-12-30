/* Procedural Starland civilization: five tile-based cities, thirty villages, autonomous faction houses,
   dynastic ranks, Dark Mother soul harvest, vessel inheritance and settlement cooking. */
(function(root){
 const C=()=>root.MurimCore, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const CITY_DEFS=[
  ['Jade Dragon City',372,36,'forest'],['Crimson Harbor City',535,28,'coastal'],
  ['Cloudspire City',374,194,'mountain'],['Iron Gate City',535,190,'highland'],
  ['Moonveil Imperial City',455,112,'river']
 ];
 const VILLAGE_POINTS=[
  [-145,-8],[-128,-112],[-64,-150],[35,-153],[125,-105],[148,-5],[126,108],[22,148],[-92,128],[-155,70],
  [340,5],[350,50],[350,100],[350,150],[350,210],[390,5],[390,75],[390,140],[390,220],[430,5],
  [430,70],[430,155],[430,225],[475,5],[475,70],[475,155],[475,225],[520,75],[555,125],[555,225]
 ];
 const VILLAGE_NAMES=['Bamboo Hollow','Rainbell Hamlet','Stonebridge','Foxglove Village','Pinewake','River Lantern','Moonwell','Red Crane','Quiet Reed','Frost Orchard','Saffron Ford','Willow Gate','Cloud Shepherd','Jade Spring','Ashen Field','White Heron','Copper Creek','Moss Lantern','Twin Pines','Golden Millet','Nightjar','Snow Plum','Cedar Watch','Southwind','Blue Lotus','Ember Ridge','Dawn Ferry','Windmill Vale','Silver Carp','Long Grass'];
 const BIOMES=['temperate forest','bamboo forest','river valley','coastal marsh','highland meadow','pine mountain','bamboo forest','river valley','temperate forest','coastal marsh'];
 const FACTION_NAMES=['Heavenly Demon Cult','Wudang Sword Sect','Mount Hua Sword Sect','Namgung Clan','Tang Clan','Jade Lotus Family','Iron Banner Clan','Seven Star Sect','Blood Moon Cult','White Crane Sect','Qin Family','Black Tortoise Clan','Azure River Sect','Thousand Poison Hall','Silent Blade Family'];
 const GIVEN=['Yun','Shen','Wei','Lan','Feng','Jin','Qiao','Mei','Han','Zhao','Mu','Rui','Xue','Tao','Lin','Yan','Bo','Kang'];
 const SUR=['Chen','Li','Wang','Zhou','Gu','Xu','Bai','Luo','Qin','He','Song','Mo','Jiang','Ren','Su','Duan'];
 const CLASSES=['Sword Adept','Spear Guard','Iron Body','Qi Healer','Shadow Scout','Beast Handler','Formation Scholar','Alchemist'];
 const JOBS=['Herbalist','Farmer','Cook','Smith','Merchant','Fisher','Guard','Courier','Hunter','Scribe','Boatwright','Medic'];
 const ROOTS=['Metal','Wood','Water','Fire','Earth','Wind','Thunder','Frost','Void'];
 function hash(seed,a,b){let x=Math.sin((Number(seed)||1)*91.7+a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)}
 function uid(s,p){const z=s.civilization;z.seq=(z.seq||0)+1;return p+'-'+String(s.seed||1)+'-'+z.seq}
 function npcName(seed,i){return SUR[Math.floor(hash(seed,i,1)*SUR.length)]+' '+GIVEN[Math.floor(hash(seed,i,2)*GIVEN.length)]}
 function tileGrid(id,x,z,size,count,owners){
  const out=[],side=count,step=size/side;
  const district=['Market Ward','Residential Ward','Outer Ward','Temple Ward','Training Ward','River Ward'];
  for(let rz=0;rz<side;rz++)for(let rx=0;rx<side;rx++){
   const ix=rz*side+rx,owner=owners[Math.min(owners.length-1,Math.floor(ix/Math.max(1,side*side/owners.length)))];
   out.push({id:id+':tile:'+ix,x:x-size/2+(rx+.5)*step,z:z-size/2+(rz+.5)*step,size:step,
    district:district[(rx+rz*2)%district.length],controllerFactionId:owner||null,occupied:!!owner,buildings:[]});
  }
  return out;
 }
 function rankSet(type,index,count,family){
  if(type==='Sect')return index===0?'Sect Master':index===1?'Young Sect Leader':index===2?'Grand Elder':index===3?'Elder':index<count*.55?'Inner Disciple':index<count*.85?'Outer Disciple':'Servant';
  if(type==='Clan')return index===0?'Clan Leader':index===1?'Young Clan Leader':index===2?'Grand Elder':index===3?'Clan Elder':family?'Family Member':'Clan Member';
  if(type==='Family')return index===0?'Family Patriarch':index===1?'Young Heir':index===2?'Family Elder':'Family Member';
  if(type==='Cult')return index===0?'Cult Master':index===1?'Young Cult Master':index===2?'High Priest':index===3?'Sacrifice Elder':index<count*.6?'Inner Cultist':'Outer Cultist';
  return index===0?'Faction Leader':index===1?'Deputy Leader':index===2?'Elder':'Member';
 }
 function makeFaction(s,habitat,type,slot,city){
  const z=s.civilization,known=FACTION_NAMES[(slot+z.seq)%FACTION_NAMES.length];
  const name=slot===0?known:known+' · '+['Azure','Crimson','Northern','Eastern','Hidden','Golden'][Math.floor(hash(s.seed,slot,habitat.index)*6)]+' Branch';
  const faction={id:uid(s,'faction'),name,type,habitatId:habitat.id,cityId:city?habitat.id:null,
   leaderId:null,youngLeaderId:null,elders:[],members:[],families:[],tiles:[],treasury:250+Math.floor(hash(s.seed,slot,habitat.index)*900),
   inventory:{silver:0,wood:0,herbs:0,stones:0,food:60,lowQiCore:0,midQiCore:0,highQiCore:0,manuals:[]},
   doctrine:type==='Cult'?(hash(s.seed,slot,habitat.index)>.42?'Sacrifice and Ascension':'Dominion through Strength'):'Discipline',
   cultPower:type==='Cult'?(hash(s.seed,slot,habitat.index)>.55?'Strongest rules':'Divine devotion'):'',
   ritual:{sacrifices:0,raids:0,lastAt:0,nextAt:85+hash(s.seed,slot,habitat.index)*130},
   relations:{},history:[],level:1,active:true};
  return faction;
 }
 function makePerson(s,habitat,faction,index,count,familyName){
  const Cc=C(),id=Math.max(0,...s.npcs.map(n=>Number(n.id)||0))+1,seed=s.seed||1;
  const a=hash(seed,index,habitat.index+faction.id.length),ang=a*Math.PI*2,r=2+hash(seed,index,4)*Math.max(6,habitat.radius*.65);
  const x=habitat.x+Math.cos(ang)*r,z=habitat.z+Math.sin(ang)*r,realm=Math.floor(hash(seed,index,9)*4);
  const npc={id,name:npcName(seed,id),kind:'local',region:s.region||0,arrived:true,active:true,dead:0,hp:72+realm*28,maxHp:72+realm*28,
   realm,stage:Math.floor(hash(seed,index,3)*4),hostile:false,native:true,homeSite:Math.max(0,Math.floor(habitat.index%5)),
   homeHabitatId:habitat.id,homeCityId:habitat.cityId||null,profession:null,job:null,class:null,jobLevel:0,
   family:familyName||npcName(seed,id).split(' ')[0]+' House',familyName:familyName||null,school:8+(habitat.index%5),
   faction:0,factionId:faction.id,factionName:faction.name,independentFactionId:faction.id,independentFaction:faction.name,
   factionType:faction.type,factionDoctrine:faction.doctrine,memberOf:faction.name,factionRole:rankSet(faction.type,index,count,!!familyName),rank:rankSet(faction.type,index,count,!!familyName),
   youngLeader:index===1,leader:index===0,loyalty:48+Math.floor(hash(seed,index,6)*42),relationship:5+Math.floor(hash(seed,index,5)*22),
   strength:10+realm*8,agility:8+realm*4,willpower:8+realm*5,roots:[ROOTS[Math.floor(hash(seed,id,7)*ROOTS.length)]],
   aura:['#62b7a5','#b58cda','#d7a05c','#87a6d8','#c96c70'][Math.floor(hash(seed,id,10)*5)],
   x,z,homeX:x,homeZ:z,stationary:false,age:16+Math.floor(hash(seed,id,12)*55),title:null,
   hunger:10+Math.floor(hash(seed,id,13)*25),genesis:{age:16+Math.floor(hash(seed,id,12)*55),family:familyName||npcName(seed,id).split(' ')[0]+' House',
    home:Math.max(0,Math.floor(habitat.index%5)),occupation:null,hunger:10+Math.floor(hash(seed,id,13)*25),
    silver:Math.floor(hash(seed,id,14)*22),food:2,qi:30+realm*12,goal:'Live in '+habitat.name,plan:[],memory:[],kills:0,target:null,threat:0,walk:false,dest:null,
    personality:['Cautious','Ambitious','Devout','Kind','Proud','Pragmatic'][Math.floor(hash(seed,id,15)*6)],will:12+realm*3},
   inventory:[],injury:{bleed:0,limbs:[],down:false},class:null,job:null,biome:habitat.biome,habitatId:habitat.id};
  assignProfession(npc,habitat,index);s.npcs.push(npc);return npc;
 }
 function assignProfession(n,h,index){if(n.job||n.profession)return;const jobs=h.kind==='city'?['Guard','Merchant','Smith','Courier','Medic','Cook','Scribe']:['Guard','Farmer','Herbalist','Hunter','Fisher','Merchant','Smith','Courier'];const job=(n.leader||n.youngLeader)?'Guard':jobs[(index+Math.abs(Number(n.id)||0))%jobs.length];n.job=job;n.profession=job==='Guard'?'Warrior':job==='Smith'?'Blacksmith':job==='Medic'?'Physician':job==='Fisher'?'Fisherman':job;if(n.genesis)n.genesis.occupation=n.profession;n.jobLevel=n.jobLevel||1}
 function capture(s,n,f){const z=init(s),h=[...z.cities,...z.villages].find(h=>h.id===f.habitatId);if(!h||!C().living(n)||n.kidnappedTo||n.factionId===f.id||s.followers.includes(n.id)||n.infernalUndead)return false;const a=f.ritual||(f.ritual={raids:0,sacrifices:0});n.kidnappedTo=f.id;n.kidnapAt=z.clock;n.captive={deadline:z.clock+180,homeX:n.x,homeZ:n.z,hostile:!!n.hostile,atX:h.x+Math.cos(n.id||0)*4,atZ:h.z+Math.sin(n.id||0)*4};n.hostile=false;const safe=root.MurimSolid?.free?.(n.captive.atX,n.captive.atZ)||{x:n.captive.atX,z:n.captive.atZ};n.x=safe.x;n.z=safe.z;n.captive.atX=safe.x;n.captive.atZ=safe.z;n.genesis=n.genesis||{};n.genesis.target=null;n.genesis.threat=0;n.genesis.dest=null;n.genesis.goal='Held captive in '+f.name;a.raids=(a.raids||0)+1;a.nextNpcRaid=z.clock+210;f.history.unshift('Captured '+n.name+' for a ritual');f.history=f.history.slice(0,12);C().log(s,f.name+' seized '+n.name+' · rescue them before the rite');return true}
 function rescue(s,n){const z=init(s);if(!n?.kidnappedTo||!C().living(n)||!n.captive)return{ok:false,reason:'No living captive here'};if(s.soul)return{ok:false,reason:'Your soul needs a vessel to free a captive'};if(C().dist(s,n)>7)return{ok:false,reason:'Move within 7 metres of the captive'};const f=z.factions.find(f=>f.id===n.kidnappedTo),guards=s.npcs.filter(q=>q!==n&&C().living(q)&&!q.yielded&&!q.infernalUndead&&q.factionId===f?.id&&(q.profession==='Warrior'||q.job==='Guard'||q.leader)&&C().dist(q,n)<14);if(guards.length)return{ok:false,reason:guards.length+' ritual guard(s) nearby. Defeat or subdue them first.'};
  const record=n.captive;delete n.captive;n.kidnappedTo=null;n.hostile=!!record.hostile;n.rescuedAt=z.clock;n.hold=false;n.genesis=n.genesis||{};n.genesis.dest={x:record.homeX,z:record.homeZ};n.genesis.goal='Return home after rescue';n.genesis.target=null;n.genesis.threat=0;n.relationship=Math.min(100,(n.relationship||0)+30);s.reputation=(s.reputation||0)+12;s.silver=(s.silver||0)+75;z.rescued=(z.rescued||0)+1;C().log(s,'Rescued '+n.name+' · +75 silver and +12 reputation');return{ok:true,message:n.name+' is free. +75 silver · +12 reputation.'}}
 function captives(s){const z=init(s);return s.npcs.filter(n=>n.kidnappedTo&&C().living(n)&&n.captive).map(n=>({id:n.id,name:n.name,home:n.homeHabitatId,faction:z.factions.find(f=>f.id===n.kidnappedTo)?.name||'Rival cult',remaining:Math.max(0,n.captive.deadline-z.clock),x:n.x,z:n.z}))}
 function trade(s,h,key,amount,buy){if(s.soul||!h||C().dist(s,h)>h.radius+8)return{ok:false,reason:'Visit the settlement market first'};amount=clamp(Math.floor(amount||1),1,25);const prices={food:Math.max(2,Math.min(12,Math.ceil(8-(h.food||0)/30))),wood:4,herbs:5,stones:12};const unit=prices[key];if(!unit)return{ok:false,reason:'Unknown resource'};const price=amount*(buy?unit:Math.max(1,unit-1));if(buy){if((h[key]||0)<amount||(s.silver||0)<price)return{ok:false,reason:'Not enough market stock or silver'};h[key]-=amount;h.silver=(h.silver||0)+price;s.silver-=price;s[key]=(s[key]||0)+amount}else{if((h.silver||0)<price||(s[key]||0)<amount)return{ok:false,reason:'Not enough goods or market silver'};s[key]-=amount;h[key]=(h[key]||0)+amount;h.silver-=price;s.silver=(s.silver||0)+price}return{ok:true,message:(buy?'Bought ':'Sold ')+amount+' '+key+' for '+price+' silver'}}
 function createHabitat(s,id,name,x,z,kind,biome,index){
  const city=kind==='city',radius=city?29:12,factionCount=city?2+Math.floor(hash(s.seed,index,4)*4):1;
  const h={id,name,x,z,kind,biome,index,radius,population:0,factionIds:[],tiles:[],districts:[],prosperity:45+Math.floor(hash(s.seed,index,7)*50),food:70,wood:25,silver:45,alert:0,seeded:true};
  const localFactions=[];
  for(let f=0;f<factionCount;f++){
   const types=city?['Sect','Clan','Family','Cult','Clan']:['Sect','Clan','Family','Cult'];
   let type=types[Math.floor(hash(s.seed,index,f+11)*types.length)];
   const faction=makeFaction(s,h,type,f,city);localFactions.push(faction);h.factionIds.push(faction.id);h.districts.push({factionId:faction.id,type:faction.type,name:faction.name+' District'});
   s.civilization.factions.push(faction);
  }
  h.tiles=tileGrid(id,x,z,city?62:23,city?6:3,h.factionIds);
  let serial=0;
  for(const f of localFactions){
   const members=city?5+Math.floor(hash(s.seed,index,serial+21)*3):5+Math.floor(hash(s.seed,index,serial+21)*2);f.populationTarget=members;f.replenishAt=0;
   let familyNames=[];
   if(f.type==='Clan'||f.type==='Family'){
    const howMany=1+Math.floor(hash(s.seed,index,serial+33)*5);
    for(let k=0;k<howMany;k++){const family={id:uid(s,'family'),name:SUR[Math.floor(hash(s.seed,index,serial+k+41)*SUR.length)]+' Family',headId:null,members:[]};f.families.push(family);familyNames.push(family.name)}
   }
   const pack=[];
   for(let j=0;j<members;j++){
    const familyName=familyNames.length?familyNames[Math.floor(hash(s.seed,index,serial+j+51)*familyNames.length)]:null;
    const n=makePerson(s,h,f,j,members,familyName);pack.push(n);f.members.push(n.id);if(j===0)f.leaderId=n.id;if(j===1)f.youngLeaderId=n.id;if(j===2||j===3)f.elders.push(n.id);
    if(familyName){const fam=f.families.find(x=>x.name===familyName);fam.members.push(n.id);if(!fam.headId)fam.headId=n.id}
   }
   for(const n of pack){n.factionLeaderId=f.leaderId;n.factionYoungLeaderId=f.youngLeaderId;n.factionElders=f.elders.slice()}
   f.tiles=h.tiles.filter(t=>t.controllerFactionId===f.id).map(t=>t.id);
   serial+=members;
  }
  h.population=localFactions.reduce((v,f)=>v+f.members.length,0);
  return h;
 }
 function init(s){
  if(!s||!Array.isArray(s.npcs))return null;
  s.civilization=s.civilization||{version:1,seq:0,seeded:false,cities:[],villages:[],factions:[],clock:0,autoloot:false};
  const z=s.civilization;z.version=2;z.cities=z.cities||[];z.villages=z.villages||[];z.factions=z.factions||[];z.seq=z.seq||0;z.clock=z.clock||0;
  s.title=s.title||'Demi-Dark Mother Champion';s.titles=Array.from(new Set([...(s.titles||[]),s.title]));s.immortal=true;s.darkMotherChampion=true;
  s.baseRoots=s.baseRoots||[ROOTS[Math.floor(hash(s.seed,3,1)*ROOTS.length)],ROOTS[Math.floor(hash(s.seed,3,2)*ROOTS.length)]];
  s.roots=s.roots||s.baseRoots.slice();s.autoLoot=!!s.autoLoot;
  s.cooking=s.cooking||{ingredients:{rice:2,meat:0,herbs:0,mushroom:1,fish:0,spice:0},meals:[]};
  s.darkMother=s.darkMother||{inventory:{low:0,mid:0,high:0},stolen:0,harvested:[],lastClaim:null};
  if(!z.seeded){
   z.cities=CITY_DEFS.map((v,i)=>createHabitat(s,'city-'+i,v[0],v[1],v[2],'city',v[3],100+i));
   z.villages=VILLAGE_POINTS.map((p,i)=>createHabitat(s,'village-'+i,VILLAGE_NAMES[i],p[0],p[1],'village',BIOMES[i%BIOMES.length],i));
   z.seeded=true;
   z.history=z.history||[];z.history.unshift({day:s.day||1,message:'A living civilization awakened: five cities, thirty villages and their founding houses.'});
  } else {
   for(const h of [...z.cities,...z.villages]){h.tiles=h.tiles||[];h.factionIds=h.factionIds||[]}
  }
  const byHabitat=new Map([...z.cities,...z.villages].map(h=>[h.id,h]));for(const h of byHabitat.values()){h.herbs=h.herbs??12;h.stones=h.stones??6;h.food=h.food??50;h.wood=h.wood??15;h.silver=h.silver??30}
  for(const n of s.npcs){
   if(n.auraActive===undefined)n.auraActive=false;if(n.homeHabitatId&&byHabitat.has(n.homeHabitatId))assignProfession(n,byHabitat.get(n.homeHabitatId),n.id);
   if(n.npcClass===undefined)n.npcClass=null;if(n.job===undefined)n.job=null;
  }
  if(!C().__civilizationKillHook){
   const old=C().kill;
   C().kill=function(state,n){const result=old(state,n);if(n){n.auraOn=false;n.auraActive=false;n.auraGlow=0;if(n.genesis){n.genesis.auraOn=false;n.genesis.auraGlow=0}}return result};
   C().__civilizationKillHook=true;
  }
  if(root.MurimLife&&!root.MurimLife.__civilizationSeparation){
   root.MurimLife.separate=function(state){
    root.MurimLife.fix(state);const actors=state.npcs.filter(n=>C().living(n)&&!n.injury?.down);
    if(!state.soul)actors.push(state);const cell=3.5,grid=new Map();
    for(const n of actors){const gx=Math.floor(n.x/cell),gz=Math.floor(n.z/cell),key=gx+':'+gz;let bucket=grid.get(key);if(!bucket)grid.set(key,bucket=[]);bucket.push(n)}
    for(const [key,bucket] of grid){const [gx,gz]=key.split(':').map(Number);for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const other=grid.get((gx+ox)+':'+(gz+oz));if(!other)continue;for(const a of bucket)for(const b of other){if(a===b||(a.id!==undefined&&b.id!==undefined&&a.id>=b.id))continue;let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>=1.4)continue;if(d<.001){dx=1;dz=0;d=1}const k=(1.4-d)*.5/d;if(!a.stationary||a.companion||state.followers?.includes(a.id)){a.x-=dx*k;a.z-=dz*k}if(!b.stationary||b.companion||state.followers?.includes(b.id)){b.x+=dx*k;b.z+=dz*k}}}}
   };
   root.MurimLife.__civilizationSeparation=true;
  }
  return z;
 }
 function cityAt(s,p){const z=init(s);return [...z.cities,...z.villages].filter(h=>Math.hypot(h.x-p.x,h.z-p.z)<h.radius+8).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]||null}
 function build(T,world,shore){
  const z=root.MurimCivilization?.state;if(!z)return;
  const wall=new T.MeshStandardMaterial({color:'#b8b3a3',roughness:.92}),wood=new T.MeshStandardMaterial({color:'#64432f',roughness:.9}),roof=new T.MeshStandardMaterial({color:'#8e5143',roughness:.8}),roof2=new T.MeshStandardMaterial({color:'#526c77',roughness:.8}),gold=new T.MeshStandardMaterial({color:'#c4a66a',roughness:.7});
  const H=root.CardinalHabitat,habitats=H?.createRegistry({maxPlans:24});if(habitats)root.MurimHabitatRegistry=habitats;const put=(g,x,y,zv)=>{g.position.set(x,y,zv);world.add(g)};
  const house=(x,zv,kind,color=0,lot=null)=>{const g=new T.Group(),wm=kind==='city'?roof2:roof,h=kind==='city'?5:3.4,w=lot?.width|| (kind==='city'?6:4.5),d=lot?.depth||(kind==='city'?5:3.8),spec=lot&&habitats?.register({...lot,height:h});if(spec)g.userData.habitatId=spec.id;
   const base=new T.Mesh(new T.BoxGeometry(w,h,d),wall);base.position.y=h/2;g.add(base);
   const r=new T.Mesh(new T.ConeGeometry(w*.72,kind==='city'?2.8:1.8,4),color?roof2:wm);r.position.y=h+(kind==='city'?1.2:.7);r.rotation.y=Math.PI/4;g.add(r);
   const door=new T.Mesh(new T.BoxGeometry(.75,1.8,.12),wood);door.position.set(0,.9,d/2+.07);g.add(door);
   const banner=new T.Mesh(new T.BoxGeometry(.12,2,.12),gold);banner.position.set(w*.35,h+1,d*.35);g.add(banner);
   put(g,x,shore(x,zv)+.1,zv);return g
  };
  const draw=(h,cityIndex)=>{const isCity=h.kind==='city',size=isCity?58:22;
   const ground=new T.Mesh(new T.CylinderGeometry(isCity?35:14,isCity?38:16,.7,32),new T.MeshStandardMaterial({color:biomeColor(h.biome),roughness:1}));
   put(ground,h.x,shore(h.x,h.z)-.15,h.z);
   const limit=isCity?11:3,layout=H?.village({id:h.id,name:h.name,x:h.x,z:h.z,homes:limit,radius:isCity?24:8});
   if(layout)for(const [i,lot] of layout.homes.entries())house(lot.x,lot.z,h.kind,i%3===0?1:0,lot);else for(let i=0;i<limit;i++){const a=i*2.399+cityIndex*.41,r=isCity?8+(i%4)*8:3+(i%3)*3;house(h.x+Math.cos(a)*r,h.z+Math.sin(a)*r,h.kind,i%3===0?1:0)}
   if(isCity){for(let k=-2;k<=2;k++){const road=new T.Mesh(new T.BoxGeometry(size,.08,2.5),wood);put(road,h.x,shore(h.x,h.z)+.22,h.z+k*10);const cross=new T.Mesh(new T.BoxGeometry(2.5,.09,size),wood);put(cross,h.x+k*10,shore(h.x,h.z)+.23,h.z)}}
   else{const shrine=new T.Mesh(new T.ConeGeometry(2,3,4),gold);put(shrine,h.x,shore(h.x,h.z)+2,h.z)}
  };
  function biomeColor(b){return b.includes('coastal')?'#789a9a':b.includes('mountain')||b.includes('highland')?'#8d8a72':b.includes('marsh')?'#718b66':b.includes('bamboo')?'#527d5a':b.includes('river')?'#729477':'#6b895e'}
  [...z.cities,...z.villages].forEach((h,i)=>draw(h,i));if(habitats)root.UreoelhDiagnostics?.publish('murim','habitat',{...habitats.stats(),rooms:0,doors:0,streamed:habitats.catalog.size})
 }
 function tick(s,dt){
  const z=s.civilization||init(s);if(!z)return;z.clock+=dt;z.t=(z.t||0)+dt;if(z.t<3)return;dt=z.t;z.t=0;init(s);
  for(const h of [...z.cities,...z.villages]){
   for(const f of z.factions.filter(f=>f.habitatId===h.id&&f.active)){
    f.populationTarget=Math.max(1,f.populationTarget||f.members?.length||5);f.replenishAt=f.replenishAt||0;
    f.members=(f.members||[]).filter(id=>{const n=s.npcs.find(q=>q.id===id);return n&&C().living(n)&&n.factionId===f.id&&!n.infernalUndead&&!s.followers.includes(n.id)});const livingMembers=f.members.length;
    if(livingMembers<f.populationTarget&&z.clock>=f.replenishAt){
     const index=(f.members||[]).length,count=f.populationTarget,n=makePerson(s,h,f,index,count,null);
     n.factionLeaderId=f.leaderId;n.factionYoungLeaderId=f.youngLeaderId;n.factionElders=(f.elders||[]).slice();f.members.push(n.id);
     if(!f.leaderId||!s.npcs.some(q=>q.id===f.leaderId&&C().living(q))){f.leaderId=n.id;n.leader=true;n.factionRole=rankSet(f.type,0,count,false);n.rank=n.factionRole}
     if(!f.youngLeaderId){f.youngLeaderId=n.id;n.youngLeader=true}
     f.replenishAt=z.clock+18;
    }
   }
   const local=s.npcs.filter(n=>n.homeHabitatId===h.id&&C().living(n));
   h.population=local.length;const workers=job=>local.filter(n=>n.job===job&&!n.kidnappedTo&&!n.injury?.down&&n.genesis?.target==null).length;
   h.food=clamp((h.food||0)+(workers('Farmer')*.24+workers('Fisher')*.15+workers('Hunter')*.13-local.length*.025)*dt,0,999);
   h.wood=clamp((h.wood||0)+(workers('Smith')*.08+workers('Farmer')*.04)*dt,0,999);h.herbs=clamp((h.herbs||0)+workers('Herbalist')*.12*dt,0,999);h.stones=clamp((h.stones||0)+workers('Smith')*.025*dt,0,999);h.silver=clamp((h.silver||0)+workers('Merchant')*.14*dt,0,999);h.prosperity=clamp((h.prosperity||50)+(h.food>20?.05:-.12)*dt,0,100);
   for(const f of z.factions.filter(f=>f.habitatId===h.id&&f.active)){const n=f.members.length;f.dedication=Math.min(100,Math.round(f.members.map(id=>s.npcs.find(q=>q.id===id)?.loyalty||0).reduce((a,b)=>a+b,0)/Math.max(1,n)));f.level=Math.max(1,Math.min(12,1+Math.floor((n+(f.treasury||0)/120+(f.cultPowerScore||0)/20)/5)));f.treasury=Math.min(50000,(f.treasury||0)+workers('Merchant')*.04*dt)}
   h.alert=local.some(n=>n.hostile)?2:Math.max(0,(h.alert||0)-.02*dt);
   for(const f of z.factions.filter(f=>f.habitatId===h.id&&f.active)){
    const head=s.npcs.find(n=>n.id===f.leaderId&&C().living(n));
    if(!head||f.type==='Cult'&&f.cultPower==='Strongest rules'){const candidates=f.members.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&C().living(n)).sort((a,b)=>(((b.realm||0)*100+(b.strength||0)*2+(b.willpower||0))-((a.realm||0)*100+(a.strength||0)*2+(a.willpower||0))));if(candidates.length){f.leaderId=candidates[0].id;candidates[0].factionRole=(f.type==='Sect'?'Sect Master':f.type==='Clan'?'Clan Leader':f.type==='Cult'?'Cult Master':'Family Patriarch');candidates[0].leader=true}}
    if(f.type==='Cult'&&/Sacrifice/.test(f.doctrine)&&z.clock>=(f.ritual.nextAt||9999)&&!s.npcs.some(n=>n.kidnappedTo===f.id&&C().living(n))){
     f.ritual.lastAt=z.clock;f.ritual.nextAt=z.clock+150+Math.random()*160;const target=s.npcs.find(n=>C().living(n)&&n.homeHabitatId!==h.id&&!n.kidnappedTo&&n.factionId!==f.id&&Math.hypot(n.x-h.x,n.z-h.z)<95&&!s.followers.includes(n.id));
     if(target)capture(s,target,f);
    }
   }
  }
  for(const n of s.npcs){
   if(!C().living(n))continue;
   if(n.kidnappedTo&&!n.captive){const f=z.factions.find(x=>x.id===n.kidnappedTo),h=[...z.cities,...z.villages].find(h=>h.id===f?.habitatId);if(h){n.captive={deadline:z.clock+180,homeX:n.x,homeZ:n.z,hostile:!!n.hostile,atX:h.x+3,atZ:h.z+3};n.x=n.captive.atX;n.z=n.captive.atZ;n.hostile=false}else n.kidnappedTo=null}
   if(n.kidnappedTo&&n.captive&&z.clock>=n.captive.deadline){const f=z.factions.find(x=>x.id===n.kidnappedTo);if(f){f.ritual.sacrifices++;f.ritual.lastSacrifice=n.name;f.cultPowerScore=(f.cultPowerScore||0)+Math.max(1,(n.realm||0)+1)*12;const grade=(n.realm||0)>=7?'high':(n.realm||0)>=3?'mid':'low';f.inventory[grade+'QiCore']+=Math.max(1,(n.realm||0)+1);f.history.unshift('Sacrificed '+n.name+' · ascension power '+(n.realm||0));}n.kidnappedTo=null;delete n.captive;n.hostile=false;n.active=false;n.hp=0;n.dead=s.day||1;n.vesselClaimed=false;n.auraOn=false;n.auraActive=false;n.corpsePosition={x:n.x,z:n.z};if(n.genesis)n.genesis.goal='Sacrificed in a blood rite';C().kill(s,n)}
  }
 }
 function biomeColor(b){return b.includes('coastal')?'Coastal marsh':b.includes('mountain')||b.includes('highland')?'Highland':b.includes('bamboo')?'Bamboo forest':b.includes('river')?'River valley':'Temperate forest'}
 function setClass(s,id,value){const n=s.npcs.find(q=>q.id===id);if(!n||!C().living(n))return{ok:false,reason:'Living character not found'};if(!CLASSES.includes(value))return{ok:false,reason:'Unknown class'};if(!n.class)n.class=value;else return{ok:false,reason:'Class already chosen'};return{ok:true,message:n.name+' became '+value}}
 function setJob(s,id,value){const n=s.npcs.find(q=>q.id===id);if(!n||!C().living(n))return{ok:false,reason:'Living character not found'};if(!JOBS.includes(value))return{ok:false,reason:'Unknown job'};if(n.job)return{ok:false,reason:'Job already assigned'};n.job=value;if(n.genesis)n.genesis.occupation=value;return{ok:true,message:n.name+' took the '+value+' job'}}
 function enroll(s,id){
  const f=s.faction,n=s.npcs.find(x=>x.id===id);if(!f)return{ok:false,reason:'Found your faction first'};
  if(!n||!C().living(n))return{ok:false,reason:'Choose a living NPC'};
  f.members=f.members||[];if(f.members.includes(id))return{ok:false,reason:'Already a faction member'};
  const index=f.members.length,next=index+1;f.members.push(id);
  let family=null;
  if(f.type==='Clan'||f.type==='Family'){
   f.families=f.families||[];family=f.families.find(x=>x.members.length<6);
   if(!family&&f.families.length<5){family={id:uid(s,'family'),name:n.family||n.name.split(' ')[0]+' House',headId:id,members:[]};f.families.push(family)}
   if(family){family.members.push(id);n.familyName=family.name}
  }
  n.factionId=f.id;n.factionName=f.name;n.factionType=f.type;n.factionDoctrine=f.doctrine;n.memberOf=f.name;n.independentFactionId=f.id;n.independentFaction=f.name;
  n.factionRole=rankSet(f.type,index,next,!!family);n.rank=n.factionRole;
  if(!f.youngLeaderId){f.youngLeaderId=id;n.factionRole=f.type==='Sect'?'Young Sect Leader':f.type==='Clan'?'Young Clan Leader':f.type==='Cult'?'Young Cult Master':'Young Heir';n.rank=n.factionRole}
  else if(f.elders.length<2&&index>1){f.elders.push(id);n.factionRole=f.type==='Sect'?'Elder':f.type==='Cult'?'High Priest':f.type==='Family'?'Family Elder':'Clan Elder';n.rank=n.factionRole}
  if(!s.followers.includes(id))s.followers.push(id);
  return{ok:true,message:n.name+' joined '+f.name+' as '+n.factionRole}
 }
 function claimTile(s,habitatId,tileId){
  const z=init(s),h=[...z.cities,...z.villages].find(x=>x.id===habitatId),tile=h?.tiles.find(t=>t.id===tileId),f=s.faction;
  if(!h||!tile||!f)return{ok:false,reason:'Choose a habitat tile and found your faction first'};
  if(tile.controllerFactionId===f.id)return{ok:false,reason:'Your faction already controls this tile'};
  if((s.silver||0)<20)return{ok:false,reason:'Need 20 silver to claim this tile'};
  const prior=z.factions.find(x=>x.id===tile.controllerFactionId);if(prior)prior.tiles=prior.tiles.filter(id=>id!==tile.id);
  s.silver-=20;tile.controllerFactionId=f.id;tile.occupied=true;f.tiles=f.tiles||[];if(!f.tiles.includes(tile.id))f.tiles.push(tile.id);
  if(!h.factionIds.includes(f.id))h.factionIds.push(f.id);
  f.history.unshift('Claimed '+tile.district+' in '+h.name);return{ok:true,message:f.name+' took control of '+tile.district+' in '+h.name}
 }
 function createPlayerFaction(s,name,type){
  const z=init(s);if(!['Sect','Clan','Family','Cult'].includes(type))return{ok:false,reason:'Choose Sect, Clan, Family or Cult'};
  if(!name||!String(name).trim())return{ok:false,reason:'Faction needs a name'};
  if(s.silver<25)return{ok:false,reason:'Need 25 silver to establish your faction'};
  if(z.factions.some(f=>f.playerOwned))return{ok:false,reason:'You already have a founding faction'};
  s.silver-=25;const f=makeFaction(s,{id:'player-home',name:'Player Domain',index:999,x:s.x,z:s.z,radius:28},type,999,false);f.name=String(name).trim().slice(0,36);f.playerOwned=true;f.leaderId='player';f.treasury=0;f.inventory={silver:0,wood:0,herbs:0,stones:0,food:0,lowQiCore:0,midQiCore:0,highQiCore:0,manuals:[]};z.factions.push(f);s.faction=f;s.sect=f.name;s.factionType=type;return{ok:true,faction:f}
 }
 function deposit(s,key,amount){
  const f=s.faction;if(!f)return{ok:false,reason:'Found a faction first'};amount=Math.max(1,Math.floor(amount||1));if(!['silver','wood','herbs','stones','food','lowQiCore','midQiCore','highQiCore'].includes(key))return{ok:false,reason:'Unsupported resource'};if((s[key]||0)<amount)return{ok:false,reason:'Not enough '+key};s[key]-=amount;f.inventory[key]=(f.inventory[key]||0)+amount;return{ok:true,message:'Deposited '+amount+' '+key+' to faction inventory'}
 }
 function withdraw(s,key,amount){const f=s.faction;if(!f)return{ok:false,reason:'No faction inventory'};amount=Math.max(1,Math.floor(amount||1));if((f.inventory[key]||0)<amount)return{ok:false,reason:'Faction inventory does not have enough '+key};f.inventory[key]-=amount;s[key]=(s[key]||0)+amount;return{ok:true,message:'Withdrew '+amount+' '+key+' from faction inventory'}}
 function darkEligible(s){return ['Cult','Family'].includes(s.factionType)||['Cult','Family'].includes(s.faction?.type)}
 function harvestCore(s,n,source){
  init(s);if(!n||n.darkMotherCoreClaimed||C().living(n)||!darkEligible(s))return false;
  const pct=.5+Math.random()*.5,grade=(n.realm||0)>=7?'high':(n.realm||0)>=3?'mid':'low',amount=Math.max(1,Math.floor(((n.realm||0)+1)*pct));
  s.darkMother.inventory[grade]+=amount;s.darkMother.stolen+=amount;n.darkMotherCoreClaimed=true;n.darkMotherHarvest={grade,amount,percent:Math.round(pct*100)};
  if(source&&source.id&&s.followers.includes(source.id))s.darkMother.lastClaim={npc:source.id,target:n.id,amount};else s.darkMother.lastClaim={target:n.id,amount};
  const inv=s.faction?.inventory;if(inv){const key=grade+'QiCore';inv[key]=(inv[key]||0)+amount}
  return{grade,amount,percent:Math.round(pct*100),message:'Dark Mother harvest · '+amount+' '+grade+' Qi Core from '+n.name+' ('+Math.round(pct*100)+'% essence)'}
 }
 function giveCore(s,id,grade){
  const n=s.npcs.find(q=>q.id===id);if(!darkEligible(s))return{ok:false,reason:'Dark Mother essence belongs only to Cult or Family paths'};if(!n||!C().living(n))return{ok:false,reason:'Choose a living faction member'};
  const g=grade||'low';if(!['low','mid','high'].includes(g)||s.darkMother.inventory[g]<1)return{ok:false,reason:'No '+g+' Qi Core available'};s.darkMother.inventory[g]--;
  n.xp=(n.xp||0)+({low:28,mid:115,high:420}[g]);n.trainingXp=(n.trainingXp||0)+({low:18,mid:70,high:240}[g]);n.qi=Math.min(n.maxQi||100,(n.qi||0)+({low:20,mid:80,high:250}[g]));
  if(n.genesis){n.genesis.qi=Math.min(250,(n.genesis.qi||0)+({low:20,mid:80,high:250}[g]));n.genesis.memory.unshift('Received a '+g+' Qi Core from the Dark Mother')}
  if(root.MurimOrders?.advance)root.MurimOrders.advance(s,n);
  return{ok:true,message:'Granted '+g+' Qi Core to '+n.name+' · cultivation experience increased'}
 }
 function possess(s,n){
  if(!n||C().living(n)||n.possessed||!n.arrived)return{ok:false,reason:'Choose an available corpse'};
  const oldAura=s.aura||'#62e5ca';
  s.soulBase=s.soulBase||{maxHp:s.maxHp||100,maxQi:s.maxQi||100,strength:s.strength||10,agility:s.agility||10,willpower:s.willpower||10,realm:s.realm||0,stage:s.stage||0};
  s.baseRoots=s.baseRoots||[ROOTS[0],ROOTS[1]];const bodyRoot=n.roots?.[0]||ROOTS[(n.realm||0)%ROOTS.length];
  s.bodyRoot=bodyRoot;s.roots=Array.from(new Set([...s.baseRoots,bodyRoot]));
  const missing=(n.injury?.limbs||[]).length,bodyPower=(n.realm||0)*8+(n.stage||0)*2;
  s.bodyBuffs={maxHp:Math.round((n.maxHp||100)*.18)+bodyPower*2,strength:Math.round((n.strength||10)*.3),agility:Math.round((n.agility||8)*.25),willpower:Math.round((n.willpower||8)*.2)};
  s.bodyDebuffs={maxHp:Math.round(missing*7),agility:missing*3,strength:missing?Math.ceil(missing*.8):0,missingLimbs:(n.injury?.limbs||[]).slice()};
  s.maxHp=Math.max(40,(s.soulBase.maxHp||100)+s.bodyBuffs.maxHp-s.bodyDebuffs.maxHp);s.hp=Math.round(s.maxHp*.72);
  s.maxQi=Math.max(s.soulBase.maxQi||100,s.maxQi||100);s.qi=Math.min(s.maxQi,s.qi||s.maxQi);
  s.strength=(s.soulBase.strength||10)+s.bodyBuffs.strength-s.bodyDebuffs.strength;
  s.agility=Math.max(1,(s.soulBase.agility||10)+s.bodyBuffs.agility-s.bodyDebuffs.agility);
  s.willpower=(s.soulBase.willpower||10)+s.bodyBuffs.willpower;
  s.soul=false;s.deathSoul=false;s.possessedBodyId=n.id;s.vesselName=n.name;s.vesselRealm=n.realm||0;s.vesselAura=n.aura||oldAura;
  s.aura=s.vesselAura;s.auraOn=false;s.injury={bleed:0,limbs:s.bodyDebuffs.missingLimbs.slice(),down:false};
  n.possessed=true;n.soulBound=true;n.vesselClaimed=true;n.auraOn=false;n.auraActive=false;
  s.x=n.corpsePosition?.x??n.x;s.z=n.corpsePosition?.z??n.z;n.possessed=false; // body is now the player vessel, not a target corpse
  s.customizePending=!s.rootsChosen;
  if(root.MurimCore?.log)C().log(s,'The Demi-Dark Mother Champion claimed '+n.name+' as a vessel. Body root: '+bodyRoot+'.');
  return{ok:true,message:'Vessel claimed · '+n.name+' · inherited '+bodyRoot+' root · '+missing+' damaged limb(s)'}
 }
 /* Move the player's soul into a living undead follower. The body left behind rises as an undead follower, so swapping back is possible. */
 function takeover(s,n){
  if(!n||!C().living(n)||!n.infernalUndead||!(s.followers||[]).includes(n.id))return{ok:false,reason:'Choose one of your living undead followers'};
  if(n.region!==s.region||!n.arrived)return{ok:false,reason:'That follower is not in this region'};
  const old=s.soul?null:s.npcs.find(q=>q.id===s.possessedBodyId),at={x:s.x,z:s.z},oldHp=s.maxHp?s.hp/s.maxHp:1;
  const share=Math.max(.05,Math.min(1,n.hp/(n.maxHp||100))),q=s.infernal;
  const bound=!!(n.infernalBound||q?.boundIds?.includes(n.id));
  s.followers=s.followers.filter(id=>id!==n.id);
  if(q){q.boundIds=(q.boundIds||[]).filter(id=>id!==n.id);q.temporaryIds=(q.temporaryIds||[]).filter(id=>id!==n.id)}
  n.infernalUndead=false;n.infernalBound=false;n.infernalTemporary=false;n.hp=0;n.active=false;n.dead=s.day||1;n.corpsePosition={x:n.x,z:n.z};
  const r=possess(s,n);if(!r.ok)return r;
  s.deathSoul=false;s.hp=Math.max(1,Math.round(s.maxHp*share));
  if(old&&old.id!==n.id){
   old.vesselClaimed=false;old.soulBound=false;old.possessed=false;old.spawnCorpse=false;old.vanished=false;old.active=false;old.dead=old.dead||s.day||1;
   C().resurrect(s,old);
   old.hp=Math.max(1,Math.round((old.maxHp||100)*Math.max(.05,oldHp)));old.x=at.x;old.z=at.z;delete old.corpsePosition;old.region=s.region;old.arrived=true;
   old.infernalUndead=true;old.infernalBound=bound;old.infernalTemporary=!bound;old.infernalNoInfighting=true;old.hostile=false;old.loyalty=100;old.relationship=100;old.relation=Math.max(0,old.relation||0);
   old.genesis=old.genesis||{};old.genesis.goal='Serve the Infernal Cult';old.genesis.target=null;old.genesis.threat=0;old.genesis.dest=null;
   if(q){const list=bound?q.boundIds:q.temporaryIds;if(!list.includes(old.id))list.push(old.id)}
   s.followers.push(old.id);
  }
  return{ok:true,message:'You now wear '+n.name+(old?' · '+old.name+' rises as your follower':'')};
 }
 function playerDeath(s){
  if(s.deathSoul)return false;
  s.deathSoul=true;s.soulBase=s.soulBase||{maxHp:s.maxHp,maxQi:s.maxQi,strength:s.strength,agility:s.agility,willpower:s.willpower,realm:s.realm,stage:s.stage};
  const id=s.possessedBodyId,n=s.npcs.find(q=>q.id===id);
  if(n){n.possessed=false;n.vesselClaimed=false;n.active=false;n.dead=s.day||1;n.hp=0;n.corpsePosition={x:s.x,z:s.z};n.auraOn=false;n.auraActive=false;n.injury=n.injury||{limbs:[],bleed:0,down:false};n.genesis&&(n.genesis.goal='Deceased')}
  s.soul=true;s.aura=s.vesselAura||s.aura||'#62e5ca';s.auraOn=false;s.meditate=false;
  s.hp=Math.max(1,s.soulBase.maxHp||100);s.maxHp=s.soulBase.maxHp||100;s.qi=s.maxQi;
  s.bodyBuffs=null;s.bodyDebuffs=null;s.possessedBodyId=null;
  if(s.x===undefined)s.x=0;if(s.z===undefined)s.z=0;
  return true
 }
 function cook(s,recipe){
  const recipes={herbRice:{name:'Herbal Rice',cost:{rice:1,herbs:1},food:35,hp:8,qi:3},meatStew:{name:'Hearty Meat Stew',cost:{meat:1,mushroom:1,spice:1},food:65,hp:25,qi:8},fishSoup:{name:'River Fish Soup',cost:{fish:1,herbs:1},food:48,hp:15,qi:12}};
  const r=recipes[recipe];if(!r)return{ok:false,reason:'Unknown meal'};const bag=s.cooking?.ingredients||{};
  for(const [k,v] of Object.entries(r.cost))if((bag[k]||0)<v)return{ok:false,reason:'Need '+v+' '+k};
  for(const [k,v] of Object.entries(r.cost))bag[k]-=v;
  s.cooking.meals.push({id:'meal-'+Date.now(),name:r.name,food:r.food});s.food=(s.food||0)+r.food;s.hp=Math.min(s.maxHp,s.hp+r.hp);s.qi=Math.min(s.maxQi,s.qi+r.qi);
  return{ok:true,message:'Cooked '+r.name+' · +' +r.food+' food'}
 }
 function choosePlayerClass(s,value){if(!CLASSES.includes(value))return{ok:false,reason:'Unknown class'};if(s.class)return{ok:false,reason:'Class already chosen'};s.class=value;return{ok:true,message:'You became '+value}}
 function choosePlayerJob(s,value){if(!JOBS.includes(value))return{ok:false,reason:'Unknown job'};if(s.job)return{ok:false,reason:'Job already chosen'};s.job=value;return{ok:true,message:'You took the '+value+' job'}}
 function harvestIngredient(s,key,amount){const valid=['rice','meat','herbs','mushroom','fish','spice'];if(!valid.includes(key))return{ok:false,reason:'Unknown ingredient'};s.cooking=s.cooking||{ingredients:{},meals:[]};s.cooking.ingredients[key]=(s.cooking.ingredients[key]||0)+Math.max(1,Math.floor(amount||1));return{ok:true,message:'Collected '+key}}
 root.MurimCivilization={init,tick,build,capture,rescue,captives,trade,state:null,CITY_DEFS,VILLAGE_POINTS,FACTION_NAMES,CLASSES,JOBS,ROOTS,cityAt,setClass,setJob,createPlayerFaction,enroll,claimTile,deposit,withdraw,darkEligible,harvestCore,giveCore,possess,playerDeath,takeover,cook,harvestIngredient,choosePlayerClass,choosePlayerJob};
 const oldInit=root.MurimCivilization.init;
 root.MurimCivilization.init=function(s){const z=oldInit(s);root.MurimCivilization.state=z;return z};
})(typeof window==='undefined'?globalThis:window);
