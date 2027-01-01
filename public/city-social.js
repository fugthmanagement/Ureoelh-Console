// The phone sees real, local game simulation; it never invents a remote crime
// scene, position or photograph. Historical cards keep their recorded location.
import * as T from './vendor/three.module.js';
import {createSocialCamera} from './city-social-camera.js?v=322';
import {G,save} from './city3d.js?v=322';
import {DISTRICT_CENTERS} from './city-population.js?v=322';
import {LIMITS,account,actorId,publicPhotos,socialState,trim,addPhoto,deletePhoto,addPost,sharePhoto,generateCaption,generateComments,reactLike,follow,comment,eventKind,hash,authorPhotos,recentAuthors,distinctRecentCaption,socialPlace,createClip,appendClipFrame,findClip} from './city-social-core.js?v=322';
const at=()=>Number(G.s.clock)||0,dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),hero=()=>(G.car?.g||G.ride?.g||G.hero).position;
const record=id=>id==='player'?'player':G.population?.records?.[id],profile=id=>account(record(id));
const isLive=n=>Number.isInteger(n?.rid)&&n.g?.parent===G.scene&&n.g.visible&&G.population?.active.get(n.rid)===n.g&&!n.dead&&!n.down&&!n.vehicle&&!n.homeLifeHidden;
const live=id=>G.people?.find(n=>n.rid===id&&isLive(n));
const walkables=()=>(G.people||[]).filter(n=>isLive(n)&&n.record?.role==='civilian'&&!n.cop&&!n.officer);
function area(p){const t=G.countyTerrain;return socialPlace(p,{county:valid(p)?t?.countyAt(p.x,p.z):null,island:t?.island,points:t?.points||[],districts:DISTRICT_CENTERS})}
function publicPlace(p){const ground=valid(p)?G.landHeight?.(p.x,p.z)||0:0;return valid(p)&&p.x<500&&(Math.abs((p.y||0)-ground)<3||G.isWater?.(p.x,p.z)&&Math.abs((p.y||0)-(G.waterSurface??-.72))<3)&&!G.rain?.sheltered?.(p)}
function observed(n){return n?.g?.parent===G.scene&&n.g.visible!==false&&!n.homeLifeHidden&&valid(n.g.position)&&G.population?.active?.get(n.rid)===n.g}
const sameFloor=(a,b)=>Math.abs((a.y||0)-(b.y||0))<2.2;
// Water depth is not an upper building storey. A harbor witness can see an
// actual deck above water if the intervening terrain/physical wall is clear.
function clearSight(a,b){if(G.los?.(a,b)!==false)return true;if(!G.isWater?.(a.x,a.z)&&!G.isWater?.(b.x,b.z))return false;const n=Math.ceil(dist(a,b)/1.0),ay=(a.y||0)+1.45,by=(b.y||0)+1.0;for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=ay+(by-ay)*t;if((G.landHeight?.(x,z)||0)>y-.15||G.isOutside?.(x,z)&&G.blocked(x,z,.08,y))return false}return true}

