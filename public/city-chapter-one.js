// Story mission one, "The Keys Still Fit": a staged opening with its own cast.
// Release -> belongings -> call Tay -> ride home with a reply -> family reunion -> apartment -> done.
// Progress is plain data in G.s.ks, so Continue resumes at the last finished beat.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,save,panel,question} from './city3d.js?v=313';
import {recordPrecinctChoice,tayCountyLines} from './city-precinct-dialogue.js?v=313';
import {makePropertyItem,PROPERTY_POINT} from './city-county-property.js?v=313';
import {spawnCar,cars} from './city-cars.js?v=313';
const COUNTY={x:-88,z:97},CLERK={x:-92.5,z:95},TABLE={x:-90.5,z:96.5},CURB={x:-80,z:110},PICKUP_SIDE={x:CURB.x,z:CURB.z-5};
const ITEMS=[['phone','Old phone','#3b4a55',-.5],['keys','Apartment keys','#d9b23a',0],['wallet','Wallet · $12','#6b4128',.5]];
const holder=new T.Group();holder.name='chapter-one';G.scene.add(holder);
const box=(c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);holder.add(m);return m};
let cast={},props={},ride=null,scene=null,owner=null,travel=null;
const S=()=>G.s,K=()=>S().ks,live=()=>G.jobs?.story?.live===0&&K()&&K().step!=='done';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const actor=(id,shirt,x,z)=>{if(cast[id])return cast[id];const g=person(shirt);holder.add(g);g.position.set(x,0,z);return cast[id]=g};
const face=(g,p)=>g.rotation.y=Math.atan2(p.x-g.position.x,p.z-g.position.z);
function clear(){for(const g of Object.values(cast))g.parent?.remove(g);for(const m of Object.values(props))m.parent?.remove(m);cast={};props={};travel=null;endScene(true);if(ride){G.traffic?.parking?.release(ride);if(G.ride===ride){G.ride=null;G.vehicleSeats?.release(G.hero);G.scene.add(G.hero)}G.scene.remove(ride.g);const i=cars.indexOf(ride);if(i>=0)cars.splice(i,1);ride=null}}
function step(s){K().step=s;save()}
/* ---- staged dialogue: camera on the speaker, tap for the next line, skip at any time ---- */
const css=document.createElement('style');css.textContent=`.ks-scene #acts,.ks-scene #stick,.ks-scene #mission,.ks-scene #radar,.ks-scene #hud,.ks-scene #moreBtn,.ks-scene #menuBtn,.ks-scene #weaponBtn,.ks-scene #cityViewToggle,.ks-scene #say,.ks-scene #policeHud,.ks-scene #tray{display:none!important}
#ksBox{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(620px,94vw);z-index:19;background:#000d;border:1px solid #fff3;border-radius:14px;color:#fff;padding:12px 16px;font:700 16px Georgia}#ksBox b{display:block;color:#ffc93c;font:900 12px system-ui;letter-spacing:2px;margin-bottom:4px}#ksBox button{float:right;margin-top:6px;padding:6px 10px}`;document.head.append(css);
const ui=document.createElement('div');ui.id='ksBox';ui.hidden=true;document.body.append(ui);
// Local OS voices are optional, use subtitles as the authoritative fallback.
// No network TTS, background radio, or scanner voice is started by the story.
let storyVoice=null;
function stopStoryVoice(){if(!storyVoice)return;storyVoice=null;try{globalThis.speechSynthesis?.cancel()}catch{}}
function speakStory(who,text){stopStoryVoice();const engine=globalThis.speechSynthesis,Speech=globalThis.SpeechSynthesisUtterance,s=G.s.settings||{};if(!engine||!Speech||engine.speaking||document.hidden||s.sfxEnabled===false)return;const volume=Math.max(0,Math.min(1,(Number(s.master??100)/100)*(Number(s.sfx??85)/100)));if(!volume)return;try{const voices=engine.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang));if(!voices.length)return;const u=new Speech(text);u.voice=voices[(who==='Tay'?1:0)%voices.length];u.lang=u.voice.lang;u.rate=who==='Tay'?1.02:.97;u.pitch=who==='Tay'?1.03:who==='Mael'?.86:1.0;u.volume=volume;storyVoice=u;u.onend=u.onerror=()=>{if(storyVoice===u)storyVoice=null};engine.speak(u)}catch{storyVoice=null}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopStoryVoice()});
function play(lines,then,{camera=true,key=null,index=0}={}){endScene(true);scene={lines,i:Math.max(0,Math.min(lines.length-1,index)),then,camera,key,oldBusy:!!G.doorBusy};document.body.classList.add('ks-scene');G.resetMovement?.();G.doorBusy=true;show();G.syncCinematic?.()}
function show(){const [who,text,g]=scene.lines[scene.i],name=document.createElement('b'),line=document.createElement('div'),skip=document.createElement('button');name.textContent=who.toUpperCase();line.textContent=text;skip.type='button';skip.textContent=scene.i+1<scene.lines.length?'Skip scene':'Continue';skip.onclick=e=>{e.stopPropagation();endScene()};ui.replaceChildren(name,line,skip);ui.hidden=false;scene.left=Math.min(9.5,Math.max(2.9,text.split(/\s+/).length*.39+1.0));scene.who=g||(who==='Mael'?G.hero:cast[who]);speakStory(who,text)}
function next(){if(!scene)return;if(++scene.i>=scene.lines.length)endScene();else show()}
ui.onclick=next;
function endScene(silent){if(!scene)return;stopStoryVoice();const s=scene;scene=null;ui.hidden=true;document.body.classList.remove('ks-scene');G.doorBusy=s.oldBusy;G.syncCinematic?.();if(!silent)s.then?.()}
// Camera ownership is exclusive to the cinematic pass. During Tay's
// moving vehicle dialogue use a stable exterior follow shot, not a camera through the roof.
const frameShot=dt=>{if(!scene)return;const car=G.ride?.ks?G.ride:null,speaker=scene.who||G.hero;if(car&&!scene.camera){G.cinematicShot?.(dt,'chapter-one-car',car.g,{heading:car.g.rotation.y+Math.PI*.72,range:6.4,height:3.0,lookHeight:.75});return}
 G.cinematicShot?.(dt,'chapter-one-'+speaker.uuid,speaker,{heading:speaker.rotation.y+.55,range:3.4,height:2.25,lookHeight:1.54})};
