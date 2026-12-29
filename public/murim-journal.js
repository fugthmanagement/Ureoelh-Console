/* Starland journal: 3 main (story) missions, side missions, system-generated random missions, tracking. Pure logic + one render(). */
(function(root){const C=root.MurimCore,S=()=>root.MurimSociety,clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const ABSOLUTE=6,MAX_RANDOM=4;
function init(s){const j=s.journal=s.journal||{};j.seq=j.seq||0;j.random=j.random||[];j.tracked=j.tracked||'main1';j.clock=j.clock||0;j.log=j.log||[];j.done=j.done||{};j.mode=j.mode||'story';j.seen=j.seen||{};j.peninsula=j.peninsula||0;j.descendant=j.descendant||{found:false,level:0,rank:null};return j}
const stamp=s=>'Day '+(s.day||1);
const peninsulaOpen=s=>(s.realm||0)>=ABSOLUTE;
function islandHeld(s){const w=root.MurimWar&&s.war&&s.war.owner?s.war:null;if(!w)return 100;const land=w.owner.filter(o=>o>=0);if(!land.length)return 100;const mine=land.filter(o=>o!==5).length;return Math.round(100*mine/land.length)}
function factionPower(s){const So=S();if(!So||!s.sect)return {mine:0,rival:1};let mine=So.playerPower(s);const sums={};for(const n of s.npcs){if(!C.living(n))continue;const p=So.npcPower(n);if(s.followers.includes(n.id))mine+=p;else{const k=n.school??n.kind;sums[k]=(sums[k]||0)+p}}const rival=Math.max(1,...Object.values(sums));return {mine,rival}}
function mainList(s){const j=init(s),held=islandHeld(s),fp=factionPower(s),open=peninsulaOpen(s);
 const m1={id:'main1',cat:'Main',title:'Protect the Island · Retake the Peninsula',
  stage:!open?'Hold the island':j.peninsula>=100?'Complete':'Retake the peninsula',
  pct:!open?held:Math.round((held+j.peninsula)/2),
  hint:!open?'Keep any ground held: while even 1% stands under guard, a comeback is possible. Island held: '+held+'%. The peninsula opens at Absolute Master.':'The peninsula is open to you. Liberate or conquer its cities. Peninsula: '+j.peninsula+'%. Island held: '+held+'%.',
  done:j.peninsula>=100&&held>0,locked:false};
 const ratio=s.sect?clamp(Math.round(100*fp.mine/Math.max(1,fp.rival))):0;
 const m2={id:'main2',cat:'Main',title:'Forge the Strongest Faction',stage:s.sect?'Out-grow every rival':'Found a faction',pct:Math.min(100,ratio),hint:s.sect?'Your faction power '+Math.round(fp.mine)+' vs strongest rival '+Math.round(fp.rival)+'. Beat them to be ready for the mainland war. No time limit.':'Open the Faction tab and found a Sect, Clan, Cult, Family or other faction. Any day counts.',done:s.sect&&fp.mine>=fp.rival*1.25,locked:false};
 const d=j.descendant;const m3={id:'main3',cat:'Main',title:"Restore the Dark Mother's Empire",stage:!open?'Locked':!d.found?'Find the true descendant':d.level<100?'Train the descendant':'Give the descendant a place',pct:!open?0:!d.found?0:Math.min(100,d.level),
  hint:!open?'Reach Absolute Master and cross to the peninsula. The descendant is hidden there.':!d.found?'Search the peninsula for the Dark Mother\'s true descendant.':d.rank?'Descendant holds rank: '+d.rank:'Pass your powers down or give them rank and followers.',done:!!d.found&&d.level>=100&&!!d.rank,locked:!open};
 return [m1,m2,m3]}
function sideList(s){const out=[];const Se=root.MurimSettlement,Q=root.MurimQuests,W=root.MurimWorld;
 try{const p=Se.progress(s);out.push({id:'side-ash',cat:'Side',title:'Restore Ash Village',stage:p.complete?'Restored':'Phase '+(p.stage+1)+' / 6',pct:p.complete?100:Math.round(100*p.have/p.goal),hint:p.hint,done:!!p.complete})}catch{}
 try{const k=Q.init(s).contract;out.push({id:'side-contract',cat:'Side',title:k.title,stage:'World contract',pct:Math.round(100*k.have/k.goal),hint:k.hint+' · reward '+k.silver+' silver',done:false})}catch{}
 try{const L=W.init(s);if(L.job)out.push({id:'side-lord',cat:'Side',title:L.job.title,stage:'City Lord contract',pct:Math.round(100*L.job.have/L.job.goal),hint:'Work for a City Lord',done:false})}catch{}
 try{const f=s.npcs.filter(n=>n.survivor&&root.MurimIntel.knows(s,n)).length;out.push({id:'side-survivors',cat:'Side',title:'Find the Ash survivors',stage:f+' / 4 found',pct:f*25,hint:'Search the island for lost villagers',done:f>=4})}catch{}
 try{for(const p of root.MurimCivilization?.captives(s)||[])out.push({id:'rescue-'+p.id,cat:'Side',title:'Rescue '+p.name,stage:Math.ceil(p.remaining)+' seconds before the rite',pct:Math.max(0,Math.min(99,Math.round((180-p.remaining)/1.8))),hint:'Held by '+p.faction+' · defeat the local guards, then speak to the captive',waypoint:{x:p.x,z:p.z,name:'Rescue '+p.name},done:false})}catch{}
 return out}
function randomList(s){return init(s).random.map(m=>progress(s,m))}
function progress(s,m){let have=0;if(m.ids){have=m.ids.filter(id=>{const n=s.npcs.find(n=>n.id===id);return !n||!C.living(n)}).length;m.pct=Math.round(100*have/Math.max(1,m.ids.length))}
 if(m.kind==='aid'){const n=s.npcs.find(n=>n.id===m.target);if(!n||!C.living(n)){m.failed=true;m.pct=0}else{m.pct=clamp(Math.round(100*n.hp/(n.maxHp*.85)));m.done=n.hp>=n.maxHp*.85}}
 else m.done=have>=m.ids.length;return m}
function all(s){return {Main:mainList(s),Side:sideList(s),Random:randomList(s)}}
function log(s,t){const j=init(s);j.log.unshift(stamp(s)+' · '+t);j.log.length=Math.min(j.log.length,30);C.log&&C.log(s,t)}
function add(s,m){const j=init(s);m.id='rnd-'+(++j.seq);m.cat='Random';m.start=s.day*120+s.time;m.deadline=m.start+600;j.random.push(m);log(s,'New mission: '+m.title);return m}
function generate(s){const j=init(s);const live=s.npcs.filter(n=>C.living(n));
 const inv=live.filter(n=>n.kind==='invader'&&n.arrived),bnd=live.filter(n=>n.kind==='bandit'&&n.arrived);
 const raid=j.random.find(m=>m.kind==='raid');
 const fresh=inv.filter(n=>!j.seen[n.id]);for(const n of inv)j.seen[n.id]=1;
 if(raid&&fresh.length){raid.ids=[...new Set([...raid.ids,...fresh.slice(0,6).map(n=>n.id)])];raid.deadline+=240;raid.title='Repel the landing ('+raid.ids.length+' raiders)';log(s,'More raiders arrived: mission updated');return}
 if(!raid&&inv.length&&j.random.length<MAX_RANDOM){const ids=inv.slice(0,6).map(n=>n.id);add(s,{kind:'raid',title:'Repel the landing ('+ids.length+' raiders)',hint:'Mainland raiders have come ashore. Defeat them.',ids,silver:20+ids.length*8,xp:25+ids.length*10});return}
 if(!j.random.some(m=>m.kind==='patrol')&&bnd.length&&j.random.length<MAX_RANDOM){const ids=bnd.sort((a,b)=>C.dist(s,a)-C.dist(s,b)).slice(0,3).map(n=>n.id);add(s,{kind:'patrol',title:'Clear a bandit patrol',hint:'Bandits are harassing travellers.',ids,silver:25,xp:30});return}
 const hurt=live.find(n=>n.native&&n.kind==='local'&&n.hp<n.maxHp*.5&&!j.random.some(m=>m.target===n.id));if(hurt&&j.random.length<MAX_RANDOM){add(s,{kind:'aid',title:'Help '+hurt.name+' recover',hint:'A villager is badly hurt. Heal them with herbs.',target:hurt.id,silver:12,xp:20})}}
function tick(s,dt){const j=init(s);j.clock+=dt;if(j.clock<20)return null;j.clock=0;const now=s.day*120+s.time;let finished=null;
 for(const m of j.random.slice()){progress(s,m);if(m.done){s.silver+=m.silver||0;s.xp+=m.xp||0;j.random.splice(j.random.indexOf(m),1);j.done[m.id]=1;log(s,'Mission complete: '+m.title+' (+'+(m.silver||0)+' silver)');finished=m}else if(m.failed||now>m.deadline){j.random.splice(j.random.indexOf(m),1);log(s,(m.failed?'Mission failed: ':'Mission expired: ')+m.title)}}
 for(const m of mainList(s))if(m.done&&!j.done[m.id]){j.done[m.id]=1;log(s,'MAIN MISSION COMPLETE: '+m.title);finished=m}
 if(j.random.length<MAX_RANDOM)generate(s);return finished}
let view='Main';
function render(c,env){const {s,tell,save,redraw}=env,j=init(s),data=all(s);
 const el=(t,txt,css)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(css)e.style.cssText=css;return e};
 const bar=el('div',null,'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px');
 for(const k of ['Main','Side','Random']){const b=el('button',k+' ('+data[k].length+')');if(view===k)b.style.outline='2px solid #62e5ca';b.onclick=()=>{view=k;redraw()};bar.append(b)}
 const mode=el('button','Mode: '+(j.mode==='story'?'Story':'Free play'));mode.onclick=()=>{j.mode=j.mode==='story'?'free':'story';save();redraw()};bar.append(mode);c.append(bar);
 if(j.mode==='free'&&view==='Main')c.append(el('p','Free play: main missions still count in the background but are not pushed on you.'));
 for(const m of data[view]){const box=el('div',null,'border:1px solid #fff3;border-radius:10px;padding:8px;margin:6px 0;'+(j.tracked===m.id?'background:#62e5ca22':''));
  box.append(el('b',m.title+(m.done?' ✓':m.locked?' 🔒':'')),el('div',m.stage,'opacity:.75;font-size:12px'),el('div',m.hint,'font-size:13px;margin:4px 0'));
  const pb=el('div',null,'height:6px;background:#fff2;border-radius:4px;overflow:hidden'),pf=el('i',null,'display:block;height:100%;background:#62e5ca;width:'+clamp(m.pct||0)+'%');pb.append(pf);box.append(pb);
  const t=el('button',j.tracked===m.id?'Tracking':'Track this');t.disabled=j.tracked===m.id||m.locked;t.onclick=()=>{j.tracked=m.id;if(m.waypoint)s.waypoint={...m.waypoint};save();redraw()};box.append(t);
  if(m.cat==='Random'){const ab=el('button','Abandon');ab.onclick=()=>{j.random=j.random.filter(x=>x.id!==m.id);if(j.tracked===m.id)j.tracked='main1';save();redraw()};box.append(ab)}
  c.append(box)}
 if(!data[view].length)c.append(el('p',view==='Random'?'Nothing right now. New missions appear as events happen on the island.':'None.'));
 if(j.log.length){c.append(el('b','RECENT'));for(const l of j.log.slice(0,5))c.append(el('div',l,'font-size:12px;opacity:.8'))}}
function tracker(s){const j=init(s),d=all(s),m=[...d.Main,...d.Side,...d.Random].find(m=>m.id===j.tracked)||d.Main[0];return m?m.title+' · '+(m.stage||'')+' · '+clamp(m.pct||0)+'%':''}
root.MurimJournal={init,all,mainList,sideList,tick,render,tracker,peninsulaOpen,islandHeld,factionPower,ABSOLUTE}})(window);
