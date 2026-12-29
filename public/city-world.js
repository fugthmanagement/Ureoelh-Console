// The East Side (projects + suburbs), swimming, street crowds, traffic that hits, better cars and chop customization.
import * as T from './vendor/three.module.js';
import {G,PLACES,solids,buildings,person,walk,move,say,save,panel} from './city3d.js?v=24';
import {cars,spawnCar,leave} from './city-cars.js?v=26';
const HALF=166,unit=new T.BoxGeometry(1,1,1),mats={},pick=a=>a[Math.random()*a.length|0];
const mat=(c,glow)=>mats[c+(glow||'')]||=new T.MeshStandardMaterial({color:c,roughness:.6,...(glow?{emissive:c,emissiveIntensity:.8}:{})});
const bx=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const W=new T.Group();G.scene.add(W);
const xs=Array.from({length:25},(_,i)=>-638+i*44),zs=Array.from({length:17},(_,i)=>-550+i*44);
G.roadNetwork={xs,zs,bounds:{...G.bounds},spacing:44};
const area=(x,z)=>G.chunkAt?.(x,z)||W;
const block=(c,x,z,sx,sz,h,kind)=>{const g=area(x,z),m=bx(g,c,x,h/2,z,sx,h,sz);if(sx>=10&&sz>=10&&h>=4){const id='east-building-'+buildings.length,door={x,z:z+sz/2+1.15};buildings.push({parts:[m],id,x,z,w:sx,d:sz,h,color:c,door,kind:kind||(h>12?'apartment':sx>=18?'store':'house')});solids.push({x,z,w:sx/2,d:sz/2})}else solids.push({x,z,w:sx/2,d:sz/2});return m};
/* East Side: same continuous road grid as old town, no overlapping ground surfaces. */