G.chapterOneCinematic={view:frameShot,get active(){return !!scene},get speaker(){return G.ride?.ks&&!scene?.camera?G.ride.g:scene?.who||G.hero}};
/* ---- the beats ---- */
function countyPoint(x,z){const m=G.cityLandmarks?.load?.('prison');return m?G.cityLandmarks.pointIn(m,x,z):{x:TABLE.x+x+2,z:TABLE.z+z-2.1}}
function belongingsPoint(dx=0){return countyPoint(PROPERTY_POINT.x+dx,PROPERTY_POINT.z)}
function stageCounty(){const k=K();if(k.releaseLayout===2||!G.cityLandmarks?.load)return;const m=G.cityLandmarks.load('prison');if(!m)return;const p=G.cityLandmarks.pointIn(m,0,5);G.hero.position.set(p.x,0,p.z);k.releaseLayout=2;save()}
function setupRelease(){const k=K();stageCounty();const c=G.cityLandmarks?.load?countyPoint(-3.5,.9):CLERK,desk=belongingsPoint();actor('Clerk','#24344a',c.x,c.z);face(cast.Clerk,desk);if(!props.table){const room=G.cityLandmarks?.roomById?.('prison');if(room?.propertyCounter){props.table=new T.Group();props.table.name='County release items';holder.add(props.table)}else props.table=box('#6b5a48',desk.x,.5,desk.z,1.8,1,.8);for(const [id,,,dx] of ITEMS)if(!k.got.includes(id)){const p=belongingsPoint(dx),item=makePropertyItem(id);item.position.set(p.x,room?.propertyCounter?.surface||1.1,p.z);holder.add(item);props[id]=item}}}
function pickUp(id,name){const k=K();if(k.got.includes(id))return;k.got.push(id);props[id]?.parent?.remove(props[id]);delete props[id];G.hero.arms[1].rotation.x=-1.4;say('Picked up: '+name,2);save();
 if(k.got.length===ITEMS.length){step('call');play([['Clerk','That is everything on the sheet. Sign, and try not to come back.'],['Mael','Tay said he’d be out front. He ain’t.']],()=>countyChoice())}}
