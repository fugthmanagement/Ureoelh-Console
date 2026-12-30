// Story mission one, "The Keys Still Fit": a staged opening with its own cast.
// Release -> belongings -> call Tay -> ride home with a reply -> family reunion -> apartment -> done.
// Progress is plain data in G.s.ks, so Continue resumes at the last finished beat.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,save,panel} from './city3d.js?v=304';
import {spawnCar,cars} from './city-cars.js?v=304';
const COUNTY={x:-88,z:97},CLERK={x:-92.5,z:95},TABLE={x:-90.5,z:96.5},CURB={x:-80,z:110};
const ITEMS=[['phone','Old phone','#3b4a55',-.5],['keys','Apartment keys','#d9b23a',0],['wallet','Wallet · $12','#6b4128',.5]];
const holder=new T.Group();holder.name='chapter-one';G.scene.add(holder);
const box=(c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);holder.add(m);return m};
let cast={},props={},ride=null,scene=null,owner=null,travel=null;
const S=()=>G.s,K=()=>S().ks,live=()=>G.jobs?.story?.live===0&&K()&&K().step!=='done';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const actor=(id,shirt,x,z)=>{if(cast[id])return cast[id];const g=person(shirt);holder.add(g);g.position.set(x,0,z);return cast[id]=g};
const face=(g,p)=>g.rotation.y=Math.atan2(p.x-g.position.x,p.z-g.position.z);
function clear(){for(const g of Object.values(cast))g.parent?.remove(g);for(const m of Object.values(props))m.parent?.remove(m);cast={};props={};travel=null;endScene(true);if(ride){if(G.ride===ride){G.ride=null;G.scene.add(G.hero)}G.scene.remove(ride.g);const i=cars.indexOf(ride);if(i>=0)cars.splice(i,1);ride=null}}
function step(s){K().step=s;save()}
/* ---- staged dialogue: camera on the speaker, tap for the next line, skip at any time ---- */
const css=document.createElement('style');css.textContent=`.ks-scene #acts,.ks-scene #stick,.ks-scene #mission,.ks-scene #radar,.ks-scene #hud,.ks-scene #moreBtn,.ks-scene #menuBtn,.ks-scene #weaponBtn,.ks-scene #cityViewToggle,.ks-scene #say,.ks-scene #policeHud,.ks-scene #tray{display:none!important}
#ksBox{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(620px,94vw);z-index:19;background:#000d;border:1px solid #fff3;border-radius:14px;color:#fff;padding:12px 16px;font:700 16px Georgia}#ksBox b{display:block;color:#ffc93c;font:900 12px system-ui;letter-spacing:2px;margin-bottom:4px}#ksBox button{float:right;margin-top:6px;padding:6px 10px}`;document.head.append(css);
const ui=document.createElement('div');ui.id='ksBox';ui.hidden=true;document.body.append(ui);
function play(lines,then,{camera=true}={}){endScene(true);scene={lines,i:0,then,camera};if(camera){document.body.classList.add('ks-scene');G.resetMovement?.();G.doorBusy=true}show()}
function show(){const [who,text,g]=scene.lines[scene.i],name=document.createElement('b'),line=document.createElement('div'),skip=document.createElement('button');name.textContent=who.toUpperCase();line.textContent=text;skip.type='button';skip.textContent=scene.i+1<scene.lines.length?'Skip scene':'Continue';skip.onclick=e=>{e.stopPropagation();endScene()};ui.replaceChildren(name,line,skip);ui.hidden=false;scene.left=Math.max(3.5,text.length*.07);scene.who=g||(who==='Mael'?G.hero:cast[who])}
function next(){if(!scene)return;if(++scene.i>=scene.lines.length)endScene();else show()}
ui.onclick=next;
function endScene(silent){if(!scene)return;const s=scene;scene=null;ui.hidden=true;document.body.classList.remove('ks-scene');if(s.camera)G.doorBusy=false;if(!silent)s.then?.()}
// Frame the speaker from the listener's side.
const view=G.view,look=new T.Vector3(),eye=new T.Vector3();
const frameShot=(dt,...a)=>{view?.(dt,...a);if(!scene?.camera||!scene.who)return;const s=scene.who.getWorldPosition(look),yaw=scene.who.rotation.y+.55;G.hero.visible=true;eye.set(s.x+Math.sin(yaw)*3.4,s.y+2.3,s.z+Math.cos(yaw)*3.4);look.y+=1.6;G.camera.position.lerp(eye,1-Math.exp(-dt*6));G.camera.lookAt(look)};
let wrapped=null;
/* ---- the beats ---- */
function countyPoint(x,z){const m=G.cityLandmarks?.load?.('prison');return m?G.cityLandmarks.pointIn(m,x,z):{x:TABLE.x+x+2,z:TABLE.z+z-2.1}}
function belongingsPoint(dx=0){return countyPoint(-2+dx,2.1)}
function stageCounty(){const k=K();if(k.releaseLayout===2||!G.cityLandmarks?.load)return;const m=G.cityLandmarks.load('prison');if(!m)return;const p=G.cityLandmarks.pointIn(m,0,5);G.hero.position.set(p.x,0,p.z);k.releaseLayout=2;save()}
function setupRelease(){const k=K();stageCounty();const c=G.cityLandmarks?.load?countyPoint(-3.5,.9):CLERK,desk=belongingsPoint();actor('Clerk','#24344a',c.x,c.z);face(cast.Clerk,desk);if(!props.table){props.table=box('#6b5a48',desk.x,.5,desk.z,1.8,1,.8);for(const [id,,c,dx] of ITEMS)if(!k.got.includes(id)){const p=belongingsPoint(dx);props[id]=box(c,p.x,1.1,p.z,.28,.16,.36)}}}
function pickUp(id,name){const k=K();if(k.got.includes(id))return;k.got.push(id);props[id]?.parent?.remove(props[id]);delete props[id];G.hero.arms[1].rotation.x=-1.4;say('Picked up: '+name,2);save();
 if(k.got.length===ITEMS.length){step('call');play([['Clerk','That is everything on the sheet. Sign, and try not to come back.'],['Mael','Wasn’t planning on it.'],['Mael','Tay said he’d be out front. He ain’t.']],null)}}
