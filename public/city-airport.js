// Authored fictional airport. Scheduled visitors and visual aircraft are game
// entities; no real flight, passenger, screening, or security service.
import * as T from './vendor/three.module.js';
import {G,PLACES,buildings,rooms,solids,person,walk,move,say,save,panel} from './city3d.js?v=324';
import {AIRPORT_IDS,SLOT_LENGTH,LIVE_PASSENGER_CAP,slotAt,phaseAt,stageAt,flightFor,schedule,dailyCohort,gateReservations,passengerPhase,travelRestricted,airportState,terminalState,nextFlight,buyTicket,cancelTicket,boardTicket,completeTicket,expireTicket} from './city-airport-core.js?v=324';
import {registerLandmark,enterLandmark,exitLandmark,insideLandmark,roomById,pointIn} from './city-landmarks.js?v=324';
import {installAshenAirstrip} from './city-ashen-airstrip.js?v=324';
import {installAircraft} from './city-aircraft.js?v=324';
const piloting=installAircraft(G,{say,save});
const NAME='Maverick Gateway Airport',place=PLACES.airport={x:220,z:-590,name:NAME,c:'#a7becb',door:{x:220,z:-566}},cities=['Port Solace','Vesper City','Meridian Falls','Copper Ridge','Asterhaven','Marrow Bay','Silvergrove','Lumen Coast'],geo=new T.BoxGeometry(1,1,1),mats=new Map();
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.76}));return mats.get(c)};
function box(parent,c,x,y,z,w,h,d){const o=new T.Mesh(geo,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o}
const group=new T.Group();group.name='Gateway airport exterior';G.scene.add(group);const terminalShell=box(group,'#6d8c9d',place.x,2.8,place.z,48,5.6,42);
place.shellParts=[terminalShell];const terminal={id:'airport-terminal',kind:'airport',specialId:'airport',name:NAME,x:place.x,z:place.z,w:48,d:42,h:5.6,color:'#6d8c9d',door:{...place.door},parts:[terminalShell],district:'Gateway District'};buildings.push(terminal);
const apron=new T.Group();apron.name='Runway and apron';G.scene.add(apron);
box(apron,'#4b555c',220,.045,-659,280,.09,27);box(apron,'#929b9d',220,.06,-630,190,.12,24);box(apron,'#756f62',220,.035,-570,58,.07,12);
for(let i=-6;i<=6;i++)box(apron,'#eee9d8',220+i*18,.105,-659,9,.024,.26);
for(const z of [-671.8,-646.2])box(apron,'#d2c9a9',220,.11,z,280,.028,.18);
for(const x of [91,349])for(let i=-5;i<=5;i++)box(apron,'#f3e2bc',x,.11,-659+i*1.45,5,.03,.6);
for(const x of [140,200,260,320])for(const z of [-674,-644])box(apron,'#8ce7e0',x,.28,z,.22,.35,.22);
const tower=box(apron,'#728c93',315,6,-704,4,12,4);box(apron,'#3d6170',315,12.4,-704,7,2.5,7);
// No civilian aircraft model exists in the bundled GLB catalog. This is an
// original low-poly passenger plane, not an imported model or flight simulator.
const fuselageGeo=new T.CylinderGeometry(.82,1.0,8.4,16),noseGeo=new T.SphereGeometry(.88,16,10),nacelleGeo=new T.CylinderGeometry(.43,.5,1.8,12),intakeGeo=new T.CylinderGeometry(.32,.32,.045,12),wheelGeo=new T.CylinderGeometry(.30,.30,.17,12);
function plane(c){const g=new T.Group();g.name='Original fictional passenger aircraft';const tube=new T.Mesh(fuselageGeo,mat(c));tube.rotation.x=Math.PI/2;tube.position.y=1.45;g.add(tube);
 const nose=new T.Mesh(noseGeo,mat(c));nose.scale.set(1,1,1.15);nose.position.set(0,1.45,4.2);g.add(nose);const tail=new T.Mesh(noseGeo,mat(c));tail.scale.set(.82,.82,1.15);tail.position.set(0,1.45,-4.2);g.add(tail);
 const cockpit=box(g,'#294a64',0,1.84,4.78,.90,.26,.15);cockpit.rotation.x=-.18;for(const side of [-1,1]){const w=box(g,'#395b70',side*.40,1.84,4.58,.46,.24,.10);w.rotation.y=side*.65}
 const foil=(points,at,color)=>{const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false,steps:1}),mat(color));m.rotation.x=-Math.PI/2;m.position.set(...at);g.add(m);return m};
 for(const side of [-1,1]){
  foil([[0,-1.1],[side*6.2,1.8],[side*6.8,2.3],[side*6.5,2.8],[0,1.45]],[0,1.18,-.60],'#dfe7eb');
  foil([[0,-.6],[side*2.5,.5],[side*2.46,1.1],[0,.78]],[0,1.62,-3.72],'#cad4da');
  const e=new T.Mesh(nacelleGeo,mat('#90a4ab'));e.rotation.x=Math.PI/2;e.position.set(side*2.85,.88,.18);g.add(e);const intake=new T.Mesh(intakeGeo,mat('#354650'));intake.rotation.x=Math.PI/2;intake.position.set(side*2.85,.88,1.10);g.add(intake);const exhaust=new T.Mesh(intakeGeo,mat('#4a565b'));exhaust.rotation.x=Math.PI/2;exhaust.position.set(side*2.85,.88,-.74);g.add(exhaust);
  for(let i=-3;i<=3;i++)box(g,'#426b81',side*.90,1.69,i*.88,.06,.25,.30);box(g,'#6b8c9e',side*.97,1.38,0,.035,.09,5.7);
  for(const zz of [-1.0,-1.45]){const wheel=new T.Mesh(wheelGeo,mat('#25313b'));wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.0,.32,zz);g.add(wheel)}box(g,'#a5b3b8',side*1.0,.62,-1.2,.13,.5,.16)
 }
 const rudder=new T.Shape();rudder.moveTo(-.9,0);rudder.lineTo(.0,2.3);rudder.lineTo(.8,2.15);rudder.lineTo(1.0,0);rudder.closePath();const fin=new T.Mesh(new T.ExtrudeGeometry(rudder,{depth:.16,bevelEnabled:false}),mat('#5d8d9d'));fin.rotation.y=Math.PI/2;fin.position.set(-.08,1.68,-3.42);g.add(fin);const frontWheel=new T.Mesh(wheelGeo,mat('#25313b'));frontWheel.rotation.z=Math.PI/2;frontWheel.position.set(0,.32,3.25);g.add(frontWheel);box(g,'#a5b3b8',0,.65,3.25,.13,.54,.16);
 g.userData.airportVisual=true;G.scene.add(g);return g
}
const airborne=plane('#f0ede3'),parked=[plane('#d2e0e8'),plane('#ebe3cf')];parked[0].position.set(172,0,-633);parked[1].position.set(272,0,-633);parked.forEach((p,i)=>{p.position.z=-622;p.rotation.y=Math.PI;piloting.register(p,{kind:'passenger',label:'passenger aircraft',staticPlane:true})});piloting.register(airborne,{kind:'passenger',available:()=>airborne.userData.pilotAvailable===true});
// Cosmetic low-cost, fixed-size particle pool. Never leave contrails when
// the plane is parked, out of view, paused, or world effects disabled.
const vaporGeo=new T.SphereGeometry(.5,7,5),vapor=Array.from({length:28},()=>{const material=new T.MeshBasicMaterial({color:'#eceff2',transparent:true,opacity:0,depthWrite:false}),m=new T.Mesh(vaporGeo,material);m.visible=false;G.scene.add(m);return {m,life:0,max:1,drift:0}});let vaporTick=0,vaporIndex=0,audioPhase=null,planeSound={active:false,position:airborne.position,airborne:false};const enginePoint=new T.Vector3();
function clearVapor(){for(const q of vapor){q.life=0;q.m.visible=false}}
function vaporStep(dt,active,air,targetPlane=airborne){if(!active||G.s.settings?.effects===false){clearVapor();return}for(const q of vapor){if(q.life<=0)continue;q.life-=dt;if(q.life<=0){q.m.visible=false;continue}const a=1-q.life/q.max;q.m.scale.setScalar((air ? .35 : .22)+a*(air?2.2:1.25));q.m.material.opacity=(1-a)*(air ? .16 : .10);q.m.position.z+=q.drift*dt;q.m.position.y+=dt*.28}
 if((vaporTick-=dt)>0)return;vaporTick=air ? .20 : .35;targetPlane.updateMatrixWorld(true);for(const side of [-1,1]){const q=vapor[vaporIndex++%vapor.length];enginePoint.set(side*2.85,.91,-1.0);targetPlane.localToWorld(enginePoint);q.m.position.copy(enginePoint);q.m.scale.setScalar(.28);q.m.visible=true;q.m.material.opacity=.1;q.max=q.life=air?2.4:1.0;q.drift=side*.08}}
