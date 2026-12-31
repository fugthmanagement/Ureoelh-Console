// Fixed General Hospital plan, authored in metres. No procedural rooms or remote simulation.
import * as T from './vendor/three.module.js';
import {G,say,panel} from './city3d.js?v=315';
import {pointIn} from './city-landmarks.js?v=315';

export function authorHospital(room,{mesh,fixture,placard}){
 const {g,x,z}=room,doors=[],beds=[],wardRows=[];
 const solid=(lx,lz,w,d,h=3.5,color='#a4c2c6')=>{
  mesh(g,color,lx,h/2,lz,w,h,d);room.solids.push({x:x+lx,z:z+lz,w:w/2,d:d/2});
 };
 const sign=(label,lx,lz,yaw=0)=>{placard(room,label,lx,lz);g.children.at(-1).rotation.y=yaw};
 // Broad central corridor, then four discrete, signed rooms with actual doors.
 for(const [side,ward,lz,color] of [[-1,'triage',-4,'#dae8d5'],[1,'serious',-4,'#d7e4ee'],[-1,'staff',2,'#eadfcb'],[1,'waiting',2,'#dce8e7']]){
  const lx=side*6.6;
  mesh(g,color,lx,.095,lz,8.15,.045,5.8);
  // Partition at the corridor: doorway with a lintel, frame and sliding door.
  for(const a of [-1,1])solid(side*2.4,lz+a*2.27,.23,1.46);
  mesh(g,'#8aa1a8',side*2.4,3.12,lz,.23,1.3,2.98);
  const leaf=mesh(g,'#5d858d',side*2.4,1.18,lz,.16,2.35,2.75);mesh(g,'#e3eded',side*2.4,2.75,lz,.29,.18,2.85);
  const collision={x:x+side*2.4,z:z+lz,w:.08,d:1.375};room.solids.push(collision);
  const door={id:ward,x:side*2.4,z:lz,leaf,collision,open:0,wanted:false};doors.push(door);
  for(const delta of [-1,1])room.spots.push({x:x+side*2.4+delta*.94,z:z+lz,label:'Open '+ward+' door',run:()=>{door.wanted=true;door.hold=4;G.cityAudio?.sfx?.('door')}});
  sign(ward.toUpperCase(),side*2.18,lz,side<0?Math.PI/2:-Math.PI/2);
  wardRows.push({id:ward,x:lx,z:lz});
 }
 for(const s of [-1,1])solid(s*6.7,-.98,8.2,.20);
 // Two recovery beds per treatment room, real meshes where available.
 for(const [ward,s] of [['triage',-1],['serious',1]])for(const lx of [s*5.1,s*8.6]){
  fixture(room,'furniture/bed-02',lx,-5.1,1.75,.89,3.05,'#dfe9e6');
  mesh(g,'#82a2ac',lx,.83,-5.1,1.55,.16,2.75);
  fixture(room,'furniture/closet-01',lx,-7.1,1.1,1.6,.58,'#d2e2db');
  mesh(g,'#42606a',lx+.68,1.52,-6.35,.38,.5,.25);
  beds.push({id:ward+'-'+(beds.length%2+1),ward,x:lx,z:-4.05});
 }
 // Real chair/desk assets; clear access from central corridor.
 fixture(room,'furniture/work-table-06',-7.9,3.1,3.3,1.0,1.15,'#a49a85');
 fixture(room,'furniture/chair-17',-7.9,4.2,1.15,1.15,1.1);
 fixture(room,'furniture/closet-01',-9.6,0.1,1.25,2.25,.72);
 for(const lx of [5.0,7.25,9.5])fixture(room,'furniture/chair-17',lx,3.35,1.15,1.15,1.1,'#587f8c');
 fixture(room,'furniture/work-table-06',8.5,.2,3.1,.78,1.05,'#73878c');
 fixture(room,'furniture/work-table-06',-5.9,6.1,3.25,1.1,.9,'#6a9da0');
 fixture(room,'furniture/chair-17',-5.9,7.1,1.0,1.05,.85);
 mesh(g,'#95bfc0',0,.10,4.9,2.8,.05,4.0);
 sign('GENERAL HOSPITAL',0,-7.5);
 sign('RECEPTION',-6.2,5.45);
 sign('WAITING',7.0,5.15);
 room.hospitalPlan={doors,beds,wards:wardRows,reception:{x:-5.7,z:5.0}};
 const position=slot=>pointIn(room,slot.x,slot.z);
 const worldBed=id=>{const b=beds.find(b=>b.id===id);return b?{...position(b),id:b.id,ward:b.ward,y:1.02}:null};
 G.hospitalWard={room,beds,worldBed,wards:wardRows,
  reception:()=>position(room.hospitalPlan.reception),
  nearestBed(ward,occupied){const b=beds.find(b=>b.ward===ward&&!occupied.includes(b.id));return b?.id||null},
  receiving:()=>position({x:0,z:6.3}),
  visible:()=>room.g.parent===G.scene&&room.g.visible,
  discharge:()=>{G.cityLandmarks.roomById('hospital');return {x:room.entry.x,z:room.entry.z+2,y:0}},
  directory(){const rows=(G.emergencyServices?.calls||[]).filter(c=>c.admission&&c.state==='admitted').map(c=>[c.admission.ward.toUpperCase(),c.admission.bed]);say(rows.length?rows.map(x=>x.join(' · ')).join(' / '):'No active hospital admissions.')},
 };
 function updateDoors(dt){
  if(!G.playing||!G.hospitalWard.visible())return;
  const p=G.hero.position;
  for(const d of doors){const q=position(d);if(Math.hypot(p.x-q.x,p.z-q.z)<1.9){d.wanted=true;d.hold=3}if(d.hold>0)d.hold-=dt;else d.wanted=false;
   d.open=Math.max(0,Math.min(1,d.open+(d.wanted?1:-1)*dt*2.3));d.leaf.position.z=d.z+d.open*2.82;
   const existing=room.solids.find(s=>s===d.collision);
   if(existing){existing.d=d.open>.97?-2:1.375*(room.scaleZ||1)*(1-d.open);existing.z=q.z+d.open*1.375*(room.scaleZ||1);}
  }
 }
 G.hooks.push(updateDoors);G.hospitalWard.tick=updateDoors;
}
