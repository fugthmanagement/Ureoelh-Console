// Doors, shops, games, the smartphone and the mission director.
import {G,PLACES,panel,say,save} from './city3d.js?v=322';
import './city-dialogue.js?v=322';
const die=()=>1+(Math.random()*6|0),S=()=>G.s,pay=(n,fn)=>{if(S().cash<n)return say('You need $'+n+'.');S().cash-=n;fn()};
function bet(game){const s=S();pay(5,()=>{const a=game==='dice'?die()+die():2+(Math.random()*13|0),b=game==='dice'?die()+die():2+(Math.random()*13|0);
 if(a>b){s.cash+=11;s.rep++}else if(a===b)s.cash+=5;
 again(game,`You: ${a} · House: ${b}. ${a>b?'You win $11!':a===b?'Push, money back.':'House takes it.'}`)})}
const again=(game,text)=>setTimeout(()=>panel(game==='dice'?'Dice Alley':'Card Room',text||'$5 a round, high number wins. Fictional cash.',[[game==='dice'?'Roll the dice ($5)':'Draw a card ($5)',()=>bet(game)]]),0);
const DOORS={
 prison:()=>panel('County Lockup','You are not going back in there.',[]),
 phone:()=>{const clerk={id:'sae-clerk-main',clerk:true,shop:'sae',name:'S.A.E. salesperson',job:'electronics salesperson',persona:'employee'},reopen=()=>DOORS.phone();if(G.devices?.openShop)return G.devices.openShop({title:'S.A.E. Electronics',clerk});const choices=[...(G.dialogue?.saeChoices?.(clerk,{reopen})||[]),...(G.devices?.shopChoices?.({reopen})||[])];return panel('S.A.E. — Smart Ass Electronics','Phones, chargers and electronics. Smart devices, smarter attitude.',choices)},
 clothes:()=>panel('Threads','Now wearing: '+S().fit,[['Streetwear — $25',()=>pay(25,()=>{S().fit='Streetwear';S().rep+=1;dress()})],['Designer fit — $80',()=>pay(80,()=>{S().fit='Designer';S().rep+=3;dress()})]]),
 store:()=>panel('Corner Store','Rain comes through here.',S().umbrella?[]:[['Buy umbrella — $12',()=>pay(12,()=>{S().umbrella=true;say('Umbrella ready.')})]]),
 dice:()=>G.dice?G.dice():again('dice'),cards:()=>G.poker?G.poker():again('cards'),
 court:()=>panel('Community Court','Work is steady. A lick pays more and brings heat.',[
  ['Day job — carry crates',()=>job()],
  ['Hit a lick with a partner',()=>{const s=S();if(!s.contacts.length)return say('Nobody trusts you yet. Get somebody’s number first.');const who=s.contacts.at(-1);G.side?.chooseScenario(who,{kind:'Hustler',pay:180})}]]),
 home:()=>panel('Your Apartment',S().chapter>1?'Home. Rest and cool off.':'You made it. Going inside ends chapter one.',[[S().chapter>1?'Sleep (heat -1)':'Go inside',()=>home()]])};
function job(){const s=S();if(s.dayShift?.left>0)return say('Shift in progress: '+Math.ceil(s.dayShift.left)+'s remain. Stay near the job board.',3);s.dayShift={left:6};save();say('Working your shift… Stay near the job board. 6 seconds.',6)}
G.dayJob={get active(){return S().dayShift||null}};
const dress=()=>{if(G.wardrobe?.refresh)return G.wardrobe.refresh();G.hero.children[0].material=G.hero.children[0].material.clone();G.hero.children[0].material.color.set(S().look?.shirt||{Streetwear:'#22b8a6',Designer:'#d9b23a'}[S().fit]||'#d96b2b')};
function nextChapter(){const s=S(),options=[['licks',s.licks,'Somebody heard about your lick. Meet the crew at Dice Alley.','dice'],['jobs',s.jobs,'The court boss wants you full time. Report to the court.','court'],['contacts',s.contacts.length,'Your new contact has a plan. Meet at Threads.','clothes']].sort((a,b)=>b[1]-a[1]);
 return options[0][1]?options[0]:['start',0,'Get on your feet: buy a smartphone.','phone']}
G.completeHome=()=>home();G.doors=DOORS;
function home(){const s=S();if(s.chapter===1){const [,,text,at]=nextChapter();s.chapter=2;s.next={text,at};say('CHAPTER 1 COMPLETE. Next: '+text,8)}else{s.heat=Math.max(0,s.heat-1);s.clock+=240;say('You slept it off.')}save()}
const phoneBtn=document.createElement('button');phoneBtn.textContent='📱';phoneBtn.style.cssText='position:fixed;right:64px;top:10px';document.body.append(phoneBtn);
phoneBtn.onclick=()=>{const s=S();if(!G.playing)return;if(!s.phone)return panel('Old phone','Emergency calls only. Buy a smartphone at S.A.E. Electronics.',[]);
 panel('Phone',`Contacts: ${s.contacts.join(', ')||'none yet'}\nMessages: ${s.next?.text||'Nothing new.'}`,[['🏦 Bank app',()=>G.bank?.()],...Object.entries(PLACES).filter(([k])=>k!=='prison').map(([k,p])=>['Map to '+p.name,()=>{G.objective={text:'Go to '+p.name,at:k};G.manual=true}])])};
let chapter=0,wasPlaying=false;
G.hooks.push(dt=>{const s=S();if(!wasPlaying||chapter!==s.chapter){chapter=s.chapter;wasPlaying=s;if(!G.onlineMode){dress();G.manual=false}else G.manual=true}
 if(!G.onlineMode&&!G.manual)G.objective=s.chapter>1&&s.next?{...s.next}:{text:'Get to your apartment',at:'home'};
 if(s.dayShift&&s.dayShift.left>0&&!G.car&&!G.ride&&Math.hypot(G.hero.position.x-PLACES.court.door.x,G.hero.position.z-PLACES.court.door.z)<8){s.dayShift.left-=dt;if(s.dayShift.left<=0){s.dayShift=null;s.cash+=18;G.campaign?.recordCash(18,'wages','shift',s.cash-18);s.jobs=(s.jobs||0)+1;s.rep=(s.rep||0)+1;say('Shift done: +$18. Check the board for another shift.');save()}}
 const h=G.hero.position;G.jobBoardAction=!G.car&&!G.ride&&Math.hypot(PLACES.court.door.x-h.x,PLACES.court.door.z-h.z)<4.5?{label:'Job board · Community Court',run:DOORS.court}:null;for(const [k,p] of Object.entries(PLACES))if(Math.hypot(p.door.x-h.x,p.door.z-h.z)<4.5){G.action={label:k==='home'?'Enter':'Open',run:DOORS[k]};break}});