PLACES.courthouse={name:'MAVERICK JUSTICE CENTER',x:264,z:0,c:'#d3bb92',door:{x:264,z:12}};
G.neighborhoods=[{name:'Eastside Commons',x:220,z:-88},{name:'Vista Gardens',x:352,z:-88},{name:'Harbor View',x:352,z:88},{name:'Civic District',x:264,z:0},{name:'Maple Heights',x:-264,z:-88},{name:'Foundry Quarter',x:-264,z:44},{name:'Westwood',x:-176,z:88}];
for(let xi=4;xi<=9;xi++)for(let zi=-3;zi<=3;zi++){
 const x=xi*44,z=zi*44,g=area(x,z),main=x===264&&z===0,home=x===220&&z===-88,gasBlock=x===308&&z===44,park=(xi+zi+16)%6===0&&!main&&!home&&!gasBlock;
 bx(g,park?'#365c42':'#687178',x,.025,z,32,.05,32);
 if(main){const m=block('#cabba8',x,z,28,21,16,'courthouse');PLACES.courthouse.shellParts=[m];PLACES.courthouse.door={x,z:z+12};continue}
 if(home){const m=block('#855644',x,z,25,21,18,'apartment');const p=PLACES.home;G.retiredHomeFacade={x:p.x,z:p.z,shellParts:p.shellParts};p.signMesh?.removeFromParent();PLACES.home.x=x;PLACES.home.z=z;PLACES.home.door={x,z:z+12};PLACES.home.name='YOUR PROJECTS';PLACES.home.shellParts=[m];continue}
 if(gasBlock){block('#b59048',x,z-5,22,15,6,'store');bx(g,'#b3a08d',x,4.3,z+8,19,.45,7);for(const dx of [-6,6]){block('#c23b3b',x+dx,z+8,1.3,1.3,2);bx(g,'#78828a',x+dx,2.2,z+5,.4,4.2,.4)}continue}
 if(park){for(const xx of [-9,9])for(const zz of [-7,7]){const tree=bx(g,'#365942',x+xx,2,z+zz,1,4,1);tree.userData.cityProp='city/tree';tree.userData.propSize=[3,5,3];}bx(g,'#5c6169',x,.09,z,16,.06,3);continue}
 const apt=zi<0||xi<6;
 for(const [dx,dz] of [[-7.6,-7.6],[7.6,-7.6],[-7.6,7.6],[7.6,7.6]])block(apt?'#946c53':'#b5b9ac',x+dx,z+dz,12,12,apt?13+(xi%3)*4:5+((zi+4)%2)*2,apt?'apartment':'house');
}
/* New western neighborhoods: append after the existing east registry to keep all existing building IDs and interior saves stable. */
const shopNames=['Maple Bakery','Westwood Hardware','Corner Pharmacy','Foundry Market','Union Tailor','Juniper Cafe','Westwood Books','Cedar Deli','Maple Florist','Foundry Auto Parts','Maple Grocer','Union Coffee'];
let shopIndex=0;
for(let xi=-7;xi<=-4;xi++)for(let zi=-3;zi<=3;zi++){
 const x=xi*44,z=zi*44,g=area(x,z),green=(xi+zi+18)%7===0,commercial=zi>=0&&((xi+zi)%2===0);
 bx(g,green?'#486c45':'#73787b',x,.035,z,32,.06,32);
 if(green){
  for(const [dx,dz] of [[-11,-11],[-11,11],[11,-11],[11,11]]){const tree=bx(g,'#345e43',x+dx,2,z+dz,1,4,1);tree.userData.cityProp='city/tree';tree.userData.propSize=[4,6,4]}
  const bench=bx(g,'#6e6357',x,.5,z+6,2,.9,.8);bench.userData.cityProp='city/bench';bench.userData.propSize=[2.1,1,.8];continue;
 }
 for(const [j,[dx,dz]] of [[-8,-8],[8,-8],[-8,8],[8,8]].entries()){
  const kind=commercial?(j%2===0?'store':'apartment'):zi<0?'house':j===0?'store':'house',h=kind==='apartment'?13+(xi%3+3)%3*4:kind==='store'?6:5+(j%2)*2;
  block(kind==='store'?'#b6ada0':kind==='apartment'?'#8b776b':'#aeb4a3',x+dx,z+dz,12.6,12.6,h,kind);
  const b=buildings.at(-1);b.name=kind==='store'?shopNames[(shopIndex++)%shopNames.length]:kind==='apartment'?'Westhaven Apartments':'Residence';
  b.district=zi<0?'Maple Heights':xi<=-6?'Foundry Quarter':'Westwood';
 }
}
// Businesses use vacant existing registered lots. Keeping their IDs preserves saves, avoids
// duplicate collision volumes and prevents facade meshes spilling into a roadway.
const specialStores=[
 ['jewels','ICE BOX JEWELERS',190,-124,'city-kit/low-building-3'],
 ['bank','FIRST CITY BANK',222,-124,'city-kit/low-building-6'],
 ['club','CLUB PULSE',258,-124,'city-kit/low-building-7'],
 ['lounge','VELVET LOUNGE',292,-124,'city-kit/low-building-9'],
 ['pet','PET SHOP',296,46,'city-kit/small-building-3']
];
const reserved=new Set(Object.values(PLACES).flatMap(p=>p.shellParts||[]));
G.specialStorefronts={};
for(const [id,name,x,z,asset] of specialStores){
 const b=buildings.filter(b=>b.x>166&&!b.specialId&&!b.parts.some(p=>reserved.has(p))&&b.kind!=='courthouse').sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
 if(!b)continue;
 b.specialId=id;b.kind='store';b.name=name;b.asset=asset;G.specialStorefronts[id]=b;
}
/* New boroughs: append after all old IDs so the existing missions and save files never move.
 * Blocks are not an undifferentiated grid: dense hubs, sprawling residential yards, market plazas,
 * office parks, pine reserve and a long seafront give each district its own spatial rhythm. */
