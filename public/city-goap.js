// The city runs itself: GOAP, shared fictional affiliations, and local peer activity.
import * as T from './vendor/three.module.js';
import {G,person,walk,move,panel,say,save} from './city3d.js?v=324';
import {CREWS,affiliationOf,assignAffiliation,revealAffiliation,knownAffiliation,rememberPeer,relation,tension,factionState,factionTerritories,factionProfile,factionZoneAt,factionRelation,observeFaction,factionOpportunity,beginFactionIncident,resolveFactionIncident,advanceFactions} from './city-affiliations-core.js?v=324';
import {agent} from './goap.js?v=1';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],S=()=>G.s,HALF=166;
const me=()=>(G.car?.g||G.ride?.g||G.hero).position,closed=()=>document.getElementById('panel').hidden;
let T0=0;
const reports=new Map();
G.report=(type,who,pos,detail={})=>{if(!pos)return;const id=who?.rid??who?.name??type,key=type+':'+id+(detail.encounterId?':'+detail.encounterId:'');if(T0-(reports.get(key)??-999)<15)return;reports.set(key,T0);
 G.events?.emit('npc-incident',{kind:type,actorId:who?.rid,position:{x:pos.x,y:pos.y||0,z:pos.z},...detail})};
const goTo=(g,x,z,speed,dt,near=1.6)=>{speed*=G.injury?.moveScale(g)??1;const p=g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<near){walk(g,false,T0);return true}if(G.traffic?.canCross&&!G.traffic.canCross(p,{x,z})){walk(g,false,T0);return false}const bx=p.x,bz=p.z;move(p,dx/d*speed*dt,dz/d*speed*dt);if(Math.hypot(p.x-bx,p.z-bz)<speed*dt*.3)move(p,-dz/d*speed*dt,dx/d*speed*dt);g.rotation.y=Math.atan2(dx,dz);walk(g,true,T0);return false};
/* ---------- homeless: their own goals ---------- */
const bums=[];
function makeHomeless(x,z){const g=person(pick(['#5a5347','#48503e','#564048']));g.position.set(x,0,z);if(!G.population?.claim(g,{role:'civilian',job:'unemployed',key:'homeless-'+x+','+z})){G.scene.remove(g);return}const card=new T.Mesh(new T.BoxGeometry(1.8,.08,1),new T.MeshStandardMaterial({color:'#9a7a4a'}));card.position.set(x,.1,z);G.scene.add(card);const home={x,z};
 const a=agent(g,{facts:{rested:true,fed:true,warm:true},goals:[{priority:3,want:{rested:true},when:s=>!s.facts.rested},{priority:2,want:{fed:true},when:s=>!s.facts.fed},{priority:1,want:{warm:true},when:s=>!s.facts.warm}],
  actions:[{name:'beg',pre:{},eff:{fed:true},run:(s,dt)=>{const p=me(),d=g.position.distanceTo(p);if(d<14&&!G.car){if(goTo(g,p.x,p.z,1.3,dt,2.2)){if(closed()&&!(s.asked>T0)){s.asked=T0+60;panel('Homeless man','"Spare a couple dollars, young blood?"',[['Give $2',()=>{if(S().cash>=2){S().cash-=2;S().rep++;say('"Bless you. Watch the corner, them boys rolling tonight."',4)}}],['"Not today."',()=>{}]])}return true}return false}return goTo(g,home.x+12,home.z,1,dt)}},
   {name:'sleep',pre:{},eff:{rested:true},run:(s,dt)=>{if(!goTo(g,home.x,home.z,1.2,dt,.8))return false;g.rotation.x=-1.5;g.position.y=.25;s.nap=(s.nap||0)+dt;if(s.nap<18)return false;s.nap=0;g.rotation.x=0;g.position.y=0;return true}},
   {name:'rest-in-shelter',pre:{},eff:{warm:true},run:(s,dt)=>{if(!goTo(g,home.x,home.z,1.2,dt,1.8))return false;walk(g,false,T0);s.rest=(s.rest||0)+dt;if(s.rest<12)return false;s.rest=0;return true}}]});
 a.need=rnd(10,30);a.tick=dt=>{if((a.need-=dt)<0){a.need=rnd(25,50);a.facts[pick(['rested','fed','warm'])]=false}a.update(dt)};bums.push(a)}
