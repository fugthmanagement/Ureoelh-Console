// Authored main chapters 2–5. The director owns persisted objectives, actual actions,
// live H7 dialogue/props, consequential choices and recovery of older staged saves.
// Native commerce, vehicle, law and heist systems remain authoritative.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,say,save,panel} from './city3d.js?v=306';
const S=()=>G.s,arc=()=>S().storyArc,main=()=>G.jobs?.story,active=()=>main()?.live;
const near=(p,r=3.4)=>!!p&&!G.car&&!G.ride&&Math.hypot(G.hero.position.x-p.x,G.hero.position.z-p.z)<r;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),copy=p=>({x:p.x,z:p.z});
const worldPoint=(p,dx=0,dz=0)=>{const q={x:p.x+dx,z:p.z+dz};if(!G.blocked(q.x,q.z,.55)&&!G.isWater?.(q.x,q.z))return q;for(const r of [2,4,6,8,12,16])for(let i=0;i<12;i++){const n={x:q.x+Math.sin(i*Math.PI/6)*r,z:q.z+Math.cos(i*Math.PI/6)*r};if(!G.blocked(n.x,n.z,.55)&&!G.isWater?.(n.x,n.z))return n}return copy(p)};
const outside=(id,dx=0,dz=0)=>worldPoint(PLACES[id].door,dx,dz);
const home=()=>outside('home',0,3),meetAt=n=>n===1?home():n===2?outside('dice',3,4):worldPoint(main().list[n].to(),0,3);
const contacts=['','Tay','Big Ru','Kiko','Simone'],colors={'Tay':'#3c6e4a','Mama':'#7a3fa0','Tasha':'#c4323f','Big Ru':'#814f3c','Dre':'#566a7d','Kiko':'#2d6581','Simone':'#93698e','Clerk':'#24344a','Manny':'#a76c48','Miss Dee':'#6b7c52'};
const holder=new T.Group();holder.name='authored-main-story';G.scene.add(holder);
const unit=new T.BoxGeometry(1,1,1),materials=new Map();
const box=(p,c,x,y,z,w,h,d)=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.79}));const m=new T.Mesh(unit,materials.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m};
const cargoModel=new T.Group();cargoModel.name='mission cargo';box(cargoModel,'#a57b49',0,0,0,.42,.38,.46);box(cargoModel,'#e0cc9f',0,.19,0,.09,.008,.46);box(cargoModel,'#e1ddcb',-.1,.194,-.09,.14,.008,.11);cargoModel.visible=false;G.hero.add(cargoModel);
const parcels=new Map(),cast=new Map();
const actor=(name,p)=>{if(!p)return G.hero;let g=cast.get(name);
 if(!g){const profiles=S().storyCastProfiles||={},appearance=profiles[name]||{skin:'#8d5a3b',pants:'#252a35',hairColor:'#191311',hairStyle:name==='Mama'?'Half-up dreads':'Loose dreads',shoe:'#1b1c20'};g=person(colors[name]||'#526b75',appearance);g.name='Story · '+name;g.userData.storyActor=name;g.userData.isPlayer=false;holder.add(g);cast.set(name,g);if(!profiles[name])profiles[name]={...g.h7.profile};}
 g.visible=true;g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(G.hero.position.x-p.x,G.hero.position.z-p.z);return g};