const glassMat=new T.MeshStandardMaterial({color:'#a0d8eb',transparent:true,opacity:.13,roughness:.12,metalness:.05,depthWrite:false});
function windowWalls(room){const {g,w,d,x,z}=room;room.glassView=true;
 const panelWall=(px,pz,width,depth)=>{room.solids.push({x:x+px,z:z+pz,w:width/2,d:depth/2});const pane=box(g,'#a0d8eb',px,1.97,pz,width,2.5,depth);pane.material=glassMat;box(g,'#75939d',px,.36,pz,width,.72,depth);box(g,'#75939d',px,3.50,pz,width,.58,depth)};
 panelWall(0,-d,w*2,.22);panelWall(-w,0,.22,d*2);panelWall(w,0,.22,d*2);
 for(let xx=-w+3;xx<w;xx+=5)box(g,'#c8d4da',xx,1.95,-d,.12,2.55,.28);for(const side of [-1,1])for(let zz=-d+3;zz<d;zz+=5)box(g,'#c8d4da',side*w,1.95,zz,.28,2.55,.12)
}
const signCache=new Map();function placard(g,text,x,z,y=2.65,width=3){let m=signCache.get(text);if(!m){const c=document.createElement('canvas');c.width=256;c.height=80;const a=c.getContext('2d');a.fillStyle='#25394c';a.fillRect(0,0,256,80);a.fillStyle='#eef4fa';a.font='bold 23px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(text,128,40,242);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});signCache.set(text,m)}const q=new T.Mesh(new T.PlaneGeometry(width,.88),m);q.position.set(x,y,z);g.add(q);return q}
function finishTerminalExterior(ctx){
 const {group,x,z,w,d}=ctx,front=z+d/2;
 const accent=ctx.id==='airport'?'#254d68':ctx.id==='airport-verdant'?'#43634c':'#156e78';
 // Shallow original frontage trim and canopy are mounted high, away from
 // pedestrian paths; no changes to the physical entrance or taxi access.
 box(group,accent,x,4.51,front+.05,w-.45,.65,.21);box(group,'#bfcbd0',x,3.50,front+.65,Math.min(w*.64,18),.20,2.2);
 placard(group,ctx.short.toUpperCase()+' · TERMINAL',x,front+.18,4.50,Math.min(14,w*.63));
 for(const side of [-1,1])for(let i=0;i<(ctx.id==='airport'?5:3);i++){const xx=x+side*(4+i*2.45);box(group,'#31566c',xx,2.13,front+.025,1.94,2.26,.08);box(group,'#b6c9d0',xx,2.13,front+.08,.10,2.28,.08)}
}
const g=new T.Group(),room={glassView:true,id:'airport',kind:'airport',x:4600,z:0,w:24,d:21,solids:[],spots:[],g};rooms.push(room);
const wall=(x,z,w,d,h=3.8,c='#b8cad0')=>{box(g,c,x,h/2,z,w,h,d);room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2})};
const fixture=(x,z,w,d,h,c='#607f88')=>{box(g,c,x,h/2,z,w,h,d);room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2})};
const spot=(x,z,label,run)=>room.spots.push({x:room.x+x,z:room.z+z,label,run});
box(g,'#d6dce0',0,.05,0,48,.1,42);windowWalls(room);
for(const x of [-17,17])for(let j=0;j<3;j++){fixture(x,9-j*3,3,.9,.7,'#52717b');box(g,'#87a0a6',x,1.02,9-j*3-.36,3,.52,.15)}
fixture(-9,12,5,1.15,1.05,'#8ea5ad');box(g,'#304d61',-9,1.12,12,5.2,.15,1.2);
fixture(9,12,5,1.15,1.05,'#8ea5ad');box(g,'#304d61',9,1.12,12,5.2,.15,1.2);
wall(-14,0,20,.30);wall(14,0,20,.30);
const gateVisual=box(g,'#475c6c',0,.9,0,8,1.8,.18);
const gateId='airport-pass-gate';
const gateLocal={x:room.x,z:0,w:4,d:.12,airportGate:gateId};room.solids.push(gateLocal);
for(const x of [-13,13])for(let j=0;j<3;j++){fixture(x,-5-j*4,4.0,.82,.65,'#6d8897');box(g,'#90abb8',x,.98,-5-j*4-.35,4,.55,.12)}
fixture(0,-16,9,1.4,1.0,'#46687c');
for(let i=-2;i<=2;i++)box(g,'#f1efe1',i*8,3.65,4,4,.08,.9);
const configs={
 airport:{id:'airport',name:NAME,short:'Maverick Gateway',district:'Gateway District',x:220,z:-590,w:48,d:42,runStart:{x:90,z:-659},runEnd:{x:350,z:-659},outStand:{x:172,z:-633},inStand:{x:272,z:-633}},
 'airport-verdant':{id:'airport-verdant',name:'Verdant County Airfield',short:'Verdant',district:'Verdant County',x:-955,z:-37,w:30,d:25,runStart:{x:-980,z:-90},runEnd:{x:-980,z:30},outStand:{x:-966,z:-66},inStand:{x:-966,z:-8}},
 'airport-island':{id:'airport-island',name:'Harbor Isle Airfield',short:'Harbor Isle',district:'Harbor Isle',x:-1180,z:405,w:30,d:25,runStart:{x:-1270,z:450},runEnd:{x:-1090,z:450},outStand:{x:-1208,z:429},inStand:{x:-1152,z:429}}
};
const sites=new Map(),visitors=[],travelCamera=new T.Vector3(),lastCamera=new T.Vector3();let lastScope=null,lastSlot=-1,cohortDay=-1,cohortKey='',cohort=[],localSite=null,shownFlight=-1,currentTrip=null,tripOverlay=null,flightSignals=new Map();
const state=()=>airportState(G.s),flight=()=>slotAt(G.s.clock),enabled=()=>[...sites.keys()],name=id=>configs[id]?.name||'Regional service';
const statusLabel=stage=>({'to-stand':'Preparing aircraft','parked':'Aircraft at stand','boarding':'Boarding','taxi-out':'Departing stand','departure':'Departing','in-flight':'En route','landing':'Arriving','taxi-in':'Arriving at stand','arrived':'At arrival stand'}[stage]||stage);
function uiClock(at){return G.calendar?.at?.(at)?.time||String(Math.floor((16+at/40)%24)).padStart(2,'0')+':'+String(Math.floor(((16+at/40)%1)*60)).padStart(2,'0')}
function clearVisitors(){for(const v of visitors){G.cityFixtures?.cancelObject?.(v.g,false);v.g.removeFromParent()}visitors.length=0;shownFlight=-1}
function rememberAction(v,action){
 const q=state(),rows=q.passengerActions??=[];if(rows.some(e=>e.id===v.id&&e.action===action))return false;rows.push({id:v.id,flight:v.flightId,airport:v.arriving?v.destination:v.origin,action,at:G.s.clock});q.passengerActions=rows.slice(-96);G.events?.emit?.('airport-passenger',{id:v.id,name:v.name,flightId:v.flightId,airport:v.arriving?v.destination:v.origin,destination:v.destination,action,position:{x:v.g.position.x,z:v.g.position.z}});return true
}
function checkIn(id='airport'){const s=terminalState(G.s,id);s.pass=true;save();say('Game terminal visitor pass issued.')}
function checkpoint(id='airport'){const s=terminalState(G.s,id);if(!s.pass)return say('Visit the check-in desk first.');s.cleared=true;save();say('Visitor area opened. Flight tickets are checked separately.')}
function ticketOptions(id){const f=nextFlight(G.s.clock,id,enabled()),q=state(),t=q.ticket,choices=[];
 if(t?.status==='paid'){choices.push(['Your ticket · '+name(t.to)+' · '+statusLabel(stageAt(phaseAt(G.s.clock))),()=>ticketPanel(id)],['Cancel and refund unused ticket',()=>{if(cancelTicket(G.s,G.s.clock)){save();say('Ticket refunded to original game balance.')}ticketPanel(id)}])}
 else if(f){choices.push(['Buy '+name(f.to)+' · game cash $'+f.fare,()=>payTicket(id,f,'cash')],['Buy '+name(f.to)+' · game bank $'+f.fare,()=>payTicket(id,f,'bank')])}
 else choices.push(['Regional route information',()=>say('A playable destination is not available yet.')]);
 return choices
}
function payTicket(id,f,method){if(travelRestricted(G.s))return say('A fictional story travel hold is active. Resolve the game record before booking.');G.wallet?.totals?.();const r=buyTicket(G.s,f,G.s.clock,method,enabled());say(r.ok?'Domestic ticket purchased · '+name(f.to):r.reason==='funds'?'Insufficient fictional '+method+' balance.':'This ticket cannot be booked right now.');if(r.ok)save();display(id)}
function ticketPanel(id){const t=state().ticket;if(!t)return display(id);panel('Domestic ticket',name(t.from)+' → '+name(t.to)+' · Gate '+t.outGate+' · '+t.status+'\nBoarding '+uiClock(t.boardAt)+' · Arrival '+uiClock(t.arriveAt)+' · $'+t.fare+' '+t.method,[['Back to departures',()=>display(id)]])}
function display(id='airport'){const rows=schedule(flight(),enabled()).filter(x=>x.from===id||x.to===id),t=state().ticket,detail=rows.length?rows.map(f=>(f.from===id?'Departure A · '+name(f.to):'Arrival B · '+name(f.from))+' · '+statusLabel(stageAt(phaseAt(G.s.clock)))).join('\n'):'Domestic route terrain not yet available. Original regional city names are story-only.';
 panel(configs[id].name+' · departures',detail+'\nGame schedule · '+dailyCount()+' fictional passengers today. '+(travelRestricted(G.s)?'Story travel hold active.':'No real flight or payment service.'),[...ticketOptions(id),...(t?[['Ticket details',()=>ticketPanel(id)]]:[])])}
