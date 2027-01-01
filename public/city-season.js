// Physical, save-safe mission runtime shared by the later story and 33
// independent favors. Existing opening scripts and save numbers untouched.
import * as T from './vendor/three.module.js';
import {G,PLACES,panel,question,say,save,person,walk,move} from './city3d.js?v=323';
import {MAIN,MISC,SEASON,CHAPTER_COUNTS} from './city-season-data.js?v=323';
import {seasonState,nextEpisode,seasonCounts,eligible,beginSeason,briefSeason,collectSeason,verifySeason,travelStep,freshReceipt,priorContext,finishSeason,dropSeason} from './city-season-core.js?v=323';
import {creditGameCash} from './city-campaign-money.js?v=323';
const S=()=>G.s,state=()=>seasonState(S()),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(p,r=3.3)=>p&&distance(G.hero.position,p)<r&&!G.car&&!G.ride;
const holder=new T.Group();holder.name='Maverick cinematic campaign';G.scene.add(holder);
const prop=new T.Group();prop.name='Mission physical parcel';
const box=(w,h,d,c,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.8}));m.position.set(x,y,z);prop.add(m)};
box(.38,.26,.42,'#b3936b');box(.085,.009,.42,'#e2cfa4',0,.134,0);box(.12,.01,.09,'#ece5cf',.10,.139,-.10);holder.add(prop);prop.visible=false;
let sceneActor=null,actorName='',actorPoint='',owner=null,lastGoal='',lastActive=null,travelLast=null,travelSave=0,travelActor=null;
const colors={'Tay':'#3c6e4a','Mama':'#7a3fa0','Tasha':'#c4323f','Big Ru':'#814f3c','Dre':'#566a7d','Kiko':'#2d6581','Simone':'#93698e','Clerk':'#24344a','Manny':'#a76c48','Miss Dee':'#6b7c52','Deuce':'#955e47','Dad':'#5e7590'};
const tag=m=>m.misc?'MAVERICK CITY · OPTIONAL FAVOR '+m.n:'CHAPTER '+m.chapter+' · MISSION '+m.n+'/69';
const label=id=>id==='home'?'Mama’s apartment':id==='coast'?'Southern coast':PLACES[id]?.name||G.specialStorefronts?.[id]?.name||({jewels:'Ice Box Jewelers',bank:'First City Bank'}[id]||id);
function exterior(id){return id==='coast'?{x:352,z:179}:PLACES[id]?.door||G.specialStorefronts?.[id]?.door}
function safePoint(p,dx=0,dz=0){if(!p)return null;const a={x:p.x+dx,z:p.z+dz};if(!G.blocked(a.x,a.z,.55)&&!G.isWater?.(a.x,a.z))return a;for(const r of [2,4,6,8,12])for(let i=0;i<12;i++){const q={x:a.x+Math.sin(i*Math.PI/6)*r,z:a.z+Math.cos(i*Math.PI/6)*r};if(!G.blocked(q.x,q.z,.55)&&!G.isWater?.(q.x,q.z))return q}return p}
const familyInside=()=>!!G.homeApartment?.contains();
const mailLobby=()=>!!G.cityLandmarks?.insideLandmark?.('home');
function point(id){if(id==='home'){if(familyInside())return G.homeApartment.point(2.4,.8);if(mailLobby())return G.homeApartment?.entry()||exterior(id)}return safePoint(exterior(id),3,4)}
function at(id,r=3.4){return (id!=='home'||familyInside())&&near(point(id),r)&&!G.doorBusy&&!G.heroDown}
function removeActor(){if(sceneActor){G.vehicleSeats?.release?.(sceneActor);sceneActor.removeFromParent();G.releaseH7?.(sceneActor)}sceneActor=null;actorName='';actorPoint=''}
function cast(name,id){const p=point(id);if(!p||id==='home'&&!familyInside()||!near(p,24)){removeActor();return null}
 const key=id+'|'+p.x+'|'+p.z;if(!sceneActor||actorName!==name||actorPoint!==key){removeActor();const profiles=S().storyCastProfiles??={};const g=sceneActor=person(colors[name]||'#647b82',profiles[name]||{skin:'#8d5a3b',hairColor:'#191311',hairStyle:name==='Mama'?'Half-up dreads':'Loose dreads',pants:'#252a35'});holder.add(g);g.name='Campaign · '+name;g.userData.storyActor=name;g.userData.isPlayer=false;profiles[name]??={...g.h7.profile};const ap=safePoint(p,id==='home'?0:1.2,-1.1);g.position.set(ap.x,p.y||0,ap.z);actorName=name;actorPoint=key}
 sceneActor.rotation.y=Math.atan2(G.hero.position.x-sceneActor.position.x,G.hero.position.z-sceneActor.position.z);return sceneActor
}
function objective(m,p,text){if(!p)return;const k=m.id+'|'+text+'|'+p.x+'|'+p.z;if(lastGoal===k)return;lastGoal=k;G.markMissionObjective?.({text,x:p.x,z:p.z});if(p.x<500)G.nav?.setMission?.({...p,name:text},{id:m.id});else G.nav?.clearMission?.(m.id)}
function action(label,fn){G.seasonAction={label,run:fn};G.action=G.seasonAction}
function busy(){return G.onlineMode||G.jobs?.story?.live>=0||G.jobs?.story?.selected>=0||G.campaign?.state()?.active||G.journal?.active}
function start(id){if(busy()||!eligible(S(),id)){say('Finish or close your current story or assignment first.',3);return false}G.missionCheckpoint?.capture('season',SEASON[id].name);if(!beginSeason(S(),id)){G.missionCheckpoint?.clear('season');return false}lastGoal='';save();say('Meet '+SEASON[id].actor+' · '+SEASON[id].name,4);return true}
function clear(m){prop.visible=false;removeActor();releaseTraveler();lastGoal='';G.nav?.clearMission?.(m?.id);if(m&&G.objective?.text?.includes(m.name)){G.objective={text:""};G.manual=false}G.missionCheckpoint?.clear('season');G.nav?.refresh?.()}
function drop(){const m=SEASON[state().active?.id];if(!dropSeason(S()))return false;clear(m);save();return true}
const still=(m,phase,id)=>state().active?.id===m.id&&state().active.phase===phase&&at(id);
function rememberPublicReport(id){if(state().active)state().active.publicReport=id}
function briefing(m){if(!still(m,'brief',m.from))return;const actor=cast(m.actor,m.from),prior=priorContext(S(),m);
 const remembered=prior?'\n\n'+m.actor+': I remember how we left things after '+prior.name+'. '+(prior.choice==='care'?'You heard me out.':'You kept your own counsel.'):'';
 let line=m.line+remembered;
 if(m.n===45){const report=S().publicNews?.stories?.find(r=>r.aired&&r.text);if(report){line+='\n\nPublic bulletin, not eyewitness evidence: '+String(report.text).slice(0,300);rememberPublicReport(report.bulletinId)}else line+='\nNo related broadcast is available. We should not make one up.'}
 
 question(m.actor+' · '+m.name,line,[['“Alright. Let’s talk.”',()=>{if(!still(m,'brief',m.from))return;if(briefSeason(S(),m.id,true)){lastGoal='';save();say(m.type==='work'?'Complete a new paid FME, Cabby or courier job.':m.type==='carry'?'Collect the actual '+m.item.toLowerCase()+'.':'Meet '+m.recipient+' at '+label(m.to)+'.',4)}}]],{speaker:()=>actor,tag:tag(m),dismissible:true});G.voice?.speak({actorId:m.actor,text:line,channel:'story',replace:true,guard:()=>G.cinematicQuestion?.active})}