/* ---------- the hood stays the hood ---------- */
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.9}),box=(c,x,y,z,sx,sy,sz,ry=0)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),mat(c));m.position.set(x,y,z);m.scale.set(1,1,1);m.rotation.y=ry;G.scene.add(m);return m};
// Street dressing does not create permanent open flames or barrels on roadways.
function hood(){
 for(let i=0;i<70;i++)box(pick(['#8a8a80','#b5a27a','#3c6e4a','#77443a']),rnd(HALF+14,HALF+140),.18,rnd(-110,-12),rnd(.2,.7),rnd(.05,.3),rnd(.2,.7),rnd(0,3));
 for(const [x,z,c] of [[HALF+28,-48,'#6b3a2a'],[HALF+120,-70,'#3a4658']]){box(c,x,.75,z,2,.6,4,.4);box('#14161c',x,1.25,z,1.7,.5,1.8,.4)}
 for(const [x,c] of [[HALF+34,'#ff2d8a'],[HALF+74,'#3dff9a'],[HALF+114,'#ffd23c']])for(let i=0;i<9;i++)box(c,x-6+i*1.4,rnd(1,2.6),-88.9,rnd(.5,1.3),rnd(.2,.8),.05,0)}
// Every affiliation belongs to the existing resident registry, never to an
// anonymous timer-spawned gang mesh. Story characters disclose only when a
// mission calls reveal(), while random resident identities remain independent.
const role=id=>G.population?.records?.find(r=>r.id===id)?.role??'civilian';
const known=id=>knownAffiliation(S(),id,role(id));
G.affiliations={crews:CREWS,of:id=>affiliationOf(S(),id,role(id)),known,assign:(id,crew)=>{const ok=assignAffiliation(S(),id,crew,role(id));if(ok)save();return ok},reveal:id=>{const result=revealAffiliation(S(),id,role(id));save();return result},relation:(a,b)=>relation(S(),a,b),remember:(a,b,kind)=>rememberPeer(S(),a,b,kind,G.s.clock),tension:(a,b)=>tension(S(),a,b)};
// Shared identity and simulation clock for city and custody. No event can be created
// from map color or membership alone: the same local pair must have actual observations.
const factionContext=(a,b,scope='city')=>({a:a.rid,b:b.rid,factionA:G.affiliations.of(a.rid),factionB:G.affiliations.of(b.rid),scope,zone:factionZoneAt(a.g.position.x,a.g.position.z)?.id||null});
G.factions={crews:CREWS,profile:(id,record={})=>factionProfile(S(),id,record,role(id)),territories:()=>factionTerritories(S()),at:(x,z)=>factionZoneAt(x,z),relation:(a,b)=>factionRelation(S(),a,b),get events(){return factionState(S()).events},get overlay(){return S().factionOverlay!==false},set overlay(v){S().factionOverlay=!!v;save()}};
const factionEvent=(e,state)=>G.events?.emit('faction-incident',{...e,state});
function resolveFaction(e,outcome){const row=resolveFactionIncident(S(),e.id,outcome);if(row)factionEvent(row,'resolved');return row}
/* ---------- Real peer activity: local encounter goals, not teleport/drop shortcuts ---------- */
const encounters=new Map();let socialT=4,fightT=30,lastSave=null;
const eligible=n=>n?.g?.parent===G.scene&&n.g.visible!==false&&n.g.position.x<500&&Number.isInteger(n.rid)&&!n.down&&!n.angry&&!n.cop&&!n.officer&&!n.vehicle&&!n.crew&&!n.calling&&!n.squat&&!n.activityOverride&&!n.encounterId&&(n.nextSocialAt||0)<=T0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const label=document.createElement('div');label.hidden=true;label.style.cssText='position:fixed;transform:translate(-50%,-100%);z-index:4;background:#0b1022de;border:1px solid #8aa3c280;border-radius:9px;padding:4px 8px;max-width:210px;color:white;font:600 11px system-ui;pointer-events:none;text-align:center';document.body.append(label);
const chat=[['How was your day?','Long shift. Taking a breather.'],['I saw the new shops open.','Yeah, it is getting busy around here.'],['You heading home?','After I grab a bite.'],['We should catch up later.','For sure. Stay safe.'],['You see the traffic today?','Every light feels like a minute.']];
const argue=[['Hey, we need to talk about that.','Not right now.'],['Back off. Give me some space.','Keep it moving.']];
function event(e,state,extra={}){G.events?.emit('npc-encounter',{id:e.id,kind:e.kind,state,actors:[e.a.rid,e.b.rid],...extra})}
function start(kind,a,b){if(!['conversation','conflict','faction-dispute'].includes(kind)||!eligible(a)||!eligible(b)||a===b||distance(a.g.position,b.g.position)>12||!G.los(a.g.position,b.g.position)||encounters.size>=5)return null;
 const faction=kind==='faction-dispute'?beginFactionIncident(S(),factionContext(a,b)):null;
 if(kind==='faction-dispute'&&!faction)return null;
 if(faction){const pressure=factionRelation(S(),...faction.factions).pressure;
  faction.presentation=pressure>=7?'scuffle':'argument';faction.contacts=0;factionEvent(faction,'started')}
 G.s.npcEncounterSeq=Math.max(0,Number(G.s.npcEncounterSeq)||0,...(G.s.npcEncounters||[]).map(e=>Number(String(e.id).split('-').at(-1))||0),...(G.dispatch?.missions||[]).map(m=>Number(String(m.encounterId||'').split('-').at(-1))||0))+1;const id='peer-'+G.s.npcEncounterSeq,e={id,kind,a,b,faction,stage:'approach',elapsed:0,stageTime:0,hitClock:0,hits:0,turn:0,lines:pick(kind==='conversation'?chat:argue),speaker:a,line:'',lastGap:distance(a.g.position,b.g.position),affiliationTension:tension(S(),a.rid,b.rid)};
 for(const n of [a,b]){n.encounterId=id;n.activityOverride='npc-'+kind;n.squat=true;n.wait=0}
 encounters.set(id,e);event(e,'started');return e}
