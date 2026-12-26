// NPC personalities, the hustle (fronts, bagging, buyers, debts) and a modern phone with bank and social apps.
import {G,person,say,save,panel} from './city3d.js?v=11';
const S=()=>G.s,pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a)|0;
/* every person gets a profile; rich blocks call police, the hood calls a crew */
function profile(n){if(n.profile)return n.profile;const rich=n.g.position.x>40,r=Math.random();
 const type=r<(rich?.3:.06)?'caller':r<(rich?.4:.12)?'snitch':r<(rich?.46:.16)?'undercover':r<(rich?.5:.34)?'setup':r<.55?'square':'buyer';
 return n.profile={type,cheap:Math.random()<.35,money:rich?rnd(60,400):rnd(8,90)}}
/* goods: fictional product, sold by the bag */
const H=()=>S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};
const CONNECTS=['Big Ru','Peanut','Tasha G','Old Man Cole'];
function offer(){const h=H(),who=pick(CONNECTS.filter(c=>!h.cut.includes(c)));if(!who||h.who)return;const oz=rnd(1,3),owe=oz*170;
 panel('📲 '+who,`"I got ${oz} ounce${oz>1?'s':''}. You want to help me push it? Bring me back $${owe}."`,[['Take the front',()=>{h.g+=oz*28;h.who=who;h.debt=owe;h.left=900;S().contacts.includes(who)||S().contacts.push(who);say(`${oz} oz fronted. Bag it up in your phone → Stash.`,5)}],['Not right now',()=>{}]])}
function payUp(){const h=H();if(!h.who)return;if(S().cash<h.debt)return say(`You need $${h.debt} cash for ${h.who}.`);S().cash-=h.debt;say(`${h.who}: "That is what I like to see."`);h.who=null;h.debt=0;S().rep+=3}
function fighters(count,why){const me=G.hero.position;if(me.x>500||!G.people)return;for(let i=0;i<count;i++){const g=person(pick(['#5a2430','#333a4d']));g.position.set(me.x+Math.cos(i*2+1)*14,0,me.z+Math.sin(i*2+1)*14);const n={name:'Rival',g,tx:g.position.x,tz:g.position.z,speed:2,angry:true,brave:true,temp:45,um:{visible:false,rotation:{},position:{}},hasUm:false};G.people.push(n)}say(why,4)}
function cutOff(){const h=H();if(!h.who)return;h.cut.push(h.who);say(`You and ${h.who} are done. They are sending people.`,4);h.who=null;h.debt=0;fighters(3,'Their people pulled up. Handle it.')}
function sell(n){const h=H(),p=profile(n),each=h.size*10;if(!h.bags)return say('No bags ready. Break it down in your phone → Stash.');n.dealt=(n.dealt||0)+1;if(n.dealt>1)return say(`${n.name}: "I am good."`);
 if(p.type==='square')return say(`${n.name}: "Get away from me with that."`);
 if(p.type==='caller'||p.type==='snitch'){G.crime?.(p.type==='caller'?2:1,`${n.name} called it in!`);return}
 if(p.type==='undercover'){G.crime?.(3,'Undercover! Run!');return}
 if(p.type==='setup')return fighters(2,`${n.name} texted their people. It is a setup!`);
 const price=Math.round(p.cheap?each*.55:each*(.9+Math.random()*.4));
 panel(n.name,p.cheap?`"I only got $${price}."`:`"Yeah, I will take one for $${price}."`,[['Deal',()=>{h.bags--;S().cash+=price;say('+$'+price);if(Math.random()<.5&&!S().contacts.includes(n.name)){S().contacts.push(n.name);say(`+$${price}. ${n.name} gave you their number.`)}}],['No deal',()=>{}]])}
