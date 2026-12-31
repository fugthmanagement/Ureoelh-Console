// Maverick City immersion pass: animated doors, staffed named interiors, interaction repair, and mod effects.
import * as T from './vendor/three.module.js';
import {PHONE_MODELS} from './city-device-core.js?v=316';
import {G,PLACES,rooms,say,panel,save} from './city3d.js?v=316';
import {registerLandmark,enterLandmark,exitLandmark,insideLandmark,pointIn} from './city-landmarks.js?v=316';
import {fitCityProp} from './city-models.js?v=316';
import {authorHospital} from './city-hospital.js?v=316';
import {installStoreRooms} from './city-store-rooms.js?v=316';
import {authorCountyProperty} from './city-county-property.js?v=316';
import {installRuralServices} from './city-rural-services.js?v=316';
import {authorStation} from './city-station.js?v=316';
const S=()=>G.s,box=new T.BoxGeometry(1,1,1),mats=new Map();
const material=(c,emissive=false)=>{const k=c+emissive;if(!mats.has(k))mats.set(k,emissive?new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.7,roughness:.45}):new T.MeshStandardMaterial({color:c,roughness:.72}));return mats.get(k)};
const mesh=(g,c,x,y,z,sx,sy,sz,glow=false)=>{const m=new T.Mesh(box,material(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
// Tiled floor with genuine visual depth, reused across named interiors.
const tile=(base,line)=>{const c=document.createElement('canvas');c.width=c.height=128;const a=c.getContext('2d');a.fillStyle=base;a.fillRect(0,0,128,128);for(let y=0;y<128;y+=32)for(let x=0;x<128;x+=32){const k=(x+y)/32;a.fillStyle=k%2?'#ffffff08':'#00000008';a.fillRect(x,y,31,31)}a.strokeStyle=line;a.lineWidth=1;for(let i=0;i<128;i+=32){a.beginPath();a.moveTo(i,0);a.lineTo(i,128);a.moveTo(0,i);a.lineTo(128,i);a.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4);t.colorSpace=T.SRGBColorSpace;return t};
const floorTexture=tile('#77818a','#525f6b');
const doorMap=new Map(),namedRooms=new Map(),returnStack=[];
function makeDoor(id,p,color='#9b6944'){
 const d=p.door,g=new T.Group(),b=p.parts?p:G.buildings.find(b=>b.id===id||p.shellParts?.some(q=>b.parts?.includes(q)));
 const frontage=b?b.z+b.d/2+.18:id==='chop'?d.z:d.z-1.08;
 g.position.set(d.x-1,0,frontage);
 mesh(g,'#293541',-.065,1.33,0,.13,2.66,.16);mesh(g,'#293541',2.065,1.33,0,.13,2.66,.16);mesh(g,'#293541',1,2.61,0,2.26,.13,.16);
 const hinge=new T.Group();hinge.position.set(.08,0,.14);g.add(hinge);mesh(hinge,color,.92,1.22,0,1.82,2.42,.14);mesh(hinge,'#d7b46a',1.65,1.2,.1,.09,.09,.08);
 (G.chunkAt?.(d.x,frontage)||G.scene).add(g);g.userData.hinge=hinge;doorMap.set(id,g);if(b?.entryMesh)b.entryMesh.visible=false;if(b?.mesh)b.mesh.attach(g);return g
}
const styles={phone:{c:'#168cc4',sign:'S.A.E. ELECTRONICS',wall:'#153e59'},guns:{c:'#87916a',sign:'AMMO & SUPPLY',wall:'#384435'},hospital:{c:'#f0f3f6',sign:'GENERAL HOSPITAL',wall:'#a8c4d5'},court:{c:'#b8a88d',sign:'COMMUNITY COURT',wall:'#665b4c'},diner:{c:'#db8c36',sign:'BURGER STOP',wall:'#713c2c'},dice:{c:'#b58a34',sign:'DICE ALLEY',wall:'#4b3420'},cards:{c:'#9c77c9',sign:'CARD ROOM',wall:'#3a294e'},prison:{c:'#89939b',sign:'COUNTY LOCKUP',wall:'#424b57'},chop:{c:'#a2aa59',sign:'CHOP SHOP',wall:'#424a2c'}};
for(const [id,p] of Object.entries(PLACES)){if(!p.door||id==='court')continue;makeDoor(id,p,styles[id]?.c||p.c||'#9b6944')}
function fixture(room,kind,x,z,w,h,d,color='#66584b',angle=0){
 const primitive=mesh(room.g,color,x,h/2,z,w,h,d);
 if(kind)fitCityProp(kind,room.g,{position:[x,0,z],size:[w,h,d],yaw:angle,hide:[primitive]});
 room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2});return primitive
}
function placard(room,text,x,z){
 const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#162338';ctx.fillRect(0,0,256,64);ctx.font='bold 30px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,32);
 const m=new T.Mesh(new T.PlaneGeometry(4,.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(x,3.1,z);room.g.add(m);
}
function openFlagship(focus=null){const shop=G.businessDirectory?.byId?.get('flagship-sae')||{id:'flagship-sae',businessType:'electronics',name:'S.A.E. Electronics',brandId:'sae'},live=G.venueLife?.clerk?.(shop.id),clerk=live?{id:live.rid,rid:live.rid,clerk:true,shop:'sae',name:live.name}:{id:'sae-clerk-main',clerk:true,shop:'sae',name:'S.A.E. salesperson'};
 return G.devices?.openShop?.({title:shop.name,shop,focus,info:'Flagship showroom · Phones, laptops, desktops and accessories.',clerk,afterPurchase:(price,result)=>G.events?.emit('business-sale',{businessId:shop.id,ownerId:shop.ownerId,brandId:'sae',sector:'technology',amount:price,item:result?.item?.name}),extra:[['Save public shop contact',()=>{G.contactsBook?.remember({id:'shop:'+shop.id,name:shop.name,source:'shop',place:shop.name,channel:'business'});say('Shop saved in Contacts.');openFlagship(focus)}]]})}
function makeRoom(id,index){const p=PLACES[id],x=id==='station'?2980:2400+index*48,w=id==='station'?14:id==='courthouse'?24:id==='cards'?13:id==='hospital'?11:id==='phone'?15:9,d=id==='station'?12:id==='courthouse'?15:id==='cards'?12:id==='phone'?13:8,g=new T.Group();g.position.set(x,0,0);G.scene.add(g);const room={id:'named-'+id,kind:id==='cards'?'casino':id,x,z:0,w,d,solids:[],spots:[],g};rooms.push(room);namedRooms.set(id,room);
 const floor=mesh(g,styles[id]?.wall||'#29394d',0,0,0,w*2,.12,d*2);floor.material=floor.material.clone();floor.material.map=floorTexture;
 const light=new T.PointLight('#f3e9d0',38,23,1.35);g.add(new T.AmbientLight('#fff5e0',.52));light.position.set(0,3.7,-1);g.add(light);
 for(const dz of [-d*.52,d*.52])mesh(g,'#dde4de',0,3.83,dz,w*.62,.16,.35,true);
 for(const [px,pz,sx,sz] of [[0,-d,w*2,.35],[-w,0,.35,d*2],[w,0,.35,d*2],[-w/2-.8,d,w-1.6,.35],[w/2+.8,d,w-1.6,.35]]){mesh(g,id==='guns'?'#58615f':id==='phone'?'#56778a':id==='diner'?'#a26454':id==='hospital'?'#b7c4c7':'#26384e',px,2,pz,sx,4,sz);room.solids.push({x:x+px,z:pz,w:sx/2,d:sz/2})}
 mesh(g,'#1c2637',0,.08,d-1,2.2,.06,.12);mesh(g,'#39e8ff',0,1.1,d-.12,1.6,2,.12,true);
 const talk=(label,run)=>room.spots.push({x:x,z:-2.4,label,run});
 if(id==='courthouse'){
  const lobby={x,z:9},courtrooms=[];
  fixture(room,'furniture/work-table-06',0,5,5,1.15,1.4,'#745237');
  for(const dx of [-19,19])fixture(room,'furniture/couch-08',dx,10,5,1.3,1.4);
  for(const [i,dx] of [-16,0,16].entries()){
   const letter=['A','B','C'][i];courtrooms.push({id:letter,x:x+dx,z:-6});
   placard(room,'COURTROOM '+letter,dx,-.95);
   fixture(room,'furniture/work-table-06',dx,-12,7,1.7,2,'#6d4328');
   fixture(room,'furniture/chair-17',dx,-13.7,1.3,1.9,1.4);
   for(const off of [-3,3])for(const row of [-3,-6,-9])fixture(room,'furniture/chair-17',dx+off,row,1.15,1.2,1.25,'#7c6c58');
   for(const side of [-1,1]){const xx=dx+side*7.7;if(Math.abs(xx)>23)continue;fixture(room,null,xx,-7,.3,4,14,'#a5a398')}
  }
  G.courthouse={room,lobby,rooms:courtrooms,enter:()=>enterPlace('courthouse')};
  room.spots.push({x,z:7,label:'Court clerk',run:()=>panel('Justice Center','Check the phone citations for your docket and walk to the assigned courtroom.',[['Show courtrooms',()=>say('Courtrooms A, B and C are down the main corridor.')]])});
 }else if(id==='phone'){
  // Walkable original flagship showroom: distinct open product islands,
  // front accessories, rear checkout and existing staff-only stock partition.
  const shop=(focus=null)=>openFlagship(focus);
  const table=(xx,zz,ww=5.2,dd=1.7)=>fixture(room,'furniture/work-table-06',xx,zz,ww,1.12,dd,'#c2d0d7');
  const screen=(xx,zz,color='#4c8fd8')=>{const before=new Set(g.children);mesh(g,'#313944',xx,1.17,zz,.58,.08,.40);mesh(g,'#232b33',xx,1.48,zz,.10,.58,.10);mesh(g,'#1f2932',xx,1.76,zz-.06,.92,.55,.10);mesh(g,color,xx,1.76,zz+.004,.80,.43,.025,true);mesh(g,'#46515c',xx,1.17,zz+.44,.72,.08,.26);return g.children.filter(m=>!before.has(m));};
  const laptop=(xx,zz,color)=>{mesh(g,'#3a4551',xx,1.17,zz,.83,.08,.53);mesh(g,'#697582',xx,1.22,zz+.02,.74,.025,.44);for(let k=0;k<4;k++)mesh(g,'#303a45',xx,1.24,zz-.13+k*.065,.60,.014,.035);const lid=mesh(g,'#232b37',xx,1.48,zz-.28,.83,.52,.055);lid.rotation.x=-.18;const display=mesh(g,color,xx,1.49,zz-.24,.72,.43,.012,true);display.rotation.x=-.18;};
  const handset=(xx,zz,m)=>{mesh(g,'#6a7f8d',xx,1.17,zz,.45,.10,.40);mesh(g,'#18232c',xx,1.43,zz-.06,.34,.50,.07);mesh(g,m.color,xx,1.44,zz-.014,.275,.43,.015,true);for(let row=0;row<2;row++)for(let col=0;col<2;col++)mesh(g,'#d9ecf8',xx+(col-.5)*.105,1.39+row*.15,zz+.002,.075,.08,.009)};
  const browse=(xx,zz,label,key)=>room.spots.push({x:x+xx,z:zz,label,run:()=>shop(key)});
  for(const [i,xx] of [-8,8].entries()){
   table(xx,3.2,6,1.9);for(const [j,m] of Object.values(PHONE_MODELS).entries()){const dx=xx+(j-1)*1.65;handset(dx,3.2,m);browse(dx,4.7,'Browse '+m.brand+' '+m.model+(i?' · demo':' showroom'),m.id)}
   table(xx,-3.6,6.5,2);for(const [j,color] of ['#558ebd','#7dabdc','#9aabeb'].entries()){const dx=xx+(j-1)*1.7;if(i===0){laptop(dx,-3.6,color);browse(dx,-2.0,'Browse laptops','laptop')}else{const fallback=screen(dx,-3.6,color);mesh(g,'#222d37',dx-.60,1.43,-3.8,.23,.58,.42);fitCityProp('furniture/computer-01',g,{position:[dx,1.12,-3.6],size:[.92,.82,.70],hide:fallback});browse(dx,-2.0,'Browse desktop computers','computer')}}
  }
  for(const side of [-1,1]){const xx=side*11.5;table(xx,8.3,3.8,1.5);for(let j=0;j<3;j++){const dx=xx+(j-1)*.85;mesh(g,side===-1?'#2f4859':'#5c7d93',dx,1.31,8.3,.50,.36,.30);mesh(g,'#e3edf0',dx,1.32,8.47,.40,.14,.02)}browse(xx,9.65,side===-1?'Browse headphones and earbuds':'Browse power banks and chargers',side===-1?'headphones':'power-bank')}
  fixture(room,'furniture/work-table-06',0,-8.2,7.5,1.2,1.55,'#536c7b');for(const dx of [-2.3,2.3]){mesh(g,'#263743',dx,1.44,-8.2,.74,.43,.42);mesh(g,'#81d8b4',dx,1.5,-7.965,.58,.23,.025,true)}
  for(const dx of [-11,11])fixture(room,'furniture/closet-01',dx,-12,4,2.5,1.25,'#a4bac4');
  for(const [text,xx,zz] of [['PHONES',-8,1.3],['DEMO PHONES',8,1.3],['LAPTOPS',-8,-5.4],['DESKTOPS',8,-5.4],['CHECKOUT',0,-9.8],['ACCESSORIES',0,10.5]])placard(room,text,xx,zz);
  room.showroom={type:'electronics',zones:['phones','demo-phones','laptops','desktops','accessories','checkout'],tables:7};
 }else if(id==='guns'){
  fixture(room,null,0,-4.2,6,1.15,1.35,'#33404a');
  const displayGlass=new T.MeshStandardMaterial({color:'#9cbdc8',transparent:true,opacity:.18,roughness:.1,metalness:.15,depthWrite:false});
  for(const dx of [-5.8,5.8]){fixture(room,null,dx,-1.8,1.28,1.2,3.8,'#404a52');const glass=mesh(g,'#abbbc3',dx,1.39,-1.8,1.3,.35,3.8);glass.material=displayGlass;for(let i=0;i<2;i++){const p=new T.Group();p.position.y=1.17;g.add(p);fitCityProp(dx<0?['guns/pistol','guns/revolver-2'][i]:['guns/submachine-gun-2','guns/submachine-gun'][i],p,{position:[dx,0,-2.8+i*1.7],size:[.72,.20,.76],yaw:Math.PI*.5})}}
  // Existing game asset pack, displayed behind a counter and inside lit locked cases.
  for(const [i,id] of ['guns/pistol','guns/revolver-2','guns/submachine-gun-2','guns/submachine-gun','guns/shotgun','guns/assault-rifle'].entries()){
   const lx=-5.65+(i%3)*2.8,lz=-6.9,ly=i<3?2.4:1.38;
   const shelf=mesh(g,'#55636b',lx,ly-.2,lz,2.45,.12,.8);const prop=new T.Group();prop.position.y=ly-.04;g.add(prop);
   const fake=mesh(prop,'#32383b',lx,.15,lz,1.3,.26,.26);fitCityProp(id,prop,{position:[lx,0,lz],size:[i<2?.9:i<4?1.6:2.2,.27,.29],hide:[fake]})
  }
  placard(room,'AMMO & SUPPLY',0,-7.6);placard(room,'PRACTICE RANGE  →',6.0,-7.6);
  mesh(g,'#172225',6.2,1.45,-d+.25,1.8,2.8,.18);mesh(g,'#d4ab6c',6.9,1.3,-d+.38,.1,.13,.09);
  room.spots.push({x:x+6.2,z:-5.5,label:'Open practice range',run:()=>panel('Practice range','$5 per session. 20 practice rounds. Drag the camera to aim and use Shoot. Auto aim is disabled in this room.',[['Enter range — $5',()=>G.range?.open()]] )});
 }else if(id==='prison'){
  authorCountyProperty(room,{mesh,fixture,placard});
 }else if(id==='station'){
  authorStation(room,{mesh,fixture,placard});
 }else if(id==='hospital'){
  authorHospital(room,{mesh,fixture,placard});
 }else if(id==='diner'){
  fixture(room,'furniture/kitchen-d-01',0,-5,6,1.25,1.3,'#b88949');const branch=G.businessDirectory?.locations?.find(q=>q.placeId==='diner');G.cityFixtures?.registerObject({id:'diner:meal-counter',type:'food-counter',parent:room.g,position:[0,.6,-3.15],metadata:{roomId:room.id,businessId:branch?.id||'flagship-burger',businessName:'Burger Stop',price:12},actions:{meal:{label:'Meal — $12 (+35 health)',kind:'meal',role:'human',duration:3.4}}});
  for(const dx of [-5.4,5.4]){fixture(room,'furniture/kitchen-table-09',dx,1,2.6,1.2,1.8);fixture(room,'furniture/chair-17',dx,3,1,1.1,1);fixture(room,'furniture/chair-17',dx,-1,1,1.1,1)}
 }else if(id==='cards'||id==='dice'){
  for(const dx of [-w+1.6,w-1.6])for(const dz of [-d+3,d-3])fixture(room,'furniture/couch-08',dx,dz,2.4,1.3,2.5,'#754125')
  placard(room,id==='cards'?'MAVERICK CASINO':'DICE LOUNGE',0,-d+.4)
 }else if(id==='chop'){
  for(const dx of [-6,6])fixture(room,'city/box',dx,-4,4,1.8,2,'#545950');
  fixture(room,'furniture/work-table-06',0,-4.7,5,1.2,1.4)
 }else{fixture(room,'furniture/work-table-06',0,-4.7,5,1.2,1.4);for(const dx of [-6,6])fixture(room,'furniture/chair-17',dx,1,1.3,1.25,1.3)}
 if(id==='phone')room.spots.push({x,z:-6.6,label:'Talk to S.A.E. technician',run:()=>openFlagship()})
 else if(id==='guns')talk('Talk to ammo clerk',()=>{if(G.weaponShop)G.weaponShop();else say('Ammo & Supply is not ready yet. Try again.')})
 else if(id==='hospital'){room.spots.push({x:x-5.7,z:5,label:'Talk to hospital reception',run:()=>panel('General Hospital','Triage and serious injury wards. Medical services are available.',[['Treatment — $25',()=>{if(S().cash<25)return say('You need $25.');S().cash-=25;S().hp=100;G.injury?.clear?.(G.hero);save();say('You are patched up.')}],['Ward directory',()=>G.hospitalWard.directory()]])});}
 else if(id==='courthouse')talk('Talk to court clerk',()=>panel('Community Court','The clerk can help with city paperwork.',[['Review citations',()=>G.hustle?.citations?.()||say('No citation desk is available.')],['Ask about day work',()=>say('Clerk: Check the job board and come back tomorrow.')]]));
 else if(id==='diner')talk('Talk to the cashier',()=>panel('Burger Stop','A hot meal and a minute off the street.',[['Meal — $12 (+35 health)',()=>{if(!G.cityFixtures?.request(G.hero,'diner:meal-counter','meal'))say('Move closer to the available meal counter or check your game cash.')}]]));
 else if(id==='dice')talk('Talk to the host',()=>G.dice?.()||panel('Dice Alley','The table is open.',[['Play dice',()=>say('The next table round is opening soon.')]]));
 else if(id==='cards')talk('Talk to the dealer',()=>G.poker?.()||panel('Card Room','The dealer is ready.',[['Play cards',()=>say('The next card round is opening soon.')]]));
 else if(id==='chop')talk('Talk to the mechanic',()=>panel('Chop Shop','Repairs and vehicle services.',[['Repair your car — $40',()=>{if(!G.car)return say('Bring your vehicle inside the service bay.');if(S().cash<40)return say('You need $40.');S().cash-=40;G.car.hp=100;save();say('Vehicle repaired.')}]]));
 else if(id==='prison')room.spots.push({x:x-2,z:3.18,label:'Talk to the property officer',run:()=>panel('County Lockup · Property return','The property desk handles release paperwork and personal belongings.',[['Ask about visiting hours',()=>say('Visiting hours are posted at the front desk.')],['Ask about personal belongings',()=>say('Release belongings are collected from the numbered return trays.')]])});
 room.spots.push({x,z:d-1.1,label:'Exit building',run:()=>exitRoom(id)});
 // The authored S.A.E. display handsets and checkout spots remain unchanged.
 // Its existing rear closets become a separate staff space, not a mission route.
 if(id==='phone'||id==='guns'){const stock=G.cityStoreRooms.plan({id:room.id,kind:id==='phone'?'electronics':'guns',seed:'showroom-v1',w,d,width:id==='phone'?30:22,depth:id==='phone'?26:16,named:true});if(stock)installStoreRooms(room,stock,{authored:true,stockProps:false})}
 return room}
const namedIds=['phone','guns','hospital','diner','dice','cards','prison','chop','courthouse','station'];namedIds.forEach((id,i)=>registerLandmark(id,makeRoom(id,i),{place:PLACES[id],afterEnter:()=>say(PLACES[id]?.name+' · inside',2)}));
// Separate room, not an overlay. The player looks through the scene camera at
// animated target geometry. Targets use visual bullseye disks with hit-test faces.
function makeRange(){
 const x=2840,w=9,d=14,g=new T.Group();g.position.set(x,0,0);G.scene.add(g);
 const r={id:'practice-range',kind:'range',x,z:0,w,d,g,solids:[],spots:[],targets:[]};rooms.push(r);namedRooms.set('range',r);G.rangeRoom=r;
 const floor=mesh(g,'#59616f',0,0,0,w*2,.12,d*2);floor.material=floor.material.clone();floor.material.map=tile('#8a8c83','#61675f');
 for(const [px,pz,sx,sz] of [[0,-d,w*2,.4],[-w,0,.4,d*2],[w,0,.4,d*2],[0,d,w*2,.4]]){mesh(g,'#475362',px,2.4,pz,sx,4.8,sz);r.solids.push({x:x+px,z:pz,w:sx/2,d:sz/2})}
 for(const side of [-1,1])for(let i=0;i<6;i++){const z=-11+i*4;mesh(g,'#2c3b48',side*(w-.28),2.5,z,.25,3.6,3.45);mesh(g,'#1c252f',side*(w-.14),.17,z,.19,.3,3.45)}
 for(let z=-10;z<12;z+=6)mesh(g,'#eaf2e7',0,4,z,10,.15,.4,true);
 const bright=new T.PointLight('#e0e9ff',38,34,1.4);bright.position.set(0,4.1,-2);g.add(bright,new T.AmbientLight('#e7edf3',.48));
 // Keep the firing line physical: each station has a waist-high bench; targets
 // remain on the opposite side and can't be approached to tap them.
 mesh(g,'#354452',0,.47,3.65,w*2-.7,.90,.36);mesh(g,'#78848b',0,.94,3.65,w*2-.7,.13,.74);
 r.solids.push({x,z:3.65,w:w-.35,d:.39});
 for(const lane of [-1,0,1]){mesh(g,'#d3b269',lane*5, .09,6,3.7,.035,.16);mesh(g,'#7a8997',lane*5,.05,-10,4,.08,.22);
  const t=new T.Group();t.position.set(lane*3.3,0,-10);g.add(t);r.targets.push(t);mesh(t,'#737c82',0,.66,0,.10,1.32,.14);mesh(t,'#26313a',0,1.72,-.09,1.48,1.62,.12);
  for(const [rad,col,z] of [[.69,'#e0dac8',.05],[.50,'#15283b',.062],[.32,'#e7ddcb',.074],[.16,'#b53238',.085]]){const f=new T.Mesh(new T.CircleGeometry(rad,32),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));f.position.set(0,1.72,z);f.userData.practiceFace=true;t.add(f)}}
 placard(r,'MANUAL PRACTICE · 3 LANES',0,-13.75);r.spots.push({x,z:10.8,label:'Leave range',run:()=>G.range?.finish()});return r
}
makeRange();
// Reserve an existing named resident as the physical clerk during a visit; never create
// an anonymous duplicate or leave a resident permanently stranded inside an unloaded room.
let duty=null;
function releaseDuty(){if(!duty)return;const {n,prior,r}=duty;duty=null;r.clerk=null;if(n.activityOverride==='named-clerk'){n.activityOverride=prior.activity;n.squat=prior.squat;n.g.visible=prior.visible;if(n.down)n.pendingVenueExit={x:prior.p.x,z:prior.p.z};else{n.g.position.copy(prior.p);n.g.rotation.y=prior.yaw;n.replanPending=true}}}
function staff(r,id){if(G.venueLife?.supportsNamed(id)){releaseDuty();return}if(id==='prison'&&G.jobs?.story?.live===0&&['release','call'].includes(G.s.ks?.step)){releaseDuty();return}if(duty?.r===r)return;releaseDuty();if(!r||!['phone','guns','hospital','diner','chop','prison','station'].includes(id))return;const jobs={phone:'electronics',guns:'clerk',hospital:'nurse',diner:'cook',chop:'mechanic',prison:'clerk',station:'clerk'},p=PLACES[id]?.door;
 const eligible=(G.people||[]).filter(n=>n.g?.parent===G.scene&&!n.down&&!n.angry&&!n.squat&&!n.crew&&!n.vehicle&&!n.cop&&!n.activityOverride&&n.g.position.x<500);
 eligible.sort((a,b)=>((a.job===jobs[id]?0:1000)+Math.hypot(a.g.position.x-p.x,a.g.position.z-p.z))-((b.job===jobs[id]?0:1000)+Math.hypot(b.g.position.x-p.x,b.g.position.z-p.z)));
 const n=eligible[0];if(!n)return;const prior={p:n.g.position.clone(),yaw:n.g.rotation.y,activity:n.activityOverride,squat:n.squat,visible:n.g.visible};duty={r,n,prior};n.activityOverride='named-clerk';n.squat=true;n.g.visible=true;let spot=id==='station'?G.station.clerkSpot():id==='hospital'?G.hospitalWard.reception():id==='prison'?pointIn(r,-3.5,.9):pointIn(r,0,-5.7);if(r.stockPlan&&G.blocked(spot.x,spot.z,.36,0)){for(const [x,z] of [[2.6,-5.25],[-2.6,-5.25],[3.4,-4.9],[-3.4,-4.9],[0,-3.2]]){const q=pointIn(r,x,z);if(!G.blocked(q.x,q.z,.36,0)){spot=q;break}}}n.g.position.set(spot.x,0,spot.z);n.g.rotation.y=0;r.clerk=n;
}
function enterPlace(id){return enterLandmark(id)}
function exitRoom(id){return exitLandmark(id,()=>say('Back outside.',2))}
function modTick(dt){const m=S().settings?.mods||{};for(const [key,on] of Object.entries(m))if(on&&!S().modUse?.keys?.[key])G.campaign?.recordMod(key);if(m.godMode)S().hp=100;if(m.infiniteAmmo||m.noReload){S().ammo=999;S().ammoByWeapon??={};for(const w of S().owned||[])S().ammoByWeapon[w]=999}if(m.noWanted){G.wanted=0;G.zone=null}if(m.vehicleGodMode&&G.car)G.car.hp=100;if(m.infiniteCash){const before=Math.max(0,Number(S().cash)||0);S().cash=999999;if(S().cash>before)G.campaign?.recordCash(S().cash-before,'cheat','infiniteCash',before);}if(m.allWeapons){S().owned=[...new Set([...(S().owned||[]),'Fists','Pistol','Uzi','Revolver','Shotgun','Carbine','SMG'])]} }
G.hooks.push((dt,t)=>{
 G.namedDoorAction=null;G.namedRoomAction=null;modTick(dt);
 if(G.cityLandmarks.busy)return;
 const h=G.hero.position,inside=namedIds.find(id=>insideLandmark(id));
 if(inside){const r=namedRooms.get(inside);staff(r,inside);const near=r.spots.filter(q=>Math.hypot(q.x-h.x,q.z-h.z)<2.35).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];G.namedRoomAction=G.action=near?{label:near.label,run:near.run}:null;return}
 releaseDuty();if(!G.playing||G.car)return;
 for(const id of namedIds){const p=PLACES[id],d=Math.hypot(h.x-p.door.x,h.z-p.door.z);if(d<4.8){G.namedDoorAction=G.action={label:'Open '+p.name,run:()=>enterPlace(id),__doorWrapped:true};return}}

});
installRuralServices(G,{panel,say,save,rooms});
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='📱');
if(phoneBtn)phoneBtn.onclick=()=>{if(!G.playing)return;if(!S().phone)G.oldPhone?.();else if(G.hustle?.open)G.hustle.open();else panel('Phone','Your apps are loading.',(G.phoneApps||[]).map(([i,n,c,fn])=>[n,fn]))};
const style=document.createElement('style');style.textContent='#panel{z-index:60;pointer-events:auto}#panel button{pointer-events:auto}#mvpause{z-index:70}';document.head.append(style);
G.cityOverhaul={namedRooms,doorMap,enter:enterPlace,exit:exitRoom};
