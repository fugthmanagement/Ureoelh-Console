/* Nearby disciple meditation rotation. A player cultivation session becomes a shared sect practice. */
(function(root){
 'use strict';
 const C=()=>root.MurimCore,dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.z||0)-(b.z||0));
 function init(s){return s.meditationCircle||(s.meditationCircle={version:1,nextRotate:0,active:[],rotations:0})}
 function eligible(s,n){return C()?.living(n)&&s.followers.includes(n.id)&&dist(s,n)<24&&!n.injury?.down&&!n.genesis?.threat&&!n.genesis?.target&&!n.commandedByPlayer&&!s.factionGathering?.tasks?.[n.id]&&!s.infernal?.gather?.[n.id]}
 function stop(s){const q=init(s);for(const n of s.npcs)if(n.meditating){n.meditating=false;if(n.genesis?.goal==='Meditating with the sect')n.genesis.goal='Following the sect leader'}q.active=[]}
 function tick(s,dt){
  if(!s||s.soul)return;const q=init(s);
  if(!s.meditate){if(q.active.length)stop(s);return}
  q.nextRotate-=dt;
  const nearby=s.npcs.filter(n=>eligible(s,n)).sort((a,b)=>dist(s,a)-dist(s,b));
  if(q.nextRotate>0&&q.active.some(id=>nearby.some(n=>n.id===id)))return;
  for(const n of s.npcs)if(n.meditating){n.meditating=false;if(n.genesis?.goal==='Meditating with the sect')n.genesis.goal='Following the sect leader'}
  q.active=[];const count=Math.max(1,Math.ceil(nearby.length/2)),offset=q.rotations%Math.max(1,nearby.length);
  for(let i=0;i<Math.min(count,nearby.length);i++){const n=nearby[(offset+i)%nearby.length];n.meditating=true;n.meditationSince=s.time||0;n.genesis=n.genesis||{};n.genesis.target=null;n.genesis.threat=0;n.genesis.walk=false;n.genesis.goal='Meditating with the sect';q.active.push(n.id)}
  q.rotations++;q.nextRotate=60+((s.seed||1)*17+q.rotations*31)%61;
 }
 root.MurimMeditation={init,tick,stop,eligible};
})(window);