function countyChoice(){if(S().countyPrecinctChoice)return;const ask=G.question||panel,choose=choice=>{const r=recordPrecinctChoice(S(),{context:'county-release',choice,once:true});if(r){G.events?.emit?.('precinct-conversation',r);save();say(r.line)}};ask('County Lockup · Release desk','Clerk: Your belongings are accounted for. Anything else before you go?',[['Thank the clerk',()=>choose('cooperate')],['Decline and leave respectfully',()=>choose('decline')],['Respond rudely',()=>choose('rude')]],{speaker:cast.Clerk,tag:'COUNTY • RELEASE',dismissible:true})}
function callTay(){G.hero.arms[0].rotation.x=-2.2;play([['Tay','Cuz?! They let you out already?'],['Mael','Four years ain’t “already”.'],...tayCountyLines(S()),['Tay','I’m two blocks off. Somebody double parked me. Walk to the curb.'],['Mael','Some things don’t change.']],()=>step('wait'),{camera:false})}
function makeRide(){if(ride)return ride;const old=K()?.step==='wait'?K().pickupResume:null,start=G.traffic.nearest({x:CURB.x+34,z:CURB.z})?.q||{x:CURB.x+34,z:CURB.z};ride=spawnCar(1,'#1f9b8b',Number.isFinite(old?.x+old?.z)?old.x:start.x,Number.isFinite(old?.x+old?.z)?old.z:start.z-2.3);ride.g.rotation.y=Number.isFinite(old?.yaw)?old.yaw:-Math.PI/2;ride.parked=true;ride.mine=true;ride.ks=true;ride.trafficRetained=true;const tay=actor('Tay','#3c6e4a',0,0);ride.driver=tay;ride.g.add(tay);G.vehicleSeats?.fit(ride,tay,'driver');G.skinVehicle?.(ride);if(old?.spaceId&&old.parked)G.traffic.parking.restore(ride,old.spaceId);return ride}
function drive(to,speed,dt){return G.traffic.stepVehicle(ride,to,dt,speed,{points:travel?.path||[]})==='arrived'}
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>-800&&p.x<500&&p.z>-800&&p.z<250;
function ridePath(from){const end=PLACES.home.door,slot=G.traffic.parking.request(ride,end);return slot?G.traffic.parking.state(ride)?.path||[]:G.traffic.laneRoute(from,end)}
function attachRide(){G.resetMovement?.();G.ride=ride;ride.g.add(G.hero);G.vehicleSeats?.fit(ride,G.hero,'front');ride.parked=G.traffic.parking.state(ride)?.phase==='parked'}
function checkpointRide(){if(!ride||!travel||!K())return;const p=ride.g.position,park=G.traffic.parking.state(ride);K().rideResume={v:3,x:p.x,z:p.z,yaw:ride.g.rotation.y,spaceId:park?.slot.id,parked:park?.phase==='parked',t:Math.max(0,Math.min(300,travel.t)),said:Math.max(0,Math.min(ROAD.length,travel.said)),beat:Number.isInteger(scene?.key)?{id:scene.key,line:scene.i}:null,path:travel.path.filter(finitePoint).slice(0,160).map(q=>({x:q.x,z:q.z}))}}
function restoreRide(){const old=K().rideResume,at=finitePoint(old)?old:finitePoint(S())?S():CURB;makeRide();ride.g.position.set(at.x,0,at.z);ride.g.rotation.y=Number.isFinite(old?.yaw)?old.yaw:0;if(old?.v>=2&&old.parked&&old.spaceId)G.traffic.parking.restore(ride,old.spaceId);
 travel={path:ridePath(ride.g.position),t:Number.isFinite(old?.t)?Math.max(0,Math.min(300,old.t)):0,said:old?.v===3&&Number.isInteger(old.said)?Math.max(0,Math.min(ROAD.length,old.said)):0};attachRide();if(old?.v===3&&Number.isInteger(old.beat?.id)&&ROAD[old.beat.id]&&old.beat.id===travel.said)roadBeat(old.beat.id,old.beat.line);else if(travel.said>=ROAD.length&&!K().reply)reply();checkpointRide();say('Continuing the ride with Tay.',2)}
