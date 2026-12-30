// NPC personalities, the hustle (fronts, bagging, buyers, debts) and a modern phone with bank and social apps.
import {G,person,say,save,panel} from './city3d.js?v=304';
import './city-social.js?v=304';
const S=()=>G.s,pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a)|0;
/* every person gets a profile; rich blocks call police, the hood calls a crew */
function profile(n){if(n.profile)return n.profile;const rich=n.g.position.x>40,r=Math.random();
 const type=r<(rich?.3:.06)?'caller':r<(rich?.4:.12)?'snitch':r<(rich?.46:.16)?'undercover':r<(rich?.5:.34)?'setup':r<.55?'square':'buyer';
 return n.profile={type,cheap:Math.random()<.35,money:rich?rnd(60,400):rnd(8,90)}}
/* goods: fictional product, sold by the bag */
const H=()=>S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};
const CONNECTS=['Big Ru','Peanut','Tasha G','Old Man Cole'];
function offer(){const h=H(),who=pick(CONNECTS.filter(c=>!h.cut.includes(c)));if(!who||h.who)return;const oz=rnd(1,3),owe=oz*170;
 panel('📲 '+who,`"I got ${oz} ounce${oz>1?'s':''}. You want to help me push it? Bring me back $${owe}."`,[['Take the front',()=>{h.g+=oz*28;h.who=who;h.debt=owe;h.left=900;S().contacts.includes(who)||S().contacts.push(who);(S().contactProfiles||={})[who]||={type:'friend',risk:'medium',trust:20};say(`${oz} oz fronted. Bag it up in your phone → Stash.`,5)}],['Not right now',()=>{}]])}
function payUp(){const h=H();if(!h.who)return;if(S().cash<h.debt)return say(`You need $${h.debt} cash for ${h.who}.`);S().cash-=h.debt;say(`${h.who}: "That is what I like to see."`);h.who=null;h.debt=0;S().rep+=3}
function fighters(count,why){const me=G.hero.position;if(me.x>500||!G.people)return;const people=G.people.filter(n=>!n.cop&&!n.down&&!n.crew&&!n.angry&&!n.squat&&!n.activityOverride&&!n.vehicle&&n.g.position.distanceTo(me)<30).slice(0,count);for(const n of people){n.angry=true;n.brave=true}if(people.length)say(why,4)}
function cutOff(){const h=H();if(!h.who)return;h.cut.push(h.who);say(`You and ${h.who} are done. They are sending people.`,4);h.who=null;h.debt=0;fighters(3,'Their people pulled up. Handle it.')}
function sell(n){const h=H(),p=profile(n),each=h.size*10;if(!h.bags)return say('No bags ready. Break it down in your phone → Stash.');if(!n?.g?.visible||n.cop||n.down||n.vehicle||n.g.position.distanceTo(G.hero.position)>5)return say('Move closer to an available customer.',2);const saleKey=String(n.rid??n.name),last=(h.lastSales||={})[saleKey],now=S().clock||0;if(Number.isFinite(last)&&now-last<60)return say(`${n.name}: "I am good for now."`);
 if(p.type==='square')return say(`${n.name}: "Get away from me with that."`);
 if(p.type==='caller'||p.type==='snitch'){G.crime?.(p.type==='caller'?2:1,`${n.name} called it in!`);return}
 if(p.type==='undercover'){G.crime?.(3,'Undercover! Run!');return}
 if(p.type==='setup')return fighters(2,`${n.name} texted their people. It is a setup!`);
 const price=Math.round(p.cheap?each*.55:each*(.9+Math.random()*.4));
 panel(n.name,p.cheap?`"I only got $${price}."`:`"Yeah, I will take one for $${price}."`,[['Deal',()=>{if(!h.bags||(Number.isFinite(h.lastSales[saleKey])&&now-h.lastSales[saleKey]<60))return;h.lastSales[saleKey]=S().clock||0;h.bags--;h.soldBags=(h.soldBags||0)+1;S().cash+=price;G.storyEvents?.sale(saleKey);const customers=S().customers||=[];let q=customers.find(x=>x.name===n.name);if(!q){q={name:n.name,purchases:0,total:0,loyalty:0};customers.push(q)}q.purchases++;q.total+=price;q.loyalty=Math.min(100,q.loyalty+12);const book=S().contactProfiles||={};book[n.name]={type:'customer',risk:'low',repeatBuyer:q.purchases>1,trust:q.loyalty};if(!S().contacts.includes(n.name))S().contacts.push(n.name);say(q.purchases>1?n.name+' is a repeat customer · '+q.purchases+' purchases.':'Customer saved: '+n.name);save()}],['No deal',()=>{}]])}