const boroughs=[
 {name:'Northgate Commons',x:0,z:-396,biome:'urban',note:'Apartment towers, shopping avenues and office plazas'},
 {name:'Lakeside',x:220,z:-352,biome:'residential',note:'Tree-lined villas and neighborhood shops'},
 {name:'North Ridge',x:308,z:-484,biome:'industrial',note:'Warehouses, repair depots and service businesses'},
 {name:'Cypress Park',x:-176,z:-396,biome:'park',note:'Open lawns, sports courts and picnic paths'},
 {name:'Westhaven',x:-484,z:-352,biome:'residential',note:'Garden houses, cafes and broad sidewalks'},
 {name:'Pinewood Reserve',x:-484,z:-484,biome:'woods',note:'Wooded walks, rocky clearings and trailhead'},
 {name:'Sunset Acres',x:-528,z:-176,biome:'residential',note:'Low-rise neighborhoods with deep lots'},
 {name:'Grand Market',x:0,z:-220,biome:'commercial',note:'Busy markets, food stalls and commercial avenues'},
 {name:'Seabreeze Beach',x:-396,z:154,biome:'coast',note:'Sandy beach, lifeguards and boardwalk'},
 {name:'Marina Beach',x:352,z:154,biome:'coast',note:'Beachside promenade and seaside cafes'}];
G.neighborhoods.push(...boroughs);
const districtFor=(x,z)=>boroughs.reduce((a,b)=>Math.hypot(x-a.x,z-a.z)<=Math.hypot(x-b.x,z-b.z)?a:b);
G.worldDistrictAt=(x,z)=>z<-166||x<-342||z>=150?districtFor(x,z):null;
const businesses=[['Market','grocery'],['Coffee House','cafe'],['Medical Clinic','clinic'],['Auto Service','repair'],['Pharmacy','pharmacy'],['Bookshop','bookstore'],['Clothing Co.','clothing'],['Office Suites','office'],['Kitchen','restaurant'],['Fitness Club','gym'],['Hardware','hardware'],['Beach Cafe','beach'],['Fresh Market','market'],['Hotel','hotel'],['Gallery','gallery']];
const hash=(a,b,k=0)=>((Math.imul(a+31,73856093)^Math.imul(b+53,19349663)^Math.imul(k+11,83492791))>>>0)/4294967296;
const parkColors={woods:'#3e5d41',park:'#627e49',residential:'#68765b',urban:'#747d82',commercial:'#82817b',industrial:'#6c6e68',coast:'#bda580'};
const treeGeo=new T.ConeGeometry(1,1,7),treeTrunk=new T.CylinderGeometry(.21,.29,1,7);
function woodlandTree(g,x,z,height,pine=false){const base=G.landHeight(x,z),tree=new T.Group();tree.position.set(x,base,z);const trunk=new T.Mesh(treeTrunk,mat('#7a5f43'));trunk.position.set(0,height*.28,0);trunk.scale.set(1.2,height*.56,1.2);tree.add(trunk);
 const cone=new T.Mesh(treeGeo,mat(pine?'#2c593e':'#527348'));cone.position.set(0,height*.69,0);cone.scale.set(pine?height*.30:height*.38,height*.65,pine?height*.30:height*.38);tree.add(cone);solids.push({x,z,w:.32,d:.32});
 if(pine){const upper=new T.Mesh(treeGeo,mat('#386b4b'));upper.position.set(0,height*.89,0);upper.scale.set(height*.22,height*.47,height*.22);tree.add(upper)}
 const variants=pine?['017','033','129','145']:['001','049','081','193'];tree.userData.cityProp='trees/tree-'+variants[Math.abs(Math.floor(x*13+z*19))%variants.length];tree.userData.propSize=[height*(pine?.42:.64),height,height*(pine?.42:.64)];tree.userData.propY=base;g.add(tree)}
