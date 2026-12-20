/* Starland fauna: farm animals, wild species, simple readable AI, taming, harvest and grade-based beast keystones. */
(function(root){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const SPECIES={
  chicken:{name:'Chicken',kind:'farm',hp:18,speed:2.2,realm:0,meat:1,hide:0,price:5,size:.48,color:'#d7b88b'},
  pig:{name:'Pig',kind:'farm',hp:48,speed:2.5,realm:0,meat:3,hide:1,price:13,size:.75,color:'#b98279'},
  goat:{name:'Goat',kind:'farm',hp:38,speed:3.5,realm:0,meat:2,hide:1,price:12,size:.72,color:'#b9b5a5'},
  ox:{name:'Ox',kind:'farm',hp:115,speed:1.7,realm:0,meat:6,hide:3,price:34,size:1.15,color:'#655347'},
  horse:{name:'Horse',kind:'farm',hp:90,speed:6.2,realm:0,meat:4,hide:2,price:48,size:1.05,color:'#8a6142'},
  deer:{name:'Deer',kind:'wild',hp:42,speed:6.5,realm:0,meat:2,hide:2,price:18,size:.85,color:'#a7794f'},
  boar:{name:'Wild Boar',kind:'wild',hp:82,speed:4.1,realm:1,meat:4,hide:2,price:32,size:.85,color:'#554238'},
  wolf:{name:'Wolf',kind:'wild',hp:76,speed:6.8,realm:1,meat:3,hide:2,price:38,size:.78,color:'#777b78'},
  tiger:{name:'Spirit Tiger',kind:'beast',hp:180,speed:7.2,realm:3,meat:6,hide:4,price:110,size:1.2,color:'#bd7c37'},
  bear:{name:'Ironhide Bear',kind:'beast',hp:240,speed:4.6,realm:4,meat:8,hide:6,price:150,size:1.35,color:'#72533f'},
  fox:{name:'Jade Spirit Fox',kind:'beast',hp:130,speed:8.4,realm:6,meat:3,hide:3,price:220,size:.7,color:'#b85b49'}
 };
 const SPEC=Object.keys(SPECIES),farm=['chicken','pig','goat','ox','horse'],wild=['deer','boar','wolf','tiger','bear','fox'];const ISLES=[{x:248,z:90},{x:-248,z:-120}],isleAt=(x,z)=>ISLES.find(i=>Math.hypot(x-i.x,z-i.z)<43)||(x>322&&x<598&&z>-8&&z<248)?true:false;
 function rand(seed,i,j=0){let x=Math.sin((seed||1)*91.7+i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)}
 function init(s){
  const f=s.fauna||(s.fauna={version:1,animals:[],seq:0,resources:{meat:0,hide:0,lowKeystone:0,midKeystone:0,highKeystone:0},market:{meat:4,hide:6,lowKeystone:18,midKeystone:95,highKeystone:480},caught:[],clock:0});
  f.animals=f.animals||[];f.resources=f.resources||{};f.market=f.market||{};for(const g of ['low','mid','high']){const legacy=g+'Keystone',modern=g+'QiStone';if(f.resources[modern]===undefined||(f.resources[modern]===0&&(f.resources[legacy]||0)>0))f.resources[modern]=f.resources[legacy]||0;delete f.resources[legacy];if(f.market[modern]===undefined||(f.market[modern]===0&&(f.market[legacy]||0)>0))f.market[modern]=f.market[legacy]||0;delete f.market[legacy]}for(const [k,v] of Object.entries({meat:0,hide:0,lowQiStone:0,midQiStone:0,highQiStone:0}))if(f.resources[k]===undefined)f.resources[k]=v;for(const [k,v] of Object.entries({meat:4,hide:6,lowQiStone:18,midQiStone:95,highQiStone:480}))if(f.market[k]===undefined)f.market[k]=v;
  if(!f.seeded){
   const centers=root.MurimSociety?.centers||[[0,0],[-85,-65],[80,-70],[-75,85],[85,85]];
   for(let v=0;v<5;v++){const [cx,cz]=centers[v];for(let j=0;j<(v===0?3:2);j++){const sp=farm[(v*2+j)%farm.length],a=SPECIES[sp],ang=(v*5+j)*2.4,r=10+j*3;f.animals.push(make(f,sp,cx+Math.cos(ang)*r,cz+Math.sin(ang)*r,false,v))}}
   for(let i=0;i<26;i++){const ang=rand(s.seed,i)*Math.PI*2,r=42+rand(s.seed,i,1)*112,sp=i<10?'deer':i<16?'boar':i<21?'wolf':i<24?'tiger':i===24?'bear':'fox',a=SPECIES[sp],rank=sp==='fox'?6:sp==='bear'?4:sp==='tiger'?3+(i%2):a.realm;f.animals.push(make(f,sp,Math.cos(ang)*r,Math.sin(ang)*r,true,-1,rank))}for(const [i,p] of ISLES.entries()){const set=i===0?['deer','tiger','fox']:['boar','bear','fox'];set.forEach((sp,j)=>{const ang=j*2.1,r=8+j*8,a=SPECIES[sp],rank=sp==='fox'?6:sp==='bear'?4:a.realm;f.animals.push(make(f,sp,p.x+Math.cos(ang)*r,p.z+Math.sin(ang)*r,true,-1,rank))})}
   f.seeded=true
  }
  return f
 }
 function make(f,sp,x,z,isWild,home,realm){
  const a=SPECIES[sp],lv=realm??a.realm;return{id:'fauna-'+(++f.seq),species:sp,name:a.name,wild:!!isWild,beast:a.kind==='beast',farm:a.kind==='farm',homeSite:home,realm:lv,hp:Math.round(a.hp*(1+lv*.22)),maxHp:Math.round(a.hp*(1+lv*.22)),speed:a.speed*(1+lv*.035),x,z,homeX:x,homeZ:z,stamina:100,maxStamina:100,state:'graze',tamed:false,caught:false,dead:false,respawn:0,thinkAt:0,attackAt:0,loot:{meat:a.meat,hide:a.hide},color:a.color,size:a.size}}
 function living(a){return !a.dead&&!a.caught&&a.hp>0}
 function nearest(s){return init(s).animals.filter(living).map(a=>({a,d:dist(s,a)})).filter(v=>v.d<8).sort((a,b)=>a.d-b.d)[0]?.a||null}
 function grade(a){if(a.realm<=2)return'low';if(a.realm<=5)return'mid';return'high'}
 function move(a,p,dt,speed){let d=dist(a,p);if(d<.2)return false;const k=Math.min(d,speed*dt)/d;a.x+=(p.x-a.x)*k;a.z+=(p.z-a.z)*k;return true}
 function tick(s,dt){
  const f=init(s);f.clock+=dt;
  for(const a of f.animals){
   if(a.dead){a.respawn-=dt;if(a.respawn<=0){a.dead=false;a.hp=a.maxHp;a.stamina=100;a.x=a.homeX;a.z=a.homeZ;a.state='graze';a.target=null}continue}
   if(a.caught)continue;
   a.stamina=clamp(a.stamina+(a.state==='graze'?8:3)*dt,0,100);a.thinkAt-=dt;a.attackAt=Math.max(0,a.attackAt-dt);
   if(a.thinkAt<=0){a.thinkAt=.35+rand(s.seed,Number(String(a.id).replace(/\D/g,'')),Math.floor(f.clock))*1.2;
    const near=dist(a,s),pred=f.animals.filter(q=>living(q)&&q!==a&&(q.species==='wolf'||q.species==='tiger'||q.species==='bear')&&dist(a,q)<15).sort((x,y)=>dist(a,x)-dist(a,y))[0],prey=f.animals.filter(q=>living(q)&&q!==a&&(q.species==='deer'||q.species==='boar'||q.farm)&&dist(a,q)<13).sort((x,y)=>dist(a,x)-dist(a,y))[0];
    if((a.species==='wolf'||a.species==='tiger'||a.species==='bear')&&prey){a.state='hunt';a.target=prey.id}else if((a.species==='tiger'||a.species==='bear')&&near<15){a.state='hunt';a.target='player'}else if(a.species==='boar'&&near<7){a.state='hunt';a.target='player'}else if(pred&&a.species!=='wolf'&&a.species!=='tiger'&&a.species!=='bear'){a.state='flee';a.target=pred.id}else if(a.wild&&near<11){a.state='flee';a.target='player'}else if(a.beast&&near<20&&s.hp<s.maxHp*.75&&a.species!=='fox'){a.state='hunt';a.target='player'}else{a.state=dist(a,{x:a.homeX,z:a.homeZ})>16?'return':'graze';a.target=null}
   }
   if(a.state==='flee'||a.state==='hunt'){
    let p,q=null;if(a.target==='player')p=a.state==='flee'?{x:a.x+(a.x-s.x)*2,z:a.z+(a.z-s.z)*2}:s;
    else{q=f.animals.find(q=>q.id===a.target);p=q||{x:a.homeX,z:a.homeZ}}
    if(a.state==='hunt'&&a.target==='player'&&dist(a,s)<2.4){if(a.attackAt<=0){a.attackAt=1.7;s.hp=Math.max(1,s.hp-(4+a.realm*2));s.combatEvent='Struck by '+a.name}}
    else if(a.state==='hunt'&&q&&living(q)&&dist(a,q)<2.4){if(a.attackAt<=0){a.attackAt=1.5;q.hp=Math.max(0,q.hp-(5+a.realm*3));if(q.hp<=0){q.dead=true;q.respawn=q.farm?100:180;f.resources.meat+=q.loot.meat;f.resources.hide+=q.loot.hide}}}
    else move(a,p,dt,a.speed*(a.state==='flee'?1.12:1));
    a.stamina=Math.max(0,a.stamina-5*dt);
   }else if(a.state==='return')move(a,{x:a.homeX,z:a.homeZ},dt,a.speed*.7);
   else{const ang=f.clock*.13+Number(String(a.id).replace(/\D/g,''));move(a,{x:a.homeX+Math.cos(ang)*5,z:a.homeZ+Math.sin(ang)*5},dt,a.speed*.18)}
   if(!a.farm&&!isleAt(a.x,a.z)){const r=Math.hypot(a.x,a.z);if(r>169){a.x*=168/r;a.z*=168/r}}
  }
 }
 function inspect(a){const g=grade(a),kind=a.beast?'Wild beast':a.farm?'Farm animal':'Wild animal';return{kind,name:a.name,health:Math.ceil(a.hp)+' / '+a.maxHp,speed:a.speed.toFixed(1),realm:(root.MurimCore?.realms?.[a.realm]||'Third Rate'),qiStone:a.beast?g.toUpperCase()+' grade':'None',state:a.state}}
 function catchAnimal(s,id){const f=init(s),a=f.animals.find(a=>a.id===id);if(!a||!living(a)||dist(s,a)>6)return{ok:false,reason:'Move closer to the animal'};if(a.beast&&a.hp>a.maxHp*.6&&a.stamina>35)return{ok:false,reason:'Subdue the wild beast before attempting capture'};if(!a.beast&&!a.farm&&a.stamina>55)return{ok:false,reason:'Wear the animal down or approach while it rests'};if(!a.farm){if((s.herbs||0)<1&&(s.silver||0)<3)return{ok:false,reason:'Need 1 herb or 3 silver to calm the animal'};if((s.herbs||0)>0)s.herbs--;else s.silver-=3;}a.caught=true;a.tamed=true;f.caught.push({species:a.species,name:a.name,realm:a.realm,beast:a.beast,homeSite:a.homeSite});return{ok:true,message:a.name+' captured and added to your animal roster'}}
 function hit(s,range,damage){const f=init(s),a=f.animals.filter(living).filter(a=>dist(s,a)<=Math.max(4,range||0)+1).sort((x,y)=>dist(s,x)-dist(s,y))[0];if(!a)return null;a.hp=Math.max(0,a.hp-damage);a.state='flee';a.target='player';a.thinkAt=0;if(a.hp>0)return{hit:true,animal:a,damage,hp:a.hp};a.dead=true;a.respawn=a.farm?100:a.beast?360:180;const r=a.loot;f.resources.meat+=r.meat;f.resources.hide+=r.hide;let key=null;if(a.beast){const g=grade(a),chance=g==='low'?.48:g==='mid'?.3:.035;if(rand(s.seed,Number(String(a.id).replace(/\D/g,'')),Math.floor(f.clock*10))<chance){key=g+'QiStone';f.resources[key]++}}
 return{hit:true,killed:true,animal:a,loot:{meat:r.meat,hide:r.hide,qiStone:key}}}
 function sell(s,d){const f=init(s),r=f.resources,total=Object.entries(r).reduce((v,[k,n])=>v+n*(f.market[k]||0),0);if(!total)return{ok:false,reason:'No animal goods to sell'};const meat=r.meat||0;s.silver+=total;if(d?.villages?.length){const centers=root.MurimSociety?.centers||[[0,0],[-85,-65],[80,-70],[-75,85],[85,85]],site=centers.map((p,i)=>({i,d:Math.hypot(s.x-p[0],s.z-p[1])})).sort((x,y)=>x.d-y.d)[0].i,v=d.villages[site];if(v){v.food=(v.food||0)+meat;v.silver=(v.silver||0)+Math.round(total*.08);v.price=clamp(8-v.food/15,2,15)}}for(const k of Object.keys(r))r[k]=0;return{ok:true,silver:total,message:'Sold animal goods for '+total+' silver · supplied '+meat+' food to the island economy'}}
 function roster(s){return init(s).caught}
 root.MurimFauna={species:SPECIES,init,tick,nearest,inspect,catchAnimal,hit,sell,roster,grade};
})(typeof window==='undefined'?globalThis:window);
