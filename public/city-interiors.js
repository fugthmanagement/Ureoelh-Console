// Walk-in safehouse and stores: sleep to save, try things on, carts, shoplifting, bags, trunk.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,person,walk,move,say,save,panel} from './city3d.js?v=303';
import {registerLandmark,enterLandmark,exitLandmark,insideLandmark,pointIn} from './city-landmarks.js?v=303';
import {cars} from './city-cars.js?v=303';
const unit=new T.BoxGeometry(1,1,1),mats={};
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const S=()=>G.s,inv=()=>S().items||=[],trunk=()=>S().trunk||=[];
const CAP={none:4,backpack:14,duffel:30},cap=()=>CAP[S().bag||'none'];
/* goods */
const shirt=(name,c,price)=>({name,price,type:'shirt',c}),hat=(name,c,price)=>({name,price,type:'hat',c}),shades=(name,c,price)=>({name,price,type:'glasses',c}),bag=(name,id,c,price)=>({name,price,type:'bag',id,c}),um=(name,c,price)=>({name,price,type:'umbrella',c}),food=(name,c,price,hp)=>({name,price,type:'food',c,hp});
const THREADS=[shirt('Black hoodie','#17181d',25),shirt('White tee','#e8e8e8',15),shirt('Red jersey','#c0242f',30),shirt('Designer jacket','#7a4bd1',80),hat('Black cap','#111111',12),hat('Red beanie','#b51f2a',10),shades('Dark shades','#050505',18),shades('Gold frames','#d4a72c',60),bag('Backpack','backpack','#2d5f9a',45),bag('Duffel bag','duffel','#3b4a2a',90)];
const GOODS=[um('Blue umbrella','#1fa6e0',12),um('Black umbrella','#14141a',15),um('Pink umbrella','#ff5fb0',15),um('Gold umbrella','#e2b23a',35),food('Chips','#e8a22c',3,10),food('Soda','#c8253a',2,8),food('Sandwich','#c9a06a',7,30),food('Energy drink','#35d07f',5,18),bag('Backpack','backpack','#7a2d2d',45),shades('Cheap shades','#222222',6)];
/* the look */
const worn=new T.Group();G.hero.add(worn);let shown='';
function dress(look){const l=look||S().look||{},key=JSON.stringify([l,S().bag,S().fit]);if(key===shown)return;shown=key;worn.clear();
 const torso=[G.hero.children[0],G.hero.arms[0].children[0],G.hero.arms[1].children[0]];const defaultShirt=S().fit==='Streetwear'?'#22b8a6':S().fit==='Designer'?'#d9b23a':'#d96b2b',c=l.shirt||defaultShirt;for(const m of torso){if(!m?.material)continue;m.material=mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.76})}
 if(l.hat){const top=new T.Mesh(new T.SphereGeometry(.5,10,8,0,Math.PI*2,0,Math.PI*.54),mats[l.hat]||=new T.MeshStandardMaterial({color:l.hat,roughness:.8}));top.position.set(0,2.15,0);top.scale.set(.46,.27,.45);worn.add(top);bx(worn,l.hat,0,2.17,.18,.40,.05,.35)}
 if(l.glasses){for(const x of [-.1,.1])bx(worn,l.glasses,x,1.95,.2,.15,.08,.04);bx(worn,l.glasses,0,1.96,.2,.08,.02,.03)}
 if(S().bag==='backpack'){bx(worn,'#243b5a',0,1.3,-.24,.44,.58,.21);bx(worn,'#13243b',0,1.21,-.36,.36,.28,.10);for(const dx of [-.24,.24])bx(worn,'#1c2b37',dx,1.42,.197,.055,.51,.04)}if(S().bag==='duffel'){bx(worn,'#3b4a2a',.39,.95,-.13,.34,.41,.72);const strap=bx(worn,'#26343b',.13,1.37,.21,.055,.66,.038);strap.rotation.z=.54}}