function parkLot(x,z,d,i,j){const g=area(x,z);const woods=d.biome==='woods',count=woods?14:6;
 bx(g,parkColors[d.biome]||'#61764c',x,.04,z,32,.08,32);bx(g,'#a49c82',x,.094,z,3,.06,30);bx(g,'#a49c82',x,.095,z,30,.06,3);
 for(let n=0;n<count;n++){const sx=(n%2?1:-1)*(4+hash(i,j,n)*9),sz=(n%4<2?-1:1)*(4+hash(j,i,n+17)*9);woodlandTree(g,x+sx,z+sz,5+hash(j,i,n+39)*4,woods)}
 if(woods){const grass=bx(g,'#718b4c',x+9,.18,z+8,1,.2,1);grass.userData.cityProp='grass/grass-02';grass.userData.propSize=[2.4,.65,2.4];for(const sign of [-1,1]){const rock=new T.Mesh(new T.IcosahedronGeometry(.9,1),mat('#797c72'));rock.position.set(x+sign*8,.55,z-10);rock.scale.set(1.4,.65,.9);g.add(rock)}}if(!woods&&hash(i,j,3)>.48){bx(g,'#354f60',x+7,.11,z-7,13,.05,13);for(const k of [-1,1]){bx(g,'#e8dcc5',x+7,.145,z-7+k*5.9,11.8,.035,.15);bx(g,'#e8dcc5',x+7+k*5.9,.145,z-7,.15,.035,11.8)}bx(g,'#e8dcc5',x+7,.145,z-7,11.8,.035,.12)}
 for(const sx of [-5,5]){const m=bx(g,'#8a7561',x+sx,.5,z+4,2.1,.9,.7);m.userData.cityProp='city/bench';m.userData.propSize=[2.1,.9,.7]}}
