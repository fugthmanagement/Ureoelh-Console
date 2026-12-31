import * as T from './vendor/three.module.js';
import {G,save,say,panel} from './city3d.js?v=321';
import {stockGroups,inventory,receive,beginStock,takeBox,returnBox,placeBox} from './city-stock-core.js?v=321';
const geo=new T.BoxGeometry(1,1,1),mats=new Map(),v=new T.Vector3(),blue='#77d9fd',colors=['#d5a052','#b16549','#4d938b'];
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.85}));return mats.get(c)};
const box=(g,c,x,y,z,w,h,d)=>{const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const world=(m,p)=>{m.g.updateWorldMatrix(true,false);m.g.localToWorld(v.set(p.x,0,p.z));return{x:v.x,z:v.z}};
const roomFor=id=>G.buildingInteriors?.rooms?.get(id)||G.cityLandmarks?.registry?.get(id)?.room;
function label(g,text,x,y,z,w){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#283d3c';ctx.fillRect(0,0,256,64);ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.fillText(text,128,32,245);const tex=new T.CanvasTexture(c);const mesh=new T.Mesh(new T.PlaneGeometry(w,.32),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));mesh.position.set(x,y,z);mesh.name='Stock aisle sign '+text;g.add(mesh)}
function clearLocal(m,x,z,w,d){return !m.solids.some(q=>Math.abs(q.x-m.x-x)<q.w+w&&Math.abs(q.z-m.z-z)<q.d+d)}
export function installStockWork(room,plan){const groups=stockGroups(room.kind==='liquor'?'liquor':plan.kind);if(!groups)return;const g=room.g,front=room.d,split=plan.split,mid=(front+split)/2,sz=plan.scaleZ,sx=plan.scaleX;
 // Keep the main entry-to-counter aisle and side shelves navigable. Smaller
 // physical footprints get shorter aisles rather than obstructing doorways.
 const shelfLen=Math.min(4.8,Math.max(1.6,(front-split)*.37)),shelfW=Math.min(1.05,1.05/sx),shelves=[];
 for(let i=0;i<3;i++){let found=null;for(const x of [(i-1)*room.w*.39,-room.w*.37,room.w*.37,-room.w*.57,room.w*.57]){for(const z of [mid+.8,mid-.55,mid+2,mid-2]){if(z-shelfLen/2<split+.6||z+shelfLen/2>front-1.7||!clearLocal(room,x,z,shelfW/2+.35,shelfLen/2+.34))continue;
 const signSide=x>0?-1:1,px=x+signSide*(shelfW/2+Math.max(.8,.9/sx));if(Math.abs(px)>room.w-.65||!clearLocal(room,px,z,.35/sx,.35/sz))continue;found={x,z,px,signSide};break}if(found)break}
 if(!found)continue;const {x,z,px}=found,c=colors[i];room.solids.push({x:room.x+x,z:room.z+z,w:shelfW/2,d:shelfLen/2});
 const rack=new T.Group();rack.name='Stock aisle '+groups[i];g.add(rack);box(rack,'#637477',x,1,z,.13,2,shelfLen);for(const y of [.24,.8,1.36,1.92])box(rack,'#c5c7b8',x,y,z,shelfW,.09,shelfLen);for(let k=0;k<4;k++)for(let j=0;j<2;j++)box(rack,c,x+(j-.5)*shelfW*.48,.49+(k%2)*.56,z-shelfLen*.35+k*shelfLen*.23,.30,.30,.32);label(rack,groups[i],x,2.18,z+shelfLen/2+.025,1.65);shelves.push({category:groups[i],x:px,z,mesh:rack,aisle:i+1});
 }
 if(!shelves.length)return;
 for(const cat of groups)if(!shelves.some(q=>q.category===cat)){const q=shelves[0],off=(groups.indexOf(cat)-1)*Math.min(1.1,shelfLen*.25);label(q.mesh,cat,q.x+(q.x>0?.6:-.6),1.78,q.z+off,1.1);shelves.push({...q,category:cat,z:q.z+off,aisle:q.aisle})}
 // Pallet in a free side bay, away from both thresholds.
 let pallet=null;for(const x of [room.w*.67,-room.w*.67,room.w*.48,-room.w*.48,0]){for(const z of [front-2.1,front-2.8,split+1.2,mid]){if(clearLocal(room,x,z,.95,.9)){pallet={x,z};break}}if(pallet)break}
 if(!pallet)return;room.stockWork={shelves,pallet,kind:room.kind==='liquor'?'liquor':plan.kind};const group=new T.Group();group.name='Retail delivery pallet';group.position.set(pallet.x,0,pallet.z);g.add(group);room.stockWork.group=group;box(group,'#b19169',0,.11,0,1.12,.14,.92);for(const x of [-.39,0,.39])box(group,'#6e573e',x,.035,0,.14,.08,.91);const jack=new T.Group();jack.name='Delivery pallet jack';group.add(jack);for(const x of [-.32,.32]){box(jack,'#df9f22',x,.055,.05,.12,.09,.83);box(jack,'#3c4448',x,.075,.45,.15,.14,.14)}box(jack,'#e6a12a',0,.08,-.49,.86,.12,.20);box(jack,'#3e4649',0,.48,-.61,.08,.82,.08);box(jack,'#3e4649',0,.92,-.61,.42,.09,.08);const stacks=new T.Group();group.add(stacks);room.stockWork.stacks=stacks;group.visible=false;
}
// Carry geometry follows player's chest; no teleporting inventory or auto stock.
const carry=new T.Group();carry.name='Hand carried stock carton';box(carry,'#bc9466',0,0,0,.44,.34,.4);box(carry,'#e5cba5',0,.174,0,.09,.012,.4);carry.position.set(0,1.06,.40);carry.visible=false;G.hero.add(carry);
const dots=new T.Group();dots.name='Work-only scanner guide';G.scene.add(dots);for(let i=0;i<24;i++)box(dots,blue,0,.16,0,.11,.035,.11).visible=false;let scanned=null,lastRoom=null,lastDraw='',lastRouteAt=0;const s=()=>G.s,shift=()=>G.employment?.active;
function managerPoint(id){const m=roomFor(id);if(!m)return null;return (m.spots||[]).find(q=>/checkout|^pay$|counter/i.test(q.label))||null}
function kindFor(id){const room=roomFor(id);if(room)return room.kind==='liquor'?'liquor':room.stockWork?.kind||room.kind;const b=G.buildings?.find(b=>b.id===id);return id==='store'?'grocery':id==='clothes'?'clothing':b&&G.buildingInteriors?.interiorType(b)}
function receiveDelivery(id,key,n){const ok=receive(s(),id,key,n,kindFor(id));if(ok)save();return ok}
function start(q){const ok=beginStock(s(),q.buildingId,q.id,kindFor(q.buildingId));if(ok)save();return ok}
function stop(q){if(q?.buildingId&&returnBox(s(),q.buildingId))save();carry.visible=false;scanned=null;dots.children.forEach(d=>d.visible=false)}
function activeRoom(){const m=roomFor(shift()?.buildingId);return m?.stockWork&&m.g.parent&&m.g.visible&&!G.car&&!G.ride&&Math.abs(G.hero.position.x-m.x)<m.w&&Math.abs(G.hero.position.z-m.z)<m.d?m:null}
function scanAll(){const m=activeRoom();if(!m)return false;scanned=shift().id;say('FME scanned the pallet. Pick up a carton for aisle directions.');return true}
function status(){const id=shift()?.buildingId,m=roomFor(id),row=id&&inventory(s(),id);return {buildingId:id||null,remaining:row?.boxes.length||0,carrying:row?.boxes.find(b=>b.state==='carry')?.category||null,scanned:scanned===shift()?.id,shelves:m?.stockWork?.shelves.map(q=>({category:q.category,aisle:q.aisle}))||[],inside:!!activeRoom()}}
function pointFor(m,q){return world(m,q)}
function tick(dt){const m=activeRoom(),q=shift();if(!G.playing||!m||!q){carry.visible=false;dots.children.forEach(d=>d.visible=false);if(lastRoom){lastRoom.stockWork.group.visible=false;lastRoom=null;lastDraw=''}return}if(lastRoom!==m){if(lastRoom)lastRoom.stockWork.group.visible=false;lastDraw="";}lastRoom=m;
 const row=inventory(s(),q.buildingId);if(!row)return;const w=m.stockWork,p=G.hero.position,b=row.boxes.find(b=>b.state==='carry'),pallet=pointFor(m,w.pallet);
 // For small shops fit repeated categories to existing reachable aisle rack.
 const target=b&&(w.shelves.find(x=>x.category===b.category));const count=row.boxes.filter(b=>b.state==='pallet').length,key=m.id+':'+count;
 w.group.visible=count>0;carry.visible=!!b;if(lastDraw!==key){lastDraw=key;w.stacks.clear();for(let i=0;i<Math.min(count,9);i++){const item=row.boxes.filter(b=>b.state==='pallet')[i];const bx=box(w.stacks,colors[Math.max(0,stockGroups(w.kind).indexOf(item.category))],(i%3-1)*.34,.32+Math.floor(i/3)*.31,0,.31,.30,.62);bx.name='Carton · '+item.category}}
 if(!b&&count&&dist(p,pallet)<1.55){G.action={label:'Pick up stock carton',run:()=>{if(activeRoom()!==m||dist(G.hero.position,pallet)>1.55)return;const n=takeBox(s(),q.buildingId);if(n){G.poseH7?.(G.hero,'push-right',.7,.3);say('Carton: '+n.category);save()}}}}
 if(b&&target){const at=pointFor(m,target);const wrong=w.shelves.find(x=>x.category!==b.category&&dist(p,pointFor(m,x))<1.15&&dist(p,at)>=1.35);if(wrong){G.action={label:'Inspect '+wrong.category+' shelf',run:()=>say('Wrong aisle. Carton belongs in '+b.category+'.')}}if(dist(p,at)<1.35){G.action={label:'Stock '+b.category,run:()=>{if(activeRoom()!==m||dist(G.hero.position,at)>1.35)return;const put=placeBox(s(),q.buildingId,b.category);if(put){G.employment?.recordTask(q.buildingId,put.id);G.poseH7?.(G.hero,'push-right',.7,.3);save();say('Stocked '+put.category+' on aisle '+target.aisle);G.events?.emit?.('retail-stocked',{businessId:m.id,category:put.category,taskId:put.id})}}}}
 if(scanned===q.id){if((lastRouteAt-=dt)<=0){lastRouteAt=.3;const route=globalThis.CityFloorPlan?.route([m.x-m.w,m.z-m.d,m.x+m.w,m.z+m.d],m.solids,p,at,.38,.7)||[];for(let i=0;i<dots.children.length;i++){const d=dots.children[i],pos=route[route.length<=24?i:Math.floor(i*route.length/24)];d.visible=!!pos&&i<route.length;if(d.visible)d.position.set(pos.x,.18,pos.z)}}return}}
 dots.children.forEach(d=>d.visible=false);
}
function shopperStops(m,n){return (m.stockWork?.shelves||[]).filter((_,i)=>i===n.rid%3||i===(n.rid+1)%3).map(q=>({...world(m,q),category:q.category}));}
function customerQuestion(m,n,category){if(activeRoom()!==m||!category||document.getElementById('panel')?.hidden===false)return false;const shelf=m.stockWork.shelves.find(q=>q.category===category);if(!shelf)return false;const options=m.stockWork.shelves.map(q=>q.category).filter((x,i,a)=>a.indexOf(x)===i);panel(n.name||'Customer','Excuse me, where can I find '+category.toLowerCase()+'?',options.map(c=>['Aisle '+m.stockWork.shelves.find(q=>q.category===c).aisle+' · '+c,()=>{if(c===category){say('Customer: Thank you!');G.employment?.recordTask(m.id,'help:'+shift().id+':'+n.rid+':'+category);G.events?.emit?.('retail-help',{businessId:m.id,actorId:n.rid,category})}else say('Customer: I think that is the wrong aisle.');}]));return true;}
G.stockWork={shopperStops,customerQuestion,install:installStockWork,start,stop,status,scanAll,managerPoint,receiveDelivery,roomFor};if(document.readyState==='complete')G.hooks.push(tick);else window.addEventListener('load',()=>G.hooks.push(tick),{once:true});