function resolve(m){if(!still(m,'resolve',m.to))return;const actor=cast(m.recipient,m.to),r=state();
 let line=m.reply;if(m.n===30||m.n===22||m.n===68||m.n===69){const receipts=S().storyArcHistory?.find(x=>x.n===1);if(receipts?.rentSources?.wages)line+=' You earned that rent honestly.'}
 if(m.n===45&&state().active?.publicReport)line+=' I remember the public bulletin, but I can’t vouch for it.';
 if(m.n===54&&S().prisonGift?.revealed)line+=' Joël’s gift gave you another chance, not a reason to give up on living.';
 if(m.n===69&&r.facts['main-62']?.choice==='care')line+=' Tay said he would stop asking you to choose.';
 const finish=choice=>{if(!still(m,'resolve',m.to))return;const result=finishSeason(S(),m.id,choice,true);if(!result)return;if(result.pay){const before=S().cash||0;S().cash=before+result.pay;creditGameCash(S(),result.pay,'wages',before)}S().rep=(S().rep||0)+1;
 if(m.id==='main-24'){G.affiliations?.assign?.('tay','lantern');G.affiliations?.reveal?.('tay')}
 if(!m.misc){const contacts=S().contacts||=[];if(!contacts.includes(m.recipient)&&!['Neighbor','Customer','Clerk','Community Clerk'].includes(m.recipient)){contacts.push(m.recipient);G.contactsBook?.remember?.({name:m.recipient,source:'story',place:label(m.to),channel:'number'})}}
 G.events?.emit('campaign-episode',{id:m.id,actor:m.recipient,chapter:m.chapter,choice,source:'story-authored',evidence:result.evidence.type});
 clear(m);save();G.missionDone?.(m.name,result.pay,1,m.id==='main-69'?'Story complete · '+state().ending.id.replaceAll('-',' ')+' · free roam remains available.':m.recipient+' remembers this conversation.');};
 question(m.recipient+' · '+m.name,line,[[m.care,()=>finish('care')],[m.independent,()=>finish('independent')]],{speaker:()=>actor,tag:tag(m),dismissible:true});G.voice?.speak({actorId:m.recipient,text:line,channel:'story',replace:true,guard:()=>G.cinematicQuestion?.active})}
