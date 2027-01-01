// Walk-in safehouse and stores: sleep to save, try things on, carts, shoplifting, bags, trunk.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,person,walk,move,say,save,panel} from './city3d.js?v=325';
import {registerLandmark,enterLandmark,exitLandmark,insideLandmark,pointIn} from './city-landmarks.js?v=325';
import {cars} from './city-cars.js?v=325';
import {attachBathroom,attachMirror} from './city-fixtures.js?v=325';
import {installWardrobe,SLOTS,normalizeLook} from './city-wardrobe.js?v=325';
import {installFittingPreview} from './city-fitting-preview.js?v=325';
import {isPhone} from './city-device-core.js?v=325';
import {installStoreRooms} from './city-store-rooms.js?v=325';
const unit=new T.BoxGeometry(1,1,1),mats={};
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const S=()=>G.s,inv=()=>S().items||=[],trunk=()=>S().trunk||=[];
const CAP={none:4,backpack:14,duffel:30},cap=()=>CAP[S().bag||'none'];
/* goods */
const shirt=(name,c,price)=>({name,price,type:'shirt',c}),hat=(name,c,price)=>({name,price,type:'hat',c}),shades=(name,c,price)=>({name,price,type:'glasses',c}),bag=(name,id,c,price)=>({name,price,type:'bag',id,c}),um=(name,c,price)=>({name,price,type:'umbrella',c}),food=(name,c,price,hp)=>({name,price,type:'food',c,hp});
const THREADS=[shirt('Black hoodie','#17181d',25),shirt('White tee','#e8e8e8',15),shirt('Red jersey','#c0242f',30),shirt('Designer jacket','#7a4bd1',80),hat('Black cap','#111111',12),hat('Red beanie','#b51f2a',10),shades('Dark shades','#050505',18),shades('Gold frames','#d4a72c',60),bag('Backpack','backpack','#2d5f9a',45),bag('Duffel bag','duffel','#3b4a2a',90)];
const WARDROBE_EXTRAS=[
 {name:'Indigo jeans',type:'pants',c:'#294b80',price:28},{name:'Olive cargo pants',type:'pants',c:'#5c683f',price:32},{name:'Black trousers',type:'pants',c:'#18191e',price:30},{name:'Khaki pants',type:'pants',c:'#bda47b',price:26},
 {name:'White sneakers',type:'shoes',c:'#f4f1ea',price:25},{name:'Black boots',type:'shoes',c:'#1a1917',price:40},{name:'Red high-tops',type:'shoes',c:'#b22f36',price:36},{name:'Brown dress shoes',type:'shoes',c:'#68462f',price:33},
 {name:'Black belt',type:'belt',c:'#201b18',price:12},{name:'Brown belt',type:'belt',c:'#765537',price:12},{name:'Silver chain',type:'necklace',c:'#c8ccd0',price:32},{name:'Gold chain',type:'necklace',c:'#d5a837',price:65},{name:'Charcoal face covering',type:'mask',c:'#2e343e',price:14},{name:'Blue cloth face covering',type:'mask',c:'#345578',price:16}
];
const GOODS=[um('Blue umbrella','#1fa6e0',12),um('Black umbrella','#14141a',15),um('Pink umbrella','#ff5fb0',15),um('Gold umbrella','#e2b23a',35),food('Chips','#e8a22c',3,10),food('Soda','#c8253a',2,8),food('Sandwich','#c9a06a',7,30),food('Energy drink','#35d07f',5,18),bag('Backpack','backpack','#7a2d2d',45),shades('Cheap shades','#222222',6)];
/* the look */
const worn=new T.Group(),headwear=new T.Group(),wornBag=new T.Group();worn.name='Worn outfit';headwear.name='Headwear and eyewear';wornBag.name='Worn backpack or duffel';G.hero.add(worn,wornBag);G.hero.h7.head.add(headwear);let shown='',previewLook=null,previewItem=null;const fitting=installFittingPreview(G);
const defaultMaterials=new Map();G.hero.traverse(m=>{if(m.isMesh&&(/H7 hips| thigh| knee cap| calf| ankle block| shoe heel| toe shoe| toe [1-5]$/.test(m.name)))defaultMaterials.set(m,m.material)});
function clothingMaterial(c){return mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.76})}
function clearWear(group){group.traverse(o=>{if(o.isMesh&&o.geometry!==unit)o.geometry.dispose()});group.clear()}
function dress(look){const s=S(),l=normalizeLook(look||previewLook||s.look||{}),top=previewItem?.type==='shirt'&&previewItem.c===l.shirt?previewItem:(s.wardrobe||[]).find(o=>o.type==='shirt'&&o.c===l.shirt),style=(top?.name||'').toLowerCase(),bottom=previewItem?.type==='pants'&&previewItem.c===l.pants?previewItem:(s.wardrobe||[]).find(o=>o.type==='pants'&&o.c===l.pants),shorts=/\bshorts\b/i.test(bottom?.name||''),online=G.onlineMode?G.hero.h7.profile:null,key=JSON.stringify([l,s.bag,s.bagColor,s.fit,style,shorts,online?.shirt,online?.pants,online?.shoe]);wornBag.visible=!(G.car||G.ride)||!!(G.car||G.ride)?.kind?.bike;const expected=l.shirt||online?.shirt||({Streetwear:'#22b8a6',Designer:'#d9b23a'}[s.fit]||'#d96b2b');if(key===shown&&G.hero.children[0]?.material===clothingMaterial(expected))return;shown=key;clearWear(worn);clearWear(headwear);clearWear(wornBag);
 const torso=[G.hero.children[0],G.hero.arms[0].children[0],G.hero.arms[1].children[0]];const defaultShirt=online?.shirt||(s.fit==='Streetwear'?'#22b8a6':s.fit==='Designer'?'#d9b23a':'#d96b2b'),c=l.shirt||defaultShirt;for(const m of torso){if(!m?.material)continue;m.material=clothingMaterial(c)}
 const long=/hoodie|jacket/.test(style);for(const a of G.hero.h7.arms){for(const name of ['forearm','elbow joint']){const m=a.g.getObjectByName((a===G.hero.h7.arms[0]?'left':'right')+' '+name);if(m)m.material=long?clothingMaterial(c):a.palm.material}}
 if(style.includes('hoodie')){const hood=new T.Mesh(new T.SphereGeometry(1,9,6),clothingMaterial(c));hood.position.set(0,1.66,-.155);hood.scale.set(.22,.18,.13);worn.add(hood);bx(worn,c,0,1.16,.176,.30,.12,.035);for(const sign of [-1,1])bx(worn,'#87909a',sign*.055,1.48,.181,.019,.20,.018)}
 else if(style.includes('jacket')){bx(worn,'#222831',0,1.31,.175,.035,.55,.023);for(const sign of [-1,1]){const lapel=bx(worn,c,sign*.09,1.55,.176,.10,.19,.045);lapel.rotation.z=sign*.30}bx(worn,'#b0a9a2',0,1.48,.197,.038,.035,.026)}
 else if(style.includes('jersey')){for(const sign of [-1,1])bx(worn,'#e9e5dc',sign*.21,1.50,.171,.038,.24,.025);bx(worn,'#e9e5dc',0,1.30,.175,.095,.07,.018)}
 else if(style.includes('tee')){bx(worn,c,0,1.61,.142,.23,.055,.10)}
 for(const [m,original] of defaultMaterials){const isShoe=/ shoe heel| toe shoe| toe [1-5]$/.test(m.name),col=isShoe?(l.shoes||online?.shoe):(l.pants||online?.pants);m.material=shorts&&/ knee cap| calf| ankle block/.test(m.name)?G.hero.h7.arms[0].palm.material:col?clothingMaterial(col):original}
 if(l.hat){const top=new T.Mesh(new T.SphereGeometry(.5,10,8,0,Math.PI*2,0,Math.PI*.54),clothingMaterial(l.hat));top.position.set(0,.175,0);top.scale.set(.46,.27,.45);headwear.add(top);bx(headwear,l.hat,0,.19,.18,.40,.05,.35)}
 if(l.glasses){for(const x of [-.1,.1])bx(headwear,l.glasses,x,.04,.219,.15,.08,.04);bx(headwear,l.glasses,0,.045,.219,.08,.02,.03)}
 if(l.mask){const cloth=new T.Mesh(new T.SphereGeometry(1,10,6),clothingMaterial(l.mask));cloth.name='Cosmetic face covering';cloth.position.set(0,-.076,.156);cloth.scale.set(.138,.095,.068);headwear.add(cloth);for(const dx of [-.13,.13])bx(headwear,l.mask,dx,-.047,.123,.025,.032,.10)}
 if(l.belt){bx(worn,l.belt,0,.93,0,.55,.085,.375);bx(worn,'#b8b5ae',0,.93,.203,.1,.07,.04)}
 if(l.necklace){for(const sign of [-1,1]){const m=bx(worn,l.necklace,sign*.075,1.55,.195,.034,.31,.027);m.rotation.z=sign*.48}bx(worn,l.necklace,0,1.40,.212,.06,.085,.03)}
 if(s.bag==='backpack'){const col=/^#[0-9a-f]{6}$/i.test(s.bagColor||'')?s.bagColor:'#243b5a';bx(wornBag,col,0,1.35,-.30,.50,.66,.30);bx(wornBag,'#13243b',0,1.22,-.47,.42,.31,.10);for(const dx of [-.24,.24]){bx(wornBag,'#1c2b37',dx,1.45,.197,.055,.51,.04);bx(wornBag,'#303d48',dx,1.67,-.03,.068,.05,.46)}}
 if(s.bag==='duffel'){const col=/^#[0-9a-f]{6}$/i.test(s.bagColor||'')?s.bagColor:'#3b4a2a';bx(wornBag,col,.39,.95,-.13,.34,.41,.72);const strap=bx(wornBag,'#26343b',.13,1.37,.21,.055,.66,.038);strap.rotation.z=.54}
}
installWardrobe({apply:()=>{previewLook=null;previewItem=null;shown='';dress()},inspect:()=>{panel('Your outfit','Front, side and rear views of your actual equipped clothing.',[['Back to wardrobe',()=>G.wardrobe.closet()]]);fitting.attach(document.getElementById('panel'),'Current owned outfit')}});
/* rooms */
const R={};
function room(id,i,w,d,floor,walls){const m={id,kind:id==='store'?'grocery':id,x:600+i*60,z:0,w,d,solids:[],spots:[],g:new T.Group()};m.g.position.set(m.x,0,0);G.scene.add(m.g);rooms.push(m);R[id]=m;
 bx(m.g,floor,0,0,0,w*2,.1,d*2);bx(m.g,walls,0,2,-d,w*2,4,.3);bx(m.g,walls,-w,2,0,.3,4,d*2);bx(m.g,walls,w,2,0,.3,4,d*2);bx(m.g,walls,0,.2,d,w*2,.4,.3);bx(m.g,'#2bd56f',0,.12,d-.8,2.2,.06,1.2);return m}
const solid=(m,c,x,z,sx,sz,h,y)=>{bx(m.g,c,x,y??h/2,z,sx,h,sz);m.solids.push({x:m.x+x,z,w:sx/2,d:sz/2})};
const spot=(m,x,z,label,run)=>m.spots.push({x:m.x+x,z,label,run});
/* safehouse */
const home=room('home',0,8,7,'#6b4a30','#8a7b68');
bx(home.g,'#7a2630',0,.1,.5,6,.04,4);
solid(home,'#3a2a1c',-6,-4.6,3.2,4,.5);const homeBed=bx(home.g,'#d9d4c8',-6,.65,-4.6,2.9,.35,3.7);G.cityFixtures.registerObject({id:'home:bed',type:'bed',mesh:homeBed,passive:true,actions:{rest:{label:'Sleep and save',duration:.20,run:a=>{if(a===G.hero)sleep();return true}}}});bx(home.g,'#31589a',-6,.86,-3.8,2.95,.12,2.1);bx(home.g,'#f4f1ea',-6,.95,-6,1.9,.25,.8);
solid(home,'#41553c',-1.65,3.4,2.5,.95,.7);const homeSofa=home.g.children.at(-1);G.cityFixtures.registerObject({id:'home:sofa',type:'seat',mesh:homeSofa});bx(home.g,'#4d6647',-1.65,1.1,3.77,2.5,1,.30);
solid(home,'#2b2b2b',2.8,-5.8,2.4,1,.8);bx(home.g,'#0c0f16',2.8,1.8,-6,2.35,1.6,.15);bx(home.g,'#38a8ff',2.8,1.8,-5.9,2.12,1.35,.02);
solid(home,'#8b6238',2.65,-1.6,1.55,1.1,.6);bx(home.g,'#c23b3b',2.38,.75,-1.6,.25,.3,.25);bx(home.g,'#b98c4a',2.98,.65,-1.5,.60,.1,.45);
solid(home,'#5a3a22',-.5,-6.3,2.6,1,3.2);bx(home.g,'#c9a15a',-.5,1.6,-5.75,.08,2.6,.05);
solid(home,'#4a4f58',-2.88,5.7,.70,.84,1.5);bx(home.g,'#c9ced8',-2.50,.9,5.7,.08,.35,.35);
for(const [x,c] of [[-3.5,'#d8b23a'],[1.3,'#b5433f']])bx(home.g,c,x,2.6,-6.8,1.3,1.7,.06);
// Keep chapter interaction coordinates; enclose the bed area with a real door
// aperture and add a small kitchen at the opposite end of the original hall.
solid(home,'#b9ac95',-3.35,-6.05,.24,1.90,3.76);solid(home,'#b9ac95',-3.35,-2.25,.24,1.10,3.76);solid(home,'#b9ac95',-5.72,-1.70,4.7,.20,3.76);bx(home.g,'#b9ac95',-3.35,3.10,-4.15,.24,1.32,1.90);
for(const z of [-5.12,-3.17])bx(home.g,'#655743',-3.34,1.18,z,.28,2.36,.12);bx(home.g,'#655743',-3.34,2.38,-4.15,.30,.11,2.04);
solid(home,'#77817a',-2.92,4.90,.72,1.5,1.05);bx(home.g,'#d0c1a7',-2.92,1.11,4.9,.77,.12,1.55);bx(home.g,'#97aeb0',-2.92,1.19,4.7,.54,.055,.61);bx(home.g,'#b1babc',-3.18,1.36,4.7,.09,.31,.09);bx(home.g,'#e8e1cb',-2.92,2.24,4.9,.69,.9,1.55);
for(const z of [4.35,5.45])bx(home.g,'#526968',-2.52,2.22,z,.035,.72,.07);bx(home.g,'#cfc1a5',-1.65,2.64,-6.76,1.1,.82,.09);
// Private bathroom built into the apartment footprint. The wall blocks traversal;
 // a real opening from the living space and a marked grooming station remain walkable.
const bath={x:6.45,z:-5.55};
bx(home.g,'#bec9c4',6.58,.09,-5.78,2.7,.08,2.3);
for(const z of [-6.8,-6.25,-5.7,-5.15])bx(home.g,'#758a8b',6.58,.136,z,2.65,.012,.021);
solid(home,'#9db3b4',5.19,-5.98,.18,1.95,2.5);
solid(home,'#b9c9cc',6.47,-6.45,1.22,.63,.86);
bx(home.g,'#e6e4d9',6.47,.91,-6.46,1.3,.12,.71);
const homeBasin=bx(home.g,'#9fb5bb',6.47,.98,-6.43,.75,.045,.39);const homeSink=G.cityFixtures.registerObject({id:'home:sink',type:'sink',mesh:homeBasin});
bx(home.g,'#697e87',6.47,1.10,-6.67,.075,.27,.07);
bx(home.g,'#697e87',6.47,1.21,-6.50,.075,.06,.35);
// Toilet actions belong to the fixture, not the safehouse script. Rotate the
// existing fixture to face an accessible aisle and retain a matching collider.
const toilet=attachBathroom({parent:home.g,id:'home:toilet',x:7.36,z:-4.72,width:.64,depth:.79,yaw:-Math.PI/2,roomId:'home',floor:0,keep:true});
home.solids.push({x:home.x+7.36,z:-4.72,w:.395,d:.32});
bx(home.g,'#32414b',6.47,1.77,-6.83,1.25,1.32,.08);
const reflection=attachMirror({parent:home.g,id:'home:bathroom-mirror',x:6.47,y:1.77,z:-6.775,width:1.14,height:1.22,keep:true});
const mirror=reflection.mesh;
// Three bedrooms, three bathrooms inside the same physical family apartment.
// The original player's bed and grooming room stay at their established
// coordinates. Mama and Tasha have separate ordinary rooms; no generated
// resident is assigned to the authored family's private space.
home.familyDoors=[];home.familyRooms={bedrooms:3,bathrooms:3,player:{bed:'home:bed',bath:'home:toilet',bedroom:'your-bed',bathroom:'your-bath'}};
const familyWall=(x,z,w,d)=>solid(home,'#b9ac95',x,z,w,d,3.1);
function familyDoor(id,label,x,z,width,axis='x',locked=false){
 const frame=new T.Group(),hinge=new T.Group();frame.position.set(x,0,z);frame.rotation.y=axis==='z'?Math.PI/2:0;home.g.add(frame);hinge.position.set(-width/2+.04,0,0);frame.add(hinge);
 bx(hinge,'#82755e',width/2-.04,1.14,0,width-.08,2.28,.12);bx(hinge,'#c1ae8c',width-.23,1.04,.09,.10,.11,.07);bx(frame,'#655743',0,2.38,0,width+.13,.11,.22);
 const d={id,label,x:home.x+x,z,w:width,axis,hinge,locked,open:false,hold:0,angle:0,openDoor(actor=G.hero){const q=actor?.g||actor;if(!q?.position||locked&&q!==G.hero||Math.hypot(q.position.x-this.x,q.position.z-this.z)>2.3)return false;this.open=true;this.hold=4;G.poseH7?.(q,'push-right',.72,.30);return true},blocks(px,pz,r){return !this.open&&(this.axis==='x'?Math.abs(px-this.x)<this.w/2+r&&Math.abs(pz-this.z)<.12+r:Math.abs(pz-this.z)<this.w/2+r&&Math.abs(px-this.x)<.12+r)}};
 home.familyDoors.push(d);for(const side of [-1,1])spot(home,x+(axis==='z'?side*.72:0),z+(axis==='x'?side*.72:0),label,()=>d.openDoor());
 G.cityFixtures?.registerObject?.({id:'home:'+id+':door',type:'door',mesh:frame,keep:true,passive:true,actions:{open:{label,duration:.1,run:a=>d.openDoor(a)}}});return d
}
familyDoor('your-bed','Open your bedroom',-3.35,-4.15,1.90,'z',true);
familyWall(6.60,-3.12,2.8,.20);familyWall(5.19,-3.43,.18,.50);familyDoor('your-bath','Open your bathroom',5.19,-4.24,1.55,'z',true);
function additionalSuite(name,side,c){
 const edge=side<0?-3.35:4.0,left=side<0?-8:edge,right=side<0?edge:8,center=(left+right)/2,span=right-left,zStart=side<0?-1.65:-2.12,bathZ=2.75;
 // Separate bedroom entrance and a connected private bathroom. A wide aisle
 // along the interior wall stays unobstructed from both door openings.
 const opening=.40,doorWidth=1.70,lower=opening-doorWidth/2,upper=opening+doorWidth/2;
 familyWall(edge,(zStart+lower)/2,.20,lower-zStart);familyWall(edge,(upper+7)/2,.20,7-upper);
 if(side>0)familyWall(center,zStart,span,.20);
 familyDoor(name+'-bed','Open '+name+'’s bedroom',edge,opening,doorWidth,'z');
 const bedX=side<0?-6.42:6.55,bedZ=.40,bedW=side<0?2.10:2.05;solid(home,'#625746',bedX,bedZ,bedW,2.95,.40);const bed=bx(home.g,'#e2d7c7',bedX,.57,bedZ,bedW-.08,.20,2.84);bed.name=name+' bed';bx(home.g,c,bedX,.72,bedZ+.44,bedW-.12,.12,1.80);bx(home.g,'#eee9d7',bedX,.76,bedZ-1.12,bedW*.63,.19,.52);
 const bathDoor=side<0?-4.60:5.10,dw=1.55,lo=bathDoor-dw/2,hi=bathDoor+dw/2;
 familyWall((left+lo)/2,bathZ,lo-left,.20);familyWall((hi+right)/2,bathZ,right-hi,.20);familyDoor(name+'-bath','Open '+name+'’s bathroom',bathDoor,bathZ,dw,'x');
 bx(home.g,'#c0c5ba',center,.095,(bathZ+7)/2,span-.18,.08,7-bathZ-.18);
 const tx=side<0?-7.24:7.22,tz=5.38,sy=side<0?-4.73:4.74;attachBathroom({parent:home.g,id:'home:'+name+':toilet',x:tx,z:tz,width:.62,depth:.80,yaw:side<0?Math.PI/2:-Math.PI/2,roomId:'home',floor:0,keep:true});home.solids.push({x:home.x+tx,z:tz,w:.40,d:.32});
 solid(home,'#b0bfb9',sy,6.40,1.22,.64,.87);const basin=bx(home.g,'#8b9c91',sy,1.0,6.40,.77,.06,.40);G.cityFixtures.registerObject({id:'home:'+name+':sink',type:'sink',mesh:basin});attachMirror({parent:home.g,id:'home:'+name+':mirror',x:sy,y:1.75,z:6.84,width:.94,height:.98,yaw:Math.PI,keep:true});
 const showerX=side<0?-7.10:7.10;solid(home,'#adb9b1',showerX,3.84,1.25,1.38,.12);bx(home.g,'#7f9293',showerX,1.15,3.10,1.22,2.08,.075);bx(home.g,'#7f9293',showerX+(side<0?-.56:.56),1.15,3.84,.06,2.08,1.31);
}
additionalSuite('Mama',-1,'#a18375');additionalSuite('Tasha',1,'#6c8295');

const mirrorCss=document.createElement('style');mirrorCss.textContent=`body.h7-grooming-view #hud,body.h7-grooming-view #say,body.h7-grooming-view #mission,body.h7-grooming-view #acts,body.h7-grooming-view #stick,body.h7-grooming-view #moreBtn,body.h7-grooming-view #menuBtn,body.h7-grooming-view #weaponBtn,body.h7-grooming-view #tray,body.h7-grooming-view #radar{visibility:hidden!important}#panel.h7-grooming{width:min(282px,37vw);left:auto;right:max(12px,env(safe-area-inset-right));transform:none;bottom:14px;max-height:90vh;z-index:15}#panel.h7-grooming button{padding:8px 6px;font-size:12px}#panel.h7-grooming h3{font-size:15px}#panel.h7-grooming p{font-size:11px}@media(orientation:portrait){#panel.h7-grooming{width:94vw;left:3vw;right:auto;max-height:44vh;grid-template-columns:1fr 1fr}#panel.h7-grooming h3,#panel.h7-grooming p{grid-column:1/-1}}`;document.head.append(mirrorCss);
function hairMenu(){
 const current=G.s.hairStyle||G.H7HairStyles[0];G.hero.rotation.y=Math.PI;
 panel('Bathroom · grooming mirror','Live reflection of you and the room. Arrange your hair without changing your face or body.',[...G.H7HairStyles.map(style=>[(style===current?'✓ ':'')+style,()=>{G.setH7Hair(style);G.poseH7?.(G.hero,'groom-hair',1,2.0);save();hairMenu()}]),['Wash hands',()=>{if(!homeSink.use(G.hero,'wash'))say('Move closer to the sink.',2)}]]);
 document.getElementById('panel').classList.add('h7-grooming');
}
function groomingView(dt){const p=document.getElementById('panel'),q=pointIn(home,bath.x,bath.z),active=!p.hidden&&p.classList.contains('h7-grooming')&&Math.hypot(G.hero.position.x-q.x,G.hero.position.z-q.z)<=3.4;document.body.classList.toggle('h7-grooming-view',active);if(!active)return;
 const eye=pointIn(home,5.55,-3.28),look=pointIn(home,6.67,-6.45),target=new T.Vector3(eye.x,2.25,eye.z);G.hero.visible=true;const arms=G.camera.getObjectByName('Maverick first-person arms and weapon');if(arms)arms.visible=false;G.camera.position.copy(target);G.camera.lookAt(look.x,1.66,look.z);
}
spot(home,bath.x,bath.z,'Bathroom mirror',hairMenu);
G.h7Mirror={spot:{x:home.x+bath.x,z:bath.z},mesh:mirror,preview:G.hero,reflection,open:hairMenu,view:groomingView};
function sleep(){const s=S();s.heat=Math.max(0,(s.heat||0)-1);s.clock=(s.clock||0)+240;s.hp=100;save();try{localStorage.setItem('city-bed-save',JSON.stringify(s))}catch{}say('💾 You slept. Game saved to your bed file.',4)}
spot(home,-4,-4,'Sleep',()=>panel('Your bed','Sleeping heals you and writes your file save. Autosave keeps running too.',[['😴 Sleep and save',sleep],['Load my bed save',()=>{try{const d=JSON.parse(localStorage.getItem('city-bed-save'));if(!d)return say('No bed save yet.');Object.assign(G.s,d);shown='';say('Bed save loaded.')}catch{say('No bed save yet.')}}]]));
spot(home,-.5,-4.8,'Wardrobe',()=>G.wardrobe.closet());
spot(home,5.4,-3,'Stash',()=>stash('Home stash',S().stash||=[]));
/* stores */
const carts={};
function store(id,i,title,goods,walls){const m=room(id,i,10,8,'#c9c3b6',walls);
 const header=()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const p=c.getContext('2d');p.fillStyle=id==='clothes'?'#292135':'#1e4f3f';p.fillRect(0,0,256,64);p.fillStyle='#fff';p.font='800 32px sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillText(title.toUpperCase(),128,32);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(6,1.5),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));sign.position.set(0,2.9,-m.d+.2);m.g.add(sign)};header();
 const lamp=new T.PointLight('#e5eade',25,22,1.5);lamp.position.set(0,3.8,0);m.g.add(lamp);
 if(id==='clothes'){for(const x of [-6,0,6]){bx(m.g,'#666674',x,2.6,-m.d+.5,3.2,.08,.2);for(let j=0;j<4;j++){let c=THREADS[(j+Math.round(x+6))%4].c;bx(m.g,c,x-1.1+j*.7,2,-m.d+.53,.53,.82,.15)}}}
 else{for(let i=0;i<5;i++){const x=-7+i*3.1;bx(m.g,'#dce3e5',x,1.3,-m.d+.6,2.65,2.6,1);bx(m.g,'#8bafb9',x,1.32,-m.d+1.14,2.5,2.34,.08);for(let j=0;j<3;j++)bx(m.g,['#d3a654','#e8f4f0','#6b9d73'][j],x,.6+j*.67,-m.d+1.2,2.1,.09,.12)}}
 goods.forEach((it,n)=>{const x=id==='store'?(n<5?-7:7):-6.5+(n%5)*3.25,z=id==='store'?-4.5+(n%5)*1.5:(n<5?-4.6:-.6);solid(m,'#8b8f98',x,z,2,.9,.9);
  if(it.type==='shirt'){bx(m.g,it.c,x,1.65,z,.8,.9,.2);bx(m.g,it.c,x,1.95,z,1.4,.28,.18)}else if(it.type==='umbrella'){bx(m.g,'#444444',x,1.5,z,.06,1.2,.06);bx(m.g,it.c,x,2.1,z,1.3,.18,1.3)}else if(it.type==='glasses'){bx(m.g,it.c,x-.15,1.05,z,.22,.12,.1);bx(m.g,it.c,x+.15,1.05,z,.22,.12,.1)}else bx(m.g,it.c,x,1.2,z,it.type==='bag'?.8:.45,it.type==='bag'?.6:.55,.4);
  spot(m,x,z+1.3,it.name+' $'+it.price,()=>look(m,it))});
 if(id==='clothes'){
  solid(m,'#797d84',-.7,3.9,2,.85,.82);for(let i=0;i<4;i++)bx(m.g,WARDROBE_EXTRAS[i].c,-1.3+i*.42,.93,3.9,.34,.2,.5);
  spot(m,-.7,2.8,'Browse pants, shoes and accessories',()=>panel('Complete your outfit','Choose an item to try on and put in your cart.',WARDROBE_EXTRAS.map(it=>[`${it.name} · $${it.price}`,()=>look(m,it)])));
 }
 bx(m.g,'#9aa2ad',-8.2,.7,4.5,1.4,1,2);spot(m,-7,4.5,'Cart',()=>{cart=cart?null:[];say(cart?'You grabbed a cart. Carry as much as you want.':'Cart returned.')});
 solid(m,'#5b3b27',6.5,3.6,4,1.2,1.1);spot(m,6.5,5.2,'Pay',pay);if(id==='store')spot(m,3.1,5.2,'Basketballs · $15',()=>G.basketball?.purchase(id));
 const stock=G.cityStoreRooms.plan({id:m.id,kind:id==='clothes'?'clothing':'grocery',seed:'named-store-v1',w:m.w,d:m.d,width:22,depth:16,named:true});if(stock)installStoreRooms(m,stock,{authored:true,stockProps:false});return m}
store('clothes',1,'Threads',THREADS,'#5b3a63');store('store',2,'Corner Store',GOODS,'#3f6150');
/* shopping */
let cart=null,hand=[],cartMesh=new T.Group();bx(cartMesh,'#b9c0ca',0,.8,0,.9,.6,1.2);for(const x of [-.35,.35])for(const z of [-.45,.45])bx(cartMesh,'#222222',x,.2,z,.14,.3,.14);cartMesh.visible=false;G.scene.add(cartMesh);
const basket=()=>cart||hand;
function look(m,it){const s=S(),try_=SLOTS.includes(it.type);
 const restoreLook=()=>{previewLook=null;previewItem=null;shown='';dress()};const keep=()=>{restoreLook();if(!cart&&hand.length>=2)return say('Your hands are full. Get a cart.');basket().push(it);say(`${it.name} is in your ${cart?'cart':'hands'}.`)};
 panel(it.name+' — $'+it.price,try_?'Try it on first if you want.':'Keep it or put it back.',[...(try_?[['👕 Try it on',()=>{previewItem=it;previewLook={...(s.look||{}),[it.type]:it.c};dress(previewLook);panel('Fitting room',it.name+' · Not purchased',[['Keep it',keep],['Put back',restoreLook]]);fitting.attach(document.getElementById('panel'),'Trying on · Unpaid')}]]:[]),['Keep',keep],['Put back',restoreLook]])}
function give(it){const s=S();if(it.type==='bag'){if(CAP[it.id]>cap()||it.id===s.bag){s.bag=it.id;s.bagColor=it.c}}else if(it.type==='umbrella'){s.umbrella=true;s.umColor=it.c}else if(it.type==='food'){if(inv().length<cap())inv().push(it);else trunk().push(it)}else if(SLOTS.includes(it.type)){const own=s.wardrobe??=[];if(!own.some(o=>o.type===it.type&&o.c===it.c))own.push(it);(s.look??={})[it.type]=it.c}}
function pay(){const b=basket();if(!b.length)return say('Nothing to pay for yet.');const total=b.reduce((a,i)=>a+i.price,0);panel('Checkout',b.map(i=>i.name).join(', '),[[`Pay $${total}`,()=>{const owner=S(),commit=()=>{if(S()!==owner||basket().length!==b.length)return false;b.forEach(give);cart=null;hand=[];shown='';dress();say('Paid. Enjoy.');save();return true};if(G.gamePayments)return G.gamePayments.choose(total,'Store checkout · '+b.map(i=>i.name).join(', '),commit);if(S().cash<total)return say('You do not have $'+total+'.');S().cash-=total;commit()}],['Put everything back',()=>{cart=null;hand=[];shown='';dress()}]])}
/* bags, trunk, stash */
const nearCar=()=>cars.find(c=>c.g.visible&&c.g.position.distanceTo(G.hero.position)<5);
function looseItems(){const list=inv(),carry=[];for(let i=list.length-1;i>=0;i--)if(!isPhone(list[i]))carry.unshift(...list.splice(i,1));return carry}
function stash(title,box){const s=S();panel(title,`On you: ${inv().length}/${cap()} · In here: ${box.length}`,[['Put everything in (keep phone)',()=>{box.push(...looseItems())}],['Take what fits',()=>{inv().push(...box.splice(0,Math.max(0,cap()-inv().length)))}]])}
let loot=[];
function inventory(){const s=S(),list=inv(),n={};for(const i of list)n[i.name]=(n[i.name]||0)+1;const eat=list.find(i=>i.type==='food');
 panel('🎒 '+(s.bag==='duffel'?'Duffel bag':s.bag==='backpack'?'Backpack':'Pockets')+` ${list.length}/${cap()}`,Object.entries(n).map(([k,v])=>`${k} x${v}`).join(', ')||'Empty.',[
  ['Wardrobe and saved outfits',()=>G.wardrobe.closet()],
  ...(G.car||G.ride?[['🔌 Vehicle charging',()=>G.devices?.vehicleCharging?.()]]:[]),
  ...(G.devices?.carried?.('power-bank')?[['Recharge smartphone from power bank',()=>{G.devices?.charge?.();inventory()}]]:[]),
  ...(eat?[[`${eat.category==='medical'?'Use':'Eat'} ${eat.name}`,()=>{list.splice(list.indexOf(eat),1);s.hp=Math.min(100,(s.hp??100)+eat.hp);say('+'+eat.hp+' health')}]]:[]),
  ...(!G.car&&nearCar()?[['🚗 Open the trunk',()=>setTimeout(()=>stash('Trunk',trunk()),50)]]:[]),
  ...(s.bag&&s.bag!=='none'&&!G.car&&!G.ride&&G.hero.position.x<500?[['Ditch the bag',ditch]]:[])])}
const bagBtn=document.createElement('button');bagBtn.textContent='🎒';bagBtn.style.cssText='position:fixed;right:126px;top:10px;width:44px;height:40px;border-radius:10px;border:1px solid #7de;background:#0b1424cc;font-size:18px;z-index:6';bagBtn.onclick=inventory;bagBtn.hidden=true;document.body.append(bagBtn);
/* ditched bag: come back for it, or chase the finder before they spend it */
const dropped=new T.Group();bx(dropped,'#3b4a2a',0,.3,0,.9,.5,.6);dropped.visible=false;G.scene.add(dropped);let findT=0,thief=null;
function ditch(){const s=S(),h=G.hero.position;s.ditched={x:h.x+1,z:h.z,bag:s.bag,bagColor:s.bagColor,outfits:(s.bagOutfits||[]).splice(0),items:looseItems()};s.bag='none';delete s.bagColor;shown='';dress();findT=45+Math.random()*45;say('Bag ditched. Come back before somebody finds it.',4)}
function recover(){const s=S(),d=s.ditched;s.bag=d.bag;s.bagColor=d.bagColor;s.bagOutfits=[...(d.outfits||[]),...(s.bagOutfits||[])].slice(0,d.bag==='duffel'?6:3);inv().push(...d.items);s.ditched=null;if(thief){thief.n.activityOverride=null;thief.n.squat=false;thief=null}shown='';dress();say('You got your bag back.')}
function ditchTick(dt,t){const d=S().ditched,h=G.hero.position;dropped.visible=!!d&&!thief;if(!d)return;
 if(!thief){dropped.position.set(d.x,0,d.z);const near=Math.hypot(h.x-d.x,h.z-d.z);if(near<2&&!G.car)G.action={label:'Grab bag',run:recover};
  if(near>25&&(findT-=dt)<=0){if(Math.random()<.25){S().ditched=null;return say('Somebody turned your bag in to the police. It is gone.',5)}const n=(G.people||[]).find(n=>n.g&&!n.cop&&!n.down&&!n.angry&&!n.squat&&!n.activityOverride&&Math.hypot(n.g.position.x-d.x,n.g.position.z-d.z)<40);if(!n)return;const g=n.g;g.position.set(d.x,0,d.z);n.activityOverride='find-bag';n.squat=true;thief={g,n,time:90,a:Math.random()*7};say('Somebody took your bag! You have 90 seconds to get it back.',5)}return}
 const p=thief.g.position,dist=p.distanceTo(h);thief.time-=dt;const a=dist<18?Math.atan2(p.x-h.x,p.z-h.z):thief.a,bxp=p.x,bz=p.z;move(p,Math.sin(a)*(dist<18?4.6:1.2)*dt,Math.cos(a)*(dist<18?4.6:1.2)*dt);if(Math.hypot(p.x-bxp,p.z-bz)<.01)thief.a=Math.random()*7;thief.g.rotation.y=a;walk(thief.g,true,t);
 say(`Catch the bag thief · ${Math.ceil(thief.time)}s · ${Math.round(dist)}m`,.3);if(dist<2.2&&!G.car)recover();else if(thief.time<=0){thief.n.activityOverride=null;thief.n.squat=false;thief=null;S().ditched=null;say('Too late. They are spending your stuff.',5)}}
/* doors */
let back=null;
for(const id of ['home','clothes','store'])registerLandmark(id,R[id],{place:PLACES[id],afterEnter:()=>{back=id;if(id==='home'&&G.s.chapter===1&&G.homeApartment?.contains())G.completeHome?.();else say(id==='home'?'Lobby · your apartment is beyond the hall.':'Browse around. Grab a cart if you are buying a lot.')},afterExit:()=>{back=null}});
function enter(id,done){return enterLandmark(id,done)}
function exit(){const id=back||['home','clothes','store'].find(k=>insideLandmark(k));if(!id)return;const go=()=>exitLandmark(id,()=>{back=null});const b=basket();if(!b.length){cart=null;return go()}
 panel('You have not paid',b.map(i=>i.name).join(', '),[['🏃 Run out with it',()=>{go();loot=b.slice();cart=loot.length>2?loot:null;hand=cart?[]:loot;G.crime?.(loot.length>2?2:1,'Shoplifting!');say('Get it to your car! Unload it there.',5)}]])}
G.hooks.push((dt,t)=>{G.personalRoomAction=null;G.personalDoorAction=null;const h=G.hero.position;bagBtn.hidden=!G.playing;if(!G.playing)return;if(previewLook&&(document.getElementById('panel').hidden||!document.querySelector('#panel .city-outfit-preview'))){previewLook=null;previewItem=null;shown=''};dress();if(G.s.hairStyle&&G.hero.userData.h7HairStyle!==G.s.hairStyle)G.setH7Hair(G.s.hairStyle);
 const id=['home','clothes','store'].find(k=>insideLandmark(k));
 if(id&&!G.cityLandmarks.busy&&!G.car){const m=R[id];back=id;if(id==='home'&&S().chapter===1&&G.homeApartment?.contains())G.completeHome?.();const near=m.spots.filter(s=>Math.hypot(s.x-h.x,s.z-h.z)<1.8).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];if(near)G.personalRoomAction=G.action={label:near.label,run:near.run};else if(h.z>m.z+m.d-1.75)G.personalRoomAction=G.action={label:'Exit',run:exit,__doorWrapped:true}}
 else if(!G.cityLandmarks.busy){for(const key of ['home','clothes','store']){const d=PLACES[key].door;if(!G.car&&Math.hypot(d.x-h.x,d.z-h.z)<4.5)G.personalDoorAction=G.action={label:key==='home'?'Go inside':'Shop',run:()=>enter(key),__doorWrapped:true}}
  if(!id&&!G.car){back=null}
  if(loot.length){const c=nearCar();if(c&&!G.car)G.action={label:'Unload into car',run:()=>{for(const i of loot){if(i.type==='food')trunk().push(i);else give(i)}loot=[];cart=null;hand=[];shown='';dress();say('Unloaded. Now get out of here.')}};if(!(cart||hand.length))loot=[]}}
 if(!cartMesh.userData.detailed&&G.createShoppingCart){cartMesh.clear();cartMesh.add(G.createShoppingCart());cartMesh.userData.detailed=true}cartMesh.visible=!!cart&&!G.car&&!G.ride;if(cartMesh.visible){const a=G.hero.rotation.y;cartMesh.position.set(h.x+Math.sin(a)*1.1,0,h.z+Math.cos(a)*1.1);cartMesh.rotation.y=a}
 ditchTick(dt,t)});
G.shop={enter,exit,rooms:R};
