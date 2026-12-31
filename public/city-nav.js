// Saved pins and an active stop queue are separate. Walking, auto-drive, Cabby and No Step
// all use the same navigation state. Reaching a pin never erases its saved destination.
import {G,PLACES,say,save} from './city3d.js?v=319';
const me=()=>(G.ride?G.ride.g:G.car?G.car.g:G.hero).position;
const near=(a,b,r=9)=>Math.hypot(a.x-b.x,a.z-b.z)<r;
const valid=w=>w&&Number.isFinite(w.x)&&Number.isFinite(w.z);
const nameFor=(x,z,name='Waypoint')=>name==='Waypoint'?`Pin · ${Math.round(x)}, ${Math.round(z)}`:String(name||'Waypoint').slice(0,100);
function ways(){if(!Array.isArray(G.s.ways))G.s.ways=valid(G.s.way)?[{...G.s.way,name:nameFor(G.s.way.x,G.s.way.z,G.s.way.name)}]:[];return G.s.ways}
function saved(){if(!Array.isArray(G.s.savedWaypoints))G.s.savedWaypoints=ways().filter(valid).map(w=>({...w,name:nameFor(w.x,w.z,w.name)}));return G.s.savedWaypoints}
let manualVersion=0;function sync(){const w=ways();G.s.way=w[0]?{...w[0]}:null;manualVersion++;last=null;refresh();save()}
function allowed(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return false;if(G.isOutside&&!G.isOutside(x,z)){say('Select a point within a playable county.',1.5);return false}return true}
function pin(x,z,name='Waypoint'){if(!allowed(x,z))return null;const all=saved();let w=all.find(q=>near(q,{x,z}));if(!w){w={x,z,name:nameFor(x,z,name)};all.push(w);if(all.length>40)all.shift()}else if(name&&name!=='Waypoint')w.name=nameFor(x,z,name);return w}
// A distinct tracked mission destination is never mixed into the user's saved
// pin queue. An explicit manual route overrides automatic mission guidance.
function missionTarget(){const pin=G.s.missionPin;if(valid(pin)&&pin.id&&(!Number.isFinite(pin.expiresAt)||pin.expiresAt>=(G.s.clock||0)))return {...pin,mission:true};const tracked=G.side?.missionTarget?.();if(valid(tracked))return{...tracked,mission:true,id:String(tracked.missionId||tracked.id||'side')};const side=G.side?.blips?.()[0];if(valid(side))return{x:side.x,z:side.z,name:side.t||'Side mission',mission:true,id:'side:'+String(side.t||'objective')};const story=G.jobs?.story,available=story?.availableMarker?.();if(available&&!G.campaign?.state()?.active&&(story.live??-1)<0&&(story.selected??-1)<0)return {...available,mission:true,available:true};if(G.onlineMode||story&&(story.live??-1)<0&&(story.selected??-1)<0&&!G.campaign?.state()?.active&&!G.journal?.active&&!G.season?.active)return null;const o=G.objective||{},p=o.at&&PLACES[o.at];if(p&&valid(p.door))return{x:p.door.x,z:p.door.z,name:o.text||p.name,mission:true,id:'main:'+o.at};return valid(o)?{x:o.x,z:o.z,name:o.text||'Mission location',mission:true,id:'main:'+String(o.text||'objective')}:null}
function target(){const w=ways()[0];if(valid(w))return{x:w.x,z:w.z,name:w.name||'Waypoint',way:true};if(G.s.settings?.autoMissionNav===false)return null;const m=missionTarget();return m?.available?null:m}
function setMission(to,{id=to?.id,expiresAt=to?.expiresAt}={}){if(!valid(to)||!id||!allowed(to.x,to.z))return false;G.s.missionPin={x:to.x,z:to.z,name:nameFor(to.x,to.z,to.name||'Mission destination'),id:String(id).slice(0,100),...(Number.isFinite(expiresAt)?{expiresAt}:{})};last=null;refresh();save();return true}
function clearMission(id){if(!G.s.missionPin||id&&G.s.missionPin.id!==id)return false;delete G.s.missionPin;last=null;refresh();save();return true}
function route(a,b){return [[a.x,a.z],...(G.traffic?.route(a,b,{finishOffRoad:!G.car&&!G.ride})||[]).map(p=>[p.x,p.z])]}
let path=[],goal=null,last=null,lastGoal=null;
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
function activate(to,{replaceCurrent=false,remember=false}={}){if(!valid(to)||!allowed(to.x,to.z))return false;const w=ways(),i=w.findIndex(q=>near(q,to,2));const p=i>=0?w.splice(i,1)[0]:remember?pin(to.x,to.z,to.name):{x:to.x,z:to.z,name:nameFor(to.x,to.z,to.name)};if(replaceCurrent&&i!==0&&w.length)w.shift();w.unshift({...p});w.splice(8);sync();return true}
function reach(to=ways()[0]){if(!valid(to))return false;const w=ways(),i=w.findIndex(q=>near(q,to,2));if(i<0)return false;w.splice(i,1);sync();say('Waypoint reached.',1.5);return true}
function remove(index){const w=ways();if(index<0||index>=w.length)return false;w.splice(index,1);sync();return true}
G.nav={refresh,setMission,clearMission,get manualVersion(){return manualVersion},get target(){return target()},get missionTarget(){return missionTarget()},get path(){return path},get list(){return ways()},get saved(){return saved()},activate,reach,remove,
 savePoint(x,z,name){const w=pin(x,z,name);if(w)save();return w},
 forget(index){const all=saved();if(index<0||index>=all.length)return false;all.splice(index,1);save();return true},
 set(x,z,name='Waypoint'){if(!allowed(x,z))return false;const w=ways(),i=w.findIndex(q=>near(q,{x,z}));if(i>=0){remove(i);say('Active waypoint removed; saved pin kept.',1.5);return true}const p=pin(x,z,name);if(!p)return false;if(G.ride||(G.car&&G.rideApp?.trip?.c===G.car)){activate(p,{replaceCurrent:true})}else{w.push({...p});if(w.length>8)w.shift();sync()}say(p.name+' · stop '+w.length+' set.',1.5);return true},
 clear({preserveMission=false}={}){saved();G.s.ways=[];G.s.way=null;if(!preserveMission)G.manual=false;sync()}};
