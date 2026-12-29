// Missions live on the phone. The old phone only gets the main story and small hit-up calls.
import {G,PLACES,panel,say} from './city3d.js?v=20';
const S=()=>G.s,CALLS=[['Cousin Tay','Run to the Corner Store and back. Quick twenty.','store',20],['Big Ru','Drop something at Dice Alley. Do not look in it.','dice',35],['Miss Dee','Baby, bring me something from the court.','court',15]];
G.oldPhone=()=>{const st=G.jobs?.story,n=S().mission||0,o=[];
 if(st&&n<5)o.push(st.live===n?[`📍 ${st.list[n].name} (mark it)`,()=>st.mark(n)]:[`▶ Story ${n+1}: ${st.list[n].name}`,()=>st.play(n)]);
 o.push(['📞 Check missed calls',()=>{const [who,line,k,pay]=CALLS[Math.random()*CALLS.length|0];G.side?.offer({from:who,title:'Run for '+who,text:line,x:PLACES[k].door.x,z:PLACES[k].door.z,pay,left:300})}]);
 o.push(['💼 Side jobs',()=>G.side?.open?.()]);
 o.push(['🏦 Cash / bank',()=>G.wallet?.open?.()]);
 o.push(['📞 Call / dismiss crew',()=>G.jobs?.callCrew()]);
 panel('📟 Old phone','Calls only. A smartphone gives you apps (S.A.E. — Smart Ass Electronic).',o);document.querySelector('#panel h3')?.setAttribute('data-old-phone','1')};
const style=document.createElement('style');style.textContent='#panel:has([data-old-phone]){border-radius:22px!important;background:linear-gradient(165deg,#161d38f7,#2a1640f7)!important;box-shadow:0 14px 50px #000c}#panel:has([data-old-phone]) button{text-align:left;border:0!important;background:#ffffff1c!important;border-radius:14px!important}';document.head.append(style);