function boarding(id){const t=state().ticket;if(!t||t.from!==id||t.status!=='paid')return say('You need a valid ticket for this fictional departure.');if(travelRestricted(G.s))return say('A fictional travel hold is active.');if(G.s.clock<t.boardAt){return panel('Gate A · boarding begins '+uiClock(t.boardAt),'You can wait in this terminal until your fictional flight begins boarding.',[['Wait for boarding',()=>{if(state().ticket!==t||travelRestricted(G.s))return;G.s.clock=t.boardAt+.02;save();say('Boarding time reached.');}],['Back',()=>display(id)]])}if(!boardTicket(G.s,id,G.s.clock))return say('Check in for your terminal pass or wait for your scheduled boarding window.');G.doorBusy=true;G.resetMovement?.();G.hero.visible=false;G.swim=null;currentTrip=t;save();say('Boarded · '+name(t.to),3)}
function restaurant(id){panel(configs[id].name+' · cafe','Airport cafe · game cash only.',[['Meal — $8',()=>{if(G.s.cash<8)return say('You need $8.');G.s.cash-=8;G.s.hp=Math.min(100,(G.s.hp||100)+25);G.events?.emit?.('airport-cafe',{airport:id,actorId:'player',amount:8});save();say('Meal finished.')}],['Departures board',()=>display(id)]])}
// Original civilian terminal fittings, built once in the landmark's detached
// room group. No remote geometry or passenger simulation is activated.
function finishTerminal(ctx){
 const m=ctx.room,{g,w,d,x,z}=m,main=ctx.id==='airport',theme=main?['#214e68','#b3c9cf','#d6b781']:ctx.id==='airport-verdant'?['#43634c','#afc1ae','#d5b989']:['#156e78','#add7d1','#d7c18e'];
 const art=new T.Group();art.name='Civilian terminal furnishings';g.add(art);const b=(c,x,y,z,width,h,depth)=>box(art,c,x,y,z,width,h,depth);
 const seatPositions=[],register=(id,type,mesh,actions)=>G.cityFixtures?.registerObject?.({id:ctx.id+':'+id,type,mesh,keep:true,actions});
 const add=(xx,zz,label,run)=>m.spots.push({x:x+xx,z:z+zz,label,run});
 const solid=(xx,zz,ww,dd)=>m.solids.push({x:x+xx,z:z+zz,w:ww/2,d:dd/2});
 // Low-cost continuous floor bands identify the circulation axis, not walls.
 for(const side of [-1,1]){b(theme[0],side*w*.18,.203,0,.10,.024,d*2-.5);b(theme[1],side*w*.18+.17,.201,0,.09,.022,d*2-.5)}
 for(const zz of [-d*.83,-d*.41,d*.22,d*.80]){b('#f0efdc',0,3.52,zz,w*1.70,.075,.55);for(const side of [-1,1])b(theme[0],side*w*.64,3.44,zz,2.1,.07,.68)}
 placard(art,'← CHECK-IN   •   INFORMATION →',0,d*.47,3.18,Math.min(7,w*.57));
 placard(art,'← RESTROOMS   •   CAFE →',0,d*.83,3.18,Math.min(6,w*.49));
 placard(art,'GATES A / B   ↑',0,1.2,3.18,Math.min(5,w*.46));
 const exitSign=placard(art,'EXIT · GROUND TRANSPORT',0,d-1,2.95,Math.min(5,w*.45));exitSign.rotation.y=Math.PI;
 // Check-in and information counters already have matching physical footprints.
 for(const side of [-1,1]){
  const px=side*w*.375,pz=main?12:d*.56;b(theme[0],px,1.03,pz+.53,main?4.8:3.25,.36,.08);
  for(const off of [-.58,.58]){b('#263541',px+off,1.25,pz-.18,.48,.07,.35);b('#263541',px+off,1.52,pz-.25,.61,.48,.12);b('#98d2df',px+off,1.52,pz-.17,.54,.40,.025)}
  placard(art,side<0?'CHECK-IN · TICKETS':'PASSENGER INFORMATION',px,pz-.58,2.65,Math.min(4,w*.28));
 }
 // A real in-world flight board updates only at changes of scheduled stage.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(Math.min(6,w*.49),2.05),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));board.position.set(0,2.08,-d+.43);art.add(board);board.name='Live fictional arrivals and departures';ctx.board={canvas,tex,key:''};
 // Real passenger waiting seats: reuse existing gate benches, with individual
 // reservations using the ordinary shared seat action. No new aisle obstacles.
 for(const side of [-1,1]){
  const rows=main?[-5,-9,-13]:[-d*.23,-d*.23-2];
  rows.forEach((zz,j)=>{
   const xx=main?side*13:side*w*.6,ww=main?4:3;
   for(const off of [-1,0,1]){b('#c0c9c8',xx+off*ww*.31,.72,zz,.065,.32,.70);b(theme[0],xx+off*ww*.30,.76,zz+.02,ww*.24,.13,.59)}
   for(const off of [-.36,.36])b('#56666f',xx+off*ww,.30,zz,.13,.60,.62);
   const q=new T.Object3D();q.position.set(xx,.03,zz+.22);art.add(q);q.name='Passenger bench seat';
   const id='gate-seat-'+side+'-'+j;const f=register(id,'seat',q);
   seatPositions.push({id:ctx.id+':'+id,x:xx,z:zz+.95});
   add(xx,zz+.95,'Sit at gate bench',()=>{if(!f?.use(G.hero,'sit'))say('This seat is occupied or out of reach.')});
  })
 }
 // Public bench ahead of the concourse is shared by waiting passengers and
 // players. Its actual footprint stays outside the check-in queue.
 const wx=-w*.22,wz=Math.max(2,d*.13);solid(wx,wz,2.8,.65);b(theme[0],wx,.45,wz,2.8,.14,.65);b(theme[0],wx,.83,wz-.27,2.8,.62,.13);
 for(const i of [-1,1])b('#61747a',wx+i*.94,.20,wz,.14,.40,.49);
 const waitingSeat=new T.Object3D();waitingSeat.position.set(wx,0,wz+.21);art.add(waitingSeat);
 ctx.waitSeat={x:wx,z:wz+.94,fixture:register('public-seat','seat',waitingSeat)};
 add(wx,wz+.94,'Sit in public lounge',()=>{if(!ctx.waitSeat.fixture?.use(G.hero,'sit'))say('This seat is occupied or out of reach.')});
 placard(art,'PUBLIC WAITING LOUNGE',wx,wz-.5,2.35,3.6);
 // Café uses its existing counter; display coffee equipment and food rather
 // than identical stock cubes. Nothing protrudes into the passenger queue.
 const cafeX=w*.67,cafeZ=d*.69;
 b('#263b44',cafeX-.78,1.37,cafeZ,.56,.45,.64);b('#d2cab4',cafeX-.76,1.13,cafeZ+.36,.51,.09,.26);
 for(let i=0;i<3;i++){b('#e8e1d1',cafeX+.22+i*.35,1.22,cafeZ,.17,.22,.17);b(theme[2],cafeX+.22+i*.35,1.32,cafeZ,.19,.055,.19)}
 placard(art,'COFFEE · SNACKS · HOT MEALS',cafeX,cafeZ-1.2,3.10,Math.min(4,w*.30));
 // Restroom sink against the side wall is a separate reusable object.
 const bx=-w*.72,bz=d*.60;const sink=b('#c2d1cd',bx-.68,.89,bz+.51,.65,.16,.44);b('#709792',bx-.68,.98,bz+.51,.40,.03,.28);b('#98a8ac',bx-.68,1.10,bz+.33,.06,.25,.07);const basin=register('public-sink','sink',sink);add(bx-.38,bz+1.0,'Wash hands',()=>{if(!basin?.use(G.hero,'wash'))say('Move closer to the sink.')});
 // Baggage belt is the original 3 × 1 collider, now with a compact carousel
 // visual and a fixed four-piece luggage pool moved only during local arrival.
 const bagX=w*.36,bagZ=d*.12;b('#26363e',bagX,.68,bagZ,2.86,.12,.90);b('#9caeb4',bagX,.72,bagZ,2.94,.055,.10);
 ctx.belt=Array.from({length:4},(_,i)=>{const bag=b(['#304f69','#8b5e4c','#64766c','#4c485b'][i],bagX,.86,bagZ,.39,.23,.32);return bag});
 ctx.beltOrigin={x:bagX,z:bagZ};ctx.seatPositions=seatPositions;ctx.amenityArt=art;
}
function updateTerminal(ctx,slot,phase,t){
 if(ctx.board){const rows=schedule(slot,enabled()).filter(q=>q.from===ctx.id||q.to===ctx.id),key=slot+':'+stageAt(phase);if(ctx.board.key!==key){ctx.board.key=key;const p=ctx.board.canvas.getContext('2d');p.fillStyle='#182b39';p.fillRect(0,0,512,192);p.fillStyle='#b9d9df';p.font='bold 23px sans-serif';p.fillText('FLIGHTS · '+ctx.short.toUpperCase(),15,30);p.fillStyle='#fff';p.font='19px monospace';rows.slice(0,2).forEach((f,i)=>{const dep=f.from===ctx.id;p.fillText((dep?'A  → ':'B  ← ')+name(dep?f.to:f.from),15,67+i*57);p.fillStyle='#dbc98e';p.fillText(statusLabel(stageAt(phase)),65,91+i*57);p.fillStyle='#fff'});ctx.board.tex.needsUpdate=true}}
 for(const [i,m] of (ctx.belt||[]).entries()){m.visible=phase>=.89;if(m.visible){const a=(t*.32+i/4)%1*Math.PI*2;m.position.x=ctx.beltOrigin.x+Math.cos(a)*1.08;m.position.z=ctx.beltOrigin.z+Math.sin(a)*.27;m.rotation.y=a}}
}
function attachAmenities(ctx){const {room:m,id}=ctx,{g,w,d,x,z}=m;const add=(xx,zz,label,run)=>m.spots.push({x:x+xx,z:z+zz,label,run});const solid=(xx,zz,ww,dd,hh,c)=>{box(g,c,xx,hh/2,zz,ww,hh,dd);m.solids.push({x:x+xx,z:z+zz,w:ww/2,d:dd/2})};
 // The public cafe counter and restroom are genuinely reachable furniture.
 const cafe={x:w*.67,z:d*.69};solid(cafe.x,cafe.z,Math.min(4,w*.25),1.1,1.04,'#52717b');box(g,'#d5b78b',cafe.x,1.1,cafe.z,Math.min(4,w*.25),.11,1.18);placard(g,'CAFE',cafe.x,cafe.z-1.0);
 const bath={x:-w*.72,z:d*.60};solid(bath.x-1.15,bath.z,.15,2.1,2.25,'#b2c6ca');solid(bath.x,bath.z-1.10,2.15,.15,2.25,'#b2c6ca');placard(g,'RESTROOM',bath.x,bath.z+1.0,2.55,2.5);ctx.bathPos={parent:g,id:id+':public-toilet',x:bath.x,z:bath.z-.38,roomId:id,keep:true};ctx.toilet=G.cityFixtures?.attachBathroom?.(ctx.bathPos);
 ctx.points={check:{x:-w*.375,z:d*.72},cafe:{x:cafe.x,z:cafe.z+1.1},bath:{x:bath.x,z:bath.z+.40},waiting:{x:-w*.22,z:d*.22},gate:{x:0,z:-d*.58},arrival:{x:w*.22,z:-d*.65},baggage:{x:w*.36,z:d*.24},exit:{x:0,z:d-1.5}};
 solid(w*.36,d*.12,3.0,1,.6,'#475b66');placard(g,'BAGGAGE PICKUP',w*.36,d*.1,2.7,3.5);add(w*.36,d*.24,'Baggage pickup',()=>{const t=state().ticket;if(t?.status==='arrived'&&t.to===id&&!t.baggageCollected){t.baggageCollected=true;t.baggageCollectedAt=G.s.clock;G.events?.emit('airport-baggage',{ticketId:t.id,airport:id,actorId:'player'});save();say('Your fictional luggage collected.')}else say('No uncollected luggage for this ticket.');});add(cafe.x,cafe.z+1.1,'Airport cafe',()=>restaurant(id));add(0,-d*.58,'Board domestic flight · Gate A',()=>boarding(id));add(w*.22,-d*.65,'Arrival hall · Gate B',()=>display(id));placard(g,'GATE A · DEPARTURES',-w*.35,-d+1.0,2.85,4.0);placard(g,'GATE B · ARRIVALS',w*.35,-d+1.0,2.85,4.0);
}
const main={...configs.airport,place,terminal,room,group,apron,aircraft:airborne,gateVisual,gateId};attachAmenities(main);finishTerminal(main);finishTerminalExterior(main);
spot(-9,13.6,'Airport check-in',()=>checkIn());spot(9,13.6,'Flight information',()=>display());spot(0,2,'Visitor checkpoint',()=>checkpoint());spot(0,-14,'Gates and destinations',()=>display());registerLandmark('airport',room,{place,building:terminal,afterEnter:()=>say(NAME+' · arrivals and departures',3)});
G.landmarks?.push({name:NAME,kind:'airport',x:place.door.x,z:place.door.z});G.addressBook?.push({id:'airport-terminal',name:NAME,address:'Gateway District · Terminal',district:'Gateway District',kind:'airport',x:place.door.x,z:place.door.z});sites.set('airport',main);
function terrainReady(cfg){const declared=G.countyTerrain?.airfields?.find?.(a=>a.id===cfg.id);if(!declared)return false;for(const p of [{x:cfg.x,z:cfg.z},{x:cfg.x,z:cfg.z+cfg.d/2+2},cfg.runStart,cfg.runEnd,cfg.outStand,cfg.inStand])if(!G.isOutside?.(p.x,p.z)||G.isWater?.(p.x,p.z)||Math.abs(G.landHeight?.(p.x,p.z)||0)>.4)return false;return true}
function additionalAirport(cfg){
 const {id,name:n,x,z,w,d,district}=cfg,p=PLACES[id]={x,z,name:n,c:'#a7becb',door:{x,z:z+d/2+1.5}},group=new T.Group(),apron=new T.Group();group.name=n+' exterior';apron.name=n+' runway';G.scene.add(group,apron);
 const shell=box(group,'#6d8c9d',x,2.8,z,w,5.6,d);p.shellParts=[shell];const b={id:id+'-terminal',kind:'airport',specialId:id,name:n,x,z,w,d,h:5.6,color:'#6d8c9d',door:{...p.door},parts:[shell],district};buildings.push(b);
 const a=cfg.runStart,e=cfg.runEnd,len=Math.hypot(e.x-a.x,e.z-a.z),east=Math.abs(e.x-a.x)>Math.abs(e.z-a.z),cx=(a.x+e.x)/2,cz=(a.z+e.z)/2;box(apron,'#4b555c',cx,.045,cz,east?len:18,.09,east?18:len);for(let i=1;i<10;i++)box(apron,'#ebe6d9',a.x+(e.x-a.x)*i/10,.105,a.z+(e.z-a.z)*i/10,east?8:.25,.022,east?.25:8);
 box(apron,'#909da1',(cfg.outStand.x+cfg.inStand.x)/2,.04,(cfg.outStand.z+cfg.inStand.z)/2,east?68:14,.08,east?14:70);
 const g=new T.Group(),m={id,kind:'airport',glassView:true,x:4700+sites.size*70,z:0,w:w/2,d:d/2,solids:[],spots:[],g};rooms.push(m);
 const solid=(xx,zz,ww,dd,hh,c)=>{box(g,c,xx,hh/2,zz,ww,hh,dd);m.solids.push({x:m.x+xx,z:m.z+zz,w:ww/2,d:dd/2})};const add=(xx,zz,label,run)=>m.spots.push({x:m.x+xx,z:m.z+zz,label,run});
 box(g,'#d6dce0',0,.05,0,w,.1,d);windowWalls(m);const half=m.w;
 solid(-half*.37,m.d*.56,3.4,1,1,'#8ea5ad');solid(half*.37,m.d*.56,3.4,1,1,'#8ea5ad');solid(-half*.63,0,(half-2),.22,3,'#b8cad0');solid(half*.63,0,(half-2),.22,3,'#b8cad0');
 const gate=box(g,'#475c6c',0,.90,0,4,1.8,.18),gateId=id+':pass-gate';m.solids.push({x:m.x,z:0,w:2,d:.12,airportGate:gateId});for(const side of [-1,1])for(let j=0;j<2;j++){solid(side*half*.6,-m.d*.23-j*2,3,.75,.65,'#658995');box(g,'#96b0b6',side*half*.6,.97,-m.d*.23-j*2-.3,3,.5,.16)}
 add(-half*.37,m.d*.69,'Airport check-in',()=>checkIn(id));add(half*.37,m.d*.69,'Flight information',()=>display(id));add(0,1.6,'Visitor checkpoint',()=>checkpoint(id));const ctx={...cfg,place:p,terminal:b,room:m,group,apron,aircraft:plane('#e7e9e5'),gateVisual:gate,gateId};ctx.aircraft.scale.setScalar(.78);piloting.register(ctx.aircraft,{kind:'passenger',available:()=>ctx.aircraft.userData.pilotAvailable===true});const localPlane=plane('#dae4de');localPlane.scale.setScalar(.78);localPlane.position.set(cfg.outStand.x+(east?0:10),0,cfg.outStand.z+(east?9:0));localPlane.rotation.y=Math.atan2(cfg.runStart.x-localPlane.position.x,cfg.runStart.z-localPlane.position.z);ctx.localPlane=localPlane;piloting.register(localPlane,{kind:'passenger',staticPlane:true});attachAmenities(ctx);finishTerminal(ctx);finishTerminalExterior(ctx);registerLandmark(id,m,{place:p,building:b,afterEnter:()=>say(n)});G.landmarks?.push({name:n,kind:'airport',x:p.door.x,z:p.door.z});G.addressBook?.push({id:b.id,name:n,address:district+' · Terminal',district,kind:'airport',x:p.door.x,z:p.door.z});sites.set(id,ctx)
}
function discoverAirfields(){for(const id of AIRPORT_IDS.slice(1))if(!sites.has(id)&&terrainReady(configs[id]))additionalAirport(configs[id])}
function dailyCount(){const day=Math.floor(flight()/4),key=enabled().join('|');if(day!==cohortDay||key!==cohortKey){cohortDay=day;cohortKey=key;cohort=dailyCohort(day,enabled())}return cohort.length}
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
function mixPoint(a,b,t,y=0){return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y,yaw:Math.atan2(b.x-a.x,b.z-a.z)}}
function poseFor(f,phase){const a=sites.get(f.from),b=sites.get(f.to);if(!a||!b)return null;const departVec={x:a.runEnd.x+(a.runEnd.x-a.runStart.x)*.27,z:a.runEnd.z+(a.runEnd.z-a.runStart.z)*.27},approach={x:b.runStart.x-(b.runEnd.x-b.runStart.x)*.28,z:b.runStart.z-(b.runEnd.z-b.runStart.z)*.28};
 if(phase<.08)return mixPoint({x:a.outStand.x-6,z:a.outStand.z+4},a.outStand,phase/.08);
 if(phase<.30)return {...a.outStand,y:0,yaw:Math.atan2(a.runStart.x-a.outStand.x,a.runStart.z-a.outStand.z)};
 if(phase<.40)return mixPoint(a.outStand,a.runStart,(phase-.30)/.10);
 if(phase<.50)return mixPoint(a.runStart,departVec,(phase-.40)/.10,Math.max(0,(phase-.45)/.05)*45);
 if(phase<.66)return mixPoint(departVec,approach,(phase-.50)/.16,45+45*Math.sin((phase-.50)/.16*Math.PI));
 if(phase<.77)return mixPoint(approach,b.runEnd,(phase-.66)/.11,Math.max(0,1-(phase-.66)/.09)*45);
 if(phase<.89)return mixPoint(b.runEnd,b.inStand,(phase-.77)/.12);
 return {...b.inStand,y:0,yaw:Math.atan2(b.inStand.x-b.runEnd.x,b.inStand.z-b.runEnd.z)}
}
function playerTrip(clock,slot,phase){const t=state().ticket;if(t?.status==='boarded'){const f=flightFor(t.slot,t.from,enabled());if(!f)return;if(clock>=t.arriveAt){const dest=sites.get(t.to),m=G.cityLandmarks.load(dest.id);completeTicket(G.s,clock);G.hero.position.set(m.x+m.w*.22,0,m.z-m.d*.58);G.hero.visible=true;G.doorBusy=false;G.resetMovement?.();currentTrip=null;save();say('Arrived · '+dest.name,4);return}
 currentTrip=t;G.doorBusy=true;G.hero.visible=false;const p=poseFor(f,phase);if(p){G.hero.position.set(p.x,p.y+1.7,p.z);G.hero.rotation.y=p.yaw}if(tripOverlay){tripOverlay.hidden=false;tripOverlay.textContent='DOMESTIC JOURNEY · '+name(t.from)+' → '+name(t.to)+' · '+statusLabel(stageAt(phase))+' · ETA '+uiClock(t.arriveAt)}return}
 if(currentTrip){G.hero.visible=true;G.doorBusy=false;currentTrip=null}if(tripOverlay)tripOverlay.hidden=true
}
function safePoint(ctx,local){return pointIn(ctx.room,local.x,local.z)}
function buildVisitors(ctx,slot,phase){clearVisitors();dailyCount();const arrive=phase>=.89,flights=schedule(slot,enabled()),f=arrive?flights.find(q=>q.to===ctx.id):flightFor(slot,ctx.id,enabled()),subset=f?(phase>=.30&&!arrive?[]:cohort.filter(r=>r.flightId===f.id).slice(0,LIVE_PASSENGER_CAP)):Array.from({length:12},(_,i)=>({id:'regional-'+slot+'-'+i,name:cities[i%8]+' Visitor '+(i+1),origin:ctx.id,destination:null,flightId:'legacy-'+slot,sequence:i,visitRestaurant:i%3===0,visitBathroom:i%5===0}));const m=roomById(ctx.id);
 for(const r of subset){const g=person(['#496683','#9c745b','#4c8169','#b9a47d'][r.sequence%4]);g.name='Airport passenger · '+r.name;const p=arrive?pointIn(m,m.w*.22+(r.sequence%5-2)*.8,-m.d*.65+Math.floor(r.sequence/5)*.65):pointIn(m,(r.sequence%5-2)*1.05,m.d*.78-Math.floor(r.sequence/5)*1.10);g.position.set(p.x,0,p.z);g.rotation.y=0;G.scene.add(g);visitors.push({...r,g,arriving:arrive,phase:'new',wait:0,bathStarted:false,done:new Set()})}shownFlight=slot+':'+(arrive?'in':phase>=.30?'air':'out')
}
// Reuse the same interior collision grid as other local venues. Plan once
// per destination/phase; keep strictly bounded 16 live passengers.
function moveVisitor(v,target,dt,t,ctx){const p=v.g.position,gap=Math.hypot(target.x-p.x,target.z-p.z);if(gap<.40){walk(v.g,false,t);return true}
 if(!v.routeTarget||Math.hypot(v.routeTarget.x-target.x,v.routeTarget.z-target.z)>.42||(v.routeStuck||0)>.9){v.routeTarget={...target};v.routeStuck=0;const m=ctx.room;v.route=G.los(p,{...target,y:p.y})?[]:globalThis.CityFloorPlan?.route([m.x-m.w,m.z-m.d,m.x+m.w,m.z+m.d],m.solids,p,target,.35,.45)||[]}
 while(v.route?.length&&Math.hypot(v.route[0].x-p.x,v.route[0].z-p.z)<.27)v.route.shift();const q=v.route?.[0]||target,dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz);if(len<.05)return false;
 const step=Math.min(len,2.0*dt),x=p.x,z=p.z;move(p,dx/len*step,dz/len*step,.34);const moved=Math.hypot(p.x-x,p.z-z)>.005;v.routeStuck=moved?0:(v.routeStuck||0)+dt;v.g.rotation.y=Math.atan2(dx,dz);walk(v.g,moved,t);return false}