/* rooms */
const R={};
function room(id,i,w,d,floor,walls){const m={id,kind:id==='store'?'grocery':id,x:600+i*60,z:0,w,d,solids:[],spots:[],g:new T.Group()};m.g.position.set(m.x,0,0);G.scene.add(m.g);rooms.push(m);R[id]=m;
 bx(m.g,floor,0,0,0,w*2,.1,d*2);bx(m.g,walls,0,2,-d,w*2,4,.3);bx(m.g,walls,-w,2,0,.3,4,d*2);bx(m.g,walls,w,2,0,.3,4,d*2);bx(m.g,walls,0,.2,d,w*2,.4,.3);bx(m.g,'#2bd56f',0,.12,d-.8,2.2,.06,1.2);return m}
const solid=(m,c,x,z,sx,sz,h,y)=>{bx(m.g,c,x,y??h/2,z,sx,h,sz);m.solids.push({x:m.x+x,z,w:sx/2,d:sz/2})};
const spot=(m,x,z,label,run)=>m.spots.push({x:m.x+x,z,label,run});
/* safehouse */
const home=room('home',0,8,7,'#6b4a30','#8a7b68');
bx(home.g,'#7a2630',0,.1,.5,6,.04,4);
solid(home,'#3a2a1c',-6,-4.6,3.2,4,.5);bx(home.g,'#d9d4c8',-6,.65,-4.6,2.9,.35,3.7);bx(home.g,'#31589a',-6,.86,-3.8,2.95,.12,2.1);bx(home.g,'#f4f1ea',-6,.95,-6,1.9,.25,.8);
solid(home,'#41553c',3.4,1.6,4,1.3,.7);bx(home.g,'#4d6647',3.4,1.1,2.1,4,1,.35);
solid(home,'#2b2b2b',3.4,-5.8,3,1,.8);bx(home.g,'#0c0f16',3.4,1.8,-6,2.8,1.6,.15);bx(home.g,'#38a8ff',3.4,1.8,-5.9,2.5,1.35,.02);
solid(home,'#8b6238',3.4,-1.6,2,1.2,.6);bx(home.g,'#c23b3b',3,.75,-1.6,.25,.3,.25);bx(home.g,'#b98c4a',3.9,.65,-1.5,.8,.1,.5);
solid(home,'#5a3a22',-.5,-6.3,2.6,1,3.2);bx(home.g,'#c9a15a',-.5,1.6,-5.75,.08,2.6,.05);
solid(home,'#4a4f58',6.9,-3,1.3,1.3,1.5);bx(home.g,'#c9ced8',6.2,.9,-3,.08,.35,.35);
for(const [x,c] of [[-3.5,'#d8b23a'],[1.3,'#b5433f']])bx(home.g,c,x,2.6,-6.8,1.3,1.7,.06);
// Keep chapter interaction coordinates; enclose the bed area with a real door
// aperture and add a small kitchen at the opposite end of the original hall.
solid(home,'#b9ac95',-3.35,-6.05,.24,1.90,3.76);solid(home,'#b9ac95',-3.35,-2.25,.24,1.10,3.76);solid(home,'#b9ac95',-5.72,-1.70,4.7,.20,3.76);bx(home.g,'#b9ac95',-3.35,3.10,-4.15,.24,1.32,1.90);
for(const z of [-5.12,-3.17])bx(home.g,'#655743',-3.34,1.18,z,.28,2.36,.12);bx(home.g,'#655743',-3.34,2.38,-4.15,.30,.11,2.04);
solid(home,'#77817a',-6.65,4.5,1.4,2.45,1.05);bx(home.g,'#d0c1a7',-6.65,1.11,4.5,1.48,.12,2.5);bx(home.g,'#97aeb0',-6.65,1.19,4.1,.75,.055,.70);bx(home.g,'#b1babc',-7.0,1.36,4.1,.09,.31,.09);bx(home.g,'#e8e1cb',-6.65,2.24,4.5,1.35,.9,2.45);
for(const x of [-7.15,-6.35])bx(home.g,'#526968',x,2.22,5.72,.07,.72,.035);bx(home.g,'#cfc1a5',-1.65,2.64,-6.76,1.1,.82,.09);
// Private bathroom built into the apartment footprint. The wall blocks traversal;
 // a real opening from the living space and a marked grooming station remain walkable.
