// Original virtual character interaction, expressed solely in game coordinates.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function turnCharacter(yaw,from,target,dt){const desired=Math.atan2(target.x-from.x,target.z-from.z),delta=angle(desired,yaw),limit=Math.max(0,Math.min(.1,dt))*4.2;const next=yaw+Math.max(-limit,Math.min(limit,delta));return {yaw:next,aligned:Math.abs(angle(desired,next))<.27}}
export function actionBeat(state,aligned,dt,{moving=false,random=Math.random}={}){state.age=aligned?Math.min(1,(state.age||0)+dt):0;state.cool=Math.max(0,(state.cool||0)-dt);if(!aligned||state.age<.46||state.cool>0)return {fire:false,hit:false};state.cool=1.6+random()*.8;return {fire:true,hit:random()<(moving?.25:.5)}}
export function adjacentSpot(origin,solid,clear,{radius=3.7,near=null}={}){
 if(!origin||!solid||!clear)return null;const y=origin.y||0,valid=[];
 for(const r of [.65,1.15,1.7,2.25,2.8,3.35])for(let i=0;i<12;i++){const a=i*Math.PI/6,q={x:origin.x+Math.cos(a)*r,y,z:origin.z+Math.sin(a)*r};if(dist(origin,q)>radius||near&&dist(near,q)>1.8||!clear(q))continue;
  let touch=false;for(let k=0;k<8;k++){const b=k*Math.PI/4;if(solid(q.x+Math.cos(b)*.78,q.z+Math.sin(b)*.78,y)){touch=true;break}}if(!touch)continue;
  const n=Math.ceil(dist(origin,q)/.3);let safe=true;for(let j=1;j<=n;j++){const f=j/n;if(!clear({x:origin.x+f*(q.x-origin.x),y,z:origin.z+f*(q.z-origin.z)})){safe=false;break}}if(safe)valid.push(q)
 }
 return valid.sort((a,b)=>dist(origin,a)-dist(origin,b))[0]||null;
}
export function approachInput(origin,spot,manual=false){if(manual||!spot)return null;const d=dist(origin,spot);if(d<.28)return {arrived:true,dx:0,dz:0,amount:0,speedScale:0};return {dx:(spot.x-origin.x)/d,dz:(spot.z-origin.z)/d,amount:Math.min(1,d/.65),speedScale:.78}}