/* the phone */
let phone;const phoneAllowed=()=>G.devices?.canUsePhone?.()??!!S().phone;
function phoneAccess(){if(phoneAllowed())return true;if(S().phone&&G.devices?.battery?.()<=0)say('Battery empty; use your power bank or electronics counter.',4);else G.oldPhone?.();return false}
const phoneCSS=document.createElement('style');phoneCSS.textContent=`#citySmartphone .cityPhoneGrid{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 6px}#citySmartphone .cityPhoneGrid>button{min-width:0;word-break:break-word}#citySmartphone .phoneHomeBar{min-height:10px;padding:0!important}#citySmartphone .cityPhoneBody{overscroll-behavior:contain;touch-action:pan-y} @media(orientation:landscape) and (max-height:500px){#citySmartphone .cityPhoneFrame{width:min(590px,95vw)!important;border-radius:26px!important;border-width:6px!important}#citySmartphone .cityPhoneBody{padding:7px 10px!important}#citySmartphone .cityPhoneGrid{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:7px 4px!important}#citySmartphone .cityPhoneGrid>button{font-size:10px!important;gap:2px!important}#citySmartphone .cityPhoneGrid>button span:first-child{width:43px!important;height:43px!important;font-size:23px!important;border-radius:11px!important}}`;document.head.append(phoneCSS);
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css||'';if(text!=null)e.textContent=text;return e};
function frame(title){stopScanner();phone?.remove();phone=el('div','position:fixed;inset:0;z-index:25;display:grid;place-items:center;background:#0008;font-family:-apple-system,system-ui');const f=el('div','width:min(440px,94vw);height:min(640px,96vh);background:linear-gradient(160deg,#1c2250,#4a1d5c);border:8px solid #050507;border-radius:40px;color:#fff;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000c');
 f.className='cityPhoneFrame';const bar=el('div','display:flex;justify-content:space-between;padding:8px 18px;font:700 12px system-ui'),clock=el('span','',document.querySelector('.clock')?.textContent||'9:41'),battery=el('span','',`5G ▮ ${Math.round(G.devices?.battery?.()??100)}%`);battery.id='cityPhoneBattery';bar.append(clock,el('span','width:90px;height:22px;background:#000;border-radius:12px'),battery);
 const body=el('div','flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:9px');const home=el('button','margin:6px auto 10px;width:130px;height:8px;border:0;border-radius:5px;background:#fff');body.className='cityPhoneBody';home.className='phoneHomeBar';home.onclick=()=>title==='Home'?close():open();
 body.append(el('h3','margin:0',title==='Home'?'':title));f.append(bar,body,home);phone.id='citySmartphone';body.style.touchAction='pan-y';phone.append(f);document.body.append(phone);G.phoneOpen=true;G.resetMovement?.();return body}
