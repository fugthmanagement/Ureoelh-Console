import {createPlayback,modeFlags} from './console-cinematic-core.js?v=324';
import {drawTheater} from './console-cinematic-theater.js?v=324';
import {caseDate} from './city-law-cases.js?v=324';
// NPC personalities, the hustle (fronts, bagging, buyers, debts) and a modern phone with bank and social apps.
import {G,person,say,save,panel} from './city3d.js?v=324';
import './city-social.js?v=324';
import './city-marketplace.js?v=324';
import './city-game-buffs.js?v=324';
import './city-pickup-mission.js?v=324';
import {ledger,recordContact,bookView,contactOrigins,rememberContact,contactOrigin,contactOriginLabel} from './city-hustle-book.js?v=324';
const S=()=>G.s,pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a)|0;
/* every person gets a profile; rich blocks call police, the hood calls a crew */
function profile(n){const mem=Number.isInteger(n.rid)?G.population?.memory?.(n.rid):null;if(mem?.gameHustleProfile)return n.profile=mem.gameHustleProfile;if(n.profile)return n.profile;const rich=n.g.position.x>40,r=Math.random();
 const type=r<(rich?.3:.06)?'caller':r<(rich?.4:.12)?'snitch':r<(rich?.46:.16)?'undercover':r<(rich?.5:.34)?'setup':r<.55?'square':'buyer';
 const profile={type,cheap:Math.random()<.35,money:rich?rnd(60,400):rnd(8,90)};if(mem)mem.gameHustleProfile=profile;return n.profile=profile}
/* goods: fictional product, sold by the bag */
const H=()=>ledger(S());
const CONNECTS=['Big Ru','Peanut','Tasha G','Old Man Cole'];
function offer(){const h=H(),who=pick(CONNECTS.filter(c=>!h.cut.includes(c)));if(!who||h.who)return;const oz=rnd(1,3),owe=oz*170;
 panel('📲 '+who,`"I got ${oz} ounce${oz>1?'s':''}. You want to help me push it? Bring me back $${owe}."`,[['Take the front',()=>{if(!G.storyPickup?.queue(who,oz*28,owe))return say('No accessible story pickup right now.');h.who=who;h.debt=0;h.left=0;recordContact(S(),{name:who,role:'supplier',count:1,clock:S().clock,kind:'agreement'});rememberContact(S(),{name:who,source:'story',place:'Story contact',channel:'number'});(S().contactProfiles||={})[who]||={type:'friend',risk:'medium',trust:20};say('Story pickup sent to your map and Messages. Collect it before the appointment expires.',5)}],['Not right now',()=>{}]])}
function payUp(){const h=H();if(!h.who)return;if(S().cash<h.debt)return say(`You need $${h.debt} cash for ${h.who}.`);S().cash-=h.debt;recordContact(S(),{name:h.who,role:'supplier',total:h.debt,clock:S().clock,kind:'settlement'});say(`${h.who}: "That is what I like to see."`);h.who=null;h.debt=0;S().rep+=3}
function fighters(count,why){const me=G.hero.position;if(me.x>500||!G.people)return;const people=G.people.filter(n=>!n.cop&&!n.down&&!n.crew&&!n.angry&&!n.squat&&!n.activityOverride&&!n.vehicle&&n.g.position.distanceTo(me)<30).slice(0,count);for(const n of people){n.angry=true;n.brave=true}if(people.length)say(why,4)}
function cutOff(){const h=H();if(!h.who)return;h.cut.push(h.who);say(`You and ${h.who} are done. They are sending people.`,4);h.who=null;h.debt=0;fighters(3,'Their people pulled up. Handle it.')}
function sell(n){const h=H(),p=profile(n),each=h.size*10;if(!h.bags)return say('No bags ready. Break it down in your phone → Stash.');if(!n?.g?.visible||n.cop||n.down||n.vehicle||n.g.position.distanceTo(G.hero.position)>5)return say('Move closer to an available customer.',2);const saleKey=String(n.rid??n.name),last=(h.lastSales||={})[saleKey],now=S().clock||0;if(Number.isFinite(last)&&now-last<60)return say(`${n.name}: "I am good for now."`);
 if(p.type==='square')return say(`${n.name}: "Get away from me with that."`);
 if(p.type==='caller'||p.type==='snitch'){G.crime?.(p.type==='caller'?2:1,`${n.name} called it in!`);return}
 if(p.type==='undercover'){G.crime?.(3,'Undercover! Run!');return}
 if(p.type==='setup')return fighters(2,`${n.name} texted their people. It is a setup!`);
 const price=Math.round(p.cheap?each*.55:each*(.9+Math.random()*.4)),scope=S(),memory=Number.isInteger(n.rid)?G.population?.memory?.(n.rid):null;
 if(!memory||memory.deceased||Math.max(0,Math.floor(Number(memory.cash??n.record?.cash)||0))<price)return say(n.name+': “Not today.”');
 panel(n.name,p.cheap?`"I only got $${price}."`:`"Yeah, I will take one for $${price}."`,[['Deal',()=>{if(S()!==scope||!h.bags||memory.deceased||!n.g?.parent||n.down||n.vehicle||!n.g.visible||n.g.position.distanceTo(G.hero.position)>5||(Number.isFinite(h.lastSales[saleKey])&&(S().clock||0)-h.lastSales[saleKey]<60))return;const cash=Math.max(0,Math.floor(Number(memory.cash??n.record?.cash)||0));if(cash<price)return say('That transaction is no longer available.');memory.cash=cash-price;h.lastSales[saleKey]=S().clock||0;h.bags--;h.soldBags=(h.soldBags||0)+1;S().cash+=price;G.campaign?.recordCash(price,'questionable','story-sale',S().cash-price);G.storyEvents?.sale(saleKey);const customers=S().customers||=[];let q=customers.find(x=>Number.isInteger(n.rid)&&x.rid===n.rid||x.rid==null&&x.name===n.name);if(!q){q={rid:Number.isInteger(n.rid)?n.rid:null,name:n.name,purchases:0,total:0,loyalty:0};customers.push(q)}if(Number.isInteger(n.rid))q.rid=n.rid;q.purchases++;q.total+=price;recordContact(S(),{id:Number.isInteger(n.rid)?n.rid:null,name:n.name,role:'customer',count:1,total:price,clock:S().clock,kind:'transaction'});q.loyalty=Math.min(100,q.loyalty+12);const book=S().contactProfiles||={};book[n.name]={type:'customer',risk:'low',repeatBuyer:q.purchases>1,trust:q.loyalty};rememberContact(S(),{id:n.rid,name:n.name,...contactPlace(),channel:'number'});say(q.purchases>1?n.name+' is a repeat customer · '+q.purchases+' purchases.':'Customer saved: '+n.name);save()}],['No deal',()=>{}]])}
