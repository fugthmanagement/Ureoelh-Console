/* Player autoplay director: contracts first, nearby raids second, optional cultivation focus. */
(function(root){
 'use strict';
 const C=()=>root.MurimCore,dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.z||0)-(b.z||0));
 function init(s){s.autoPlay=Object.assign({enabled:false,focus:'balanced',stuck:0,missionRun:0,mode:'idle',lastTarget:null},s.autoPlay||{});return s.autoPlay}
 function choose(s,mission){
  if(mission&&C()?.living(mission)&&!mission.infernalPrisoned)return {target:mission,mode:'mission'};
  const foe=s.npcs.filter(n=>C()?.living(n)&&n.arrived&&!n.infernalPrisoned&&(n.hostile||n.genesis?.goal==='Fight player'||n.genesis?.threat>0)).sort((a,b)=>dist(s,a)-dist(s,b))[0];
  return foe?{target:foe,mode:'defend / raid'}:null;
 }
 function tick(s,dt,ctx={}){
  const q=init(s);if(!q.enabled)return null;
  const mission=ctx.mission||null,chosen=choose(s,mission);
  if(q.focus==='cultivation'&&s.meditate){q.missionRun=(q.missionRun||0)+dt;if(q.missionRun<60)return{move:{x:0,y:0},mode:'cultivating'};q.missionRun=0;s.meditate=false}
  if(!chosen){
   if(q.focus==='cultivation'){s.meditate=true;q.mode='cultivating';return{move:{x:0,y:0},mode:q.mode}}
   q.mode='scouting';return{move:{x:Math.sin((s.time||0)*.2)*.18,y:Math.cos((s.time||0)*.2)*.18},mode:q.mode};
  }
  const target=chosen.target,d=dist(s,target),waypoint=root.MurimSolid?.waypoint?.(s,target)||target,dx=waypoint.x-s.x,dz=waypoint.z-s.z,yaw=ctx.yaw||0;
  q.mode=chosen.mode;q.lastTarget=target.id;
  if(d<3.2){q.stuck=0;return{move:{x:0,y:0},attackTarget:target,mode:q.mode}}
  q.stuck=(q.stuck||0)+dt;
  let wx=dx/Math.max(.01,d),wz=dz/Math.max(.01,d);
  if(q.stuck>1.4){const side=(Math.floor(q.stuck/1.4)%2?1:-1);const ox=wx,oz=wz;wx=ox*.72-oz*.69*side;wz=oz*.72+ox*.69*side;if(q.stuck>5.6){root.MurimSolid?.repath?.(s);q.stuck=0}}
  const lx=wx*Math.cos(yaw)-wz*Math.sin(yaw),ly=wx*Math.sin(yaw)+wz*Math.cos(yaw);
  return{move:{x:lx,y:ly},attackTarget:null,mode:q.mode};
 }
 root.MurimAutoplay={init,tick,choose};
})(window);