const bath={x:6.45,z:-5.55};
bx(home.g,'#bec9c4',6.58,.09,-5.78,2.7,.08,2.3);
for(const z of [-6.8,-6.25,-5.7,-5.15])bx(home.g,'#758a8b',6.58,.136,z,2.65,.012,.021);
solid(home,'#9db3b4',5.19,-5.98,.18,1.95,2.5);
solid(home,'#b9c9cc',6.47,-6.45,1.22,.63,.86);
bx(home.g,'#e6e4d9',6.47,.91,-6.46,1.3,.12,.71);
bx(home.g,'#9fb5bb',6.47,.98,-6.43,.75,.045,.39);
bx(home.g,'#697e87',6.47,1.10,-6.67,.075,.27,.07);
bx(home.g,'#697e87',6.47,1.21,-6.50,.075,.06,.35);
solid(home,'#dddeda',7.36,-4.72,.64,.72,.47);bx(home.g,'#f2f2ec',7.36,.52,-4.72,.66,.12,.79);bx(home.g,'#dce4df',7.36,.74,-5.03,.56,.47,.21);
bx(home.g,'#32414b',6.47,1.77,-6.83,1.25,1.32,.08);
const mirrorTarget=new T.WebGLRenderTarget(192,256,{depthBuffer:true});
const mirror=new T.Mesh(new T.PlaneGeometry(1.14,1.22),new T.MeshBasicMaterial({map:mirrorTarget.texture}));mirror.name='H7 grooming mirror · live character preview';mirror.position.set(6.47,1.77,-6.775);home.g.add(mirror);
const mirrorScene=new T.Scene();mirrorScene.background=new T.Color('#263941');mirrorScene.add(new T.HemisphereLight('#d4e8ee','#3d4956',1.9));const mirrorLight=new T.DirectionalLight('#f4f0dd',1.8);mirrorLight.position.set(2,4,4);mirrorScene.add(mirrorLight);
const mirrorHero=G.makeH7(G.hero.h7.profile.shirt,{...G.hero.h7.profile,hero:true});mirrorScene.add(mirrorHero);mirrorHero.position.set(0,0,0);
const mirrorCamera=new T.PerspectiveCamera(37,192/256,.1,10);mirrorCamera.position.set(0,1.75,2.85);mirrorCamera.lookAt(0,1.45,0);
let mirrorT=0,mirroredStyle='';
function refreshMirror(dt,t){const h=G.hero.position;const q=pointIn(home,bath.x,bath.z);if(Math.hypot(h.x-q.x,h.z-q.z)>3.4)return;if((mirrorT-=dt)>0)return;mirrorT=.12;
 const style=G.hero.userData.h7HairStyle;if(mirroredStyle!==style){mirroredStyle=style;G.styleH7?.(mirrorHero,style)}
 mirrorHero.children[0].material=G.hero.children[0].material;for(let i=0;i<2;i++)mirrorHero.arms[i].children[0].material=G.hero.arms[i].children[0].material;
 mirrorHero.rotation.y=Math.sin(t*.45)*.42;mirrorHero.h7.head.rotation.y=Math.sin(t*.8)*.07;
 const previous=G.renderer.getRenderTarget();try{G.renderer.setRenderTarget(mirrorTarget);G.renderer.render(mirrorScene,mirrorCamera)}finally{G.renderer.setRenderTarget(previous)}
}
const mirrorCss=document.createElement('style');mirrorCss.textContent=`body.h7-grooming-view #hud,body.h7-grooming-view #say,body.h7-grooming-view #mission,body.h7-grooming-view #acts,body.h7-grooming-view #stick,body.h7-grooming-view #moreBtn,body.h7-grooming-view #menuBtn,body.h7-grooming-view #weaponBtn,body.h7-grooming-view #tray,body.h7-grooming-view #radar{visibility:hidden!important}#panel.h7-grooming{width:min(282px,37vw);left:auto;right:max(12px,env(safe-area-inset-right));transform:none;bottom:14px;max-height:90vh;z-index:15}#panel.h7-grooming button{padding:8px 6px;font-size:12px}#panel.h7-grooming h3{font-size:15px}#panel.h7-grooming p{font-size:11px}@media(orientation:portrait){#panel.h7-grooming{width:94vw;left:3vw;right:auto;max-height:44vh;grid-template-columns:1fr 1fr}#panel.h7-grooming h3,#panel.h7-grooming p{grid-column:1/-1}}`;document.head.append(mirrorCss);
function hairMenu(){
 const current=G.s.hairStyle||G.H7HairStyles[0];G.hero.rotation.y=Math.PI;
 panel('Bathroom · grooming mirror','Live H7 preview. Only your dreadlock arrangement changes; your face and body remain the same.',G.H7HairStyles.map(style=>[(style===current?'✓ ':'')+style,()=>{G.setH7Hair(style);save();hairMenu()}]));
 document.getElementById('panel').classList.add('h7-grooming');
}
function groomingView(dt){const p=document.getElementById('panel'),q=pointIn(home,bath.x,bath.z),active=!p.hidden&&p.classList.contains('h7-grooming')&&Math.hypot(G.hero.position.x-q.x,G.hero.position.z-q.z)<=3.4;document.body.classList.toggle('h7-grooming-view',active);if(!active)return;
 const eye=pointIn(home,5.55,-3.28),look=pointIn(home,6.67,-6.45),target=new T.Vector3(eye.x,2.25,eye.z);G.hero.visible=true;const arms=G.camera.getObjectByName('Maverick first-person arms and weapon');if(arms)arms.visible=false;G.camera.position.copy(target);G.camera.lookAt(look.x,1.66,look.z);
}
spot(home,bath.x,bath.z,'Bathroom mirror',hairMenu);
G.h7Mirror={spot:{x:home.x+bath.x,z:bath.z},mesh:mirror,preview:mirrorHero,open:hairMenu,view:groomingView};
G.hooks.push(refreshMirror);
function sleep(){const s=S();s.heat=Math.max(0,(s.heat||0)-1);s.clock=(s.clock||0)+240;s.hp=100;save();try{localStorage.setItem('city-bed-save',JSON.stringify(s))}catch{}say('💾 You slept. Game saved to your bed file.',4)}
spot(home,-4,-4,'Sleep',()=>panel('Your bed','Sleeping heals you and writes your file save. Autosave keeps running too.',[['😴 Sleep and save',sleep],['Load my bed save',()=>{try{const d=JSON.parse(localStorage.getItem('city-bed-save'));if(!d)return say('No bed save yet.');Object.assign(G.s,d);shown='';say('Bed save loaded.')}catch{say('No bed save yet.')}}]]));
spot(home,-.5,-4.8,'Wardrobe',()=>{const s=S(),own=s.wardrobe||[];panel('Wardrobe',own.length?'Change your look. A new look helps lose the police.':'Nothing here yet. Buy clothes at Threads.',[...own.map(o=>[`${o.name}`,()=>wear(o)]),...(own.length?[['Take everything off',()=>{s.look={}}]]:[])])});
spot(home,5.4,-3,'Stash',()=>stash('Home stash',S().stash||=[]));
/* stores */
const carts={};
function store(id,i,title,goods,walls){const m=room(id,i,10,8,'#c9c3b6',walls);
 const header=()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const p=c.getContext('2d');p.fillStyle=id==='clothes'?'#292135':'#1e4f3f';p.fillRect(0,0,256,64);p.fillStyle='#fff';p.font='800 32px sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillText(title.toUpperCase(),128,32);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(6,1.5),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));sign.position.set(0,2.9,-m.d+.2);m.g.add(sign)};header();
 const lamp=new T.PointLight('#e5eade',25,22,1.5);lamp.position.set(0,3.8,0);m.g.add(lamp);
 if(id==='clothes'){for(const x of [-6,0,6]){bx(m.g,'#666674',x,2.6,-m.d+.5,3.2,.08,.2);for(let j=0;j<4;j++){let c=THREADS[(j+Math.round(x+6))%4].c;bx(m.g,c,x-1.1+j*.7,2,-m.d+.53,.53,.82,.15)}}}
 else{for(let i=0;i<5;i++){const x=-7+i*3.1;bx(m.g,'#dce3e5',x,1.3,-m.d+.6,2.65,2.6,1);bx(m.g,'#8bafb9',x,1.32,-m.d+1.14,2.5,2.34,.08);for(let j=0;j<3;j++)bx(m.g,['#d3a654','#e8f4f0','#6b9d73'][j],x,.6+j*.67,-m.d+1.2,2.1,.09,.12)}}
 goods.forEach((it,n)=>{const x=-6.5+(n%5)*3.25,z=n<5?-4.6:-.6;solid(m,'#8b8f98',x,z,2,.9,.9);
  if(it.type==='shirt'){bx(m.g,it.c,x,1.65,z,.8,.9,.2);bx(m.g,it.c,x,1.95,z,1.4,.28,.18)}else if(it.type==='umbrella'){bx(m.g,'#444444',x,1.5,z,.06,1.2,.06);bx(m.g,it.c,x,2.1,z,1.3,.18,1.3)}else if(it.type==='glasses'){bx(m.g,it.c,x-.15,1.05,z,.22,.12,.1);bx(m.g,it.c,x+.15,1.05,z,.22,.12,.1)}else bx(m.g,it.c,x,1.2,z,it.type==='bag'?.8:.45,it.type==='bag'?.6:.55,.4);
  spot(m,x,z+1.3,it.name+' $'+it.price,()=>look(m,it))});
 bx(m.g,'#9aa2ad',-8.2,.7,4.5,1.4,1,2);spot(m,-7,4.5,'Cart',()=>{cart=cart?null:[];say(cart?'You grabbed a cart. Carry as much as you want.':'Cart returned.')});
 solid(m,'#5b3b27',6.5,3.6,4,1.2,1.1);spot(m,6.5,5.2,'Pay',pay);return m}