function releaseTraveler(){if(travelActor){G.vehicleSeats?.release?.(travelActor);travelActor.removeFromParent();G.releaseH7?.(travelActor);travelActor=null}}
function followTravel(m,dt,t){
 const c=G.car||G.ride,h=c?.g.position||G.hero.position;const name=m.actor;
 if(!travelActor){const profile=S().storyCastProfiles?.[name];travelActor=person(colors[name]||'#647b82',profile||{skin:'#8d5a3b',hairStyle:'Loose dreads'});holder.add(travelActor);travelActor.name='Campaign companion · '+name;travelActor.userData.storyActor=name;const p=safePoint(h,1.5,1.5);travelActor.position.set(p.x,G.landHeight?.(p.x,p.z)||0,p.z)}
 const g=travelActor;
 if(c){if(g.parent!==c.g){G.vehicleSeats?.release?.(g);c.g.add(g)}G.vehicleSeats?.fit?.(c,g,'rear',0);return}
 if(g.parent!==holder){G.vehicleSeats?.release?.(g);holder.add(g);const p=safePoint(h,1.8,-1.5);g.position.set(p.x,G.landHeight?.(p.x,p.z)||0,p.z);g.rotation.set(0,0,0)}
 let d=distance(h,g.position);if(d>45){const p=safePoint(h,4,4);g.position.set(p.x,G.landHeight?.(p.x,p.z)||0,p.z);d=distance(h,g.position)}g.rotation.y=Math.atan2(h.x-g.position.x,h.z-g.position.z);
 if(d>2){const len=Math.min(d-1.8,dt*3.6);move(g.position,(h.x-g.position.x)/d*len,(h.z-g.position.z)/d*len,.3);walk(g,true,t)}else walk(g,false,t);
}
function tick(dt,t){
 G.seasonAction=null;if(owner!==S()){owner=S();removeActor();releaseTraveler();prop.visible=false;lastGoal='';lastActive=null;travelLast=null}
 const a=state().active,m=SEASON[a?.id];if(!G.playing||busy()||!m){prop.visible=false;if(!G.cinematicQuestion?.active&&!m){removeActor();releaseTraveler()}return}
 if(lastActive!==m.id){lastGoal='';lastActive=m.id;travelLast=null}
 let id=['brief','collect'].includes(a.phase)?m.from:m.to,p=point(id);if(!p)return;
 let text=(a.phase==='brief'?'Meet '+m.actor:a.phase==='collect'?'Pick up '+m.item:a.phase==='deliver'?'Deliver '+m.item:a.phase==='work'?'Complete a new paid job':a.phase==='resolve'?'Speak with '+m.recipient:'Meet '+m.recipient)+' · '+m.name;
 if(id==='home'&&!familyInside())text='Enter Mama’s apartment · '+m.name;
 if(a.phase==='work'&&!freshReceipt(S())){prop.visible=false;removeActor();if(lastGoal!=='work:'+m.id){G.nav?.clearMission?.(m.id);G.objective={text:'Open DDen, FME, Cabby or BiteRun · complete one paid job · '+m.name};lastGoal='work:'+m.id}return}
 if(a.phase==='travel'){
 removeActor();followTravel(m,dt,t);
 const vehicle=G.car||G.ride,c=vehicle?.g||G.hero,pos=c.position;
 const d=travelLast?distance(pos,travelLast):0;travelLast={x:pos.x,z:pos.z};
 if(d>0&&d<=Math.max(.8,dt*48)&&travelStep(S(),m.id,d,vehicle?'vehicle':'walk')){
  if(!a.travelSpoken&&a.traveled>6){a.travelSpoken=true;say(m.actor+': '+m.reply,4);G.voice?.speak({actorId:m.actor,text:m.reply,channel:'story',replace:true})}
  if((travelSave+=dt)>6){travelSave=0;save()}
 }
 text='Travel to '+label(id)+' · '+Math.min(12,Math.floor(a.traveled||0))+'/12m journey · '+m.name;
 }
 else {travelLast=null;releaseTraveler()}
 objective(m,p,text);const name=['brief','collect'].includes(a.phase)?m.actor:m.recipient;const g=a.phase==='travel'?null:cast(name,id);
 if(g){walk(g,false,t);g.h7.head.rotation.y=Math.sin(t*1.2)*.06;g.h7.head.rotation.x=Math.sin(t*1.9)*.03;if(G.cinematicQuestion?.active){g.arms[0].rotation.x=-.24-.22*Math.abs(Math.sin(t*2.2));G.poseH7?.(g,'forearm-left',.33,.25)}}
 prop.visible=false;
 if(a.phase==='collect'&&at(id,9)){prop.visible=true;prop.position.set(p.x,.18,p.z)}
 if(a.phase==='deliver'&&!G.car&&!G.ride){const grip=G.hero.h7?.arms?.[1]?.grip;if(grip){prop.visible=true;grip.getWorldPosition(prop.position);prop.position.y-=.08;prop.rotation.y=G.hero.rotation.y;G.poseH7?.(G.hero,'forearm-right',.8,.25)}}
 if(!at(id)||!document.getElementById('panel')?.hidden||G.cine||G.phoneOpen||G.cinematicActive?.())return;
 if(a.phase==='brief')action('Talk to '+m.actor+' · '+m.name,()=>briefing(m));
 if(a.phase==='collect')action('Pick up '+m.item,()=>{if(still(m,'collect',id)&&collectSeason(S(),m.id,true)){lastGoal='';save();say('Carrying '+m.item+' · bring it to '+m.recipient,3)}});
 if(a.phase==='travel'&&((a.traveled||0)<12||travelActor&&distance(travelActor.position,G.hero.position)>8))return;
 if(['deliver','meet','work','travel'].includes(a.phase))action(a.phase==='deliver'?'Hand over '+m.item:a.phase==='work'?'Show verified paid receipt':'Speak to '+m.recipient,()=>{if(still(m,a.phase,id)&&verifySeason(S(),m.id,true)){releaseTraveler();lastGoal='';save();resolve(m)}});
 if(a.phase==='resolve')action('Finish conversation with '+m.recipient,()=>resolve(m))
}
function availableMarker(){if(busy()||state().active)return null;const m=nextEpisode(S());if(!m||m.native)return null;const p=exterior(m.from);return p?{...p,id:'available:'+m.id,index:m.n-1,name:m.actor+' · '+m.name,contact:m.actor,initial:m.actor[0],color:colors[m.actor]||'#e9ca87',available:true}:null}
G.hooks.push((dt,t)=>{tick(dt,t);if(!G.playing||busy()||state().active||G.cine||G.phoneOpen||!document.getElementById('panel')?.hidden)return;const m=nextEpisode(S());if(m&&!m.native&&near(exterior(m.from),7)&&!mailLobby())action('Track '+m.name,()=>start(m.id))});
function detail(id){const m=SEASON[id],a=state().active;if(!m||m.native)return;const done=state().done[id],available=eligible(S(),id);
 panel(m.name,tag(m)+'\n'+m.actor+' · '+label(m.from)+'\n'+(m.type==='work'?'Complete a new paid job, then report to '+m.recipient+'.':m.type==='carry'?'Collect and deliver '+m.item+' to '+m.recipient+'.':'Meet '+m.recipient+' at '+label(m.to)+'.')+(m.misc?'\nReward: $'+m.pay:'')+(done?'\nCompleted · '+done.choice:'')+(a?.id===id?'\nCurrent step: '+a.phase:''),[...(a?.id===id?[['Resume mission',()=>{lastGoal='';say('Objective marked.',2)}],['Drop mission',()=>drop()]]:available?[['Start mission',()=>start(id)]]:[]),['Back to journal',()=>G.missionMenu?.()]])}
