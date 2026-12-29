// One navigation manager: every mission, phone destination and map tap ends up here. Routes follow the streets.
import {G,PLACES,say} from './city3d.js?v=23';
const me=()=>(G.ride?G.ride.g:G.car?G.car.g:G.hero).position;
const ways=()=>G.s.ways||=[];
function target(){const w=ways()[0];if(w)return{x:w.x,z:w.z,name:w.name||'Waypoint',way:true};const side=G.side?.blips?.()[0];if(side)return{x:side.x,z:side.z,name:side.t||'Side mission',side:true};const o=G.objective||{},p=o.at&&PLACES[o.at];if(p)return{x:p.door.x,z:p.door.z,name:o.text||p.name};return o.x!==undefined?{x:o.x,z:o.z,name:o.text}:null}
function route(a,b){return [[a.x,a.z],...(G.traffic?.route(a,b,{finishOffRoad:!G.car&&!G.ride})||[]).map(p=>[p.x,p.z])]}
let path=[],goal=null,last=null,lastGoal=null;
// Reuse the actual lane path during auto-drive instead of solving a duplicate
// graph search several times a second. Walking preview is replanned at turns/
// meaningful movement, while its starting point follows the player each frame.
const refresh=()=>{
 goal=target();const p=me(),k=goal?`${goal.x},${goal.z}`:'',trip=G.rideApp?.trip;
 if(!goal||p.x>=500){path=[];last=null;lastGoal=k;return}
 if(trip?.follow&&trip.goal&&Math.hypot(trip.goal.x-goal.x,trip.goal.z-goal.z)<.1&&Array.isArray(trip.pts)){
  path=[[p.x,p.z],...trip.pts.map(q=>[q.x,q.z])];last=null;lastGoal=k;return;
 }
 if(k===lastGoal&&last&&Math.hypot(last.x-p.x,last.z-p.z)<6&&path.length){
  path[0]=[p.x,p.z];while(path.length>2&&Math.hypot(path[1][0]-p.x,path[1][1]-p.z)<2.5)path.splice(1,1);return;
 }
 lastGoal=k;last={x:p.x,z:p.z};path=route(p,goal);
};
G.nav={refresh,get target(){return goal},get path(){return path},get list(){return ways()},
 set(x,z,name='Waypoint'){if(!Number.isFinite(x)||!Number.isFinite(z))return;const b=G.bounds;if(b&&(x<b.minX-6||x>b.maxX+6||z<b.minZ-6||z>b.maxZ+6))return say('Select a point within the city.',1.5);const w=ways(),i=w.findIndex(q=>Math.hypot(q.x-x,q.z-z)<9);if(i>=0){w.splice(i,1);say('Waypoint removed.',1.5)}else{if(G.ride||(G.car&&G.rideApp?.trip?.c===G.car))w.length=0;w.push({x,z,name:String(name).slice(0,100)});if(w.length>8)w.shift();say(name+' '+w.length+' set.',1.5)}G.s.way=w[0]?{x:w[0].x,z:w[0].z}:null;last=null;refresh()},
 clear(){G.s.ways=[];G.s.way=null;G.manual=false;last=null;refresh()}};
const walkPath=(step,f)=>{for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z);for(let s=0;s<d;s+=step)f(x+(u-x)*s/d,z+(v-z)*s/d)}};
G.drawRoute=pt=>{if(!goal)return;walkPath(5,(x,z)=>pt(x,z,'#c04bff',1.6));ways().forEach((w,i)=>pt(w.x,w.z,i?'#c04bff':'#ff3b3b',i?3.5:4.5));if(!goal.way)pt(goal.x,goal.z,'#ffd23b',4.5)};
G.drawMapRoute=(g,X)=>{if(!goal)return;g.strokeStyle='#c04bff';g.lineWidth=4;g.beginPath();path.forEach(([x,z],i)=>i?g.lineTo(X(x),X(z)):g.moveTo(X(x),X(z)));g.stroke();ways().forEach((w,i)=>{g.fillStyle=i?'#c04bff':'#ff3b3b';g.beginPath();g.arc(X(w.x),X(w.z),6,0,7);g.fill()})};
G.hooks.push(()=>{if(!G.playing)return;const p=me(),w=ways();if(!G.rideApp?.trip?.follow&&w[0]&&Math.hypot(w[0].x-p.x,w[0].z-p.z)<5){w.shift();G.s.way=w[0]?{x:w[0].x,z:w[0].z}:null;say('Waypoint reached.',1.5)}refresh()});