function getIn(){G.traffic.parking.release(ride);delete K().pickupResume;attachRide();travel={path:ridePath(ride.g.position),t:0,said:0};checkpointRide();step('ride');roadBeat(0)}
// Spoken during the real drive. Local origin: a kindness returned by an elder,
// not a claim about Haitian spiritual practice or a general supernatural rule.
const ROAD=[
 [0,[['Tay','Look at you, cuz. Four whole years. How you holding up?'],['Mael','Still here. I had somebody looking out for me in there.']]],
 [8,[['Tay','What you mean, somebody looking out?'],['Mael','Old Haitian man named Joël. His hands hurt, so I carried his tray and checked on him.'],['Mael','Before I left, he said, “Mwen pa bliye sa ou fè pou mwen.” I haven’t forgotten what you did for me.'],['Mael','He called it a gift. Said whenever life knocked me down, I’d find my way back. I thought he put a hex on me.'],['Tay','A hex? Man, does it cover these hospital bills too?'],['Mael','Nah. I should’ve asked for that in writing. I’m still going to be careful.'],['Tay','You better be. Mama wants you home, not in another waiting room.']]],
 [32,[['Tay','Look around. Barbershop’s gone. Mr. Ellis moved down to his daughter.'],['Mael','He cut my hair since I was six. This block feels different.'],['Tay','Rent went up on the whole block. Mama’s checking that notice every morning.'],['Mael','We’ll figure it out. I ain’t come home to watch her struggle.']]]];
function roadBeat(id,index=0){const beat=ROAD[id];if(!travel||!beat)return;play(beat[1],()=>{if(!travel)return;travel.said=Math.max(travel.said,id+1);if(id===1){K().giftKnown=true;S().prisonGift={v:1,witness:'Joël',revealed:true,recoveries:Math.max(0,Number(S().prisonGift?.recoveries)||0)}}checkpointRide();save();if(travel.said===ROAD.length&&!K().reply)reply()},{camera:false,key:id,index});checkpointRide();save()}
function reply(){if(K().reply||G.cinematicQuestion?.active)return;question('Tay: “So what you gonna say to them?”','',[
 ['“That I’m sorry. I mean it.”',()=>{if(K().reply)return;K().reply='sorry';S().rep+=1;save();play([['Mael','That I’m sorry. I mean it.'],['Tay','Say it to Mama just like that.']],null,{camera:false})}],
 ['“That I’m here to handle business.”',()=>{if(K().reply)return;K().reply='business';save();play([['Mael','That I’m here to handle business.'],['Tay','Tasha gon’ love that one.']],null,{camera:false})}]],{speaker:()=>cast.Tay,tag:'Chapter 1 • The Keys Still Fit'})}