/* the phone */
let phone;const phoneAllowed=()=>G.devices?.canUsePhone?.()??!!S().phone;
function phoneAccess(){if(phoneAllowed())return true;if(S().phone&&G.devices?.service?.handset?.().on===false)powerScreen();else if(S().phone&&G.devices?.battery?.()<=0)say('Battery empty; use your power bank or electronics counter.',4);else G.oldPhone?.();return false}
const phoneCSS=document.createElement('style');
phoneCSS.textContent=`
#citySmartphone .cityPhoneFrame{width:min(440px,94vw);height:min(640px,96dvh);border:8px solid #050507;border-radius:28px;color:#fff;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000c}
#citySmartphone .cityPhoneBody{overscroll-behavior:contain;touch-action:pan-y;min-height:0;scrollbar-width:thin}
#citySmartphone .cityPhoneBody>*{flex-shrink:0}
#citySmartphone .phoneTopbar,#citySmartphone .phoneNav{flex-shrink:0}
#citySmartphone .cityPhoneBody>button{min-height:44px;touch-action:manipulation}
#citySmartphone button{cursor:pointer;-webkit-tap-highlight-color:#ffffff30}
#citySmartphone .cityPhoneBody{min-width:0;overflow-x:hidden;-webkit-overflow-scrolling:touch}
#citySmartphone .servicePlans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#citySmartphone .servicePlans button{min-height:55px;padding:8px!important;font-size:12px!important;line-height:1.3;white-space:normal}
#citySmartphone .serviceControls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#citySmartphone .serviceControls button{min-height:44px;padding:8px!important;font-size:12px!important;line-height:1.3}
@media(max-width:340px){#citySmartphone .servicePlans{grid-template-columns:1fr}}

#citySmartphone .cityPhoneGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 6px}
#citySmartphone .cityPhoneGrid>button{background:none;border:0;color:#fff;font:600 11px system-ui;display:grid;justify-items:center;gap:4px;padding:0;min-width:0;word-break:break-word}
#citySmartphone .cityPhoneGrid>button span:first-child{width:54px;height:54px;border-radius:14px;background:var(--app-color);display:grid;place-items:center;font-size:27px}
#citySmartphone .phoneNav{display:flex;align-items:center;justify-content:space-around;gap:6px;padding:4px 10px 8px}
#citySmartphone .phoneNav button{background:#ffffff16;border:1px solid #ffffff32;border-radius:8px;color:#fff;padding:6px 16px;min-width:60px;font:600 11px system-ui;touch-action:manipulation}
#citySmartphone .phoneHomeBar{min-height:10px;padding:0!important}
#citySmartphone .phoneBrand{font:800 12px system-ui;letter-spacing:1.5px;color:#dcecfb;text-align:center}
#citySmartphone .phoneTopbar{display:flex;justify-content:space-between;padding:8px 14px;gap:4px;align-items:center;font:700 11px system-ui}
#citySmartphone .phoneTopbar .phoneClose{border:0;background:#ffffff16;color:#fff;border-radius:6px;padding:4px 8px}
#citySmartphone .os-grid .cityPhoneFrame{background:linear-gradient(145deg,#0d2a52,#263c80 68%,#4965a1);border-radius:25px}
#citySmartphone .os-grid .phoneTopbar{background:#0a1835}
#citySmartphone .os-tile .cityPhoneFrame{background:#102f36;border-radius:9px;border-color:#0b2229}
#citySmartphone .os-tile .phoneTopbar{background:#0d4650}
#citySmartphone .os-tile .cityPhoneGrid:not(.appList){grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#citySmartphone .os-tile .cityPhoneGrid:not(.appList)>button{background:var(--app-color);padding:10px;min-height:82px;grid-template-rows:1fr auto;justify-items:start;align-items:start;border-radius:3px;text-align:left;font-size:12px}
#citySmartphone .os-tile .cityPhoneGrid:not(.appList)>button span:first-child{background:none;width:36px;height:36px;border-radius:0;font-size:24px}
#citySmartphone .os-tile .cityPhoneGrid:not(.appList)>button[data-wide=true]{grid-column:span 2}
#citySmartphone .os-tile .appList{grid-template-columns:1fr}
#citySmartphone .os-tile .appList>button{display:flex;background:#ffffff0b;padding:5px 10px;gap:10px;align-items:center;justify-content:flex-start;font-size:13px;text-align:left}
#citySmartphone .os-tile .appList>button span:first-child{width:28px;height:28px;border-radius:3px;font-size:17px}
#citySmartphone .os-gesture .cityPhoneFrame{background:radial-gradient(ellipse at 22% 14%,#c783d5 0,#54418a 48%,#121838 100%);border-radius:38px}
#citySmartphone .os-gesture .phoneTopbar{background:#2b204b}
#citySmartphone .os-gesture .phoneDock{padding:10px;border-radius:18px;background:#ffffff28;grid-template-columns:repeat(4,minmax(0,1fr))}
#citySmartphone .os-gesture .phoneWidget{background:#ffffff20;border:1px solid #ffffff40;border-radius:18px;padding:12px;display:grid;gap:5px}
#citySmartphone .os-gesture .phoneGesture{width:140px!important;min-height:12px!important;background:#e9e4f5!important;border-radius:8px!important;padding:0!important;touch-action:none!important;min-width:0!important}
#citySmartphone .phoneToolbar{display:flex;gap:6px;align-items:center;justify-content:space-between;padding:4px 0}
#citySmartphone .phoneToolbar button{background:#ffffff1f;color:white;border:1px solid #ffffff30;border-radius:8px;padding:7px;font:600 12px system-ui}
#citySmartphone .phoneSearch{width:100%;background:#ffffff20;border:1px solid #ffffff40;padding:8px;border-radius:10px;color:white;box-sizing:border-box}
#citySmartphone .phoneSearch::placeholder{color:#e7edf1aa}
@media(orientation:landscape) and (max-height:500px){#citySmartphone .cityPhoneFrame{width:min(640px,95vw)!important;border-radius:20px!important;border-width:6px!important}#citySmartphone .cityPhoneBody{padding:7px 10px!important}#citySmartphone .cityPhoneGrid{grid-template-columns:repeat(6,minmax(0,1fr));gap:7px 4px}#citySmartphone .cityPhoneGrid>button{font-size:10px;gap:2px}#citySmartphone .cityPhoneGrid>button span:first-child{width:43px;height:43px;font-size:23px;border-radius:11px}#citySmartphone .os-tile .cityPhoneGrid:not(.appList){grid-template-columns:repeat(4,minmax(0,1fr))}#citySmartphone .os-tile .cityPhoneGrid:not(.appList)>button{min-height:66px;padding:6px}#citySmartphone .os-tile .cityPhoneGrid:not(.appList)>button span:first-child{width:28px;height:28px;font-size:20px}#citySmartphone .os-gesture .phoneDock{grid-template-columns:repeat(4,minmax(0,1fr))}#citySmartphone .os-tile .appList{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;document.head.append(phoneCSS);
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css||'';if(text!=null)e.textContent=text;return e};
const phoneModel=()=>G.devices?.model?.()||{brand:'NOVEX',model:'One',os:'Orbit OS',layout:'grid'};
let tileList=false,gestureDrawer=false,networkTimer=0,replayPlayer=null;
function stopReplay(){replayPlayer?.stop();replayPlayer=null}
function frame(title){
 clearTimeout(networkTimer);stopReplay();stopScanner();phone?.remove();const model=phoneModel(),layout=model.layout;phone=el('div','position:fixed;inset:0;z-index:25;display:grid;place-items:center;background:#0008;font-family:system-ui');phone.dataset.foregroundApp=title;phone.dataset.os=layout;phone.dataset.model=model.id||'novex-one';
 const theme=el('div','display:contents');theme.className='os-'+layout;const f=el('div','');f.className='cityPhoneFrame';
 const bar=el('div','');bar.className='phoneTopbar';const clock=el('span','',document.querySelector('.clock')?.textContent||'9:41'),brand=el('span','',model.brand+' · '+model.os),battery=el('span','',`${G.devices?.service?.network?.().label||'Offline'} ▮ ${Math.round(G.devices?.battery?.()??100)}%${G.devices?.isCharging?.()?' ⚡':''}`);brand.className='phoneBrand';battery.id='cityPhoneBattery';const x=el('button','','✕');x.className='phoneClose';x.setAttribute('aria-label','Close handset');x.onclick=close;bar.append(clock,brand,battery,x);
 const body=el('div','flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:9px');body.className='cityPhoneBody';
 const nav=el('nav','');nav.className='phoneNav';
 const button=(label,aria,action)=>{const b=el('button','',label);b.setAttribute('aria-label',aria);b.onclick=action;nav.append(b);return b};
 const returnHome=()=>{if(title==='Home'){gestureDrawer=false;tileList=false;open()}else open()};
 if(layout==='tile'){button('‹','Back to Start',()=>title==='Home'?close():open());button('▦ Start','Start home',returnHome);button(tileList?'Tiles':'All apps','Toggle app list',()=>{tileList=!tileList;open()});}
 else if(layout==='gesture'){
  button('‹','Go back',()=>title==='Home'&&gestureDrawer?(gestureDrawer=false,open()):title==='Home'?close():open());const home=button('','Swipe up for apps or home',()=>{if(title==='Home')gestureDrawer=!gestureDrawer;else gestureDrawer=false;open()});home.className='phoneHomeBar phoneGesture';let down=null,moved=false;
  home.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};moved=false;home.setPointerCapture?.(e.pointerId)});
  home.addEventListener('pointerup',e=>{if(!down)return;const dy=down.y-e.clientY,dx=Math.abs(down.x-e.clientX);down=null;if(dy>18||dx>24){moved=true;e.preventDefault();if(title==='Home')gestureDrawer=true;else gestureDrawer=false;open()}});
  home.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation();moved=false}},true);button('Apps','Open app drawer',()=>{gestureDrawer=true;open()})
 }else{button('‹','Back',()=>title==='Home'?close():open());const home=button('●','Home screen',returnHome);home.className='phoneHomeBar';button('▢','All applications',returnHome);}
 if(title!=='Home')body.append(el('h3','margin:0',title));f.append(bar,body,nav);theme.append(f);phone.id='citySmartphone';body.style.touchAction='pan-y';phone.append(theme);document.body.append(phone);G.phoneOpen=true;G.resetMovement?.();return body
}
const close=()=>{clearTimeout(networkTimer);stopReplay();stopScanner();phone?.remove();phone=null;G.phoneOpen=false;tileList=false;gestureDrawer=false;save()};
const row=(body,label,fn)=>{const b=el('button','padding:12px;border:0;border-radius:14px;background:#ffffff22;color:#fff;font:600 14px system-ui;text-align:left',label);b.type='button';b.onclick=fn;body.append(b);return b};
let oldPhone=null;
function citations(){close();G.court?.openPhone?.()}
function web(){if(!phoneAccess())return;const body=frame('Web');body.append(el('div','opacity:.8','Preset city websites'));row(body,'Harbor Trust - Bank',()=>bank());row(body,'County Court - Citations',()=>citations());row(body,'City Records',()=>{close();if(G.records)G.records();else say('City records are unavailable right now.')});row(body,'Public Safety - Wanted status',()=>{const b=frame('Public Safety');b.append(el('div','', 'Wanted level: '+Math.ceil(G.wanted||0)+' / 6'));row(b,'Back to Web',web)});row(body,'Back to phone',open)}
function open(){
 if(!phoneAccess())return;const body=frame('Home'),layout=phoneModel().layout,extras=G.phoneApps||[],rideApps=extras.filter(a=>['Cabby','No Step','Garage'].includes(a[1])),otherApps=extras.filter(a=>!rideApps.includes(a));
 const all=[...rideApps,['🎬','Missions','#ff375f',()=>{close();G.missionMenu?.()}],['📞','Calls','#35c759',()=>G.dialer?.open?.()],['🏦','Bank','#0a84ff',bank],['📨','Messages'+(G.inbox?.unread()?' · '+G.inbox.unread():''),'#35c759',()=>{close();G.inbox?.open()}],['💬','Buzz','#ff2d55',()=>social('home','buzz')],['⚡','Shenanigans','#f08a30',()=>social('activity','buzz')],['⚙️','Settings','#667b8d',settingsApp],['🔋','Battery','#378755',batteryApp],['📷','Camera','#8e8e93',camera],['🖼️','Gallery','#a665df',gallery],['📦','Stash','#30a46c',stashApp],['💼','Side jobs','#5d6bba',sideJobs],['👥','Contacts','#ff9f0a',contacts],['📋','Contracts','#39e8ff',()=>{close();G.contracts?.open?.()}],['🧾','Citations','#b8860b',citations],['🌐','Web','#2a7ab8',web],...otherApps,['✖','Close','#555',close]];
 const priority=['Calls','Messages','Bank','Settings','Battery','Camera','Gallery','Music','Buzz','Shenanigans','Police Dispatch','Vehicle Power','Cabby','No Step','Garage'];const rank=name=>{const i=priority.findIndex(p=>name===p||name.startsWith(p+' ·'));return i<0?999:i};all.sort((a,b)=>rank(a[1])-rank(b[1]));
 const grid=el('div','');grid.className='cityPhoneGrid';
 function fill(apps){grid.replaceChildren();for(const [icon,name,c,fn] of apps){const b=el('button','');b.style.setProperty('--app-color',c);b.dataset.app=name;b.dataset.wide=String(layout==='tile'&&['Buzz','Shenanigans','Police Dispatch'].includes(name));b.append(el('span','',icon),el('span','',name));b.onclick=()=>{if(phoneAccess())launchPhoneApp(name,()=>{fn();if(!document.getElementById('citySmartphone')&&document.getElementById('mvradio')?.hidden!==false){const p=document.getElementById('panel');if(p&&!p.hidden){const h=p.querySelector('h3');if(h)h.dataset.phoneApp=name.split(' · ')[0]}}});};grid.append(b)}}
 if(layout==='tile'){
  const toolbar=el('div','');toolbar.className='phoneToolbar';toolbar.append(el('b','',tileList?'All applications':'Start · live tiles'));const toggle=el('button','',tileList?'Tiles':'All apps');toggle.onclick=()=>{tileList=!tileList;open()};toolbar.append(toggle);body.append(toolbar,grid);if(tileList){grid.classList.add('appList');fill([...all].sort((a,b)=>a[1].localeCompare(b[1])))}else fill(all);
 }else if(layout==='gesture'&&!gestureDrawer){
  const widget=el('section','');widget.className='phoneWidget';widget.append(el('strong','font-size:21px;letter-spacing:.5px',document.querySelector('.clock')?.textContent||'9:41'),el('span','font-size:13px','Maverick City · '+Math.round(G.devices?.battery?.()??100)+'% battery'),el('small','opacity:.8','Swipe up on the home bar for your applications.'));
  const drawer=el('button','padding:10px;border-radius:13px;background:#ffffff20;color:white;border:1px solid #ffffff40','↑ Open app drawer');drawer.onclick=()=>{gestureDrawer=true;open()};body.append(widget,drawer,grid);grid.classList.add('phoneDock');fill(all.filter(a=>['Calls','Camera','Music','Buzz'].includes(a[1])));
 }else{
  const title=el('div','font-size:12px;font-weight:700;opacity:.8',layout==='gesture'?'Application drawer':'Home · applications');const search=el('input','');search.className='phoneSearch';search.placeholder='Search apps';search.setAttribute('aria-label','Search apps');search.oninput=()=>fill(all.filter(a=>a[1].toLowerCase().includes(search.value.toLowerCase())));body.append(title,search,grid);fill(all);
 }
}
// Simulated service speed only controls one app-open UI transition. It never
// sleeps the render loop, fetches external content or logs app data.
const NETWORK_APPS=new Set(['Buzz','Shenanigans','Pulse','Frame','Loop Local Beta','Web','Cabby','No Step','Police Dispatch','Messages','Bank']);
function launchPhoneApp(name,fn){
 const key=name.split(' · ')[0],service=G.devices?.service,net=service?.network?.(),owner=G.s;
 if(!NETWORK_APPS.has(key)||!service){fn();return}
 if(!net.online){const b=frame('Settings');b.append(el('strong','','No connection'),el('small','opacity:.9','Turn on Wi-Fi at a supported location or activate a fictional city mobile plan to open '+key+'. Your local apps and radio still work.' ));row(b,'Open phone settings',settingsApp);row(b,'Back to Home',open);return}
 const body=frame(key);body.append(el('div','padding:20px;text-align:center;background:#ffffff16;border-radius:14px','Connecting via '+net.label+' · '+net.speed+' Mbps…'));
 networkTimer=setTimeout(()=>{if(G.s!==owner||!body.isConnected||!phoneAllowed())return;if(G.devices?.service?.network?.().online)fn();else launchPhoneApp(name,fn)},net.delay);
}
function powerScreen(){const service=G.devices?.service;if(!service)return;close();panel('Smartphone powered off','Phone apps are unavailable while power is off. Turning it back on preserves your fictional contacts, messages and app data.',[['Power on',()=>{if(!service.power(true))return say('Battery empty; recharge the phone first.');open()}]])}
function settingsApp(){
 if(!phoneAccess())return;const service=G.devices?.service;if(!service)return;const b=frame('Settings'),r=service.state(),net=service.network(),active=service.active();
 const info=el('section','padding:12px;border-radius:14px;background:#142c36;display:grid;gap:7px');
 info.append(el('strong','font-size:18px','Network · '+net.label),el('small','','Simulated connection: '+net.speed+' Mbps · '+service.month()),el('small','','Paid plan: '+(active?active.name+' · $'+active.price+' this month':'No active plan this month')),el('small','','Renewal: '+(r.plan?service.plans[r.plan].name+' · $'+service.plans[r.plan].price+'/month':'None')+' · '+(r.autopay?'Automatic bank debit':'Manual payment')));
 b.append(info,el('small','opacity:.8','All charges use fictional game dollars. No real telecom account, network traffic or payment information. Wi-Fi is available in selected apartments and public interiors.'));
 b.append(el('b','','Choose a phone plan'));const plans=el('div','');plans.className='servicePlans';
 for(const [id,p] of Object.entries(service.plans))row(plans,p.name+' · $'+p.price+'/month · '+p.speed+' Mbps'+(r.plan===id?' · selected':''),()=>planDetails(id));b.append(plans);
 const controls=el('div','');controls.className='serviceControls';
 const h=service.handset?.();if(h){row(controls,'Power off smartphone',()=>{service.power(false);powerScreen()});row(controls,'Airplane mode: '+(h.airplane?'ON':'OFF'),()=>{service.airplane(!h.airplane);settingsApp()});row(controls,'Game line: MC-LINE-'+String(h.lineRevision).padStart(4,'0'),()=>{const body=frame('Settings');body.append(el('strong','','Fictional game line service'),el('small','','Refresh the game line label or clear a scripted service notice. Contacts and app data remain unchanged. This does not alter police/dispatch behavior or any real communications.'));row(body,'Reset fictional line label',()=>{service.resetStoryLine();settingsApp()});row(body,'Back',settingsApp)})}
 row(controls,'Wi-Fi: '+(r.wifi?'ON':'OFF')+(service.wifiAvailable()?' · network available here':' · no hotspot here'),()=>{service.toggle('wifi');settingsApp()});
 row(controls,'Mobile data: '+(r.data?'ON':'OFF'),()=>{service.toggle('data');settingsApp()});
 row(controls,'Bank auto-pay: '+(r.autopay?'ON':'OFF'),()=>{if(!r.plan){say('Select a plan first.');return}service.toggle('autopay');settingsApp()});b.append(controls);
 if(r.plan&&!active){row(b,'Pay this month from cash — $'+service.plans[r.plan].price,()=>{service.pay('cash');settingsApp()});row(b,'Pay this month from bank — $'+service.plans[r.plan].price,()=>{service.pay('bank');settingsApp()})}
 if(r.plan)row(b,'Cancel renewal',()=>{const body=frame('Settings');body.append(el('strong','','Cancel phone service?'),el('small','','Your paid month stays active. No further monthly debit.'));row(body,'Confirm cancellation',()=>{service.choose(null,false);settingsApp()});row(body,'Keep plan',settingsApp)});
 row(b,'Battery and usage',batteryApp);row(b,'Vehicle power',()=>{close();G.devices.vehicleCharging()});row(b,'Back to Home',open)
}
function planDetails(id){
 const service=G.devices.service,p=service.plans[id],active=service.active(),body=frame('Settings');body.append(el('strong','font-size:18px',p.name+' · $'+p.price+'/month'),el('small','','Simulated data speed '+p.speed+' Mbps. '+(active?'Your '+active.name+' plan stays active for the paid month; this choice takes effect next month.':'Activate with game cash or bank funds. Auto-renewal can be canceled at any time.')));
 if(active){row(body,'Select · manual renewal',()=>{service.choose(id,false);settingsApp()});row(body,'Select · monthly bank debit',()=>{service.choose(id,true);settingsApp()})}
 else{row(body,'Activate with game cash — $'+p.price,()=>{service.choose(id,false);service.pay('cash');settingsApp()});row(body,'Activate with game bank — $'+p.price+' and auto-renew',()=>{service.choose(id,true);service.pay('bank');settingsApp()});row(body,'Select without payment yet',()=>{service.choose(id,false);settingsApp()})}
 row(body,'Back to Settings',settingsApp)
}
function batteryApp(){
 if(!phoneAccess())return;const body=frame('Battery'),summary=el('div','padding:14px;border-radius:14px;background:#142c36;display:grid;gap:8px'),charge=el('strong','font-size:24px;color:#a8ffbe'),estimate=el('small','opacity:.9'),meter=el('progress','width:100%;accent-color:#63e29a');meter.max=100;const reserve=el('small','opacity:.9'),list=el('section','display:grid;gap:6px');summary.append(charge,meter,estimate,reserve);body.append(summary,el('strong','','App usage · this save'),el('small','opacity:.8','Actual foreground play time and radio listening, in minutes. Only app totals, no message or content history.'),list);
 const draw=()=>{const d=G.devices,b=Math.round(d?.battery?.()||0),n=d?.runtime?.({screen:true,app:'Battery',music:!!G.cityAudio?.isActive?.()})||0;charge.textContent=b+'%'+(d?.isCharging?.()?' ⚡ Charging':'');meter.value=b;estimate.textContent='Estimated '+Math.floor(n/60)+'h '+n%60+'m at current use (not including charging)';const bank=d?.carried?.('power-bank');reserve.textContent=bank?'Power bank: '+Math.round(bank.charge)+'%'+(d.bankCharging?.()?' ⚡ Charging':'')+' · Type-C input':'No power bank carried.';const records=Object.entries(d?.usage?.()||{}).sort((a,b)=>b[1]-a[1]);list.replaceChildren(...(records.length?records.map(([name,seconds])=>el('div','padding:8px;background:#ffffff12;border-radius:8px',name+' · '+(seconds/60).toFixed(1)+' min')):[el('small','','No measured app use yet.')]))};
 draw();let t=0;batteryRefresh=()=>{if(!body.isConnected){batteryRefresh=null;return}if(++t%5===0)draw()}
}
let batteryRefresh=null;
/* Live fictional in-game police scanner. The phone owns audio lifetime: no
 * dispatch speech when leaving the app, closing the handset or switching saves. */
let scanner=null,scannerLast=0,scannerTick=0,scannerScope='city',scannerVoice=true,scannerSave=null,scannerHasSpeech=false;
function cancelScannerVoice(){G.voice?.stop('radio')}
function stopScanner(){cancelScannerVoice();scanner=null;scannerSave=null;scannerTick=0}
function scannerVisible(){return !!(scanner?.body?.isConnected&&G.phoneOpen&&G.playing&&G.s===scannerSave&&!document.hidden)}
function sayScanner(line,repeat=false){if(!scannerVisible()||!scannerVoice)return false;return !!G.voice?.speak({actorId:'dispatch-radio',text:String(line),channel:'radio',priority:2,repeat,guard:()=>scannerVisible()&&scannerVoice})}
function scannerRows(){
 if(!scannerVisible())return;
 const list=G.dispatch?.radioHistory||[],last=list.at(-1)?.seq||0,local=G.police?.jurisdictionAt?.((G.car?.g||G.ride?.g||G.hero).position)?.precinct,accept=r=>scannerScope==='city'||!local||r.precinct===local,newRows=list.filter(r=>r.seq>scannerLast&&accept(r)),key=last+'|'+scannerScope+'|'+local+'|'+(G.dispatch?.caseRevision||0);
 scannerLast=last;if(newRows.length)for(const r of newRows.slice(-4))sayScanner(r.line);
 if(scanner.drawn!==key){scanner.drawn=key;const feed=list.filter(accept);scanner.log.replaceChildren();if(!feed.length)scanner.log.append(el('p','opacity:.75','Waiting for calls. When residents report incidents, dispatch, arriving units and observed descriptions appear here.'));
 for(const d of feed.slice(-35).reverse()){const card=el('article','display:grid;gap:6px;border-radius:12px;background:#122333;border:1px solid #375368;padding:10px');card.append(el('small','color:#8bbff5;font-weight:800;text-transform:uppercase',d.precinct+' · '+d.state+' · CALL '+d.missionId),el('span','line-height:1.4;font-size:13px',d.line));const local=G.police?.jurisdictionAt?.(d.position);if(local)card.append(el('small','opacity:.7',local.name+' · '+Math.round(d.position.x)+', '+Math.round(d.position.z)));scanner.log.append(card)}const cases=(G.dispatch?.cases||[]).filter(accept);scanner.cases.replaceChildren();scanner.cases.append(el('h3','margin:8px 0','Reported case files · '+cases.filter(c=>['investigating','reviewing'].includes(c.state)).length+' pending'));for(const c of cases.slice(-20).reverse()){const card=el('article','display:grid;gap:4px;padding:10px;border:1px solid #425c73;border-radius:12px;background:#122333');card.append(el('strong','color:#b8dfff',c.id+' · '+c.charge),el('small','opacity:.9',c.agency+' · '+c.state+' · '+c.tier+' review'),el('small','opacity:.75','Opened '+caseDate(c.openedAt)+' | Review '+caseDate(c.reviewAt)),el('small','opacity:.75',c.evidence.length+' evidence entries · '+c.handoffs.length+' handoff(s) · '+(c.subject==null?'unidentified subject':'recorded identification')));if(c.publicRumors?.length)card.append(el('small','color:#ffd6a5','Unverified public report: apparent death; identity unconfirmed. Case evidence unchanged.'));if(c.sceneOutcome)card.append(el('small','opacity:.75','Scene: '+c.sceneOutcome.replaceAll('-',' ')));scanner.cases.append(card)}}
 const count=G.dispatch?.missions?.filter(m=>!['incident','cancelled','expired','resolved'].includes(m.state)&&accept(m)).length||0,text=count+' open call'+(count===1?'':'s')+' · '+(scannerScope==='city'?'citywide':local||'nearby');if(scanner.status.textContent!==text)scanner.status.textContent=text;
}
function openScanner(){
 if(!phoneAccess())return;const body=frame('Police Dispatch');scannerSave=G.s;scannerLast=G.dispatch?.radioHistory?.at(-1)?.seq||0;scannerVoice=true;scannerScope='city';scannerHasSpeech=!!G.voice?.available&&!!G.voice?.enabled;
 const status=el('div','padding:12px;border:1px solid #5b9dc8;background:#12283a;border-radius:14px;color:#b6ffce;font-weight:800','Live · citywide');body.append(status,el('small','line-height:1.45;opacity:.8','In-game scanner. Transmissions reflect actual reported incidents and police responses, not your hidden location. Voice plays only with this app open.'));
 const voice=row(body,scannerHasSpeech?'🔊 Live voice: ON':G.voice?.enabled?'Live captions · local speech unavailable':'Live captions · enable dialogue voices in Audio options',()=>{if(!scannerHasSpeech)return;scannerVoice=!scannerVoice;if(!scannerVoice)cancelScannerVoice();voice.textContent=scannerVoice?'🔊 Live voice: ON':'🔇 Live voice: OFF'});voice.disabled=!scannerHasSpeech;
 const scope=row(body,'Channel: Citywide',()=>{scannerScope=scannerScope==='city'?'local':'city';scope.textContent=scannerScope==='city'?'Channel: Citywide':'Channel: Nearby precinct';cancelScannerVoice();scannerRows()});
 row(body,'Replay last transmission',()=>{const j=G.police?.jurisdictionAt?.((G.car?.g||G.ride?.g||G.hero).position)?.precinct,r=(G.dispatch?.radioHistory||[]).filter(d=>scannerScope==='city'||d.precinct===j).at(-1);if(r)sayScanner(r.line,true)});row(body,'Back to phone',open);
 const cases=el('section','display:grid;gap:7px'),log=el('section','display:grid;gap:7px');body.append(cases,log);scanner={body,status,log,cases,drawn:-1};scannerRows();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelScannerVoice();else if(scannerVisible())scannerLast=G.dispatch?.radioHistory?.at(-1)?.seq||0});
addEventListener('keydown',e=>{if(e.key==='Escape'&&scanner)close()});
G.phoneApps??=[];G.phoneApps.push(['📻','Police Dispatch','#133d65',openScanner]);
G.hooks.push(dt=>{if(!scanner)return;if(!scannerVisible()){stopScanner();return}if((scannerTick-=dt)<=0){scannerTick=.35;scannerRows()}});
G.dispatchScanner={open:openScanner,get active(){return scannerVisible()},get voiceEnabled(){return scannerVisible()&&scannerVoice}};
function bank(){close();G.wallet?.open?.()||(!G.wallet&&G.bank?.())}
// Instagram-like fictional city feed. Cards stay tied to accounts and observed
// events; no stock photo masquerades as an NPC photograph.
const buzzCSS=document.createElement('style');buzzCSS.textContent=`
#citySmartphone [data-social-skin]{--social-accent:#ff5e97;--social-panel:#191723;background:#100f19;padding:10px!important;gap:10px!important}
#citySmartphone [data-social-skin=pulse]{--social-accent:#39d6b2;--social-panel:#10282e;background:#07191c}
#citySmartphone [data-social-skin=frame]{--social-accent:#bd9af4;--social-panel:#282238;background:#171221}
#citySmartphone [data-social-skin]>h3{display:none}
#citySmartphone .buzzHeader{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 2px;color:white}
#citySmartphone .buzzHeader .socialTitle{display:grid;gap:2px}
#citySmartphone .buzzHeader button{min-height:40px;background:var(--social-accent);color:#111;border:0;border-radius:12px;padding:8px 12px;font-weight:800}
#citySmartphone .buzzTabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;flex:0 0 auto;border-bottom:1px solid #ffffff20;padding-bottom:5px}
#citySmartphone .buzzTabs>button{border:0;border-radius:8px;color:#c7c4d1;background:transparent;font:700 11px system-ui;padding:6px 2px;min-height:40px;display:grid;justify-items:center;gap:3px}
#citySmartphone .buzzTabs>button span:first-child{font-size:17px}
#citySmartphone .buzzTabs>button[aria-pressed=true]{background:#ffffff12;color:var(--social-accent);box-shadow:inset 0 -2px var(--social-accent)}
#citySmartphone .storyStrip{display:flex;overflow:auto;gap:12px;scrollbar-width:thin;padding:5px 0 8px;border-bottom:1px solid #ffffff20}
#citySmartphone .storyStrip button{min-width:60px;max-width:68px;background:none;color:#eae6f2;border:0;display:grid;justify-items:center;gap:4px;font:650 10px system-ui;text-align:center}
#citySmartphone .storyStrip .buzzAvatar{outline:2px solid var(--social-accent);outline-offset:2px}
#citySmartphone .buzzCard{background:var(--social-panel);border:1px solid #ffffff1a;border-radius:12px;overflow:hidden;display:grid;gap:9px;padding:10px;flex:0 0 auto}
#citySmartphone [data-social-skin=pulse] .buzzCard{border:0;border-radius:4px;border-left:3px solid var(--social-accent);gap:6px}
#citySmartphone [data-social-skin=pulse] .buzzCard img{max-height:130px;object-fit:cover}
#citySmartphone [data-social-skin=pulse] .buzzIdentity{grid-template-columns:34px minmax(0,1fr) auto}
#citySmartphone [data-social-skin=pulse] .buzzIdentity .buzzAvatar{width:32px!important;height:32px!important}
#citySmartphone [data-social-skin=frame] .buzzCard{border:1px solid #b59af244;border-radius:6px;padding:8px;gap:10px}
#citySmartphone [data-social-skin=frame] .buzzCard img{max-height:360px;object-fit:contain;border-radius:4px;order:-1}
#citySmartphone [data-social-skin=frame] .buzzAvatar{border-radius:12px}
#citySmartphone .buzzIdentity{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:9px}
#citySmartphone .buzzAvatar{width:42px;height:42px;border-radius:50%;border:2px solid var(--social-accent,#ec62a5);color:white;font:800 14px system-ui;display:grid;place-items:center}
#citySmartphone .buzzCard img{width:100%;max-height:290px;object-fit:contain;background:#0b1020;border-radius:5px}
#citySmartphone .buzzLine{font:600 12px/1.4 system-ui;color:#d9d5e8;overflow-wrap:anywhere}
#citySmartphone .buzzActions{display:flex;gap:6px;flex-wrap:wrap}
#citySmartphone .buzzActions>button,#citySmartphone .buzzIdentity>button{background:#ffffff12;border:0;border-radius:10px;color:white;font:700 12px system-ui;padding:7px 10px;min-height:36px}
#citySmartphone .buzzInput{background:#101222;border:1px solid #ffffff2b;border-radius:10px;padding:10px;color:white;font:14px system-ui;min-width:0}
#citySmartphone .socialMeta{display:flex;gap:7px;align-items:center;color:#ddd7e8;font-size:11px}
#citySmartphone .socialMeta b{background:#ffffff14;border-radius:5px;padding:4px 6px;color:var(--social-accent)}
#citySmartphone .socialPhotoGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
#citySmartphone .socialPhotoGrid button{padding:0;border:0;background:#171321;aspect-ratio:1;overflow:hidden;border-radius:3px}
#citySmartphone .socialPhotoGrid img{width:100%;height:100%;object-fit:cover;display:block}
#citySmartphone .socialStats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;text-align:center;font-size:11px;color:#cac5d5}
#citySmartphone .socialStats strong{display:block;font-size:19px;color:#fff}
#citySmartphone .socialSectionTitle{font-size:12px;font-weight:750;letter-spacing:.09em;text-transform:uppercase;color:var(--social-accent)}
#citySmartphone .galleryGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#citySmartphone .galleryGrid button{display:grid;gap:4px;background:#191a2a;border:1px solid #ffffff25;border-radius:9px;color:white;text-align:left;padding:4px;min-width:0}
#citySmartphone .galleryGrid img{width:100%;aspect-ratio:1.2;object-fit:cover;border-radius:6px}
`;document.head.append(buzzCSS);
const timeLabel=at=>{const clock=16+(Number(at)||0)/40,h=Math.floor(clock%24),m=Math.floor((clock%1)*60);return 'Day '+(1+Math.floor(clock/24))+' · '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const small=(text,css='opacity:.75;font-size:11px')=>el('small',css,text);
const button=(label,fn,css='')=>{const b=el('button',css,label);b.type='button';b.onclick=fn;return b};
function avatar(account,size=42){const d=el('span',`background:${account?.color||'#6c5c80'};width:${size}px;height:${size}px`,account?.initials||'?');d.className='buzzAvatar';return d}
const tags={conflict:'Street incident',traffic:'Traffic',police:'Police response',pursuit:'Moving response',emergency:'Emergency response',walk:'City life',rain:'Weather',work:'Work',errands:'Errands',shopping:'Shopping',social:'Conversation',meetup:'Meetup',photo:'Camera photo',scenery:'Scenery',activity:'Local activity'};
function postCard(p,rerender){
 const a=G.social.account(p.author);if(!a)return el('div');
 const card=el('article');card.className='buzzCard';card.dataset.postId=p.id;
 const head=el('div');head.className='buzzIdentity';const bio=el('div','min-width:0');const name=button(a.name,()=>buzzProfile(p.author),'padding:0;border:0;background:none;color:white;text-align:left;font:800 13px system-ui;overflow-wrap:anywhere');bio.append(name,el('div','font-size:10px;color:#d2cde0',a.handle),el('div','font-size:11px;color:#b8b9cd',p.place+' · '+timeLabel(p.at)));
 head.append(avatar(a),bio);if(p.author!=='player')head.append(button(G.social.state.follows.includes(p.author)?'Following':'Follow',()=>{G.social.follow(p.author);rerender()}));card.append(head);
 const image=p.photo&&G.social.photo(p.photo);if(image){const img=el('img');img.src=image.img;img.alt=image.owner==='player'?'Captured first-person game camera photo':'Actual in-game resident viewpoint';card.append(img,small(image.source+' · '+(image.owner==='player'?'in-game camera':'locally rendered NPC viewpoint')))}
 else{const tag=el('div','');tag.className='socialMeta';tag.append(el('b','',tags[p.kind]||'City update'),small(p.mediaExpired?'Photo no longer in gallery':'Observed update · no photo'));card.append(tag)}
 const body=el('p','margin:0;font-size:14px;line-height:1.45;color:#fff',p.caption);card.append(body);const clip=p.clip&&G.social.clip(p.clip);if(clip?.frames?.length)card.append(button('▶ Replay observed scene · '+clip.frames.length+' frames',()=>replayClip(p.clip,rerender),'background:#385467;border:1px solid #89b9cd;color:#fff;padding:10px;border-radius:10px'));if(p.clipExpired)card.append(small('Scene replay expired from this save.'));const act=el('div');act.className='buzzActions';const liked=G.social.state.likes.includes(p.id);
 act.append(button(`${liked?'❤️':'♡'} ${p.likes+(liked?1:0)}`,()=>{G.social.like(p.id);rerender()}),button('💬 '+p.comments.length+' comments',()=>{const input=card.querySelector('.buzzInput');input?.focus();input?.scrollIntoView({block:'nearest'})}));card.append(act);
 for(const c of p.comments){const who=G.social.account(c.author);if(!who)continue;const line=el('div');line.className='buzzLine';line.append(el('b','color:#fff',who.handle+' '),document.createTextNode(c.text));card.append(line)}
 const form=el('form','display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px'),input=el('input');input.className='buzzInput';input.maxLength=120;input.placeholder='Add a comment…';input.setAttribute('aria-label','Add a comment');const submit=el('button','border:0;border-radius:9px;background:#dc4c92;color:white;padding:8px 10px;font:700 12px system-ui','Post');submit.type='submit';form.onsubmit=e=>{e.preventDefault();if(G.social.comment(p.id,input.value))rerender()};form.append(input,submit);card.append(form);return card
}
function buzzTabs(body,current){
 const tabs=el('nav');tabs.className='buzzTabs';for(const [k,icon,name] of [['home','⌂','Feed'],['following','♡','Following'],['activity','⚡','Activity'],['people','⌕','People'],['profile','◉','Profile']]){const b=button('',()=>k==='profile'?buzzProfile('player'):social(k));b.append(el('span','',icon),el('span','',name));b.setAttribute('aria-label',k==='activity'?'Shenanigans':k==='home'?'For you':name);b.setAttribute('aria-pressed',String(current===k));tabs.append(b)}body.append(tabs);
}
const skins={buzz:'Buzz',pulse:'Pulse',frame:'Frame'};let socialSkin='buzz',feedLimit=8,feedView='home';
function preserveScroll(body,draw){const y=body.scrollTop;draw();const next=document.querySelector('#citySmartphone .cityPhoneBody');if(next)next.scrollTop=y}
function photoTiles(body,photos){if(!photos.length)return;const grid=el('div','');grid.className='socialPhotoGrid';for(const p of photos){const b=button('',()=>p.owner==='player'?photoDetail(p.id):publicPhoto(p));const img=el('img');img.src=p.img;img.alt='Observed photo · '+p.place;b.setAttribute('aria-label','View photo from '+p.place);b.append(img);grid.append(b)}body.append(grid)}
function publicPhoto(p){const body=frame('Photo');body.dataset.socialSkin=socialSkin;const a=G.social.account(p.owner);body.append(el('strong','',a?.name||'Resident'),el('small','',p.place+' · '+timeLabel(p.at)));const img=el('img','width:100%;max-height:380px;object-fit:contain;background:#100f19');img.src=p.img;img.alt='Actual observed public scene';body.append(img);row(body,'Back to profile',()=>buzzProfile(p.owner))}
function social(tab='home',skin=socialSkin,keepLimit=false){
 if(!phoneAccess())return;const next=Object.hasOwn(skins,skin)?skin:'buzz';if(!keepLimit||next!==socialSkin||tab!==feedView)feedLimit=8;socialSkin=next;feedView=tab;
 const body=frame(socialSkin==='buzz'&&tab==='activity'?'Shenanigans':skins[socialSkin]);body.dataset.socialSkin=socialSkin;G.social.refresh();
 const banner=el('div');banner.className='buzzHeader';const title=el('div');title.className='socialTitle';title.append(el('b','font:900 27px system-ui;letter-spacing:-1px',skins[socialSkin]),small(socialSkin==='pulse'?'City timeline':socialSkin==='frame'?'City journal':'Your city, your people'));banner.append(title,button('＋ Photo',camera));body.append(banner);buzzTabs(body,tab);
 if(tab==='people')return explore(body);
 const feed=G.social.feed(tab);if(tab==='home'&&socialSkin==='buzz'){const strip=el('div','');strip.className='storyStrip';for(const id of G.social.recentAuthors()){const a=G.social.account(id);if(!a)continue;const b=button('',()=>buzzProfile(id));b.setAttribute('aria-label','Profile '+a.name);b.append(avatar(a,46),el('span','',a.name.split(' ')[0]));strip.append(b)}if(strip.childElementCount)body.append(strip)}
 if(tab==='home'&&socialSkin==='frame'){const photos=feed.map(p=>p.photo&&G.social.photo(p.photo)).filter(Boolean);body.append(el('b','', 'Recent photographs'));photoTiles(body,photos.slice(0,9));if(!photos.length)body.append(small('No public photos yet. Only original game-camera images appear here.'));row(body,'Your photo gallery',gallery)}
 const section=el('div');section.className='socialSectionTitle';section.textContent=tab==='activity'?'Locally witnessed events':tab==='following'?'Following accounts':socialSkin==='pulse'?'Latest observed timeline':'Recent posts';body.append(section);
 if(!feed.length)body.append(el('p','padding:12px;background:#ffffff15;border-radius:10px;line-height:1.45',tab==='following'?'Follow resident accounts to see their observed updates here.':tab==='activity'?'No locally witnessed street incidents have been posted yet.':'Quiet right now. Actual resident updates will appear as the city plays.'));
 const visible=feed.slice(0,feedLimit),refresh=()=>preserveScroll(body,()=>social(tab,socialSkin,true));for(const p of visible)body.append(postCard(p,refresh));if(feed.length>visible.length)row(body,'Load more · '+(feed.length-visible.length)+' remaining',()=>{feedLimit+=8;refresh()});row(body,'↻ Refresh observed feed',()=>social(tab,socialSkin));row(body,'Back to phone',open)
}
function explore(body){
 const q=el('input');q.className='buzzInput';q.placeholder='Search resident name / ID';q.setAttribute('aria-label','Search resident accounts');const list=el('section','display:grid;gap:6px');body.append(q,list);
 const display=()=>{list.replaceChildren();const term=q.value.toLowerCase().trim(),seen=new Set(G.social.state.posts.map(p=>p.author)),source=G.population.records.filter(r=>r.role==='civilian'&&(term?(r.name.toLowerCase().includes(term)||String(r.id)===term||G.social.account(r.id).handle.includes(term)):seen.has(r.id)));const entries=source.length?source:G.population.records.filter(r=>r.role==='civilian'&&!term);for(const r of entries.slice(0,24)){const a=G.social.account(r.id),b=row(list,a.name+' · '+a.handle,()=>buzzProfile(a.id));b.style.background='#ffffff12'}if(!entries.length)list.append(small('No matching resident.'))};q.oninput=display;display();row(body,'Back to feed',()=>social('home'))
}
function buzzProfile(id){
 if(!phoneAccess())return;const info=G.social.profile(id),a=info.account;if(!a)return social('home');const body=frame('Profile');body.dataset.socialSkin=socialSkin;buzzTabs(body,'profile');const header=el('div','display:flex;align-items:center;gap:12px');const txt=el('div','display:grid;gap:5px;min-width:0');txt.append(el('strong','font-size:20px;color:white',a.name),small(a.handle,'color:var(--social-accent);font-weight:700'));header.append(avatar(a,66),txt);body.append(header);
 const photos=G.social.photosFor(id),stats=el('div','');stats.className='socialStats';for(const [value,label] of [[info.posts.length,'Posts'],[photos.length,'Photos'],[id==='player'?G.social.state.follows.length:info.posts.reduce((n,p)=>n+p.likes,0),id==='player'?'Following':'Post likes']]){const box=el('div');box.append(el('strong','',String(value)),el('span','',label));stats.append(box)}body.append(stats);
 if(id!=='player'){const rec=G.population.records[id];body.append(small(rec.job+' · Lives in '+rec.district));if(info.observation)body.append(small((info.observation.live?'Visible nearby: ':'Last posted in ')+info.observation.place+' · '+timeLabel(info.observation.at)));else body.append(small('No recent observed location.'));row(body,G.social.state.follows.includes(id)?'Unfollow':'Follow',()=>{G.social.follow(id);buzzProfile(id)});row(body,contactsBook.lookup(id)?.channels?.includes('account')?'Social account saved ✓':'Save social account to Contacts',()=>{contactsBook.remember({id,name:a.name,source:'app',place:skins[socialSkin],channel:'account'});buzzProfile(id)})}
 else {body.append(small((S().followers||0)+' followers'));row(body,'Your photo gallery',gallery)}
 const section=el('div');section.className='socialSectionTitle';section.textContent=id==='player'?'My gallery · private':'Public photo grid';body.append(section);photoTiles(body,photos);if(id==='player')body.append(small('Only photos you explicitly publish appear publicly.'));if(!photos.length)body.append(small(id==='player'?'No camera photos yet.':'No actual published photos from this account.'));
 const label=el('div');label.className='socialSectionTitle';label.textContent='Updates';body.append(label);for(const post of info.posts.slice(0,8))body.append(postCard(post,()=>preserveScroll(body,()=>buzzProfile(id))));if(!info.posts.length)body.append(small('No observed updates yet.'));row(body,'Back to feed',()=>social('home'))
}
function replayClip(id,back){const clip=G.social.clip(id);if(!clip?.frames?.length||!phoneAccess())return;const body=frame('Observed scene replay');body.dataset.cinematicMode='replay';body.dataset.phoneOnly=String(modeFlags('replay').phoneOnly);
 const clips=G.social.state.clips.filter(c=>c.frames?.length).map(c=>c.id),index=clips.indexOf(id);const go=step=>{const next=clips[index+step];if(next)replayClip(next,back)};
 body.append(el('strong','',clip.place+' · '+(tags[clip.kind]||'Local event')),small('Illustrated reconstruction of witnessed positions and action, not video footage captured by a camera. Swipe for another local clip.'));
 const cv=el('canvas','width:100%;aspect-ratio:16/9;background:#192936;border-radius:12px;touch-action:pan-y');cv.width=640;cv.height=360;cv.setAttribute('aria-label','Perspective scene reconstruction');body.append(cv);
 const label=small(''),list=el('div','display:grid;gap:3px'),progress=el('input','width:100%;accent-color:#b6d4e3');progress.type='range';progress.min=clip.frames[0].t;progress.max=clip.frames.at(-1).t;progress.step=.05;progress.value=progress.min;progress.setAttribute('aria-label','Observed scene timeline');body.append(label,list,progress);
 const play=button('▶ Play observed scene',()=>{if(replayPlayer?.playing)replayPlayer.pause();else loadPlay()});body.append(play);
 const alive=()=>body.isConnected&&G.phoneOpen&&phoneAllowed()&&!document.hidden;let last=-1;replayPlayer=createPlayback(clip,{alive,draw(f,playing){drawTheater(cv,clip,f);label.textContent='Frame '+(f.index+1)+' / '+clip.frames.length+' · '+f.seconds.toFixed(2)+'s since observation';progress.value=String(f.seconds);play.textContent=playing?'Pause':'▶ Replay observed scene';if(last!==f.index){last=f.index;list.replaceChildren(...f.actors.map(a=>small((G.social.account(a.id)?.name||'Resident')+' · '+a.action)))}}});
 function loadPlay(){const current=replayPlayer,net=G.devices?.service?.network?.();if(net?.online&&!loadPlay.ready&&net.delay>100){label.textContent='Buffering local scene · '+net.label;play.disabled=true;const timer=setTimeout(()=>{if(alive()&&replayPlayer===current){play.disabled=false;loadPlay.ready=true;current.play()}},Math.min(net.delay,1400));return}loadPlay.ready=true;current?.play()}progress.oninput=()=>replayPlayer?.seek(Number(progress.value));
 const nav=el('div','display:flex;gap:8px');const prev=button('← Previous',()=>go(-1)),next=button('Next →',()=>go(1));prev.disabled=index<1;next.disabled=index<0||index>=clips.length-1;nav.append(prev,next);body.append(nav);let start=null;cv.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY}});cv.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.max(Math.abs(dx),Math.abs(dy))>45)go((Math.abs(dx)>Math.abs(dy)?dx:dy)<0?1:-1)});cv.addEventListener('touchstart',e=>{const t=e.changedTouches[0];start={x:t.clientX,y:t.clientY}},{passive:true});cv.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dy=t.clientY-start.y;start=null;if(Math.abs(dy)>45)go(dy<0?1:-1)},{passive:true});row(body,'Back to feed',()=>{stopReplay();if(back)back();else social('activity')});replayPlayer.draw();loadPlay()}

function camera(target=null){
 if(!phoneAccess())return;const body=frame('Camera'),h=G.hero.position;const aimed=target&&Number.isFinite(target.x+target.z),view={yaw:aimed?Math.atan2(target.x-h.x,target.z-h.z):(G.cameraYaw||0)+(G.firstPerson?0:Math.PI),pitch:aimed?Math.atan2((target.y||0)+1.0-(h.y+1.9),Math.max(1,Math.hypot(target.x-h.x,target.z-h.z))):G.firstPerson?G.cameraPitch||0:0,fov:65};
 const wrap=el('div','position:relative;background:#0c1121;border:2px solid #b6ebd955;border-radius:14px;overflow:hidden;touch-action:none;aspect-ratio:16/9;max-height:40dvh;display:grid;place-items:center');const cv=el('canvas','width:100%;height:100%;display:block;touch-action:none;object-fit:contain;max-height:40dvh');cv.width=320;cv.height=180;cv.setAttribute('aria-label','Live first-person in-game camera viewfinder');const focus=el('span','position:absolute;inset:40% 44%;border:1px solid #fff9;pointer-events:none;border-radius:4px');const badge=el('span','position:absolute;left:8px;top:8px;border-radius:5px;background:#0009;padding:4px 6px;font:700 10px system-ui;pointer-events:none','● CAMERA · 1P');wrap.append(cv,focus,badge);body.append(wrap,small('Drag to frame the actual world at your character’s eye level. Tap the shutter to save a private game photo.'));
 let drag=null;cv.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};cv.setPointerCapture?.(e.pointerId)};cv.onpointermove=e=>{if(!drag)return;view.yaw-=(e.clientX-drag.x)*.009;view.pitch=Math.max(-1,Math.min(.95,view.pitch-(e.clientY-drag.y)*.008));drag={x:e.clientX,y:e.clientY}};cv.onpointerup=cv.onpointercancel=()=>{drag=null};const zoom=el('input','width:100%;accent-color:#a5dbcc');zoom.type='range';zoom.min=40;zoom.max=78;zoom.value=view.fov;zoom.setAttribute('aria-label','Camera field of view');zoom.oninput=()=>view.fov=Number(zoom.value);body.append(zoom);
 const refresh=()=>{if(!cv.isConnected||!G.phoneOpen)return;G.social.preview(cv,view);setTimeout(refresh,G.renderBudget?.pressure>=2?350:220)};refresh();
 row(body,'● Take photo',()=>takePhoto(view));row(body,'🖼️ Open Gallery',gallery);row(body,'Back to phone',open)
}
function takePhoto(view={}){
 if(!phoneAccess())return;const result=G.social.capture(view);if(!result?.photo){say('Photo could not be captured. Try again.',3);return}photoDetail(result.photo.id,result.reaction)
}
function gallery(){
 if(!phoneAccess())return;const body=frame('Gallery'),photos=G.social.state.photos.filter(p=>p.owner==='player');body.append(small(photos.length+' saved photos · stored in this game save'));const grid=el('div');grid.className='galleryGrid';body.append(grid);
 for(const p of photos){const b=el('button');const img=el('img');img.src=p.img;img.alt='Photo from '+p.place;b.append(img,small(p.place),small(timeLabel(p.at)));b.onclick=()=>photoDetail(p.id);grid.append(b)}
 if(!photos.length)body.append(el('p','opacity:.8','Your in-game gallery is empty. Use Camera to take a picture.'));
 row(body,'Take photo',camera);row(body,'Back to phone',open)
}
function photoDetail(id,reaction=null){
 const p=G.social.photo(id);if(!p)return gallery();const body=frame('Photo');const img=el('img','width:100%;max-height:250px;object-fit:contain;background:#101120;border-radius:12px');img.src=p.img;img.alt='Saved in-game camera image';body.append(img,small(p.place+' · '+timeLabel(p.at)));
 if(reaction&&reaction.attitude!=='ignore')body.append(el('p','margin:0;padding:10px;background:#ffffff16;border-radius:8px',reaction.name+': “'+reaction.phrase+'”'));
 const shared=p.shared||G.social.state.posts.some(post=>post.key==='player-photo:'+id);
 if(shared)body.append(el('div','color:#b0ffc8','Already shared to your city feed.'));
 else if(G.social.canShare(p)){const caption=el('textarea');caption.className='buzzInput';caption.placeholder='Write a caption…';caption.rows=2;caption.maxLength=220;body.append(small('Saved to Gallery. Post it now or keep it private.'),caption);row(body,'Post this photo to '+skins[socialSkin],()=>{const service=G.devices?.service;if(service&&!service.network().online){say('No connection. Photo remains saved in your gallery.');return}if(G.social.publish(id,caption.value))social('home');else say('This photo cannot be shared again.')})}
 else body.append(small('The pictured resident did not pose for sharing. This photo stays in your private in-game gallery.'));
 row(body,'Keep private · Back to Gallery',gallery);row(body,'Delete from gallery',()=>{G.social.removePhoto(id);gallery()});row(body,'Back to Gallery',gallery);row(body,'Take another photo',camera)
}
function stashApp(tab='overview'){if(!phoneAccess())return;const h=H(),body=frame('Stash · Side hustle');
 const top=el('div','display:grid;gap:5px;padding:12px;background:#102b2977;border:1px solid #8dd9bd55;border-radius:12px');top.append(el('strong','','SIDE HUSTLE'),el('span','color:#c9e7d9;font-size:12px','Game-only contacts and records · '+h.book.length+' known contacts'));body.append(top);
 const tabs=el('div','display:flex;flex-shrink:0;min-height:42px;gap:5px;overflow:auto;overscroll-behavior:contain;padding:2px 0');for(const [key,label] of [['overview','Overview'],['customers','Customers'],['supplier','Suppliers'],['inventory','Stash'],['receipts','History'],['perks','Perks']]){const b=el('button','flex:0 0 auto;min-height:36px;white-space:nowrap;border:1px solid #ffffff44;color:white;border-radius:9px;padding:8px;background:'+(tab===key?'#28785a':'#ffffff18'),label);b.setAttribute('aria-pressed',String(tab===key));b.onclick=()=>stashApp(key);tabs.append(b)}body.append(tabs);
 const card=(title,detail)=>{const c=el('div','display:grid;gap:4px;padding:12px;background:#ffffff13;border-radius:10px');c.append(el('strong','',title),el('span','font-size:12px;color:#e7e9ef',detail));body.append(c);return c};
 if(tab==='overview'){card('Stock on hand',h.bags+' available · '+(h.g||0)+' loose units');card('Contacts',bookView(S(),'customer').length+' prior customers · '+bookView(S(),'supplier').length+' known suppliers');card('Current arrangement',h.pendingPickup?'Pickup at '+h.pendingPickup.name+' · '+h.pendingPickup.state:h.who?'Active with '+h.who:'None');if(h.pendingPickup){row(body,'Set pickup waypoint',()=>{G.nav?.setMission(h.pendingPickup,{id:h.pendingPickup.id,expiresAt:h.pendingPickup.expiresAt});close()});row(body,'Cancel appointment',()=>{G.storyPickup?.cancel();stashApp('overview')})}if(h.who)row(body,'View active arrangement',()=>stashApp('supplier'));row(body,'Browse fictional game perks',()=>stashApp('perks'));}
 else if(tab==='customers'){const list=bookView(S(),'customer');if(!list.length)card('No actual customers yet','A contact appears here after a completed in-game interaction.');for(const c of list){const p=Number.isInteger(c.id)?G.population?.records?.[c.id]:null;card(p?.name||c.name,c.count+' completed transaction'+(c.count===1?'':'s')+' · game total $'+c.total+' · '+contactsBook.label(c.id??c.name));if(p&&G.social?.profile)row(body,'View '+c.name+' profile',()=>buzzProfile(c.id))}}
 else if(tab==='supplier'){const list=bookView(S(),'supplier');if(!list.length)card('No known suppliers','Contacts are added when an actual in-game arrangement is accepted.');for(const c of list)card(c.name,h.who===c.name?'Current arrangement · $'+h.debt+' remaining':h.cut.includes(c.name)?'Past arrangement · inactive':'Known contact · '+c.count+' completed acceptance'+(c.count===1?'':'s'));if(h.who&&!h.pendingPickup){row(body,'Settle current arrangement',()=>{payUp();stashApp('supplier')});row(body,'End arrangement',()=>{close();cutOff()})}}
 else if(tab==='inventory'){card('Stock',h.bags+' bags ready · '+h.g+' loose');for(const z of [1,3,7])row(body,'Game packaging preset '+z,()=>{h.g+=h.bags*h.size;h.size=z;h.bags=Math.floor(h.g/z);h.g%=z;save();stashApp('inventory')});if(!h.who)row(body,'Restock using game cash — $220',()=>{if(S().cash<220)return say('You need $220.');S().cash-=220;h.g+=28;save();stashApp('inventory')});}
 else if(tab==='receipts'){if(!h.receipts.length)card('Nothing recorded','Only actual transactions appear in this history.');for(const r of h.receipts)card(r.name,r.kind+' · '+r.role+(r.amount?' · $'+r.amount:'')+' · game clock '+r.clock)}
 else if(tab==='perks'){const e=G.gameBuffs?.state;card('Fictional temporary game effects',e?.active?e.active+' · '+Math.ceil(e.remaining)+' seconds':e?.recovery?'Recovering · '+Math.ceil(e.recovery)+' seconds':'No active effect. Items use inventory slots and do not stack.');for(const [id,p] of Object.entries(G.gameBuffs?.perks||{})){card(p.name,p.detail+' · '+p.duration+' game seconds');row(body,'Buy '+p.name+' · $'+p.price,()=>{G.gameBuffs.buy(id);stashApp('perks')});const owned=(S().items||[]).find(i=>i.type==='game-perk'&&i.id===id);if(owned)row(body,'Use '+p.name,()=>{close();G.gameBuffs.use(owned)})}}
 row(body,'Back to phone',open)}
function sideJobs(){const body=frame('Side jobs'),jobs=(S().side||[]).filter(j=>j.status==='on');body.append(el('div','padding:10px;background:#ffffff16;border-radius:12px',jobs.length?jobs.length+' active side jobs · select below to manage objectives.':'No active side job. Contracts and missed calls offer city tasks.'));for(const job of jobs)row(body,(job.title||'Side job')+' · $'+(job.pay||0),()=>{close();G.side?.open?.()});row(body,'Manage side jobs',()=>{close();G.side?.open?.()});row(body,'Contracts',()=>{close();G.contracts?.open?.()});row(body,'Missed calls / recent calls',()=>G.dialer?.open?.('recent'));row(body,'Back to phone',open)}
function contactPlace(){const p=G.hero.position,id=G.cityLandmarks?.inside,room=id?G.cityLandmarks.roomById(id):G.habitat?.inside?.room||G.habitat?.inside;
 const byId=G.businessDirectory?.byId;const business=id?G.businessDirectory?.locations?.find(b=>b.placeId===id):room?byId?.get(room.id):null;
 return business?{source:'shop',place:business.name}:{source:'street',place:G.social?.area?.(p)||'Maverick City'}
}
const contactsBook={remember:entry=>{const r=rememberContact(S(),entry);if(r)save();return r},lookup:key=>contactOrigin(S(),key),label:key=>contactOriginLabel(contactOrigin(S(),key)),place:contactPlace,list:()=>contactOrigins(S())};
G.contactsBook=contactsBook;
function contacts(){const s=S(),body=frame('Contacts'),records=contactOrigins(s);body.append(el('p','opacity:.8;margin:0','Contacts and account bookmarks · where you actually met or saved them. A social bookmark is not a phone number.'));
 for(const name of s.contacts||[]){if(records.some(r=>r.name===name&&r.channels?.includes('number')))continue;const linked=s.contactResidentIds?.[name];rememberContact(s,{id:linked,name,source:'unknown',channel:'number',place:'Origin not previously recorded'})}
 if(!records.length)body.append(el('div','','No contacts yet. Talk to people or save a public account.'));for(const c of records.slice().reverse()){
  const card=el('section','display:grid;gap:5px;padding:10px;border:1px solid #ffffff30;border-radius:12px;background:#ffffff12');card.append(el('strong','',c.name),small(contactOriginLabel(c)),small(c.channels?.includes('number')?'Phone contact':c.channels?.includes('business')?'Public shop card':'Public social account bookmark'));if(c.channels?.includes('number')){const num=G.dialer?.numberFor?.(c.id??c.name);if(num)row(card,'Call '+num.slice(0,3)+'-'+num.slice(3),()=>G.dialer?.call?.(num))}if(Number.isInteger(c.id))row(card,'View '+c.name+' profile',()=>buzzProfile(c.id));body.append(card)
 }row(body,'Phone contact book',()=>G.dialer?.open?.('contacts'));row(body,'Back to phone',open)}
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent==='📱');
if(phoneBtn){oldPhone=phoneBtn.onclick;phoneBtn.onclick=()=>{if(!G.playing)return;S().phone?open():(G.oldPhone||oldPhone)()}}
const deal=el('button','position:fixed;right:10px;bottom:220px;width:64px;height:64px;border-radius:50%;border:2px solid #6f6;background:#062;color:#fff;font:700 13px system-ui;z-index:6','Sell');deal.id='sellBtn';deal.hidden=true;document.body.append(deal);let buyer=null;deal.onclick=()=>buyer&&sell(buyer);
let connectT=60,connectSave=null;
G.hooks.push((dt)=>{if(!G.playing)return;const s=S(),h=H(),me=G.hero.position;if(connectSave!==s){connectSave=s;connectT=60}buyer=null;let bd=4;
 if(h.bags&&!G.car)for(const n of G.people||[]){if(n.down||n.angry||n.temp||n.cop||n.vehicle||!n.g?.visible||n.activityOverride)continue;const d=n.g.position.distanceTo(me);if(d<bd){bd=d;buyer=n}}deal.hidden=!buyer;
 if(!G.onlineMode&&s.phone&&!h.who&&!G.wanted&&!G.phoneOpen&&!G.wheelOpen&&!G.journal?.active&&!(G.jobs?.story?.live>=0)&&!G.contracts?.active&&document.getElementById('panel').hidden&&(connectT-=dt)<=0&&me.x<500){connectT=200+Math.random()*200;offer()}
 if(h.who&&!h.pendingPickup&&(h.left-=dt)<=0){say(`${h.who}: "Time is up."`,4);cutOff()}
 for(let i=(G.people?.length||0)-1;i>=0;i--){const n=G.people[i];if(n.temp&&(n.temp-=dt)<=0){G.scene.remove(n.g);G.people.splice(i,1)}}});
let phoneBatteryRefresh=0;G.hooks.push(dt=>{if(!phone?.isConnected||(phoneBatteryRefresh-=dt)>0)return;phoneBatteryRefresh=.3;if(!phoneAllowed()){close();say(S().phone&&G.devices?.service?.handset?.().on===false?'Phone powered off.':S().phone?'Battery empty; use your power bank or electronics counter.':'Smartphone not available.',4);return}const node=phone.querySelector('#cityPhoneBattery'),text=`${G.devices?.service?.network?.().label||'Offline'} ▮ ${Math.round(G.devices?.battery?.()??100)}%${G.devices?.isCharging?.()?' ⚡':''}`;if(node&&node.textContent!==text)node.textContent=text;batteryRefresh?.()});
G.phoneApps??=[];G.phoneApps.push(['◇','Pulse','#23a097',()=>social('home','pulse')],['▣','Frame','#7565c4',()=>social('home','frame')]);
G.hustle={open,powerScreen,openAppFrame:title=>phoneAccess()?frame(title):null,offer,profile,sell,citations,web,stash:stashApp,close,social,gallery,camera,openBuzzProfile:buzzProfile};
