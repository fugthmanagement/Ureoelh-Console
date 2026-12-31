// Stable, data-only local towns. All addresses, service types and lots persist across sessions.
const places=[
 ['birch-crossing','Birch Crossing','verdant',-850,-110,'Birch Road','#8eaa72'],
 ['mossvale','Mossvale','verdant',-1270,-110,'Moss Street','#9bb67d'],
 ['willow-ford','Willow Ford','verdant',-1060,66,'Willow Lane','#8db798'],
 ['juniper-hollow','Juniper Hollow','verdant',-850,-550,'Juniper Way','#779f86'],
 ['ironmesa','Ironmesa','ashen',-374,-1060,'Iron Highway','#d9a16c'],
 ['sunvault','Sunvault','ashen',154,-1060,'Sunvault Road','#d6ae73'],
 ['dustwell','Dustwell','ashen',-110,-825,'Dustwell Main','#cd936f'],
 ['redridge','Redridge','ashen',-374,-1420,'Redridge Trail','#c58d6e']
];
const serviceTowns=new Set(['birch-crossing','mossvale','ironmesa','sunvault']);
export const TOWNS=Object.freeze(places.map(([id,name,county,x,z,street,color])=>Object.freeze({id,name,county,x,z,street,color,type:county==='ashen'?'desert-town':'rural-town',bounds:Object.freeze({minX:x-(serviceTowns.has(id)?98:60),maxX:x+(serviceTowns.has(id)?98:60),minZ:z-83,maxZ:z+9})})));
const plans=[
 ['market','General Market','store',-43,-18,16,16,4.8],['repair','Auto & Truck Service','store',-20,-18,18,18,5.8],['cafe','Roadside Cafe','store',20,-18,16,16,4.7],['clinic','Community Clinic','store',43,-18,16,16,4.8],
 [null,'Courtyard Apartments','apartment',-43,-62,19,18,10.0],['hardware','Supply & Hardware','store',-20,-62,16,16,4.5],[null,'Terrace Apartments','apartment',20,-62,19,18,10.0],['grocery','Fresh Grocer','store',43,-62,17,16,4.6]
];
const colors={market:'#cab08f',repair:'#8b8c82',cafe:'#b18c65',clinic:'#cdd2c1',hardware:'#ad906d',grocery:'#adba8c',apartment:'#c0ac95'};
const ordinaryLots=TOWNS.flatMap(t=>plans.map(([businessType,label,kind,dx,dz,w,d,h],i)=>{const x=t.x+dx,z=t.z+dz;return Object.freeze({id:t.id+':lot:'+i,townId:t.id,name:t.name+' '+label,district:t.name,county:t.county,biome:'county-town',kind,businessType,address:(100+i*5)+' '+(dz< -44?'Residential '+t.street:t.street),street:dz< -44?'Residential '+t.street:t.street,houseNumber:100+i*5,x,z,w,d,h,color:colors[businessType||kind],door:Object.freeze({x,z:z+d/2+1.15}),countyTown:true,solid:true,authored:true,serviceLot:true})}));
export const SERVICE_HUBS=Object.freeze(TOWNS.filter(t=>serviceTowns.has(t.id)).map(t=>Object.freeze({id:t.id,county:t.county,name:t.name,stationId:t.id+':sheriff',depotId:t.id+':response',stationName:`${t.name} Sheriff's Station & County Holding`,depotName:t.name+' Emergency Services',station:Object.freeze({x:t.x-76,z:t.z-62}),depot:Object.freeze({x:t.x+76,z:t.z-62}),clinicId:t.id+':lot:3',clinic:Object.freeze({x:t.x+43,z:t.z-18+8+1.15}),sheriffBay:Object.freeze({x:t.x-80,z:t.z-47.5,yaw:Math.PI/2}),emsBay:Object.freeze({x:t.x+70,z:t.z-47.5,yaw:Math.PI/2}),fireBay:Object.freeze({x:t.x+83,z:t.z-47.5,yaw:Math.PI/2}),coronerBay:Object.freeze({x:t.x+91,z:t.z-40,yaw:Math.PI/2})})));
const civicLots=SERVICE_HUBS.flatMap(h=>[Object.freeze({id:h.stationId,townId:h.id,name:h.stationName,district:h.name,county:h.county,biome:'county-town',kind:'civic',businessType:null,specialId:h.stationId,address:'150 Civic Way, '+h.name,street:'Civic Way',houseNumber:150,x:h.station.x,z:h.station.z,w:27,d:21,h:4.4,color:'#9ba8a3',door:Object.freeze({x:h.station.x,z:h.station.z+11.65}),countyTown:true,solid:true,authored:true,serviceLot:true,countyService:'sheriff'}),Object.freeze({id:h.depotId,townId:h.id,name:h.depotName,district:h.name,county:h.county,biome:'county-town',kind:'civic',businessType:null,specialId:h.depotId,address:'155 Civic Way, '+h.name,street:'Civic Way',houseNumber:155,x:h.depot.x,z:h.depot.z,w:26,d:20,h:5.7,color:'#b6a394',door:Object.freeze({x:h.depot.x,z:h.depot.z+11.15}),countyTown:true,solid:true,authored:true,serviceLot:true,countyService:'emergency'})]);
export const TOWN_LOTS=Object.freeze([...ordinaryLots,...civicLots]);
export const nearestServiceHub=(p,county)=>SERVICE_HUBS.filter(h=>!county||h.county===county).sort((a,b)=>Math.hypot(a.station.x-p.x,a.station.z-p.z)-Math.hypot(b.station.x-p.x,b.station.z-p.z))[0]||null;
export const townAt=(x,z,margin=0)=>TOWNS.find(t=>x>=t.bounds.minX-margin&&x<=t.bounds.maxX+margin&&z>=t.bounds.minZ-margin&&z<=t.bounds.maxZ+margin)||null;
export const townLotAt=(x,z,margin=0)=>TOWN_LOTS.find(b=>Math.abs(x-b.x)<=b.w/2+margin&&Math.abs(z-b.z)<=b.d/2+margin)||null;
export function townPadDistance(x,z){let d=Infinity;for(const t of TOWNS){const b=t.bounds;d=Math.min(d,Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0)))}return d;}
// Local streets branch from an existing connected intersection, 44 m north.
export const TOWN_STREETS=Object.freeze(TOWNS.flatMap(t=>[[[t.x,t.z],[t.x,t.z-44]],[[t.x-(serviceTowns.has(t.id)?96:55),t.z-44],[t.x,t.z-44],[t.x+(serviceTowns.has(t.id)?96:55),t.z-44]]]).concat([[[-429,-1420],[-374,-1420]]]));
export const COUNTY_MAP_COLORS=Object.freeze({maverick:'#75bdce',verdant:'#8bd595',ashen:'#ffc47c'});