function finish(e,reason='completed'){if(!encounters.has(e.id))return;encounters.delete(e.id);
 for(const n of [e.a,e.b])if(n.encounterId===e.id){delete n.encounterId;if(n.activityOverride==='npc-'+e.kind)n.activityOverride=null;n.squat=false;n.wait=1;n.nextSocialAt=T0+(e.kind!=='conversation'?35:12);if(!n.down){n.g.rotation.x=n.g.rotation.z=0;walk(n.g,false,T0)}}
 if(e.faction&&reason!=='save-changed'){e.faction.contacts=e.hits;resolveFaction(e.faction,reason);save()}
 if(reason!=='save-changed'&&(e.kind==='conversation'&&e.stage!=='approach'||e.kind==='conflict'&&e.hits>0)){
  const context=factionContext(e.a,e.b),rivalry=factionRelation(S(),context.factionA,context.factionB),area=factionTerritories(S()).find(z=>z.id===context.zone);
  const localFriction=!!(area?.owner&&context.factionA&&context.factionB&&context.factionA!==context.factionB&&[context.factionA,context.factionB].includes(area.owner)&&rivalry.score<0&&Math.min(e.a.record?.traits?.caution??.5,e.b.record?.traits?.caution??.5)<.65);
  const observedKind=e.kind==='conflict'?'conflict':relation(S(),e.a.rid,e.b.rid)<0||localFriction?'friction':'conversation';
  observeFaction(S(),{...context,id:e.id,kind:observedKind,at:factionState(S()).clock});
  G.population?.interact(e.a.rid,e.b.rid,e.kind);rememberPeer(S(),e.a.rid,e.b.rid,e.kind,G.s.clock);const rows=G.s.npcEncounters??=[];rows.push({id:e.id,kind:e.kind,actors:[e.a.rid,e.b.rid],outcome:reason,hits:e.hits,at:G.s.clock});if(rows.length>60)rows.splice(0,rows.length-60);
  G.events?.emit('resident-interaction',{actors:[e.a.rid,e.b.rid],kind:e.kind,outcome:reason});save();
 }event(e,'finished',{reason,hits:e.hits});
}
const valid=(n,e)=>n?.g?.parent===G.scene&&n.encounterId===e.id&&n.activityOverride==='npc-'+e.kind&&!n.angry&&!n.crew&&!n.calling&&!n.down;
function face(a,b){a.g.rotation.y=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z)}
function approachPeer(a,b,dt,speed){const p=a.g.position,q=b.g.position,d=distance(p,q);if(d<2.6){walk(a.g,false,T0);face(a,b);return}const step=Math.min((d-2.35)*.5,speed*(G.injury?.moveScale(a)??1)*dt);if(step<=0)return;if(G.traffic?.canCross&&!G.traffic.canCross(p,q,{actor:a})){walk(a.g,false,T0);return}const x=p.x,z=p.z;move(p,(q.x-x)/d*step,(q.z-z)/d*step);face(a,b);walk(a.g,distance(p,{x,z})>.01,T0)}
function turn(e,state){e.stage=state;e.stageTime=0;event(e,state)}
function peerTick(e,dt){if(e.stage==='grounded'){
 const {groundActor:actor,groundTarget:target}=e;e.hitClock-=dt;
 if(e.hitClock>0)return;
 if(actor?.g?.parent===G.scene&&!actor.down&&target?.g?.parent===G.scene&&target.down&&!target.emergencyCarried&&!target.dead)G.contextMelee?.perform(actor,target,'Stomp');
 finish(e,'separated-after-fight');return
 }if(!valid(e.a,e)||!valid(e.b,e)){finish(e,e.hits?'injury-or-interruption':'interrupted');return}e.elapsed+=dt;e.stageTime+=dt;const [a,b]=[e.a,e.b],d=distance(a.g.position,b.g.position);
 if(e.elapsed>30||!G.los(a.g.position,b.g.position)){finish(e,'separated');return}
 if(e.stage==='withdraw'){const n=e.withdrawing;if(!n||n.down){finish(e,'separated');return}const p=n.g.position,target=e.retreatPoint,gap=distance(p,target);if(gap<.6||e.stageTime>2.8){finish(e,'withdrew');return}goTo(n.g,target.x,target.z,2.2,dt,.5);if(gap<1.25)G.poseH7?.(n.g,'crouch',.5,.3);return}
 if(e.stage==='approach'){if(d>2.7){approachPeer(a,b,dt,2.3);approachPeer(b,a,dt,2.1);return}turn(e,e.kind!=='conversation'?'argument':'talking');e.speaker=a;e.line=e.lines[0];return}
 if(d>4){turn(e,'approach');return}
 for(const n of [a,b])walk(n.g,false,T0);face(a,b);face(b,a);
 if(e.stage==='talking'||e.stage==='argument'){
  const who=e.stageTime<2.2?a:b;e.speaker=who;e.line=e.lines[who===a?0:1];who.g.arms[1].rotation.x=-.7-Math.abs(Math.sin(T0*4))*.65;
  if(e.stageTime>4.5){if(e.kind==='conversation'||e.faction&&e.faction.presentation!=='scuffle'){finish(e,e.faction?'deescalated':'completed');return}
   if(e.faction){turn(e,'scuffle');e.line='';e.hitClock=.45;return}turn(e,'fight');e.line='';e.hitClock=.4}
  return;
 }
 // High pressure changes the fictional scene, but the interaction remains
 // tightly bounded, nonlethal and distinct from the old generic combat loop.
 if(e.stage==='scuffle'){
  if(e.stageTime>5||e.hits>=2||a.down||b.down||a.dead||b.dead){finish(e,'separated-after-scuffle');return}
  if(d>2.1){goTo(a.g,b.g.position.x,b.g.position.z,1.3,dt,1.95);return}
  e.hitClock-=dt;if(e.hitClock>0)return;const actor=e.hits%2?b:a,target=actor===a?b:a;
  if(G.contextMelee?.perform(actor,target,e.hits?'Backhand':'Slap')){e.hits++;e.faction.contacts=e.hits;e.hitClock=1.25;
   event(e,'hit',{actorId:actor.rid,victimId:target.rid,hits:e.hits,style:'nonlethal'});
   if(e.hits===1)G.report('faction disturbance',actor,actor.g.position,{encounterId:e.id,victimId:target.rid,observedOnly:true});
   if(e.hits>=2){turn(e,'scuffle-end');e.line='Enough.'}
  }return
 }
 if(e.stage==='scuffle-end'){if(e.stageTime>=1)finish(e,'separated-after-scuffle');return}
 if(e.stage==='fight'){if(d>2.1){approachPeer(a,b,dt,2.8);approachPeer(b,a,dt,2.8)}e.hitClock-=dt;if(e.hitClock>0){const n=e.turn%2?a:b;n.g.arms[0].rotation.x=-1.2;n.g.arms[1].rotation.x=-1.2;return}
  if(distance(a.g.position,b.g.position)>2.8)return;const actor=e.turn%2?b:a,target=actor===a?b:a;e.turn++;e.hits++;e.hitClock=.85;actor.g.arms[1].rotation.x=-1.8;
  const style=e.hits%3===1?'Slap':e.hits%3===2?'Backhand':'Punch';
  if(style!=='Punch'&&G.contextMelee?.perform(actor,target,style)){}else{G.worldDamage?.(target,16+(e.hits%2)*4,'npc',{actorId:actor.rid,from:actor.g.position,action:'punch'});G.poseH7?.(actor.g,'melee-punch',1,.35);G.cityAudio?.sfx('punch','',actor.g.position)}
  event(e,'hit',{actorId:actor.rid,victimId:target.rid,hits:e.hits,style});
  if(e.hits===1)G.report('fight',actor,actor.g.position,{encounterId:e.id,victimId:target.rid,observedOnly:true});
  if(target.down&&!target.dead&&!target.emergencyCarried){e.groundActor=actor;e.groundTarget=target;e.hitClock=.52;turn(e,'grounded');return}
  if(e.hits>=4&&e.affiliationTension>0&&target.record?.traits?.caution>.45){const origin=target.g.position,options=[];for(let i=0;i<8;i++){const x=origin.x+Math.cos(i*Math.PI/4)*3,z=origin.z+Math.sin(i*Math.PI/4)*3;if(!G.blocked(x,z,.4,origin.y)&&G.los(origin,{x,y:origin.y,z}))options.push({x,z});}const away=options.sort((u,v)=>distance(v,actor.g.position)-distance(u,actor.g.position))[0];if(away){e.withdrawing=target;e.retreatPoint=away;turn(e,'withdraw');return}}if(e.hits>=7){finish(e,'separated-after-fight');return}
 }
}
function choosePair(kind){const p=me(),all=(G.people||[]).filter(eligible),local=all.filter(n=>distance(n.g.position,p)<70);const ahead=G.populationDirector?.focus?.filter(a=>a.kind==='ahead')||[],nearby=all.filter(n=>ahead.some(a=>distance(n.g.position,a)<Math.min(50,a.radius)));const pool=local.length>=2?local:nearby;let pairs=[];for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){const a=pool[i],b=pool[j],d=distance(a.g.position,b.g.position);if(d<1||d>10||!G.los(a.g.position,b.g.position))continue;if(kind==='faction-dispute'&&!factionOpportunity(S(),factionContext(a,b)))continue;if(kind==='conflict'&&(G.affiliations.of(a.rid)&&G.affiliations.of(b.rid)&&G.affiliations.of(a.rid)!==G.affiliations.of(b.rid)||relation(S(),a.rid,b.rid)>-2||a.record?.traits?.caution>.8&&b.record?.traits?.caution>.8||tension(S(),a.rid,b.rid)<2))continue;pairs.push([a,b,d])}pairs.sort((a,b)=>kind==='conflict'?tension(S(),b[0].rid,b[1].rid)-tension(S(),a[0].rid,a[1].rid)||a[2]-b[2]:a[2]-b[2]);return pairs.length?pick(pairs.slice(0,Math.min(10,pairs.length))):null}
function showPeer(){let hit=null,bd=19;const p=me();for(const e of encounters.values()){if(!e.line||!e.speaker?.g?.visible)continue;const d=distance(p,e.speaker.g.position);if(d<bd){bd=d;hit=e}}
 label.hidden=!hit||!!G.cine||!G.playing;if(!hit||label.hidden)return;const q=hit.speaker.g.position.clone();q.y+=2.7;q.project(G.camera);if(q.z>1||Math.abs(q.x)>1.25||Math.abs(q.y)>1.25){label.hidden=true;return}label.textContent=hit.speaker.name.split(' ')[0]+': '+hit.line;label.style.left=(q.x*.5+.5)*innerWidth+'px';label.style.top=(.5-q.y*.5)*innerHeight+'px'}