function arrive(){const home=PLACES.home.door,spot=G.vehiclePhysics?.sideAccess(ride,null,2.2);if(!spot)return;G.ride=null;ride.roll=0;ride.parked=true;G.vehicleSeats?.release(G.hero);G.scene.add(G.hero);G.hero.position.copy(spot.q);G.hero.legs.forEach(l=>l.rotation.x=0);
 delete ride.storyCruiseCap;const tay=cast.Tay;G.vehicleSeats?.release(tay);ride.driver=null;holder.add(tay);const other=G.vehiclePhysics?.sideAccess(ride,null,2.8)?.q||spot.q.clone();tay.position.copy(other);tay.legs.forEach(l=>l.rotation.x=0);tay.arms.forEach(a=>a.rotation.x=0);face(tay,G.hero.position);travel=null;delete K().rideResume;step('arrive');
 play([['Tay','Home. Your key still work, I checked.'],['Tay','Go on up. I’ll bring your bag.']],null)}
const homeInside=()=>G.homeApartment?.contains?G.homeApartment.contains(G.hero):G.cityLandmarks?.insideLandmark?G.cityLandmarks.insideLandmark('home'):G.hero.position.x>500;
const homeBuildingInside=()=>!!G.cityLandmarks?.insideLandmark?.('home');
function homeApproach(text){const d=PLACES.home.door,p=homeBuildingInside()?G.homeApartment?.entry?.()||d:d;return {text:homeBuildingInside()?'Find Mama’s apartment door through the lobby · '+text:text,x:p.x,z:p.z}}
function homeApproachAction(h){if(homeBuildingInside()){const p=G.homeApartment?.entry?.();return p&&dist(h,p)<2.1?{label:'Open apartment door',run:()=>G.homeApartment.openUnit()}:null}const d=PLACES.home.door;return dist(h,d)<4.5?{label:'Go inside',run:()=>G.shop.enter('home')}:null}
function homePoint(x,z){const unit=G.homeApartment?.point?.(x,z);if(unit)return unit;const m=G.shop?.rooms?.home;if(!m)return {x:PLACES.home.door.x,z:PLACES.home.door.z};return G.cityLandmarks?.pointIn?.(m,x,z)||{x:m.x+x,z:(m.z||0)+z}}
function homeActor(name,shirt,x,z){const p=homePoint(x,z),g=actor(name,shirt,p.x,p.z);holder.add(g);g.position.set(p.x,p.y||0,p.z);face(g,G.hero.position);return g}
function homeCast(){return [homeActor('Mama','#7a3fa0',-1.5,-.2),homeActor('Tasha','#c4323f',1.7,.6),homeActor('Tay','#3c6e4a',1.6,4.4)]}
function reunion(){const sorry=K().reply==='sorry';homeCast();face(G.hero,cast.Mama.position);
 play([['Mama','Mael.'],['Mama','You got thin. Come here.'],['Mael','Hey, Mama.'],['Tasha','So you just walk in? Four years, two letters.'],
  ...(sorry?[['Mael','I’m sorry, Tash. I should’ve wrote.'],['Tasha','…Yeah. You should have.']]:[['Mael','I’m here now. I’m gonna handle things.'],['Tasha','Handle things. That’s what you said last time.']]),
  ['Mama','Both of you, not tonight. Rent is due Friday and I am short.'],['Mael','How short?'],['Mama','Twenty-five hundred still owing. I can’t cover it all by Friday. Help me put these groceries up, then we talk.']],()=>{step('choice');choose()})}
function choose(){if(!homeInside()||K().help||G.cinematicQuestion?.active)return;question('Mama is waiting',' The grocery bags are on the table and Tasha still won’t look at you.',[
 ['Help with the groceries',()=>{if(K().help)return;K().help='groceries';S().rep+=1;step('explore');play([['Mama','Look at you, remembering where the rice go.'],['Tasha','Don’t get used to the applause.']],null)}],
 ['Talk to Tasha first',()=>{if(K().help)return;K().help='tasha';step('explore');play([['Mael','What I miss, Tash?'],['Tasha','I work nights now. Somebody had to.'],['Mael','Not by yourself no more.'],['Tasha','We’ll see.']],null)}]],{speaker:()=>cast.Mama,tag:'Chapter 1 • The Keys Still Fit'})}