/* the phone */
const BANKS=[['Harbor Trust','0.5% a day, no tricks',.005],['Neon Credit Union','1% a day, $20 to open',.01,20],['Vault & Co','2% a day, $200 to open',.02,200]];
let phone,shots=[],liked=new Set,posts=[];
const feed=()=>{if(posts.length<6)for(let i=posts.length;i<6;i++)posts.push({id:Math.random(),who:pick(['Maya','DeShawn','Lil Tre','Court Boss','CityWatch','Nia',...(S().contacts||[])]),text:pick(['Rain again. This city, man.','Who left their cart on 5th?','Dice alley was crazy last night.','New fits at Threads 🔥','Police everywhere downtown, stay safe.','Gym then money.','Somebody tell me why gas is so high.','Big things soon 👀']),likes:rnd(2,300)})};
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css||'';if(text!=null)e.textContent=text;return e};
function frame(title){phone?.remove();phone=el('div','position:fixed;inset:0;z-index:25;display:grid;place-items:center;background:#0008;font-family:-apple-system,system-ui');const f=el('div','width:min(440px,94vw);height:min(640px,96vh);background:linear-gradient(160deg,#1c2250,#4a1d5c);border:8px solid #050507;border-radius:40px;color:#fff;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000c');
 const bar=el('div','display:flex;justify-content:space-between;padding:8px 18px;font:700 12px system-ui'),clock=el('span','',document.querySelector('#clock')?.textContent||'9:41');bar.append(clock,el('span','width:90px;height:22px;background:#000;border-radius:12px'),el('span','','5G ▮'));
 const body=el('div','flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:9px');const home=el('button','margin:6px auto 10px;width:130px;height:8px;border:0;border-radius:5px;background:#fff');home.onclick=()=>title==='Home'?close():open();
 body.append(el('h3','margin:0',title==='Home'?'':title));f.append(bar,body,home);phone.append(f);document.body.append(phone);return body}