store('clothes',1,'Threads',THREADS,'#5b3a63');store('store',2,'Corner Store',GOODS,'#3f6150');
/* shopping */
let cart=null,hand=[],cartMesh=new T.Group();bx(cartMesh,'#b9c0ca',0,.8,0,.9,.6,1.2);for(const x of [-.35,.35])for(const z of [-.45,.45])bx(cartMesh,'#222222',x,.2,z,.14,.3,.14);cartMesh.visible=false;G.scene.add(cartMesh);
const basket=()=>cart||hand;
function look(m,it){const s=S(),try_=['shirt','hat','glasses'].includes(it.type);
 const keep=()=>{if(!cart&&hand.length>=2)return say('Your hands are full. Get a cart.');basket().push(it);say(`${it.name} is in your ${cart?'cart':'hands'}.`);dress()};
 panel(it.name+' — $'+it.price,try_?'Try it on first if you want.':'Keep it or put it back.',[...(try_?[['👕 Try it on',()=>{dress({...(s.look||{}),[it.type]:it.c});setTimeout(()=>panel('How does it look?',it.name,[['Keep it',keep],['Put back',()=>{shown='';dress()}]]),900)}]]:[]),['Keep',keep],['Put back',()=>{dress()}]])}
function wear(o){const s=S(),l=s.look||={};l[o.type]=o.c;dress();
 const me=G.hero.position,seen=(G.police?.squad||[]).some(q=>q.g.position.distanceTo(me)<30);if(G.wanted>0&&!seen){G.wanted=Math.max(0,G.wanted-1);say('New look. The police description no longer fits as well.')}}
