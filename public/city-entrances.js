// Stable cardinal entrance placement, tested against actual city collision and grid.
export const DIRECTIONS=[{name:'south',nx:0,nz:1,yaw:0},{name:'north',nx:0,nz:-1,yaw:Math.PI},{name:'east',nx:1,nz:0,yaw:Math.PI/2},{name:'west',nx:-1,nz:0,yaw:-Math.PI/2}];
export function transform(x,z,yaw){const c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw));return{x:x*c+z*s,z:z*c-x*s}}
export function at(b,x,z,yaw=b.entry?.heading||0){const q=transform(x,z,yaw);return{x:b.x+q.x,z:b.z+q.z}}
export function chooseEntrance(b,roads,blocked,water=()=>false,allowRotate=true){
 const candidates=[];for(const v of DIRECTIONS){if(!allowRotate&&v.yaw!==0)continue;const edge=v.nx?b.w/2:b.d/2,x=b.x+edge*v.nx,z=b.z+edge*v.nz,door={x:x+1.15*v.nx,z:z+1.15*v.nz};const lanes=v.nx?roads?.xs:roads?.zs;
 const axis=v.nx?'x':'z',direction=v.nx||v.nz,dist=(lanes||[]).map(t=>(t-door[axis])*direction).filter(d=>d>=0).sort((a,b)=>a-b)[0]??Infinity;
 const clear=(px,pz)=>!blocked(px,pz,.48)&&!water(px,pz);if(!clear(door.x,door.z))continue;
 let reach=0;const target=Math.min(26,Math.max(2,dist-4));for(let a=.8;a<=target;a+=.8){if(!clear(door.x+a*v.nx,door.z+a*v.nz))break;reach=a}
 const street=Number.isFinite(dist)&&reach>=target-.85&&dist<30;const score=(street?100:0)+Math.min(reach,26)-Math.min(dist,40)*.35+(v.yaw===0?.05:0);
 candidates.push({x,z,door,width:Math.max(1.65,Math.min(2.6,(v.nx?b.d:b.w)*.22)),heading:v.yaw,normal:{x:v.nx,z:v.nz},side:v.name,street,score});
 }
 return candidates.sort((a,b)=>b.score-a.score)[0]||{x:b.x,z:b.z+b.d/2,door:b.door||{x:b.x,z:b.z+b.d/2+1.15},heading:0,normal:{x:0,z:1},width:Math.max(1.65,Math.min(2.6,b.w*.22)),side:'south',street:false};
}
const STYLES={convenience:['Corner store','▣','#69d795'],liquor:['Liquor store','◇','#edb05a'],grocery:['Groceries','▤','#65b967'],gun:['Equipment store','⚑','#d9927f'],electronics:['Electronics','▣','#55d5ee'],clothing:['Clothing','♢','#e695d7'],bank:['Bank','$','#e3d277'],restaurant:['Restaurant','♨','#ffb14e'],cafe:['Coffee','☕','#c69470'],pharmacy:['Pharmacy','✚','#65d8c4'],clinic:['Health','✚','#e98585'],repair:['Auto service','⚙','#d1b7ee'],fuel:['Fuel','▨','#d8c17d'],pawn:['Pawn shop','◇','#bb91db'],bookstore:['Books','▤','#9eabd6'],hardware:['Hardware','⚙','#c0a28c'],salon:['Salon','✂','#f2a4c1'],gym:['Fitness','◆','#c2caeb'],gallery:['Gallery','▧','#b09bd3'],hotel:['Hotel','▣','#b4bfe4'],beach:['Beach','☀','#d9c17b'],pet:['Pet shop','●','#7cc7a1'],office:['Office','▦','#a6c6d8'],market:['Market','▣','#a8d395'],apartment:['Apartment','▥','#a7bfcc'],house:['Home','⌂','#a7bfcc'],court:['Court','§','#e4cd9d'],hospital:['Hospital','✚','#e98585'],place:['Place','●','#aad0e0']};
export function styleFor(r={}){const type=r.businessType||r.kind||'',id=r.brandId||r.placeId||r.id||'',name=(r.name||'').toLowerCase();let key=type;
 if(id==='fuel'||/gas station|fuel station|\bfuel\b/.test(name))key='fuel';else if(type==='guns'||id==='guns'||id==='ammo'||/ammo & supply|gun shop|firearm store/.test(name))key='gun';else if(/liquor|spirits|wine shop/.test(name)||type==='liquor')key='liquor';else if(id==='corner'||id==='store'||/corner store|convenience/.test(name)||type==='convenience')key='convenience';else if(type==='store'||type==='business')key='market';else if(type==='courthouse')key='court';if(!STYLES[key])key='place';const [label,icon,color]=STYLES[key];return{key,label,icon,color}}