const close=()=>{phone?.remove();phone=null;save()};
const row=(body,label,fn)=>{const b=el('button','padding:12px;border:0;border-radius:14px;background:#ffffff22;color:#fff;font:600 14px system-ui;text-align:left',label);b.onclick=fn;body.append(b);return b};
let oldPhone=null;
function citations(){const c=S().card||{},f=c.fines||[],body=frame('Citations');body.append(el('div','opacity:.8',f.length?f.length+' unpaid citation(s)':'No unpaid citations.'));
 for(const [i,x] of f.entries()){const charge=x.charge||'City citation',due=Math.max(0,Math.ceil((x.due||0)/60));body.append(el('div','padding:10px;border-radius:12px;background:#ffffff18',charge+' · 
 for(const [icon,name,c,fn] of [['🎬','Missions','#ff375f',()=>{close();G.missionMenu?.()}],['📞','Calls','#35c759',()=>{close();G.oldPhone?.()}],['🏦','Bank','#0a84ff',bank],['💬','Buzz','#ff2d55',social],['📷','Camera','#8e8e93',camera],['🌿','Stash','#30a46c',stashApp],['👥','Contacts','#ff9f0a',contacts],['🧾','Citations','#b8860b',citations],['🌐','Web','#2a7ab8',web],['✖','Close','#555',close]]){const b=el('button','background:none;border:0;color:#fff;font:600 11px system-ui;display:grid;justify-items:center;gap:4px;padding:0');b.append(el('span',`width:54px;height:54px;border-radius:14px;background:${c};display:grid;place-items:center;font-size:27px`,icon),el('span','',name));b.onclick=fn;grid.append(b)}}
function bank(){const s=S(),body=frame('Bank');if(!s.bankName){body.append(el('div','','Open an account:'));for(const [name,info,,fee=0] of BANKS)row(body,`${name} — ${info}`,()=>{if(s.cash<fee)return say('You need $'+fee+' to open that.');s.cash-=fee;s.bankName=name;bank()});return}
 body.append(el('div','font:800 34px system-ui','$'+Math.floor(s.bank||0)),el('div','opacity:.8',s.bankName+' · cash on you $'+s.cash));
 for(const a of [20,100,1e9]){row(body,a>1e8?'Deposit all':'Deposit $'+a,()=>{const v=Math.min(a,s.cash);s.cash-=v;s.bank=(s.bank||0)+v;bank()});row(body,a>1e8?'Withdraw all':'Withdraw $'+a,()=>{const v=Math.min(a,Math.floor(s.bank||0));s.bank-=v;s.cash+=v;bank()})}row(body,'Switch bank',()=>{s.bankName=null;bank()})}
function social(){const s=S(),body=frame('Buzz');feed();body.append(el('div','opacity:.8',`Followers ${s.followers||0} · Following ${(s.follows||[]).length}`));
 for(const p of [...shots,...posts]){const card=el('div','background:#0006;border-radius:14px;padding:10px;display:grid;gap:6px');card.append(el('b','',p.who),el('span','',p.text));if(p.img){const i=el('img','width:100%;border-radius:10px');i.src=p.img;card.append(i)}const b=row(card,`${liked.has(p.id)?'❤️':'🤍'} ${p.likes+(liked.has(p.id)?1:0)}`,()=>{liked.has(p.id)?liked.delete(p.id):liked.add(p.id);social()});b.style.padding='6px';body.append(card)}
 row(body,'Refresh feed',()=>{posts=[];social()})}
function camera(){close();say('📷 Snap…',1);requestAnimationFrame(()=>requestAnimationFrame(()=>{}));requestAnimationFrame(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0],o=el('canvas');o.width=360;o.height=360*c.height/c.width;o.getContext('2d').drawImage(c,0,0,o.width,o.height);const img=o.toDataURL('image/jpeg',.7),body=frame('Camera'),i=el('img','width:100%;border-radius:12px');i.src=img;body.append(i);
 row(body,'Post to Buzz',()=>{const s=S(),likes=rnd(3,40+(s.followers||0)*2);s.followers=(s.followers||0)+rnd(1,6);shots.unshift({id:Math.random(),who:'You',text:pick(['Out here.','City nights.','Me and mine.','No caption needed.']),img,likes});shots.length=Math.min(shots.length,6);social()});row(body,'Delete',open)})}
function stashApp(){const h=H(),body=frame('Stash');body.append(el('div','',`Loose: ${h.g} g · Bags ready: ${h.bags} (${h.size} g each)`));
 for(const z of [1,3,7])row(body,`Break it all into ${z} g bags`,()=>{h.g+=h.bags*h.size;h.size=z;h.bags=Math.floor(h.g/z);h.g%=z;stashApp()});
 row(body,'Use one yourself',()=>{if(!h.bags)return;h.bags--;close();const c=document.querySelector('canvas');c.style.filter='hue-rotate(60deg) saturate(1.7) blur(1px)';S().hp=Math.min(100,(S().hp??100)+10);say('Whoa… the city is moving.',4);setTimeout(()=>c.style.filter='',20000)});
 if(h.who){body.append(el('div','',`You owe ${h.who} $${h.debt} · ${Math.ceil(h.left/60)} min left`));row(body,'Pay them',()=>{payUp();stashApp()});row(body,'Not paying. Take them on.',()=>{close();cutOff()})}
 else row(body,'Buy 1 oz with your own money — $220',()=>{if(S().cash<220)return say('You need $220.');S().cash-=220;h.g+=28;stashApp()})}
function contacts(){const s=S(),f=s.follows||=[],body=frame('Contacts');if(!s.contacts.length)body.append(el('div','','No numbers yet. Talk to people.'));
 for(const c of s.contacts)row(body,`${c} · ${f.includes(c)?'Following ✓':'Follow'}`,()=>{if(!f.includes(c)){f.push(c);s.followers=(s.followers||0)+1}contacts()})}
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent==='📱');
if(phoneBtn){oldPhone=phoneBtn.onclick;phoneBtn.onclick=()=>{if(!G.playing)return;S().phone?open():(G.oldPhone||oldPhone)()}}
const deal=el('button','position:fixed;right:10px;bottom:220px;width:64px;height:64px;border-radius:50%;border:2px solid #6f6;background:#062;color:#fff;font:700 13px system-ui;z-index:6','Sell');deal.hidden=true;document.body.append(deal);let buyer=null;deal.onclick=()=>buyer&&sell(buyer);
let connectT=60,sec=0,bankT=0;
G.hooks.push((dt)=>{if(!G.playing)return;const s=S(),h=H(),me=G.hero.position;buyer=null;let bd=4;
 if(h.bags&&!G.car)for(const n of G.people||[]){if(n.down||n.angry||n.temp)continue;const d=n.g.position.distanceTo(me);if(d<bd){bd=d;buyer=n}}deal.hidden=!buyer;
 if(s.phone&&!h.who&&!G.wanted&&(connectT-=dt)<=0&&me.x<500){connectT=200+Math.random()*200;offer()}
 if(h.who&&(h.left-=dt)<=0){say(`${h.who}: "Time is up."`,4);cutOff()}
 if(s.bankName&&(bankT+=dt)>120){bankT=0;s.bank=(s.bank||0)*(1+(BANKS.find(b=>b[0]===s.bankName)?.[2]||0))}
 for(let i=(G.people?.length||0)-1;i>=0;i--){const n=G.people[i];if(n.temp&&(n.temp-=dt)<=0){G.scene.remove(n.g);G.people.splice(i,1)}}});