const keepActors=new Set();function atActor(name,p){keepActors.add(name);return actor(name,p)}
function sweepActors(){for(const [name,g] of cast)g.visible=keepActors.has(name)||!!scene?.actors.includes(g)}
function cleanup(){endScene(true);for(const g of cast.values())g.removeFromParent();cast.clear();for(const p of parcels.values())p.removeFromParent();parcels.clear();cargoModel.visible=false;}
const safeRoomPoint=(r,x,z)=>G.cityLandmarks?.pointIn?.(r,x,z)||{x:r.x+x,z:r.z+z};
const inRoom=(id)=>G.jobs?.inStoryRoom?.(id)??false;
function room(id){return G.jobs.storyRooms?.[id]}
function valid(n,stage){return active()===n&&arc()?.n===n&&arc()?.stage===stage&&!scene}
function update(stage,extra={}){Object.assign(arc(),extra,{stage,dialogue:null});save()}
function objective(p,text){if(!p)return;const goal={text:text+' · '+main().list[arc().n].name,x:p.x,z:p.z};if(G.objective?.text!==goal.text||G.objective?.x!==goal.x||G.objective?.z!==goal.z)G.markMissionObjective?.(goal)}
function action(p,label,fn,r=4.1){if(!near(p,r)||scene||G.heroDown||G.doorBusy||!document.getElementById('panel').hidden)return null;const n=arc().n,stage=arc().stage;return {label,run:()=>{if(valid(n,stage)&&near(p,r)&&!G.heroDown)fn()}}}
function trust(who,amount){const t=S().storyTrust||={};t[who]=(t[who]||0)+amount;const profile=S().contactProfiles?.[who];if(profile)profile.trust=Math.max(0,Math.min(100,(profile.trust||0)+amount*4))}
function clearHeat(){return G.storyHeatClear?.()??!G.wanted}
function remember(name){const c=S().contacts||=[];if(!c.includes(name))c.push(name)}

/* Live dialogue. A line and its speaker are saved, never captured video or old HUD.
 * Tap subtitle to continue, skip only resolves dialogue (not gameplay tasks).
 */
