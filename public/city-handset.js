import './city-dialer.js?v=316';
// Missions live on the phone. The old phone only gets the main story and small hit-up calls.
import {G,PLACES,panel,say,save} from './city3d.js?v=316';
const S=()=>G.s,CALLS=[['Cousin Tay','Run to the Corner Store and back. Quick twenty.','store',20],['Big Ru','Drop something at Dice Alley. Do not look in it.','dice',35],['Miss Dee','Baby, bring me something from the court.','court',15]];
G.oldPhone=()=>{if(S().phone){const old=document.querySelector('#panel [data-old-phone]');if(old)document.getElementById('panel').hidden=true;if(G.devices?.openPhone)return G.devices.openPhone();return G.hustle?.open?.()}const st=G.jobs?.story,n=S().mission||0,o=[];
 if(st&&n<5)o.push(st.live===n?[`📍 ${st.list[n].name} (mark it)`,()=>st.mark(n)]:[`▶ Story ${n+1}: ${st.list[n].name}`,()=>st.play(n)]);
 o.push(['📞 Check missed calls',()=>{const [who,line,k,pay]=CALLS[Math.random()*CALLS.length|0];G.side?.offer({from:who,title:'Run for '+who,text:line,x:PLACES[k].door.x,z:PLACES[k].door.z,pay,left:300})}]);
 o.push(['📨 Messages'+(G.inbox?.unread()?' · '+G.inbox.unread()+' new':''),()=>G.inbox?.open()]);
 o.push(['🎬 Mission journal',()=>G.missionMenu?.()]);
 o.push(['💼 Side jobs',()=>G.side?.open?.()]);
 o.push(['🏦 Cash / bank',()=>G.wallet?.open?.()]);
 o.push(['📞 Call / dismiss crew',()=>G.jobs?.callCrew()]);
 panel('📟 Old phone','Calls and SMS notices. A smartphone from S.A.E. Electronics gives you apps.',o);document.querySelector('#panel h3')?.setAttribute('data-old-phone','1')};
const style=document.createElement('style');style.textContent='#panel:has([data-old-phone]){border-radius:22px!important;background:linear-gradient(165deg,#161d38f7,#2a1640f7)!important;box-shadow:0 14px 50px #000c}#panel:has([data-old-phone]) button{text-align:left;border:0!important;background:#ffffff1c!important;border-radius:14px!important}';document.head.append(style);

// Messages belong to the current save slot, not a session-global phone.
function inbox(){return S().messages??=[]}
function unread(){return inbox().filter(m=>!m.read).length}
function readMessage(m){if(!m.read){m.read=true;save()}panel(m.from,m.subject+'\n'+m.text,[...(m.caseId?[['Open citation',()=>G.court?.openCase(m.caseId)]]:[]),['Back to messages',openInbox]])}
function openInbox(){const a=inbox();panel('📨 Messages',a.length?(unread()+' unread'):'No messages yet.',[...a.slice(-40).reverse().map(m=>[(m.read?'':'● ')+m.from+' · '+m.subject,()=>readMessage(m)]),['Back to phone',()=>S().phone?G.hustle?.open?.():G.oldPhone?.()]])}
function receive(m){const a=inbox();if(!m?.id||a.some(x=>x.id===m.id))return false;a.push({...m,read:false,at:S().clock||0});if(a.length>80)a.splice(0,a.length-80);G.cityAudio?.sfx('notice');say('📩 New message: '+m.subject,4);save();return true}
G.inbox={receive,open:openInbox,unread,get messages(){return inbox()}};
