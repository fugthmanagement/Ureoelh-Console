// Fictional game quest package, not a real logistics or concealment simulation.
// Uses public in-game POI markers, a timer, one-time inventory settlement and a
// scripted city event branch. Existing dispatch remains evidence-driven.
import * as T from './vendor/three.module.js';
import {G,PLACES,say,save,panel} from './city3d.js?v=315';
import {ledger,recordContact} from './city-hustle-book.js?v=315';
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),now=()=>Number(G.s.clock)||0;
const h=()=>ledger(G.s),hero=()=>G.hero.position,gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let marker=null,scope=null;
const locations=['store','diner','phone','clothes','court','hospital','cards','chop'];
function candidates(){return locations.map(key=>{const p=PLACES[key],d=p?.door;if(!finite(d))return null;for(const [dx,dz] of [[0,3],[2.3,2.3],[-2.3,2.3],[0,-3],[3,0],[-3,0]]){const x=d.x+dx,z=d.z+dz;if(!G.blocked(x,z,.55,0)&&!G.isWater?.(x,z))return{key,name:p.name+' · Story pickup',x,z}}return null}).filter(Boolean)}
function msg(q,kind,text){G.inbox?.receive?.({id:q.id+':'+kind,from:q.who,subject:kind==='ready'?'Story pickup ready':kind==='missed'?'Pickup cancelled':'Story pickup',text})}
function queue(who,goods,owed){const s=h();if(s.pendingPickup||!who)return false;const sites=candidates();if(!sites.length)return false;const next=sites[Math.floor(Math.random()*sites.length)],serial=(s.pickupSerial||0)+1;s.pickupSerial=serial;
 const q={id:'pickup-'+serial,who,goods:Math.max(0,Math.min(100,Number(goods)||0)),owed:Math.max(0,Number(owed)||0),...next,readyAt:now()+8+Math.random()*12,expiresAt:now()+180,branch:Math.random()<.22?'unexpected-event':'ordinary',state:'waiting'};
 s.pendingPickup=q;G.nav?.setMission(q,{id:q.id,expiresAt:q.expiresAt});msg(q,'accepted','Meet at '+q.name+'. The story package will be ready shortly; follow the mission marker.');save();return true}
function discardMarker(){if(marker){marker.removeFromParent();marker.traverse(m=>{m.geometry?.dispose?.();m.material?.dispose?.()});marker=null}}
function close(q,reason){const s=h();if(s.pendingPickup!==q)return false;discardMarker();G.nav?.clearMission(q.id);delete s.pendingPickup;if(reason!=='completed'){s.who=null;s.debt=0;s.left=0;msg(q,'missed','We missed the appointment. Let me know if you want to try another story mission.')}save();return true}
function collect(q){const s=h();if(s.pendingPickup!==q||q.state!=='ready'||now()>q.expiresAt||G.car||G.ride||gap(hero(),q)>3||G.heroDown)return false;
 // Settle precisely once; no stock or debt before actual collection.
 s.g=(Number(s.g)||0)+q.goods;s.debt=q.owed;s.left=900;s.who=q.who;recordContact(G.s,{name:q.who,role:'supplier',kind:'story collection',clock:now()});if(q.branch==='unexpected-event'){
  G.events?.emit?.('story-pickup-surprise',{missionId:q.id,position:{x:q.x,y:0,z:q.z}});G.dispatch?.onNpc?.({kind:'Reported disturbance at story location',actorId:null,position:{x:q.x,y:0,z:q.z},encounterId:'pickup-'+q.id});say('Unexpected activity nearby. The story moved to a new phase.',4)
 }else say('Story package collected.',3);
 msg(q,'completed','Collection complete. Check the Stash app for your fictional inventory.');return close(q,'completed')}
function makeMarker(q){discardMarker();const group=new T.Group();group.name='Story quest package';group.position.set(q.x,0,q.z);const crate=new T.Mesh(new T.BoxGeometry(.52,.36,.44),new T.MeshStandardMaterial({color:'#725d43',roughness:.8}));crate.position.y=.23;group.add(crate);const strip=new T.Mesh(new T.BoxGeometry(.11,.365,.445),new T.MeshStandardMaterial({color:'#bb994b'}));strip.position.y=.23;group.add(strip);G.scene.add(group);marker=group}
G.hooks.push(dt=>{G.pickupAction=null;if(scope!==G.s){scope=G.s;discardMarker()}const q=h().pendingPickup;if(!q||!G.playing){discardMarker();return}if(now()>q.expiresAt){close(q,'expired');return}if(!G.s.missionPin||G.s.missionPin.id!==q.id)G.nav?.setMission(q,{id:q.id,expiresAt:q.expiresAt});if(q.state==='waiting'&&now()>=q.readyAt){q.state='ready';msg(q,'ready','The game package is ready. Use the marker to collect.');save()}
 if(gap(hero(),q)<35&&q.state==='ready'){if(!marker)makeMarker(q)}else discardMarker();
 if(!G.car&&!G.ride&&!G.heroDown&&gap(hero(),q)<2.6){G.pickupAction=G.action={label:q.state==='ready'?'Collect story package':'Wait for story pickup',run:()=>{if(q.state==='ready')collect(q);else say('The story pickup will be ready shortly.')}}}
});
G.storyPickup={queue,collect,cancel(){const q=h().pendingPickup;return !!q&&close(q,'cancelled')},get pending(){return h().pendingPickup||null}};