G.hustle={open,offer,profile,sell,citations,web};
+x.amt+' · '+(x.warrant?'WARRANT':due+' game-min left')));row(body,'Pay 
 for(const [icon,name,c,fn] of [['🎬','Missions','#ff375f',()=>{close();G.missionMenu?.()}],['📞','Calls','#35c759',()=>{close();G.oldPhone?.()}],['🏦','Bank','#0a84ff',bank],['💬','Buzz','#ff2d55',social],['📷','Camera','#8e8e93',camera],['🌿','Stash','#30a46c',stashApp],['👥','Contacts','#ff9f0a',contacts],['✖','Close','#555',close]]){const b=el('button','background:none;border:0;color:#fff;font:600 11px system-ui;display:grid;justify-items:center;gap:4px;padding:0');b.append(el('span',`width:54px;height:54px;border-radius:14px;background:${c};display:grid;place-items:center;font-size:27px`,icon),el('span','',name));b.onclick=fn;grid.append(b)}}
function bank(){const s=S(),body=frame('Bank');if(!s.bankName){body.append(el('div','','Open an account:'));for(const [name,info,,fee=0] of BANKS)row(body,`${name} — ${info}`,()=>{if(s.cash<fee)return say('You need $'+fee+' to open that.');s.cash-=fee;s.bankName=name;bank()});return}
 body.append(el('div','font:800 34px system-ui','$'+Math.floor(s.bank||0)),el('div','opacity:.8',s.bankName+' · cash on you $'+s.cash));
 for(const a of [20,100,1e9]){row(body,a>1e8?'Deposit all':'Deposit $'+a,()=>{const v=Math.min(a,s.cash);s.cash-=v;s.bank=(s.bank||0)+v;bank()});row(body,a>1e8?'Withdraw all':'Withdraw $'+a,()=>{const v=Math.min(a,Math.floor(s.bank||0));s.bank-=v;s.cash+=v;bank()})}row(body,'Switch bank',()=>{s.bankName=null;bank()})}
function social(){const s=S(),body=frame('Buzz');feed();body.append(el('div','opacity:.8',`Followers ${s.followers||0} · Following ${(s.follows||[]).length}`));
 for(const p of [...shots,...posts]){const card=el('div','background:#0006;border-radius:14px;padding:10px;display:grid;gap:6px');card.append(el('b','',p.who),el('span','',p.text));if(p.img){const i=el('img','width:100%;border-radius:10px');i.src=p.img;card.append(i)}const b=row(card,`${liked.has(p.id)?'❤️':'🤍'} ${p.likes+(liked.has(p.id)?1:0)}`,()=>{liked.has(p.id)?liked.delete(p.id):liked.add(p.id);social()});b.style.padding='6px';body.append(card)}
 row(body,'Refresh feed',()=>{posts=[];social()})}
