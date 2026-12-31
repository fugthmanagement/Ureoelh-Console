// The East Side (projects + suburbs), swimming, street crowds, traffic that hits, better cars and chop customization.
import * as T from './vendor/three.module.js';
import {mergeRoads,COUNTIES,COUNTY_POINTS} from './city-county-terrain-core.js?v=319';
import {createCountyTowns} from './city-county-towns.js?v=319';
import {installDesertMystery} from './city-desert-mystery.js?v=319';
import {createResort} from './city-resort.js?v=319';
import {DEALERS} from './city-dealership-core.js?v=319';
import {installDealerships} from './city-dealership.js?v=319';
import {PROJECT,createProjectFacade,parkingColliders} from './city-home-project.js?v=319';
import {G,PLACES,solids,buildings,person,walk,move,say,save,panel} from './city3d.js?v=319';
import {cars,spawnCar,leave} from './city-cars.js?v=319';
import {POP,DISTRICT_CENTERS} from './city-population.js?v=319';
const HALF=166,unit=new T.BoxGeometry(1,1,1),mats={},pick=a=>a[Math.random()*a.length|0];
const mat=(c,glow)=>mats[c+(glow||'')]||=new T.MeshStandardMaterial({color:c,roughness:.6,...(glow?{emissive:c,emissiveIntensity:.8}:{})});
const bx=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const W=new T.Group();G.scene.add(W);
const xs=Array.from({length:25},(_,i)=>-638+i*44),zs=Array.from({length:17},(_,i)=>-550+i*44);
G.roadNetwork=mergeRoads({xs,zs,bounds:{...G.bounds},spacing:44});
const area=(x,z)=>G.chunkAt?.(x,z)||W;
const block=(c,x,z,sx,sz,h,kind)=>{const g=area(x,z),m=bx(g,c,x,h/2,z,sx,h,sz);if(sx>=10&&sz>=10&&h>=4){const id='east-building-'+buildings.length,door={x,z:z+sz/2+1.15};buildings.push({parts:[m],id,x,z,w:sx,d:sz,h,color:c,door,kind:kind||(h>12?'apartment':sx>=18?'store':'house')});solids.push({x,z,w:sx/2,d:sz/2})}else solids.push({x,z,w:sx/2,d:sz/2});return m};
/* East Side: same continuous road grid as old town, no overlapping ground surfaces. */

PLACES.courthouse={name:'MAVERICK JUSTICE CENTER',x:264,z:0,c:'#d3bb92',door:{x:264,z:12}};
G.neighborhoods=[{name:'Eastside Commons',x:220,z:-88},{name:'Vista Gardens',x:352,z:-88},{name:'Harbor View',x:352,z:88},{name:'Civic District',x:264,z:0},{name:'Maple Heights',x:-264,z:-88},{name:'Foundry Quarter',x:-264,z:44},{name:'Westwood',x:-176,z:88}];
for(let xi=4;xi<=9;xi++)for(let zi=-3;zi<=3;zi++){
 const x=xi*44,z=zi*44,g=area(x,z),main=x===264&&z===0,home=x===220&&z===-88,gasBlock=x===308&&z===44,park=(xi+zi+16)%6===0&&!main&&!home&&!gasBlock;
 bx(g,park?'#365c42':'#687178',x,.025,z,32,.05,32);
 if(main){const m=block('#cabba8',x,z,28,21,16,'courthouse');PLACES.courthouse.shellParts=[m];PLACES.courthouse.door={x,z:z+12};continue}
 if(home){const m=block('#bca584',x,z,PROJECT.width,PROJECT.depth,PROJECT.height,'apartment'),b=buildings.at(-1),facade=createProjectFacade(x,z);m.removeFromParent();g.add(facade);b.parts=[facade];b.project=true;b.groundW=PROJECT.groundWidth;b.door={x,z:z+12};solids.pop();solids.push({x,z,w:PROJECT.groundWidth/2,d:PROJECT.depth/2},...parkingColliders(x,z));const p=PLACES.home;G.retiredHomeFacade={x:p.x,z:p.z,shellParts:p.shellParts};p.signMesh?.removeFromParent();p.x=x;p.z=z;p.door=b.door;p.name='CEDAR COURT · YOUR PROJECTS';p.shellParts=[facade];continue}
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
G.worldDistrictAt=(x,z)=>{const c=G.countyTerrain?.countyAt(x,z);if(c&&c.id!=='maverick'){const p=COUNTY_POINTS.filter(q=>q.county===c.id).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];return {...c,name:G.countyTowns?.townAt(x,z,10)?.name||(p&&Math.hypot(p.x-x,p.z-z)<80?p.name:c.name),county:c.name,biome:G.countyTerrain.biomeAt(x,z)}}return z<-166||x<-342||z>=150?districtFor(x,z):null};
const businesses=[['Market','grocery'],['Coffee House','cafe'],['Medical Clinic','clinic'],['Auto Service','repair'],['Pharmacy','pharmacy'],['Bookshop','bookstore'],['Clothing Co.','clothing'],['Office Suites','office'],['Kitchen','restaurant'],['Fitness Club','gym'],['Hardware','hardware'],['Beach Cafe','beach'],['Fresh Market','market'],['Hotel','hotel'],['Gallery','gallery'],['Pawn & Trade','pawn'],['Hair Studio','salon']];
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
G.worldArea={land:COUNTIES.reduce((n,c)=>n+(c.maxX-c.minX)*(c.maxZ-c.minZ),0),legacyLand:(G.bounds.maxX-G.bounds.minX)*(G.bounds.maxZ-G.bounds.minZ),prior:760*332,additionalBlocks,counties:COUNTIES.length};
G.hooks.push(()=>{if(!G.playing||G.car||G.ride)return;const h=G.hero.position;for(const b of beaches)if(Math.hypot(h.x-b.x,h.z-(b.z-1))<4){G.action??={label:'Beach services',run:()=>panel(b.name,'Lifeguard station · swim beyond the sandy slope or relax on the promenade.',[['Rest on the beach · $5',()=>{if(G.s.cash<5)return say('You need $5.');G.s.cash-=5;G.s.hp=Math.min(100,(G.s.hp??100)+30);G.s.clock+=40;save();say('Rested and refreshed.')}],['Swim safety',()=>say('Use Dive to explore below the surface. Return toward the sand to stand up.')] ])}}});