const close=()=>{stopScanner();phone?.remove();phone=null;G.phoneOpen=false;save()};
const row=(body,label,fn)=>{const b=el('button','padding:12px;border:0;border-radius:14px;background:#ffffff22;color:#fff;font:600 14px system-ui;text-align:left',label);b.onclick=fn;body.append(b);return b};
let oldPhone=null;
function citations(){close();G.court?.openPhone?.()}
function web(){if(!phoneAccess())return;const body=frame('Web');body.append(el('div','opacity:.8','Preset city websites'));row(body,'Harbor Trust - Bank',()=>bank());row(body,'County Court - Citations',()=>citations());row(body,'City Records',()=>{close();if(G.records)G.records();else say('City records are unavailable right now.')});row(body,'Public Safety - Wanted status',()=>{const b=frame('Public Safety');b.append(el('div','', 'Wanted level: '+Math.ceil(G.wanted||0)+' / 6'));row(b,'Back to Web',web)});row(body,'Back to phone',open)}
function open(){if(!phoneAccess())return;const body=frame('Home'),grid=el('div','display:grid');grid.className='cityPhoneGrid';body.append(grid);const extras=G.phoneApps||[],rideApps=extras.filter(a=>['Cabby','No Step','Garage'].includes(a[1])),otherApps=extras.filter(a=>!rideApps.includes(a));
 for(const [icon,name,c,fn] of [...rideApps,['🎬','Missions','#ff375f',()=>{close();G.missionMenu?.()}],['📞','Calls','#35c759',()=>{close();G.oldPhone?.()}],['🏦','Bank','#0a84ff',bank],['📨','Messages'+(G.inbox?.unread()?' · '+G.inbox.unread():''),'#35c759',()=>{close();G.inbox?.open()}],['💬','Buzz','#ff2d55',()=>social('home')],['⚡','Shenanigans','#f08a30',()=>social('activity')],['📷','Camera','#8e8e93',camera],['🖼️','Gallery','#a665df',gallery],['📦','Stash','#30a46c',stashApp],['💼','Side jobs','#5d6bba',sideJobs],['👥','Contacts','#ff9f0a',()=>{close();if(G.contracts?.openContacts)G.contracts.openContacts();else contacts()}],['📋','Contracts','#39e8ff',()=>{close();G.contracts?.open?.()}],['🧾','Citations','#b8860b',citations],['🌐','Web','#2a7ab8',web],['✖','Close','#555',close],...otherApps]){const b=el('button','background:none;border:0;color:#fff;font:600 11px system-ui;display:grid;justify-items:center;gap:4px;padding:0');b.append(el('span',`width:54px;height:54px;border-radius:14px;background:${c};display:grid;place-items:center;font-size:27px`,icon),el('span','',name));b.onclick=fn;grid.append(b)}}
/* Live fictional in-game police scanner. The phone owns audio lifetime: no
 * dispatch speech when leaving the app, closing the handset or switching saves. */