G.npcInteractions={get active(){return [...encounters.values()]},start,resolve(id,actorId){const e=encounters.get(id)||[...encounters.values()].find(e=>e.kind!=='conversation'&&(e.a.rid===actorId||e.b.rid===actorId));if(e){finish(e,'police-separated');return true}return false}};
let custodyT=0;const custodyScenes=new Map();
function releaseCustodyScene(q){for(const a of [q.a,q.b,q.guard])if(a?.activityOverride==='faction-custody'||a?.activityOverride==='faction-guard'){a.activityOverride=null;a.g.rotation.x=0;walk(a.g,false,T0);if(a.r){a.offer=null;a.goal=null}}custodyScenes.delete(q.id)}
function custodyWalk(a,p,dt,near=1.9){const pos=a.g.position,d=distance(pos,p);if(d<near){walk(a.g,false,T0);return true}const x=pos.x,z=pos.z,step=Math.min(d-near,1.35*dt);move(pos,(p.x-x)/d*step,(p.z-z)/d*step,.28);a.g.rotation.y=Math.atan2(p.x-x,p.z-z);walk(a.g,distance(pos,{x,z})>.001,T0);return false}
G.factions.presentCustody=(api,dt,t)=>{
 const site=api.site?.id,actors=api.actors,state=factionState(S());if(!site||!api.area||!actors)return;
 for(const q of [...custodyScenes.values()])if(q.site===site&&(!actors.has(q.a.r.id)||!actors.has(q.b.r.id)||state.events.find(e=>e.id===q.id)?.status!=='active'))releaseCustodyScene(q);
 const e=state.events.find(e=>e.status==='active'&&e.scope.startsWith('custody:'+site+':')&&e.actors.every(id=>actors.has(id)));if(!e)return;
 let q=custodyScenes.get(e.id);if(!q){const [a,b]=e.actors.map(id=>actors.get(id));if(a.activityOverride||b.activityOverride||distance(a.g.position,b.g.position)>10||!G.los(a.g.position,b.g.position))return;
  q={id:e.id,site,a,b,guard:null,time:0,sceneTime:0,phase:'meet'};custodyScenes.set(e.id,q);a.activityOverride=b.activityOverride='faction-custody';e.presentation='argument';factionEvent(e,'presented')
 }
 q.time+=dt;const {a,b}=q,d=distance(a.g.position,b.g.position);
 if(!a.g.parent||!b.g.parent||a.r.goal==='released'||b.r.goal==='released'||q.time>16||!G.los(a.g.position,b.g.position)){resolveFaction(e,'deescalated');releaseCustodyScene(q);save();return}
 if(q.phase==='meet'){if(d>2.35){custodyWalk(a,b.g.position,dt,2.05);return}q.phase='argument';q.sceneTime=0}
 q.sceneTime+=dt;face(a,b);face(b,a);walk(a.g,false,t);walk(b.g,false,t);
 if(q.phase==='argument'){const n=q.sceneTime<2?a:b;n.g.arms[1].rotation.x=-.7-Math.abs(Math.sin(t*4))*.45;
  if(q.sceneTime>=3.5){q.phase='contact';q.sceneTime=0;const pressure=factionRelation(S(),...e.factions).pressure;e.presentation=pressure>=7?'scuffle':'argument'}
  return}
 if(q.phase==='contact'){
  if(e.presentation==='scuffle'&&!(e.contacts>0)){// Stylized pose and reaction only; does not modify a custody resident's health.
   G.poseH7?.(a.g,'slap',1,.35);G.poseH7?.(b.g,'slap-reaction',1,.42);e.contacts=1;factionEvent(e,'nonlethal-reaction')
  }
  const guard=api.guard;if(guard?.g?.parent&&(!guard.activityOverride||guard.activityOverride==='faction-guard')){q.guard=guard;guard.activityOverride='faction-guard';const mid={x:(a.g.position.x+b.g.position.x)/2,z:(a.g.position.z+b.g.position.z)/2};const arrived=custodyWalk(guard,mid,dt,2.4);if(arrived){q.phase='guard';q.sceneTime=0;face(guard,a);factionEvent(e,'guard-present')}}
  if(q.sceneTime>6){resolveFaction(e,'deescalated');releaseCustodyScene(q);save()}return
 }
 if(q.phase==='guard'){const guard=q.guard;if(guard){face(guard,a);walk(guard.g,false,t);guard.g.arms[1].rotation.x=-.8}if(q.sceneTime>=2){resolveFaction(e,'guard-separated');releaseCustodyScene(q);save()}}
};
function custodyTick(dt){
 for(const q of [...custodyScenes.values()])if(!q.a.g.parent||!q.b.g.parent){const e=factionState(S()).events.find(e=>e.id===q.id);if(e?.status==='active')resolveFaction(e,'area-changed');releaseCustodyScene(q);save()}
 if((custodyT-=dt)>0)return;custodyT=15;const records=G.prison?.residents?.()||[],state=factionState(S());
 for(const e of state.events.filter(e=>e.scope!=='city'&&e.status==='active'&&state.clock-e.at>=30&&!custodyScenes.has(e.id)))resolveFaction(e,'offscreen-staff-separated');
 const groups=new Map();
 for(const r of records){const p=G.factions.profile(r.residentId??r.id,r);if(!Object.hasOwn(r,'factionId'))r.factionId=p.factionId;r.factionTemperament??=p.temperament;r.risk??=Math.max(p.risk,Number(r.severity)||0);
  if(!p.factionId||!['yard','chow','meal','exercise','leisure','workout','basketball','recreation'].includes(r.goal))continue;
  const scope='custody:'+String(r.site??r.facilityId??r.prisonId??'local')+':'+r.block+':'+r.goal;
  const list=groups.get(scope)||[];list.push(r);groups.set(scope,list)
 }
 for(const [scope,list] of groups){let budget=4;for(let i=0;i<list.length&&budget;i++)for(let j=i+1;j<list.length&&budget;j++){const a=list[i],b=list[j];if(a.factionId===b.factionId)continue;const site=a.site??a.facilityId??a.prisonId??'local',campus=G.prison?.campuses?.get(site)||(G.prison?.site?.id===site?G.prison:null),actorA=campus?.actors?.get(a.id),actorB=campus?.actors?.get(b.id);
  if(campus?.area&&actorA&&actorB&&(distance(actorA.g.position,actorB.g.position)>10||!G.los(actorA.g.position,actorB.g.position)))continue;
  budget--;const context={a:a.id,b:b.id,factionA:a.factionId,factionB:b.factionId,scope};
  const prior=factionRelation(S(),a.factionId,b.factionId),kind=prior.score<0&&(a.risk??0)+(b.risk??0)>=3?'friction':'conversation';
  observeFaction(S(),{...context,id:'custody:'+scope+':'+[a.id,b.id].sort().join(':')+':'+Math.floor(state.clock/15),kind,at:state.clock});
  const e=beginFactionIncident(S(),context);if(e){factionEvent(e,'started');save()}
 }}
}
/* ---------- director ---------- */
let built=false;
G.hooks.push((dt,t)=>{if(!G.playing)return;T0+=dt;
 if(lastSave!==G.s){for(const q of [...custodyScenes.values()])releaseCustodyScene(q);for(const e of [...encounters.values()])finish(e,'save-changed');lastSave=G.s;reports.clear();socialT=4;fightT=30;custodyT=0;T0=0;for(const e of factionState(S()).events.filter(e=>e.status==='active'&&e.scope==='city'))resolveFaction(e,'reload-separated');for(const n of G.people||[])n.nextSocialAt=0}
 advanceFactions(S(),dt);custodyTick(dt);
 if(!built){built=true;hood();[[HALF+30,-60],[HALF+100,-20],[-30,-58],[58,30]].forEach(([x,z])=>makeHomeless(x,z))}
 for(const e of [...encounters.values()])peerTick(e,dt);
 if((socialT-=dt)<=0){socialT=rnd(3.4,6.2);const f=choosePair('faction-dispute'),q=f||choosePair('conversation');if(q)start(f?'faction-dispute':'conversation',q[0],q[1]);else socialT=3}
 if((fightT-=dt)<=0){fightT=rnd(36,75);if(![...encounters.values()].some(e=>e.kind==='conflict')){const q=choosePair('conflict');if(q)start('conflict',q[0],q[1]);else fightT=8}}
 showPeer();for(const [key,at] of reports)if(T0-at>60)reports.delete(key);
 for(const b of bums)b.tick(dt)
});
