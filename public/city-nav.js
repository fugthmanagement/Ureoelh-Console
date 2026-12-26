// One navigation manager: every mission, phone destination and map tap ends up here. Routes follow the streets.
import * as T from './vendor/three.module.js';
import {G,PLACES,say} from './city3d.js?v=13';
const road=v=>Math.max(-4,Math.min(3,Math.round((v-22)/44)))*44+22,me=()=>(G.car?G.car.g:G.hero).position;
function target(){const o=G.objective||{},p=o.at&&PLACES[o.at];if(p)return{x:p.door.x,z:p.door.z,name:o.text||p.name};if(o.x!==undefined)return{x:o.x,z:o.z,name:o.text};const w=G.s?.way;return w?{x:w.x,z:w.z,name:'Waypoint'}:null}
function route(a,b){const ax=road(a.x),bz=road(b.z);return [[a.x,a.z],[ax,a.z],[ax,bz],[b.x,bz],[b.x,b.z]]}
let path=[],goal=null;
G.nav={get target(){return goal},get path(){return path},set(x,z,name='Waypoint'){G.manual=true;G.objective={text:name,x,z};G.s.way={x,z};say('GPS: '+name,2)},clear(){G.manual=false;G.objective={text:'Free roam'};G.s.way=null}};
const walkPath=(step,f)=>{for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z);for(let s=0;s<d;s+=step)f(x+(u-x)*s/d,z+(v-z)*s/d)}};
G.drawRoute=pt=>{if(!goal)return;if(G.s.phone)walkPath(5,(x,z)=>pt(x,z,'#c04bff',1.6));pt(goal.x,goal.z,'#ff3b3b',4.5)};
G.drawMapRoute=(g,X)=>{if(!goal||!G.s.phone)return;g.strokeStyle='#c04bff';g.lineWidth=4;g.beginPath();path.forEach(([x,z],i)=>i?g.lineTo(X(x),X(z)):g.moveTo(X(x),X(z)));g.stroke()};
const beam=new T.Mesh(new T.CylinderGeometry(.6,.6,60,10,1,true),new T.MeshBasicMaterial({color:'#c04bff',transparent:true,opacity:.35,depthWrite:false}));G.scene.add(beam);
const arrows=[...Array(12)].map(()=>{const m=new T.Mesh(new T.ConeGeometry(.45,1,3),new T.MeshBasicMaterial({color:'#c04bff',transparent:true,opacity:.75}));m.visible=false;G.scene.add(m);return m});
const hud=document.createElement('div');hud.style.cssText='position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:4;background:#000a;color:#e9c8ff;font:800 12px system-ui;padding:5px 10px;border-radius:12px;pointer-events:none;white-space:nowrap';hud.hidden=true;document.body.append(hud);
G.hooks.push(()=>{if(!G.playing)return;goal=target();const p=me();if(goal&&Math.hypot(goal.x-p.x,goal.z-p.z)<4&&G.s.way&&!G.objective.at){G.s.way=null;if(goal.name==='Waypoint'){G.nav.clear();goal=null}}
 path=goal?route(p,goal):[];const on=!!goal&&!!G.s.phone;beam.visible=!!goal;if(goal)beam.position.set(goal.x,30,goal.z);let n=0,dist=0;for(let i=1;i<path.length;i++)dist+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
 if(on){let skip=1;walkPath(7,(x,z)=>{if(skip-->0||n>=arrows.length)return;const a=arrows[n++];a.position.set(x,.25,z);a.visible=true});for(let i=0;i<n;i++){const a=arrows[i],next=arrows[i+1]?.position||goal;a.rotation.set(Math.PI/2,0,-Math.atan2(next.x-a.position.x,next.z-a.position.z))}}
 for(let i=n;i<arrows.length;i++)arrows[i].visible=false;hud.hidden=!goal;if(goal)hud.textContent=`📍 ${String(goal.name||'').slice(0,28)} · ${Math.round(dist)}m${G.s.phone?'':' (GPS needs a smartphone)'}`});
