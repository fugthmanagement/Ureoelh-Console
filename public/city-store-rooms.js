// Physical, streamed interior areas and their shared fictional object actions.
import {installStockWork} from './city-stock-work.js?v=324';
import * as T from './vendor/three.module.js';
import {transform} from './city-entrances.js?v=324';
import {G,say,panel,save} from './city3d.js?v=324';
import {fitCityProp} from './city-models.js?v=324';
import './city-store-plan.js?v=324';
const P=globalThis.CityStorePlan,geo=new T.BoxGeometry(1,1,1),mats=new Map(),active=new Map();
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return mats.get(c)};
function box(g,c,x,y,z,w,h,d){if(w<=.015||d<=.015||h<=.015)return null;const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
function sign(g,text,x,y,z,w=3){const c=document.createElement('canvas');c.width=384;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#263642';ctx.fillRect(0,0,384,96);ctx.fillStyle='#e5dfcc';ctx.font='bold 27px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.toUpperCase(),192,48,370);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w*.25),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);m.userData.habitatOwnedSign=true;g.add(m);return m}
function solid(room,x,z,w,d){room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2})}
function spot(room,x,z,label,run){room.spots.push({x:room.x+x,z:room.z+z,label,run})}
function worldDoor(room,d){if(!d)return null;const p=room.g.position,sx=room.g.scale.x||1,sz=room.g.scale.z||1;const q=transform(d.x*sx,d.z*sz,room.heading||0);return{id:d.id,x:p.x+q.x,z:p.z+q.z,w:d.width*Math.abs(sx),width:d.width*Math.abs(sx),axis:Math.abs(Math.sin(room.heading||0))>.5?'z':'x',open:d.open,rear:!!d.rear,door:d}}
export function doorsFor(room){return (room.shopDoors||[]).map(d=>worldDoor(room,d))}
export function doorBlocks(room,x,z,r){return doorsFor(room).some(d=>!d.open&&(d.axis==='z'?Math.abs(z-d.z)<d.w/2+r&&Math.abs(x-d.x)<.12+r:Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<.12+r))}
export function rearDoor(room){return worldDoor(room,(room.shopDoors||[]).find(d=>d.rear))}
function openDoor(room,d,actor=G.hero){if(!d||(!room.g.parent&&!room.g.userData.cityDormantRoom)||!actor?.position)return false;d.open=true;d.hold=3.8;active.set(d,{room,actor,t:d.angle||0});G.poseH7?.(actor,'push-right',.75,.38);G.cityAudio?.sfx('door','',actor.position);G.events?.emit?.('habitat-door',{buildingId:room.id,doorId:d.id,actorId:actor.userData?.residentId??actor.id,variant:'shop-room'});return true}
export function detach(room){for(const d of room?.shopDoors||[])active.delete(d)}
function makeDoor(room,d,rear=false){const g=room.g,hinge=new T.Group();hinge.position.set(d.x-d.width/2+.045,0,d.z+.018);g.add(hinge);
 box(hinge,rear?'#526773':'#887a69',d.width/2-.045,1.13,0,d.width-.08,2.26,.13);box(hinge,'#cdb681',d.width-.19,1.08,.09,.12,.08,.06);box(hinge,'#cdb681',d.width-.19,1.08,-.09,.12,.08,.06);
 const wall=room.stockPlan.palette[0];for(const side of [-1,1])box(g,'#49595d',d.x+side*(d.width/2+.02),1.17,d.z,.10,2.34,.23);box(g,'#49595d',d.x,2.31,d.z,d.width+.15,.12,.23);box(g,wall,d.x,2.69,d.z,d.width+.10,.67,.18);
 const entry={...d,hinge,rear,angle:0,open:false,hold:0};(room.shopDoors??=[]).push(entry);G.cityFixtures?.registerObject?.({id:d.id,type:'door',mesh:hinge,passive:true,keep:!!room.authoredShop,actions:{open:{label:'Open door',duration:.2,run:actor=>openDoor(room,entry,actor?.g||actor||G.hero)}}});
 if(!rear){for(const side of [-1,1]){const z=d.z+side*(.85/room.stockPlan.scaleZ);spot(room,d.x,z,side>0?'Open staff room':'Open sales floor',()=>openDoor(room,entry,G.hero));}sign(g,room.stockPlan.staff.title,d.x,2.72,d.z+.15,Math.min(d.width+.6,3.2))}
 else{spot(room,d.x,d.z+.85/room.stockPlan.scaleZ,'Use service exit',()=>G.buildingInteriors?.rearAccess?.(room,true));sign(g,'Service door',d.x,2.72,d.z+.15,Math.min(d.width+.6,3))}
 return entry
}
function partition(room,door,z,max=room.w){const w=room.w,c=room.stockPlan.palette[0],ends=[[-w,door.x-door.width/2],[door.x+door.width/2,max]];for(const [a,b] of ends){if(b-a<.025)continue;box(room.g,c,(a+b)/2,1.55,z,b-a,3.10,.20);solid(room,(a+b)/2,z,b-a,.20);for(const side of [-1,1])box(room.g,'#49585a',(a+b)/2,.14,z+side*.115,b-a,.17,.04)}}
function stockFixture(room,id,x,z,w,h,d,col){const m=box(room.g,col,x,h/2,z,w,h,d);solid(room,x,z,w,d);if(id&&m)fitCityProp(id,room.g,{position:[x,0,z],size:[w,h,d],hide:[m]});return m}
export function installStoreRooms(room,plan,{authored=false,stockProps=true}={}){
 if(!plan||room.stockPlan)return null;room.stockPlan=plan;room.authoredShop=authored;room.shopDoors=[];const g=room.g,w=room.w,d=room.d,split=plan.split,c=plan.palette;
 const staffRight=plan.staff.bounds[2];partition(room,plan.door,split,staffRight);makeDoor(room,plan.door);
 if(staffRight<w-.1){const length=split+d;box(g,c[0],staffRight,1.55,(split-d)/2,.20,3.1,length);solid(room,staffRight,(split-d)/2,.20,length)}
 if(authored)sign(g,plan.kind==='electronics'?'S.A.E. Electronics':plan.kind==='clothing'?'Threads':plan.kind==='guns'?'Ammo & Supply':'Corner Store',staffRight<w?0:plan.door.x>0?-w*.30:w*.30,2.85,split+.16,Math.min(4,w*.45));
 if(plan.rear){partition(room,plan.rear,-d);makeDoor(room,plan.rear,true)}
 // Decorative textured stock-zone strip; independent opaque ceiling remains the
 // existing physical room slab, and no exterior GLB is requested.
 const strip=box(g,c[1],(staffRight-w)/2,.185,(split-d)/2,staffRight+w-.04,.035,split+d-.04);if(strip)strip.name='Seeded stock room floor';
 const cx=plan.door.x>0?-w*.57:w*.57,back=-d+(split+d)*.23,dep=Math.min(1.10,(split+d)*.33),ww=Math.min(3.0,w*.32);
 if(stockProps){
  const role=['grocery','market','restaurant','cafe','pharmacy','clinic'].includes(room.kind)?'furniture/fridge-01':room.kind==='clothing'?'furniture/closet-02':room.kind==='bank'||room.kind==='electronics'?'furniture/work-table-06':'city/box';
  stockFixture(room,role,cx,back,ww,role.includes('work-table')?.95:1.45,dep,c[2]);
  const zz=back,rx=cx*.24;if(room.kind==='bank'){
   // A clearly fictional records cabinet; no real lock, bypass, or security
   // layout. It retains the same collision footprint as a stock crate.
   const cabinet=stockFixture(room,null,rx,zz,Math.min(1.1,w*.15),.92,dep*.78,'#596a75');
   box(g,'#c8bda3',rx,.79,zz+dep*.4,Math.min(.55,w*.06),.16,.025);
   if(cabinet){cabinet.name='Fictional records cabinet';G.cityFixtures?.registerObject?.({id:room.id+':records-cabinet',type:'container',mesh:cabinet,passive:true,actions:{inspect:{label:'Inspect game records',duration:.25,run:actor=>{if(actor===G.hero)say('Fictional branch records · staff area.');return true}}}})}
   spot(room,rx,(split-d)/2,'Inspect game records',()=>panel('Fictional records cabinet','A decorative game objective marker in the staff office.',[['Review branch information',()=>say('Branch information reviewed.')]]));
  }else{stockFixture(room,'city/box',rx,zz,Math.min(1.1,w*.15),.65,dep*.78,c[1]);box(g,'#baac89',rx,.72,zz,Math.min(.92,w*.13),.14,dep*.71)}
  if(['electronics','bank','office'].includes(room.kind)&&role.includes('work-table'))fitCityProp('furniture/computer-01',g,{position:[cx,1.01,back],size:[.55,.55,.42]});
  if(room.kind==='clothing')for(let i=0;i<4;i++)box(g,['#654f64','#d8c5a5','#596d79','#8b7261'][i],cx-ww*.34+i*ww*.22,1.58,back,.27,.10,dep*.76);
 }
 const px=room.kind==='bank'?cx:plan.door.x,stockZ=(split-d)/2;spot(room,px,stockZ,room.kind==='bank'?'Staff information':'Inspect stock labels',()=>panel(plan.staff.title,'Fictional game supplies and room information.',[['Check room inventory',()=>{const s=G.s.storeInspections??={};s[room.id]={seed:plan.seed,at:G.s.clock||0};const ids=Object.keys(s);if(ids.length>100)delete s[ids[0]];G.events?.emit?.('store-room-checked',{buildingId:room.id,kind:room.kind,seed:plan.seed});say('Room inventory checked.');save()}]]));
 if(!authored){const light=box(g,'#e8e8d6',0,2.99,(split-d)/2,Math.min(3.5,w*.45),.065,.48);if(light)light.name='Stock room fixture light'}
 installStockWork(room,plan);return plan
}
G.hooks.push(dt=>{for(const [d,q] of active){const m=q.room;if(!m.g.parent){d.open=false;d.angle=0;d.hinge.rotation.y=0;active.delete(d);continue}const p=worldDoor(m,d),h=G.hero.position,near=Math.hypot(h.x-p.x,h.z-p.z)<1.4&&Math.abs(h.y||0)<1.4;if(near)d.hold=Math.max(d.hold,.45);else d.hold-=dt;const desire=d.hold>0?1.32:0;d.angle+=(desire-d.angle)*Math.min(1,dt*12);d.hinge.rotation.y=d.angle*(d.rear?-1:1);if(desire===0&&Math.abs(d.angle)<.035){d.angle=0;d.hinge.rotation.y=0;d.open=false;active.delete(d)}}});
G.cityStoreRooms={plan:P.plan,doorsFor,doorBlocks,rearDoor,openDoor,install:installStoreRooms,detach};