function visibleTo(n,p,r=32){const q=n.g.position;return observed(n)&&sameFloor(q,p)&&dist(q,p)<=r&&clearSight(q,p)}
function nearWitnesses(p,except=[]){if(!valid(p))return [];return walkables().filter(n=>!except.includes(n.rid)&&!n.angry&&!n.calling&&!n.encounterId&&!n.emergencyCase&&publicPlace(n.g.position)&&visibleTo(n,p)).sort((a,b)=>dist(a.g.position,p)-dist(b.g.position,p)||a.rid-b.rid).slice(0,7)}
function commentAuthors(author,p){return nearWitnesses(p,[author]).map(n=>n.rid)}
const optics=createSocialCamera(G),point=g=>{const p=g.getWorldPosition(new T.Vector3());return{x:p.x,y:p.y,z:p.z}},actors=id=>id==='player'?(G.hero?.parent?{g:G.hero,rid:'player',down:G.heroDown}:null):(G.people||[]).find(n=>n.rid===id&&n.g?.parent&&n.g.visible!==false&&!n.homeLifeHidden&&!n.emergencyCarried&&!n.dead)||((G.population?.active?.has(id))?{g:G.population.active.get(id),rid:id}:null);
const incidentPairs=new Map(),recordings=new Map();let photoStats={attempts:0,captured:0,last:'idle'};
function trueWitness(n,p,range=32){return !!n&&isLive(n)&&publicPlace(n.g.position)&&publicPlace(p)&&dist(n.g.position,p)<=range&&sameFloor(n.g.position,p)&&clearSight(n.g.position,p)&&dist(hero(),n.g.position)<65;}
function observedActors(n,ids,origin){const rows=[];for(const id of ids){const a=actors(id);if(!a?.g?.parent||a.g.visible===false&&id!=='player'||!G.population?.active?.has(id)&&id!=='player')continue;const p=point(a.g);if(!sameFloor(n.g.position,p)||dist(n.g.position,p)>35||dist(origin,p)>40||!clearSight(n.g.position,p))continue;rows.push({id,x:p.x-origin.x,z:p.z-origin.z,y:p.y-(origin.y||0),yaw:a.g.rotation.y,action:a.down?'down':a.encounterId||a.angry?'fighting':a.g.h7?.moving?'walking':'standing',p})}return rows}
function clipSample(job,t){const n=live(job.author);if(!trueWitness(n,job.origin,36))return false;const rows=observedActors(n,job.ids,job.origin);if(!rows.length)return false;const w=n.g.position;return appendClipFrame(G.s,job.clip,{t,witness:{x:w.x-job.origin.x,z:w.z-job.origin.z,y:w.y-job.origin.y},actors:rows.map(a=>({...a,action:t===0&&job.kind==='conflict'&&a.action!=='down'?'fighting':a.action}))})}
// Snapshot actual nearby visible geometry once, not current remote state during playback.
function replayScene(origin,rows){
 const rel=p=>({x:p.x-origin.x,y:(Number(p.y)||0)-origin.y,z:p.z-origin.z}),color=(v,d)=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v:d;
 const near=(G.buildings||[]).filter(b=>valid(b)&&dist(origin,b)<55).sort((a,b)=>dist(origin,a)-dist(origin,b)).slice(0,18);
 const buildings=near.map(b=>({...rel({x:b.x,z:b.z,y:G.landHeight?.(b.x,b.z)||0}),w:b.w,d:b.d,h:b.h,color:color(b.color,'#526878')}));
 const roads=[],edges=G.roadNetwork?.edges||[];for(const e of edges){const a=e.a??e[0],b=e.b??e[1];if(!valid(a)||!valid(b))continue;const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;if(!l)continue;const t=Math.max(0,Math.min(1,((origin.x-a.x)*dx+(origin.z-a.z)*dz)/l)),q={x:a.x+dx*t,z:a.z+dz*t};if(dist(origin,q)>48)continue;const span=55/Math.sqrt(l),end=k=>({x:a.x+dx*k,z:a.z+dz*k});let u=end(Math.max(0,t-span)),v=end(Math.min(1,t+span));roads.push({a:rel({...u,y:G.landHeight?.(u.x,u.z)||0}),b:rel({...v,y:G.landHeight?.(v.x,v.z)||0}),width:10});if(roads.length>=16)break}
 const vehicles=(G.cars||[]).filter(c=>c.g?.visible&&valid(c.g.position)&&dist(origin,c.g.position)<28).slice(0,8).map(c=>({...rel(c.g.position),yaw:c.g.rotation.y,color:color(c.color,'#586a79'),w:2,d:c.kind?.bike?2:4.4}));
 const looks={};for(const row of rows){const r=record(row.id),g=actors(row.id)?.g,name=profile(row.id)?.name;const h7=g?.h7;const getColor=(part,d)=>part?.material?.color?.getHexString?'#'+part.material.color.getHexString():d;looks[row.id]={name,shirt:getColor(h7?.body,color(r?.shirt,'#668b97')),skin:getColor(h7?.head,'#b38362'),hair:'#29272d'}}
 const hour=(16+at()/40)%24;return {v:1,biome:G.countyTerrain?.biomeAt?.(origin.x,origin.z)||'city',night:hour<6||hour>19,rain:!!G.rain?.active,buildings,roads,vehicles,looks};
}
function beginClip(post,n,ids,p){if(!ids.length||recordings.size>=3||!trueWitness(n,p))return;const origin={x:p.x,y:p.y||0,z:p.z},rows=observedActors(n,ids,origin);if(!rows.length)return;const c=createClip(G.s,{author:post.author,kind:post.kind,place:post.place,at:post.at,origin,scene:replayScene(origin,rows)});if(!c)return;const job={clip:c.id,author:n.rid,origin,ids:ids.slice(0,4),kind:post.kind,elapsed:0,next:.45};if(!clipSample(job,0))return;post.clip=c.id;recordings.set(c.id,job)}
function tickClips(dt){for(const [id,j] of recordings){j.elapsed+=Math.max(0,Math.min(.25,dt||0));if(j.elapsed>6||!findClip(G.s,id)){recordings.delete(id);continue}if(j.elapsed>=j.next){j.next+=.45;if(!clipSample(j,j.elapsed))recordings.delete(id)}}}
function witnessPhoto(post,n,p,ids,scenery=false){photoStats.attempts++;const fail=reason=>(photoStats.last=reason,false);if(!trueWitness(n,p,36)||document.hidden||G.cine||!publicPhotos(record(n.rid)))return fail('witness unavailable');const rows=observedActors(n,ids,p);if(ids.length&&rows.length!==ids.length)return fail('actor no longer visible');if(!optics.witnessView(n.g,p))return fail('camera viewpoint unavailable');if(rows.some(a=>!optics.inFrame(a.p)))return fail('actor outside witness frame');if(!optics.render({hide:n.g,showPlayer:ids.includes('player')}))return fail('scene unavailable');const img=optics.jpeg();if(!img)return fail('image quota');const photo=addPhoto(G.s,{img,owner:n.rid,place:post.place,at:post.at,source:scenery?'Landmark camera':'Witness camera'});if(!photo)return fail('gallery save failed');post.photo=photo.id;photoStats.captured++;photoStats.last='captured';trim(G.s);save();return true}

