// Local game facts, actual outcomes and original inspectable city mementos.
import * as T from './vendor/three.module.js';
import {G,PLACES,panel,save} from './city3d.js?v=324';
const A=window.UreoelhAchievements,ID='citybreakout',game=()=>G.s;
const entries=x=>Array.isArray(x)?x:Object.keys(x||{}),count=x=>entries(x).length,inside=id=>!!G.cityLandmarks?.insideLandmark?.(id);
const rentState=()=>{const s=game(),history=(s.storyArcHistory||[]).find(x=>x.n===1),live=s.storyArc?.n===1?s.storyArc:null;return {history,live}};
function facts(){if(!A||!G.started)return;const s=game(),{history,live}=rentState(),paid=Math.max(0,history?.rent||0,live?.rent||0),due=Number(history?.rentDue||G.authoredStory?.rentStatus?.()?.due||live?.rentDue)||(history?150:2500),sources=history?.rentSources,clean=paid>=due&&sources&&sources.wages>=due&&!(sources.questionable||sources.cheat||sources.unknown),payments=live?.rentPayments||[],garage=Array.isArray(s.garage)?s.garage:[];
 A.observe(ID,{mission:s.mission,apology:s.ks?.reply==='sorry'?1:0,groceries:s.ks?.help==='groceries'?1:0,deliveries:count(live?.delivered),storyEarned:Math.max(history?.earned||0,live?.earned||0),partialRent:paid>0&&paid<due||payments.some(p=>p.amount>0&&p.amount<due)?1:0,rentPaid:paid>=due?1:0,wageRent:clean?1:0,jobs:s.jobs,journal:count(s.log?.history),campaign:count(s.campaign?.done),contacts:count(s.contacts),phone:s.phone?1:0,bag:['backpack','duffel'].includes(s.bag)?1:0,garage:garage.length,outfits:count(s.bagOutfits)+garage.reduce((n,c)=>n+count(c.outfits),0),home:G.homeApartment?.contains?.()?1:0,pins:count(G.nav?.saved),roof:G.habitatFloors?.active?.roof?1:0,modUse:s.modUse?.first?1:0});
 const venue=G.cityLandmarks?.inside;if(venue)A.distinct(ID,'venues',String(venue));
 for(const id of s.cityDiscoveries||[])if(DEFS.some(q=>q.id===id))A.distinct(ID,'discoveries',id)
}
G.events?.on('ride-arrived',e=>{if(e.actorId==='player')A?.observe(ID,{rideArrivals:1})});
const oldMissionDone=G.missionDone;if(oldMissionDone)G.missionDone=(...a)=>{facts();return oldMissionDone(...a)};
const items=new Map(),defs=[
 {id:'family-photo',name:'Family photo',hint:'A small memento in the family apartment.',description:'A faded family photo from an earlier summer. Someone wrote “Still home” on the back.',color:'#e3cda8',where:()=>G.homeApartment?.contains?.()?G.homeApartment.point(-1.5,.8):null,allowed:()=>!!G.homeApartment?.contains?.()},
 {id:'terminal-postcard',name:'Gateway postcard',hint:'A travel memento in the terminal’s public arrivals space.',description:'A little postcard from a fictional faraway city. The message says: “No matter where you go, remember who got you there.”',color:'#7cc6d4',where:()=>inside('airport')&&G.airport?.room?G.cityLandmarks.pointIn(G.airport.room,-5,5):null,allowed:()=>inside('airport')},
 {id:'community-plaque',name:'Community Court plaque',hint:'Look near the Community Court sidewalk.',description:'A weathered blue plaque dedicated to the neighborhood volunteers who keep the court lights on. You notice three tiny painted stars at the bottom.',color:'#c99e68',where:()=>PLACES.court?.door?{x:PLACES.court.door.x+3,z:PLACES.court.door.z+2}:null,allowed:()=>!G.car&&!G.ride}
];
const DEFS=defs;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function safePoint(q,d){if(!q)return null;const options=[q];for(const r of [.55,1.1,1.7,2.4,3.1])for(let i=0;i<12;i++)options.push({x:q.x+Math.cos(i*Math.PI/6)*r,z:q.z+Math.sin(i*Math.PI/6)*r,y:q.y||0});
 return options.find(p=>!G.blocked(p.x,p.z,.38,p.y||0)&&!G.isWater?.(p.x,p.z)&&(!d.allowed||d.allowed())&&(d.id!=='family-photo'||G.homeApartment?.contains?.({position:p}))&&(d.id!=='terminal-postcard'||G.cityLandmarks?.insideLandmark?.('airport',{position:p})))||null}
