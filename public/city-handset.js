// Missions live on the phone. The old phone only gets the main story and small hit-up calls.
import {G,panel,say} from './city3d.js?v=14';
const S=()=>G.s,CALLS=[['Cousin Tay','Run to the Corner Store and back. Quick twenty.','store',20],['Big Ru','Drop something at Dice Alley. Do not look in it.','dice',35],['Miss Dee','Baby, bring me something from the court.','court',15]];
G.oldPhone=()=>{const st=G.jobs?.story,n=S().mission||0,o=[];
 if(st&&n<5)o.push(st.live===n?[`📍 ${st.list[n].name} (mark it)`,()=>st.mark(n)]:[`▶ Story ${n+1}: ${st.list[n].name}`,()=>st.play(n)]);
 o.push(['📞 Check missed calls',()=>{const [who,line,k,pay]=CALLS[Math.random()*CALLS.length|0];panel(who,line,[['I got you',()=>{const l=S().log||={done:[],trust:{},live:null};if(l.live)return say('Finish your current job first.');l.live={random:{k,pay}};G.missionPoint?.(k,who)}],['Not now',()=>{}]])}]);
 o.push(['📞 Call / dismiss crew',()=>G.jobs?.callCrew()]);
 panel('📟 Old phone','Calls only. A smartphone gets you real jobs (S.A.E. — Smart Ass Electronic).',o)};
const style=document.createElement('style');style.textContent='#panel{border-radius:22px!important;background:linear-gradient(165deg,#161d38f7,#2a1640f7)!important;box-shadow:0 14px 50px #000c}#panel button{text-align:left;border:0!important;background:#ffffff1c!important;border-radius:14px!important}';document.head.append(style);