const walkPath=(step,f)=>{for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z);for(let s=0;s<d;s+=step)f(x+(u-x)*s/d,z+(v-z)*s/d)}};
G.drawRoute=pt=>{if(!goal)return;walkPath(5,(x,z)=>pt(x,z,'#c04bff',1.6));ways().forEach((w,i)=>pt(w.x,w.z,i?'#c04bff':'#ff3b3b',i?3.5:4.5));if(!goal.way)pt(goal.x,goal.z,'#ffd23b',4.5)};
G.drawMapRoute=(g,X)=>{if(!goal)return;g.strokeStyle=goal.mission?'#ffd23b':'#c04bff';g.lineWidth=4;g.beginPath();path.forEach(([x,z],i)=>i?g.lineTo(X(x),X(z)):g.moveTo(X(x),X(z)));g.stroke();ways().forEach((w,i)=>{g.fillStyle=i?'#c04bff':'#ff3b3b';g.beginPath();g.arc(X(w.x),X(w.z),6,0,7);g.fill()});if(goal.mission){g.fillStyle='#ffd23b';g.beginPath();g.arc(X(goal.x),X(goal.z),7,0,7);g.fill()}};
G.hooks.push(()=>{if(!G.playing)return;const p=me(),w=ways();saved();if(!G.phoneOpen&&!G.rideApp?.trip?.follow&&w[0]&&Math.hypot(w[0].x-p.x,w[0].z-p.z)<5)reach(w[0]);refresh()});