// Quiet park and reserve areas still need walkable essentials. Add compact visitor-facing
// service pavilions to genuinely vacant roadside lots (appended IDs preserve every old room).
for(const d of boroughs.filter(b=>b.biome==='woods'||b.biome==='park')){
 const candidates=[];
 for(let i=-14;i<=9;i++)for(let j=-12;j<=3;j++)for(const [dx,dz] of [[0,0],[-9,-9],[9,-9],[-9,9],[9,9]]){
  const x=i*44+dx,z=j*44+dz,dist=Math.hypot(x-d.x,z-d.z);
  if(dist<25||dist>125||districtFor(x,z)!==d)continue;candidates.push({x,z,dist});
 }
 const added=[];
 for(const c of candidates.sort((a,b)=>a.dist-b.dist||a.x-b.x||a.z-b.z)){
  if(added.length>=6)break;
  if(added.some(a=>Math.hypot(a.x-c.x,a.z-c.z)<31)||G.blocked(c.x,c.z,5.55)||G.blocked(c.x,c.z+6.15,.55))continue;
  block('#b4a58e',c.x,c.z,10,10,5,'store');const b=buildings.at(-1);b.name=d.name+' Visitor Shop';b.businessType='market';b.district=d.name;b.biome=d.biome;b.serviceLot=true;added.push(c);
 }
}
// New civic landmark occupies an empty old park parcel; append after all
// pre-existing building IDs to preserve saved generated-interior references.
{
 const x=44,z=88,g=area(x,z);
 bx(g,'#c2c5c3',x,.055,z,31.5,.08,31.5);
 const facade=block('#597182',x,z,28,24,5.6,'civic'),b=buildings.at(-1);
 b.name='MAVERICK CENTRAL POLICE';b.district='Downtown';b.station=true;
 const fascia=bx(g,'#273e55',x,3.96,z+12.08,20,1.1,.19),canvas=document.createElement('canvas');canvas.width=512;canvas.height=80;const c=canvas.getContext('2d');c.fillStyle='#23374a';c.fillRect(0,0,512,80);c.fillStyle='#f3f6ef';c.font='bold 34px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('MAVERICK CENTRAL POLICE',256,40,492);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const plaque=new T.Mesh(new T.PlaneGeometry(16,.9),new T.MeshBasicMaterial({map:texture}));plaque.position.set(x,3.96,z+12.2);g.add(plaque);b.parts.push(fascia,plaque);for(const q of b.parts)reserved.add(q);
 PLACES.station={x,z,name:b.name,c:'#739abc',door:b.door,shellParts:b.parts};
}
// Append stable resort lots after legacy IDs; regular business/habitat systems own them.
createResort({G,buildings,solids,person,walk,move,say,panel,save});
createCountyTowns({G,buildings,solids,person,walk,move});
installDesertMystery({G,solids,person,walk,move,say,panel,save});
// Address records are stable, data-only and available to GPS/phone/map consumers.
const streets=['Maple Avenue','Union Street','Foundry Drive','Cedar Avenue','Harbor Road','Elm Street','Civic Way','Broadway','East Avenue','Vista Drive','Juniper Road','Park Place','Linden Street','West Avenue','Lake Drive','Grove Avenue','Market Road','Crown Street'];const westStreets=['Pacific Highway','Pine Road','Cypress Avenue','Sunset Drive','Meadow Way','Fairview Road','Willow Avenue'];
for(const b of buildings){const i=Math.max(0,Math.min(streets.length-1,Math.round((b.x+330)/44)));b.street??=b.x<-342?westStreets[Math.max(0,Math.min(westStreets.length-1,Math.floor((b.x+650)/44)))]:streets[i];b.houseNumber??=b.z<-166?2000+Math.round((b.z+562)*4)+Math.abs(Math.round((b.x+342)%44)):Math.round((b.z+180)*4)+Math.round((b.x+342)%44);b.address??=b.houseNumber+' '+b.street;b.district??=b.x>166?'Eastside':b.x<22?'Old Town':'Downtown';b.name??=b.kind==='store'?'Local business':b.kind==='apartment'?'Apartments':'Residence'}
// Every region gets actual walk-in branches, not decorative duplicate map markers.
const BRANDS=[
 {id:'corner',name:'Corner Store',type:'grocery',c:'#69d795',icon:'▣',sector:'retail',hq:'store'},
 {id:'burger',name:'Burger Stop',type:'restaurant',c:'#ffb14e',icon:'B',sector:'retail',hq:'diner'},
 {id:'threads',name:'Threads',type:'clothing',c:'#e695d7',icon:'T',sector:'retail',hq:'clothes'},
 {id:'sae',name:'S.A.E. Electronics',type:'electronics',c:'#55d5ee',icon:'E',sector:'technology',hq:'phone'},
 {id:'first',name:'First City Bank',type:'bank',c:'#e1d399',icon:'$',sector:'property',special:'bank'},
 {id:'chop',name:'Chop Shop',type:'repair',c:'#b6d773',icon:'R',sector:'transport',hq:'chop'},
 {id:'dealer',name:'Vehicle Dealerships',type:'dealership',c:'#a7d9c8',icon:'D',sector:'transport'},
 {id:'ammo',name:'Ammo & Supply',type:'guns',c:'#ee9361',icon:'A',sector:'retail',hq:'guns'},
 {id:'meridian',name:'Meridian Health',type:'clinic',c:'#ff7287',icon:'+',sector:'retail'},
 {id:'juniper',name:'Juniper Coffee',type:'cafe',c:'#d6b78a',icon:'C',sector:'retail'},
 {id:'harbor',name:'Harbor Pharmacy',type:'pharmacy',c:'#95d3e2',icon:'+',sector:'retail'},
 {id:'fuel',name:'Fuel & Go',type:'market',c:'#f3c76d',icon:'F',sector:'retail'}
];
const brands=new Map(BRANDS.map(b=>[b.id,b])),locations=[],byId=new Map(),usedOwners=new Set(),usedLots=new Set(),districtNames=[...G.neighborhoods];
function chooseOwner(d,x,z){const aliases={'Lakeside':'Northeast Lakeside','Eastside Commons':'Projects','Vista Gardens':'Projects','Harbor View':'Suburbs','Civic District':'Suburbs'},all=POP.filter(r=>r.role==='civilian'&&!['judge','retired','unemployed','student'].includes(r.job)&&!usedOwners.has(r.id)),locale=all.filter(r=>r.district===(aliases[d]||d));const owners=locale.length?locale:all,score=r=>Math.hypot((DISTRICT_CENTERS[r.district]?.[0]||0)-x,(DISTRICT_CENTERS[r.district]?.[1]||0)-z)+(r.job==='retail worker'||r.job==='office worker'||r.job==='service worker'?0:3);owners.sort((a,b)=>score(a)-score(b)||a.id-b.id);const fallback=POP.filter(r=>r.role==='civilian'&&r.job!=='judge').sort((a,b)=>score(a)-score(b)||a.id-b.id).slice(0,12);const owner=owners[0]||fallback[Math.abs(Math.round(x*13+z*29))%Math.max(1,fallback.length)];if(owner)usedOwners.add(owner.id);return owner}
const hints={liquor:'Liquor store',grocery:'Groceries',restaurant:'Food',clothing:'Clothing',electronics:'Electronics',bank:'Bank',repair:'Auto service',dealership:'Vehicle dealership',guns:'Equipment',clinic:'Health',cafe:'Coffee',pharmacy:'Pharmacy',market:'Market',office:'Office',bookstore:'Books',hardware:'Hardware',hotel:'Hotel',gym:'Fitness',gallery:'Gallery',beach:'Beach',pawn:'Pawn shop',salon:'Hair salon'};
function deriveType(b){if(b.businessType)return b.businessType;const n=b.name||'';return /pawn/i.test(n)?'pawn':/salon|hair|barber/i.test(n)?'salon':/pharmacy/i.test(n)?'pharmacy':/clinic|health/i.test(n)?'clinic':/cafe|coffee|bakery/i.test(n)?'cafe':/deli|diner|restaurant/i.test(n)?'restaurant':/auto|repair/i.test(n)?'repair':/hardware/i.test(n)?'hardware':/book/i.test(n)?'bookstore':/tailor|clothing/i.test(n)?'clothing':/gallery|florist/i.test(n)?'gallery':/bank/i.test(n)?'bank':/grocer|market/i.test(n)?'grocery':'market'}
const branchTag=(r)=>r.ownership==='franchise'?'Independent franchise':r.ownership==='company'?'Company-owned branch':r.ownership==='flagship'?'Flagship':'Independent local business';
function register({id,door,name,address,district,brand,businessType,building,placeId,ownership}){
 const owner=chooseOwner(district,door.x,door.z),brandId=brand?.id||id,kind=businessType||brand?.type||'market';
 if(ownership==='independent'&&building&&!building.specialId&&!building.resort&&!building.countyTown){const personal=(owner?.name||'Local Proprietor').split(' ')[0],suffix={liquor:'Liquor Store',pawn:'Pawn & Trade',salon:'Hair Studio',grocery:'Fresh Market',market:'General Store',restaurant:'Kitchen',cafe:'Coffee House',pharmacy:'Pharmacy',bookstore:'Books',hardware:'Hardware',clothing:'Clothing',repair:'Auto Service',clinic:'Clinic',gallery:'Gallery',gym:'Fitness',hotel:'Inn',office:'Offices',beach:'Beach Cafe'}[kind]||hints[kind]||'Shop';name=`${personal}’s ${suffix} · ${district} ${building.houseNumber||building.id.split('-').at(-1)}`;building.name=name}
 const row={id,name,address,district,x:door.x,z:door.z,kind:'store',businessType:kind,category:hints[kind]||kind,brandId,brand:brand?.name||name,ownership,ownerId:owner?.id,ownerName:owner?.name||'Local proprietor',color:brand?.c||'#b7c3c8',icon:brand?.icon||'·',placeId,sector:brand?.sector||'retail'};
 row.ownershipLabel=branchTag(row);row.legalOwner=ownership==='company'||ownership==='flagship'?row.brand+' Holdings':row.ownerName;if(building){building.businessType=kind;building.business=row;building.branchId=id;building.ownerId=row.ownerId;building.ownerName=row.ownerName;}
 locations.push(row);byId.set(id,row);return row;
}
for(const brand of BRANDS){
 const p=brand.hq&&PLACES[brand.hq],b=brand.special&&G.specialStorefronts[brand.special];
 if(p?.door){register({id:'flagship-'+brand.id,door:p.door,name:brand.name,address:'Original city location',district:'Downtown',brand,placeId:brand.hq,ownership:'flagship'})}
 else if(b){register({id:b.id,door:b.door,name:brand.name,address:b.address,district:b.district,brand,building:b,ownership:'flagship'});usedLots.add(b.id)}
}
// Keep original mission/special sites at the same coordinates and reuse ordinary plots.
// The nearest building need not already be commercial: a low vacant-style lot can become
// a real shop, still using its original collision geometry, entry door and save ID.
const schedules={
 'Northeast Lakeside':['corner','burger','threads','sae','first','meridian','juniper'],
 'Lakeside':['corner','burger','threads','sae','first','meridian','juniper'],
 'Northgate Commons':['corner','burger','sae','threads','first','harbor','ammo'],
 'North Ridge':['corner','burger','chop','fuel','ammo','first'],
 'Cypress Park':['corner','burger','juniper','harbor','threads'],
 'Westhaven':['corner','burger','threads','sae','first','chop','meridian'],
 'Pinewood Reserve':['corner','juniper','harbor','fuel'],
 'Sunset Acres':['corner','burger','sae','threads','first','chop','ammo'],
 'Grand Market':['corner','burger','threads','sae','first','harbor','ammo'],
 'Seabreeze Beach':['corner','burger','juniper','threads','harbor'],
 'Marina Beach':['corner','burger','juniper','threads','first'],
 'Eastside Commons':['corner','burger','sae','threads','meridian'],
 'Vista Gardens':['corner','burger','juniper','first','harbor'],
 'Harbor View':['corner','burger','sae','chop','fuel','ammo'],
 'Civic District':['corner','burger','first','meridian'],
 'Maple Heights':['corner','burger','threads','sae','harbor'],
 'Foundry Quarter':['corner','burger','chop','fuel','ammo','first'],
 'Westwood':['corner','burger','sae','threads','first','meridian']
};
const safeLots=buildings.filter(b=>!b.countyTown&&!b.specialId&&!b.parts.some(p=>reserved.has(p))&&b.h<23&&b.kind!=='courthouse'&&Math.hypot(b.x-308,b.z-39)>16&&!G.blocked(b.door.x,b.door.z,.52));
for(const d of districtNames){
 const plan=schedules[d.name]||['corner','burger','threads','sae','harbor'],assigned=[];
 for(const [i,bid] of plan.entries()){
 const brand=brands.get(bid),angle=(i/plan.length)*Math.PI*2,tx=d.x+Math.sin(angle)*36,tz=Math.min(146,d.z+Math.cos(angle)*36);
 const pool=safeLots.filter(b=>!usedLots.has(b.id)&&(!b.serviceLot||b.district===d.name)&&Math.hypot(b.x-d.x,b.z-d.z)<128&&(b.district===d.name||Math.hypot(b.x-d.x,b.z-d.z)<77));
 const distance=b=>Math.hypot(b.x-tx,b.z-tz)+(b.kind==='store'?0:16)+(assigned.some(a=>Math.hypot(b.x-a.x,b.z-a.z)<23)?34:0);
 const b=pool.sort((a,b)=>distance(a)-distance(b)||a.id.localeCompare(b.id))[0];if(!b)continue;
 usedLots.add(b.id);assigned.push(b);b.kind='store';b.name=brand.name+' · '+d.name;b.district=d.name;b.businessType=brand.type;b.brandColor=brand.c;b.brandName=brand.name;
 register({id:b.id,door:b.door,name:b.name,address:b.address,district:d.name,brand,building:b,ownership:(i+d.name.length)%5===0?'company':'franchise'});
 }
}
for(const b of buildings.filter(b=>b.kind==='store'&&!b.business&&!b.parts.some(p=>reserved.has(p)))){
 const existingType=deriveType(b),type=existingType==='market'&&!b.serviceLot&&!b.specialId&&buildings.indexOf(b)%5===0?'liquor':existingType;if(b.name==='Local business')b.name=b.district+' '+(hints[type]||'Shop')+' '+b.houseNumber;
 // Co-located special storefronts keep their existing interaction handlers.
 register({id:b.id,door:b.door,name:b.name,address:b.address,district:b.district,businessType:type,building:b,ownership:'independent'});
}
for(const d of DEALERS)register({id:d.id,door:d.access,name:d.name,address:d.address,district:d.district,businessType:'dealership',brand:brands.get('dealer'),ownership:'independent'});
const ledger=id=>{const row=byId.get(id);if(!row)return null;const e=(G.s.businessLedger??={})[id]??={visits:0,sales:0,revenue:0,royalties:0,ownerRevenue:0};return e};
function recordSale(id,amount){const row=byId.get(id),v=Math.round(Number(amount)||0);if(!row||v<=0)return false;const e=ledger(id),royalty=row.ownership==='franchise'?Math.floor(v*.08):0;e.sales++;e.revenue+=v;e.royalties+=royalty;e.ownerRevenue+=v-royalty;return true}
function nearby(x,z,kind){return locations.filter(b=>!kind||b.businessType===kind||b.brandId===kind).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))}
function about(row,back){const stats=ledger(row.id),details=()=>[row.ownershipLabel+' · '+row.ownerName,'Legal owner: '+row.legalOwner,row.address+' · '+row.district,'Recorded visits '+stats.visits+' · sales '+stats.sales+' · revenue $'+stats.revenue].join('\n');panel(row.name,details(),[['Navigate here',()=>{G.nav?.activate(row,{remember:true,replaceCurrent:!!G.ride});save();say('Route set to '+row.name)}],...(back?[['Back to directory',back]]:[])])}
function directory(){const h=G.hero.position,rows=nearby(h.x,h.z).slice(0,18);panel('City businesses','Find a nearby branch, inspect the local owner and set an actual GPS route.',[['Browse all brands',()=>panel('Brands','Select a brand to see all locations.',BRANDS.map(b=>[b.name,()=>panel(b.name,'Choose a branch',locations.filter(r=>r.brandId===b.id).map(r=>[r.district+' · '+r.ownerName,()=>about(r,directory)]))]))],...rows.map(row=>[row.name+' · '+Math.round(Math.hypot(row.x-h.x,row.z-h.z))+'m',()=>about(row,directory)])])}
const operatorShop=new Map(locations.filter(r=>r.ownership==='franchise'||r.ownership==='company').map(r=>[r.ownerId,r]));
G.businessDirectory={brands:BRANDS,locations,byId,operatorShop,nearby,ledger,recordSale,visit:id=>{const e=ledger(id);if(e)e.visits++},about,open:directory};
let businessEvents=false;G.hooks.push(()=>{if(!businessEvents&&G.events?.on){businessEvents=true;G.events.on('business-sale',e=>recordSale(e.businessId,e.amount));G.events.on('shopping',e=>{if(e.businessId)recordSale(e.businessId,e.amount||e.total)});}});
(G.phoneApps||=[]).push(['▣','Businesses','#227968',()=>{G.hustle?.close?.();directory()}]);
const nonbusiness=buildings.filter(b=>!b.business).map(b=>({id:b.id,name:b.name,address:b.address,district:b.district,kind:b.kind==='store'?'place':b.kind,businessType:b.businessType,x:b.door.x,z:b.door.z}));
G.addressBook=[...locations,...nonbusiness,...G.landmarks.map((l,i)=>({...l,id:'landmark-'+i,address:l.name,district:l.name}))];
installDealerships(G,{cars,spawnCar,solids,say,panel,save});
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
const btn=document.createElement('button');btn.textContent='🎨 Customs';btn.style.cssText='position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:6';btn.hidden=true;document.body.append(btn);
btn.onclick=()=>G.car?custom():say('Visit a vehicle dealership to buy a car.');
/* per frame */
G.hooks.push((dt,t)=>{if(!G.playing)return;
 for(const c of cars)if(c.g.parent&&!c.dead)detail(c);
 const d=PLACES.chop.door,at=(G.car?.g||G.ride?.g||G.hero).position,atChop=Math.hypot(d.x-at.x,d.z-at.z)<14;btn.hidden=!atChop||!G.car;btn.textContent='🎨 Customs';

});
/* cocky people, real punches, weapons, and a gas station shop */
const TALK=['"You looking at something?"','"Watch where you walking."','"Say it with your chest."','"This MY block."','"Keep it moving, tough guy."'];
let talkT=6;
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;talkT-=dt;
 for(const n of G.people||[]){if(n.down||n.held||n.activityOverride||n.g.parent!==G.scene||n.g.visible===false||n.cop)continue;const d=n.g.position.distanceTo(h);
  if(n.angry){if(n.armed===undefined){n.armed=Math.random()<.3;if(n.armed)bx(n.g.arms[1],'#9aa2ad',0,-.95,.25,.08,.08,.65)}
   const c=n.cool||0,wind=c>.6?0:c>.2?1:2; /* guard up, pull back, swing */
   n.g.arms[0].rotation.x=wind===2?-.6:-1.3;n.g.arms[1].rotation.x=wind===0?-1.1:wind===1?.9:-1.9;n.g.rotation.x=wind===2?.18:0;
   if(n.armed&&d<2.2&&c>0&&c<.05&&G.los(n.g.position,h)){if(G.injury)G.injury.damagePlayer(8,{source:'npc',actorId:n.rid,region:'core',from:n.g.position,message:'Lost that fight.'});else{G.s.hp=(G.s.hp??100)-8;if(G.s.hp<=0)G.hospital?.('Lost that fight.')}}}
  else{if(n.g.rotation.x===.18)n.g.rotation.x=0;if(talkT<=0&&d<3&&!G.car){talkT=14;say(`${n.name}: ${pick(TALK)}`,2.5);}}}
 if(!G.car&&!G.ride&&Math.abs(h.y)<1.45&&Math.hypot(gas.x-h.x,gas.z-h.z)<5)G.action={label:'Gas station',run:()=>panel('Fuel & Go','Snacks, pocket supplies and car care.',[['Lighter — $3',()=>G.lighter?.buy()],['Snack and drink — $6',()=>{if(G.s.cash<6)return say('Short on cash.');G.s.cash-=6;G.s.hp=Math.min(100,(G.s.hp??100)+35);say('+35 health')}],['Repair nearest car — $40',()=>{const c=cars.find(c=>!c.dead&&c.g.position.distanceTo(h)<20);if(!c)return say('Park your car closer.');if(G.s.cash<40)return say('You need $40.');G.s.cash-=40;c.hp=Math.max(c.hp,100);say('Car fixed.')}]])}});