function stampBusiness(b,d,i,j,k){const [label,type]=businesses[Math.floor(hash(i,j,k+71)*businesses.length)];b.name=d.name+' '+label;b.businessType=type;b.biome=d.biome;b.district=d.name}
let additionalBlocks=0;
for(let i=-14;i<=9;i++)for(let j=-12;j<=3;j++){
 if(i>=-7&&j>=-3)continue;const x=i*44,z=j*44,d=districtFor(x,z),g=area(x,z),r=hash(i,j),isGreen=d.biome==='woods'?r<.76:d.biome==='park'?r<.62:d.biome==='residential'?r<.23:r<.12;
 additionalBlocks++;
 const landmarkPark=(x===-176&&z===-396)||(x===-484&&z===-484),landmarkPlaza=x===0&&(z===-396||z===-220);
 if(landmarkPlaza){bx(g,'#a4a49b',x,.045,z,32,.08,32);for(const f of [-10,10]){bx(g,'#857e68',x+f,.07,z,5,.08,26);for(const dz of [-8,8])woodlandTree(g,x+f,z+dz,5)}block('#a89b8c',x,z-8,12,10,5,'store');const b=buildings.at(-1);b.name=d.name+' Pavilion';b.businessType=z===-220?'market':'cafe';b.biome=d.biome;b.district=d.name;continue}
 if(isGreen||landmarkPark){parkLot(x,z,d,i,j);continue}
 bx(g,parkColors[d.biome]||'#69767c',x,.035,z,32,.07,32);
 // Deep lots in the suburbs versus fewer broad commercial and industrial buildings.
 const single=d.biome==='industrial'||(d.biome==='commercial'&&r>.56),lots=single?[[0,0,26,22]]:[[-8,0,12.8,24],[8,0,12.8,24]];
 for(const [k,[dx,dz,w,dep]] of lots.entries()){
  const q=hash(i,j,k+13),commercial=d.biome==='industrial'||d.biome==='commercial'||d.biome==='coast'||(d.biome==='urban'?q<.46:q<.17);
  const kind=commercial?'store':d.biome==='urban'?'apartment':'house',h=kind==='apartment'?16+Math.floor(q*20):kind==='store'?(d.biome==='industrial'?9:6+Math.floor(q*4)):5+Math.floor(q*3),col=kind==='store'?'#aa9e8b':kind==='apartment'?'#829097':'#bbb7a1';
  block(col,x+dx,z+dz,w,dep,h,kind);const b=buildings.at(-1);b.district=d.name;b.biome=d.biome;
  if(commercial)stampBusiness(b,d,i,j,k);else b.name=kind==='apartment'?d.name+' Residences':'Residence';
  if(d.biome==='industrial'){b.name=d.name+' '+(q<.5?'Warehouse':'Service Depot');b.businessType=q<.5?'office':'repair'}
 }
 if(d.biome==='residential'||d.biome==='woods')for(const xOff of [-14,14])woodlandTree(g,x+xOff,z+14,4.5+hash(i,j,99)*2,d.biome==='woods');
}
// Actual coastal activities and inviting geometry, never a solid invisible wall at the waterline.
const beaches=[{name:'Seabreeze Beach',x:-396,z:166,c:'#17c6bf'},{name:'Marina Beach',x:352,z:166,c:'#40a4e8'}];
const shadeGeo=new T.ConeGeometry(1.65,.52,12),postGeo=new T.CylinderGeometry(.065,.07,2.25,8);
for(const beach of beaches){
 for(let k=-3;k<=3;k++){const x=beach.x+k*12,z=177+(k%2)*3,y=G.landHeight(x,z),g=area(x,z),pole=new T.Mesh(postGeo,mat('#d7d5c5')),shade=new T.Mesh(shadeGeo,mat(k%2?beach.c:'#d8864b'));
 pole.position.set(x,y+1.125,z);shade.position.set(x,y+2.26,z);g.add(pole,shade);
 const towel=bx(g,k%2?'#e9d3ac':'#5c9fce',x+2,y+.09,z,1.6,.06,2.8);towel.rotation.x=Math.atan(.092);bx(g,'#a57b54',x-3,y+.5,z,2.1,.16,.8);}
 const g=area(beach.x,166),board=bx(g,'#897259',beach.x,.13,163.8,82,.12,3.2);board.material.roughness=.95;
 for(let i=-40;i<=40;i+=2)bx(g,'#b3a082',beach.x+i,.204,163.8,.045,.025,3.15);
 const sign=bx(g,'#214a56',beach.x-9,1.6,164.8,2.8,1.4,.18),cv=document.createElement('canvas');cv.width=256;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#214a56';ctx.fillRect(0,0,256,128);ctx.strokeStyle='#e4ece2';ctx.strokeRect(5,5,246,118);ctx.fillStyle='#e4ece2';ctx.textAlign='center';ctx.font='bold 21px system-ui';ctx.fillText(beach.name.toUpperCase(),128,49,242);ctx.font='16px system-ui';ctx.fillText('PUBLIC BEACH',128,79);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const text=new T.Mesh(new T.PlaneGeometry(2.7,1.35),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));text.position.set(beach.x-9,1.6,164.695);text.rotation.y=Math.PI;g.add(text);const tx=beach.x+29,tz=182,ty=G.landHeight(tx,tz),tower=area(tx,tz);for(const dx of [-1.4,1.4])for(const dz of [-1.15,1.15])bx(tower,'#e4d2a3',tx+dx,ty+1.35,tz+dz,.15,2.7,.15);bx(tower,'#a76d46',tx,ty+2.6,tz,3.2,.2,2.7);bx(tower,'#f5e8c5',tx,ty+3.48,tz-1.2,3.2,1.55,.15);bx(tower,'#f5e8c5',tx-1.55,ty+3.4,tz,.15,1.4,2.35);bx(tower,'#c84d3a',tx,ty+4.27,tz,3.9,.2,3.2);for(let y=0;y<7;y++)bx(tower,'#a76d46',tx+1.65,ty+.3+y*.35,tz+1.45+y*.12,.7,.08,.16);
}
G.beaches=beaches;G.landmarks=[...beaches.map(b=>({...b,kind:'beach'})),{name:'Cypress Sports Park',kind:'park',x:-176,z:-382},{name:'Pinewood Trailhead',kind:'park',x:-484,z:-470},{name:'Northgate Plaza',kind:'plaza',x:0,z:-382},{name:'Grand Market',kind:'plaza',x:0,z:-206}];
G.worldArea={land:(G.bounds.maxX-G.bounds.minX)*(G.bounds.maxZ-G.bounds.minZ),prior:760*332,additionalBlocks};
G.hooks.push(()=>{if(!G.playing||G.car||G.ride)return;const h=G.hero.position;for(const b of beaches)if(Math.hypot(h.x-b.x,h.z-(b.z-1))<4){G.action??={label:'Beach services',run:()=>panel(b.name,'Lifeguard station · swim beyond the sandy slope or relax on the promenade.',[['Rest on the beach · $5',()=>{if(G.s.cash<5)return say('You need $5.');G.s.cash-=5;G.s.hp=Math.min(100,(G.s.hp??100)+30);G.s.clock+=40;save();say('Rested and refreshed.')}],['Swim safety',()=>say('Use Dive to explore below the surface. Return toward the sand to stand up.')] ])}}});