const styles=document.createElement('style');styles.textContent=`
body.city-story-scene>:not(.city-render-canvas):not(#cityStoryScene):not(script):not(style){visibility:hidden!important}
#cityStoryScene{position:fixed;inset:0;z-index:74;display:flex;align-items:flex-end;justify-content:center;background:linear-gradient(#000 0 9%,transparent 9% 68%,#000c 83%,#000 100%);touch-action:manipulation}
#cityStoryScene[hidden]{display:none!important}#cityStoryScene .shot{width:min(720px,96vw);padding:12px clamp(12px,3vw,28px) max(12px,env(safe-area-inset-bottom));text-align:center;color:#fff;font:700 clamp(14px,2.2vw,19px) Georgia}
#cityStoryScene .who{display:block;font:900 11px system-ui;letter-spacing:.19em;text-transform:uppercase;color:#ffc93c;margin:0 0 6px}
#cityStoryScene .chapter{position:absolute;top:12px;left:16px;font:900 10px system-ui;letter-spacing:.15em;color:#e1e8de;text-transform:uppercase}
#cityStoryScene .line{margin-bottom:8px;line-height:1.3}#cityStoryScene button{font:700 11px system-ui;padding:6px 12px;margin:4px;min-width:90px}`;document.head.append(styles);
const ui=document.createElement('div');ui.id='cityStoryScene';ui.hidden=true;ui.setAttribute('role','dialog');ui.setAttribute('aria-label','Live story scene');document.body.append(ui);
let scene=null,owner=null;
function play(key,lines,whoAt,done){
 endScene(true);const c=arc(),prior=c.dialogue?.key===key?c.dialogue.i:0;
 const actors=[];for(const [name,p] of Object.entries(whoAt||{}))actors.push(atActor(name,p));
 scene={key,lines,whoAt:whoAt||{},i:Math.max(0,Math.min(lines.length-1,Number(prior)||0)),done,actors,oldBusy:!!G.doorBusy,oldFirst:!!G.firstPerson};G.storySceneActive=true;G.doorBusy=true;G.resetMovement?.();G.hero.visible=true;document.body.classList.add('city-story-scene');ui.hidden=false;
 drawLine();
}
function drawLine(){
 if(!scene)return;const line=scene.lines[scene.i],who=line[0],speaker=who==='Mael'?G.hero:cast.get(who)||G.hero;
 scene.speaker=speaker;scene.left=Math.max(3.5,line[1].length*.065);const title=document.createElement('span'),shot=document.createElement('div'),name=document.createElement('span'),text=document.createElement('div'),next=document.createElement('button'),skip=document.createElement('button');
 title.className='chapter';title.textContent='Chapter '+(arc().n+1)+' · '+main().list[arc().n].name;shot.className='shot';name.className='who';name.textContent=who;text.className='line';text.textContent=line[1];next.textContent=scene.i+1===scene.lines.length?'Continue':'Next line';skip.textContent='Skip scene';next.onclick=e=>{e.stopPropagation();advanceScene()};skip.onclick=e=>{e.stopPropagation();endScene()};shot.append(name,text,next,skip);ui.replaceChildren(title,shot);
 arc().dialogue={key:scene.key,i:scene.i};save();
}
function advanceScene(){if(scene&&++scene.i>=scene.lines.length)endScene();else if(scene)drawLine()}
function endScene(silent=false){if(!scene)return;const s=scene;scene=null;G.storySceneActive=false;G.doorBusy=s.oldBusy;document.body.classList.remove('city-story-scene');ui.hidden=true;for(const g of s.actors)walk(g,false,0);if(!silent&&arc()){arc().dialogue=null;s.done?.();save()}}
ui.onclick=advanceScene;
addEventListener('keydown',e=>{if(!scene)return;e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')endScene();else if(e.key===' '||e.key==='Enter')advanceScene()},true);
const look=new T.Vector3(),eye=new T.Vector3();
function shot(){if(!scene)return;const g=scene.speaker||G.hero,at=g.getWorldPosition(look),yaw=g.rotation.y+(scene.i%2===0?.48:-.55),wide=scene.i===0,range=wide?4.3:2.7;
 let a=yaw,r=range;for(let j=0;j<12;j++){const x=at.x+Math.sin(a)*r,z=at.z+Math.cos(a)*r;if(!G.blocked(x,z,.1))break;a+=Math.PI/6;if(j===5)r=2.1}
 eye.set(at.x+Math.sin(a)*r,at.y+(wide?2.35:1.94),at.z+Math.cos(a)*r);G.camera.position.copy(eye);look.y+=wide?1.3:1.65;G.camera.lookAt(look);G.hero.visible=true;const arms=G.camera.getObjectByName('Maverick first-person arms and weapon');if(arms)arms.visible=false;
}
G.storyCinematic={view:shot,get active(){return !!scene}};
function sceneTick(dt,t){if(!scene)return;for(const g of scene.actors){g.visible=true;g.rotation.y=Math.atan2(G.hero.position.x-g.position.x,G.hero.position.z-g.position.z)}if(scene.speaker!==G.hero&&scene.speaker?.arms){scene.speaker.arms[0].rotation.x=-.38-Math.abs(Math.sin(t*3.2))*.31;G.poseH7?.(scene.speaker,'push-left',.22,.24)}if((scene.left-=dt)<=0)advanceScene()}
const dock=(p)=>worldPoint(p,1.8,.7);
const plans={
  shift:()=>{const p=PLACES.court.door,src=worldPoint(p,-4,1);return [0,1,2].map((_,i)=>({id:'court-'+i,from:{...src},to:worldPoint(p,4+(i%2)*2,7+i*3),fromName:'Community Court loading table',toName:'Supply station '+(i+1),pay:50,recipient:'Dre'}))},
  parcels:()=>[{id:'meal',from:outside('store',3,3),to:outside('diner',3,4),fromName:'Corner Store',toName:'Burger Stop',pay:75,recipient:'Manny'},{id:'groceries',from:outside('diner',-4,4),to:home(),fromName:'Burger Stop',toName:'Your projects',pay:75,recipient:'Mama'}],
  club:()=>[{id:'club-confirm',from:outside('dice',4,4),to:outside('diner',2,4),fromName:'Dice Alley',toName:'Burger Stop',pay:60,recipient:'Manny'},{id:'club-return',from:outside('diner',-3,4),to:outside('cards',3,4),fromName:'Burger Stop',toName:'Card Room',pay:60,recipient:'Miss Dee'}]};
function stagePlans(route){return (plans[route]?.()||[]).map(x=>({...x}))}
function showParcel(p,id){let g=parcels.get(id);if(!g){g=new T.Group();g.name='Story parcel '+id;box(g,'#a57b49',0,.26,0,.45,.52,.47);box(g,'#e2d09f',0,.526,0,.09,.012,.47);box(g,'#dbd7c3',-.11,.53,-.10,.13,.012,.13);holder.add(g);parcels.set(id,g)}g.position.set(p.x,0,p.z);g.visible=true}
function chooseWork(route){const c=arc();update('collect',{route,tasks:stagePlans(route),task:0,cargo:null,earned:c.earned||0});say(route==='shift'?'Collect and carry each marked crate.':'The first parcel is ready for collection.',3)}
function cargoTick(c){const task=c.tasks?.[c.task];if(!task)return null;
 if(c.stage==='collect'){const p=task.from;objective(p,'Collect '+task.fromName+' · '+(c.task+1)+'/'+c.tasks.length);showParcel(p,task.id);return action(p,'Pick up '+(c.route==='shift'?'crate':'parcel')+' '+(c.task+1),()=>{if(c.cargo)return;update('deliver',{cargo:task.id});say('Picked up '+task.id.replaceAll('-',' ')+'. Bring it to '+task.toName+'.',3)},3.3)}
 const p=task.to;atActor(task.recipient,dock(p));objective(p,'Deliver to '+task.toName+' · '+(c.task+1)+'/'+c.tasks.length);
 return action(p,'Deliver '+(c.route==='shift'?'crate':'parcel')+' '+(c.task+1),()=>{
  if(c.cargo!==task.id)return;S().cash=(S().cash||0)+task.pay;c.earned=(c.earned||0)+task.pay;c.delivered||=[];c.delivered.push(task.id);c.task++;
  update(c.task<c.tasks.length?'collect':c.n===1?'return':'handover',{cargo:null});say(task.recipient+': Received. +$'+task.pay,3)
 },4);
}
function cargoPose(c){for(const p of parcels.values())p.visible=false;cargoModel.visible=!!c?.cargo&&!G.car&&!G.ride&&!G.heroDown&&!G.swim;if(cargoModel.visible){cargoModel.position.set(.04,1.12,.53);if(G.hero.arms){G.hero.arms[0].rotation.x=-.84;G.hero.arms[1].rotation.x=-.84;G.poseH7?.(G.hero,'push-left',.22,.1)}}}
const briefLines={
 1:[['Tay','Mama is keeping the rent notice folded under the phone. She thinks we can’t see it.'],['Mael','I told her I would bring money home. I need real work.'],['Tay','Dre could use help moving supply crates, or Manny has two parcels that need to be delivered. You choose.'],['Mael','No shortcuts. Let’s get paid.']],
 2:[['Big Ru','Tay said you showed up when nobody asked you to. Respect.'],['Mael','I need work that lasts past Friday.'],['Big Ru','My people need a few bags moved. Or run these club deliveries instead. Same neighborhood, different future.'],['Mael','I’ll make my own call.']],
 3:[['Kiko','The jeweler kept Mama’s old pawn receipt. There is a name on it Tay needs to hear.'],['Mael','I can ask the clerk directly. Or do what Ru asked me to do.'],['Kiko','One gets you paperwork; the other gets you attention. I will meet you after.']],
 4:[['Simone','Maverick remembers what happened at Ice Box. Before you do anything else, Mama needs her old records from First City.'],['Mael','I can talk to the teller. Tay is looking for a different kind of payoff.'],['Simone','Whatever you choose, leave here with a reason to go home. I won’t cover for you if you bring heat back.']]};
function routeChoice(c){const n=c.n;let opts=[];
 if(n===1)opts=[['Work the court supply shift · 3 crates',()=>chooseWork('shift')],['Deliver the neighborhood parcels · 2 stops',()=>chooseWork('parcels')]];
 if(n===2)opts=[['Run the club deliveries',()=>chooseWork('club')],['Accept Big Ru’s fictional inventory',()=>{const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};const baseline=h.soldBags||0;h.bags+=4;S().phone=true;S().frontSalesBaseline=baseline;update('sell',{route:'stock',baseline,saleKeys:[]});say('Big Ru: We count actual new transactions. Return the remaining inventory.',5)}]];
 if(n>=3)opts=[['Speak to the '+(n===3?'jewelry clerk':'bank teller')+' · recover records',()=>update('operation',{route:'records',operationLoot:[]})],['Follow Tay’s original '+(n===3?'Ice Box score':'First City score'),()=>update('operation',{route:'score',operationLoot:[]})]];
 panel(main().list[n].name+' · Choose your approach',n===1?'Choose actual paid work. Money is earned only after each parcel is delivered.':n===2?'Your choice changes how you earn trust on the block.': 'Your approach changes the next scene and consequences. No reward is granted just for reaching a marker.',opts);
}
function beginBrief(c){const p=meetAt(c.n),who=contacts[c.n],lines=briefLines[c.n].map(q=>q.slice()),prior=(S().storyArcHistory||[]).find(h=>h.n===c.n-1);
 if(c.n===2&&prior)lines[0]=['Big Ru',prior.rent>=150?'Tay says the rent is handled. You did not leave Mama waiting.':'Tay says you worked even when the rent was still short. I respect showing up.'];
 if(c.n===3&&prior)lines.splice(1,0,['Kiko',prior.route==='club'?'Manny says you delivered every parcel without a fuss. That is why Tay sent me.':'Ru says you brought his work back. He is not the only one with a say in your future.']);
 if(c.n===4&&prior)lines.splice(1,0,['Simone',prior.route==='records'?'Kiko got the receipt you recovered. There is a matching household record at First City.':'Kiko heard what happened at Ice Box. The paperwork is still at First City; you can handle this differently.']);
 play('brief',lines,{[who]:dock(p)},()=>{update('decision');routeChoice(c)})}
function rentChoice(c){const m=Math.max(0,Math.min(150,Math.floor(S().cash||0))),opts=[];
 if(m>=150)opts.push(['Pay the $150 rent',()=>{S().cash-=150;trust('Mama',3);update('closing',{rent:150,ending:'rent'})}]);
 if(m>0)opts.push(['Hand over a partial payment ($'+Math.min(m,75)+')',()=>{const amount=Math.min(m,75);S().cash-=amount;trust('Mama',1);update('closing',{rent:amount,ending:'partial'})}]);
 opts.push(['Explain the shortfall and promise another shift',()=>{trust('Mama',-1);update('closing',{rent:0,ending:'promise'})}]);panel('Mama · The rent notice','The money you earned is in your actual wallet. Choose what you hand over.',opts);
}
function returnTalk(c){const p=home(),who=c.n===1?'Mama':'Tay',lines=c.n===1?[['Mama','I heard you were out working. Come tell me, not the neighbors.'],['Mael','I brought what I could. I can keep earning.'],['Mama','The rent is not a score. It is a promise.']]:c.n===2?[['Tay','Ru heard you followed through. That matters around here.'],['Mael','I picked my own lane. Tell him I kept my word.']]:c.n===3?[['Tay','Kiko called. Mama was waiting by the window.'],['Mael','Whatever happened out there stays out there. I know where I live.']]:[['Mama','I don’t want the city talking about you. I want you here tomorrow.'],['Mael','You will see me tomorrow. I need to finish what I started.']];
 play('return',lines,{[who]:dock(p)},()=>{if(c.n===1){update('rent');rentChoice(c)}else{update('closing');closeTalk(c)}})
}
function closeTalk(c){const p=home(),who=c.n===1||c.n===4?'Mama':'Tay',lines=c.n===1?(c.ending==='rent'?[['Mama','Rent paid. Thank you for coming through.'],['Mael','This one is on me.']]:[['Mama','We’ll stretch it. Come back safe, and keep your promise.'],['Mael','I will.']]):c.n===2?(c.route==='stock'?[['Tay','Big Ru got the message. He knows you followed through.'],['Mael','That does not mean I owe him every tomorrow.']]:[['Tay','Manny says the deliveries were clean.'],['Mael','Work feels different when nobody is looking over my shoulder.']]):c.n===3?(c.route==='records'?[['Tay','Kiko has the papers. Mama will be glad.'],['Mael','Good. Some doors are better opened with words.']]:[['Tay','Kiko said you came back. That was the deal.'],['Mael','It cost more than you think.']]):c.route==='records'?[['Mama','These are the records I was looking for. We can start over.'],['Mael','That is the point.']]:[['Mama','The door is open. But don’t turn this home into a hiding place.'],['Mael','I know. Tomorrow, my own choices.']];
 play('closing',lines,{[who]:dock(p)},()=>{remember(who);update('done');const history=S().storyArcHistory||=[];if(!history.some(q=>q.n===c.n)){history.push({n:c.n,route:c.route,ending:c.ending||null,earned:c.earned||0,rent:c.rent||0,clock:S().clock||0});history.splice(0,Math.max(0,history.length-5))}save()})
}
function handover(c){
 const p=c.n===2?outside('dice',3,4):c.n===3?outside('diner',-5,5):outside('court',4,4),who=contacts[c.n];atActor(who,dock(p));objective(p,clearHeat()?'Meet '+who+' for the handover':'Clear the active police search before the handover');
 return action(p,'Meet '+who,()=>{if(!clearHeat())return say('Finish the active police search before meeting your contact.',4);const lines=c.n===2?[['Big Ru',c.route==='stock'?'Three transactions registered. You came back to settle the front.':'The club checked in: both deliveries arrived.'],['Mael','I keep my word. That does not mean we agree on everything.']]:[[''+who,c.route==='records'?'That is the record we needed. You got it without making this a bigger problem.':'You made it out. The city remembers choices.'],['Mael','I am here now. What happens next is my call.']];
  play('handover',lines,{[who]:dock(p)},()=>{update('handover-choice');handoverChoice(c,p,who)})
 },5.7)
}
function handoverChoice(c,p,who){
 let opts;if(c.n===2&&c.route==='stock'){opts=[['Settle the mission inventory · keep future choices open',()=>{const h=S().hustle;if(h&&c.baseline!=null){const remaining=Math.min(h.bags||0,Math.max(0,4-Math.max(0,(h.soldBags||0)-c.baseline)));h.bags-=remaining}trust(who,2);update('return',{ending:'settled'})}],['Decline another front · keep your independence',()=>{trust(who,-1);update('return',{ending:'independent'})}]]}
 else opts=[['Resolve it quietly · build family trust',()=>{trust('Mama',2);trust(who,1);update('return',{ending:'family'})}],['Ask for your own future work · build contact trust',()=>{trust(who,3);update('return',{ending:'contact'})}]];
 panel(who+' · Handover','This is a relationship choice, not an automatic payout. The final reward is awarded once after you return home.',opts)
}
function opRoom(c){return c.n===3?'jewels':'bank'}
function operation(c){const id=opRoom(c),r=room(id),outsidePoint=meetAt(c.n),inside=inRoom(id);
 if(c.stage==='operation'&&!inside){objective(outsidePoint,c.route==='records'?'Enter '+(c.n===3?'Ice Box Jewelers':'First City Bank')+' and speak to staff':'Enter the marked business and complete your selected objective');
  if(c.route==='score'&&(c.operationLoot||[]).length>=(c.n===3?2:1)){update('handover');return null}
  return null}
 if(!r)return null;
 if(c.route==='score'){const received=c.operationLoot?.length||0,required=c.n===3?2:1;let goal,text;
  if(received>=required){goal=safeRoomPoint(r,0,7.4);text='Leave using the exit'}
  else if(c.n===3){const next=[-6,0,6].find(x=>!c.operationLoot?.includes('case'+x))??0;goal=safeRoomPoint(r,next,-1.6);text='Interact with a remaining display · '+Math.min(received,required)+'/'+required}
  else if(!G.jobs.storyOperation?.()?.knows){goal=safeRoomPoint(r,-4,2.6);text='Check the in-game manager desk'}
  else{goal=safeRoomPoint(r,6.5,-5.6);text='Use the in-game vault interaction'}
  objective(goal,text);return null}
 // Records are separate from native free-roam loot and alarm systems.
 const q=c.n===3?safeRoomPoint(r,0,-.7):safeRoomPoint(r,-2.1,3.1),clerk=c.n===3?safeRoomPoint(r,1.35,-.7):safeRoomPoint(r,-3.8,3.1);
 atActor('Clerk',clerk);
 if(c.stage==='operation'){objective(q,'Talk to the '+(c.n===3?'jewelry clerk':'bank teller'));return action(q,c.n===3?'Ask jewelry clerk':'Speak with bank teller',()=>{play('clerk',[['Clerk',c.n===3?'You’re here about an old pawn receipt? I can check the name against the file.':'We can release the old household record after your request is confirmed.'],['Mael','This is for Mama. I’m here for the paperwork, not trouble.']],{'Clerk':clerk},()=>{update('records-confirm');recordChoice(c,q)})})}
 if(c.stage==='records-confirm'){objective(q,'Confirm the document request');return action(q,'Confirm document request',()=>recordChoice(c,q))}
 if(c.stage==='records-collect'){const doc=safeRoomPoint(r,c.n===3?3:-1,c.n===3?-.7:3.2);objective(doc,'Collect the sealed document from the counter');showParcel(doc,'records-'+id);return action(doc,'Collect sealed records',()=>{update('exit',{cargo:'records-'+id});say('Sealed records collected. Leave by the door.',4)},3.7)}
 if(c.stage==='exit'){objective(safeRoomPoint(r,0,7.4),'Exit with the sealed records');return null}
 return null
}
function recordChoice(c,q){panel('Clerk · Document request','The requested fictional household record is ready for release.',[['Confirm and collect the sealed records',()=>update('records-collect')],['Ask for a written receipt',()=>{trust('Mama',1);update('records-collect',{receipt:true})}]])}
function recordSale(saleKey){const c=arc();if(active()!==2||c?.n!==2||c.stage!=='sell'||c.route!=='stock')return;c.saleKeys||=[];if(!c.saleKeys.includes(String(saleKey))){c.saleKeys.push(String(saleKey));save()}}
function recordLoot(id,key){const c=arc();if(!c||active()!==c.n||c.n<3||c.route!=='score'||opRoom(c)!==id)return;c.operationLoot||=[];if(!c.operationLoot.includes(key)){c.operationLoot.push(key);save()}}
function recordExit(id){const c=arc();if(!c||active()!==c.n||c.n<3||opRoom(c)!==id)return;if(c.route==='records'&&c.stage==='exit'&&c.cargo){update('handover',{cargo:null});return}if(c.route==='score'&&c.stage==='operation'&&(c.operationLoot||[]).length>=(c.n===3?2:1))update('handover')}
G.storyEvents={sale:recordSale,loot:recordLoot,exit:recordExit,canLoot:(id,key)=>{const c=arc();return !(c&&active()===c.n&&c.n>=3&&opRoom(c)===id&&(c.route==='records'||(c.operationLoot||[]).includes(key)))},priorLoot:id=>{const c=arc();return c&&active()===c.n&&c.n>=3&&c.route==='score'&&opRoom(c)===id?[...(c.operationLoot||[])]:[]}};

function fresh(n){return {v:2,n,stage:'briefing',route:null,cargo:null,tasks:[],task:0,earned:0,operationLoot:[],saleKeys:[],dialogue:null}}
function migrate(n){const c=fresh(n),mp=S().mp,old=mp?.n===n?Number(mp.phase)||0:0;
 // Only transfer previously established progress; never mint another reward or refill inventory.
 if(old>=1){c.stage=n===1?(old>=2?'closing':'return'):(old>=3?'closing':old>=2?'return':'handover');c.route=n===1?'legacy-work':n===2?'stock':'score';c.ending=mp.choice||null;}
 else if(n===1&&(S().cash||0)>=150){c.stage='return';c.route='legacy-work'}
 else if(n===2&&Number.isFinite(S().frontSalesBaseline)){c.stage='sell';c.route='stock';c.baseline=S().frontSalesBaseline;c.legacySales=true}
 else if(n>=3&&(S().jobInterior?.id===opRoom(c)||S().did?.[opRoom(c)])){c.stage='operation';c.route='score';c.operationLoot=[...(S().jobInterior?.job?.looted||[])];if(!S().jobInterior&&S().did?.[opRoom(c)]){c.operationLoot=n===3?['legacy-case-a','legacy-case-b']:['vault'];c.stage='handover'}}
 S().storyArc=c;save();return c
}
function install(){const m=main()?.list;if(!m)return false;
 m[1].to=()=>home();m[2].to=()=>outside('dice',3,4);for(let n=1;n<=4;n++){const x=m[n];x.scripted=true;x.start=()=>{cleanup();S().storyArc=fresh(n);S().mp=null;owner=S();save()};x.done=()=>arc()?.n===n&&arc().stage==='done'&&!scene;}
 const oldRemark=G.storyRemark;G.storyRemark=()=>{if(active()===0){oldRemark?.();return}if(active()>0&&arc())director(0,0)};
 return true
}
install();
function director(dt,t){
 if(!G.playing)return;
 if(owner!==S()){cleanup();owner=S()}
 const n=active();if(n===0){const profiles=S().storyCastProfiles||={};for(const [who,g] of Object.entries(G.chapterOne?.cast?.()||{}))if(g.h7&&!profiles[who])profiles[who]={...g.h7.profile};return}
 if(!(n>=1&&n<=4)){if(scene||cast.size||parcels.size)cleanup();return}
 const c=arc()?.n===n?arc():migrate(n);keepActors.clear();cargoPose(c);let a=null;
 if(scene){sceneTick(dt,t);sweepActors();G.storyAction=null;G.action=null;return}
 const p=meetAt(n),who=contacts[n];
 if(c.stage==='briefing'){atActor(who,dock(p));objective(p,'Meet '+who+' · briefing');if(near(p,7)&&document.getElementById('panel').hidden&&!G.doorBusy)beginBrief(c);else a=action(p,'Briefing with '+who,()=>beginBrief(c),6.5)}
 else if(c.stage==='decision'){atActor(who,dock(p));objective(p,'Discuss your approach with '+who);a=action(p,'Choose your approach',()=>routeChoice(c),6.5)}
 else if(c.stage==='collect'||c.stage==='deliver')a=cargoTick(c)
 else if(c.stage==='sell'){const h=S().hustle||{},count=c.legacySales?Math.max(0,(h.soldBags||0)-(c.baseline||0)):c.saleKeys.length;objective(outside('dice',3,4),'Complete three actual fictional transactions · '+Math.min(3,count)+'/3');if(count>=3)update('handover')}
 else if(['operation','records-confirm','records-collect','exit'].includes(c.stage))a=operation(c)
 else if(c.stage==='handover')a=handover(c)
 else if(c.stage==='handover-choice'){const q=n===2?outside('dice',3,4):n===3?outside('diner',-5,5):outside('court',4,4);atActor(who,dock(q));objective(q,'Confirm your handover choice');a=action(q,'Discuss handover',()=>handoverChoice(c,q,who),5.7)}
 else if(c.stage==='return'){const q=home();atActor(n===1?'Mama':'Tay',dock(q));objective(q,clearHeat()?'Return home and talk to family':'Clear active search before returning home');a=action(q,'Talk to family',()=>{if(!clearHeat())return say('Resolve the active search before bringing it home.');returnTalk(c)},5.8)}
 else if(c.stage==='rent'){const q=home();atActor('Mama',dock(q));objective(q,'Decide what to do with the rent notice');a=action(q,'Discuss the rent',()=>rentChoice(c),5.8)}
 else if(c.stage==='closing'){const q=home();atActor(n===1||n===4?'Mama':'Tay',dock(q));objective(q,'Finish the chapter conversation');if(near(q,6))closeTalk(c);else a=action(q,'Finish chapter conversation',()=>closeTalk(c),6)}
 G.storyAction=a&&!scene?a:null;if(G.storyAction&&!G.car&&!G.ride)G.action=G.storyAction;if(scene){G.storyAction=null;G.action=null}sceneTick(dt,t);sweepActors()
}
G.hooks.push(director);
G.authoredStory={get state(){return arc()},get scene(){return scene?{key:scene.key,i:scene.i,n:scene.lines.length,speaker:scene.lines[scene.i]?.[0]}:null},next:advanceScene,skip:()=>endScene(),cast:()=>Object.fromEntries(cast)};
