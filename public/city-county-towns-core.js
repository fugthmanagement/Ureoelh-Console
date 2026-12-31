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
// Four genuine residential streets, twelve lots per street and two corner homes, plus the two
// legacy apartment buildings. Expansion is asymmetric to respect water,
// the Verdant airfield and the existing civic yards.
const north=[-116,-144,-172,-200],south=[27,55,83,111];
const defaultCols=[-78,-65,-52,-39,-26,-13,13,26,39,52,65,78];
const patterns={
 'birch-crossing':{rows:north,streets:['Birch Grove','Fern Lane','Cedar Court','Hilltop Drive']},
 'mossvale':{rows:south,cols:[-67,-56,-45,-34,-23,-12,12,23,34,45,56,67],streets:['Moss Garden','Orchard Lane','Brookside Drive','Greenway Court']},
 'willow-ford':{rows:[-121,-151,-198,-226],cols:[-104,-91,-78,-65,-52,-39,-26,-13,13,26,39,52],streets:['Willow Grove','Canal Lane','Meadow Crescent','Riverbank Court']},
 'juniper-hollow':{rows:south,streets:['Juniper Ridge','Pine Hollow','Fir Street','Forest Crescent']},
 'ironmesa':{rows:north,streets:['Mesa Ridge','Copper Lane','Arroyo Court','Ironwood Drive']},
 'sunvault':{rows:north,streets:['Sunset Ridge','Saguaro Lane','Amber Court','Quartz Drive']},
 'dustwell':{rows:north,streets:['Dustwell Heights','Dune Lane','Joshua Court','Sundown Drive']},
 'redridge':{rows:south,streets:['Red Clay Ridge','Canyon Lane','Adobe Court','Ridgeview Drive']}
};
const rect=(minX,maxX,minZ,maxZ)=>Object.freeze({minX,maxX,minZ,maxZ});
export const TOWNS=Object.freeze(places.map(([id,name,county,x,z,street,color])=>{const p=patterns[id],cols=p.cols||defaultCols,rows=p.rows,extra=id==='willow-ford'?[78,91]:id==='mossvale'?[-95,95]:[-109,109],extraZ=z+rows.at(-1),core=rect(x-(serviceTowns.has(id)?98:60),x+(serviceTowns.has(id)?98:60),z-83,z+9),res=rect(x+Math.min(...cols)-15,x+Math.max(...cols)+15,z+Math.min(...rows)-22,z+Math.max(...rows)+9),connector=rect(x-8,x+8,Math.min(z,z+Math.min(...rows)),Math.max(z,z+Math.max(...rows))),pockets=extra.map(dx=>rect(x+dx-10,x+dx+10,extraZ-22,extraZ+7)),extraStreet=rect(x+Math.min(...cols,...extra)-12,x+Math.max(...cols,...extra)+12,extraZ-7,extraZ+7),zones=Object.freeze([core,res,connector,extraStreet,...pockets]);return Object.freeze({id,name,county,x,z,street,color,type:county==='ashen'?'desert-town':'rural-town',bounds:rect(Math.min(...zones.map(b=>b.minX)),Math.max(...zones.map(b=>b.maxX)),Math.min(...zones.map(b=>b.minZ)),Math.max(...zones.map(b=>b.maxZ))),zones,residentialBounds:res,streets:Object.freeze(p.streets.slice()),houseRows:Object.freeze(rows.slice()),houseColumns:Object.freeze(cols.slice()),extraColumns:Object.freeze(extra)})}));
const plans=[
 ['market','General Market','store',-43,-18,16,16,4.8],['repair','Auto & Truck Service','store',-20,-18,18,18,5.8],['cafe','Roadside Cafe','store',20,-18,16,16,4.7],['clinic','Community Clinic','store',43,-18,16,16,4.8],
 [null,'Courtyard Apartments','apartment',-43,-62,19,18,10.0],['hardware','Supply & Hardware','store',-20,-62,16,16,4.5],[null,'Terrace Apartments','apartment',20,-62,19,18,10.0],['grocery','Fresh Grocer','store',43,-62,17,16,4.6]
];
const colors={market:'#cab08f',repair:'#8b8c82',cafe:'#b18c65',clinic:'#cdd2c1',hardware:'#ad906d',grocery:'#adba8c',apartment:'#c0ac95'};
const ordinaryLots=TOWNS.flatMap(t=>plans.map(([businessType,label,kind,dx,dz,w,d,h],i)=>{const x=t.x+dx,z=t.z+dz;return Object.freeze({id:t.id+':lot:'+i,townId:t.id,name:t.name+' '+label,district:t.name,county:t.county,biome:'county-town',kind,businessType,address:(100+i*5)+' '+(dz< -44?'Residential '+t.street:t.street),street:dz< -44?'Residential '+t.street:t.street,houseNumber:100+i*5,x,z,w,d,h,color:colors[businessType||kind],door:Object.freeze({x,z:z+d/2+1.15}),countyTown:true,solid:true,authored:true,serviceLot:true})}));
export const SERVICE_HUBS=Object.freeze(TOWNS.filter(t=>serviceTowns.has(t.id)).map(t=>Object.freeze({id:t.id,county:t.county,name:t.name,stationId:t.id+':sheriff',depotId:t.id+':response',stationName:`${t.name} Sheriff's Station & County Holding`,depotName:t.name+' Emergency Services',station:Object.freeze({x:t.x-76,z:t.z-62}),depot:Object.freeze({x:t.x+76,z:t.z-62}),clinicId:t.id+':lot:3',clinic:Object.freeze({x:t.x+43,z:t.z-18+8+1.15}),sheriffBay:Object.freeze({x:t.x-80,z:t.z-47.5,yaw:Math.PI/2}),emsBay:Object.freeze({x:t.x+70,z:t.z-47.5,yaw:Math.PI/2}),fireBay:Object.freeze({x:t.x+83,z:t.z-47.5,yaw:Math.PI/2}),coronerBay:Object.freeze({x:t.x+91,z:t.z-40,yaw:Math.PI/2})})));
const civicLots=SERVICE_HUBS.flatMap(h=>[Object.freeze({id:h.stationId,townId:h.id,name:h.stationName,district:h.name,county:h.county,biome:'county-town',kind:'civic',businessType:null,specialId:h.stationId,address:'150 Civic Way, '+h.name,street:'Civic Way',houseNumber:150,x:h.station.x,z:h.station.z,w:27,d:21,h:4.4,color:'#9ba8a3',door:Object.freeze({x:h.station.x,z:h.station.z+11.65}),countyTown:true,solid:true,authored:true,serviceLot:true,countyService:'sheriff'}),Object.freeze({id:h.depotId,townId:h.id,name:h.depotName,district:h.name,county:h.county,biome:'county-town',kind:'civic',businessType:null,specialId:h.depotId,address:'155 Civic Way, '+h.name,street:'Civic Way',houseNumber:155,x:h.depot.x,z:h.depot.z,w:26,d:20,h:5.7,color:'#b6a394',door:Object.freeze({x:h.depot.x,z:h.depot.z+11.15}),countyTown:true,solid:true,authored:true,serviceLot:true,countyService:'emergency'})]);
const desertColors=['#c9ab83','#bf956d','#e0c39b','#aeb1aa','#b88467','#d7bea1'],greenColors=['#a4afa1','#c6c1a6','#b8a68e','#859b99','#d6c5a6','#ad9b8b'];
const homeNames=['Bungalow','Cottage','Ranch Home','Courtyard House','Terrace Home','Garden House'];
export const RESIDENTIAL_LOTS=Object.freeze(TOWNS.flatMap(t=>t.houseRows.flatMap((rz,r)=>(r===t.houseRows.length-1?[...t.houseColumns,...t.extraColumns]:t.houseColumns).map((dx,c)=>{const i=r*12+c,style=(i+t.name.length)%homeNames.length,x=t.x+dx,z=t.z+rz-13,w=(t.id==='mossvale'?8.7:9.9)+(i%3)*.25,d=10+(i%4)*.22,h=style===4?4.75:3.65+(i%3)*.24,houseNumber=200+c*4,street=t.streets[r],palette=t.county==='ashen'?desertColors:greenColors;return Object.freeze({id:t.id+':home:'+String(i).padStart(2,'0'),townId:t.id,name:houseNumber+' '+street+' · '+homeNames[style],district:t.name,county:t.county,biome:'county-town',kind:'house',businessType:null,address:houseNumber+' '+street+', '+t.name,street,houseNumber,x,z,w,d,h,color:palette[style],houseStyle:style,door:Object.freeze({x,z:z+d/2+1.15}),countyTown:true,countyResidential:true,solid:true,authored:true,serviceLot:true})}))));
export const TOWN_LOTS=Object.freeze([...ordinaryLots,...civicLots,...RESIDENTIAL_LOTS]);
export const nearestServiceHub=(p,county)=>SERVICE_HUBS.filter(h=>!county||h.county===county).sort((a,b)=>Math.hypot(a.station.x-p.x,a.station.z-p.z)-Math.hypot(b.station.x-p.x,b.station.z-p.z))[0]||null;
const inside=(b,x,z,m=0)=>x>=b.minX-m&&x<=b.maxX+m&&z>=b.minZ-m&&z<=b.maxZ+m;
export function townAt(x,z,margin=0){const exact=TOWNS.find(t=>t.zones.some(b=>inside(b,x,z)));if(exact||margin<=0)return exact||null;let best=null,dist=margin+1e-6;for(const t of TOWNS)for(const b of t.zones){const d=Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0));if(d<dist){best=t;dist=d}}return best}
const BUCKET=32,lotBuckets=new Map(),bucketKey=(x,z)=>x+','+z;
for(const b of TOWN_LOTS)for(let x=Math.floor((b.x-b.w/2)/BUCKET);x<=Math.floor((b.x+b.w/2)/BUCKET);x++)for(let z=Math.floor((b.z-b.d/2)/BUCKET);z<=Math.floor((b.z+b.d/2)/BUCKET);z++){const k=bucketKey(x,z);if(!lotBuckets.has(k))lotBuckets.set(k,[]);lotBuckets.get(k).push(b)}
export function townLotAt(x,z,margin=0){for(let i=Math.floor((x-margin)/BUCKET);i<=Math.floor((x+margin)/BUCKET);i++)for(let j=Math.floor((z-margin)/BUCKET);j<=Math.floor((z+margin)/BUCKET);j++)for(const b of lotBuckets.get(bucketKey(i,j))||[])if(Math.abs(x-b.x)<=b.w/2+margin&&Math.abs(z-b.z)<=b.d/2+margin)return b;return null}
export function townPadDistance(x,z){let d=Infinity;for(const t of TOWNS)for(const b of t.zones){d=Math.min(d,Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0)));if(d===0)return 0}return d}
// Original local roads are retained. Residential grids connect at the real
// old town center and each local street, with a few widened corner bends.
const oldStreets=TOWNS.flatMap(t=>[[[t.x,t.z],[t.x,t.z-44]],[[t.x-(serviceTowns.has(t.id)?96:55),t.z-44],[t.x,t.z-44],[t.x+(serviceTowns.has(t.id)?96:55),t.z-44]]]).concat([[[-429,-1420],[-374,-1420]]]);
const newStreets=TOWNS.flatMap(t=>{const zs=t.houseRows.map(z=>t.z+z).sort((a,b)=>a-b),left=t.x+Math.min(...t.houseColumns)-12,right=t.x+Math.max(...t.houseColumns)+12,extraZ=t.z+t.houseRows.at(-1),lines=zs.map(z=>[[z===extraZ?Math.min(left,t.x+Math.min(...t.extraColumns)-9):left,z],[t.x,z],[z===extraZ?Math.max(right,t.x+Math.max(...t.extraColumns)+9):right,z]]),main=[[t.x,Math.min(t.z,zs[0])],[t.x,Math.max(t.z,zs.at(-1))]],bend=t.id==='mossvale'||t.id==='willow-ford'?0:5;return [...lines,main,[[left,zs[0]],[left-bend,(zs[0]+zs[1])/2],[left,zs[1]],[left,zs[2]],[left,zs[3]]],[[right,zs[0]],[right,zs[1]],[right,zs[2]],[right+bend,(zs[2]+zs[3])/2],[right,zs[3]]]]});
export const TOWN_STREETS=Object.freeze([...oldStreets,...newStreets]);
export const COUNTY_MAP_COLORS=Object.freeze({maverick:'#75bdce',verdant:'#8bd595',ashen:'#ffc47c'});