function callTay(){G.hero.arms[0].rotation.x=-2.2;play([['Tay','Cuz?! They let you out already?'],['Mael','Four years ain’t “already”.'],['Tay','I’m two blocks off. Somebody double parked me. Walk to the curb.'],['Mael','Some things don’t change.']],()=>step('wait'),{camera:false})}
function makeRide(){if(ride)return ride;ride=spawnCar(1,'#1f9b8b',CURB.x,CURB.z+34);ride.parked=true;ride.mine=true;ride.ks=true;const tay=actor('Tay','#3c6e4a',0,0);ride.g.add(tay);tay.position.set(-.4,-.7,0);tay.legs.forEach(l=>l.rotation.x=-1.4);tay.arms.forEach(a=>a.rotation.x=-1.1);G.skinVehicle?.(ride);return ride}
function drive(to,speed,dt){const p=ride.g.position,dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);if(d<.4)return true;const n=Math.min(d,speed*dt);p.x+=dx/d*n;p.z+=dz/d*n;ride.g.rotation.y=Math.atan2(dx,dz);ride.roll=speed;return false}
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>-800&&p.x<500&&p.z>-800&&p.z<250;
function ridePath(from){const home=PLACES.home.door,end={x:home.x,z:home.z+8},path=G.traffic?.laneRoute?.({x:from.x,z:from.z},end)||[];return path.length?[...path,end]:[{x:home.x,z:from.z},end]}
function attachRide(){G.resetMovement?.();G.ride=ride;ride.g.add(G.hero);G.hero.position.set(.48,-.7,-.2);G.hero.rotation.set(0,0,0);G.hero.legs.forEach(l=>l.rotation.x=-1.4)}
function checkpointRide(){if(!ride||!travel||!K())return;const p=ride.g.position;K().rideResume={v:1,x:p.x,z:p.z,yaw:ride.g.rotation.y,t:Math.max(0,Math.min(180,travel.t)),said:Math.max(0,Math.min(ROAD.length,travel.said)),paused:Math.max(0,Math.min(8,travel.paused)),path:travel.path.filter(finitePoint).slice(0,160).map(q=>({x:q.x,z:q.z}))}}
function restoreRide(){const old=K().rideResume,at=finitePoint(old)?old:finitePoint(S())?S():CURB;makeRide();ride.g.position.set(at.x,0,at.z);ride.g.rotation.y=Number.isFinite(old?.yaw)?old.yaw:0;const p=old?.v===1&&Array.isArray(old.path)?old.path.filter(finitePoint).slice(0,160):[];travel={path:p.length?p:ridePath(ride.g.position),t:Number.isFinite(old?.t)?Math.max(0,Math.min(180,old.t)):0,said:Number.isInteger(old?.said)?Math.max(0,Math.min(ROAD.length,old.said)):0,paused:Number.isFinite(old?.paused)?Math.max(0,Math.min(8,old.paused)):0};attachRide();checkpointRide();if(travel.said>0&&!K().reply)reply();say('Continuing the ride with Tay.',2)}
function getIn(){attachRide();travel={path:ridePath(ride.g.position),t:0,said:0,paused:0};checkpointRide();step('ride');
 play([['Tay','Look at you. Prison arms and everything.'],['Mael','Drive, Tay.']],null,{camera:false})}
