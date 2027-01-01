// Side hustles, hit-up calls, licks with a partner and cousin talks. The main mission and its waypoint are never touched here.
import {G,PLACES,person,walk,move,say,save,panel,question} from './city3d.js?v=323';
import {pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=323';
import {crewState,transitionCrew,setCrewMode,changeCrewDestination,updateCrew,canCommitCrew,commitCrew,canFinishCrew,settleCrew,reasonText,setCrewTone,setCrewCommand,CREW_LIMITS,point as crewPoint} from './city-crew-scenario.js?v=323';
const S=()=>G.s,list=()=>S().side||=[],me=()=>(G.car?.g||G.ride?.g||G.hero).position,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const el=(css,text,tag='div')=>{const e=document.createElement(tag);e.style.cssText=css;if(text!=null)e.textContent=text;return e};
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const tracked=()=>list().find(h=>h.id===S().sideTrack);
/* ---- incoming calls: a card at the side, the game keeps going ---- */
const ring=el('position:fixed;right:8px;top:64px;width:min(250px,60vw);z-index:9;background:#10172cf2;border:1px solid #39e8ff;border-radius:16px;color:#fff;padding:10px;font:600 13px system-ui');
ring.hidden=true;ring.id='sideRing';document.body.append(ring);
let ringing=null;
function offer(h){if(G.onlineMode&&!h.direct)return null;if(G.jobs?.story?.live===0&&G.s.ks&&G.s.ks.step!=='done')return;h={id:'h'+Date.now()+(Math.random()*999|0),left:300,pay:0,...h};if(list().length>=8)return;list().push({...h,status:'new'});const item=list().at(-1);ringing={item,left:20};
 ring.replaceChildren(el('font-weight:900','📱 '+h.from),el('margin:4px 0;opacity:.9',h.text));
 const row=el('display:flex;gap:6px');for(const [t,c,f] of [['I’m in','#1f8f4e',()=>accept(item)],['Later','#333c55',()=>{}],['Pass','#8f2c3a',()=>drop(item)]]){const b=el(`flex:1;padding:8px 4px;border:0;border-radius:10px;background:${c};color:#fff;font:800 12px system-ui`,t,'button');b.onclick=()=>{ringing=null;ring.hidden=true;f();save()};row.append(b)}ring.append(row);if(item.type==='lick'){const choose=el('width:100%;margin-top:6px;padding:8px;border:0;background:#35395b;color:white;border-radius:9px;font:700 12px system-ui','Choose another mission location','button');choose.onclick=()=>{ringing=null;ring.hidden=true;chooseDestination(item.actorId,{kind:item.kind,pay:item.pay,existing:item})};ring.append(choose)}ring.hidden=false;return item}
function activeCrew(){return list().find(x=>x.type==='lick'&&x.status==='on')}
function accept(h){if(!list().includes(h))return false;if(ringing?.item===h){ringing=null;ring.hidden=true}if(h.type==='lick'&&activeCrew()&&activeCrew()!==h){say('Finish or cancel your current crew scenario first.');return false}if(h.status==='on'){S().sideTrack=h.id;save();return true}h.status='on';S().sideTrack=h.id;if(h.type==='lick'){h.targetName??=h.title?.replace(/^Lick: /,'')||'Selected marker';h.left=CREW_LIMITS.mission;transitionCrew(h,'pickup');if(!crewPoint(h.target)||!crewPoint(h.meet)){cancelCrew(h,'restore');return false}const n=resolvePartner(h.actorId,h.from,false);if(n){h.meet=crewPoint(n.g.position);crewState(h).partnerPosition=h.meet}h.x=h.meet.x;h.z=h.meet.z;say(`${h.from}: “Meet me first. We agreed on ${h.targetName}.”`,4)}else say('Added to your side hustles.',4);save();return true}
function removeOffer(h,{depart=true}={}){if(h.type==='callout')G.callouts?.cleanup(h);const i=list().indexOf(h);if(i>=0)list().splice(i,1);if(ringing?.item===h){ringing=null;ring.hidden=true}if(S().sideTrack===h.id)S().sideTrack=null;if(h.type==='lick')gone(h,{depart});save()}
function crewText(h,reason,subject,text){const id='crew:'+h.id+':'+reason;if(!G.inbox?.receive?.({id,from:h.from,subject,text}))say(h.from+': '+text,4)}
function crewReceipt(h,outcome,pay=0,observation=null){const before=S().cash||0;const result=settleCrew(S(),h,outcome,pay,observation);if(!result)return null;if(result.pay>0)G.campaign?.recordCash(result.pay,'questionable','crew-story',before);const m=Number.isInteger(h.actorId)&&G.population?.memory?.(h.actorId);if(m){const stats=m.crewMissions??={completed:0,cancelled:0};const key=outcome==='completed'?'completed':'cancelled';stats[key]=(Number(stats[key])||0)+1;stats.last={id:h.id,target:h.targetName,outcome,at:S().clock};G.population.remember(h.actorId,'crew-scenario-'+outcome,result.delta)}G.events?.emit?.('crew-scenario',{id:h.id,actorId:h.actorId,target:h.targetName,state:outcome,relationshipDelta:result.delta,pay:result.pay});return result}
function cancelCrew(h,reason='player'){if(!list().includes(h))return false;if(h.status!=='on'){removeOffer(h);return true}const result=crewReceipt(h,reason);if(!result){removeOffer(h);return false}const text=reasonText(h,reason);removeOffer(h,{depart:!['injured','unavailable','restore'].includes(reason)});crewText(h,'cancelled','Crew scenario cancelled',text);say(h.from+': “'+text+'”',5);return true}
function drop(h){if(!h)return;if(h.type==='online-group'&&G.onlineEncounters?.dropMarker(h))return true;if(h.type==='lick')return cancelCrew(h,'player');removeOffer(h)}
function done(h,pay,line){if(!list().includes(h)||h.status!=='on'||h.claimed)return;if(h.type==='lick'||h.type==='callout'&&!G.callouts?.canSettle(h))return;h.claimed=true;S().cash=(S().cash||0)+pay;S().rep=(S().rep||0)+1;if(h.type==='favor')G.recordFavor?.(h);removeOffer(h);say(line||`Side hustle done: +$${pay}`,5);save()}
function completeCrew(h,observation){if(!canFinishCrew(h,observation))return false;const cut=Math.ceil(h.pay*(h.kind==='Rider'?.6:.5)),receipt=crewReceipt(h,'completed',cut,observation);if(!receipt)return false;removeOffer(h);const text=`We finished the ${h.targetName} scenario together. Your agreed cut: $${receipt.pay}.`;crewText(h,'complete','Crew scenario complete',text);say(h.from+': “'+text+'”',5);return true}
function checkIn(h){question('Contract check-in',h.text+'\n\nYou made it to the right place. Confirm your check-in to collect the agreed payment.',[['Check in · collect $'+h.pay,()=>done(h,h.pay)],['Review details',()=>say(h.text,5)],['Cancel contract',()=>drop(h)]],{tag:'Side mission • Check in',dismissible:true})}
/* ---- the phone list ---- */
function open(){const h=activeCrew();panel('⏱ Side hustles',list().length?'Choose a recorded game mission. Your main objective keeps its own marker.':'Nothing on the table. You can plan a crew scenario with a resident.',[
 ['Plan a crew scenario',()=>chooseScenario()],
 ...(h?[['Talk to '+h.from+' about '+h.targetName,()=>partnerPanel(h)]]:[]),
 ...list().map(h=>[`${S().sideTrack===h.id?'▶ ':''}${h.from}: ${h.title} · $${h.pay} · ${h.stage==='away'?'FINISH SCENE':['journal','activity','delivery','contract','online-group'].includes(h.type)?'MARKER':clock(h.left)}`,()=>{if(h.status!=='on')accept(h);else{S().sideTrack=S().sideTrack===h.id?null:h.id;say(S().sideTrack?'Following '+h.title:'Stopped following.',2);save()}}]),
 ...(tracked()?[['✖ Drop the one I am following',()=>drop(tracked())]]:[])])}
(G.phoneApps||=[]).unshift(['⏱','Hustles','#ff9f0a',()=>{G.hustle?.close?.();open()}]);
/* ---- licks: your partner has to be with you, going in and getting out ---- */
const pals=new Map(),departing=new Map();
function seat(n,c){const pal=n.g;if(!c||c.kind?.bike&&G.ride===c)return false;if(pal.parent!==c.g)c.g.add(pal);n.vehicle=c;pal.visible=true;pal.position.set(c.kind?.bike?0:-.45,c.kind?.bike?.42:-.7,c.kind?.bike?-.72:-.9);pal.rotation.set(0,0,0);pal.legs.forEach(l=>l.rotation.x=-1.4);pal.arms.forEach(a=>a.rotation.x=-1.1);G.vehicleSeats?.fit?.(c,pal,c.partnerDriver===n?'driver':'rear',1);return true}
function unseat(n,c){const pal=n.g;if(!c)return;if(c.partnerDriver===n){c.partnerDriver=null;if(c.driver===pal){c.driver=null;c.driverRecord=null}c.parked=true;c.roll=c.v=0;G.rideApp?.stop(c)}
 G.vehicleSeats?.release?.(pal);if(pal.parent===c.g)G.scene.add(pal);const p=c.g.position,a=c.g.rotation.y;const q=safeMeet({x:p.x+Math.cos(a)*3,z:p.z-Math.sin(a)*3});pal.position.set(q.x,0,q.z);pal.rotation.set(0,a,0);pal.legs.forEach(l=>l.rotation.x=0);pal.arms.forEach(l=>l.rotation.x=0);n.vehicle=null;pal.visible=true;delete pal.userData.sideRoute}
function restoreResident(pal,n){const prior=pal.userData.sidePrior;if(!n.dead&&!n.emergencyCase&&!n.emergencyCarried){n.activityOverride=prior?.activity??null;n.squat=prior?.squat??false;pal.visible=prior?.visible??true;n.replanPending=true;}delete pal.userData.sideResident;delete pal.userData.sidePrior;delete pal.userData.sideRoute}
function gone(h,{depart=true}={}){const pal=pals.get(h.id);if(!pal)return;pals.delete(h.id);const n=pal.userData.sideResident;if(!n)return;const c=n.vehicle||((pal.parent!==G.scene&&pal.parent?.position)?[G.car,G.ride].find(v=>v?.g===pal.parent):null);if(n.dead||n.emergencyCase||n.emergencyCarried){restoreResident(pal,n);return}if(c){if(c.partnerDriver===n&&G.ride===c){unseat(n,c);G.leaveRide?.()}else unseat(n,c)}
 if(!depart){restoreResident(pal,n);return}const p=pal.position,roads=G.traffic?.net?.().nodes||[],nearby=roads.filter(q=>dist(q,p)>18&&dist(q,p)<45&&!G.isWater?.(q.x,q.z)&&!G.blocked(q.x,q.z,.7));const target=nearby.sort((a,b)=>dist(b,me())-dist(a,me()))[0]||safeMeet({x:p.x-15,z:p.z+15});n.activityOverride='mission-departure';n.squat=true;departing.set(pal,{n,target,left:15})}
function safeMeet(p){for(let r=0;r<=20;r+=2)for(let a=0;a<8;a++){const x=p.x+Math.cos(a*Math.PI/4)*r,z=p.z+Math.sin(a*Math.PI/4)*r;if(!G.blocked(x,z,.7)&&!G.isWater?.(x,z))return {x,z}}return p}
function seatedIn(pal,c){return c&&pal.parent===c.g}
function currentPartner(c){for(const h of list())if(h.type==='lick'&&h.status==='on'&&h.stage!=='pickup'){const pal=pals.get(h.id),n=pal?.userData.sideResident;if(n&&(seatedIn(pal,c)||dist(pal.position,c.g.position)<7))return {h,pal,n}}return null}
function partnerOptions(c){const p=currentPartner(c);if(!p||c.kind?.bike)return [];if(c===G.car)return [[`Let ${p.h.from} drive`,()=>{if(p.n.down)return say('Your partner cannot drive right now.');if(!seatedIn(p.pal,c))seat(p.n,c);G.rideApp?.stop(c);if(G.transferDriver?.(c,p.n)){say(`${p.h.from}: “I’ve got the wheel.”`,3);partnerRoute(p.h,c)}}]];if(c===G.ride&&c.partnerDriver===p.n)return [['Take the wheel back',()=>{G.rideApp?.stop(c);if(G.takeWheel?.(c))say('You are driving again.',3)}]];return []}
function partnerRoute(h,c){if(!c?.partnerDriver||G.ride!==c)return false;if(h.stage==='away'){const p=c.g.position,roads=G.traffic?.net?.().nodes||[],spots=roads.filter(q=>dist(q,p)>55&&dist(q,p)<150&&dist(q,h.target)>65&&!G.isWater?.(q.x,q.z));const q=spots[Math.floor(Math.random()*spots.length)];if(!q)return false;return !!G.rideApp?.drive(c,q,()=>{}, {kind:'partner'})}
 if(h.stage==='go')return !!G.rideApp?.drive(c,h.target,()=>say(`${h.from}: We reached the ${h.targetName} marker.`),{kind:'partner'});return false}

// Partner identity resolves against the persistent population. User-chosen
// contacts are never silently replaced; legacy spontaneous callers may offer
// an available real resident instead, always under that actual name.
const availablePartner=n=>!!(n?.g?.parent===G.scene&&n.g.visible&&Number.isInteger(n.rid)&&!n.generic&&!n.wrapped&&!n.down&&!n.dead&&!n.emergencyCase&&!n.cop&&!n.angry&&!n.calling&&!n.activityOverride&&!n.crew&&!n.vehicle&&!n.squat&&n.g.position.x<500&&Math.abs(n.g.position.y)<2.1&&!G.isWater?.(n.g.position.x,n.g.position.z));
function identity(from){if(Number.isInteger(from))return G.population?.records?.[from]||null;if(from&&typeof from==='object'&&Number.isInteger(from.rid))return G.population?.records?.[from.rid]||null;const stored=S().contactResidentIds?.[from];if(Number.isInteger(stored))return G.population?.records?.[stored]||null;return G.population?.records?.find(r=>r.name===from)||null}
function resolvePartner(from,legacyName=null,allowFallback=false){
 const r=identity(from)||identity(legacyName);if(r){const n=(G.residentAI?.active||G.people||[]).find(n=>n.rid===r.id)||G.residentAI?.ensureExact?.(r.id);return availablePartner(n)?n:null}
 if(!allowFallback)return null;return (G.residentAI?.active||G.people||[]).filter(availablePartner).sort((a,b)=>dist(a.g.position,me())-dist(b.g.position,me()))[0]||null
}
function normalizedMarker(p,name,id='marker'){const q=crewPoint(p);if(!q||q.x>=500||G.isWater?.(q.x,q.z))return null;const pos=safeMeet(q);if(G.blocked(pos.x,pos.z,.55)||G.isWater?.(pos.x,pos.z))return null;return{...pos,name:String(name||p.name||'Selected marker').slice(0,90),id:String(id).slice(0,90)}}
function destinations(){
 const all=[],add=(p,name,id)=>{const marker=normalizedMarker(p,name,id);if(marker&&!all.some(o=>dist(o,marker)<4))all.push(marker)};
 const pin=G.nav?.list?.[0];if(pin)add(pin,pin.name||'Current map waypoint','waypoint');
 for(const k of ['store','clothes','phone','diner','dice','cards','court','chop','park']){const p=PLACES[k];if(p?.door)add(p.door,p.name||k,'landmark:'+k)}
 // Additional public game-world business markers from the player's nearby area.
 const local=(G.businessDirectory?.locations||[]).filter(b=>b.door&&Number.isFinite(b.door.x+b.door.z)).sort((a,b)=>dist(a.door,me())-dist(b.door,me())).slice(0,8);
 for(const b of local)add(b.door,b.name||'Neighborhood marker','business:'+b.id);return all.slice(0,14)
}
function chooseDestination(from,{kind='Hustler',pay=180,existing=null}={}){
 const n=existing?.status==='on'?null:resolvePartner(from,null,false),name=existing?.from||n?.name;if(!name)return say('That contact is not available right now. Try an actual resident who can meet you.');
 const options=destinations();if(!options.length)return say('No available game mission markers right now.');
 panel('Choose a crew mission location',`${name} · Select the fictional scenario marker. You can call it off before confirming the scene.`,[
  ...options.map(d=>[d.name,()=>{if(existing){const changed=changeCrewDestination(existing,d);if(changed){existing.text=`Meet me first, then head to the ${existing.targetName} scenario marker.`;save();if(existing.status==='new')accept(existing);else{say(existing.from+': New marker: '+existing.targetName);partnerPanel(existing)}}else say('This scene cannot be changed now.');return}lick(n.rid,d,pay,kind,d.name,{strict:true,markerId:d.id})}]),
  ['Cancel selection',()=>{}]])
}
function chooseScenario(from=null,options={}){if(G.onlineMode){if(from!==null){const n=resolvePartner(from,null,false);if(n)return G.onlineEncounters?.talk(n)}return G.onlineEncounters?.guide()}
 if(activeCrew()){const h=activeCrew();return partnerPanel(h)}
 if(from!==null)return chooseDestination(from,options);
 const wanted=new Set(Object.values(S().contactResidentIds||{}));for(const name of S().contacts||[]){const r=identity(name);if(r)wanted.add(r.id)}
 const locals=(G.residentAI?.active||[]).filter(availablePartner).sort((a,b)=>dist(a.g.position,me())-dist(b.g.position,me()));
 const list=[...locals.filter(n=>wanted.has(n.rid)),...locals.filter(n=>!wanted.has(n.rid)&&dist(n.g.position,me())<60)].slice(0,10);
 panel('Choose a crew partner','Choose a real resident who is available for an in-game scenario.',list.map(n=>[n.name+(wanted.has(n.rid)?' · Contact':' · Nearby'),()=>chooseDestination(n.rid,options)]))
}
function lick(from,target,take,kind='Hustler',name,opts={}){if(G.onlineMode)return null;
 const n=resolvePartner(from,null,!opts.strict),marker=normalizedMarker(target,name,opts.markerId);if(!n||!marker){say('That partner or mission marker is unavailable.');return null}
 const h=offer({type:'lick',actorId:n.rid,from:n.name,title:'Lick: '+marker.name,targetName:marker.name,targetId:marker.id,text:`“Meet me first, then head to the ${marker.name} scenario marker. Agreed story total: $${Math.round(take)}.”`,pay:Math.max(0,Math.round(take)),left:CREW_LIMITS.mission,kind,meet:crewPoint(n.g.position),target:{x:marker.x,z:marker.z}});
 return h
}
function missionTarget(){
 const h=tracked();if(!h||h.status!=='on'||h.stage==='away')return null;
 const p=h.type==='lick'?(h.stage==='pickup'?h.meet:h.target):h;if(!crewPoint(p))return null;
 return{x:p.x,z:p.z,name:h.type==='lick'?(h.stage==='pickup'?'Meet '+h.from:h.targetName):h.title,mission:true,side:true,missionId:h.id}
}
function partnerPanel(h){
 if(!list().includes(h)||h.status!=='on')return say('This crew scenario is no longer active.');
 const state=crewState(h),dest=h.targetName||'the selected marker',link=pals.get(h.id),n=link?.userData.sideResident,near=link&&dist(me(),n?.vehicle?.g?.position||link.position)<12;
 const line=h.stage==='pickup'?`“Still going to ${dest}? Meet me at the current pickup marker.”`:h.stage==='away'?`“We started the ${dest} scene. Finish the game outcome together.”`:`“We are heading to ${dest}. ${state.mode==='lead'?'Follow me toward the marker.':state.mode==='wait'?'I am waiting here for you.':'I will stay with you.'}”`;
 const choices=[['Still going? · current destination',()=>say(`${h.from}: ${dest} · ${clock(h.left)} left. We have not completed the scenario yet.`,5)]];
 if(h.stage==='go'&&near){choices.push(['Complete the mission',()=>{setCrewCommand(h,'complete');say(h.from+': “I’ll take the lead in the scene.”');save()}],['Wait for me',()=>{setCrewCommand(h,'wait');say(h.from+': “I’ll wait here.”');save()}],['Protect me · stay with me',()=>{setCrewCommand(h,'protect');say(h.from+': “I’m right beside you.”');save()}])}
 if(h.stage!=='away')choices.push(['Scene tone · '+state.tone.toUpperCase(),()=>panel('Scene tone','Choose the fictional scene’s dramatic tone. Partner personality can still change the performance. Each tone uses the same game result rules.',[['Discreet',()=>{setCrewTone(h,'discreet');save();partnerPanel(h)}],['Mid',()=>{setCrewTone(h,'mid');save();partnerPanel(h)}],['Loud',()=>{setCrewTone(h,'loud');save();partnerPanel(h)}]])]);
 if(h.stage!=='away')choices.push(['Change mission destination',()=>chooseDestination(h.actorId,{kind:h.kind,pay:h.pay,existing:h})]);
 choices.push(['Call off the scenario',()=>cancelCrew(h,'player')]);panel(h.from,line,choices)
}
function partnerTalkChoices(n){const h=list().find(h=>h.type==='lick'&&h.status==='on'&&h.actorId===n.rid);if(h)return [[`Talk about ${h.targetName}`,()=>partnerPanel(h)]];if(!G.onlineMode&&!activeCrew()&&availablePartner(n))return [['Plan a crew scenario together',()=>chooseScenario(n.rid)]];return []}
let followGraph=null,followSource=null;
function companionStep(pal,p,dt,t,maxSpeed=13){const pos=pal.position;let dest=p;const dryBlock=(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z);if(G.isWater?.(p.x,p.z)&&!G.isWater?.(pos.x,pos.z))dest=G.shorePoint?.(p.x,p.z)||p;
 if(!G.los(pos,dest)&&dest.x<500&&pos.x<500){if(followSource!==G.roadNetwork){followSource=G.roadNetwork;followGraph=pedestrianGraph(followSource?.xs||[],followSource?.zs||[],dryBlock,followSource)}let r=pal.userData.sideRoute;if(!r||dist(r.target,dest)>7||(!r.path.length&&t>=r.retry)){r=pal.userData.sideRoute={target:{x:dest.x,z:dest.z},path:sidewalkRoute(pos,dest,followGraph,dryBlock),retry:t+1.5}}while(r.path.length&&dist(pos,r.path[0])<.8)r.path.shift();if(!r.path.length){walk(pal,false,t);return}dest=r.path[0]}else delete pal.userData.sideRoute;const d=dist(pos,dest);if(d>.1){const dx=(dest.x-pos.x)/d,dz=(dest.z-pos.z)/d,v=Math.min(d,Math.min(maxSpeed,6+d*.4)*(G.injury?.moveScale(pal)??1)*dt),bx=pos.x,bz=pos.z;move(pos,dx*v,dz*v);pal.rotation.y=Math.atan2(dx,dz);walk(pal,Math.hypot(pos.x-bx,pos.z-bz)>.01,t)}}
function observedPartner(n){if(!n?.g?.parent)return null;return crewPoint(n.vehicle?.g?.position||n.g.position)}
function validSavedPartner(p){return !!(crewPoint(p)&&p.x<500&&Math.abs(p.y||0)<2.1&&!G.blocked(p.x,p.z,.45,p.y||0)&&!G.isWater?.(p.x,p.z))}
function warnCrew(h,key){
 const text={lead:`Still going to ${h.targetName}? Follow me, I’ll walk toward the marker.`,'idle-warning':`Are we still doing ${h.targetName}? I cannot wait here forever.`,'separation-warning':`You left me behind. We need to meet up again before ${h.targetName}.`,'absent-warning':'I cannot meet up right now. Give me a little time.','time-warning':`Time is running out for ${h.targetName}.`}[key];
 if(text){say(h.from+': “'+text+'”',4);if(key==='idle-warning'||key==='separation-warning'||key==='time-warning')crewText(h,key,'Crew mission update',text)}
}
function runLick(h,dt,t){if(h.status!=='on'||!h.target)return;const p=me(),oldState=h.crewState,cs=crewState(h);
 let pal=pals.get(h.id),n=pal?.userData.sideResident;
 if(!pal){
  // The old implementation placed a renewed partner at the player's current
  // position, falsely completing travel. Use the exact persistent identity at
  // its observed/recorded location; only a validated saved snapshot may restore it.
  n=resolvePartner(h.actorId,h.from,false);
  if(!n){const result=updateCrew(h,{dt,player:p,partner:null});for(const key of result.notices)warnCrew(h,key);if(result.cancel)cancelCrew(h,result.cancel);return}
  if(cs.boundOnce&&validSavedPartner(cs.partnerPosition))n.g.position.set(cs.partnerPosition.x,cs.partnerPosition.y||0,cs.partnerPosition.z);
  else if(h.stage!=='pickup'&&(!oldState||!cs.boundOnce)){if(h.stage==='away'){cancelCrew(h,'restore');return}transitionCrew(h,'pickup');say(h.from+': “We got separated. Meet me again.”',3)}
  pal=n.g;pal.userData.sidePrior={activity:n.activityOverride,squat:n.squat,visible:pal.visible};n.activityOverride='mission';n.squat=true;pal.userData.sideResident=n;h.actorId=n.rid;h.from=n.name;pals.set(h.id,pal);cs.boundOnce=true;cs.partnerPosition=observedPartner(n);
  if(h.stage==='pickup'){h.meet=observedPartner(n);h.x=h.meet.x;h.z=h.meet.z;save()}
 }
 if(!pal.parent||n.dead||n.emergencyCase||n.emergencyCarried||n.down){cancelCrew(h,'injured');return}
 const c=G.car||G.ride;let d=seatedIn(pal,c)?0:dist(pal.position,p);
 if(n.vehicle&&n.vehicle!==c){unseat(n,n.vehicle);d=dist(pal.position,p)}
 const same=seatedIn(pal,c),obs=observedPartner(n),result=updateCrew(h,{dt,player:p,partner:obs,vehicle:!!c,sameVehicle:same});for(const key of result.notices)warnCrew(h,key);if(result.cancel){cancelCrew(h,result.cancel);return}
 if(h.stage==='pickup'){
  h.meet=observedPartner(n);h.x=h.meet.x;h.z=h.meet.z;pal.arms[1].rotation.x=-2.4+Math.sin(t*6)*.4;
  if(h.id===S().sideTrack&&d<(c?7:4)&&Math.abs((c?.v)||0)<2&&Math.abs((p.y||0)-(obs?.y||0))<2.5)G.sideAction=G.action={label:'Link up with '+h.from,run:()=>{if(h.stage!=='pickup'||!list().includes(h)||dist(me(),observedPartner(n))>7)return;transitionCrew(h,'go');h.x=h.target.x;h.z=h.target.z;crewState(h).partnerPosition=observedPartner(n);say(h.from+': “Let’s go to '+h.targetName+'. Stay with me.”',4);save()}};
  return
 }
 if(c){
  if(!seatedIn(pal,c)&&d<8&&Math.max(Math.abs(c.roll||0),Math.abs(c.v||0))<3){if(seat(n,c))d=0;else if(!h.noSeatHint){say(h.from+': Not enough room on this vehicle.',3);h.noSeatHint=true}}
  if(!seatedIn(pal,c)&&d>2.6)companionStep(pal,p,dt,t);
  else if(seatedIn(pal,c)&&c.partnerDriver===n&&h.stage==='away'&&!G.rideApp?.trip){h.partnerRouteWait=Math.max(0,(h.partnerRouteWait||0)-dt);if(!h.partnerRouteWait){h.partnerRouteWait=2;partnerRoute(h,c)}}
 }else if(h.stage==='go'&&result.mode==='lead'){
  // Guide only along normal walkable route, then stop and wait if the hero
  // falls behind. Reaching the marker alone never completes the scene.
  if(d<10&&dist(pal.position,h.target)>2.2)companionStep(pal,h.target,dt,t,3.1);else walk(pal,false,t)
 }else if(h.stage==='go'&&result.mode==='wait')walk(pal,false,t);
 else if(d>2.6)companionStep(pal,p,dt,t);else walk(pal,false,t);
 cs.partnerPosition=observedPartner(n);
 if(h.stage==='go'&&h.id===S().sideTrack&&!c&&canCommitCrew(h,{player:p,partner:observedPartner(n),vehicle:false})){
  G.sideAction=G.action={label:'Start crew scenario · '+h.targetName,run:()=>question(h.from+': “We made it to '+h.targetName+'.”','You reached the location with your partner. Choose whether to begin the scene together.',[['Begin the scene',()=>beginCrewBeat(h)],['Talk with partner',()=>partnerPanel(h)],['Call it off',()=>cancelCrew(h,'player')]],{speaker:()=>pal,tag:'Crew mission • '+h.targetName,dismissible:true})}
 }else if(!c&&d<3.1&&h.stage==='go'&&!G.action?.label)G.sideAction=G.action={label:'Talk to '+h.from,run:()=>partnerPanel(h)};
 if(h.stage==='away'){const hurt=(S().hp??100)<45;
  if(hurt&&h.kind!=='Rider'){cancelCrew(h,'injured');return}
  completeCrew(h,{player:p,partner:observedPartner(n),sameVehicle:seatedIn(pal,c),heatClear:G.storyHeatClear?.()??!G.wanted})
 }
}
function sceneVenue(h){const id=String(h.targetId||'').startsWith('landmark:')?h.targetId.slice(9):null;return id&&G.cityLandmarks?.registry?.has(id)?id:null}
function beginCrewBeat(h){
 const pal=pals.get(h.id),n=pal?.userData.sideResident;if(!n||!canCommitCrew(h,{player:me(),partner:observedPartner(n),vehicle:!!(G.car||G.ride)}))return say('Both partners must be present.');
 const cs=crewState(h),id=sceneVenue(h),tone=cs.tone,voice=tone==='loud'?'“I’m fired up. Let’s keep our heads.”':tone==='discreet'?'“Easy. We’re in this together.”':'“Stay with me. Let’s see how this goes.”';
 const proceed=()=>{if(!list().includes(h)||h.status!=='on')return;hit(h)};
 const choices=[['Continue the story scene',proceed],['Change scene tone',()=>partnerPanel(h)],['Call it off',()=>cancelCrew(h,'player')]];
 // A registered venue may be entered through its ordinary game doorway.
 // The companion stays a real actor, and no payout occurs on entry.
 if(id&&G.cityLandmarks?.inside!==id)choices.unshift(['Enter venue together',()=>{const m=G.cityLandmarks.roomById(id);if(!m||!G.cityLandmarks.enterLandmark(id,()=>{if(n?.g?.parent){G.cityLandmarks.openFor(id,n.g);say(n.name+': '+voice,3)};save()}))say('This venue is not available. Continue outside or come back later.') }]);
 panel(n.name+' · '+h.targetName,voice,choices)
}
function hit(h){
 const pal=pals.get(h.id),n=pal?.userData.sideResident;if(!list().includes(h)||!n||!commitCrew(h,{player:me(),partner:observedPartner(n),vehicle:!!(G.car||G.ride)}))return say('Both partners must reach the selected story marker first.');
 h.x=h.target.x;h.z=h.target.z;G.crime?.(1,'Crew scenario reported.',false,h.target);say(h.from+': “'+(crewState(h).tone==='loud'?'That was intense. Stay with me.':crewState(h).tone==='discreet'?'All right. We finish this together.':'We got through the scene. Stay with me.')+'”',5);save()
}
/* ---- marker, timers, arrival ---- */
let sync=0,sideSave=null;
G.hooks.push((dt,t)=>{if(!G.playing)return;G.sideAction=null;const h=tracked();if(sideSave!==S()){if(sideSave){for(const id of pals.keys())gone({id},{depart:false});for(const [pal,o] of departing)restoreResident(pal,o.n);departing.clear();ringing=null;ring.hidden=true}sideSave=S()}
 for(const [pal,o] of departing){o.left-=dt;if(o.left<=0||dist(pal.position,o.target)<2||o.n.down){if(validSavedPartner(pal.position)&&!o.n.emergencyCase&&!o.n.dead)G.population.memory(o.n.rid).location={x:pal.position.x,z:pal.position.z};restoreResident(pal,o.n);departing.delete(pal)}else companionStep(pal,o.target,dt,t);}
 if(ringing){ringing.left-=dt;if(ringing.left<=0){ringing=null;ring.hidden=true}}
 ring.hidden=!ringing||!!G.cine||!document.getElementById('panel').hidden;
 for(const x of [...list()]){if(['journal','activity','delivery','contract','online-group'].includes(x.type))continue;if(x.type==='lick'&&x.status==='on'){runLick(x,dt,t);continue}if((x.left-=dt)<=0){say(`Missed it: ${x.title}.`,3);drop(x);continue}}
 const cur=tracked();
 if(cur&&cur.status==='on'&&!['lick','callout','journal','activity','delivery','contract','online-group'].includes(cur.type)&&!G.car&&!G.ride&&dist(me(),cur)<5){G.sideAction=G.action={label:cur.type==='favor'?'Check in · read the favor':'Finish: '+cur.title,run:()=>cur.type==='favor'?checkIn(cur):done(cur,cur.pay)}}
 G.sideHud=cur?`SIDE · ${cur.title}${cur.stage==='away'?' · Finish the scene':['journal','activity','delivery','contract','online-group'].includes(cur.type)?'':' · '+clock(cur.left)}`:'';
 G.blips||=[];if(cur&&cur.x!==undefined&&cur.stage!=='away')G.blips.push({x:cur.x,z:cur.z,c:'#ff9f0a'});G.callouts?.tick(dt,t)});
/* a job you pick yourself: listed, followed on the side */
function add(from,title,at,pay,left=600,meta={}){const same=list().find(h=>h.title===title&&h.type===meta.type);const h=same||(list().push({id:'h'+Date.now()+(Math.random()*999|0),from,title,x:at.x,z:at.z,pay,left,status:'on',...meta}),list().at(-1));Object.assign(h,meta,{x:at.x,z:at.z,pay,left,status:'on',stage:null});S().sideTrack=h.id;say(title+' is on your side list.',3);save();return h}
G.side={offer,accept,completeCallout:h=>{if(!G.callouts?.canSettle(h))return false;done(h,h.pay,'Returned the item · +$'+h.pay);return true},add,open,lick,list,drop,chooseScenario,missionTarget,partnerTalkChoices,partnerOptions,vehicleChanged(c,old){if(!c&&old){for(const pal of pals.values()){const n=pal.userData.sideResident;if(n?.vehicle===old)unseat(n,old)}}else if(c){const p=currentPartner(c);if(p&&!p.n.down)seat(p.n,c)}},get departing(){return [...departing.values()]},blips:()=>{const c=tracked();return c&&c.x!==undefined?[{x:c.x,z:c.z,c:'#ff9f0a',t:c.title}]:[]}};
/* ---- talking face to face: camera on you and your cousin, tap for the next line ---- */
const box=el('position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:min(620px,94vw);z-index:19;background:#000d;border:1px solid #fff3;border-radius:14px;color:#fff;padding:12px 16px;font:700 16px Georgia');box.id='talkBox';box.hidden=true;document.body.append(box);
let talk=null;
G.talkScene=(lines,then)=>{end();const h=G.hero.position,f=G.hero.rotation.y,n=(G.people||[]).find(n=>n.name==='Tay'&&!n.down&&!n.activityOverride)||(G.people||[]).find(n=>!n.cop&&!n.down&&!n.angry&&!n.activityOverride&&!n.crew&&n.g);if(!n){G.cutscene(lines.map(([who,line])=>who+': '+line),h.x,h.z);then?.();return}const cuz=n.g,prior=cuz.position.clone();n.activityOverride='dialogue';n.squat=true;cuz.position.set(h.x+Math.sin(f)*1.9,0,h.z+Math.cos(f)*1.9);cuz.rotation.y=f+Math.PI;
 G.cutscene([''],h.x,h.z);if(G.cine){G.cine.dur=1e9;clearInterval(G.cine.timer);G.cine.focusHero=true}
 const reel=document.getElementById('cityLiveCinematic');if(reel)reel.hidden=true;talk={cuz,n,prior,lines,i:0,then};show();box.hidden=false;G.syncCinematic?.()};
function show(){const [who,text]=talk.lines[talk.i];box.replaceChildren(el('color:#ffc93c;font:900 12px system-ui;letter-spacing:2px',who.toUpperCase()),el('margin-top:4px',text),el('opacity:.55;font:600 11px system-ui;margin-top:6px',`tap · ${talk.i+1}/${talk.lines.length}`));const skip=document.createElement('button');skip.textContent='Skip scene';skip.style.cssText='float:right;margin-top:5px';skip.onclick=e=>{e.stopPropagation();end()};box.append(skip);const owner=talk,index=talk.i;G.voice?.speak({actorId:who,text,channel:'story',replace:true,repeat:true,guard:()=>talk===owner&&talk?.i===index});talk.cuz.arms[0].rotation.x=who==='Tay'?-1.1:0}
function end(){if(!talk)return;G.voice?.stop('story');const t=talk;talk=null;box.hidden=true;t.cuz.position.copy(t.prior);t.n.activityOverride=null;t.n.squat=false;G.endCine();t.then?.()}
function talkNext(){if(!talk)return;if(++talk.i>=talk.lines.length)end();else show()}box.onclick=talkNext;
G.endTalk=end;G.talkCinematic={get active(){return !!talk},next:talkNext};