function camera(){close();say('📷 Snap…',1);requestAnimationFrame(()=>requestAnimationFrame(()=>{}));requestAnimationFrame(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0],o=el('canvas');o.width=360;o.height=360*c.height/c.width;o.getContext('2d').drawImage(c,0,0,o.width,o.height);const img=o.toDataURL('image/jpeg',.7),body=frame('Camera'),i=el('img','width:100%;border-radius:12px');i.src=img;body.append(i);
 row(body,'Post to Buzz',()=>{const s=S(),likes=rnd(3,40+(s.followers||0)*2);s.followers=(s.followers||0)+rnd(1,6);shots.unshift({id:Math.random(),who:'You',text:pick(['Out here.','City nights.','Me and mine.','No caption needed.']),img,likes});shots.length=Math.min(shots.length,6);social()});row(body,'Delete',open)})}
function stashApp(){const h=H(),body=frame('Stash');body.append(el('div','',`Loose: ${h.g} g · Bags ready: ${h.bags} (${h.size} g each)`));
 for(const z of [1,3,7])row(body,`Break it all into ${z} g bags`,()=>{h.g+=h.bags*h.size;h.size=z;h.bags=Math.floor(h.g/z);h.g%=z;stashApp()});
 row(body,'Use one yourself',()=>{if(!h.bags)return;h.bags--;close();const c=document.querySelector('canvas');c.style.filter='hue-rotate(60deg) saturate(1.7) blur(1px)';S().hp=Math.min(100,(S().hp??100)+10);say('Whoa… the city is moving.',4);setTimeout(()=>c.style.filter='',20000)});
 if(h.who){body.append(el('div','',`You owe ${h.who} $${h.debt} · ${Math.ceil(h.left/60)} min left`));row(body,'Pay them',()=>{payUp();stashApp()});row(body,'Not paying. Take them on.',()=>{close();cutOff()})}
 else row(body,'Buy 1 oz with your own money — $220',()=>{if(S().cash<220)return say('You need $220.');S().cash-=220;h.g+=28;stashApp()})}
function contacts(){const s=S(),f=s.follows||=[],body=frame('Contacts');if(!s.contacts.length)body.append(el('div','','No numbers yet. Talk to people.'));
 for(const c of s.contacts)row(body,`${c} · ${f.includes(c)?'Following ✓':'Follow'}`,()=>{if(!f.includes(c)){f.push(c);s.followers=(s.followers||0)+1}contacts()})}
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent==='📱');
if(phoneBtn){oldPhone=phoneBtn.onclick;phoneBtn.onclick=()=>{if(!G.playing)return;S().phone?open():(G.oldPhone||oldPhone)()}}
const deal=el('button','position:fixed;right:160px;bottom:10px;width:64px;height:64px;border-radius:50%;border:2px solid #6f6;background:#062;color:#fff;font:700 13px system-ui;z-index:6','Sell');deal.hidden=true;document.body.append(deal);let buyer=null;deal.onclick=()=>buyer&&sell(buyer);
let connectT=60,sec=0,bankT=0;
G.hooks.push((dt)=>{if(!G.playing)return;const s=S(),h=H(),me=G.hero.position;buyer=null;let bd=4;
 if(h.bags&&!G.car)for(const n of G.people||[]){if(n.down||n.angry||n.temp)continue;const d=n.g.position.distanceTo(me);if(d<bd){bd=d;buyer=n}}deal.hidden=!buyer;
 if(s.phone&&!h.who&&!G.wanted&&(connectT-=dt)<=0&&me.x<500){connectT=200+Math.random()*200;offer()}
 if(h.who&&(h.left-=dt)<=0){say(`${h.who}: "Time is up."`,4);cutOff()}
 if(s.bankName&&(bankT+=dt)>120){bankT=0;s.bank=(s.bank||0)*(1+(BANKS.find(b=>b[0]===s.bankName)?.[2]||0))}
 for(let i=(G.people?.length||0)-1;i>=0;i--){const n=G.people[i];if(n.temp&&(n.temp-=dt)<=0){G.scene.remove(n.g);G.people.splice(i,1)}}});