let lastAutoPhoto=-999,scope=null,watchClock=0,lastRoutine=-999,lastByAuthor=new Map(),lastByKind=new Map(),bound=false;
function worldScope(){if(scope===G.s)return;scope=G.s;lastByAuthor=new Map();lastByKind=new Map();incidentPairs.clear();recordings.clear();photoStats={attempts:0,captured:0,last:'idle'};lastAutoPhoto=-999;lastRoutine=-999;watchClock=0;const s=trim(G.s);if(!s.migratedFollows){for(const name of Array.isArray(G.s.follows)?G.s.follows:[]){const r=G.population?.records?.find(r=>r.name===name);if(r&&!s.follows.includes(r.id))s.follows.push(r.id)}s.migratedFollows=true;trim(G.s)}for(const photo of s.photos)if(photo.owner!=='player')lastAutoPhoto=Math.max(lastAutoPhoto,photo.at||0);for(const p of s.posts){if(!lastByAuthor.has(p.author))lastByAuthor.set(p.author,p.at);if(!lastByKind.has(p.kind))lastByKind.set(p.kind,p.at)}}
function eventPost(kind,key,p,author,participants=[],{media=false,publicShop=null,landmark=null}={}){
 worldScope();if(!G.playing||!valid(p)||!actorId(author)||!profile(author))return null;
 const n=author==='player'?null:live(author);if(!n&&author!=='player'||author!=='player'&&!visibleTo(n,p,46))return null;
 const cooldown={rain:75,traffic:12,conflict:4,police:12,pursuit:16,emergency:12,social:20,shopping:20,work:30,meetup:12,walk:90,errands:60,activity:10,scenery:30}[kind]||15;if(at()-(lastByKind.get(kind)??-999)<cooldown)return null;const state=socialState(G.s),label=publicShop?.name||landmark?.name||area(p),actualKey=String(key),caption=distinctRecentCaption(G.s,kind,label,actualKey);
 if(state.seen.includes(actualKey)||!caption)return null;if(state.posts.some(x=>x.kind===kind&&x.author===author&&x.place===label&&at()-x.at<(eventKind(kind)?12:120)))return null;
 const ids=commentAuthors(author,p).filter(id=>profile(id)),previous=state.posts.slice(0,5).flatMap(p=>p.comments.map(c=>c.text));
 const post=addPost(G.s,{key:actualKey,author,kind,place:label,at:at(),caption,participants,comments:generateComments(kind,author,ids,actualKey,previous)});
 if(post){lastByAuthor.set(author,at());lastByKind.set(kind,at())}
 // Actual witness eye photographs and bounded position clips only. In a
 // public incident, the fictional witness can document the scene; direct
 // portrait posts still respect the existing fictional subject consent rules.
 if(post&&eventKind(kind)&&n)beginClip(post,n,participants,p);
 if(post&&media&&at()-lastAutoPhoto>20&&n&&publicPhotos(record(author))&&!document.hidden){
  // Capture at the observed event tick, before the witness moves, flees or
  // is streamed away. The low-resolution offscreen pass is rate limited.
  if(eventKind(kind)||kind==='scenery'||participants.every(id=>id===author||publicPhotos(record(id)))){lastAutoPhoto=at();witnessPhoto(post,n,{x:p.x,y:p.y||0,z:p.z},participants.filter(id=>id!==author),kind==='scenery')}

 }
 return post
}
function pairKey(ids){return [...new Set(ids.filter(actorId))].sort((a,b)=>String(a).localeCompare(String(b))).join(':')}
function recentPair(ids,mark=false){const key=pairKey(ids),c=at();if(incidentPairs.has(key)&&c-incidentPairs.get(key)<16)return true;if(mark){incidentPairs.set(key,c);while(incidentPairs.size>36)incidentPairs.delete(incidentPairs.keys().next().value)}return false}
function pickWitness(p,ids){const nearby=nearWitnesses(p,ids);return nearby.find(n=>publicPhotos(record(n.rid)))||nearby[0]}
function pairEvent(e,kind,key,{media=false}={}){
 const ids=(e.actors||[]).filter(id=>actorId(id)&&actors(id)?.g?.parent);if(ids.length<2)return;
 const a=actors(ids[0]),p=point(a.g);if(!publicPlace(p))return;
 if(kind==='social'){const person=ids.map(live).find(n=>n&&observed(n));if(person)return eventPost(kind,key,p,person.rid,ids,{media})}
 if(kind==='conflict'&&recentPair(ids))return;
 const witness=pickWitness(p,ids);if(witness){const post=eventPost(kind,key,p,witness.rid,ids,{media:true});if(post&&kind==='conflict')recentPair(ids,true);return post}
}
function reported(kind,key,p,ids=[]){
 if(!publicPlace(p)||dist(hero(),p)>80)return;const n=pickWitness(p,ids);if(!n)return;
 return eventPost(kind,key,p,n.rid,ids,{media:true})
}
function rememberEvent(type,e={}){
 if(!G.playing)return;worldScope();const stamp=Math.floor(at()/18),id=e.actorId,who=Number.isInteger(id)?live(id):null,position=valid(e.position)?{x:e.position.x,y:e.position.y||0,z:e.position.z}:who?{x:who.g.position.x,y:who.g.position.y,z:who.g.position.z}:null;
 if(type==='npc-encounter'&&e.kind==='conflict'&&['fight','hit'].includes(e.state))return pairEvent(e,'conflict','fight:'+e.id);
 if(type==='resident-interaction'&&e.kind==='conversation'&&e.outcome==='completed')return pairEvent(e,'social','chat:'+(e.actors||[]).join('-')+':'+stamp,{media:true});
 if(type==='combat-hit'&&['player','npc'].includes(e.source)&&actorId(e.actorId)&&actorId(e.targetId)&&e.actorId!==e.targetId&&e.damage>0){const ids=[e.actorId,e.targetId];if(recentPair(ids))return;const post=reported('conflict','combat:'+pairKey(ids)+':'+stamp,position,ids);if(post)recentPair(ids,true);return post}
 if(type==='assault'){const attacker=e.attacker?.rid,ids=[attacker,'player'].filter(actorId);if(ids.length!==2||recentPair(ids))return;const post=reported('conflict','assault:'+attacker+':'+stamp,position,ids);if(post)recentPair(ids,true);return post}
 if(type==='world-activity'&&e.state==='nearby'&&e.scope==='local'){const ids=(e.actorIds||[]).filter(id=>actorId(id)&&actors(id)?.g?.parent);if(!ids.length)return;return reported('activity','activity:'+e.eventId,position,ids)}
 if(type==='traffic-incident'&&['collision','collision-cluster'].includes(e.kind))return reported('traffic','traffic:'+(e.eventId||e.vehicleId+':'+stamp),position,[e.driverId,e.otherId].filter(actorId));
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
function bind(){if(bound||!G.events?.on)return;bound=true;for(const type of ['npc-encounter','resident-interaction','combat-hit','world-activity','assault','traffic-incident','law-mission','emergency-call','rain-touch','resident-work','shopping','resident-meetup'])G.events.on(type,e=>{try{rememberEvent(type,e)}catch(err){console.debug('City social observation skipped',err?.message||err)}})}
function observeRoutine(){
 worldScope();if(!G.playing||at()-lastRoutine<60)return null;
 // Real movement or a live travelling task only; idle residents are never
 // presented as walking. Refreshing the UI is read-only, not a post producer.
 lastRoutine=at();const p=hero(),people=walkables().filter(n=>!n.angry&&!n.calling&&!n.encounterId&&!n.squat&&!n.emergencyCase&&!n.activityOverride&&n.g.h7?.moving&&publicPlace(n.g.position)&&dist(n.g.position,p)<70&&at()-(lastByAuthor.get(n.rid)??-999)>180);
 people.sort((a,b)=>(lastByAuthor.get(a.rid)??-999)-(lastByAuthor.get(b.rid)??-999)||((hash(at()+'|'+a.rid)%999)-(hash(at()+'|'+b.rid)%999)));
 for(const n of people){const task=G.residentAI?.getTask(n.rid),kind=n.rainExposure?'rain':task?.phase==='travel'&&['work','errands'].includes(task.kind)?task.kind:'walk',key='routine:'+n.rid+':'+kind+':'+(task?.id||Math.floor(at()/480));if(socialState(G.s).seen.includes(key))continue;
  const post=eventPost(kind,key,n.g.position,n.rid,[]);if(post)return post
 }
 return null
}
let photoSiteCache=[],photoSiteVersion='',playerPhotoOffer=null;
function photoSites(){const version=(G.landmarks?.length||0)+':'+(G.countyTerrain?.points?.length||0)+':'+(G.buildings?.length||0);if(version===photoSiteVersion)return photoSiteCache;photoSiteVersion=version;const map=new Map();for(const q of [...(G.landmarks||[]),...(G.countyTerrain?.points||[]),...(G.resort?.lots||[]),...(G.buildings||[]).filter(b=>b.station||b.project||b.countyTown&&b.kind==='apartment'||b.business?.businessType==='hotel').slice(0,55)]){if(!q?.name||!valid(q)||q.x>500)continue;const p=q.door||q,key=String(q.id||q.name).slice(0,95);if(!map.has(key))map.set(key,{id:key,name:q.name,x:p.x,z:p.z})}return photoSiteCache=[...map.values()]}
const siteGround=q=>({...q,y:G.landHeight?.(q.x,q.z)||0});
function opportunityFor(n,{player=false}={}){const p=player?hero():n?.g?.position;if(!valid(p)||!publicPlace(p)||!player&&(!isLive(n)||!publicPhotos(record(n.rid))||n.angry||n.calling||n.activityOverride||dist(hero(),p)>70))return null;if(!player){const m=G.population.memory(n.rid),day=Math.floor((at()+640)/960);if((m.lastSceneryAt??-999)+220>at()||(m.lastSceneryAttemptAt??-999)+100>at()||hash(day+':'+n.rid)%3!==0)return null}const near=photoSites().filter(q=>dist(p,q)<(player?28:42)).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,5);for(const row of near){const q=siteGround(row),axis=Math.atan2(p.x-q.x,p.z-q.z);for(const rad of [12,17,8])for(const angle of [axis,axis+.8,axis-.8,axis+1.6,axis-1.6]){const x=q.x+Math.sin(angle)*rad,z=q.z+Math.cos(angle)*rad,y=G.landHeight?.(x,z)||0,spot={x,y,z};if(!G.isOutside?.(x,z)||G.isWater?.(x,z)||G.blocked(x,z,.42,y)||!publicPlace(spot)||!clearSight(spot,q)||dist(spot,p)>37)continue;return{x,z,photoSiteId:q.id,photoLabel:q.name,photoX:q.x,photoY:q.y,photoZ:q.z}}}return null}
function captureOpportunity(n,target,taskId){if(!target?.photoSiteId||!isLive(n)||!publicPlace(n.g.position)||dist(hero(),n.g.position)>65||dist(n.g.position,target)>2.6)return false;const row=photoSites().find(q=>q.id===target.photoSiteId),site=row&&siteGround(row);if(!site||!trueWitness(n,site,36)||!optics.witnessView(n.g,site))return false;const key='scenery:'+n.rid+':'+taskId,caption=distinctRecentCaption(G.s,'scenery',site.name,key);if(!caption||socialState(G.s).seen.includes(key)||!optics.render({hide:n.g}))return false;const img=optics.jpeg();if(!img)return false;const photo=addPhoto(G.s,{img,owner:n.rid,place:site.name,at:at(),source:'Landmark camera'});if(!photo)return false;const post=addPost(G.s,{key,author:n.rid,kind:'scenery',place:site.name,caption,at:at(),photo:photo.id,comments:generateComments('scenery',n.rid,commentAuthors(n.rid,site),key)});if(!post)return false;G.population.memory(n.rid).lastSceneryAt=at();G.events?.emit?.('landmark-photo',{actorId:n.rid,taskId,siteId:site.id,photoId:photo.id,position:point(n.g)});save();return true}
function playerPreview(output,{yaw,pitch,fov}={}){if(!G.playing||G.heroDown||G.cine||!optics.playerView(yaw,pitch,fov))return false;return optics.render({hide:G.hero,output})}
function galleryPhoto(options={}){
 worldScope();if(!playerPreview(null,options))return null;const img=optics.jpeg();if(!img)return null;
 const reaction=G.reactions?.capturePhoto?.(optics.camera),subject=reaction?G.population.records.find(r=>r.name===reaction.name):null,p=addPhoto(G.s,{img,owner:'player',place:area(hero()),at:at(),subjectId:subject?.id??null,attitude:reaction?.attitude||null,source:'Player camera · first person'});if(p)save();return {photo:p,reaction}
}
function publish(id,caption){
 const p=sharePhoto(G.s,id,caption,generateComments('photo','player',commentAuthors('player',hero()),id));if(!p)return null;
 const state=socialState(G.s);for(const c of p.comments)if(c.author!=='player'&&!state.audience.includes(c.author))state.audience.push(c.author);trim(G.s);G.s.followers=Math.max(Number(G.s.followers)||0,state.audience.length);save();return p
}
if(document.readyState==='complete')bind();else window.addEventListener('load',bind,{once:true});
G.hooks.push(dt=>{if(!G.playing)return;worldScope();bind();tickClips(dt);if((watchClock-=dt)<=0){watchClock=2;observeRoutine();playerPhotoOffer=!G.car&&!G.ride&&!G.phoneOpen&&G.devices?.canUsePhone?.()?opportunityFor(null,{player:true}):null}const q=playerPhotoOffer;if(q&&!G.action&&!G.car&&!G.ride&&!G.phoneOpen&&dist(hero(),q)<4&&G.devices?.canUsePhone?.())G.action={label:'Take photo · '+q.photoLabel,run:()=>G.hustle?.camera?.({x:q.photoX,y:q.photoY,z:q.photoZ})}});
G.social={get state(){worldScope();bind();return socialState(G.s)},account:profile,area,feed(tab='home'){const s=socialState(G.s);return s.posts.filter(p=>tab==='following'?s.follows.includes(p.author):tab==='activity'?eventKind(p.kind):true)},profile(id){const posts=socialState(G.s).posts.filter(p=>p.author===id),n=live(id);return{account:profile(id),posts,observation:n&&dist(n.g.position,hero())<100&&observed(n)&&G.los?.(hero(),n.g.position)!==false?{place:area(n.g.position),at:at(),live:true}:posts.length?{place:posts[0].place,at:posts[0].at,live:false}:null}},refresh(){worldScope();bind();return socialState(G.s).posts.length},recentAuthors:()=>recentAuthors(G.s),photosFor:id=>authorPhotos(G.s,id),capture:galleryPhoto,preview:playerPreview,get photoDiagnostics(){return {...photoStats}},photoSites,opportunityFor,captureOpportunity,clip:id=>findClip(G.s,id),publish,removePhoto(id){if(!authorPhotos(G.s,'player').some(p=>p.id===id))return false;const ok=deletePhoto(G.s,id);if(ok)save();return ok},like(id){const result=reactLike(G.s,id);save();return result},follow(id){const result=follow(G.s,id);save();return result},comment(id,body){const ok=comment(G.s,id,body);if(ok)save();return ok},canShare(p){return p?.owner==='player'&&!p.shared&&(!p.attitude||p.attitude==='pose')&&(p.subjectId===null||p.attitude==='pose')},photo:id=>socialState(G.s).photos.find(p=>p.id===id)||null};