function menuChapter(n){const count=seasonCounts(S()).chapters[n-1],missions=MAIN.filter(m=>m.chapter===n);
 panel('Chapter '+n+' · '+['The Keys Still Fit','The Price of the Circle','A Different Tomorrow'][n-1],count+'/'+CHAPTER_COUNTS[n-1]+' completed',missions.map(m=>{const done=m.native?(S().mission||0)>=m.n:!!state().done[m.id],active=m.native?G.jobs?.story?.live===m.n-1:state().active?.id===m.id,ok=m.native?(S().mission||0)===m.n-1:eligible(S(),m.id);
 return[(done?'✓ ':active?'◉ ':ok?'▶ ':'🔒 ')+String(m.n).padStart(2,'0')+' · '+m.name,()=>{if(m.native){if(done)say('Opening mission completed.');else if(ok)G.jobs?.story?.mark(m.n-1);else say('Finish the previous mission first.')}else detail(m.id)}]}).concat([['Back to journal',()=>G.missionMenu?.()]]))}
function menuMisc(page=0){const rows=MISC.slice(page*11,page*11+11);panel('Miscellaneous quests · '+seasonCounts(S()).misc+'/33','Optional, physical handoffs. Work through them at your own pace.',rows.map(m=>[(state().done[m.id]?'✓ ':state().active?.id===m.id?'◉ ':'▶ ')+m.name+' · $'+m.pay,()=>detail(m.id)]).concat(page>0?[['Previous page',()=>menuMisc(page-1)]]:[],page<2?[['Next page',()=>menuMisc(page+1)]]:[],[['Back to journal',()=>G.missionMenu?.()]]))}
G.season={state,counts:()=>seasonCounts(S()),next:()=>nextEpisode(S()),start,drop,detail,availableMarker,menuChapter,menuMisc,definitions:MAIN,misc:MISC,get active(){return state().active},get actor(){return sceneActor},get traveler(){return travelActor},get prop(){return prop},point};