// Address records are stable, data-only and available to GPS/phone/map consumers.
const streets=['Maple Avenue','Union Street','Foundry Drive','Cedar Avenue','Harbor Road','Elm Street','Civic Way','Broadway','East Avenue','Vista Drive','Juniper Road','Park Place','Linden Street','West Avenue','Lake Drive','Grove Avenue','Market Road','Crown Street'];const westStreets=['Pacific Highway','Pine Road','Cypress Avenue','Sunset Drive','Meadow Way','Fairview Road','Willow Avenue'];
for(const b of buildings){const i=Math.max(0,Math.min(streets.length-1,Math.round((b.x+330)/44)));b.street??=b.x<-342?westStreets[Math.max(0,Math.min(westStreets.length-1,Math.floor((b.x+650)/44)))]:streets[i];b.houseNumber??=b.z<-166?2000+Math.round((b.z+562)*4)+Math.abs(Math.round((b.x+342)%44)):Math.round((b.z+180)*4)+Math.round((b.x+342)%44);b.address??=b.houseNumber+' '+b.street;b.district??=b.x>166?'Eastside':b.x<22?'Old Town':'Downtown';b.name??=b.kind==='store'?'Local business':b.kind==='apartment'?'Apartments':'Residence'}
G.addressBook=[...buildings.map(b=>({id:b.id,name:b.name,address:b.address,district:b.district,kind:b.kind,businessType:b.businessType,x:b.door.x,z:b.door.z})),...G.landmarks.map((l,i)=>({...l,id:'landmark-'+i,address:l.name,district:l.name}))];
const gas={x:308,z:58};
/* Harbor rails, with gaps at existing ladders. */
for(let x=-HALF;x<=HALF;x+=4){if(Math.abs(x%40)<5)continue;const g=area(x,HALF+8),m=bx(g,'#89929e',x,.6,HALF+8,3.9,1.2,.15);m.userData.cityProp='city/fence';m.userData.propSize=[4,1.2,.3]}
/* cars: detail, customization, luxury */
function detail(c){if(c.detailed||c.g.userData.cityVehicleMesh)return;c.detailed=true;const g=c.g,bike=c.kind.name==='Motorcycle';if(bike)return;
 for(const x of [-.65,.65]){bx(g,'#fff6c8',x,.75,2.02,.36,.2,.08,true);bx(g,'#ff2a3c',x,.75,-2.02,.36,.18,.08,true);for(const z of [-1.35,1.35])bx(g,'#cfd5de',x*1.62,.42,z,.08,.34,.34);bx(g,'#111318',x*1.62,1.15,.75,.12,.16,.3)}
 bx(g,'#0d1420',0,.55,2.03,1,.24,.06);bx(g,'#d8dde6',0,.42,2.06,2,.12,.08);bx(g,'#d8dde6',0,.42,-2.06,2,.12,.08)}
const paint=(c,col)=>{c.g.traverse(o=>{if(o.isMesh&&o===c.g.children[0]){o.material=mat(col);o.userData.paint=o.material}});G.vehiclePaint?.(c,col)};
function addon(c,k){const g=c.g,prior=new Set(g.children);if(k==='spoiler'){for(const x of [-.7,.7])bx(g,'#111318',x,1.15,-1.8,.1,.4,.15);bx(g,'#111318',0,1.38,-1.85,2,.08,.45)}if(k==='neon')bx(g,'#29f0ff',0,.16,0,2.2,.05,3.8,true);if(k==='rims')for(const x of [-1.06,1.06])for(const z of [-1.35,1.35])bx(g,'#e2b23a',x,.42,z,.08,.46,.46);if(k==='armor'){c.hp=200;bx(g,'#3a3f46',0,.55,2.12,2.2,.5,.15)}for(const child of g.children)if(!prior.has(child))child.userData.cityVehicleAddon=true}
function custom(){const c=G.car,s=G.s,buy=(cost,fn)=>{if(s.cash<cost)return say('You need $'+cost+'.');s.cash-=cost;fn();say('Done. Looking clean.');save()};
 panel('Chop Shop · Customs','Make it yours.',[...[['Midnight black','#0b0c10'],['Candy red','#b3121f'],['Pearl white','#f1efe8'],['Royal purple','#5b22a8'],['Gold','#c9a227']].map(([n,col])=>[`Paint ${n} — $40`,()=>buy(40,()=>paint(c,col))]),['Spoiler — $80',()=>buy(80,()=>addon(c,'spoiler'))],['Gold rims — $120',()=>buy(120,()=>addon(c,'rims'))],['Neon underglow — $150',()=>buy(150,()=>addon(c,'neon'))],['Armor plating — $400',()=>buy(400,()=>addon(c,'armor'))]])}
