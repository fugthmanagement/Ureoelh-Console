// Small fictional-world patrol planner. No live suspect coordinates enter this module.
export const PATROL_LIMIT=2;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a,ux,uz,t,offset)=>({x:a.x+ux*t-uz*offset,z:a.z+uz*t+ux*offset,y:0});
export function curbPlan(p,heading,road,clear){
 if(!road?.a||!road?.b||!road.q)return null;const len=gap(road.a,road.b);if(len<27)return null;
 let ux=(road.b.x-road.a.x)/len,uz=(road.b.z-road.a.z)/len,a=road.a;const dot=ux*Math.sin(heading)+uz*Math.cos(heading);
 if(Math.abs(dot)<.75)return null;if(dot<0){ux=-ux;uz=-uz;a=road.b}
 const at=(road.q.x-a.x)*ux+(road.q.z-a.z)*uz;
 for(const ahead of [10,15,20]){const t=at+ahead;if(t<11||t>len-11)continue;
  const roadEntry=point(a,ux,uz,t-4,2.3),stop=point(a,ux,uz,t,5.15),side=point(a,ux,uz,t,7.5),path=[point(a,ux,uz,t-7,7.5),point(a,ux,uz,t+7,7.5),side];
  if(clear({roadEntry,stop,side,path,yaw:Math.atan2(ux,uz)}))return {roadEntry,stop,side,path,yaw:Math.atan2(ux,uz)};
 }return null
}
export function canSchedule(active,cooldown,distance){return active<PATROL_LIMIT&&cooldown<=0&&distance>=10&&distance<=110}
