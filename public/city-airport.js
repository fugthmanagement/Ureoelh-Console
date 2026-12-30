// Authored fictional airport. Scheduled visitors and visual aircraft are game
// entities; no real flight, passenger, screening, or security service.
import * as T from './vendor/three.module.js';
import {G,PLACES,buildings,rooms,person,walk,move,say,save,panel} from './city3d.js?v=305';
import {registerLandmark,enterLandmark,exitLandmark,insideLandmark,roomById} from './city-landmarks.js?v=305';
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
function plane(c){const g=new T.Group();g.name='Original fictional passenger aircraft';const tube=new T.Mesh(new T.CylinderGeometry(.85,1.0,8.4,12),mat(c));tube.rotation.x=Math.PI/2;tube.position.y=1.45;g.add(tube);const cockpit=new T.Mesh(new T.SphereGeometry(.85,12,8),mat(c));cockpit.position.set(0,1.45,4.2);g.add(cockpit);box(g,'#294a64',0,1.85,4.65,.93,.30,.13);box(g,'#dfe7eb',0,1.15,-.55,13,.18,2);box(g,'#cad4da',0,1.55,-3.4,4,.18,1.25);box(g,'#5d8d9d',0,2.72,-3.65,.22,2.4,1.8);for(const s of [-1,1]){box(g,'#67797f',s*2.85,.8,.15,1.3,1,.9);box(g,'#26383f',s*2.85,.24,0,.36,.65,.36);for(let i=-2;i<=3;i++)box(g,'#436879',s*.83,1.62,i*.92,.07,.27,.35)}G.scene.add(g);return g}
const airborne=plane('#f0ede3'),parked=[plane('#d2e0e8'),plane('#ebe3cf')];parked[0].position.set(172,0,-633);parked[1].position.set(272,0,-633);parked.forEach(p=>p.rotation.y=Math.PI/2);
const g=new T.Group(),room={id:'airport',kind:'airport',x:4600,z:0,w:24,d:21,solids:[],spots:[],g};rooms.push(room);
const wall=(x,z,w,d,h=3.8,c='#b8cad0')=>{box(g,c,x,h/2,z,w,h,d);room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2})};
const fixture=(x,z,w,d,h,c='#607f88')=>{box(g,c,x,h/2,z,w,h,d);room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2})};
const spot=(x,z,label,run)=>room.spots.push({x:room.x+x,z:room.z+z,label,run});
box(g,'#d6dce0',0,.05,0,48,.1,42);wall(-24,0,.32,42);wall(24,0,.32,42);wall(0,-21,48,.32);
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
const state=()=>G.s.airport??={pass:false,visitorFlight:-1,arrivalSerial:0,lastArrival:-1};
const flight=()=>Math.max(0,Math.floor((Number(G.s.clock)||0)/240));
const destinations=slot=>[cities[slot%cities.length],cities[(slot+3)%cities.length],cities[(slot+5)%cities.length]];
function display(){const d=destinations(flight());panel('Gateway departures', 'Fictional regional network · city names for future stories. No actual travel purchase required.',d.map((name,i)=>['Gate '+(i+1)+' · '+name,()=>say(name+' · regional route. Other cities are planned, not playable yet.')]))}
function checkIn(){state().pass=true;save();say('Terminal visitor pass issued. Proceed to the checkpoint.');}
function checkpoint(){if(!state().pass)return say('Please get a terminal visitor pass at the check-in desk.');state().cleared=true;save();say('Visitor access granted.');}
spot(-9,13.6,'Airport check-in',checkIn);spot(9,13.6,'Flight information',display);spot(0,2,'Visitor checkpoint',checkpoint);spot(0,-14,'Gates and destinations',display);
registerLandmark('airport',room,{place,building:terminal,afterEnter:()=>say('Maverick Gateway Airport · arrivals and departures',3)});
G.landmarks?.push({name:NAME,kind:'airport',x:place.door.x,z:place.door.z});
G.addressBook?.push({id:'airport-terminal',name:NAME,address:'Gateway District · Terminal',district:'Gateway District',kind:'airport',x:place.door.x,z:place.door.z});
const visitors=[],visitorNames=['Riley Arden','June Vale','Noah Mercer','Ari Linden','Drew Calder','Sage Marlow','Nico Bell','Piper Rowe','Mika Stone','Mira Finch','Emery Lane','Rowan Keene'];
let shownFlight=-1,arrivalPhase=-1,lastScope=null;
function clearVisitors(){for(const v of visitors)v.g.removeFromParent();visitors.length=0}
function buildVisitors(slot){clearVisitors();const m=roomById('airport');if(!m)return;for(let i=0;i<12;i++){const g=person(['#496683','#9c745b','#4c8169','#b9a47d'][i%4]);g.name='Airport visitor · '+visitorNames[i];const x=m.x+(i%4-1.5)*3.2,z=m.z+(i<6?7:-8)+Math.floor(i/4)*2;g.position.set(x,0,z);g.rotation.y=i*Math.PI/4;visitors.push({id:'flight-'+slot+'-visitor-'+i,g,name:visitorNames[i],dest:cities[(slot+i)%cities.length],type:i%4?'traveler':'arriving visitor'})}}
function visitorTalk(v){panel(v.name,v.type==='traveler'?'I’m catching a flight to '+v.dest+' today.':'I just arrived from '+v.dest+'. I’m checking out life in Maverick City.',[['Where are you heading?',()=>say(v.dest+' · that city is part of our fictional regional network.')],['Departures board',display]])}
G.hooks.push((dt,t)=>{
 G.airportAction=null;if(lastScope!==G.s){lastScope=G.s;clearVisitors();shownFlight=-1;arrivalPhase=-1}
 if(!G.playing)return;const p=G.hero.position,slot=flight(),phase=((Number(G.s.clock)||0)%240+240)%240/240,near=Math.hypot(p.x-place.x,p.z-place.z)<190;
 group.visible=near;apron.visible=near;airborne.visible=near;parked.forEach(g=>g.visible=near);
 // The aircraft travels a predefined game animation; the recorded arrival
 // occurs only when the scheduled landing state is reached, once per slot.
 if(near){let x,y;if(phase<.35){x=90+260*phase/.35;y=0}else if(phase<.56){x=350+60*(phase-.35)/.21;y=35*(phase-.35)/.21}else if(phase<.76){x=88-45*(.76-phase)/.20;y=40*(.76-phase)/.20}else{x=88+126*(phase-.76)/.24;y=0}airborne.position.set(x,y,-659);airborne.rotation.y=Math.PI/2}
 if(phase>=.76&&state().lastArrival!==slot){state().lastArrival=slot;const origin=cities[(slot+2)%cities.length],id='gateway-flight-'+slot;const newcomer=G.population?.addArrival?.(id,origin);G.events?.emit?.('airport-arrival',{id,origin,position:{x:place.x,z:place.z},newResidentId:newcomer?.id??null});save()}
 const inside=insideLandmark('airport');if(!inside){for(const v of visitors){v.g.visible=false;v.g.removeFromParent()};if(!G.car&&!G.ride&&!G.doorBusy&&Math.hypot(p.x-place.door.x,p.z-place.door.z)<5)G.airportAction={label:'Enter airport',run:()=>enterLandmark('airport'),__doorWrapped:true};return}
 if(shownFlight!==slot){shownFlight=slot;buildVisitors(slot)}
 const m=roomById('airport');if(m?.solids){let gate=m.solids.find(o=>o.airportGate===gateId);if(state().cleared){gateVisual.visible=false;if(gate)m.solids.splice(m.solids.indexOf(gate),1)}else{gateVisual.visible=true;if(!gate)m.solids.push({x:m.x,z:m.z,w:4,d:.12,airportGate:gateId})}}
 for(const v of visitors){if(!v.g.parent)G.scene.add(v.g);v.g.visible=true;walk(v.g,false,t)}
 const nearSpot=m.spots.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<2.3).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];const v=visitors.filter(v=>Math.hypot(v.g.position.x-p.x,v.g.position.z-p.z)<1.65).sort((a,b)=>Math.hypot(a.g.position.x-p.x,a.g.position.z-p.z)-Math.hypot(b.g.position.x-p.x,b.g.position.z-p.z))[0];if(Math.hypot(m.x-p.x,m.front-1.5-p.z)<2.3)G.airportAction={label:'Exit airport',run:()=>exitLandmark('airport'),__doorWrapped:true};else if(nearSpot)G.airportAction={label:nearSpot.label,run:nearSpot.run};else if(v)G.airportAction={label:'Talk to airport visitor',run:()=>visitorTalk(v)};
});
G.airport={name:NAME,cities,room,terminal,aircraft:airborne,get visitors(){return visitors},checkIn,checkpoint,display,get flight(){return flight()},get state(){return state()}};