const LUX=[['Velour S600',900,'#0b0c10',['rims']],['Falcone V12',2500,'#b3121f',['rims','spoiler','neon']],['Sovereign Armored',6000,'#f1efe8',['rims','armor']]];
function dealer(){const s=G.s;panel('Luxury lot','Delivered right here.',LUX.map(([n,cost,col,extra])=>[`${n} — $${cost}`,()=>{if(s.cash<cost)return say('You need $'+cost+'.');s.cash-=cost;const h=G.hero.position,c=spawnCar(2,col,h.x+4,h.z);c.parked=true;c.speed=0;c.mine=true;c.g.position.set(h.x+4,0,h.z);detail(c);extra.forEach(k=>addon(c,k));say(n+' is yours.',4);save()}]))}
const btn=document.createElement('button');btn.textContent='🎨 Customs';btn.style.cssText='position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:6';btn.hidden=true;document.body.append(btn);
btn.onclick=()=>G.car?custom():dealer();
/* per frame */
G.hooks.push((dt,t)=>{if(!G.playing)return;
 for(const c of cars)if(c.g.parent&&!c.dead)detail(c);
 const d=PLACES.chop.door,at=(G.car?.g||G.ride?.g||G.hero).position,atChop=Math.hypot(d.x-at.x,d.z-at.z)<14;btn.hidden=!atChop;btn.textContent=G.car?'🎨 Customs':'🏎 Luxury lot';

});
/* cocky people, real punches, weapons, and a gas station shop */
const TALK=['"You looking at something?"','"Watch where you walking."','"Say it with your chest."','"This MY block."','"Keep it moving, tough guy."'];
let talkT=6;
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;talkT-=dt;
 for(const n of G.people||[]){if(n.down||n.held||n.activityOverride||n.g.parent!==G.scene||n.g.visible===false||n.cop)continue;const d=n.g.position.distanceTo(h);
  if(n.angry){if(n.armed===undefined){n.armed=Math.random()<.3;if(n.armed)bx(n.g.arms[1],'#9aa2ad',0,-.95,.25,.08,.08,.65)}
   const c=n.cool||0,wind=c>.6?0:c>.2?1:2; /* guard up, pull back, swing */
   n.g.arms[0].rotation.x=wind===2?-.6:-1.3;n.g.arms[1].rotation.x=wind===0?-1.1:wind===1?.9:-1.9;n.g.rotation.x=wind===2?.18:0;
   if(n.armed&&d<2.2&&c>0&&c<.05&&G.los(n.g.position,h)){G.s.hp=(G.s.hp??100)-8;if(G.s.hp<=0)G.hospital?.('Lost that fight.')}}
  else{if(n.g.rotation.x===.18)n.g.rotation.x=0;if(talkT<=0&&d<3&&!G.car){talkT=14;say(`${n.name}: ${pick(TALK)}`,2.5);}}}
 if(!G.car&&!G.ride&&Math.hypot(gas.x-h.x,gas.z-h.z)<5)G.action={label:'Gas station',run:()=>panel('Fuel & Go','Snacks and car care.',[['Snack and drink — $6',()=>{if(G.s.cash<6)return say('Short on cash.');G.s.cash-=6;G.s.hp=Math.min(100,(G.s.hp??100)+35);say('+35 health')}],['Repair nearest car — $40',()=>{const c=cars.find(c=>!c.dead&&c.g.position.distanceTo(h)<20);if(!c)return say('Park your car closer.');if(G.s.cash<40)return say('You need $40.');G.s.cash-=40;c.hp=Math.max(c.hp,100);say('Car fixed.')}]])}});
