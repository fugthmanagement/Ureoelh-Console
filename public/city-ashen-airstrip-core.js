// Original fictional general aviation site; not a commercial passenger airport.
export const ASHEN_AIRSTRIP=Object.freeze({id:'airstrip-ashen',county:'ashen',name:'Ashen County Airstrip',kind:'airport',commercial:false,x:-760,z:-1082,elevation:0,grade:56,
 terminal:Object.freeze({x:-760,z:-1082,w:18,d:16,door:Object.freeze({x:-760,z:-1073})}),
 pad:Object.freeze({minX:-910,maxX:-735,minZ:-1210,maxZ:-1000}),
 runway:Object.freeze({axis:'ns',x:-875,z:-1105,minZ:-1180,maxZ:-1030,width:15,length:150}),
 access:Object.freeze({x:-760,z:-1060}),office:Object.freeze({x:-760,z:-1073}),hangar:Object.freeze({x:-775,z:-1146,w:24,d:24}),
 apron:Object.freeze({x:-824,z:-1102,w:60,d:80}),stands:Object.freeze([{x:-825,z:-1080,y:0},{x:-800,z:-1105,y:0}].map(Object.freeze))
});
export const AIRSTRIP_ROAD=Object.freeze([[-550,-1060],[-735,-1060],[-760,-1060]]);
// A simple fictional scenic aircraft loop, driven by the persistent game clock.
// No procedures, piloting controls or real-airport rules are represented.
const keyframes=[
 [0,-825,-1080,.03,'parked'],[.24,-825,-1080,.03,'taxi'],[.29,-847,-1050,.03,'taxi'],[.34,-875,-1030,.03,'takeoff'],
 [.44,-875,-1180,.03,'takeoff'],[.49,-875,-1220,38,'airborne'],[.58,-940,-1260,56,'airborne'],[.66,-969,-1180,52,'airborne'],[.72,-933,-1020,45,'airborne'],
 [.79,-875,-1000,25,'approach'],[.86,-875,-1030,.03,'landing'],[.92,-875,-1156,.03,'taxi'],[.955,-847,-1144,.03,'taxi'],[1,-825,-1080,.03,'taxi']
];
export const AIRSTRIP_CYCLE=50;
export function airstripPose(clock){
 const phase=((Number(clock)||0)%AIRSTRIP_CYCLE+AIRSTRIP_CYCLE)%AIRSTRIP_CYCLE/AIRSTRIP_CYCLE;
 let i=0;while(i<keyframes.length-2&&phase>=keyframes[i+1][0])i++;const a=keyframes[i],b=keyframes[i+1],t=Math.max(0,Math.min(1,(phase-a[0])/(b[0]-a[0]))),dx=b[1]-a[1],dz=b[2]-a[2],stage=a[4];
 return {phase,stage,x:a[1]+dx*t,z:a[2]+dz*t,y:a[3]+(b[3]-a[3])*t,yaw:Math.hypot(dx,dz)<.1?-Math.PI*.8:Math.atan2(dx,dz),moving:stage!=='parked'};
}