// Fictional Eastside residential corridor, loosely inspired by public North Miami
// streetscape planning (not a survey or copy of an occupied residential address).
// Existing road graph, lot ids, home door and story parking coordinates are unchanged.
function installEastsideStreets(){
 const mainX=242,segments=[],batches=new Map(),streetBits=[],owned=new Set(),polePoints=[];
 const addSeg=(axis,x,z,main=false)=>{segments.push({axis,x,z,main});owned.add(axis+':'+x+','+z)};
 for(const z of [-132,-88,-44]){addSeg('ns',mainX,z,true);addSeg('ns',198,z)}
 for(const z of [-110,-66])for(const x of [220,264])addSeg('ew',x,z);
 const key=(axis,x,z)=>axis+':'+x+','+z;
 const paint={asphalt:'#555a5c',curb:'#b9b5a7',walk:'#d3ccc0',joint:'#aba79e',grass:'#788955',yellow:'#d8b758',white:'#e9e6d9',gutter:'#a0a1a0',verge:'#64764d',wood:'#756852',metal:'#555d5b',leaf:'#4c7841',leafDark:'#345a36',wire:'#4e514d',sign:'#497d63'};
 const matsLocal=Object.fromEntries(Object.entries(paint).map(([k,c])=>[k,new T.MeshStandardMaterial({color:c,roughness:.88,metalness:k==='metal'?.18:0})]));
 // Small custom stamped asphalt texture avoids importing a large image or distant
 // road GLB. Color variations are deterministic and no unique private facade is mapped.
 const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#888783';ctx.fillRect(0,0,128,128);let seed=2137;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<1000;i++){const v=95+Math.floor(rand()*79);ctx.fillStyle='rgba('+v+','+v+','+(v-3)+',.24)';ctx.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2)}const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1,3);matsLocal.asphalt.map=tex;
 const add=(kind,x,y,z,w,h,d,yaw=0)=>{const chunk=area(x,z),id=chunk.uuid+':'+kind;let row=batches.get(id);if(!row){row={chunk,kind,parts:[]};batches.set(id,row)}row.parts.push({x,y,z,w,h,d,yaw});return {x,z}};
 const local=(s,side,along)=>s.axis==='ns'?{x:s.x+side,z:s.z+along}:{x:s.x+along,z:s.z+side};
 const stripe=(s,kind,side,along,width,length,y=.052,h=.016)=>{const q=local(s,side,along);return add(kind,q.x,y,q.z,s.axis==='ns'?width:length,h,s.axis==='ns'?length:width)};
 for(const segment of segments){const s=segment;stripe(s,'asphalt',0,0,11.95,29.5,.029,.024); // below existing striped crossing geometry
  if(s.main){stripe(s,'yellow',-.19,0,.12,28.7);stripe(s,'yellow',.19,0,.12,28.7)}
  else for(const a of [-11,-3,5,12])stripe(s,'yellow',0,a,.11,3.0);
  for(const sign of [-1,1]){
   // Two live travel lanes use the existing ±2.3-centre routes. Outside bands
   // are genuine curb parking/turn access, not extra through lanes that would
   // overlap the persisted parking registry.
   stripe(s,'gutter',sign*5.93,0,.19,29.5,.049,.022);
   stripe(s,'curb',sign*6.14,0,.29,30.5,.116,.17);
   stripe(s,'walk',sign*7.32,0,2.08,30.8,.112,.12);
   stripe(s,'grass',sign*9.22,0,1.65,30.1,.083,.06);
   for(const a of [-12,-8,-4,0,4,8,12])stripe(s,'joint',sign*7.32,a,2.06,.035,.18,.008);
   // Stop bar before the retained signal-controlled crosswalk, not over it.
   stripe(s,'white',sign*2.15,sign*14.15,3.5,.24,.054,.018);
   if(s.main)for(const a of [-11,-3,5,12])stripe(s,'white',sign*3.42,a,.10,2.8);
  }
 }
 // Paint the actual reusable curb-space registry, with matching center and
 // heading; no parking slot is moved or added to a conflicting travel lane.
 const slots=G.traffic?.parking?.nearby({x:220,z:-88},105)||[],renderedSlots=[];
 for(const slot of slots){const dx=slot.edge[0].x-slot.edge[1].x,dz=slot.edge[0].z-slot.edge[1].z,axis=Math.abs(dx)>Math.abs(dz)?'ew':'ns',x=(slot.edge[0].x+slot.edge[1].x)/2,z=(slot.edge[0].z+slot.edge[1].z)/2;if(!owned.has(key(axis,x,z))||!G.traffic.poseClear({kind:{}},slot,slot.yaw)||!G.traffic.free(slot.approach,slot.align,.8))continue;const fx=Math.sin(slot.yaw),fz=Math.cos(slot.yaw),right={x:Math.cos(slot.yaw),z:-Math.sin(slot.yaw)};const along=(d)=>({x:slot.x+fx*d,z:slot.z+fz*d});
  for(const d of [-3.0,3.0]){const q=along(d);add('white',q.x,.054,q.z,2.02,.016,.095,slot.yaw)}
  const q={x:slot.x+right.x*.94,z:slot.z+right.z*.94};add('white',q.x,.054,q.z,.095,.016,5.9,slot.yaw);renderedSlots.push(slot.id)
 }
 // Palms with low-poly arching fronds, green verge and spaced utility poles
 // are generic regional cues. Positions are validated against existing walls.
 const trunkGeo=new T.CylinderGeometry(.13,.24,5.7,7),frondGeo=new T.BufferGeometry(),vertices=new Float32Array([0,0,0,.34,.08,.8,.16,-.04,1.66,0,-.55,2.6,-.16,-.04,1.66,-.34,.08,.8]);frondGeo.setAttribute('position',new T.BufferAttribute(vertices,3));frondGeo.setIndex([0,1,2,0,2,4,0,4,5,2,3,4]);frondGeo.computeVertexNormals();const palmMat=new T.MeshStandardMaterial({color:'#4c7841',side:T.DoubleSide,roughness:.93}),trunkMat=matsLocal.wood;
 function palm(x,z,n){if(G.blocked(x,z,.39)||G.isWater?.(x,z)||Math.hypot(x-PLACES.home.door.x,z-PLACES.home.door.z)<7)return;const g=new T.Group();g.name='Eastside streetscape palm';g.position.set(x,.12,z);const trunk=new T.Mesh(trunkGeo,trunkMat);trunk.position.y=2.85;trunk.rotation.z=(n%2?.065:-.055);g.add(trunk);for(let i=0;i<7;i++){const leaf=new T.Mesh(frondGeo,palmMat);leaf.rotation.y=i*Math.PI*2/7+n*.37;leaf.position.y=5.65;leaf.scale.set(1.15,1,.88+(i%3)*.11);g.add(leaf)}area(x,z).add(g);solids.push({x,z,w:.2,d:.2});streetBits.push(g)}
 for(const [i,z] of [-143,-130,-116,-99,-86,-72,-55,-42,-29].entries())palm(mainX-(i%3===0?8.95:8.82),z,i);
 for(const [i,z] of [-132,-88,-44].entries()){
  const x=mainX+7.94;if(!G.blocked(x,z,.21)){add('wood',x,3.6,z,.22,7.2,.22);add('wood',x,6.85,z,2.0,.13,.14);for(const side of [-.8,.8])add('metal',x+side,7.02,z,.16,.2,.13);solids.push({x,z,w:.14,d:.14});polePoints.push({x,z,y:7.03})}
  palm(198-8.75,z+8,i+9);
 }
 // Overhead lines are decorative generic streetscape elements, not utility or
 // security-service mapping. Build low-poly sagging segments only in this corridor.
 const wireGeo=new T.CylinderGeometry(.025,.025,1,4);
 for(let i=1;i<polePoints.length;i++)for(const dx of [-.78,.78]){const a=polePoints[i-1],b=polePoints[i];for(let j=0;j<6;j++){const t=j/6,k=(j+1)/6,p=new T.Vector3(a.x+dx,a.y-.75*Math.sin(Math.PI*t),a.z+(b.z-a.z)*t),q=new T.Vector3(b.x+dx,b.y-.75*Math.sin(Math.PI*k),a.z+(b.z-a.z)*k),v=q.clone().sub(p),m=new T.Mesh(wireGeo,matsLocal.wire);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());m.scale.y=v.length();area(m.position.x,m.position.z).add(m);streetBits.push(m)}}
 // Street names are fictional and stable, directional signs align to actual
 // intersection crossings. No replica address or real home number is included.
 const signGeo=new T.PlaneGeometry(2.8,.52),signMats=new Map();
 function signMat(text){if(signMats.has(text))return signMats.get(text);const cv=document.createElement('canvas');cv.width=256;cv.height=64;const g=cv.getContext('2d');g.fillStyle='#3f765b';g.fillRect(0,0,256,64);g.strokeStyle='#e5e5d2';g.lineWidth=4;g.strokeRect(3,3,250,58);g.fillStyle='#fff9dd';g.font='bold 28px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,32,238);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide});signMats.set(text,m);return m}
 for(const [i,z] of [-110,-66].entries()){const x=mainX-8.55,pz=z+8.7;if(G.blocked(x,pz,.22))continue;add('metal',x,1.63,pz,.11,3.25,.11);for(const [label,y,yaw] of [['SIXTH AVE',3.22,0],['E '+(14+i)+' ST',2.79,Math.PI/2]]){const m=new T.Mesh(signGeo,signMat(label));m.position.set(x,y,pz);m.rotation.y=yaw;area(x,pz).add(m);streetBits.push(m)}}
 // Shared instance batches per existing LOD chunk, so the corridor adds no global
 // render pass and can unload completely while the player is inside a building.
 for(const {chunk,kind,parts} of batches.values()){const m=new T.InstancedMesh(unit,matsLocal[kind],parts.length),o=new T.Object3D();m.name='Eastside streetscape '+kind;m.userData.cityNeighborhoodStreet=true;parts.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.yaw,0);o.scale.set(p.w,p.h,p.d);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();chunk.add(m);streetBits.push(m)}
 // Existing nearby residential lots keep exact collision/habitat heights, IDs,
 // doors and ownership; their warm stucco colors make the low-rise frontages
 // read as a coherent neighborhood rather than the downtown glass palette.
 const facadeColors=[['#d9c2a4','#a49786','#bcb39b','#8badae'],['#c1c7aa','#899a83','#d9d6be','#7e9ba2'],['#e2d3b7','#ad947d','#c9b59a','#748e99'],['#cabbb0','#97827a','#ded2bf','#88a1a7'],['#bfd0cd','#849997','#d6ddd0','#87a6b1']];let fronts=0;
 for(const b of buildings){if(b.x<175||b.x>289||b.z<-154||b.z>-22||b.specialId||b.parts?.some(o=>PLACES.home.shellParts.includes(o))||!['apartment','house'].includes(b.kind))continue;b.streetPalette=facadeColors[(fronts++)%facadeColors.length];b.streetStyle='coastal-stucco'}
 G.roadNetwork.streetProfiles??=[];G.roadNetwork.streetProfiles.push({id:'eastside-sixth-avenue',axis:'ns',center:mainX,min:-154,max:-22,travelLanes:2,outerUse:'curb-parking-and-turn-access',halfWidth:6,preservedGraph:true});
 G.neighborhoodStreet={name:'Eastside Sixth Avenue',segments,paintedSlots:renderedSlots,ownsRoad:(x,z,axis)=>owned.has(key(axis,x,z)),stats:()=>({segments:segments.length,parkingBays:renderedSlots.length,residentialFrontages:fronts,palms:streetBits.filter(o=>o.name==='Eastside streetscape palm').length,utilityPoles:polePoints.length,batches:batches.size,home:{x:PLACES.home.x,z:PLACES.home.z,door:{...PLACES.home.door}}})};
}
installEastsideStreets();