G.hustle={open,offer,profile,sell};
+x.amt,()=>{if(S().cash<x.amt)return say('Not enough cash to pay this citation.');S().cash-=x.amt;f.splice(i,1);save();citations()})}
 row(body,'Back to phone',open)}
function web(){const body=frame('Web');body.append(el('div','opacity:.8','Preset city websites'));row(body,'🏦 Harbor Trust · Bank',()=>bank());row(body,'⚖️ County Court · Citations',()=>citations());row(body,'📋 City Records',()=>{close();G.records?.()||say('City records are unavailable right now.')});row(body,'🚓 Public Safety · Wanted status',()=>{const b=frame('Public Safety');b.append(el('div','', 'Wanted level: '+Math.ceil(G.wanted||0)+' / 6'));row(b,'Back to Web',web)});row(body,'Back to phone',open)}
function open(){const body=frame('Home'),grid=el('div','display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px');body.append(grid);
 for(const [icon,name,c,fn] of [['🎬','Missions','#ff375f',()=>{close();G.missionMenu?.()}],['📞','Calls','#35c759',()=>{close();G.oldPhone?.()}],['🏦','Bank','#0a84ff',bank],['💬','Buzz','#ff2d55',social],['📷','Camera','#8e8e93',camera],['🌿','Stash','#30a46c',stashApp],['👥','Contacts','#ff9f0a',contacts],['✖','Close','#555',close]]){const b=el('button','background:none;border:0;color:#fff;font:600 11px system-ui;display:grid;justify-items:center;gap:4px;padding:0');b.append(el('span',`width:54px;height:54px;border-radius:14px;background:${c};display:grid;place-items:center;font-size:27px`,icon),el('span','',name));b.onclick=fn;grid.append(b)}}
function bank(){const s=S(),body=frame('Bank');if(!s.bankName){body.append(el('div','','Open an account:'));for(const [name,info,,fee=0] of BANKS)row(body,`${name} — ${info}`,()=>{if(s.cash<fee)return say('You need $'+fee+' to open that.');s.cash-=fee;s.bankName=name;bank()});return}
 body.append(el('div','font:800 34px system-ui','$'+Math.floor(s.bank||0)),el('div','opacity:.8',s.bankName+' · cash on you $'+s.cash));
 for(const a of [20,100,1e9]){row(body,a>1e8?'Deposit all':'Deposit $'+a,()=>{const v=Math.min(a,s.cash);s.cash-=v;s.bank=(s.bank||0)+v;bank()});row(body,a>1e8?'Withdraw all':'Withdraw $'+a,()=>{const v=Math.min(a,Math.floor(s.bank||0));s.bank-=v;s.cash+=v;bank()})}row(body,'Switch bank',()=>{s.bankName=null;bank()})}
function social(){const s=S(),body=frame('Buzz');feed();body.append(el('div','opacity:.8',`Followers ${s.followers||0} · Following ${(s.follows||[]).length}`));
 for(const p of [...shots,...posts]){const card=el('div','background:#0006;border-radius:14px;padding:10px;display:grid;gap:6px');card.append(el('b','',p.who),el('span','',p.text));if(p.img){const i=el('img','width:100%;border-radius:10px');i.src=p.img;card.append(i)}const b=row(card,`${liked.has(p.id)?'❤️':'🤍'} ${p.likes+(liked.has(p.id)?1:0)}`,()=>{liked.has(p.id)?liked.delete(p.id):liked.add(p.id);social()});b.style.padding='6px';body.append(card)}
 row(body,'Refresh feed',()=>{posts=[];social()})}
