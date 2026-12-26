// Persistent procedural building interiors. A building's seed and generated layout are saved per save slot.
import * as T from './vendor/three.module.js';
import {G,buildings,rooms,say,panel,save} from './city3d.js?v=14';
const unit=new T.BoxGeometry(1,1,1),mats=new Map(),S=()=>G.s;
function mat(c,glow=false){const k=c+glow;if(!mats.has(k))mats.set(k,glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.78}));return mats.get(k)}
function box(g,c,x,y,z,sx,sy,sz,glow=false){const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
for(const b of buildings){box(G.scene,'#39e8ff',b.door.x,1.2,b.door.z-1.15,1.8,2.4,.12,true);box(G.scene,'#07101f',b.door.x,1.2,b.door.z-1.06,1.48,2.12,.08);box(G.scene,'#ffc66b',b.door.x+.48,1.15,b.door.z-1.0,.08,.08,.05,true);box(G.scene,'#ff3fae',b.door.x,2.65,b.door.z-1.02,2.2,.12,.08,true)}
function rng(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function makeInterior(b,index){const saved=(S().buildingRooms||={})[b.id]||{},seed=saved.seed||((index+1)*7919+Math.floor(Math.abs(b.x*13+b.z*29))+1),r=rng(seed),kind=saved.kind||(b.kind==='apartment'?'apartment':r()<.08?'bank':r()<.25?'apartment':r()<.62?'store':r()<.82?'office':'hangout'),w=8+Math.floor(r()*3),d=7+Math.floor(r()*3),x=1100+index*42,z=0,g=new T.Group();g.position.set(x,0,z);G.scene.add(g);
 const room={id:b.id,x,z,w,d,solids:[],spots:[],g,seed,kind};rooms.push(room);const wallSolid=(px,pz,sx,sz)=>room.solids.push({x:x+px,z:z+pz,w:sx/2,d:sz/2});wallSolid(0,-d,w*2,.5);wallSolid(-w,0,.5,d*2);wallSolid(w,0,.5,d*2);wallSolid(-w/2-.65,d,w-.7,.5);wallSolid(w/2+.65,d,w-.7,.5);
 const floor=kind==='store'?'#34445a':kind==='apartment'?'#526174':kind==='office'?'#3b4657':'#302b4c',wall=kind==='store'?'#26384e':kind==='apartment'?'#34445e':kind==='office'?'#29384d':'#302044';
 box(g,floor,0,0,0,w*2,.12,d*2);box(g,wall,0,2,-d,w*2,4,.35);box(g,wall,-w,2,0,.35,4,d*2);box(g,wall,w,2,0,.35,4,d*2);box(g,wall,0,2,d,w*2,4,.35);
 box(g,'#07101f',0,4.1,0,w*2,.15,d*2);
 const solid=(px,pz,sx,sz)=>room.solids.push({x:x+px,z:z+pz,w:sx/2,d:sz/2});
 const spot=(px,pz,label,run)=>room.spots.push({x:x+px,z:z+pz,label,run});
 const neon=()=>box(g,r()<.5?'#39e8ff':'#ff3fae',0,2.8,-d+.25,Math.min(w,4),.08,.05,true);
 if(kind==='store'){for(let row=0;row<2;row++)for(let col=0;col<3;col++){const px=-w+2.2+col*(w-1)/2,pz=-d+2.2+row*3.4;box(g,'#526174',px,.65,pz,1.1,1.3,1.4);for(let k=0;k<3;k++)box(g,['#39e8ff','#ff3fae','#ffc66b'][k],px,.95+k*.18,pz,.8,.08,1.1,true);solid(px,pz,1.2,1.5)}box(g,'#26384e',w-2,.7,d-2,2.2,1.4,1);spot(w-2,d-3,'Checkout',()=>panel('Store register','The clerk looks up from the counter. Browse the shelves, then use checkout.',[['Ask about work',()=>say('Clerk: Check back tomorrow. We might need a shift covered.')],['Leave',()=>{}]]));neon()}
 else if(kind==='apartment'){box(g,'#26384e',-w+2,.55,-d+2,3.2,1.1,2);box(g,'#397bff',-w+2,1.15,-d+1.5,3,.12,1,true);box(g,'#526174',w-2,.4,-d+2,2.8,.8,1.8);spot(-w+2,-d+2,'Rest',()=>{S().hp=100;S().clock=(S().clock||0)+180;say('You got some rest.');save()});spot(w-2,-d+2,'Search apartment',()=>say('Nothing new here yet.'))}
 else if(kind==='bank'){box(g,'#526174',0,.7,-d+2,5,1.4,1.5);box(g,'#39e8ff',0,1.45,-d+1.2,2.4,.08,.05,true);box(g,'#26384e',w-2,.8,0,1.5,1.6,2);box(g,'#ffc66b',w-2,1.7,-.5,.9,.08,.05,true);spot(0,-d+2,'Speak to teller',()=>panel('Bank teller','The teller can help with your account. Keep your money secure.',[['Check balance',()=>say('Your current cash: 
 else{box(g,'#493d68',0,.4,-d+2,4,.8,1.4);spot(0,-d+2,'Talk to the host',()=>say('Host: Come back when the place is open.'))}
 // Always keep a clear central aisle and a door-side exit.
 box(g,'#07101f',0,.08,d-.7,2.4,.04,.12);box(g,'#39e8ff',0,1.1,d-.1,1.6,2,.12,true);
 saved.seed=seed;saved.kind=kind;saved.layoutVersion=1;(S().buildingRooms||={})[b.id]=saved;
 return room}
const made=new Map(),back=[];
function enter(b){if(G.car)return say('Park before going inside.');const h=G.hero.position;back.push({x:h.x,z:h.z,building:b.id});let m=made.get(b.id);if(!m)m=makeInterior(b,buildings.indexOf(b)),made.set(b.id,m);h.set(m.x,0,m.d-2);G.action=null;say(kindText(m.kind)+' · '+b.id.replace('building-','Building '),3);save()}
function kindText(k){return({store:'Store interior',apartment:'Apartment interior',office:'Office interior',hangout:'Local business'})[k]||'Interior'}
function leave(){const h=G.hero.position,b=back.pop();if(!b)return;h.set(b.x,0,b.z);G.action=null;save();say('Back outside.',2)}
function tick(){if(!G.playing||G.car)return;const h=G.hero.position;if(h.x>500){const m=rooms.find(q=>Math.abs(h.x-q.x)<q.w&&Math.abs(h.z-q.z)<q.d);if(!m||!made.has(m.id))return;const exit=Math.hypot(h.x-m.x,h.z-(m.z+m.d-1))<2.2;if(exit)G.action={label:'Exit building',run:leave};return}
 let best=null,dist=4.2;for(const b of buildings){const d=Math.hypot(h.x-b.door.x,h.z-b.door.z);if(d<dist){dist=d;best=b}}if(best)G.action={label:'Enter '+best.kind,run:()=>enter(best)}}
G.hooks.push(tick);
G.buildingInteriors={enter,leave,rooms:made};
+S().cash)],['Leave',()=>{}]]));spot(w-2,0,'ATM',()=>panel('ATM','Access your city bank account.',[['Deposit $50',()=>{if(S().cash<50)return say('You need $50.');S().cash-=50;S().bank=(S().bank||0)+50;save();say('Deposit complete.')}],['Withdraw $50',()=>{if((S().bank||0)<50)return say('Not enough in the account.');S().bank-=50;S().cash+=50;save();say('Withdrawal complete.')}]]))}
 else if(kind==='office'){box(g,'#526174',0,.6,-d+2,5,1.2,1.4);box(g,'#39e8ff',0,1.3,-d+1.2,2,.08,.05,true);spot(0,-d+2,'Front desk',()=>panel('Front desk','A receptionist asks what you need.',[['Ask about a job',()=>say('Reception: Leave your name and number.')],['Leave',()=>{}]]))}
 else{box(g,'#493d68',0,.4,-d+2,4,.8,1.4);spot(0,-d+2,'Talk to the host',()=>say('Host: Come back when the place is open.'))}
 // Always keep a clear central aisle and a door-side exit.
 box(g,'#07101f',0,.08,d-.7,2.4,.04,.12);box(g,'#39e8ff',0,1.1,d-.1,1.6,2,.12,true);
 saved.seed=seed;saved.kind=kind;saved.layoutVersion=1;(S().buildingRooms||={})[b.id]=saved;
 return room}
const made=new Map(),back=[];
function enter(b){if(G.car)return say('Park before going inside.');const h=G.hero.position;back.push({x:h.x,z:h.z,building:b.id});let m=made.get(b.id);if(!m)m=makeInterior(b,buildings.indexOf(b)),made.set(b.id,m);h.set(m.x,0,m.d-2);G.action=null;say(kindText(m.kind)+' · '+b.id.replace('building-','Building '),3);save()}
function kindText(k){return({store:'Store interior',apartment:'Apartment interior',office:'Office interior',hangout:'Local business'})[k]||'Interior'}
function leave(){const h=G.hero.position,b=back.pop();if(!b)return;h.set(b.x,0,b.z);G.action=null;save();say('Back outside.',2)}
function tick(){if(!G.playing||G.car)return;const h=G.hero.position;if(h.x>500){const m=rooms.find(q=>Math.abs(h.x-q.x)<q.w&&Math.abs(h.z-q.z)<q.d);if(!m||!made.has(m.id))return;const exit=Math.hypot(h.x-m.x,h.z-(m.z+m.d-1))<2.2;if(exit)G.action={label:'Exit building',run:leave};return}
 let best=null,dist=4.2;for(const b of buildings){const d=Math.hypot(h.x-b.door.x,h.z-b.door.z);if(d<dist){dist=d;best=b}}if(best)G.action={label:'Enter '+best.kind,run:()=>enter(best)}}
G.hooks.push(tick);
G.buildingInteriors={enter,leave,rooms:made};