let scanner=null,scannerLast=0,scannerTick=0,scannerScope='city',scannerVoice=true,speaking=false,speechQueue=[],scannerSave=null,scannerHasSpeech=false;
const synth=()=>globalThis.speechSynthesis;
function cancelScannerVoice(){speechQueue.length=0;if(speaking)try{synth()?.cancel()}catch{}speaking=false}
function stopScanner(){cancelScannerVoice();scanner=null;scannerSave=null;scannerTick=0}
function scannerVisible(){return !!(scanner?.body?.isConnected&&G.phoneOpen&&G.playing&&G.s===scannerSave&&!document.hidden)}
function sayScanner(line){
 if(!scannerVisible()||!scannerVoice)return false;
 const engine=synth(),Speech=globalThis.SpeechSynthesisUtterance;
 if(!engine||!Speech)return false;
 speechQueue.push(String(line));if(speechQueue.length>4)speechQueue.splice(0,speechQueue.length-4);flushScanner();return true
}
function flushScanner(){
 if(!scannerVisible()||!scannerVoice){cancelScannerVoice();return}if(speaking||!speechQueue.length)return;const engine=synth(),Speech=globalThis.SpeechSynthesisUtterance;if(!engine||!Speech){speechQueue.length=0;return}
 try{const u=new Speech(speechQueue.shift());u.rate=.93;u.pitch=.82;u.volume=.75;const voice=engine.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));if(voice)u.voice=voice;speaking=true;u.onend=u.onerror=()=>{speaking=false;if(scannerVisible())flushScanner()};engine.speak(u)}catch{speaking=false}
}
function scannerRows(){
 if(!scannerVisible())return;
 const list=G.dispatch?.radioHistory||[],last=list.at(-1)?.seq||0,local=G.police?.jurisdictionAt?.((G.car?.g||G.ride?.g||G.hero).position)?.precinct,accept=r=>scannerScope==='city'||!local||r.precinct===local,newRows=list.filter(r=>r.seq>scannerLast&&accept(r)),key=last+'|'+scannerScope+'|'+local;
 scannerLast=last;if(newRows.length)for(const r of newRows.slice(-4))sayScanner(r.line);
 if(scanner.drawn!==key){scanner.drawn=key;const feed=list.filter(accept);scanner.log.replaceChildren();if(!feed.length)scanner.log.append(el('p','opacity:.75','Waiting for calls. When residents report incidents, dispatch, arriving units and observed descriptions appear here.'));
 for(const d of feed.slice(-35).reverse()){const card=el('article','display:grid;gap:6px;border-radius:12px;background:#122333;border:1px solid #375368;padding:10px');card.append(el('small','color:#8bbff5;font-weight:800;text-transform:uppercase',d.precinct+' · '+d.state+' · CALL '+d.missionId),el('span','line-height:1.4;font-size:13px',d.line));const local=G.police?.jurisdictionAt?.(d.position);if(local)card.append(el('small','opacity:.7',local.name+' · '+Math.round(d.position.x)+', '+Math.round(d.position.z)));scanner.log.append(card)}}
 const count=G.dispatch?.missions?.filter(m=>!['incident','cancelled','expired','resolved'].includes(m.state)&&accept(m)).length||0,text=count+' open call'+(count===1?'':'s')+' · '+(scannerScope==='city'?'citywide':local||'nearby');if(scanner.status.textContent!==text)scanner.status.textContent=text;
}
function openScanner(){
 if(!phoneAccess())return;const body=frame('Police Dispatch');scannerSave=G.s;scannerLast=G.dispatch?.radioHistory?.at(-1)?.seq||0;scannerVoice=true;scannerScope='city';scannerHasSpeech=!!(synth()&&globalThis.SpeechSynthesisUtterance);
 const status=el('div','padding:12px;border:1px solid #5b9dc8;background:#12283a;border-radius:14px;color:#b6ffce;font-weight:800','Live · citywide');body.append(status,el('small','line-height:1.45;opacity:.8','In-game scanner. Transmissions reflect actual reported incidents and police responses, not your hidden location. Voice plays only with this app open.'));
 const voice=row(body,scannerHasSpeech?'🔊 Live voice: ON':'Live captions · device speech unavailable',()=>{if(!scannerHasSpeech)return;scannerVoice=!scannerVoice;if(!scannerVoice)cancelScannerVoice();voice.textContent=scannerVoice?'🔊 Live voice: ON':'🔇 Live voice: OFF'});voice.disabled=!scannerHasSpeech;
 const scope=row(body,'Channel: Citywide',()=>{scannerScope=scannerScope==='city'?'local':'city';scope.textContent=scannerScope==='city'?'Channel: Citywide':'Channel: Nearby precinct';cancelScannerVoice();scannerRows()});
 row(body,'Replay last transmission',()=>{const j=G.police?.jurisdictionAt?.((G.car?.g||G.ride?.g||G.hero).position)?.precinct,r=(G.dispatch?.radioHistory||[]).filter(d=>scannerScope==='city'||d.precinct===j).at(-1);if(r)sayScanner(r.line)});row(body,'Back to phone',open);
 const log=el('section','display:grid;gap:7px');body.append(log);scanner={body,status,log,drawn:-1};scannerRows();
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
#citySmartphone .buzzHeader{display:flex;align-items:center;justify-content:space-between;gap:8px}
#citySmartphone .buzzTabs{display:flex;gap:6px;overflow:auto;flex:0 0 auto}
#citySmartphone .buzzTabs>button{border:1px solid #ffffff27;border-radius:20px;color:#f0edf7;background:#17182b;font:700 12px system-ui;padding:8px 10px;white-space:nowrap}
#citySmartphone .buzzTabs>button[aria-pressed=true]{background:#eb3f86;border-color:#eb3f86;color:white}
#citySmartphone .buzzCard{background:#161827;border:1px solid #ffffff1a;border-radius:14px;overflow:hidden;display:grid;gap:9px;padding:12px;flex:0 0 auto}
#citySmartphone .buzzIdentity{display:grid;grid-template-columns:42px 1fr auto;align-items:center;gap:9px}
#citySmartphone .buzzAvatar{width:42px;height:42px;border-radius:50%;border:2px solid #ec62a5;color:white;font:800 14px system-ui;display:grid;place-items:center}
#citySmartphone .buzzCard img{width:100%;max-height:250px;object-fit:contain;background:#0b1020;border-radius:9px}
#citySmartphone .buzzLine{font:600 12px/1.35 system-ui;color:#d9d5e8;overflow-wrap:anywhere}
#citySmartphone .buzzActions{display:flex;gap:8px;flex-wrap:wrap}
#citySmartphone .buzzActions>button,#citySmartphone .buzzIdentity>button{background:#ffffff16;border:0;border-radius:10px;color:white;font:700 12px system-ui;padding:7px 10px}
#citySmartphone .buzzInput{background:#101222;border:1px solid #ffffff2b;border-radius:10px;padding:10px;color:white;font:14px system-ui;min-width:0}
#citySmartphone .galleryGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#citySmartphone .galleryGrid button{display:grid;gap:4px;background:#191a2a;border:1px solid #ffffff25;border-radius:9px;color:white;text-align:left;padding:4px;min-width:0}
#citySmartphone .galleryGrid img{width:100%;aspect-ratio:1.2;object-fit:cover;border-radius:6px}
`;document.head.append(buzzCSS);
const timeLabel=at=>{const clock=16+(Number(at)||0)/40,h=Math.floor(clock%24),m=Math.floor((clock%1)*60);return 'Day '+(1+Math.floor(clock/24))+' · '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const small=(text,css='opacity:.75;font-size:11px')=>el('small',css,text);
const button=(label,fn,css='')=>{const b=el('button',css,label);b.onclick=fn;return b};
function avatar(account,size=42){const d=el('span',`background:${account?.color||'#6c5c80'};width:${size}px;height:${size}px`,account?.initials||'?');d.className='buzzAvatar';return d}
const tags={conflict:'Street incident',traffic:'Traffic',police:'Police response',pursuit:'Moving response',emergency:'Emergency response',walk:'City life',rain:'Weather',work:'Work',errands:'Errands',shopping:'Shopping',social:'Conversation',meetup:'Meetup',photo:'Camera photo'};
function postCard(p,rerender){
 const a=G.social.account(p.author);if(!a)return el('div');
 const card=el('article');card.className='buzzCard';card.dataset.postId=p.id;
 const head=el('div');head.className='buzzIdentity';const bio=el('div','min-width:0');const name=button(a.name+' '+a.handle,()=>buzzProfile(p.author),'padding:0;border:0;background:none;color:white;text-align:left;font:800 13px system-ui;overflow-wrap:anywhere');bio.append(name,el('div','font-size:11px;color:#b8b9cd',p.place+' · '+timeLabel(p.at)));
 head.append(avatar(a),bio);if(p.author!=='player')head.append(button(G.social.state.follows.includes(p.author)?'Following':'Follow',()=>{G.social.follow(p.author);rerender()}));card.append(head);
 const image=p.photo&&G.social.photo(p.photo);if(image){const img=el('img');img.src=image.img;img.alt=image.source==='Observed public scene'?'Observed in-game public scene':'Captured game camera photo';card.append(img,small(image.source+' · '+(image.owner==='player'?'in-game camera':'locally rendered public scene')))}
 else{const tag=el('div','padding:8px 10px;border-radius:8px;background:#30304d;color:#ffc6e2;font-size:12px;font-weight:750',((tags[p.kind]||'City update')+' · '+(p.mediaExpired?'Photo no longer in gallery':'Observed event/update · no photo')));card.append(tag)}
 const body=el('p','margin:0;font-size:14px;line-height:1.45;color:#fff',p.caption);card.append(body);const act=el('div');act.className='buzzActions';const liked=G.social.state.likes.includes(p.id);
 act.append(button(`${liked?'❤️':'♡'} ${p.likes+(liked?1:0)}`,()=>{G.social.like(p.id);rerender()}),button('💬 '+p.comments.length+' comments',()=>{const input=card.querySelector('.buzzInput');input?.focus();input?.scrollIntoView({block:'nearest'})}));card.append(act);
 for(const c of p.comments){const who=G.social.account(c.author);if(!who)continue;const line=el('div');line.className='buzzLine';line.append(el('b','color:#fff',who.handle+' '),document.createTextNode(c.text));card.append(line)}
 const form=el('form','display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px'),input=el('input');input.className='buzzInput';input.maxLength=120;input.placeholder='Add a comment…';input.setAttribute('aria-label','Add a comment');const submit=el('button','border:0;border-radius:9px;background:#dc4c92;color:white;padding:8px 10px;font:700 12px system-ui','Post');submit.type='submit';form.onsubmit=e=>{e.preventDefault();if(G.social.comment(p.id,input.value))rerender()};form.append(input,submit);card.append(form);return card
}
function buzzTabs(body,current){
 const tabs=el('nav');tabs.className='buzzTabs';for(const [k,name] of [['home','For you'],['following','Following'],['activity','Shenanigans'],['people','People'],['profile','Profile']]){const b=button(name,()=>k==='profile'?buzzProfile('player'):social(k));b.setAttribute('aria-pressed',String(current===k));tabs.append(b)}body.append(tabs);
}
function social(tab='home'){
 if(!phoneAccess())return;const body=frame(tab==='activity'?'Shenanigans':'Buzz');G.social.refresh();
 const banner=el('div');banner.className='buzzHeader';banner.append(el('b','font:800 22px system-ui;letter-spacing:-1px',tab==='activity'?'City shenanigans':'Buzz'),button('＋ Photo',camera,'background:#e94b8b;border:0;border-radius:12px;padding:8px;color:#fff;font-weight:700'));body.append(banner);buzzTabs(body,tab);
 if(tab==='people')return explore(body);
 if(tab==='activity')body.append(small('Real observed city events only. No fabricated location or camera image.'));
 const feed=G.social.feed(tab);if(!feed.length)body.append(el('p','padding:12px;background:#ffffff15;border-radius:10px;line-height:1.45',tab==='following'?'Follow resident accounts to see their observed updates here.':tab==='activity'?'No locally witnessed street incidents have been posted yet.':'Quiet right now. Actual resident updates will appear as the city plays.'));
 for(const p of feed)body.append(postCard(p,()=>social(tab)));row(body,'↻ Refresh observed feed',()=>social(tab));row(body,'Back to phone',open)
}
function explore(body){
 const q=el('input');q.className='buzzInput';q.placeholder='Search resident name / ID';q.setAttribute('aria-label','Search resident accounts');const list=el('section','display:grid;gap:6px');body.append(q,list);
 const display=()=>{list.replaceChildren();const term=q.value.toLowerCase().trim(),seen=new Set(G.social.state.posts.map(p=>p.author)),source=G.population.records.filter(r=>r.role==='civilian'&&(term?(r.name.toLowerCase().includes(term)||String(r.id)===term||G.social.account(r.id).handle.includes(term)):seen.has(r.id)));const entries=source.length?source:G.population.records.filter(r=>r.role==='civilian'&&!term);for(const r of entries.slice(0,24)){const a=G.social.account(r.id),b=row(list,a.name+' · '+a.handle,()=>buzzProfile(a.id));b.style.background='#ffffff12'}if(!entries.length)list.append(small('No matching resident.'))};q.oninput=display;display();row(body,'Back to feed',()=>social('home'))
}
function buzzProfile(id){
 if(!phoneAccess())return;const info=G.social.profile(id),a=info.account;if(!a)return social('home');const body=frame('Profile');buzzTabs(body,'profile');const header=el('div','display:flex;align-items:center;gap:12px');const txt=el('div','display:grid;gap:5px;min-width:0');txt.append(el('strong','font-size:20px;color:white',a.name),small(a.handle,'color:#fcb3d5;font-weight:700'),small(id==='player'?`${S().followers||0} followers · ${G.social.state.follows.length} following`:info.posts.length+' observed updates'));header.append(avatar(a,64),txt);body.append(header);
 if(id!=='player'){const rec=G.population.records[id];body.append(small(rec.job+' · Lives in '+rec.district));if(info.observation)body.append(small((info.observation.live?'Visible nearby: ':'Last posted in ')+info.observation.place+' · '+timeLabel(info.observation.at)));else body.append(small('No recent observed location.'));row(body,G.social.state.follows.includes(id)?'Unfollow':'Follow',()=>{G.social.follow(id);buzzProfile(id)})}
 else row(body,'Your photo gallery',gallery);
 for(const post of info.posts)body.append(postCard(post,()=>buzzProfile(id)));row(body,'Back to feed',()=>social('home'))
}
function camera(){
 if(!phoneAccess())return;const body=frame('Camera');body.append(el('div','border:1px solid #ffffff35;border-radius:14px;background:#0c1121;padding:20px;text-align:center;line-height:1.6','📷 Frame your shot in the game, then tap the shutter. Your original in-game image is saved to Gallery automatically.'));
 row(body,'● Take photo',takePhoto);row(body,'🖼️ Open Gallery',gallery);row(body,'Back to phone',open)
}
function takePhoto(){
 if(!phoneAccess())return;close();say('📷 Snap…',1);const world=G.s;requestAnimationFrame(()=>{if(G.s!==world||!phoneAllowed())return;const result=G.social.capture();if(!result?.photo){say('Photo could not be captured. Try again.',3);camera();return}photoDetail(result.photo.id,result.reaction)})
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
 const shared=G.social.state.posts.some(post=>post.key==='player-photo:'+id);
 if(shared)body.append(el('div','color:#b0ffc8','Already shared to Buzz.'));
 else if(G.social.canShare(p)){const caption=el('textarea');caption.className='buzzInput';caption.placeholder='Write a caption…';caption.rows=2;caption.maxLength=220;body.append(caption);row(body,'Post this photo to Buzz',()=>{if(G.social.publish(id,caption.value))social('home');else say('This photo cannot be shared again.')})}
 else body.append(small('The pictured resident did not pose for sharing. This photo stays in your private in-game gallery.'));
 row(body,'Delete from gallery',()=>{G.social.removePhoto(id);gallery()});row(body,'Back to Gallery',gallery);row(body,'Take another photo',camera)
}
function stashApp(){if(!phoneAccess())return;const h=H(),body=frame('Stash');body.append(el('div','',`Loose: ${h.g} g · Bags ready: ${h.bags} (${h.size} g each)`));
 for(const z of [1,3,7])row(body,`Break it all into ${z} g bags`,()=>{h.g+=h.bags*h.size;h.size=z;h.bags=Math.floor(h.g/z);h.g%=z;stashApp()});
 row(body,'Use one yourself',()=>{if(!h.bags)return;h.bags--;close();const c=document.querySelector('canvas');c.style.filter='hue-rotate(60deg) saturate(1.7) blur(1px)';S().hp=Math.min(100,(S().hp??100)+10);say('Whoa… the city is moving.',4);setTimeout(()=>c.style.filter='',20000)});
 if(h.who){body.append(el('div','',`You owe ${h.who} $${h.debt} · ${Math.ceil(h.left/60)} min left`));row(body,'Pay them',()=>{payUp();stashApp()});row(body,'Not paying. Take them on.',()=>{close();cutOff()})}
 else row(body,'Buy 1 oz with your own money — $220',()=>{if(S().cash<220)return say('You need $220.');S().cash-=220;h.g+=28;stashApp()})}
function sideJobs(){const body=frame('Side jobs'),jobs=(S().side||[]).filter(j=>j.status==='on');body.append(el('div','padding:10px;background:#ffffff16;border-radius:12px',jobs.length?jobs.length+' active side jobs · select below to manage objectives.':'No active side job. Contracts and missed calls offer city tasks.'));for(const job of jobs)row(body,(job.title||'Side job')+' · $'+(job.pay||0),()=>{close();G.side?.open?.()});row(body,'Manage side jobs',()=>{close();G.side?.open?.()});row(body,'Contracts',()=>{close();G.contracts?.open?.()});row(body,'Missed calls',()=>{close();G.oldPhone?.()});row(body,'Back to phone',open)}
function contacts(){const s=S(),f=s.follows||=[],body=frame('Contacts');if(!s.contacts.length)body.append(el('div','','No numbers yet. Talk to people.'));
 for(const c of s.contacts)row(body,`${c} · ${f.includes(c)?'Following ✓':'Follow'}`,()=>{if(!f.includes(c)){f.push(c);s.followers=(s.followers||0)+1}contacts()})}
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent==='📱');
if(phoneBtn){oldPhone=phoneBtn.onclick;phoneBtn.onclick=()=>{if(!G.playing)return;S().phone?open():(G.oldPhone||oldPhone)()}}
const deal=el('button','position:fixed;right:10px;bottom:220px;width:64px;height:64px;border-radius:50%;border:2px solid #6f6;background:#062;color:#fff;font:700 13px system-ui;z-index:6','Sell');deal.id='sellBtn';deal.hidden=true;document.body.append(deal);let buyer=null;deal.onclick=()=>buyer&&sell(buyer);
let connectT=60,connectSave=null;
G.hooks.push((dt)=>{if(!G.playing)return;const s=S(),h=H(),me=G.hero.position;if(connectSave!==s){connectSave=s;connectT=60}buyer=null;let bd=4;
 if(h.bags&&!G.car)for(const n of G.people||[]){if(n.down||n.angry||n.temp||n.cop||n.vehicle||!n.g?.visible||n.activityOverride)continue;const d=n.g.position.distanceTo(me);if(d<bd){bd=d;buyer=n}}deal.hidden=!buyer;
 if(s.phone&&!h.who&&!G.wanted&&!G.phoneOpen&&!G.wheelOpen&&!G.journal?.active&&!(G.jobs?.story?.live>=0)&&!G.contracts?.active&&document.getElementById('panel').hidden&&(connectT-=dt)<=0&&me.x<500){connectT=200+Math.random()*200;offer()}
 if(h.who&&(h.left-=dt)<=0){say(`${h.who}: "Time is up."`,4);cutOff()}
 for(let i=(G.people?.length||0)-1;i>=0;i--){const n=G.people[i];if(n.temp&&(n.temp-=dt)<=0){G.scene.remove(n.g);G.people.splice(i,1)}}});
G.hooks.push(()=>{if(!phone?.isConnected)return;if(!phoneAllowed()){close();say(S().phone?'Battery empty; use your power bank or electronics counter.':'Smartphone not available.',4);return}const node=phone.querySelector('#cityPhoneBattery'),text=`5G ▮ ${Math.round(G.devices?.battery?.()??100)}%`;if(node&&node.textContent!==text)node.textContent=text});
G.hustle={open,offer,profile,sell,citations,web,stash:stashApp,close,social,gallery,camera};