function give(it){const s=S();if(it.type==='bag'){if(CAP[it.id]>cap())s.bag=it.id}else if(it.type==='umbrella'){s.umbrella=true;s.umColor=it.c}else if(it.type==='food'){if(inv().length<cap())inv().push(it);else trunk().push(it)}else{(s.wardrobe||=[]).push(it);(s.look||={})[it.type]=it.c}}
function pay(){const b=basket();if(!b.length)return say('Nothing to pay for yet.');const total=b.reduce((a,i)=>a+i.price,0);panel('Checkout',b.map(i=>i.name).join(', '),[[`Pay $${total}`,()=>{if(S().cash<total)return say('You do not have $'+total+'.');S().cash-=total;b.forEach(give);cart=null;hand=[];shown='';dress();say('Paid. Enjoy.')}],['Put everything back',()=>{cart=null;hand=[];shown='';dress()}]])}
/* bags, trunk, stash */
const nearCar=()=>cars.find(c=>c.g.visible&&c.g.position.distanceTo(G.hero.position)<5);
function stash(title,box){const s=S();panel(title,`On you: ${inv().length}/${cap()} · In here: ${box.length}`,[['Put everything in',()=>{box.push(...inv().splice(0))}],['Take what fits',()=>{inv().push(...box.splice(0,Math.max(0,cap()-inv().length)))}]])}
let loot=[];
function inventory(){const s=S(),list=inv(),n={};for(const i of list)n[i.name]=(n[i.name]||0)+1;const eat=list.find(i=>i.type==='food');
 panel('🎒 '+(s.bag==='duffel'?'Duffel bag':s.bag==='backpack'?'Backpack':'Pockets')+` ${list.length}/${cap()}`,Object.entries(n).map(([k,v])=>`${k} x${v}`).join(', ')||'Empty.',[
  ...(eat?[[`Eat ${eat.name}`,()=>{list.splice(list.indexOf(eat),1);s.hp=Math.min(100,(s.hp??100)+eat.hp);say('+'+eat.hp+' health')}]]:[]),
  ...(!G.car&&nearCar()?[['🚗 Open the trunk',()=>setTimeout(()=>stash('Trunk',trunk()),50)]]:[]),
  ...(s.bag&&s.bag!=='none'&&!G.car&&G.hero.position.x<500?[['Ditch the bag',ditch]]:[])])}