const ROAD=[
 [8,[['Tay','Barbershop’s gone. Mr. Ellis moved down to his daughter.'],['Mael','He cut my hair since I was six.'],['Tay','Rent went up on the whole block. Yours too. Friday’s coming.']]],
 [20,[['Tay','Delivery truck. Hold on… neighbor’s waving us around.'],['Neighbor','Is that Mael? Boy, your mama know you out?'],['Mael','She about to.']]]];
function reply(){panel('Tay: “So what you gonna say to them?”','',[
 ['“That I’m sorry. I mean it.”',()=>{K().reply='sorry';S().rep+=1;save();play([['Mael','That I’m sorry. I mean it.'],['Tay','Say it to Mama just like that.']],null,{camera:false})}],
 ['“That I’m here to handle business.”',()=>{K().reply='business';save();play([['Mael','That I’m here to handle business.'],['Tay','Tasha gon’ love that one.']],null,{camera:false})}]])}
function arrive(){const home=PLACES.home.door;G.ride=null;ride.roll=0;G.scene.add(G.hero);G.hero.position.set(home.x+2,0,home.z+6);G.hero.legs.forEach(l=>l.rotation.x=0);
 const tay=cast.Tay;holder.add(tay);tay.position.set(home.x-1,0,home.z+6);tay.legs.forEach(l=>l.rotation.x=0);tay.arms.forEach(a=>a.rotation.x=0);face(tay,G.hero.position);travel=null;delete K().rideResume;step('arrive');
 play([['Tay','Home. Your key still work, I checked.'],['Tay','Go on up. I’ll bring your bag.']],null)}
const homeInside=()=>G.cityLandmarks?.insideLandmark?G.cityLandmarks.insideLandmark('home'):G.hero.position.x>500;
function homePoint(x,z){const m=G.shop?.rooms?.home;if(!m)return {x:PLACES.home.door.x,z:PLACES.home.door.z};return G.cityLandmarks?.pointIn?.(m,x,z)||{x:m.x+x,z:(m.z||0)+z}}
function homeActor(name,shirt,x,z){const p=homePoint(x,z),g=actor(name,shirt,p.x,p.z);holder.add(g);g.position.set(p.x,0,p.z);face(g,G.hero.position);return g}
function homeCast(){return [homeActor('Mama','#7a3fa0',-1.5,-.2),homeActor('Tasha','#c4323f',1.7,.6),homeActor('Tay','#3c6e4a',1.6,4.4)]}
function reunion(){const sorry=K().reply==='sorry';const p=homePoint(0,3.4);G.hero.position.set(p.x,0,p.z);G.hero.rotation.y=Math.PI;homeCast();
 play([['Mama','Mael.'],['Mama','You got thin. Come here.'],['Mael','Hey, Mama.'],['Tasha','So you just walk in? Four years, two letters.'],
  ...(sorry?[['Mael','I’m sorry, Tash. I should’ve wrote.'],['Tasha','…Yeah. You should have.']]:[['Mael','I’m here now. I’m gonna handle things.'],['Tasha','Handle things. That’s what you said last time.']]),
  ['Mama','Both of you, not tonight. Rent is due Friday and I am short.'],['Mael','How short?'],['Mama','Short enough. Help me put these groceries up, then we talk.']],()=>{step('choice');choose()})}
function choose(){panel('Mama is waiting',' The grocery bags are on the table and Tasha still won’t look at you.',[
 ['Help with the groceries',()=>{K().help='groceries';S().rep+=1;step('explore');play([['Mama','Look at you, remembering where the rice go.'],['Tasha','Don’t get used to the applause.']],null)}],
 ['Talk to Tasha first',()=>{K().help='tasha';step('explore');play([['Mael','What I miss, Tash?'],['Tasha','I work nights now. Somebody had to.'],['Mael','Not by yourself no more.'],['Tasha','We’ll see.']],null)}]])}
const LOOK=[['bed','Your old bed',-4,-4,[['Mael','Same blanket. She washed it.']]],['closet','Your closet',-.5,-4.8,[['Mael','Nothing fits. Kept every bit of it anyway.']]],
 ['table','Sit with Mama',2.4,-.4,[['Mama','Friday, the landlord wants it all. Don’t you bring me nothing that gets you sent back.'],['Mael','I hear you.'],['Mama','Tay knows people paying for honest work. Start there.']]]];
