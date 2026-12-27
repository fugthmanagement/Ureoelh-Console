// Who everyone is, how they treat you, and your own cult / clan / family / sect.
export const CLANS={families:['Namgung Family','Sichuan Tang Clan','Zhuge (Jegal) Family','Hebei Peng Family','Moyong Family','Huangbo Family'],
 sects:['Shaolin','Wudang Sect','Mount Hua Sect','Emei Sect','Kunlun Sect','Kongtong Sect','Qingcheng Sect','Diancang Sect','Zhongnan Sect','Beggars\' Union'],
 cults:['Heavenly Demon Cult','Blood Cult','Five Poisons Cult','Shadow Pavilion'],free:['Wandering Cultivators','Unaffiliated','Mountain Folk','Sea Drifters']};
const GREAT=[...CLANS.families,...CLANS.sects],hyp=Math.hypot,pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function init(Q,W){
 const {hero,folk,EX}=Q;
 const S=()=>W.S,org=()=>S().org,mine=()=>S().recs.filter(r=>r.side==='player'&&W.live(r)),byId=id=>S().recs.find(r=>r.id===id&&W.live(r));
 const pwr=r=>Math.round(Q.power(r.rank)**2*100*(r.boss?1.5:1)+r.rank*40);
 function identify(r){if(r.clan)return;r.clan=r.side==='mainland'?(Math.random()<.3?pick(GREAT):Math.random()<.2?pick(CLANS.cults):'Wandering Cultivators'):r.side==='bandit'?(Math.random()<.1?pick(CLANS.cults):'Unaffiliated'):pick(CLANS.free);
  r.prestige=GREAT.includes(r.clan);r.cunning=Math.random();r.honor=Math.random();r.bond??=0;r.rel||={}}
 const sub=r=>r.team?org()?.teams.find(t=>t.id===r.team)?.name:r.side==='player'?org()?.name:W.siteOf(r)?.name||(r.side==='mainland'?'Landing Force':'');
 const title=r=>r.side==='player'?(r.elder?'Elder':r.guardOf?'Personal Guard':r.master?'Personal Disciple':'Disciple'):r.boss?'Captain':r.role;
 const dossier=r=>`[Lv.${r.rank+1} | ${pwr(r).toLocaleString()} PWR] ${r.name}\n${Q.rankName(r.rank)} · ${title(r)}\n${r.clan}${sub(r)?' / '+sub(r):''}`;
 const related=(a,b,d)=>{(a.rel||={})[b.id]=clamp((a.rel[b.id]||0)+d,-100,100);(b.rel||={})[a.id]=clamp((b.rel[a.id]||0)+d,-100,100)};
 const fame=(d,l=0)=>{const o=org();if(!o)return;o.fame=clamp(o.fame+d,-100,100);o.loyalty=clamp(o.loyalty+l,0,100)};
 /* ---------- inspect: a hand on the pulse, only if they allow it; the cunning may lie ---------- */
 function inspect(r){const allow=r.side==='player'||r.yielded||r.bond>0||r.honor>.55;if(!allow)return`${r.name} pulls their wrist away. "You do not get to read my roots."`;
  const gap=Q.state.step-r.rank,lies=r.side!=='player'&&r.cunning>.7&&r.bond<20&&gap<4,rank=lies?clamp(r.rank+(r.cunning>.85?5:-5),0,Q.maxStep):r.rank;
  const roots=['Fire','Water','Wood','Metal','Earth','Wind','Lightning'][r.id%7];return`${Q.rankName(rank)}, ${roots} root, about ${pwr({...r,rank}).toLocaleString()} power, says they belong to ${lies&&r.prestige?'Wandering Cultivators':r.clan}.${gap<4?' (You cannot be sure.)':' (Your qi sees through them.)'}`}
 function join(r){r.side='player';r.site=null;r.org=true;r.angry=false;r.yielded=false;r.subdued=false;r.boss=false;r.role='member';r.obj=null;const o=org();r.hx=o.base.x+(r.id%7)-3;r.hz=o.base.z+(r.id%5)-2;r.x=r.x??r.hx;W.unbody(r.id);for(const m of mine())if(m!==r)related(m,r,m.rel?.[r.id]?0:5)}
 /* ---------- talking instead of fighting ---------- */
 W.talk=g=>{const r=g.rec;identify(r);r.parley=Q.clock+90;r.angry=false;const o=org(),back=()=>W.talk(g),say=t=>Q.chat(dossier(r),t,[['Back',back]]),opts=[];
  if(r.side==='player'){opts.push(['Inspect (hand on pulse)',()=>say(inspect(r))],['Train with me',()=>Q.spar(g)],['Orders and rank',()=>member(r)]);return Q.chat(dossier(r),`"Command me." (bond ${r.bond})`,opts)}
  if(!r.yielded)opts.push(['Ask for a friendly spar',()=>{if(r.honor<.2)return say('"I do not spar. I only kill."');r.bond+=2;Q.spar(g);Q.say(`${r.name}: "Gladly. To the fall, not to the death."`,4)}]);
  opts.push(['Inspect (hand on pulse)',()=>say(inspect(r))],['Ask who they are',()=>say(r.side==='mainland'?`"We cross the sea to take this island. I march for ${r.cunning>.8?'no one you know':r.clan}."`:`"${sub(r)||'Nobody'} is home. We take what keeps us fed."`)]);
  opts.push(['Tell them your story',()=>{if(r.prestige)return say(`"I am of the ${r.clan}. Your story does not move my blood."`);r.bond+=r.told?0:8;r.told=true;const want=r.bond+(o?o.fame/2:0)+(r.yielded?25:0)+r.honor*30;if(!o)return say('"A sad tale. Raise a banner and maybe I would stand under it."');
    if(want<35)return say('"I hear you. I am not ready to follow."');Q.chat(dossier(r),'"I will follow you, if you will have me."',[['Take them in',()=>{join(r);r.spy=r.cunning>.85&&r.honor<.35;Q.say(`${r.name} joins ${o.name}.`,4);Q.save()}]])}]);
  if(o)opts.push(['"Join me."',()=>{if(r.prestige&&!(r.subdued&&r.bond>0))return say(`"A child of the ${r.clan} does not follow so cheaply."`);const want=r.honor*30+r.bond+o.fame/2+(r.yielded?25:0)+(Q.state.step-r.rank)*4;if(want<30){r.bond+=4;return say('"Not yet. Show me more."')}join(r);r.spy=r.cunning>.85&&r.honor<.35;Q.say(`${r.name} joins you.`,4);fame(2,1);Q.save()}]);
  if(r.yielded)opts.push(['Let them go',()=>{if(r.side==='mainland'){r.side='bandit';r.site=null;r.yielded=false;r.exile=1;r.hp=.5;r.name+=' (Exile)';r.hx=r.x;r.hz=r.z}else{r.gone=true;W.unbody(r.id)}fame(4,2);if(Math.random()<.4){Q.state.silver=(Q.state.silver||0)+12;Q.say('They leave 12 silver and the name of a hidden path.',4)}else Q.say('They swear not to return.',3);Q.save()}]);
  Q.chat(dossier(r),r.yielded?'"Spare me. I yield."':Q.state.step-r.rank>3?'"That pressure... who are you, senior?"':'"Speak, then. Friend or trouble?"',opts)};
 /* ---------- your organisation ---------- */
 function create(type){const name=type==='cult'?'Inferno Cult':(prompt(`Name your ${type}`)||`Starland ${type}`).slice(0,28);S().org={type,name,fame:0,loyalty:60,base:{x:-12,z:10},teams:[],escort:true,auto:true,subdue:false,nt:0};
  const clan=name;for(let i=0;i<3;i++){const r=W.newRec(null,'player','member',-12+i*2,11,Math.max(0,Q.state.step-1+i%2));r.org=true;identify(r);r.bond=10;r.clan=clan;r.prestige=false}Q.say(`${name} is founded. Three disciples answer your banner.`,5);Q.save();panel()}
 const elders=()=>mine().filter(r=>r.elder),disciples=id=>mine().filter(r=>r.master===id),guards=id=>mine().filter(r=>r.guardOf===id);
 function assign(e){let have=guards(e.id).length;for(const r of mine()){if(have>=e.nGuards)break;if(r!==e&&!r.elder&&!r.guardOf&&!r.master&&!r.team){r.guardOf=e.id;have++}}for(const r of guards(e.id).slice(e.nGuards))r.guardOf=null}
 function member(r){const o=org(),opts=[];if(!r.elder)opts.push(['Make Elder',()=>{r.elder=true;r.guardOf=r.master=null;r.nGuards=2;assign(r);member(r)}]);
  else{opts.push([`Personal guards: ${r.nGuards} (tap to change)`,()=>{r.nGuards=r.nGuards%5+1;assign(r);member(r)}],['Remove Elder title',()=>{r.elder=false;for(const g of guards(r.id))g.guardOf=null;for(const d of disciples(r.id))d.master=null;member(r)}])}
  if(!r.elder){const e=elders().find(e=>e.id!==r.id&&disciples(e.id).length<3&&r.master!==e.id);if(e)opts.push([`Give as disciple to Elder ${e.name}`,()=>{r.master=e.id;r.guardOf=null;related(r,e,15);member(r)}]);
   opts.push([r.guardOf==='me'?'Dismiss as my guard':'Make my personal guard',()=>{r.guardOf=r.guardOf==='me'?null:'me';r.master=null;member(r)}]);if(r.master)opts.push(['Return to the disciple pool',()=>{r.master=null;member(r)}])}
  if(!r.team)opts.push(['Form a team they lead',()=>{const t={id:++o.nt,name:(prompt('Team name')||`Team ${o.nt}`).slice(0,24),lead:r.id};o.teams.push(t);r.team=t.id;r.guardOf=null;member(r)}],...o.teams.map(t=>[`Join ${t.name}`,()=>{r.team=t.id;r.guardOf=null;member(r)}]));
  else opts.push(['Leave team',()=>{const t=r.team;r.team=null;if(!mine().some(m=>m.team===t))o.teams=o.teams.filter(q=>q.id!==t);member(r)}]);
  const near=Object.entries(r.rel||{}).map(([id,v])=>[byId(+id),v]).filter(a=>a[0]).sort((a,b)=>b[1]-a[1]);
  opts.push(['Release from the '+o.type,()=>{r.side='bandit';r.org=false;r.gone=true;W.unbody(r.id);fame(-3,-4);panel()}],['Back to faction',panel]);
  Q.chat(dossier(r),`Bond with you ${r.bond}.${near.length?` Closest to ${near[0][0].name} (${near[0][1]}).`:''}${near.length>1&&near.at(-1)[1]<0?` Dislikes ${near.at(-1)[0].name}.`:''}`,opts)}
 function panel(){const o=org();if(!o)return Q.chat('Raise your banner','What will you found?',['cult','clan','family','sect'].map(t=>t==='cult'?['🔥 Found the Inferno Cult',()=>create(t)]:[`🔒 ${t} (cult first)`,()=>Q.say('The Inferno Cult must be founded first.',3)]));
  const box=(on,label,key)=>[`${on?'☑':'☐'} ${label}`,()=>{o[key]=!o[key];Q.save();panel()}],m=mine();
  Q.chat(`${o.name} (${o.type})`,`World reputation ${Math.round(o.fame)} · Loyalty ${Math.round(o.loyalty)} · ${m.length} members · ${elders().length} elders`,[
   ...(W.intelMenu?[['📨 Reports and missions',()=>W.intelMenu()]]:[]),
   ...o.teams.map(t=>[`Team ${t.name} (${m.filter(r=>r.team===t.id).length})${t.obj?' · away':''}`,()=>team(t)]),
   ...m.slice(0,30).map(r=>[`${title(r)} ${r.name} · Lv.${r.rank+1}${r.team?' · '+sub(r):''}`,()=>member(r)]),
   box(o.subdue,'Subdue, do not kill','subdue'),box(o.escort,'Shadow guards follow missions','escort'),box(o.auto,'Elders recruit on their own','auto'),
   ['Move the base to where I stand',()=>{o.base={x:hero.pos.x,z:hero.pos.z};for(const r of mine()){r.hx=o.base.x+(r.id%7)-3;r.hz=o.base.z+(r.id%5)-2}panel()}]])}
 function team(t){const mem=mine().filter(r=>r.team===t.id),sites=Object.values(S().sites).filter(s=>s.status==='active');
  Q.chat(t.name,mem.map(r=>(r.id===t.lead?'★ ':'')+`${r.name} Lv.${r.rank+1}`).join(', '),[...sites.map(s=>[`Send to ${s.name}${s.side==='village'?' (guard it)':' (strike)'}`,()=>dispatch(t,s.id)]),['Call them home',()=>recall(t)],['Back',panel]])}
 /* ---------- missions for teams, with someone watching from the shadows ---------- */
 function escort(lead,team,n){const top=Math.max(...S().recs.filter(r=>r.team===team&&W.live(r)).map(r=>r.rank),lead.rank);
  for(let i=0;i<n;i++){const s=W.newRec(null,lead.side,'guard',lead.x-3-i,lead.z-3,top+1+i);identify(s);s.name='Shadow '+s.name.split(' ')[0];s.shadow=lead.id;s.team=team;s.org=lead.org;s.clan=lead.clan;s.temp=true}}
 function recall(t){t.obj=null;for(const r of mine())if(r.team===t.id){if(r.temp){r.gone=true;W.unbody(r.id)}else r.obj=null}panel()}
 function dispatch(t,obj){const o=org(),mem=mine().filter(r=>r.team===t.id&&!r.temp);if(!mem.length)return false;const lead=mem.find(r=>r.id===t.lead)||mem[0];
  if(o.loyalty<25&&lead.bond<10){Q.say(`${lead.name} finds excuses. Your people do not trust you enough to go.`,4);return false}
  t.obj=obj;for(const r of mem)r.obj=obj;if(o.escort){for(const r of mine())if(r.team===t.id&&r.temp){r.gone=true;W.unbody(r.id)}escort(lead,t.id,mem.length>2?2:1);for(const r of mine())if(r.temp&&r.team===t.id)r.obj=obj}
  Q.say(`${t.name} sets out.`,3);Q.save();return true}
 /* ---------- everyone trains, spars, teaches and reads each other ---------- */
 W.social=(r,g,s,dt)=>{const boss=r.shadow?byId(r.shadow):r.guardOf==='me'?{x:hero.pos.x,z:hero.pos.z}:r.guardOf?byId(r.guardOf):null;
  if(boss){W.go(r,g,boss.x+(r.id%3-1)*2-(r.shadow?3:0),boss.z+2+(r.id%2),r.guardOf==='me'?5:3.6,dt);return true}
  if(r.partner){const p=byId(r.partner);r.pt-=dt;if(!p||r.pt<=0){r.partner=null;return false}if(W.go(r,g,p.x+1.4,p.z,2,dt)&&g){g.face=Math.atan2(g.pos.x-p.x,g.pos.z-p.z);if(Math.random()<dt)Q.attack(g)}r.xp=(r.xp||0)+dt;return true}
  if(Math.random()<dt*.03){const p=S().recs.find(o=>o!==r&&o.side===r.side&&W.live(o)&&!o.partner&&!o.obj&&hyp(o.x-r.x,o.z-r.z)<12);if(p){identify(p);(r.read||={})[p.id]=p.rank;const up=p.rank-r.rank;related(r,p,r.cunning>.8&&p.cunning>.8?-4:3);
     if(up>2){r.xp=(r.xp||0)+25;r.job='learn'}else{r.partner=p.id;r.pt=8;p.partner=r.id;p.pt=8}}}return false};
 /* ---------- hail first, fight later ---------- */
 let recruitT=0;
 EX.tick.push(dt=>{if(!S()?.recs)return;const o=org();
  for(const [id,g] of W.rigs){const r=g.rec;identify(r);r.subdue=!!o?.subdue;const d=hyp(g.pos.x-hero.pos.x,g.pos.z-hero.pos.z),tag=dossier(r);g.label=tag;
   g.g.visible=!(r.shadow&&!r.foe);g.tag.style.visibility=g.g.visible&&d<14?'':'hidden';
   if(r.last!==undefined&&g.hp<r.last-.1&&d<4&&hero.swing&&Q.sparring!==g&&r.side!=='player'){r.angry=true;r.parley=0;r.think=0;r.bond-=15;for(const m of W.membersOf(r.site))if(hyp(m.x-r.x,m.z-r.z)<20){m.angry=true;m.think=0}fame(r.side==='village'?-6:0,0)}r.last=g.hp;
   if((r.side==='bandit'||r.side==='mainland')&&!r.yielded){if(d>40){r.angry=false;r.hail=0}else if(d<17&&!r.angry&&!(r.parley>Q.clock)){
      if(!r.hail){r.hail=Q.clock+12;if(Q.clock>(W.quiet||0)){W.quiet=Q.clock+6;Q.say(`${r.name}: "${Q.state.step-r.rank>3?'Senior... we want no trouble.':r.side==='mainland'?'You there! This island belongs to the mainland now. Explain yourself.':'Hold! Who walks near our fire? Speak.'}" (Talk, or keep your distance.)`,4.5)}}
      else if(Q.clock>r.hail&&d<6&&hero.armed&&Q.state.step-r.rank<=3){r.angry=true;r.think=0;Q.say(`${r.name}: "No answer and a drawn blade? Take them!"`,3)}}}}
  if(o){o.loyalty=clamp(o.loyalty+dt*.01*(o.fame>0?1:-1),0,100);if((recruitT+=dt)>150){recruitT=0;const m=mine();for(const e of elders()){assign(e);if(o.auto&&m.length<24&&Math.random()<.4){const r=W.newRec(null,'player','member',o.base.x,o.base.z,Math.max(0,e.rank-4));r.org=true;identify(r);related(r,e,10);if(disciples(e.id).length<3&&Math.random()<.5)r.master=e.id;Q.say(`Elder ${e.name} brings in ${r.name}.`,4)}}
     if(o.loyalty<15){const q=m.find(r=>!r.elder&&r.bond<10);if(q){Q.say(`${q.name} deserts the ${o.type}.`,4);q.gone=true;W.unbody(q.id)}}
     const spy=m.find(r=>r.spy);if(spy&&Math.random()<.3){Q.state.silver=Math.max(0,(Q.state.silver||0)-20);spy.gone=true;W.unbody(spy.id);Q.say(`${spy.name} was lying. They vanish with 20 silver.`,4)}}}
  for(const t of o?.teams||[])if(t.obj&&S().sites[t.obj]?.status!=='active'){Q.say(`${t.name} returns victorious.`,4);fame(6,5);Q.state.silver=(Q.state.silver||0)+40;recall(t);Q.save()}});
 W.onDeath.push((r,by)=>{if(r.side==='player'){fame(0,-6);for(const m of mine())if((m.rel?.[r.id]||0)>20)m.bond-=2}else if(by===hero){if(r.side==='mainland')fame(3,1);if(r.yielded)fame(-12,-8)}});
 /* villagers wear their names too */
 const FOLK={'Elder Mok':'Elder','Seo Rin':'Scout','Old Smith Bae':'Smith','Little Dal':'Child','Guard Hwan':'Guard'};
 EX.tick.push(()=>{for(const n of folk){const t=`[Lv.${n.rank+1} | ${pwr(n).toLocaleString()} PWR] ${n.name}\n${Q.rankName(n.rank)} · ${FOLK[n.name]||''}\nAsh Village`;n.label=t;}});
 const b=document.createElement('button');b.id='factionBtn';b.textContent='⚑ Faction';b.style.cssText='position:fixed;right:92px;top:8px;z-index:4';b.hidden=true;document.body.append(b);b.onclick=()=>{if(Q.mode==='play')panel()};EX.tick.push(()=>b.hidden=false);
 Object.assign(W,{identify,dossier,pwr,dispatch,recall,escort,mine,fame,inspect,join,panel,create})}
