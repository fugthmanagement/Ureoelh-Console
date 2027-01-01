// Original rural public service interiors and county station destinations.
import * as T from './vendor/three.module.js';
import {SERVICE_HUBS,nearestServiceHub,TOWN_LOTS} from './city-county-towns-core.js?v=322';
import {STATION_CELLS} from './city-station-core.js?v=322';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),geo=new T.BoxGeometry(1,1,1),materials=new Map();
const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return materials.get(c)};
function box(g,c,x,y,z,w,h,d){const o=new T.Mesh(geo,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
export function installRuralServices(G,{panel,say,save,rooms}){
 const stationRooms=new Map(),depotRooms=new Map();
 const lot=id=>G.countyTowns?.lots?.find(b=>b.id===id);
 const county=p=>G.countyTerrain?.countyAt(p.x,p.z)?.id;
 const hubFor=p=>['ashen','verdant'].includes(county(p))?nearestServiceHub(p,county(p)):null;
 // A named room may use old internal staging coordinates in legacy saves.
 // Resolve those to its real exterior address, never to an unrelated city.
 function serviceOrigin(p){
  if(p&&Number.isFinite(p.x+p.z)&&G.isOutside?.(p.x,p.z))return {x:p.x,z:p.z};
  if(p&&Number.isFinite(p.x+p.z)){for(const e of G.cityLandmarks?.registry?.values?.()||[]){const old=e.old;if(old&&Math.abs(p.x-old.x)<old.w&&Math.abs(p.z-old.z)<old.d){const d=e.options?.building?.door||e.options?.place?.door;if(d&&Number.isFinite(d.x+d.z))return {x:d.x,z:d.z}}}}
  const outside=G.s?.lastOutside;if(outside&&Number.isFinite(outside.x+outside.z)&&G.isOutside?.(outside.x,outside.z))return {x:outside.x,z:outside.z};
  // Air/sea incidents have a real position even just outside the terrain.
  if(p&&Number.isFinite(p.x+p.z)&&p.x<500&&Math.abs(p.x)<3000&&Math.abs(p.z)<3000)return {x:p.x,z:p.z};return null
 }
 function stationFor(record){const p=serviceOrigin(record?.position);if(!p)return null;const general=G.places?.station?.door||G.places?.station;
  const best=SERVICE_HUBS.map(h=>({h,d:dist(lot(h.stationId)?.door||TOWN_LOTS.find(b=>b.id===h.stationId)?.door||h.station,p)})).sort((a,b)=>a.d-b.d)[0];return best&&(!general||best.d<dist(p,general))?best.h:null;
 }
 function clinicFor(position){const p=serviceOrigin(position);if(!p)return null;const hospital=G.places?.hospital?.door||G.places?.hospital,clinics=(G.countyTowns?.lots||TOWN_LOTS).filter(b=>b.businessType==='clinic'&&b.door);let best=null,d=hospital?dist(p,hospital):Infinity;for(const b of clinics){const gap=dist(p,b.door);if(gap<d){d=gap;best=b}}return best?{id:best.id,name:best.name,...best.door}:null;}

 function formRoom(b,i,holding){const x=3800+i*60,w=b.w/2,d=b.d/2,g=new T.Group();g.name=b.name+' · interior';const room={id:'named-'+b.id,kind:holding?'station':'emergency-depot',x,z:0,w,d,g,solids:[],spots:[]};
  const wall=(xx,zz,ww,dd,c='#708485')=>{box(g,c,xx,1.8,zz,ww,3.6,dd);room.solids.push({x:x+xx,z:zz,w:ww/2,d:dd/2})},spot=(xx,zz,label,run)=>room.spots.push({x:x+xx,z:zz,label,run});
  box(g,'#adb5ae',0,0,0,w*2,.08,d*2);wall(-w,0,.25,d*2);wall(w,0,.25,d*2);wall(0,-d,w*2,.25);
  for(const side of [-1,1])box(g,holding?'#486275':'#ab473a',side*(w/2+.7),.98,d-.12,w-1.4,1.9,.16);
  for(const side of [-1,1]){box(g,'#dbcdb0',side*(w-1.25),.42,5.2,1.5,.80,3);box(g,'#8b9b94',side*(w-1.15),1.3,5.2,.17,1.1,3);for(let i=0;i<3;i++)box(g,'#ece7d1',side*4.5,3.58,-4+i*4,4,.14,.34)}
  box(g,'#405961',-6,.65,3,5.2,1.3,1.5);room.solids.push({x:x-6,z:3,w:2.6,d:.75});box(g,'#cfdbd2',-6,1.33,3,5.4,.11,1.6);box(g,'#34474c',-6,1.63,2.9,.7,.51,.15);
  const placard=(caption,xx,zz)=>{const c=document.createElement('canvas');c.width=384;c.height=72;const ctx=c.getContext('2d');ctx.fillStyle=holding?'#29475b':'#803c35';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff2d8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 24px system-ui';ctx.fillText(caption,192,36,369);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(5,.9),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(xx,3.04,zz);g.add(m)};
  placard(b.name,-5,1.8);spot(-6,4.5,holding?'Sheriff reception':'Emergency services desk',()=>panel(b.name,holding?'Fictional county reception. Your saved city and county records share the same system.':'Local fire and medical crews respond to actual game calls.',holding?[['Review records',()=>G.records?.()],['Game bail records',()=>G.station?.debtPanel?.()],['Local county information',()=>say(b.district+' precinct serves '+b.county+' County.')]]:[['See local services',()=>say('Local fire and medical units return to their depot between calls.')]]));
  const cells=[],doors=[];
  if(holding){const centers=[-9.5,-3.2,3.2,9.5];for(const xx of [-12.6,-6.4,0,6.4,12.6])wall(xx,-6.1,.22,8.0);for(let j=0;j<4;j++){const id=STATION_CELLS[j],xx=centers[j],gateZ=-2.1,gap=1.7,cellW=5.95;for(const side of [-1,1])wall(xx+side*(cellW+gap)/4,gateZ,(cellW-gap)/2,.22);const gate=new T.Group();gate.position.set(xx,0,gateZ);g.add(gate);for(let q=-.72;q<=.72;q+=.24)box(gate,'#34444a',q,1.25,0,.065,2.5,.075);for(const y of [.2,2.4])box(gate,'#34444a',0,y,0,1.70,.11,.11);const collision={x:x+xx,z:gateZ,w:.85,d:.12};room.solids.push(collision);const cell={id,x:xx,z:-5.8,gate,gateZ,collision,open:0};cells.push(cell);doors.push(cell);box(g,'#73828a',xx+1.6,.34,-8.1,1.3,.65,2.5);box(g,'#aab4ad',xx+1.6,.70,-8.1,1.25,.10,2.45);placard('HOLDING '+id,xx,-1.9);spot(xx,-3.25,'Holding '+id+' · game bail',()=>{const c=G.s.stationCustody;if(c?.stationId===b.id&&c.cell===id&&c.state==='held')G.station?.bailPanel?.();else say('This holding room is managed by the county desk.')})}}
  else{for(const xx of [-6,0,6]){box(g,'#697272',xx,.23,-4,4.8,.45,5.2);box(g,'#d0c69f',xx,.47,-4,4.6,.05,5.0)}placard('CREW BAY • FIRE / EMS',4,-1.8);spot(5,2,'Emergency response crew board',()=>panel(b.name,'Dispatch reports and current local response units.',[['View dispatch',()=>G.scanner?.open?.()||say('Open the phone scanner for active reports.')],['Close',()=>{}]]))}
  spot(0,d-1.15,'Exit '+(holding?'sheriff station':'response depot'),()=>{const c=G.s.stationCustody;if(holding&&c?.state==='held'&&c.stationId===b.id)return say('Processing is still in progress.');G.cityLandmarks.exitLandmark(b.id)});
  rooms?.push(room);G.cityLandmarks.registerLandmark(b.id,room,{building:b,place:{door:b.door,name:b.name,c:b.color}});return {building:b,room,cells,doors};
 }
 const hydrants=new Map();function ensureHydrants(){if(!G.cityFixtures?.registerObject)return;for(const h of SERVICE_HUBS){if(hydrants.has(h.id))continue;const x=h.depot.x+16,z=h.depot.z+11.5,g=new T.Group();g.position.set(x,G.landHeight?.(x,z)||0,z);g.name=h.name+' depot hydrant';box(g,'#bb3931',0,.45,0,.30,.90,.30);box(g,'#d6aa55',0,.93,0,.42,.16,.42);box(g,'#b53a31',.23,.61,0,.24,.25,.25);G.scene.add(g);const f=G.cityFixtures.registerObject({id:'rural-hydrant:'+h.id,type:'hydrant',mesh:g,staticAnchor:true,metadata:{region:h.county,depot:h.depotId}});if(f)hydrants.set(h.id,f)}}
 function init(){if(stationRooms.size||!G.countyTowns||!G.cityLandmarks)return;for(const [i,h] of SERVICE_HUBS.entries()){const a=lot(h.stationId),b=lot(h.depotId);if(a)stationRooms.set(h.stationId,formRoom(a,i*2,true));if(b)depotRooms.set(h.depotId,formRoom(b,i*2+1,false));}}
 function positionBooking(c){init();const s=stationRooms.get(c.stationId),cell=s?.cells.find(v=>v.id===c.cell);if(!s||!cell)return false;G.cityLandmarks.load(s.building.id);const p=G.cityLandmarks.pointIn(s.room,cell.x,cell.z);G.hero.position.set(p.x,G.landHeight?.(p.x,p.z)||0,p.z);G.hero.rotation.y=0;G.resetMovement?.();return true}
 function cellPoint(id,cellId){const s=stationRooms.get(id),c=s?.cells.find(q=>q.id===cellId);return c?G.cityLandmarks.pointIn(s.room,c.x,c.z):null}
 G.ruralServices={hubs:SERVICE_HUBS,stationRooms,depotRooms,hubFor,stationFor,positionBooking,cellPoint,clinicFor,serviceOrigin};
 init();G.hooks.push(dt=>{G.ruralServiceAction=null;if(!G.playing)return;init();ensureHydrants();if(!stationRooms.size)return;const c=G.s.stationCustody,p=G.hero.position;for(const s of stationRooms.values()){if(!s.room.g.parent)continue;for(const d of s.doors){const q=G.cityLandmarks.pointIn(s.room,d.x,d.gateZ),released=c?.stationId===s.building.id&&c.cell===d.id&&c.state==='released';const want=released&&(Math.abs(p.x-q.x)<2.8&&Math.abs(p.z-q.z)<6);d.open=Math.max(0,Math.min(1,d.open+(want?1:-1)*dt*2.4));d.gate.position.x=d.x+d.open*1.75;d.collision.x=q.x+d.open*.875;d.collision.w=d.open>.97?-2:.85*(1-d.open);}}
  if(G.car||G.ride||G.cityLandmarks.busy||G.habitatFloors?.active)return;for(const s of [...stationRooms.values(),...depotRooms.values()]){if(dist(p,s.building)<Math.max(s.building.w,s.building.d)&&G.cityLandmarks.insideLandmark(s.building.id)){const q=s.room.spots.filter(q=>dist(p,q)<2.25).sort((a,b)=>dist(p,a)-dist(p,b))[0];if(q)G.ruralServiceAction=G.namedRoomAction=G.action={label:q.label,run:q.run};return}}for(const s of [...stationRooms.values(),...depotRooms.values()])if(dist(p,s.building.door)<4.2){G.ruralServiceAction=G.namedDoorAction=G.action={label:'Open '+s.building.name,run:()=>G.cityLandmarks.enterLandmark(s.building.id)};return}
 });
 return G.ruralServices
}