function finish(){const s=S(),k=K();s.contacts||=[];for(const n of ['Mama','Tasha','Tay'])if(!s.contacts.includes(n))s.contacts.push(n);step('done');
 play([['Tasha',k.help==='tasha'?'Hey. Text me when you got something real.':'Mama’s smiling. Don’t mess that up.'],['Tay','Court’s got crate work in the morning. Friday money, cuz.']],()=>{for(const id of ['Mama','Tasha','Tay','Clerk']){cast[id]?.parent?.remove(cast[id]);delete cast[id]}say('Safehouse unlocked. Contacts: Mama, Tasha, Tay.',5)})}
/* ---- director ---- */
G.hooks.push((dt,t)=>{
 if(wrapped!==G.view){wrapped=frameShot;G.view=frameShot}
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
 else if(k.step==='wait'){makeRide();const there=drive(CURB,11,dt);if(there)ride.roll=0;goal={text:there?'Get in with Tay':'Walk to the curb · Tay is pulling up',x:CURB.x,z:CURB.z};if(there&&dist(h,ride.g.position)<5.5)action={label:'Get in',run:getIn}}
 else if(k.step==='ride'){goal={text:'Riding home with Tay',x:PLACES.home.door.x,z:PLACES.home.door.z};G.action=null;
  if(travel.paused>0){travel.paused-=dt;ride.roll=0}else if(!scene||!scene.camera){travel.t+=dt;const p=travel.path[0];if(p&&drive(p,13,dt))travel.path.shift();
   const line=ROAD[travel.said];if(line&&travel.t>line[0]&&!scene){travel.said++;if(travel.said===2)travel.paused=4;play(line[1],travel.said===1?reply:null,{camera:false})}
   if((!travel.path.length||travel.t>90)&&!scene&&document.getElementById('panel').hidden){if(!k.reply)reply();else arrive()}}if(travel)checkpointRide()}
 else if(k.step==='arrive'){const d=PLACES.home.door;goal={text:'Go inside your apartment',x:d.x,z:d.z};if(homeInside()&&!G.cityLandmarks?.busy){step('reunion')}else if(dist(h,d)<4.5)action={label:'Go inside',run:()=>G.shop.enter('home')}}
 else if(k.step==='reunion'){if(homeInside()&&!scene&&!G.cityLandmarks?.busy)reunion();else if(!homeInside())step('arrive')}
 else if(k.step==='choice'){if(!homeInside()){const d=PLACES.home.door;goal={text:'Head back inside',x:d.x,z:d.z};if(dist(h,d)<4.5)action={label:'Go inside',run:()=>G.shop.enter('home')}}else if(!scene&&document.getElementById('panel').hidden){homeCast();choose()}}
 else if(k.step==='explore'){if(!homeInside()){const d=PLACES.home.door;goal={text:'Head back inside',x:d.x,z:d.z};if(dist(h,d)<4.5)action={label:'Go inside',run:()=>G.shop.enter('home')}}else{homeActor('Mama','#7a3fa0',2.4,-.4);const next=LOOK.find(l=>!k.seen.includes(l[0]));if(next){const point=homePoint(next[2],next[3]);goal={text:`Look around your apartment · ${k.seen.length}/3`,x:point.x,z:point.z};for(const [id,label,x,z,lines] of LOOK){const p=homePoint(x,z);if(!k.seen.includes(id)&&dist(h,p)<2.6){action={label,run:()=>{if(k.seen.includes(id))return;k.seen.push(id);save();play(lines,k.seen.length===LOOK.length?finish:null,{camera:id==='table'})}};break}}}else if(!scene)finish()}}
 if(goal&&(G.objective?.text!==goal.text+' · The Keys Still Fit'))G.markMissionObjective?.({...goal,text:goal.text+' · The Keys Still Fit'});
 G.storyAction=action&&!scene?action:null;if(G.storyAction&&!G.car)G.action=G.storyAction;
 tickScene(dt);
});
function tickScene(dt){if(!scene)return;if((scene.left-=dt)<=0)next();else if(scene.who?.arms&&scene.who!==G.hero)scene.who.arms[0].rotation.x=-.5-Math.abs(Math.sin(scene.left*3))*.5}
function install(){const m=G.jobs?.story?.list?.[0];if(!m)return false;Object.assign(m,{name:'The Keys Still Fit',scripted:true,intro:['Four years gone. Your keys still fit.'],to:()=>COUNTY,
 start(){clear();S().ks={step:'release',got:[],seen:[],reply:null,help:null};owner=S()},done:()=>S().ks?.step==='done'&&!scene});return true}
install();
G.chapterOne={get state(){return K()},get scene(){return scene?{line:scene.lines[scene.i],i:scene.i,n:scene.lines.length}:null},next,skip:()=>endScene(),get ride(){return ride},homePoint,homeInside,belongingsPoint,cast:()=>cast};
