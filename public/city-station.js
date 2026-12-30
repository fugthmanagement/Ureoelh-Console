// Original authored Central Police station. Public desk, interview and staff
// rooms, booking desk and four physical holding cells. No copied game assets/layout.
import * as T from './vendor/three.module.js';
import {G,say,panel,save} from './city3d.js?v=306';
import {pointIn} from './city-landmarks.js?v=306';
import {startBooking,advanceBooking,STATION_CELLS} from './city-station-core.js?v=306';
export function authorStation(room,{mesh,fixture,placard}){
 const {g,x,z}=room,doors=[],cells=[];
 const wall=(lx,lz,w,d,h=3.4,color='#98a8b0')=>{mesh(g,color,lx,h/2,lz,w,h,d);room.solids.push({x:x+lx,z:z+lz,w:w/2,d:d/2})};
 const spot=(lx,lz,label,run)=>room.spots.push({x:x+lx,z:z+lz,label,run});
 const sign=(text,lx,lz,yaw=0)=>{placard(room,text,lx,lz);g.children.at(-1).rotation.y=yaw};
 // Public atrium, signed reception, interview rooms and closed staff spaces.
 for(const [lx,lz,w,d,c] of [[0,7,27.2,9.3,'#a6b2b8'],[-8.5,0,10.6,5,'#7f9a9d'],[8.5,0,10.6,5,'#9dadae'],[0,-6.7,27.2,9.8,'#88979e']])mesh(g,c,lx,.07,lz,w,.04,d);
 fixture(room,'furniture/work-table-06',-6.7,5.7,5.5,1.15,1.5,'#314b61');
 mesh(g,'#c5d1d3',-6.7,1.24,5.7,5.7,.12,1.65);
 for(const lx of [-8.4,-5]){mesh(g,'#24333f',lx,1.48,5.25,.7,.48,.18);mesh(g,'#809994',lx,1.51,5.35,.62,.36,.04)}
 fixture(room,'furniture/chair-17',-6.7,4.20,1.1,1.25,1.1,'#53687a');
 for(const lx of [6.2,9.5])fixture(room,'furniture/couch-08',lx,8.4,2.9,1.3,1.1,'#697b8c');
 fixture(room,'furniture/work-table-06',8,5.8,2.4,.7,1.25,'#a5a7a0');
 sign('PUBLIC RECEPTION',-6.8,3.4);sign('VISITOR LOUNGE',8.3,4.5);sign('CENTRAL POLICE',0,2.6);
 // Interior partition: open central corridor, ordinary sliding room doors.
 for(const s of [-1,1]){wall(s*8.5,-2.7,10.7,.24);wall(s*8.5,2.72,10.7,.24)}
 function gate(id,lx,lz,length,{axis='z',bars=false,locked=false}={}){
  const doorGroup=new T.Group();doorGroup.position.set(lx,0,lz);g.add(doorGroup);
  const sx=axis==='z'?.13:length,sz=axis==='z'?length:.13;
  if(bars){const color='#354b5c';for(let u=-length/2+.14;u<length/2;u+=.20)mesh(doorGroup,color,axis==='z'?0:u,1.34,axis==='z'?u:0,.068,2.68,.068);for(const py of [.18,2.54])mesh(doorGroup,color,0,py,0,sx,.14,sz)}else mesh(doorGroup,'#4e6575',0,1.30,0,sx,2.6,sz);
  const collision={x:x+lx,z:z+lz,w:sx/2,d:sz/2};room.solids.push(collision);const door={id,x:lx,z:lz,length,axis,doorGroup,collision,locked,bars,open:0};doors.push(door);return door
 }
 for(const [s,id] of [[-1,'interview'],[1,'staff']]){
  for(const v of [-1,1])wall(s*2.9,v*2.0,.23,1.35);
  gate(id,s*2.9,0,2.75);
  for(const side of [-1,1])spot(s*2.9+side*1.1,0,'Open '+id+' room',()=>{const d=doors.find(q=>q.id===id);d.hold=4;G.cityAudio?.sfx?.('door')});
  sign(id.toUpperCase(),s*2.65,0,s<0?Math.PI/2:-Math.PI/2)
 }
 fixture(room,'furniture/work-table-06',-10.1,-.5,3.0,1.1,1.25,'#687c84');
 for(const lz of [-1.8,1.1])fixture(room,'furniture/chair-17',-10.1,lz,1.1,1.25,1.1,'#5e717f');
 for(const lx of [7,10.4])fixture(room,'furniture/closet-01',lx,-1.3,2.2,2.3,.75,'#94a1a4');
 fixture(room,'furniture/work-table-06',9.2,1.2,2.8,1.05,.80,'#53687c');
 sign('BOOKING / HOLDING',0,-2.8);
 // The rear wings contain four distinct enclosed cells on a public corridor.
 for(const [i,id] of STATION_CELLS.entries()){
  const lx=[-10,-4,4,10][i],lz=-8.4,left=lx-3,right=lx+3;
  wall(left,lz,.22,6.7);if(i===1||i===3)wall(right,lz,.22,6.7);
  for(const off of [-1,1])wall(lx+off*2.17,-5.05,1.66,.24,3.4,'#87969a');
  gate('cell-'+id,lx,-5.05,2.64,{axis:'x',bars:true,locked:true});
  fixture(room,'furniture/bed-02',lx-1.75,-9.3,1.5,.83,2.8,'#8f9da1');
  fixture(room,'furniture/chair-17',lx+2.0,-10.5,1.1,1.15,1.1,'#6b7f89');
  sign('HOLDING '+id,lx,-4.78);
  const cell={id,x:lx,z:-8.1};cells.push(cell);
  spot(lx,-7.25,'Holding cell '+id,()=>{const c=G.s.stationCustody;if(c?.state==='held'&&c.cell===id)return say('Processing · '+Math.ceil(c.remaining)+'s remaining.');say('Holding cell '+id+' · Booking desk controls access.')})
 }
 // Low desk along the rear corridor, out of its walking route.
 fixture(room,'furniture/work-table-06',10.3,-3.8,4.1,1.12,.8,'#516578');
 spot(10.3,-4.6,'Booking records',()=>panel('Central Police · Booking','Your fictional booking record.',[['Review arrest history',()=>G.records?.()],['Current custody status',()=>say(G.s.stationCustody?.state==='held'?'Booking is in progress.':'No current custody hold.')]]));
 spot(-6.7,7.2,'Talk to reception',()=>panel('Central Police · Public desk','Visitor information and your in-game records.',[['Review my record',()=>G.records?.()],['Ask about city precincts',()=>say('Central Police serves Old Town and Downtown. Other departments have their own precincts.')],['Ask about court hearings',()=>G.court?.openCase?.(G.court?.cases?.find(c=>c.actorId==='player')?.id)],['Ask about booking',()=>say('Booking and holding are handled at the rear desk.')]]));
 room.stationPlan={doors,cells};
 const point=q=>pointIn(room,q.x,q.z);
 const insideCell=(q,p)=>Math.abs(p.x-q.x)<2.8*(room.scaleX||1)&&p.z<q.z+3.1*(room.scaleZ||1)&&p.z>q.z-3.5*(room.scaleZ||1);
 let activeWorld=null,saveClock=0;
 function positionBooking(c){const q=cells.find(q=>q.id===c.cell);if(!q)return false;G.cityLandmarks.load('station');const p=point(q);G.hero.position.set(p.x,0,p.z);G.hero.rotation.y=0;G.resetMovement?.();return true}
 function begin(record,fee){const c=startBooking(G.s,record,fee);if(!c)return false;G.ragdoll?.reset?.(G.hero);G.injury?.clear?.(G.hero);G.heroDown=0;activeWorld=G.s;positionBooking(c);return true}
 function tick(dt){
  if(!G.playing)return;const c=G.s.stationCustody;
  if(activeWorld!==G.s){activeWorld=G.s;if(c?.state==='held')positionBooking(c)}
  if(c?.state==='held'&&!G.cine){saveClock+=dt;const old=c.remaining;if(advanceBooking(G.s,dt)){say('Processing finished. Cell unlocked; return to the public lobby.');G.events?.emit('player-booking-released',{bookingId:c.id,station:'Maverick Central Police'});save();saveClock=0}else if(saveClock>=2&&old!==c.remaining){save();saveClock=0}}
  if(!room.g.parent||!room.g.visible)return;const p=G.hero.position;
  for(const d of doors){const q=point(d),cell=cells.find(k=>'cell-'+k.id===d.id),released=cell&&c?.cell===cell.id&&c.state==='released';
   if(!d.locked&&Math.hypot(p.x-q.x,p.z-q.z)<1.8)d.hold=3;
   if(d.hold>0)d.hold-=dt;
   const want=d.locked?released&&(insideCell(point(cell),p)||Math.hypot(p.x-q.x,p.z-q.z)<2):d.hold>0;
   d.open=Math.max(0,Math.min(1,d.open+(want?1:-1)*dt*2.5));
   if(d.axis==='x'){d.doorGroup.position.x=d.x+d.open*d.length;d.collision.x=q.x+d.open*d.length*(room.scaleX||1)/2;d.collision.w=d.open>.97?-2:d.length*(room.scaleX||1)*(1-d.open)/2}
   else{d.doorGroup.position.z=d.z+d.open*d.length;d.collision.z=q.z+d.open*d.length*(room.scaleZ||1)/2;d.collision.d=d.open>.97?-2:d.length*(room.scaleZ||1)*(1-d.open)/2}
  }
 }
 G.station={room,cells,doors,begin,tick,get inCustody(){return G.s.stationCustody?.state==='held'},cellPoint:id=>{const q=cells.find(q=>q.id===id);return q?point(q):null},clerkSpot:()=>point({x:-6.7,z:4.2})};
 G.hooks.push(tick);
}
