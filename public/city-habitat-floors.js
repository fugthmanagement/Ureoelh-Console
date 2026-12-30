// Stream exactly one occupied tower floor. Each floor is a fully enclosed seeded
// apartment/office plan, never a roofless city cutaway. Doors, geometry and routes
// share collision-sized local-metre coordinates; the elevator keeps the lot ID.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,panel,say,save} from './city3d.js?v=303';
import './cardinal-habitat.js?v=2';
import './city-floor-plan.js?v=303';
import {fitCityProp} from './city-models.js?v=303';
const H=globalThis.CardinalHabitat,P=globalThis.CityFloorPlan,registered=new Map(),geo=new T.BoxGeometry(1,1,1),mats=new Map(),floorHeight=P.HEIGHT,unitCache=new Map();
let active=null,ride=null,doorCount=0;
const mat=(c,glow=false)=>{const key=c+glow;if(!mats.has(key))mats.set(key,glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(key)};
const box=(g,c,x,y,z,w,h,d,glow=false)=>{if(w<=0||h<=0||d<=0)return null;const m=new T.Mesh(geo,mat(c,glow));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m};
const finishMaps=new Map(),finishMats=new Map();
function floorFinish(role,color){const key=role+'|'+color;if(finishMats.has(key))return finishMats.get(key);let map=finishMaps.get(role);if(!map){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),rnd=P.rng('city-finish:'+role);ctx.fillStyle=role==='wood'?'#cfb9a0':'#c7c8bf';ctx.fillRect(0,0,128,128);const pixels=ctx.getImageData(0,0,128,128);for(let i=0;i<pixels.data.length;i+=4){const v=(rnd()-.5)*(role==='wood'?15:20);for(let j=0;j<3;j++)pixels.data[i+j]+=v}ctx.putImageData(pixels,0,0);if(role==='wood'){ctx.strokeStyle='#796b5455';ctx.lineWidth=1.1;for(let x=0;x<128;x+=16){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,128);ctx.stroke();const z=(x*23)%68;ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+16,z);ctx.stroke()}}else{ctx.strokeStyle='#737d7b60';ctx.lineWidth=1;for(const x of [0,64,127]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,128);ctx.stroke();ctx.beginPath();ctx.moveTo(0,x);ctx.lineTo(128,x);ctx.stroke()}}map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,3);finishMaps.set(role,map)}const m=new T.MeshStandardMaterial({color,map,roughness:.88});finishMats.set(key,m);return m}
function surface(g,c,x,y,z,w,h,d,role){const m=box(g,c,x,y,z,w,h,d);if(m){const plain=mat(c);m.material=[plain,plain,floorFinish(role,c),plain,plain,plain]}return m}
const close=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),blockedBy=(o,x,z,r)=>Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r;
const world=(b,q,y=0)=>({x:b.x+q.x,z:b.z+q.z,y}),local=(b,q)=>({x:q.x-b.x,z:q.z-b.z});
function text(g,s,x,y,z,width=2,yaw=0){const c=document.createElement('canvas');c.width=384;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#25353e';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#c4a56e';ctx.fillRect(0,0,c.width,4);ctx.font='bold 31px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f5f1e3';ctx.fillText(s,192,50,370);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(width,width*.25),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=yaw;m.userData.floorSign=true;g.add(m);return m}
function disposeSigns(g){g?.traverse(o=>{if(o.userData.floorSign){o.geometry.dispose();o.material.map.dispose();o.material.dispose()}})}
function unitWorld(b,u){return {...u,entry:world(b,u.entry,u.floor*floorHeight),destination:world(b,u.destination,u.floor*floorHeight),door:{...u.door,...world(b,u.door,u.floor*floorHeight)}}}
function getBuilding(id){return registered.get(id)?.b||G.buildings?.find(b=>b.id===id)}
function rawPlan(b,floor,e){return P.plan(b,floor,{elevator:e?local(b,e.point):undefined})}
function layoutFor(id,floor=0){const b=getBuilding(id);if(!b||!P.tower(b)||!Number.isInteger(floor)||floor<0||floor>=P.floorCount(b))return null;const e=registered.get(id);if(floor===0&&e?.ground)return e.ground.plan;const p=rawPlan(b,floor,e);return {...p,units:p.units.map(u=>unitWorld(b,u))}}
function unitsFor(id){const b=getBuilding(id);if(!b||!P.tower(b))return[];let out=unitCache.get(id);if(!out){out=[];for(let f=0;f<P.floorCount(b);f++){const p=rawPlan(b,f);out.push(...p.units.map(u=>{const {rooms,palette,...small}=unitWorld(b,u);return small}))}if(unitCache.size>96)unitCache.delete(unitCache.keys().next().value);unitCache.set(id,out)}return out}
const elevatorY=2.15;
function elevatorPanel(g,b,e,floor,ground=false){const p=local(b,e.point),group=new T.Group();group.name='Elevator sliding double doors and call panel';group.position.set(p.x,0,p.z+.67);g.add(group);const z=0;
 // Thin door face against the lobby wall, outside normal walk space. The actual
 // closed cabin is rendered only during travel, avoiding stacked geometry.
 for(const k of [-1,1])box(group,'#64757c',k*.46,1.14,z,.89,2.28,.12);box(group,'#253740',0,1.15,z-.075,.035,2.26,.025);for(const k of [-1,1])box(group,'#233841',k*.96,1.2,z-.02,.11,2.4,.19);box(group,'#233841',0,2.34,z-.02,2.02,.14,.18);box(group,'#34464f',1.15,1.25,z-.05,.21,.35,.14);box(group,'#9ee5ca',1.15,1.29,z-.13,.09,.09,.018,true);text(group,`LIFT  ${String(floor+1).padStart(2,'0')}`,0,2.57,z-.12,1.55,Math.PI);return group}
function cabin(e){const g=new T.Group();g.name='Enclosed moving elevator';g.position.set(e.point.x,0,e.point.z);G.scene.add(g);const w=1.95,d=1.9,h=2.72;
 box(g,'#414e55',0,-.06,0,w,.13,d);box(g,'#d3d4cc',0,h+.09,0,w,.18,d);for(const k of [-1,1]){box(g,'#a1a7a6',k*w/2,h/2,0,.13,h,d);box(g,'#293e48',k*w/2-k*.075,1.02,0,.05,.085,d-.2)}box(g,'#7c8d91',0,h/2,d/2,w,h,.13);for(const k of [-1,1])box(g,'#677981',k*w/4,h/2,-d/2,w/2-.018,h,.13);box(g,'#ecf7ea',0,h-.04,0,1.20,.06,.65,true);box(g,'#a0ecd2',.80,1.4,.83,.10,.16,.04,true);return g}
const authoredGroundUnits=(b,m)=>{const p={x:m.x,z:m.z};const bounds=[-m.w,-m.d,m.w,m.d];return [{id:`${b.id}:floor:0:unit:authored`,number:101,floor:0,bounds,entry:{x:m.x,z:m.z+m.d-.95,y:0},destination:{x:m.x,z:m.z+m.d-1.55,y:0},label:'Ground floor',kind:'apartment'}]};
export function registerApartment(b,m){if(!b||!m||!P.tower(b)||!b.habitat)return null;m.spots??=[];if(registered.get(b.id)?.m===m)return registered.get(b.id);
 const sx=m.g.scale.x||1,sz=m.g.scale.z||1,floors=Array.from({length:P.floorCount(b)},(_,i)=>i),p=rawPlan(b,0);let point;
 // The procedural lobby and lift align vertically across every floor. Authored
 // ground floors keep their existing features, so search their free frontage.
 if(m.proceduralGround)point=world(b,p.elevator,0);
 else {for(const rx of [-.63,.63,.40,-.40,.78,-.78,.23,-.23,0]){const q={x:m.x+rx*m.w,z:m.z+m.d-.83,y:0};if(!m.solids.some(o=>blockedBy(o,q.x,q.z,.53))){point=q;break}}if(!point){for(const z of [.65,.45,.2])for(const rx of [-.68,.68,-.35,.35,0]){const q={x:m.x+rx*m.w,z:m.z+z*m.d,y:0};if(!point&&!m.solids.some(o=>blockedBy(o,q.x,q.z,.53)))point=q}}}
 if(!point){for(let z=m.z+m.d-.75;z>m.z-m.d+.75&&!point;z-=.5){for(let x=m.x-m.w+.65;x<m.x+m.w-.65&&!point;x+=.45){if(Math.abs(x-m.x)<1.18)continue;if(!m.solids.some(o=>blockedBy(o,x,z,.56)))point={x,z,y:0}}}}
 if(!point){point={x:m.x,z:m.z+m.d-.75,y:0}; // do not strand any tower; existing clear doorway is fallback
  if(m.solids.some(o=>blockedBy(o,point.x,point.z,.45)))return null;
 }
 const e={b,m,floors,point,units:unitsFor(b.id),ground:null};registered.set(b.id,e);
 const host=new T.Group();host.name='Ground-floor tower fixtures';host.scale.set(1/sx,1,1/sz);host.position.set((b.x-m.x)/sx,0,(b.z-m.z)/sz);m.g.add(host);
 if(m.proceduralGround){const f=buildFloor(e,0,host);e.ground=f;m.solids.push(...f.solids);m.spots.push(...f.spots);m.units=f.units;e.units=[...f.units,...e.units.filter(u=>u.floor>0)];}
 else{e.ground={floor:0,y:0,e,buildingId:b.id,g:host,solids:m.solids,doors:[],spots:[],units:authoredGroundUnits(b,m),elevator:point,plan:{...p,units:authoredGroundUnits(b,m),authored:true}};e.units=[...e.ground.units,...e.units.filter(u=>u.floor>0)];e.display=elevatorPanel(host,b,e,0,true);m.spots.push({...point,label:'Use elevator',run:()=>selectFloor(b.id)});}
 return e
}
function buildFloor(e,floor,groundHost){const {b}=e,y=floor*floorHeight,g=groundHost||new T.Group(),solids=[],doors=[],spots=[],p=rawPlan(b,floor,e),units=p.units.map(u=>unitWorld(b,u)),ground=!!groundHost;
 if(!ground){g.name=`Occupied floor ${floor+1} · ${b.id}`;g.position.set(b.x,y,b.z);G.scene.add(g)}
 const hw=b.w/2,hd=b.d/2,base=ground?.18:.04,ceiling=3.1,color=p.palette[0],trim='#4d5757',floorCol='#9b9e93';
 const addSolid=(x,z,w,d)=>solids.push({x:b.x+x,z:b.z+z,w:w/2,d:d/2});
 const slab=box(g,floorCol,0,base-.12,0,b.w,.24,b.d);if(slab)slab.name='Opaque structural floor slab';
 // Ground has exterior walls in its building controller; the procedural floor
 // itself still gets an opaque top slab. No upper block shares this face.
 if(!ground){const top=box(g,'#cbd0c8',0,3.175,0,b.w+.06,.15,b.d+.06);top.name='Opaque ceiling slab';for(const [x,z,w,d] of [[0,-hd,b.w+.18,.18],[0,hd,b.w+.18,.18],[-hw,0,.18,b.d-.18],[hw,0,.18,b.d-.18]]){box(g,color,x,(base+ceiling)/2,z,w,ceiling-base,d);addSolid(x,z,w,d)}}
 for(const [i,hall] of p.halls.entries()){const [a,c,d,f]=hall.bounds;surface(g,p.palette[1],(a+d)/2,base+.012+i*.003,(c+f)/2,d-a,.018,f-c,'tile');const len=d-a,dep=f-c;for(const k of [-1,1]){if(len>=dep)box(g,'#c8b791',(a+d)/2,base+.035,(c+f)/2+k*(dep/2-.14),Math.max(.1,len-.25),.012,.035);else box(g,'#c8b791',(a+d)/2+k*(len/2-.14),base+.035,(c+f)/2,.035,.012,Math.max(.1,dep-.25))}
  box(g,'#eaf0dd',(a+d)/2,ceiling-.08,(c+f)/2,len>=dep?Math.min(2.7,len*.6):.45,.065,len>=dep?.45:Math.min(2.7,dep*.6),true)}
 // Room floor finishes do not share surfaces. Unit floor covers exactly its area,
 // private-room mats sit incrementally above their own base surface.
 for(const u of units){const [x0,z0,x1,z1]=u.bounds;surface(g,u.palette[2],(x0+x1)/2,base+.016,(z0+z1)/2,x1-x0-.035,.025,z1-z0-.035,'wood')}
 for(const r of p.rooms){const [a,c,d,f]=r.bounds,w=d-a,dep=f-c;const col=r.use==='bathroom'?'#b2c4c4':r.use==='bedroom'?'#b3b4a5':r.use==='meeting'?'#9b9f99':r.palette[2];if(r.use==='bathroom'||r.use==='bedroom'||r.use==='meeting')box(g,col,(a+d)/2,base+.038,(c+f)/2,w-.12,.016,dep-.12);
  if(r.use==='bathroom'){for(let x=a+.35;x<d-.10;x+=.55)box(g,'#839b9c',x,base+.050,(c+f)/2,.015,.009,dep-.14);for(let z=c+.35;z<f-.10;z+=.55)box(g,'#839b9c',(a+d)/2,base+.051,z,w-.14,.008,.015)}
  if(r.use==='living'||r.use==='studio'){box(g,r.palette[3],(a+d)/2,base+.044,(c+f)/2,Math.min(1.8,w*.45),.028,Math.min(2.25,dep*.48));}
  box(g,'#f7f1d9',(a+d)/2,ceiling-.06,(c+f)/2,Math.min(.70,w*.38),.07,Math.min(.70,dep*.38),true)
 }
 const wall=(x0,z0,x1,z1,c=color)=>{const wid=Math.max(.18,Math.abs(x1-x0)),dep=Math.max(.18,Math.abs(z1-z0)),x=(x0+x1)/2,z=(z0+z1)/2;box(g,c,x,(base+ceiling)/2,z,wid,ceiling-base,dep);addSolid(x,z,wid,dep); // skirting slightly proud of plaster
  if(wid>=dep)for(const k of [-1,1])box(g,trim,x,base+.095,z+k*.105,wid,.13,.042);else for(const k of [-1,1])box(g,trim,x+k*.105,base+.095,z,.042,.13,dep)};
 for(const q of p.walls)wall(q.a.x,q.a.z,q.b.x,q.b.z);
 for(const q of p.doors){const u=units.find(u=>u.id===q.unitId);const axis=q.axis==='x',dw=q.width,depth=.14;
  const hinge=new T.Group(),frame=new T.Group();frame.position.set(q.x,base,q.z);frame.rotation.y=axis?0:Math.PI/2;g.add(frame);hinge.position.set(-dw/2+.04,0,0);frame.add(hinge);
  const leafHeight=2.20;box(hinge,q.kind==='entry'?'#465860':'#b4a18a',dw/2-.04,leafHeight/2,0,dw-.08,leafHeight,depth);box(hinge,'#bfa16e',dw-.22,1.02,.09,.13,.07,.055);box(hinge,'#bfa16e',dw-.22,1.02,-.09,.13,.07,.055);
  for(const k of [-1,1])box(frame,'#45575c',k*(dw/2+.035),1.16,0,.085,2.32,.24);box(frame,'#45575c',0,2.26,0,dw+.15,.12,.24);box(frame,color,0,(2.32+ceiling-base)/2,0,dw+.15,Math.max(.025,ceiling-base-2.32),.18);
  const label=q.kind==='entry'?`${u.number} · ${u.kind==='apartment'?(u.baths?'1BR':'STUDIO'):'SUITE'}`:q.id.endsWith('bathroom')?'BATH':'PRIVATE';
  text(frame,label,0,2.52,.13,Math.min(dw+.08,1.75));text(frame,label,0,2.52,-.13,Math.min(dw+.08,1.75),Math.PI);
  const d={...q,x:b.x+q.x,z:b.z+q.z,w:dw,u,hinge,open:false,motion:null,hold:0};doors.push(d);
  const labelAction=q.kind==='entry'?`Open ${u.kind==='apartment'?'apartment':'suite'} ${u.number}`:q.id.endsWith('bathroom')?'Open bathroom':'Open private room';
  spots.push({x:d.x+q.normal.x*.48,z:d.z+q.normal.z*.48,label:labelAction,run:()=>open(d,G.hero,2)});
 }
 for(const o of p.fixtures){addSolid(o.x,o.z,o.w,o.d);const fg=new T.Group();fg.position.set(o.x,base,o.z);if(o.angle)fg.rotation.y=o.angle;g.add(fg);const w=o.angle?o.d:o.w,d=o.angle?o.w:o.d;
  if(o.type==='bed'){box(fg,'#776957',0,.18,0,w,.35,d);box(fg,'#f1ead9',0,.42,0,w-.04,.18,d-.05);box(fg,o.palette[3],0,.54,d*.14,w-.065,.065,d*.67);box(fg,'#edeada',0,.56,-d*.34,w*.68,.11,d*.22);box(fg,'#534a42',0,.68,-d/2+.04,w,.93,.10);}
  else if(o.type==='bath'){box(fg,'#e3e5dc',0,.26,.10,w*.88,.5,d*.66);box(fg,'#f4f3e8',0,.55,-d*.05,w,.07,d*.85);box(fg,'#c1d8d6',0,.595,-d*.06,w*.60,.02,d*.50);box(fg,'#ebece3',0,.74,-d*.35,w,.4,d*.27);}
  else if(o.type==='sofa'){box(fg,o.palette[3],0,.23,0,w,.45,d);box(fg,'#e0d5bd',0,.48,.02,w*.64,.16,d*.85);box(fg,o.palette[3],-w*.37,.65,0,w*.25,.78,d);for(const k of [-1,1])box(fg,o.palette[3],0,.52,k*d*.43,w,.45,d*.14)}
  else if(o.type==='kitchen'){box(fg,'#697d80',0,.48,0,w,.96,d);box(fg,'#dbd8c7',0,1.0,0,w+.06,.095,d+.02);box(fg,'#546b70',0,1.06,-d*.20,w*.70,.025,d*.38);box(fg,'#b5c7ca',0,1.19,-d*.32,.07,.25,.07);}
  else if(o.type==='desk'||o.type==='meetingTable'){for(const x of [-w*.38,w*.38])for(const z of [-d*.36,d*.36])box(fg,'#53626a',x,.37,z,.08,.74,.08);box(fg,'#b4a48a',0,.78,0,w,.12,d);if(o.type==='desk'){box(fg,'#35434b',0,1.03,-d*.19,w*.64,.43,.06);box(fg,'#527d88',0,1.05,-d*.155,w*.55,.33,.025,true)}}
  else{box(fg,'#9b8d7c',0,.61,0,w,1.22,d);box(fg,'#d4c7b0',0,1.28,0,w,.09,d);}
  const prop={bed:['furniture/bed-02',.87],sofa:['furniture/couch-08',.92],kitchen:['furniture/kitchen-d-01',1.05],desk:['furniture/work-table-06',.83],meetingTable:['furniture/kitchen-table-09',.84],storage:['furniture/closet-01',1.28]}[o.type];if(prop)fitCityProp(prop[0],fg,{position:[0,0,0],size:[w,prop[1],d],hide:[...fg.children]});
 }
 // Wall-mounted frosted panes with an opaque back and picture frames lend depth
 // without allowing adjacent lot geometry or a lower floor to show through.
 if(!ground)for(const u of units){const [a,c,d,f]=u.bounds;for(const x of [a,d])if(Math.abs(Math.abs(x)-hw)<.03){const z=(c+f)/2,sign=Math.sign(x),xx=x-sign*.108,w=Math.min(1.6,(f-c)*.62);box(g,'#4b5f68',xx,1.82,z,.055,1.18,w);box(g,'#9ab7bd',xx-sign*.036,1.82,z,.028,.99,w-.14);box(g,'#617680',xx-sign*.055,1.82,z,.025,.99,.035)}}
 const elevator={...e.point,y};elevatorPanel(g,b,e,floor,ground);spots.push({...elevator,label:'Use elevator',run:()=>selectFloor(b.id)});text(g,`FLOOR ${floor+1}  ·  ${units.length} SUITES`,0,2.66,hd-.13,Math.min(2.85,b.w*.30),Math.PI);
 const lamp=new T.PointLight('#ffe8c3',37,Math.max(b.w,b.d)*1.3,1.55);lamp.position.set(0,2.68,p.corridorZ);g.add(lamp);
 const result={buildingId:b.id,e,floor,y,g,solids,doors,spots,units,elevator,corridorZ:p.corridorZ,bounds:[b.x-hw,b.z-hd,b.x+hw,b.z+hd],ceilingHeight:ceiling,plan:{...p,units}};return result
}
const isActive=(f)=>!!f&&(active===f||f.floor===0&&registered.get(f.buildingId)?.ground===f);
function disposeFloor(){if(!active)return;disposeSigns(active.g);active.g.removeFromParent();active=null}
function selectFloor(id){const e=registered.get(id);if(!e)return;panel('Elevator · '+e.b.name,'Choose a floor. A stable seeded layout and individual doors await upstairs.',e.floors.map(n=>[n===0?'Ground floor · lobby':`Floor ${n+1} · ${e.units.filter(u=>u.floor===n).map(u=>u.number).join(', ')}`,()=>takeElevator(id,n)]))}
function takeElevator(id,floor){const e=registered.get(id);if(!e||ride||!e.floors.includes(floor))return false;const h=G.hero.position,prior=active?.floor||0,origin=active?.elevator||e.point;if(active&&active.buildingId!==id||Math.abs(h.y-prior*floorHeight)>1.2||close(h,origin)>2.5)return false;if(prior===floor){say('Already on this floor.');return false}G.resetMovement?.();G.doorBusy=true;const to=floor*floorHeight,from=h.y;ride={e,floor,from,to,t:0,phase:'approach',origin,duration:Math.max(.75,Math.abs(to-from)*.19),cabin:null};G.events?.emit?.('habitat-elevator',{buildingId:id,from:prior,to:floor});say(floor?'Elevator · floor '+(floor+1):'Elevator · ground floor',2);return true}
function setFloor(id,floor,position){const e=registered.get(id);if(!e||!e.floors.includes(floor))return false;disposeFloor();const h=G.hero.position;if(floor===0){h.set(e.point.x,0,e.point.z);return true}active=buildFloor(e,floor);let safe=position&&!collision(position.x,position.z,.46,active.y);if(position&&!safe){const u=active.units.find(u=>position.unit!=null&&u.number===position.unit);if(u&&!collision(u.destination.x,u.destination.z,.46,active.y)){position=u.destination;safe=true}}h.set(safe?position.x:active.elevator.x,active.y,safe?position.z:active.elevator.z);return true}
function open(d,actor,speed=2){if(!d||!actor)return false;const anim=H.doorMotion({actorId:actor.userData?.residentId??actor.id,doorId:d.id,speed,count:doorCount++});anim.angle=Math.abs(anim.angle)*((d.normal.x>0||d.normal.z>0)?1:-1);d.motion={anim,actor,t:0};d.open=true;d.hold=2.3;G.events?.emit?.('habitat-door',{buildingId:active?.buildingId||d.u?.id?.split(':floor:')[0],unit:d.u?.number,actorId:actor.id,variant:anim.variant});G.cityAudio?.sfx('door');return true}
function doorBlocks(d,x,z,r){return !d.open&&(d.axis==='x'?Math.abs(d.x-x)<d.w/2+r&&Math.abs(d.z-z)<.11+r:Math.abs(d.z-z)<d.w/2+r&&Math.abs(d.x-x)<.11+r)}
export function collision(x,z,r,y=0){if(y<1.45){for(const e of registered.values())if(e.ground?.doors.some(d=>doorBlocks(d,x,z,r)))return true;return null}if(ride?.phase==='lift')return false;if(!active||Math.abs(y-active.y)>1.5)return true;const {b}=active.e;if(Math.abs(x-b.x)>b.w/2-r||Math.abs(z-b.z)>b.d/2-r)return true;if(active.solids.some(s=>blockedBy(s,x,z,r)))return true;return active.doors.some(d=>doorBlocks(d,x,z,r))}
function routeFor(id,floor,start,end){const b=getBuilding(id);if(!b)return[];const e=registered.get(id),y=floor*floorHeight;let bounds,obstacles;if(floor===0&&e?.ground){bounds=[e.m.x-e.m.w,e.m.z-e.m.d,e.m.x+e.m.w,e.m.z+e.m.d];obstacles=e.m.solids}else if(active?.buildingId===id&&active.floor===floor){bounds=active.bounds;obstacles=active.solids}else{const p=rawPlan(b,floor,e);bounds=[b.x-b.w/2,b.z-b.d/2,b.x+b.w/2,b.z+b.d/2];obstacles=P.obstacleList(p).map(o=>({...o,x:o.x+b.x,z:o.z+b.z}))}return P.route(bounds,obstacles,start,end,.38,.30).map(q=>({...q,y}))}
function openUnitFor(actor,unitId){const rooms=[...(active?[active]:[]),...[...registered.values()].map(e=>e.ground).filter(Boolean)];for(const f of rooms){const d=f.doors.find(d=>d.kind==='entry'&&d.u.id===unitId);if(d&&Math.abs((actor?.position?.y||0)-f.y)<1.3&&close(actor.position,d)<2.1)return d.open||open(d,actor,1.7)}return false}
function cameraRoom(){if(ride?.phase==='lift')return{x:ride.e.point.x,z:ride.e.point.z,w:.89,d:.86,y:G.hero.position.y,ceilingHeight:2.72,elevator:true,solids:[]};if(active)return{x:active.e.b.x,z:active.e.b.z,w:active.e.b.w/2,d:active.e.b.d/2,y:active.y,ceilingHeight:active.ceilingHeight,solids:active.solids,doors:active.doors};return null}
function capture(s,at){if(ride){if(ride.floor===0){delete s.habitatFloor;s.x=ride.e.point.x;s.z=ride.e.point.z}else s.habitatFloor={v:2,buildingId:ride.e.b.id,floor:ride.floor,x:ride.e.point.x-ride.e.b.x,z:ride.e.point.z-ride.e.b.z};return}if(!active||at.y<1.45){delete s.habitatFloor;return}const {b}=active.e,u=active.units.find(u=>at.x-b.x>u.bounds[0]&&at.x-b.x<u.bounds[2]&&at.z-b.z>u.bounds[1]&&at.z-b.z<u.bounds[3]);s.habitatFloor={v:2,buildingId:b.id,floor:active.floor,unit:u?.number??null,x:at.x-b.x,z:at.z-b.z}}
function restore(s){const f=s.habitatFloor;if(!f||!Number.isInteger(f.floor)||f.floor<1||f.floor>32)return false;const b=getBuilding(f.buildingId);if(!b||!P.tower(b)){delete s.habitatFloor;return false}if(!registered.has(b.id)){const entry=[...(G.cityLandmarks?.registry?.entries()||[])].find(([,v])=>v.building?.id===b.id||v.place?.shellParts?.some(o=>b.parts.includes(o)));if(entry)G.cityLandmarks?.load(entry[0]);else if(G.places.home.shellParts?.some(o=>b.parts.includes(o)))G.cityLandmarks?.load('home');else G.buildingInteriors?.stream?.(b)}const e=registered.get(b.id);if(!e){delete s.habitatFloor;return false}const restoredFloor=Math.min(f.floor,e.floors.at(-1));return setFloor(b.id,restoredFloor,{x:b.x+(Number.isFinite(f.x)?f.x:0),z:b.z+(Number.isFinite(f.z)?f.z:0),unit:f.unit})}
G.habitatFloors={register:registerApartment,isMultiFloor:P.tower,unregister(id,m){const e=registered.get(id);if(e?.m===m&&active?.buildingId!==id&&ride?.e?.b?.id!==id){disposeSigns(e.ground?.g);registered.delete(id)}},collision,capture,restore,selectFloor,takeElevator,setFloor,layoutFor,unitsFor,routeFor,routeForGround:(id,start,end)=>routeFor(id,0,start,end),openUnitFor,cameraRoom,doorBlocks,get active(){return active},get riding(){return !!ride},get lifting(){return ride?.phase==='lift'},get ridingBuildingId(){return ride?.e.b.id||null},registered};
function animateDoors(f,h,dt){if(!f||!isActive(f))return;for(const d of f.doors){if(d.motion){const j=d.motion;j.t+=dt;const a=H.doorSample(j.anim,j.t);d.hinge.rotation.y=a.angle;if(j.actor.arms&&j.t<j.anim.duration)j.actor.arms[j.anim.arm].rotation.x=a.armPitch;if(a.done)d.motion=null}else if(d.open&&!(Math.abs(h.y-f.y)<1.4&&close(h,d)<1.5)&&!G.homeLife?.nearDoor?.(d.x,d.z,f.floor)&&(d.hold-=dt)<=0){d.open=false;d.hinge.rotation.y=0}
 if(!d.open&&Math.abs(h.y-f.y)<1.4&&close(h,d)<1.05&&(G.keys?.w||G.keys?.s||G.keys?.a||G.keys?.d||Math.hypot(G.joy?.x||0,G.joy?.y||0)>.22))open(d,G.hero,2.5)}}
G.hooks.push((dt,t)=>{G.floorAction=null;if(!G.playing)return;const h=G.hero.position;
 for(const e of registered.values()){if(e.ground&&e.m.g.parent)animateDoors(e.ground,h,dt)}
 if(ride){if(ride.phase==='approach'){ride.approach=(ride.approach||0)+dt;if(ride.approach>4){ride.cabin?.removeFromParent();ride=null;G.doorBusy=false;return say('Elevator entrance is blocked. Move closer.')}const d=close(h,ride.origin);if(d>.12){const k=Math.min(d,3.2*dt)/d;move(h,(ride.origin.x-h.x)*k,(ride.origin.z-h.z)*k,.4);walk(G.hero,true,t);return}ride.phase='lift';ride.cabin=cabin(ride.e);ride.cabin.position.y=ride.from;disposeFloor();h.x=ride.origin.x;h.z=ride.origin.z}
  ride.t+=dt;const p=Math.min(1,ride.t/ride.duration),ease=p*p*(3-2*p),r=ride;h.y=r.from+(r.to-r.from)*ease;r.cabin.position.y=h.y;if(p>=1){ride=null;r.cabin.removeFromParent();setFloor(r.e.b.id,r.floor);G.doorBusy=false;save()}return}
 if(!active){if(!G.car&&!G.ride&&!G.doorBusy&&h.y<1.4){for(const e of registered.values())if(e.m.g.parent&&e.m.g.visible&&Math.abs(h.x-e.m.x)<e.m.w&&Math.abs(h.z-e.m.z)<e.m.d&&close(h,e.point)<1.15){G.floorAction=G.action={label:'Use elevator',run:()=>selectFloor(e.b.id),__doorWrapped:true};break}}return}if(G.car||G.ride||h.y<1.45||Math.abs(h.x-active.e.b.x)>active.e.b.w/2+2||Math.abs(h.z-active.e.b.z)>active.e.b.d/2+2){disposeFloor();return}if(!G.heroDown)h.y=active.y;animateDoors(active,h,dt);
 const spot=active.spots.filter(s=>close(h,s)<(s.label==='Use elevator'?1.25:1.35)).sort((a,b)=>close(h,a)-close(h,b))[0];if(spot)G.floorAction=G.action={label:spot.label,run:spot.run,__doorWrapped:true};
});