const LOOK=[['bed','Your old bed',-4,-4,[['Mael','Same blanket. She washed it.']]],['closet','Your closet',-.5,-4.8,[['Mael','Nothing fits. Kept every bit of it anyway.']]],
 ['table','Sit with Mama',2.4,-.4,[['Mama','I’ve got the notice by the phone. We need $2,500 to cover it. Please bring what you earn, but don’t put yourself in trouble.'],['Mael','I hear you.'],['Mama','Tay knows people paying for honest work. Start there.']]]];
function finish(){if(!homeInside())return;const s=S(),k=K();s.contacts||=[];for(const n of ['Mama','Dad','Tasha','Tay'])if(!s.contacts.includes(n))s.contacts.push(n);G.contactsBook?.remember({name:'Dad',source:'story',place:'Mama’s apartment · family introduction',channel:'number'});step('done');
 play([['Mama','Your dad said to call when you get settled. I saved his number in your phone.'],['Tasha',k.help==='tasha'?'Hey. Text me when you got something real.':'Mama’s smiling. Don’t mess that up.'],['Tay','When you’re ready, check the mission journal. Dre needs help with crates, and Manny has deliveries. Real work, real pay.']],()=>{for(const id of ['Mama','Tasha','Tay','Clerk']){cast[id]?.parent?.remove(cast[id]);delete cast[id]}say('Safehouse unlocked. Contacts: Mama, Tasha, Tay.',5)})}