function visitorsTick(ctx,slot,phase,dt,t){if(localSite!==ctx||shownFlight!==slot+':'+(phase>=.89?'in':phase>=.30?'air':'out')){localSite=ctx;buildVisitors(ctx,slot,phase)}const m=ctx.room,s=terminalState(G.s,ctx.id),gateOpen=!!s.cleared||(phase>=.19&&phase<.31)||phase>=.89||(state().ticket?.status==='arrived'&&state().ticket.to===ctx.id&&!state().ticket.arrivalExitComplete);const barrier=m.solids.find(o=>o.airportGate===ctx.gateId);
 ctx.gateVisual.visible=!gateOpen;if(gateOpen&&barrier)m.solids.splice(m.solids.indexOf(barrier),1);else if(!gateOpen&&!barrier)m.solids.push({x:m.x,z:m.z,w:ctx.id==='airport'?4:2,d:.12,airportGate:ctx.gateId});
 if(!ctx.toilet)ctx.toilet=G.cityFixtures?.attachBathroom?.(ctx.bathPos);for(const v of visitors){if(v.done.has('exit')||v.done.has('boarding'))continue;if(G.cityFixtures?.objectSessions?.has(v.g))continue;if(v.exiting){if(!m.open)G.cityLandmarks?.openFor?.(ctx.id,v.g,1.8);const p=v.g.position,q={x:m.x,z:m.front+1.3},dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.35&&p.z>m.front+.55){v.done.add('exit');rememberAction(v,'exit');v.g.removeFromParent();continue}if(d>.05){const k=Math.min(d,dt*2)/d;move(p,dx*k,dz*k,.34);v.g.rotation.y=Math.atan2(dx,dz);walk(v.g,true,t)}continue}let desired=v.arriving?(v.done.has('baggage')?'exit':'baggage'):flightFor(slot,ctx.id,enabled())?passengerPhase(v,phase):'waiting';if(v.bathStarted){if(G.cityFixtures?.sessions?.has(v.g))continue;v.bathStarted=false;if(v.g.userData.bathroomNeeds?.bladder<=.05){v.done.add('bathroom');rememberAction(v,'bathroom')}}
  if(desired==='in-flight'){v.g.visible=false;v.g.removeFromParent();continue}if(!v.g.parent){G.scene.add(v.g);const arrival=safePoint(ctx,ctx.points.arrival);v.g.position.set(arrival.x,0,arrival.z)}v.g.visible=true;
  if(v.phase!==desired){v.phase=desired;v.wait=0;v.bathStarted=false}let local=ctx.points[({ 'check-in':'check',restaurant:'cafe',bathroom:'bath',waiting:'waiting',boarding:'gate',arrival:'arrival',baggage:'baggage',exit:'exit' })[desired]]||ctx.points.waiting;
  // Queue lanes and spread waiting actors; only the first enters the actual
  // fixture approach, and every action is recorded after a physical arrival.
  const idx=v.sequence;let target={...local};if(desired==='check-in'){target.x+=(idx%3-1)*.58;target.z+=Math.floor(idx/3)*.65}else if(desired==='restaurant'||desired==='bathroom'){const row=visitors.filter(q=>q.phase===desired&&q.sequence<v.sequence&&!q.done.has(desired)).length;target.z+=row*.58}else if(desired==='waiting'||desired==='arrival'){target.x+=(idx%5-2)*1.0;target.z+=Math.floor(idx/5)*.8}else if(desired==='baggage'){target.x+=(idx%3-1)*.62;target.z+=Math.floor(idx/3)*.52}else if(desired==='exit'){target.x=(idx%3-1)*.40;target.z=ctx.points.exit.z-Math.floor(idx/3)*.36}else if(desired==='boarding'){target.x=(idx%3-1)*.50;target.z=ctx.points.gate.z+Math.floor(idx/3)*.66}
  if(v.done.has(desired)&&desired!=='boarding')target={x:ctx.points.waiting.x+(idx%5-2)*1.1,z:ctx.points.waiting.z+(idx%4)*.8};
  // All terminal geometry uses authored local coordinates, transformed by
  // landmark prepare; the runway remains separate exterior art.
  if(desired==='waiting'&&!v.done.has('seated')&&idx===0&&ctx.waitSeat)target={x:ctx.waitSeat.x,z:ctx.waitSeat.z};
  target.x=Math.max(-m.w+.6,Math.min(m.w-.6,target.x));target.z=Math.max(-m.d+.6,Math.min(m.d-.6,target.z));const p=pointIn(m,target.x,target.z);if(!moveVisitor(v,p,dt,t,ctx)){v.wait=0;continue}v.wait+=dt;
  if(desired==='waiting'&&idx===0&&!v.done.has('seated')&&v.wait>.5&&ctx.waitSeat?.fixture?.use(v.g,'sit')){v.done.add('seated');rememberAction(v,'seated');continue}
  if(desired==='bathroom'&&!v.done.has(desired)){if(!v.bathStarted&&ctx.toilet&&v.wait>.4){v.bathStarted=ctx.toilet.use(v.g,'number1');if(v.bathStarted)v.wait=0}if(v.bathStarted&&!G.cityFixtures?.sessions?.has(v.g)&&v.wait>.8){v.done.add(desired);rememberAction(v,'bathroom')}continue}
  if(v.wait>1.1&&!v.done.has(desired)){if(desired==='exit'){v.exiting=true;G.cityLandmarks?.openFor?.(ctx.id,v.g,1.8);continue}v.done.add(desired);if(desired==='restaurant')G.poseH7?.(v.g,'fixture-drink',.6,1.5);if(desired==='baggage'){const bag=box(v.g,'#475a72',.56,.42,.05,.36,.55,.30);bag.name='Claimed fictional luggage'}rememberAction(v,desired);if(desired==='boarding'){v.g.visible=false;v.g.removeFromParent()}}
 }
}
function visitorTalk(v){panel(v.name,'I am a fictional traveler'+(v.destination?' going to '+name(v.destination)+'.':' waiting in the regional terminal.')+' · '+(v.phase||'waiting')+'.',[['Departures board',()=>display(v.origin)]])}
tripOverlay=document.createElement('div');tripOverlay.style.cssText='position:fixed;left:50%;bottom:54px;transform:translateX(-50%);z-index:9;padding:12px 16px;border-radius:12px;background:#122031ef;color:#fff;font:700 12px system-ui;text-align:center;max-width:88vw;pointer-events:none';tripOverlay.hidden=true;document.body.append(tripOverlay);
let airportDiscover=0;
G.hooks.push((dt,t)=>{
 G.airportAction=null;if(lastScope!==G.s){lastScope=G.s;clearVisitors();localSite=null;flightSignals.clear();currentTrip=null;clearVapor();lastSlot=-1}
 if(!G.playing){clearVapor();planeSound.active=false;return}if((airportDiscover-=dt)<=0){airportDiscover=2;discoverAirfields()}const now=Number(G.s.clock)||0,slot=flight(),phase=phaseAt(now);
 playerTrip(now,slot,phase);if(expireTicket(G.s,now))save();const p=(G.car?.g||G.ride?.g||G.hero).position,flights=schedule(slot,enabled());dailyCount();
 for(const ctx of sites.values()){const near=Math.hypot(p.x-ctx.x,p.z-ctx.z)<195;ctx.group.visible=near;ctx.apron.visible=near;if(!piloting.owns(ctx.aircraft)){ctx.aircraft.visible=false;ctx.aircraft.userData.pilotAvailable=false}if(ctx.localPlane&&!piloting.owns(ctx.localPlane))ctx.localPlane.visible=near;}
 let nearest=null,dist=Infinity;for(const f of flights){const ctx=sites.get(f.from),a=ctx.aircraft,q=poseFor(f,phase);if(!q||piloting.owns(a))continue;a.position.set(q.x,q.y,q.z);a.rotation.y=q.yaw;a.rotation.z=0;const d=Math.hypot(p.x-q.x,(p.y||0)-q.y,p.z-q.z);a.visible=d<195||currentTrip?.id===f.id;const stage=stageAt(phase),moving=!['parked','boarding','arrived'].includes(stage);a.userData.pilotAvailable=['parked','arrived'].includes(stage)&&!currentTrip;if(a.visible&&moving&&d<dist){dist=d;nearest={a,d,air:q.y>8,position:a.position,active:true}}
  const prior=flightSignals.get(f.id);if(prior!==undefined&&prior<.40&&phase>=.40&&phase<.52&&d<175)G.cityAudio?.sfx?.('plane-takeoff','',a.position);flightSignals.set(f.id,phase)
 }
 if(lastSlot!==slot){lastSlot=slot;for(const key of flightSignals.keys())if(!flights.some(f=>f.id===key))flightSignals.delete(key)}
 // If the county terrain has not exposed a domestic destination, preserve the
 // original Gateway scenery and fictional arrivals without selling a fake route.
 if(!flights.length&&!piloting.owns(airborne)){const near=Math.hypot(p.x-place.x,p.z-place.z)<190;airborne.visible=near;const xx=phase<.35?90+260*phase/.35:phase<.64?350:88+126*(phase-.64)/.36;airborne.position.set(xx,phase>.35&&phase<.64?35:0,-659);airborne.rotation.y=Math.PI/2;if(near)nearest={a:airborne,active:true,air:airborne.position.y>8,position:airborne.position,d:airborne.position.distanceTo(p)}}
 parked.forEach(a=>{if(!piloting.owns(a))a.visible=main.apron.visible});planeSound=nearest?{active:nearest.d<175,position:nearest.position,airborne:nearest.air}:{active:false,position:airborne.position,airborne:false};if(nearest){vaporStep(dt,nearest.d<175,nearest.air,nearest.a)}else clearVapor();
 if(phase>=.89&&state().lastArrival!==slot||!flights.length&&phase>=.76&&state().lastArrival!==slot){state().lastArrival=slot;const inbound=flights.find(f=>f.to==='airport'),origin=inbound?name(inbound.from):cities[(slot+2)%cities.length],id='gateway-flight-'+slot,newcomer=G.population?.addArrival?.(id,origin);G.events?.emit?.('airport-arrival',{id,origin,position:{x:place.x,z:place.z},newResidentId:newcomer?.id??null});save()}
 if(currentTrip){clearVisitors();return}const ctx=!G.car&&!G.ride?[...sites.values()].find(x=>Math.abs(p.x-x.x)<x.w/2+2&&Math.abs(p.z-x.z)<x.d/2+2&&insideLandmark(x.id)):null;
 if(!ctx){if(visitors.length)clearVisitors();localSite=null;if(!G.car&&!G.ride&&!G.doorBusy){const door=[...sites.values()].find(x=>Math.hypot(p.x-x.place.door.x,p.z-x.place.door.z)<5);if(door)G.airportAction={label:'Enter '+door.name,run:()=>enterLandmark(door.id),__doorWrapped:true}}return}
 updateTerminal(ctx,slot,phase,t);visitorsTick(ctx,slot,phase,dt,t);const m=ctx.room,nearSpot=m.spots.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<2.3).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0],v=visitors.find(v=>v.g.parent&&v.g.visible&&Math.hypot(v.g.position.x-p.x,v.g.position.z-p.z)<1.65);if(Math.hypot(m.x-p.x,m.front-1.5-p.z)<2.3)G.airportAction={label:'Exit airport',run:()=>exitLandmark(ctx.id,()=>{const t=state().ticket;if(t?.status==='arrived'&&t.to===ctx.id){t.arrivalExitComplete=true;save()}}),__doorWrapped:true};else if(nearSpot)G.airportAction={label:nearSpot.label,run:nearSpot.run};else if(v)G.airportAction={label:'Talk to airport visitor',run:()=>visitorTalk(v)}
});
G.airport={name:NAME,cities,room,terminal,aircraft:airborne,sites,get tripActive(){return !!currentTrip},safeSavePosition(){const t=state().ticket;if(t?.status!=='boarded')return null;const ctx=sites.get(t.from);return ctx?new T.Vector3(ctx.x,0,ctx.z+ctx.d/2+2):null},cameraView(dt){if(!currentTrip)return false;const p=G.hero.position,yaw=G.hero.rotation.y;travelCamera.set(p.x-Math.sin(yaw)*13+Math.cos(yaw)*5,p.y+5,p.z-Math.cos(yaw)*13-Math.sin(yaw)*5);if(G.camera.position.distanceTo(travelCamera)>80)G.camera.position.copy(travelCamera);else G.camera.position.lerp(travelCamera,1-Math.exp(-dt*5));G.camera.lookAt(p.x,p.y,p.z);return true},get audioState(){return piloting.audioState|| (planeSound.active?planeSound:G.ashenAirstrip?.audioState||planeSound)},get vaporCount(){return vapor.filter(q=>q.m.visible).length},get visitors(){return visitors},get cohort(){dailyCount();return cohort},get schedule(){return schedule(flight(),enabled())},get reservations(){return gateReservations(flight(),enabled())},checkIn,checkpoint,display,boarding,get flight(){return flight()},get state(){return state()}};

installAshenAirstrip(G,{solids,say,panel});G.hooks.push(piloting.tick);