const bagBtn=document.createElement('button');bagBtn.textContent='🎒';bagBtn.style.cssText='position:fixed;right:126px;top:10px;width:44px;height:40px;border-radius:10px;border:1px solid #7de;background:#0b1424cc;font-size:18px;z-index:6';bagBtn.onclick=inventory;bagBtn.hidden=true;document.body.append(bagBtn);
/* ditched bag: come back for it, or chase the finder before they spend it */
const dropped=new T.Group();bx(dropped,'#3b4a2a',0,.3,0,.9,.5,.6);dropped.visible=false;G.scene.add(dropped);let findT=0,thief=null;
function ditch(){const s=S(),h=G.hero.position;s.ditched={x:h.x+1,z:h.z,bag:s.bag,items:inv().splice(0)};s.bag='none';shown='';dress();findT=45+Math.random()*45;say('Bag ditched. Come back before somebody finds it.',4)}
function recover(){const s=S(),d=s.ditched;s.bag=d.bag;inv().push(...d.items);s.ditched=null;if(thief){thief.n.activityOverride=null;thief.n.squat=false;thief=null}shown='';dress();say('You got your bag back.')}
function ditchTick(dt,t){const d=S().ditched,h=G.hero.position;dropped.visible=!!d&&!thief;if(!d)return;
 if(!thief){dropped.position.set(d.x,0,d.z);const near=Math.hypot(h.x-d.x,h.z-d.z);if(near<2&&!G.car)G.action={label:'Grab bag',run:recover};
  if(near>25&&(findT-=dt)<=0){if(Math.random()<.25){S().ditched=null;return say('Somebody turned your bag in to the police. It is gone.',5)}const n=(G.people||[]).find(n=>n.g&&!n.cop&&!n.down&&!n.angry&&!n.squat&&!n.activityOverride&&Math.hypot(n.g.position.x-d.x,n.g.position.z-d.z)<40);if(!n)return;const g=n.g;g.position.set(d.x,0,d.z);n.activityOverride='find-bag';n.squat=true;thief={g,n,time:90,a:Math.random()*7};say('Somebody took your bag! You have 90 seconds to get it back.',5)}return}
 const p=thief.g.position,dist=p.distanceTo(h);thief.time-=dt;const a=dist<18?Math.atan2(p.x-h.x,p.z-h.z):thief.a,bxp=p.x,bz=p.z;move(p,Math.sin(a)*(dist<18?4.6:1.2)*dt,Math.cos(a)*(dist<18?4.6:1.2)*dt);if(Math.hypot(p.x-bxp,p.z-bz)<.01)thief.a=Math.random()*7;thief.g.rotation.y=a;walk(thief.g,true,t);
 say(`Catch the bag thief · ${Math.ceil(thief.time)}s · ${Math.round(dist)}m`,.3);if(dist<2.2&&!G.car)recover();else if(thief.time<=0){thief.n.activityOverride=null;thief.n.squat=false;thief=null;S().ditched=null;say('Too late. They are spending your stuff.',5)}}