/* ---- director ---- */
G.hooks.push((dt,t)=>{
 if(!G.playing||!G.jobs?.story)return;
 if(owner!==S()){clear();owner=S()}
 // A brand-new game starts straight in the story.
 if(G.freshGame&&!S().ks&&!G.cine&&G.hero.position.x<500){G.freshGame=false;if(!(S().mission>0)&&G.jobs.story.live<0){G.jobs.story.mark(0);G.jobs.story.begin(0)}}
 if(!live()){if(scene||Object.keys(cast).length){if(!scene)clear()}return tickScene(dt)}
 const k=K(),h=G.hero.position;
 if(k.step==='ride'&&!travel){restoreRide()}
 if(k.step==='release'||k.step==='call')setupRelease();
 let goal=null,action=null;
 if(k.step==='release'){const desk=belongingsPoint();goal={text:`Collect your belongings · ${k.got.length}/3`,x:desk.x,z:desk.z};for(const [id,name,,dx] of ITEMS){const p=belongingsPoint(dx);if(!k.got.includes(id)&&dist(h,p)<2.6){action={label:'Take '+name,run:()=>pickUp(id,name)};break}}}
 else if(k.step==='call'){goal={text:'Call Tay on your old phone',x:CURB.x,z:CURB.z};action={label:'Call Tay',run:callTay}}
 else if(k.step==='wait'){makeRide();const slot=G.traffic.parking.request(ride,PICKUP_SIDE),r=slot?G.traffic.parking.step(ride,dt):'unavailable',there=r==='parked';const wasParked=k.pickupResume?.parked;k.pickupResume={x:ride.g.position.x,z:ride.g.position.z,yaw:ride.g.rotation.y,spaceId:slot?.id,parked:there};if(there&&!wasParked)save();const shoulder=slot?{x:slot.x-Math.cos(slot.yaw)*2.4,z:slot.z+Math.sin(slot.yaw)*2.4}:null,dest=shoulder&&!G.blocked(shoulder.x,shoulder.z,.45)?shoulder:slot||PICKUP_SIDE;goal={text:there?'Get in with Tay':'Walk to the curb · Tay is pulling up',x:dest.x,z:dest.z};if(there&&dist(h,ride.g.position)<5.5)action={label:'Get in',run:getIn}}
 else if(k.step==='ride'){goal={text:'Riding home with Tay',x:PLACES.home.door.x,z:PLACES.home.door.z};G.action=null;
  // Tay actually uses the road planner while he talks. He gets a lower cruise
  // cap during dialogue/questions, but still stops for traffic, then resumes a
  // slightly quicker pace when conversation ends. No teleport or fake route.
  const talking=!!scene||!!G.cinematicQuestion?.active,cap=talking?6.0:12.5;ride.storyCruiseCap=cap;travel.t+=dt;
  let park=G.traffic.parking.state(ride);if(!park){const slot=G.traffic.parking.request(ride,PLACES.home.door);park=slot&&G.traffic.parking.state(ride);if(park)travel.path=park.path}
  const r=park?G.traffic.parking.step(ride,dt):'unavailable';if(r==='unavailable'){const p=travel.path[0];if(p&&drive(p,cap,dt))travel.path.shift()}
  const beat=ROAD[travel.said];if(beat&&!talking&&(travel.t>=beat[0]||r==='parked'))roadBeat(travel.said);
  if(r==='parked'&&!scene&&document.getElementById('panel').hidden&&travel.said>=ROAD.length){if(!k.reply)reply();else arrive()}
  if(travel)checkpointRide()}

 else if(k.step==='arrive'){const d=PLACES.home.door;goal=homeApproach('Go inside your apartment');if(homeInside()&&!G.cityLandmarks?.busy){step('reunion')}else action=homeApproachAction(h)}
 else if(k.step==='reunion'){if(homeInside()&&!scene&&!G.cityLandmarks?.busy)reunion();else if(!homeInside())step('arrive')}
 else if(k.step==='choice'){if(!homeInside()){const d=PLACES.home.door;goal=homeApproach('Head back inside');action=homeApproachAction(h)}else if(!scene&&document.getElementById('panel').hidden){homeCast();choose()}}
 else if(k.step==='explore'){if(!homeInside()){const d=PLACES.home.door;goal=homeApproach('Head back inside');action=homeApproachAction(h)}else{homeActor('Mama','#7a3fa0',2.4,-.4);const next=LOOK.find(l=>!k.seen.includes(l[0]));if(next){const point=homePoint(next[2],next[3]);goal={text:`Look around your apartment · ${k.seen.length}/3`,x:point.x,z:point.z};for(const [id,label,x,z,lines] of LOOK){const p=homePoint(x,z);if(!k.seen.includes(id)&&dist(h,p)<2.6){action={label,run:()=>{if(!homeInside()||k.seen.includes(id))return;k.seen.push(id);save();play(lines,k.seen.length===LOOK.length?finish:null,{camera:id==='table'})}};break}}}else if(!scene)finish()}}
 if(goal&&(G.objective?.text!==goal.text+' · The Keys Still Fit'))G.markMissionObjective?.({...goal,text:goal.text+' · The Keys Still Fit'});
 G.storyAction=action&&!scene?action:null;if(G.storyAction&&!G.car)G.action=G.storyAction;
 tickScene(dt);
});
function tickScene(dt){if(!scene)return;if((scene.left-=dt)<=0)next();else if(scene.who?.arms&&scene.who!==G.hero)scene.who.arms[0].rotation.x=-.5-Math.abs(Math.sin(scene.left*3))*.5}
function install(){const m=G.jobs?.story?.list?.[0];if(!m)return false;Object.assign(m,{name:'The Keys Still Fit',scripted:true,intro:['Four years gone. Your keys still fit.'],to:()=>COUNTY,
 start(){clear();S().ks={step:'release',got:[],seen:[],reply:null,help:null};owner=S()},done:()=>S().ks?.step==='done'&&!scene});return true}
install();
G.chapterOne={get state(){return K()},get scene(){return scene?{line:scene.lines[scene.i],i:scene.i,n:scene.lines.length}:null},next,skip:()=>endScene(),get ride(){return ride},homePoint,homeInside,belongingsPoint,cast:()=>cast};
