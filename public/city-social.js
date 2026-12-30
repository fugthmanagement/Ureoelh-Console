// The phone sees real, local game simulation; it never invents a remote crime
// scene, position or photograph. Historical cards keep their recorded location.
import * as T from './vendor/three.module.js';
import {G,save} from './city3d.js?v=309';
import {DISTRICT_CENTERS} from './city-population.js?v=309';
import {LIMITS,account,actorId,publicPhotos,socialState,trim,addPhoto,deletePhoto,addPost,sharePhoto,generateCaption,generateComments,reactLike,follow,comment,eventKind,hash,authorPhotos,recentAuthors,distinctRecentCaption} from './city-social-core.js?v=309';
const at=()=>Number(G.s.clock)||0,dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),hero=()=>(G.car?.g||G.ride?.g||G.hero).position;
const record=id=>id==='player'?'player':G.population?.records?.[id],profile=id=>account(record(id));
const isLive=n=>Number.isInteger(n?.rid)&&n.g?.parent===G.scene&&n.g.visible&&G.population?.active.get(n.rid)===n.g&&!n.dead&&!n.down&&!n.vehicle&&!n.homeLifeHidden;
const live=id=>G.people?.find(n=>n.rid===id&&isLive(n));
const walkables=()=>(G.people||[]).filter(n=>isLive(n)&&n.record?.role==='civilian'&&!n.cop&&!n.officer);
function area(p){if(!valid(p))return 'Maverick City';if(p.x>500)return 'Indoor location';let best=null,d=Infinity;for(const [name,xy] of Object.entries(DISTRICT_CENTERS)){const k=Math.hypot(p.x-xy[0],p.z-xy[1]);if(k<d){best=name;d=k}}return best||'Maverick City'}
function publicPlace(p){return valid(p)&&p.x<500&&Math.abs(p.y||0)<3&&!G.rain?.sheltered?.(p)}
function observed(n){return n?.g?.parent===G.scene&&n.g.visible!==false&&!n.homeLifeHidden&&valid(n.g.position)&&G.population.active.get(n.rid)===n.g}
const sameFloor=(a,b)=>Math.abs((a.y||0)-(b.y||0))<2.2;
function visibleTo(n,p,r=32){const q=n.g.position;return observed(n)&&sameFloor(q,p)&&dist(q,p)<=r&&G.los?.(q,p)!==false}
function nearWitnesses(p,except=[]){if(!valid(p))return [];return walkables().filter(n=>!except.includes(n.rid)&&!n.angry&&!n.calling&&!n.encounterId&&!n.emergencyCase&&publicPlace(n.g.position)&&visibleTo(n,p)).sort((a,b)=>dist(a.g.position,p)-dist(b.g.position,p)||a.rid-b.rid).slice(0,7)}
function commentAuthors(author,p){return nearWitnesses(p,[author]).map(n=>n.rid)}
const inFrame=p=>{if(!valid(p)||!G.camera)return false;G.camera.updateMatrixWorld(true);const a=new T.Vector3(p.x,(p.y||0)+1.2,p.z).project(G.camera);return a.z>-1&&a.z<1&&Math.abs(a.x)<.86&&Math.abs(a.y)<.86};
const sceneSeen=p=>publicPlace(p)&&dist(hero(),p)<28&&sameFloor(hero(),p)&&G.los?.(hero(),p)!==false&&inFrame(p);
function captureThumb(){
 const c=G.renderer?.domElement;if(!c?.width||!c?.height)return null;const renderer=G.renderer,old=renderer.getRenderTarget?.();try{renderer.setRenderTarget?.(null);renderer.render(G.scene,G.camera);
  const cv=document.createElement('canvas');for(const width of [320,260,200]){cv.width=Math.max(1,Math.min(width,c.width));cv.height=Math.max(1,Math.round(cv.width*c.height/c.width));cv.getContext('2d',{alpha:false}).drawImage(c,0,0,cv.width,cv.height);for(const quality of [.66,.48,.32]){const jpeg=cv.toDataURL('image/jpeg',quality);if(jpeg.length<=LIMITS.photoBytes&&jpeg.startsWith('data:image/jpeg;base64,'))return jpeg}}
 }catch{}finally{if(old)renderer.setRenderTarget(old)}return null
}
let lastAutoPhoto=-999,scope=null,watchClock=0,lastRoutine=-999,lastByAuthor=new Map(),lastByKind=new Map(),bound=false;
function worldScope(){if(scope===G.s)return;scope=G.s;lastByAuthor=new Map();lastByKind=new Map();lastAutoPhoto=-999;lastRoutine=-999;watchClock=0;const s=trim(G.s);if(!s.migratedFollows){for(const name of Array.isArray(G.s.follows)?G.s.follows:[]){const r=G.population?.records?.find(r=>r.name===name);if(r&&!s.follows.includes(r.id))s.follows.push(r.id)}s.migratedFollows=true;trim(G.s)}for(const photo of s.photos)if(photo.owner!=='player')lastAutoPhoto=Math.max(lastAutoPhoto,photo.at||0);for(const p of s.posts){if(!lastByAuthor.has(p.author))lastByAuthor.set(p.author,p.at);if(!lastByKind.has(p.kind))lastByKind.set(p.kind,p.at)}}
function eventPost(kind,key,p,author,participants=[],{media=false,publicShop=null}={}){
 worldScope();if(!G.playing||!valid(p)||!actorId(author)||!profile(author))return null;
 const n=author==='player'?null:live(author);if(!n&&author!=='player'||author!=='player'&&!visibleTo(n,p,46))return null;
 const cooldown={rain:75,traffic:22,conflict:12,police:18,pursuit:25,emergency:18,social:20,shopping:20,work:30,meetup:12,walk:90,errands:60}[kind]||15;if(at()-(lastByKind.get(kind)??-999)<cooldown)return null;const state=socialState(G.s),label=publicShop?.name||area(p),actualKey=String(key),caption=distinctRecentCaption(G.s,kind,label,actualKey);
 if(state.seen.includes(actualKey)||!caption)return null;if(state.posts.some(x=>x.kind===kind&&x.author===author&&x.place===label&&at()-x.at<120))return null;
 const ids=commentAuthors(author,p).filter(id=>profile(id)),previous=state.posts.slice(0,5).flatMap(p=>p.comments.map(c=>c.text));
 const post=addPost(G.s,{key:actualKey,author,kind,place:label,at:at(),caption,participants,comments:generateComments(kind,author,ids,actualKey,previous)});
 if(post){lastByAuthor.set(author,at());lastByKind.set(kind,at())}
 // A fictional resident can share a public scene image only when every
 // participating actor's account opts in, is physically present, and the
 // actual player's rendered view contains the witnessed moment. Otherwise
 // the post remains a truthful text/event card (including police/fight news).
 if(post&&media&&at()-lastAutoPhoto>85&&!document.hidden&&!G.phoneOpen&&author!=='player'&&publicPhotos(record(author))&&participants.every(id=>publicPhotos(record(id)))&&sceneSeen(p)&&inFrame(n.g.position)){
  const stateScope=G.s;lastAutoPhoto=at();requestAnimationFrame(()=>{if(G.s!==stateScope||!socialState(G.s).posts.includes(post)||G.phoneOpen||document.hidden||!sceneSeen(p)||!live(author)||!inFrame(live(author).g.position)||!participants.every(id=>live(id)&&inFrame(live(id).g.position)))return;const img=captureThumb();if(!img)return;const photo=addPhoto(G.s,{img,owner:author,place:label,at:post.at,source:'Observed public scene'});if(photo&&socialState(G.s).posts.includes(post))post.photo=photo.id;trim(G.s)});
 }
 return post
}
function pairEvent(e,kind,key,{media=false}={}){
 const ids=(e.actors||[]).filter(id=>Number.isInteger(id)&&live(id));if(!ids.length)return;
 const a=live(ids[0]),p={x:a.g.position.x,y:a.g.position.y,z:a.g.position.z};if(!publicPlace(p))return;
 if(kind==='social'){const person=ids.map(live).find(n=>n&&observed(n));if(person)return eventPost(kind,key,p,person.rid,ids,{media})}
 const witness=nearWitnesses(p,ids)[0];if(witness)return eventPost(kind,key,p,witness.rid,ids)
}
function reported(kind,key,p,ids=[]){
 if(!publicPlace(p))return;const n=nearWitnesses(p,ids)[0];if(!n)return;
 return eventPost(kind,key,p,n.rid,ids)
}
function rememberEvent(type,e={}){
 if(!G.playing)return;worldScope();const stamp=Math.floor(at()/18),id=e.actorId,who=Number.isInteger(id)?live(id):null,position=valid(e.position)?{x:e.position.x,y:e.position.y||0,z:e.position.z}:who?{x:who.g.position.x,y:who.g.position.y,z:who.g.position.z}:null;
 if(type==='npc-encounter'&&e.kind==='conflict'&&['fight','hit'].includes(e.state))return pairEvent(e,'conflict','fight:'+e.id);
 if(type==='resident-interaction'&&e.kind==='conversation'&&e.outcome==='completed')return pairEvent(e,'social','chat:'+(e.actors||[]).join('-')+':'+stamp,{media:true});
 if(type==='assault'){const attacker=e.attacker?.rid;return reported('conflict','assault:'+attacker+':'+stamp,position,[attacker,'player'].filter(actorId))}
 if(type==='traffic-incident'&&e.kind==='collision')return reported('traffic','traffic:'+(e.eventId||e.vehicleId+':'+stamp),position,[e.driverId,e.otherId].filter(actorId));
 if(type==='law-mission'){
  if(e.state==='arrived')return reported('police','law:'+e.missionId+':arrived',position,[id].filter(actorId));
  if(e.state==='travel'&&e.reason==='target-moved'){const q=position;if(valid(q))return reported('pursuit','law:'+e.missionId+':moving',q,[id].filter(actorId))}
 }
 if(type==='emergency-call'&&['arrived','scene','treating','completed','resolved'].includes(e.state||e.phase)){return reported('emergency','emergency:'+(e.missionId||e.id||e.caseId||stamp)+':'+(e.state||e.phase),position,[id].filter(actorId))}
 if(type==='shopping'&&e.businessId&&who&&observed(who)){const branch=G.businessDirectory?.byId?.get(e.businessId),room=branch?.placeId?G.cityLandmarks?.roomById?.(branch.placeId):G.buildingInteriors?.rooms?.get(branch?.id),q=who.g.position;if(branch&&room?.g?.visible&&Math.abs(q.x-room.x)<room.w&&Math.abs(q.z-room.z)<room.d)return eventPost('shopping','shop:'+id+':'+(e.taskId||stamp),q,id,[],{publicShop:branch})}
 if(!who||!observed(who)||!publicPlace(who.g.position))return;
 if(type==='rain-touch'&&at()-(lastByAuthor.get(id)??-999)>65)return eventPost('rain','rain:'+id+':'+Math.floor(at()/120),who.g.position,id);
 if(type==='resident-work')return eventPost('work','work:'+id+':'+(e.taskId||stamp),who.g.position,id);
 if(type==='shopping')return eventPost('shopping','shop:'+id+':'+(e.taskId||stamp),who.g.position,id);
 if(type==='resident-meetup')return eventPost('meetup','meetup:'+e.meetupId,who.g.position,id,[id,e.visitorId].filter(actorId),{media:true});
}
function bind(){if(bound||!G.events?.on)return;bound=true;for(const type of ['npc-encounter','resident-interaction','assault','traffic-incident','law-mission','emergency-call','rain-touch','resident-work','shopping','resident-meetup'])G.events.on(type,e=>{try{rememberEvent(type,e)}catch(err){console.debug('City social observation skipped',err?.message||err)}})}
function observeRoutine(){
 worldScope();if(!G.playing||at()-lastRoutine<60)return null;
 // Real movement or a live travelling task only; idle residents are never
 // presented as walking. Refreshing the UI is read-only, not a post producer.
 lastRoutine=at();const p=hero(),people=walkables().filter(n=>!n.angry&&!n.calling&&!n.encounterId&&!n.squat&&!n.emergencyCase&&!n.activityOverride&&n.g.h7?.moving&&publicPlace(n.g.position)&&dist(n.g.position,p)<70&&at()-(lastByAuthor.get(n.rid)??-999)>180);
 people.sort((a,b)=>(lastByAuthor.get(a.rid)??-999)-(lastByAuthor.get(b.rid)??-999)||((hash(at()+'|'+a.rid)%999)-(hash(at()+'|'+b.rid)%999)));
 for(const n of people){const task=G.residentAI?.getTask(n.rid),kind=n.rainExposure?'rain':task?.phase==='travel'&&['work','errands'].includes(task.kind)?task.kind:'walk',key='routine:'+n.rid+':'+kind+':'+(task?.id||Math.floor(at()/480));if(socialState(G.s).seen.includes(key))continue;
  const post=eventPost(kind,key,n.g.position,n.rid,[],{media:true});if(post)return post
 }
 return null
}
function galleryPhoto(){
 worldScope();if(!G.playing||G.heroDown||G.cine)return null;const img=captureThumb();if(!img)return null;
 const reaction=G.reactions?.capturePhoto?.(),subject=reaction?G.population.records.find(r=>r.name===reaction.name):null,p=addPhoto(G.s,{img,owner:'player',place:area(hero()),at:at(),subjectId:subject?.id??null,attitude:reaction?.attitude||null,source:'Player camera'});if(p)save();return {photo:p,reaction}
}
function publish(id,caption){
 const p=sharePhoto(G.s,id,caption,generateComments('photo','player',commentAuthors('player',hero()),id));if(!p)return null;
 const state=socialState(G.s);for(const c of p.comments)if(c.author!=='player'&&!state.audience.includes(c.author))state.audience.push(c.author);trim(G.s);G.s.followers=Math.max(Number(G.s.followers)||0,state.audience.length);save();return p
}
if(document.readyState==='complete')bind();else window.addEventListener('load',bind,{once:true});
G.hooks.push(dt=>{if(!G.playing)return;worldScope();bind();if((watchClock-=dt)>0)return;watchClock=5;observeRoutine()});
G.social={get state(){worldScope();bind();return socialState(G.s)},account:profile,area,feed(tab='home'){const s=socialState(G.s);return s.posts.filter(p=>tab==='following'?s.follows.includes(p.author):tab==='activity'?eventKind(p.kind):true)},profile(id){const posts=socialState(G.s).posts.filter(p=>p.author===id),n=live(id);return{account:profile(id),posts,observation:n&&dist(n.g.position,hero())<100&&observed(n)&&G.los?.(hero(),n.g.position)!==false?{place:area(n.g.position),at:at(),live:true}:posts.length?{place:posts[0].place,at:posts[0].at,live:false}:null}},refresh(){worldScope();bind();return socialState(G.s).posts.length},recentAuthors:()=>recentAuthors(G.s),photosFor:id=>authorPhotos(G.s,id),capture:galleryPhoto,publish,removePhoto(id){if(!authorPhotos(G.s,'player').some(p=>p.id===id))return false;const ok=deletePhoto(G.s,id);if(ok)save();return ok},like(id){const result=reactLike(G.s,id);save();return result},follow(id){const result=follow(G.s,id);save();return result},comment(id,body){const ok=comment(G.s,id,body);if(ok)save();return ok},canShare(p){return p?.owner==='player'&&!p.shared&&(!p.attitude||p.attitude==='pose')&&(p.subjectId===null||p.attitude==='pose')},photo:id=>socialState(G.s).photos.find(p=>p.id===id)||null};