function camera(){close();say('📷 Snap…',1);requestAnimationFrame(()=>requestAnimationFrame(()=>{}));requestAnimationFrame(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0],o=el('canvas');o.width=360;o.height=360*c.height/c.width;o.getContext('2d').drawImage(c,0,0,o.width,o.height);const img=o.toDataURL('image/jpeg',.7),body=frame('Camera'),i=el('img','width:100%;border-radius:12px');i.src=img;body.append(i);
 row(body,'Post to Buzz',()=>{const s=S(),likes=rnd(3,40+(s.followers||0)*2);s.followers=(s.followers||0)+rnd(1,6);shots.unshift({id:Math.random(),who:'You',text:pick(['Out here.','City nights.','Me and mine.','No caption needed.']),img,likes});shots.length=Math.min(shots.length,6);social()});row(body,'Delete',open)})}
function stashApp(){const h=H(),body=frame('Stash');body.append(el('div','',`Loose: ${h.g} g · Bags ready: ${h.bags} (${h.size} g each)`));
 for(const z of [1,3,7])row(body,`Break it all into ${z} g bags`,()=>{h.g+=h.bags*h.size;h.size=z;h.bags=Math.floor(h.g/z);h.g%=z;stashApp()});
 row(body,'Use one yourself',()=>{if(!h.bags)return;h.bags--;close();const c=document.querySelector('canvas');c.style.filter='hue-rotate(60deg) saturate(1.7) blur(1px)';S().hp=Math.min(100,(S().hp??100)+10);say('Whoa… the city is moving.',4);setTimeout(()=>c.style.filter='',20000)});
 if(h.who){body.append(el('div','',`You owe ${h.who} $${h.debt} · ${Math.ceil(h.left/60)} min left`));row(body,'Pay them',()=>{payUp();stashApp()});row(body,'Not paying. Take them on.',()=>{close();cutOff()})}
 else row(body,'Buy 1 oz with your own money — $220',()=>{if(S().cash<220)return say('You need $220.');S().cash-=220;h.g+=28;stashApp()})}
function contacts(){const s=S(),f=s.follows||=[],body=frame('Contacts');if(!s.contacts.length)body.append(el('div','','No numbers yet. Talk to people.'));
 for(const c of s.contacts)row(body,`${c} · ${f.includes(c)?'Following ✓':'Follow'}`,()=>{if(!f.includes(c)){f.push(c);s.followers=(s.followers||0)+1}contacts()})}
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent==='📱');
if(phoneBtn){oldPhone=phoneBtn.onclick;phoneBtn.onclick=()=>{if(!G.playing)return;S().phone?open():(G.oldPhone||oldPhone)()}}
const deal=el('button','position:fixed;right:160px;bottom:10px;width:64px;height:64px;border-radius:50%;border:2px solid #6f6;background:#062;color:#fff;font:700 13px system-ui;z-index:6','Sell');deal.hidden=true;document.body.append(deal);let buyer=null;deal.onclick=()=>buyer&&sell(buyer);
let connectT=60,sec=0,bankT=0;
G.hooks.push((dt)=>{if(!G.playing)return;const s=S(),h=H(),me=G.hero.position;buyer=null;let bd=4;
 if(h.bags&&!G.car)for(const n of G.people||[]){if(n.down||n.angry||n.temp)continue;const d=n.g.position.distanceTo(me);if(d<bd){bd=d;buyer=n}}deal.hidden=!buyer;
 if(s.phone&&!h.who&&!G.wanted&&(connectT-=dt)<=0&&me.x<500){connectT=200+Math.random()*200;offer()}
 if(h.who&&(h.left-=dt)<=0){say(`${h.who}: "Time is up."`,4);cutOff()}
 if(s.bankName&&(bankT+=dt)>120){bankT=0;s.bank=(s.bank||0)*(1+(BANKS.find(b=>b[0]===s.bankName)?.[2]||0))}
 for(let i=(G.people?.length||0)-1;i>=0;i--){const n=G.people[i];if(n.temp&&(n.temp-=dt)<=0){G.scene.remove(n.g);G.people.splice(i,1)}}});
G.hustle={open,offer,profile,sell};