/* doors */
let back=null;
for(const id of ['home','clothes','store'])registerLandmark(id,R[id],{place:PLACES[id],afterEnter:()=>{back=id;if(id==='home'&&G.s.chapter===1)G.completeHome?.();else say(id==='home'?'Home sweet home.':'Browse around. Grab a cart if you are buying a lot.')},afterExit:()=>{back=null}});
function enter(id,done){return enterLandmark(id,done)}
function exit(){const id=back||['home','clothes','store'].find(k=>insideLandmark(k));if(!id)return;const go=()=>exitLandmark(id,()=>{back=null});const b=basket();if(!b.length){cart=null;return go()}
 panel('You have not paid',b.map(i=>i.name).join(', '),[['🏃 Run out with it',()=>{go();loot=b.slice();cart=loot.length>2?loot:null;hand=cart?[]:loot;G.crime?.(loot.length>2?2:1,'Shoplifting!');say('Get it to your car! Unload it there.',5)}]])}
G.hooks.push((dt,t)=>{G.personalRoomAction=null;G.personalDoorAction=null;const h=G.hero.position;bagBtn.hidden=!G.playing;if(!G.playing)return;dress();if(G.s.hairStyle&&G.hero.userData.h7HairStyle!==G.s.hairStyle)G.setH7Hair(G.s.hairStyle);
 const id=['home','clothes','store'].find(k=>insideLandmark(k));
 if(id&&!G.cityLandmarks.busy&&!G.car){const m=R[id];back=id;const near=m.spots.filter(s=>Math.hypot(s.x-h.x,s.z-h.z)<1.8).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];if(near)G.personalRoomAction=G.action={label:near.label,run:near.run};else if(h.z>m.z+m.d-1.75)G.personalRoomAction=G.action={label:'Exit',run:exit,__doorWrapped:true}}
 else if(!G.cityLandmarks.busy){for(const key of ['home','clothes','store']){const d=PLACES[key].door;if(!G.car&&Math.hypot(d.x-h.x,d.z-h.z)<4.5)G.personalDoorAction=G.action={label:key==='home'?'Go inside':'Shop',run:()=>enter(key),__doorWrapped:true}}
  if(!id&&!G.car){back=null}
  if(loot.length){const c=nearCar();if(c&&!G.car)G.action={label:'Unload into car',run:()=>{for(const i of loot){if(i.type==='food')trunk().push(i);else give(i)}loot=[];cart=null;hand=[];shown='';dress();say('Unloaded. Now get out of here.')}};if(!(cart||hand.length))loot=[]}}
 if(!cartMesh.userData.detailed&&G.createShoppingCart){cartMesh.clear();cartMesh.add(G.createShoppingCart());cartMesh.userData.detailed=true}cartMesh.visible=!!cart&&!G.car&&!G.ride;if(cartMesh.visible){const a=G.hero.rotation.y;cartMesh.position.set(h.x+Math.sin(a)*1.1,0,h.z+Math.cos(a)*1.1);cartMesh.rotation.y=a}
 ditchTick(dt,t)});
G.shop={enter,exit,rooms:R};