function createMesh(d,p){
 const g=new T.Group();g.name='Maverick discovery · '+d.name;g.position.set(p.x,(p.y||0)+.72,p.z);
 const c=new T.Mesh(new T.BoxGeometry(.42,.30,.075),new T.MeshStandardMaterial({color:d.color,roughness:.65}));g.add(c);
 const plate=document.createElement('canvas');plate.width=192;plate.height=128;const ctx=plate.getContext('2d');ctx.fillStyle='#142630';ctx.fillRect(0,0,192,128);ctx.fillStyle=d.color;ctx.fillRect(9,9,174,110);ctx.fillStyle='#28444b';ctx.font='bold 25px system-ui';ctx.textAlign='center';ctx.fillText('MAVERICK',96,47);ctx.font='bold 18px system-ui';ctx.fillText(d.id==='family-photo'?'FAMILY':d.id==='terminal-postcard'?'GATEWAY':'COMMUNITY',96,82);ctx.fillText('✦ ✦ ✦',96,108);
 const tex=new T.CanvasTexture(plate);tex.colorSpace=T.SRGBColorSpace;const surface=new T.Mesh(new T.PlaneGeometry(.38,.26),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));surface.position.z=.042;g.add(surface);
 const stand=new T.Mesh(new T.BoxGeometry(.06,.72,.06),new T.MeshStandardMaterial({color:'#394a4b'}));stand.position.y=-.35;g.add(stand);
 g.userData.cityDiscovery=d.id;G.scene.add(g);return {g,tex}
}
function inspect(d,a){const item=items.get(d.id),p=item?.g.getWorldPosition(new T.Vector3());if(a!==G.hero||!p||dist(a.position,p)>1.9||!d.allowed()||G.cinematicActive?.())return false;
 const s=game(),found=s.cityDiscoveries??=[];const fresh=!found.includes(d.id);if(fresh){found.push(d.id);A?.distinct(ID,'discoveries',d.id);save()}
 panel(d.name,d.description+'\n\n'+(fresh?'Maverick memento discovered.':'Memento already discovered.'),[]);return true
}
function remove(id,item){G.cityFixtures?.unregisterObject?.('memento:'+id);item.g.removeFromParent();item.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});item.tex.dispose();items.delete(id)}
function discoveries(){if(!G.cityFixtures?.registerObject)return;for(const d of DEFS){const q=d.where(),old=items.get(d.id),near=q&&dist(G.hero.position,q)<45;
 if(!near){if(old)remove(d.id,old);continue}if(old)continue;const p=safePoint(q,d);if(!p)continue;const item=createMesh(d,p);const f=G.cityFixtures.registerObject({id:'memento:'+d.id,type:'discovery',mesh:item.g,actions:{inspect:{label:'Inspect '+d.name,duration:.18,canUse:a=>a===G.hero&&d.allowed(),run:a=>inspect(d,a)}}});if(f)items.set(d.id,{...item,record:f});else{item.g.removeFromParent();item.tex.dispose()}
}}
G.cityDiscoveries={list:()=>DEFS.map(d=>({id:d.id,name:d.name,hint:d.hint,found:game().cityDiscoveries?.includes(d.id)||false,position:items.get(d.id)?.g.position.toArray()||null})),get count(){return(game().cityDiscoveries||[]).length}};
let scan=0,last=null;G.hooks.push(dt=>{if(last!==game()){last=game();scan=0;for(const [id,item] of items)remove(id,item)}if((scan-=dt)>0)return;scan=.8;facts();discoveries()});
