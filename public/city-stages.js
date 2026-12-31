// Authored main chapters 2–5. The director owns persisted objectives, actual actions,
// live H7 dialogue/props, consequential choices and recovery of older staged saves.
// Native commerce, vehicle, law and heist systems remain authoritative.
import * as T from './vendor/three.module.js';
import {RENT_DUE,normalizeRent,rentStatus,creditDelivery,payRent,payRentReceipt,canFinishRent} from './city-rent-core.js?v=321';
import {cleanFunds,chargeCleanPayment,refundPayment} from './city-economy.js?v=321';
import {rentSources,rentTone} from './city-campaign-money.js?v=321';
import {G,PLACES,person,walk,move,say,save,panel,question} from './city3d.js?v=321';
const S=()=>G.s,arc=()=>S().storyArc,main=()=>G.jobs?.story,active=()=>main()?.live;
const near=(p,r=3.4)=>!!p&&!G.car&&!G.ride&&Math.hypot(G.hero.position.x-p.x,G.hero.position.z-p.z)<r;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),copy=p=>({x:p.x,z:p.z});
const worldPoint=(p,dx=0,dz=0)=>{const q={x:p.x+dx,z:p.z+dz};if(!G.blocked(q.x,q.z,.55)&&!G.isWater?.(q.x,q.z))return q;for(const r of [2,4,6,8,12,16])for(let i=0;i<12;i++){const n={x:q.x+Math.sin(i*Math.PI/6)*r,z:q.z+Math.cos(i*Math.PI/6)*r};if(!G.blocked(n.x,n.z,.55)&&!G.isWater?.(n.x,n.z))return n}return copy(p)};
const outside=(id,dx=0,dz=0)=>worldPoint(PLACES[id].door,dx,dz);
const home=()=>outside('home',0,3),meetAt=n=>n===1?home():n===2?outside('dice',3,4):worldPoint(main().list[n].to(),0,3);
// Mama lives in the actual authored unit. Lobby and entrance are navigational
// waypoints only; family conversations/payments require the unit predicate.
const mamaInside=()=>!G.car&&!G.ride&&(G.homeApartment?.contains?G.homeApartment.contains(G.hero):!!G.chapterOne?.homeInside?.());
const mamaPoint=(x=2.4,z=.8)=>G.homeApartment?.point?.(x,z)||G.chapterOne?.homePoint?.(x,z)||home();
const mamaGoal=()=>mamaInside()?mamaPoint():G.cityLandmarks?.insideLandmark?.('home')?G.homeApartment?.entry?.()||home():home();
const mamaActorPoint=()=>mamaPoint(2.4,-.4);
const rentLine=c=>{const r=rentStatus(c,S().cash);return 'Earned $'+r.earned+' · Paid $'+r.paid+'/$'+r.due+' · Remaining $'+r.remaining};
const contacts=['','Tay','Big Ru','Kiko','Simone'],colors={'Tay':'#3c6e4a','Mama':'#7a3fa0','Tasha':'#c4323f','Big Ru':'#814f3c','Dre':'#566a7d','Kiko':'#2d6581','Simone':'#93698e','Clerk':'#24344a','Manny':'#a76c48','Miss Dee':'#6b7c52'};
const holder=new T.Group();holder.name='authored-main-story';G.scene.add(holder);
const unit=new T.BoxGeometry(1,1,1),materials=new Map();
const box=(p,c,x,y,z,w,h,d)=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.79}));const m=new T.Mesh(unit,materials.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m};
const cargoModel=new T.Group();cargoModel.name='mission cargo';box(cargoModel,'#a57b49',0,0,0,.42,.38,.46);box(cargoModel,'#e0cc9f',0,.19,0,.09,.008,.46);box(cargoModel,'#e1ddcb',-.1,.194,-.09,.14,.008,.11);cargoModel.visible=false;G.hero.add(cargoModel);
const parcels=new Map(),cast=new Map();
const actor=(name,p)=>{if(!p)return G.hero;let g=cast.get(name);
 if(!g){const profiles=S().storyCastProfiles||={},appearance=profiles[name]||{skin:'#8d5a3b',pants:'#252a35',hairColor:'#191311',hairStyle:name==='Mama'?'Half-up dreads':'Loose dreads',shoe:'#1b1c20'};g=person(colors[name]||'#526b75',appearance);g.name='Story · '+name;g.userData.storyActor=name;g.userData.isPlayer=false;holder.add(g);cast.set(name,g);if(!profiles[name])profiles[name]={...g.h7.profile};}
 g.visible=true;g.position.set(p.x,p.y||0,p.z);g.rotation.y=Math.atan2(G.hero.position.x-p.x,G.hero.position.z-p.z);return g};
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
const mamaAction=(label,fn,r=2.8)=>mamaInside()?action(mamaPoint(),label,()=>{if(mamaInside())fn()},r):null;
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
 drawLine();G.syncCinematic?.();
}
function drawLine(){
 if(!scene)return;const line=scene.lines[scene.i],who=line[0],speaker=who==='Mael'?G.hero:cast.get(who)||G.hero;
 scene.speaker=speaker;scene.left=Math.max(3.5,line[1].length*.065);const title=document.createElement('span'),shot=document.createElement('div'),name=document.createElement('span'),text=document.createElement('div'),next=document.createElement('button'),skip=document.createElement('button');
 title.className='chapter';title.textContent='Chapter 1 · Mission '+(arc().n+1)+' · '+main().list[arc().n].name;shot.className='shot';name.className='who';name.textContent=who;text.className='line';text.textContent=line[1];next.textContent=scene.i+1===scene.lines.length?'Continue':'Next line';skip.textContent='Skip scene';next.onclick=e=>{e.stopPropagation();advanceScene()};skip.onclick=e=>{e.stopPropagation();endScene()};shot.append(name,text,next,skip);ui.replaceChildren(title,shot);
 const owner=scene,index=scene.i;G.voice?.speak({actorId:who,text:line[1],channel:'story',replace:true,repeat:true,guard:()=>scene===owner&&scene?.i===index&&!ui.hidden});arc().dialogue={key:scene.key,i:scene.i};save();
}
function advanceScene(){if(scene&&++scene.i>=scene.lines.length)endScene();else if(scene)drawLine()}
function endScene(silent=false){if(!scene)return;G.voice?.stop('story');const s=scene;scene=null;G.storySceneActive=false;G.doorBusy=s.oldBusy;document.body.classList.remove('city-story-scene');ui.hidden=true;G.syncCinematic?.();for(const g of s.actors)walk(g,false,0);if(!silent&&arc()){arc().dialogue=null;s.done?.();save()}}
ui.onclick=advanceScene;
addEventListener('keydown',e=>{if(!scene)return;e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')endScene();else if(e.key===' '||e.key==='Enter')advanceScene()},true);
function shot(dt){if(!scene)return;const g=scene.speaker||G.hero,wide=scene.i===0;
 G.cinematicShot?.(dt,'story-'+scene.key+'-'+g.uuid,g,{heading:g.rotation.y+(scene.i%2===0?.48:-.55),range:wide?4.3:2.7,height:wide?2.35:1.94,lookHeight:wide?1.3:1.65});G.hero.visible=true}
G.storyCinematic={view:shot,next:advanceScene,skip:()=>endScene(),get active(){return !!scene},get speaker(){return scene?.speaker||G.hero}};
function sceneTick(dt,t){if(!scene)return;for(const g of scene.actors){g.visible=true;g.rotation.y=Math.atan2(G.hero.position.x-g.position.x,G.hero.position.z-g.position.z)}if(scene.speaker!==G.hero&&scene.speaker?.arms){scene.speaker.arms[0].rotation.x=-.38-Math.abs(Math.sin(t*3.2))*.31;G.poseH7?.(scene.speaker,'push-left',.22,.24)}if((scene.left-=dt)<=0)advanceScene()}
const dock=(p)=>worldPoint(p,1.8,.7);
const plans={
  shift:()=>{const p=PLACES.court.door,src=worldPoint(p,-4,1);return [
 {id:'court-0',from:src,to:worldPoint(p,4,7),fromName:'Community Court loading table',toName:'Court supply station',pay:600,recipient:'Dre'},
 {id:'court-1',from:outside('store',3,3),to:worldPoint(p,6,10),fromName:'Corner Store supplies',toName:'Community Court service table',pay:650,recipient:'Dre'},
 {id:'court-2',from:outside('hospital',3,4),to:worldPoint(p,4,13),fromName:'Hospital supplies counter',toName:'Court clinic supply station',pay:650,recipient:'Dre'},
 {id:'court-3',from:outside('chop',3,4),to:worldPoint(p,-3,13),fromName:'Workshop delivery desk',toName:'Court maintenance station',pay:600,recipient:'Dre'}]},
  parcels:()=>[{id:'meal',from:outside('store',3,3),to:outside('diner',3,4),fromName:'Corner Store',toName:'Burger Stop',pay:600,recipient:'Manny'},{id:'groceries',from:outside('diner',-4,4),to:mamaPoint(),homeDelivery:true,fromName:'Burger Stop',toName:'Mama’s apartment',pay:600,recipient:'Mama'},{id:'invoice',from:outside('phone',3,3),to:outside('court',3,4),fromName:'S.A.E. delivery desk',toName:'Community Court receiving',pay:650,recipient:'Dre'},{id:'voucher',from:outside('court',-3,4),to:outside('clothes',3,4),fromName:'Court supply desk',toName:'Threads receiving',pay:650,recipient:'Manny'}],
  club:()=>[{id:'club-confirm',from:outside('dice',4,4),to:outside('diner',2,4),fromName:'Dice Alley',toName:'Burger Stop',pay:60,recipient:'Manny'},{id:'club-return',from:outside('diner',-3,4),to:outside('cards',3,4),fromName:'Burger Stop',toName:'Card Room',pay:60,recipient:'Miss Dee'}]};
function stagePlans(route){return (plans[route]?.()||[]).map(x=>({...x}))}
function showParcel(p,id){let g=parcels.get(id);if(!g){g=new T.Group();g.name='Story parcel '+id;box(g,'#a57b49',0,.26,0,.45,.52,.47);box(g,'#e2d09f',0,.526,0,.09,.012,.47);box(g,'#dbd7c3',-.11,.53,-.10,.13,.012,.13);holder.add(g);parcels.set(id,g)}g.position.set(p.x,0,p.z);g.visible=true}
function chooseWork(route,{extra=false}={}){const c=arc();if(!c||active()!==c.n||!['decision','rent'].includes(c.stage)||extra&&(c.n!==1||!mamaInside()||canFinishRent(c)))return false;
 const round=extra?(c.workRound||0)+1:0;let plans=stagePlans(route);if(extra&&plans.length){const at=(round-1)*2%plans.length,need=Math.max(1,rentStatus(c,S().cash).remaining-Math.max(rentStatus(c,S().cash).wallet,...(G.gamePayments?.quote?.(1)||[]).map(q=>q.available||0)));plans=plans.slice(at).concat(plans.slice(0,at));let total=0;plans=plans.filter(q=>{if(total>=need)return false;total+=q.pay;return true})}const tasks=plans.map(q=>({...q,id:round?q.id+':extra-'+round:q.id}));
 if(!tasks.length)return false;update('collect',{route:extra?c.route:route,workRoute:route,workRound:round,tasks,task:0,cargo:null,earned:c.earned||0});say(route==='shift'?'Collect and carry each marked crate.':'The first parcel is ready for collection.',3);return true}
function cargoTick(c){const task=c.tasks?.[c.task];if(!task)return null;
 const route=c.workRoute||c.route,kind=route==='shift'?'crate':'parcel',progress=c.n===1?' · '+rentLine(c):'';
 if(c.stage==='collect'){const p=task.from;objective(p,'Collect '+task.fromName+' · '+(c.task+1)+'/'+c.tasks.length+progress);showParcel(p,task.id);return action(p,'Pick up '+kind+' '+(c.task+1),()=>{if(c.cargo||c.delivered?.includes(task.id))return;update('deliver',{cargo:task.id});say('Picked up '+kind+'. Bring it to '+task.toName+'.',3)},3.3)}
 // A grocery delivery to Mama is inside her unit, not on the street or in the lobby.
 const atHome=c.n===1&&(task.homeDelivery||task.recipient==='Mama'),p=atHome?mamaPoint():task.to;
 if(atHome&&!mamaInside()){objective(mamaGoal(),'Bring the groceries to Mama’s apartment · '+rentLine(c));return null}
 atActor(task.recipient,atHome?mamaActorPoint():dock(p));objective(p,'Deliver to '+task.toName+' · '+(c.task+1)+'/'+c.tasks.length+progress);
 const deliver=()=>{if(c.cargo!==task.id||atHome&&!mamaInside()||!creditDelivery(c,S(),task))return;c.task++;
  update(c.task<c.tasks.length?'collect':c.n===1?'return':'handover',{cargo:null});say(task.recipient+': Received. +$'+task.pay+(c.n===1?' · '+rentLine(c):''),3)};
 return atHome?mamaAction('Deliver '+kind+' '+(c.task+1),deliver):action(p,'Deliver '+kind+' '+(c.task+1),deliver,4);
}
function cargoPose(c){for(const p of parcels.values())p.visible=false;cargoModel.visible=!!c?.cargo&&!G.car&&!G.ride&&!G.heroDown&&!G.swim;if(cargoModel.visible){cargoModel.position.set(.04,1.12,.53);if(G.hero.arms){G.hero.arms[0].rotation.x=-.84;G.hero.arms[1].rotation.x=-.84;G.poseH7?.(G.hero,'push-left',.22,.1)}}}
const briefLines={
 1:[['Tay','Mama got the rent notice folded under the phone. There’s $2,500 left on it. She doesn’t want you worrying.'],['Mael','I’m home now. I can help. I ain’t bringing problem money into her house.'],['Tay','Try the job listings on DDen. Stores, rides, deliveries. Dre and Manny got a little work too.'],['Mael','I’ll bring her honest money.']],
 2:[['Big Ru','Tay said you showed up when nobody asked you to. Respect.'],['Mael','I need work that lasts past Friday.'],['Big Ru','My people need a few bags moved. Or run these club deliveries instead. Same neighborhood, different future.'],['Mael','I’ll make my own call.']],
 3:[['Kiko','The jeweler kept Mama’s old pawn receipt. There is a name on it Tay needs to hear.'],['Mael','I can ask the clerk directly. Or do what Ru asked me to do.'],['Kiko','One gets you paperwork; the other gets you attention. I will meet you after.']],
 4:[['Simone','Maverick remembers what happened at Ice Box. Before you do anything else, Mama needs her old records from First City.'],['Mael','I can talk to the teller. Tay is looking for a different kind of payoff.'],['Simone','Whatever you choose, leave here with a reason to go home. I won’t cover for you if you bring heat back.']]};
function routeChoice(c){const n=c.n;let opts=[];
 if(n===1)opts=[['Find honest work or pay Mama now',()=>{update('rent',{route:'open-work'});say('Earn clean wages through any job. Return to Mama whenever you are ready.',5)}],['Work the court supply shift · 3 crates',()=>chooseWork('shift')],['Deliver the neighborhood parcels · 2 stops',()=>chooseWork('parcels')]];
 if(n===2)opts=[['Run the club deliveries',()=>chooseWork('club')],['Accept Big Ru’s fictional inventory',()=>{const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};const baseline=h.soldBags||0;h.bags+=4;S().phone=true;S().frontSalesBaseline=baseline;update('sell',{route:'stock',baseline,saleKeys:[]});say('Big Ru: We count actual new transactions. Return the remaining inventory.',5)}]];
 if(n>=3)opts=[['Speak to the '+(n===3?'jewelry clerk':'bank teller')+' · recover records',()=>update('operation',{route:'records',operationLoot:[]})],['Follow Tay’s original '+(n===3?'Ice Box score':'First City score'),()=>update('operation',{route:'score',operationLoot:[]})]];
 question(main().list[n].name+' · Choose your approach',n===1?'Mama needs $2,500 for rent. Choose paid deliveries; each confirmed handover pays your real wallet. The rent is not paid until you hand the money to Mama inside her apartment.':n===2?'Your choice changes how you earn trust on the block.': 'Your approach changes the next scene and consequences. No reward is granted just for reaching a marker.',opts,{speaker:()=>cast.get(contacts[n]),tag:'Chapter '+(n+1)+' • '+main().list[n].name});
}
function beginBrief(c){const p=meetAt(c.n),who=contacts[c.n],lines=briefLines[c.n].map(q=>q.slice()),prior=(S().storyArcHistory||[]).find(h=>h.n===c.n-1);
 if(c.n===2&&prior)lines[0]=['Big Ru',prior.rentTone==='cheat'?'Tay says the rent was paid with the game’s cash shortcut. What you do from here still matters.':prior.rentTone==='concern'?'Tay says the rent is handled, but Mama worried about the choices behind it. You get to choose what happens next.':prior.rent>=150?'Tay says the rent is handled. You did not leave Mama waiting.':'Tay says you worked even when the rent was still short. I respect showing up.'];
 if(c.n===2){G.affiliations?.assign('tay','lantern');G.affiliations?.reveal('tay');lines.splice(1,0,['Big Ru','Tay has been with the Lantern crew a long time. He never wanted to bring that home to Mama. You still get to choose your own way.']);}
 if(c.n===3&&prior)lines.splice(1,0,['Kiko',prior.route==='club'?'Manny says you delivered every parcel without a fuss. That is why Tay sent me.':'Ru says you brought his work back. He is not the only one with a say in your future.']);
 if(c.n===4&&prior)lines.splice(1,0,['Simone',prior.route==='records'?'Kiko got the receipt you recovered. There is a matching household record at First City.':'Kiko heard what happened at Ice Box. The paperwork is still at First City; you can handle this differently.']);
 play('brief',lines,{[who]:dock(p)},()=>{update('decision');if(c.n===1&&c.cleanOnly&&cleanFunds(S()).total<rentStatus(c).remaining&&(Number(S().cash)||0)>=rentStatus(c).remaining){update('rent',{route:'open-work'});conscience(c)}else routeChoice(c)})}
function rentChoice(c){
 if(c!==arc()||!valid(1,'rent')||!mamaInside())return false;
 normalizeRent(c);const r=rentStatus(c,S().cash),opts=[];if(r.remaining===0){update('closing',{ending:'rent'});return true;}
 const canPay=()=>c===arc()&&valid(1,'rent')&&mamaInside()&&clearHeat();
 const received=paid=>{if(!paid)return false;
  if(canFinishRent(c)){trust('Mama',['concern','cheat'].includes(rentTone(c))?1:3);update('closing',{ending:'rent'});say('Rent fully paid. $'+paid+' received.',3);return true}
  trust('Mama',1);save();say('Mama received $'+paid+'. $'+rentStatus(c).remaining+' still due.',3);rentChoice(c);return true};
 const payment=amount=>{if(!canPay())return say('Talk to Mama inside after the search is clear.',3);
  if(c.cleanOnly){const result=chargeCleanPayment(S(),amount,{description:'Mama · family rent'});if(!result.ok){say('Mael: I ain’t bringing problem money into Mama’s house.',4);return rentChoice(c)}const paid=payRentReceipt(c,S(),result.receipt);if(!paid){refundPayment(S(),result.receipt.id);return false}return received(paid)}
  if(G.gamePayments?.choose)return G.gamePayments.choose(amount,'Mama · family rent',receipt=>{if(!canPay())return false;const paid=payRentReceipt(c,S(),receipt);return received(paid)});
  const paid=payRent(c,S(),amount);if(!paid){say('You don’t have that money available.',3);return rentChoice(c)}return received(paid)};
 const sources=G.gamePayments?.quote?.(1)||[],available=c.cleanOnly?cleanFunds(S()).total:Math.max(r.wallet,...sources.map(q=>q.available||0));
 if(r.remaining&&available>=r.remaining)opts.push(['Pay the $'+r.remaining+' rent',()=>payment(r.remaining)]);
 if(available>0&&r.remaining>0){const amount=Math.min(500,available,r.remaining);if(amount<r.remaining)opts.push(['Hand over a partial payment ($'+amount+')',()=>payment(amount)])}
 if(c.cleanOnly&&available<r.remaining&&r.wallet+(Number(S().bank)||0)>=r.remaining)opts.push(['Tell Tay you already have the money',()=>conscience(c)]);
 if(r.remaining>0){opts.push(['Find legitimate work in DDen',()=>G.employment?.openDDen?.()],['Ask Dre for another paid crate shift',()=>chooseWork('shift',{extra:true})],['Ask Manny for another paid delivery round',()=>chooseWork('parcels',{extra:true})],['I’ll come back with the rest',()=>{say('Mama: Come back safe. The remaining $'+rentStatus(c).remaining+' is still due.',4);save()}])}
 question('Mama · The rent notice',rentLine(c)+'\nWallet: $'+r.wallet+(sources.length?' · Choose cash or an opened game bank account at payment.':'')+'\nClean funds: $'+available+' · Mael won’t bring unverified money into Mama’s home. Work anywhere, pay in installments, or return later.',opts,{speaker:()=>cast.get('Mama'),tag:'Chapter 1 · Mission 2 • Run That Money'});return true;
}
function conscience(c){play('rent-conscience',[['Mael','I got the money right now. But I ain’t bringing problem money into Mama’s house.'],['Tay','Bruh, you just got out. Ain’t no way all that came from wages. If you stumbled on some bag after trouble, leave that mess far away from your mama.'],['Mael','I’ll earn it right. She got enough to worry about.']],{},()=>rentChoice(c))}
function returnTalk(c){if(c.n===1&&!mamaInside())return;const p=home(),who=c.n===1?'Mama':'Tay',lines=c.n===1?[['Mama','Come sit down. Tay told me you were working. How did it go?'],['Mael','I got paid $'+rentStatus(c).earned+' for the work I did. I brought what I could.'],['Mama','Let’s count what’s left. If you don’t have the whole amount, don’t lie to me. We’ll work it out.']]:c.n===2?[['Tay','Ru heard you followed through. That matters around here.'],['Mael','I picked my own lane. Tell him I kept my word.']]:c.n===3?[['Tay','Kiko called. Mama was waiting by the window.'],['Mael','Whatever happened out there stays out there. I know where I live.']]:[['Mama','I don’t want the city talking about you. I want you here tomorrow.'],['Mael','You will see me tomorrow. I need to finish what I started.']];
 play('return',lines,{[who]:c.n===1?mamaActorPoint():dock(p)},()=>{if(c.n===1){update('rent');rentChoice(c)}else{update('closing');closeTalk(c)}})
}
function closeTalk(c){if(c.n===1&&(!mamaInside()||!canFinishRent(c)))return;const p=home(),who=c.n===1||c.n===4?'Mama':'Tay',lines=c.n===1?(c.ending==='rent'?[['Mama','That’s the whole rent. I can put this notice away now. Thank you, baby.'],['Mael','You don’t have to carry it alone anymore.'],['Mama','Just keep coming home. That matters more than money.']]:[['Mama','We’ll stretch it. Come back safe, and keep your promise.'],['Mael','I will.']]):c.n===2?(c.route==='stock'?[['Tay','Big Ru got the message. He knows you followed through.'],['Mael','That does not mean I owe him every tomorrow.']]:[['Tay','Manny says the deliveries were clean.'],['Mael','Work feels different when nobody is looking over my shoulder.']]):c.n===3?(c.route==='records'?[['Tay','Kiko has the papers. Mama will be glad.'],['Mael','Good. Some doors are better opened with words.']]:[['Tay','Kiko said you came back. That was the deal.'],['Mael','It cost more than you think.']]):c.route==='records'?[['Mama','These are the records I was looking for. We can start over.'],['Mael','That is the point.']]:[['Mama','The door is open. But don’t turn this home into a hiding place.'],['Mael','I know. Tomorrow, my own choices.']];
 if(c.n===1&&canFinishRent(c)){const tone=rentTone(c);if(tone==='cheat')lines.splice(1,0,['Mama','That money came from somewhere I do not understand. I want to see you build something honest.']);else if(tone==='concern')lines.splice(1,0,['Mama','Some of that money came from choices I worry about. Paying a bill does not erase what happened. I need you safe.']);else if(tone==='uncertain')lines.splice(1,0,['Mama','I know not every dollar came with a receipt. I want you working toward something honest.']);else lines.splice(1,0,['Mama','You put in honest hours for this. That means something.']);}play('closing',lines,{[who]:c.n===1?mamaActorPoint():dock(p)},()=>{if(c.n===1&&!canFinishRent(c))return;remember(who);update('done');const history=S().storyArcHistory||=[];if(!history.some(q=>q.n===c.n)){history.push({n:c.n,route:c.route,ending:c.ending||null,earned:c.earned||0,rent:c.rent||0,...(c.n===1?{rentDue:rentStatus(c).due,rentSources:rentSources(c),rentTone:rentTone(c)}:{}),clock:S().clock||0});history.splice(0,Math.max(0,history.length-5))}save()})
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
 question(who+' · Handover','This is a relationship choice, not an automatic payout. The final reward is awarded once after you return home.',opts,{speaker:()=>cast.get(who),tag:'Chapter '+(c.n+1)+' • '+main().list[c.n].name})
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
function recordChoice(c,q){question('Clerk · Document request','The requested fictional household record is ready for release.',[['Confirm and collect the sealed records',()=>update('records-collect')],['Ask for a written receipt',()=>{trust('Mama',1);update('records-collect',{receipt:true})}]],{speaker:()=>cast.get('Clerk'),tag:'Mission • Document request'})}
function recordSale(saleKey){const c=arc();if(active()!==2||c?.n!==2||c.stage!=='sell'||c.route!=='stock')return;c.saleKeys||=[];if(!c.saleKeys.includes(String(saleKey))){c.saleKeys.push(String(saleKey));save()}}
function recordLoot(id,key){const c=arc();if(!c||active()!==c.n||c.n<3||c.route!=='score'||opRoom(c)!==id)return;c.operationLoot||=[];if(!c.operationLoot.includes(key)){c.operationLoot.push(key);save()}}
function recordExit(id){const c=arc();if(!c||active()!==c.n||c.n<3||opRoom(c)!==id)return;if(c.route==='records'&&c.stage==='exit'&&c.cargo){update('handover',{cargo:null});return}if(c.route==='score'&&c.stage==='operation'&&(c.operationLoot||[]).length>=(c.n===3?2:1))update('handover')}
G.storyEvents={sale:recordSale,loot:recordLoot,exit:recordExit,canLoot:(id,key)=>{const c=arc();return !(c&&active()===c.n&&c.n>=3&&opRoom(c)===id&&(c.route==='records'||(c.operationLoot||[]).includes(key)))},priorLoot:id=>{const c=arc();return c&&active()===c.n&&c.n>=3&&c.route==='score'&&opRoom(c)===id?[...(c.operationLoot||[])]:[]}};

// Opening episodes are separate scenes within Chapter 1. Legacy active
// set-pieces retain their existing state; only newly started 03–05 use this director.
function openingDone(c,choice){c.ending=choice;update('done');const h=S().storyArcHistory||=[];if(!h.some(q=>q.n===c.n))h.push({n:c.n,route:'opening',ending:choice,clock:S().clock||0});save()}
function openingChoices(c,who,text,choices){question(who,text,choices.map(([label,key,who2,delta])=>[label,()=>{trust(who2,delta);openingDone(c,key)}]),{speaker:()=>cast.get(who),tag:'Chapter 1 · Mission '+(c.n+1)})}
function opening(c,dt,t){const n=c.n,p=n===2?outside('dice',3,4):n===3?outside('diner',3,4):outside('court',3,4),q=home();
 if(n===2){atActor('Big Ru',dock(p));atActor('Kiko',worldPoint(p,-1.7,2));atActor('Deuce',worldPoint(p,1.5,-1.7));objective(p,'Join the neighborhood gathering');if(c.stage==='briefing')return action(p,'Meet the old faces',()=>play('old-faces',[['Big Ru','Four years. You still know where to find us.'],['Kiko','Half the block changed while you were gone.'],['Deuce','Look at you. Four years and you still get the good seat.'],['Mael','We ain’t gotta make this a problem.']],{'Big Ru':dock(p),'Kiko':worldPoint(p,-1.7,2),'Deuce':worldPoint(p,1.5,-1.7)},()=>update('opening-choice')),5.5);
 if(c.stage==='opening-choice')return action(p,'Respond to Deuce',()=>openingChoices(c,'Deuce','The room is waiting for your answer.',[['Laugh it off','laugh','Deuce',0],['Pull him aside and talk','private','Deuce',2],['Check him in front of everyone','public','Deuce',-3]]),5.5)}
 if(n===3){if(c.stage==='briefing'){atActor('Tasha',dock(p));objective(p,'Pick up Tasha after her shift');return action(p,'Meet Tasha',()=>play('night-shift',[['Tasha','You know what it cost keeping this house together?'],['Mael','Let me get you home. You ain’t gotta carry it all.']],{'Tasha':dock(p)},()=>update('opening-trip',{tashaPos:copy(p)})),5)}
 if(c.stage==='opening-trip'){const pos=c.tashaPos||copy(p),g=atActor('Tasha',pos);const h=G.hero.position;const v=G.car?.g||G.ride?.g;if(v&&dist(pos,v.position)<8||v&&c.tashaRiding){const vp=v.position;c.tashaRiding=true;g.position.set(vp.x,.65,vp.z);g.visible=false;keepActors.delete('Tasha');c.tashaPos={x:vp.x,z:vp.z};}else if(!v){c.tashaRiding=false;const d=dist(pos,h);if(d>1.8){const step=Math.min(d-1.6,dt*3.2);move(g.position,(h.x-pos.x)/d*step,(h.z-pos.z)/d*step,.35);walk(g,step>.01,t);c.tashaPos=copy(g.position)}}objective(q,'Take Tasha home · Dad is calling; Tay sent a message');if(near(q,5)&&dist(c.tashaPos,q)<8)return action(q,'Talk with Tasha',()=>play('night-calls',[['Tasha','Dad been trying to reach you.'],['Mael','Tay just texted too. Everybody needs something.'],['Tasha','I just want you to be here for once.']],{'Tasha':dock(q)},()=>update('opening-choice')),5)}
 if(c.stage==='opening-choice'){atActor('Tasha',dock(q));objective(q,'Choose who gets your time');return action(q,'Answer the calls',()=>openingChoices(c,'Tasha','Who gets your attention tonight?', [['Call Dad back','dad','Dad',2],['Help Tay after dropping Tasha','tay','Tay',2],['Stay here with Tasha','tasha','Tasha',3]]),5)}}
 if(n===4){if(c.stage==='briefing'){atActor('Tay',dock(p));atActor('Deuce',worldPoint(p,-2,2));objective(p,'Meet Tay for the evening');return action(p,'Join Tay',()=>play('lights-dispute',[['Tay','Ru been asking about you.'],['Deuce','People getting real comfortable since you came home.'],['Tay','Not tonight, man.'],['Mael','Everybody breathe. What’s really going on?']],{'Tay':dock(p),'Deuce':worldPoint(p,-2,2)},()=>update('opening-dispute')),5)}
 if(c.stage==='opening-dispute'){atActor('Tay',dock(p));atActor('Deuce',worldPoint(p,-2,2));objective(p,'Decide how to handle the argument');return action(p,'Respond to the dispute',()=>question('Before the Lights Go Out','The argument is escalating. What does Mael do?',[['Calm everyone down',()=>{trust('Mama',2);trust('Tay',1);update('opening-return',{choice:'calm'})}],['Stand with Tay',()=>{trust('Tay',3);trust('Deuce',-2);update('opening-return',{choice:'loyal'})}],['Walk away',()=>{trust('Tay',-1);update('opening-return',{choice:'leave'})}]],{tag:'Chapter 1 · Mission 5'}),5)}
 if(c.stage==='opening-return'){objective(q,'Return to the apartment');return action(q,'Go home',()=>{const lines=[['Mael','Still the same hallway.'],['Tay','Ru wants to talk. Tomorrow.']];play('lights-close',lines,{},()=>{S().openingRuMessage={from:'Tay',text:'Ru wants to talk. Tomorrow.',at:S().clock};openingDone(c,c.choice)})},5)}}
 return null
}
function fresh(n){return {v:4,n,...(n===1?{rentDue:RENT_DUE,cleanOnly:true}:{}),...(n>=2?{openingVersion:1}:{}),stage:'briefing',route:null,cargo:null,tasks:[],task:0,earned:0,rent:0,rentPayments:[],workRound:0,delivered:[],operationLoot:[],saleKeys:[],dialogue:null}}
function migrate(n){const c=fresh(n),mp=S().mp,old=mp?.n===n?Number(mp.phase)||0:0;
 // Only transfer previously established progress; never mint another reward or refill inventory.
 if(old>=1){delete c.openingVersion;c.stage=n===1?'return':(old>=3?'closing':old>=2?'return':'handover');c.route=n===1?'legacy-work':n===2?'stock':'score';c.ending=mp.choice||null;}
 else if(n===2&&Number.isFinite(S().frontSalesBaseline)){delete c.openingVersion;c.stage='sell';c.route='stock';c.baseline=S().frontSalesBaseline;c.legacySales=true}
 else if(n>=3&&(S().jobInterior?.id===opRoom(c)||S().did?.[opRoom(c)])){delete c.openingVersion;c.stage='operation';c.route='score';c.operationLoot=[...(S().jobInterior?.job?.looted||[])];if(!S().jobInterior&&S().did?.[opRoom(c)]){c.operationLoot=n===3?['legacy-case-a','legacy-case-b']:['vault'];c.stage='handover'}}
 S().storyArc=c;save();return c
}
function install(){const m=main()?.list;if(!m)return false;
 m[0].name='The Keys Still Fit';m[1].to=()=>home();m[2].name='Old Faces, New Rules';m[2].to=()=>outside('dice',3,4);m[3].name='The Night Shift';m[3].to=()=>arc()?.n===3&&!arc().openingVersion&&active()===3?G.specialStorefronts?.jewels?.door||outside('diner',3,4):outside('diner',3,4);m[4].name='Before the Lights Go Out';m[4].to=()=>arc()?.n===4&&!arc().openingVersion&&active()===4?G.specialStorefronts?.bank?.door||outside('court',3,4):outside('court',3,4);for(let n=1;n<=4;n++){const x=m[n];x.scripted=true;x.start=()=>{cleanup();S().storyArc=fresh(n);S().mp=null;owner=S();save()};x.done=()=>arc()?.n===n&&arc().stage==='done'&&!scene&&(n!==1||canFinishRent(arc()));}
 const oldRemark=G.storyRemark;G.storyRemark=()=>{if(active()===0){oldRemark?.();return}if(active()>0&&arc())director(0,0)};
 return true
}
install();
function director(dt,t){
 if(!G.playing)return;
 if(owner!==S()){cleanup();owner=S()}
 const n=active();if(n===0){const profiles=S().storyCastProfiles||={};for(const [who,g] of Object.entries(G.chapterOne?.cast?.()||{}))if(g.h7&&!profiles[who])profiles[who]={...g.h7.profile};return}
 if(!(n>=1&&n<=4)){
  // After the opening Mama is available in her real unit. Talking to her is
  // optional, and marks the next mission only after the player chooses it.
  if(n<0&&(S().mission||0)===1&&mamaInside()){
   keepActors.clear();atActor('Mama',mamaActorPoint());sweepActors();
   if(near(mamaPoint(),2.8)&&!G.doorBusy&&!G.heroDown&&!G.cinematicActive?.()&&document.getElementById('panel').hidden){
    const a={label:'Talk to Mama about rent',run:()=>{if(!mamaInside()||active()>=0||(S().mission||0)!==1)return;
      question('Mama · Friday rent','“I’m $2,500 short. I’ll make it work somehow, but if you want to help, Tay knows some paid shifts.”',[['Ask Tay about paid work',()=>{if(mamaInside()&&active()<0)main().mark(1)}],['I need a little time',()=>say('Mama: Take your time, baby. We’ll talk later.',3)]],{speaker:()=>cast.get('Mama'),tag:'Family • Friday rent',dismissible:true})}};
    G.storyAction=a;G.action=a;
   }
   return;
  }
  if(scene||cast.size||parcels.size)cleanup();return
 }
 const c=arc()?.n===n?arc():migrate(n);if(n===1){if(!['done','closing'].includes(c.stage))c.cleanOnly=true;if(c.v!==4||!c.rentDue){normalizeRent(c);c.v=4;save()}if(['closing','done'].includes(c.stage)&&!canFinishRent(c)){update('rent',{ending:null})}}keepActors.clear();cargoPose(c);let a=null;
 if(scene){sceneTick(dt,t);sweepActors();G.storyAction=null;G.action=null;return}
 const p=meetAt(n),who=contacts[n];
 if(c.openingVersion===1&&n>=2)a=opening(c,dt,t);
 else if(c.stage==='briefing'){atActor(who,dock(p));objective(p,'Meet '+who+' · briefing');if(near(p,7)&&document.getElementById('panel').hidden&&!G.doorBusy)beginBrief(c);else a=action(p,'Briefing with '+who,()=>beginBrief(c),6.5)}
 else if(c.stage==='decision'){atActor(who,dock(p));objective(p,'Discuss your approach with '+who);a=action(p,'Choose your approach',()=>routeChoice(c),6.5)}
 else if(c.stage==='collect'||c.stage==='deliver')a=cargoTick(c)
 else if(c.stage==='sell'){const h=S().hustle||{},count=c.legacySales?Math.max(0,(h.soldBags||0)-(c.baseline||0)):c.saleKeys.length;objective(outside('dice',3,4),'Complete three actual fictional transactions · '+Math.min(3,count)+'/3');if(count>=3)update('handover')}
 else if(['operation','records-confirm','records-collect','exit'].includes(c.stage))a=operation(c)
 else if(c.stage==='handover')a=handover(c)
 else if(c.stage==='handover-choice'){const q=n===2?outside('dice',3,4):n===3?outside('diner',-5,5):outside('court',4,4);atActor(who,dock(q));objective(q,'Confirm your handover choice');a=action(q,'Discuss handover',()=>handoverChoice(c,q,who),5.7)}
 else if(c.stage==='return'){if(n===1){const q=mamaGoal();objective(q,(mamaInside()?'Talk to Mama about the rent':'Return to Mama’s apartment through the lobby')+' · '+rentLine(c));if(mamaInside()){atActor('Mama',mamaActorPoint());a=mamaAction('Talk to family',()=>{if(!clearHeat())return say('Resolve the active police search before bringing it home.');returnTalk(c)})}}
  else{const q=home();atActor('Tay',dock(q));objective(q,clearHeat()?'Return home and talk to family':'Clear active search before returning home');a=action(q,'Talk to family',()=>{if(!clearHeat())return say('Resolve the active search before bringing it home.');returnTalk(c)},5.8)}}
 else if(c.stage==='rent'){const q=mamaGoal();objective(q,(mamaInside()?'Discuss rent with Mama':'Return inside Mama’s apartment')+' · '+rentLine(c));if(mamaInside()){atActor('Mama',mamaActorPoint());a=mamaAction('Discuss the rent',()=>rentChoice(c))}}
 else if(c.stage==='closing'){if(n===1){const q=mamaGoal();objective(q,'Finish the family conversation · '+rentLine(c));if(mamaInside()){atActor('Mama',mamaActorPoint());if(near(mamaPoint(),2.8))closeTalk(c);else a=mamaAction('Finish chapter conversation',()=>closeTalk(c))}}
  else{const q=home();atActor(n===4?'Mama':'Tay',dock(q));objective(q,'Finish the chapter conversation');if(near(q,6))closeTalk(c);else a=action(q,'Finish chapter conversation',()=>closeTalk(c),6)}}
 G.storyAction=a&&!scene?a:null;if(G.storyAction&&!G.car&&!G.ride)G.action=G.storyAction;if(scene){G.storyAction=null;G.action=null}sceneTick(dt,t);sweepActors()
}
G.hooks.push(director);
G.authoredStory={rentStatus:()=>arc()?.n===1?rentStatus(arc(),S().cash):null,get state(){return arc()},get scene(){return scene?{key:scene.key,i:scene.i,n:scene.lines.length,speaker:scene.lines[scene.i]?.[0]}:null},next:advanceScene,skip:()=>endScene(),cast:()=>Object.fromEntries(cast)};
