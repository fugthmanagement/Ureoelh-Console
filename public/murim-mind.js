/* Mind, nerve and contact: Qi Mind Control skill (usable by player and strong NPCs), NPC fight assessment and retreat by willpower, aura contact damage. */
(function(root){const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),P=()=>root.MurimPower,LV=['Low','Mid','High','Peak'],NEED=[0,12,36,80];
const power=n=>P()?P().power(n):(n.realm||0)*4+(n.stage||0);
function will(n){if(n.willpower===undefined)n.willpower=6+((n.id||1)*7)%12+(n.realm||0);return n.willpower-(n.moralePenalty||0)}
const unlocked=s=>(s.realm||0)>=2&&!s.soul;
function state(s){const m=s.mind||(s.mind={xp:0});m.lv=NEED.reduce((a,v,i)=>m.xp>=v?i:a,0);return m}
const pressure=(s,lv=0)=>power(s)*10+lv*18+(s.willpower||10)*2+Math.min(s.qi||0,200)*.1;
const resist=n=>power(n)*10+will(n)*2.5+(n.lord||n.boss?15:0)-(n.hp<n.maxHp*.5?8:0)-(n.yielded?20:0)-(n.injury?.down?15:0);
const cost=n=>Math.round(25+resist(n)*.3);
function describe(s,n){const m=state(s);return 'Qi Mind Control · '+LV[m.lv]+' · Qi '+cost(n)}
/* Player casts on any person, whatever their sect, clan or rank. */
function cast(s,n,join){if(!unlocked(s))return {ok:false,reason:'Qi Mind Control unlocks at First Rate'};const m=state(s);if(s.time-(s.mindAt||-99)<6)return {ok:false,reason:'Your Qi is still settling'};if(Math.hypot(n.x-s.x,n.z-s.z)>14)return {ok:false,reason:'Move within 14 m'};const c=cost(n);if(s.qi<c)return {ok:false,reason:'Need '+c+' Qi'};s.qi-=c;s.mindAt=s.time;
 const mine=pressure(s,m.lv),theirs=resist(n);
 if(mine>theirs){m.xp+=Math.max(2,theirs/8);state(s);n.hostile=false;n.yielded=true;if(n.genesis){n.genesis.threat=0;n.genesis.target=null}n.mindBound=true;let joined=false;const camp=root.MurimCamp&&root.MurimCamp.bindCommander(s,n);if(join&&root.MurimSociety)joined=!!root.MurimSociety.join(s,n,true);n.dialogue='My will is not my own... I will follow.';return {ok:true,message:camp?n.name+' bends to your will · the camp now follows your orders':joined?n.name+' bends to your will and joins your faction':n.name+' bends to your will'+(join?' (found a faction to make them join)':''),joined}}
 s.qi=Math.max(0,s.qi-c*.4);m.xp+=1;n.relationship=(n.relationship||0)-15;if(theirs>mine+15){n.hostile=true;if(n.genesis)n.genesis.threat=8}return {ok:true,message:n.name+' resists your Qi'+(theirs>mine+15?' and turns on you':'')+' (you '+Math.round(mine)+' vs '+Math.round(theirs)+')'}}
/* NPC fight assessment: every 10-30 s a fighter asks "is this winnable?". Willpower decides who bolts. */
function strength(n){return power(n)*10+clamp(n.hp/n.maxHp,0,1)*40}
function flee(s,n,d,dt,move){const a=n.genesis;if(s.factionType==='Cult'&&s.followers&&s.followers.includes(n.id))return false;if(!a||n.kind==='monster')return false;const m=n.mindS||(n.mindS={next:d.clock+10+Math.random()*20});
 if(m.until>d.clock&&m.dest){const dest=m.dest;a.target=null;a.windup=0;a.goal='Retreating';a.walk=move(n,dest,dt,4.6);if(Math.hypot(n.x-dest.x,n.z-dest.z)<2.5||Math.hypot(n.x-s.x,n.z-s.z)>38&&n.hostile)m.until=0;return true}
 if(!(a.threat>0||a.target!=null)||n.yielded||d.clock<m.next)return false;m.next=d.clock+10+Math.random()*20;
 const foes=[];if(!s.soul&&n.hostile&&a.threat>0)foes.push(s);for(const q of s.npcs)if(q!==n&&root.MurimCore.living(q)&&(q.id===a.target||(q.genesis&&q.genesis.target===n.id))&&Math.hypot(q.x-n.x,q.z-n.z)<20)foes.push(q);if(!foes.length)return false;
 const mine=strength(n),theirs=foes.reduce((t,q)=>t+(q===s?power(s)*10+40:strength(q)),0),top=Math.max(...foes.map(power));
 const hpf=n.hp/n.maxHp,w=will(n),oath=n.martyr||n.deathOath||n.lastStand||n.imperialSoldier||n.guardCaptain||n.boss||n.missionDuty?.role==='lastStand';if(oath||w>=15||power(n)>=top+2)return false;
 const chance=clamp((18-w)/20,0,.65)*(n.missionDuty?.4:1);if(hpf<.16&&mine<theirs*.72&&Math.random()<chance){let ox=0,oz=0;for(const q of foes){ox+=n.x-q.x;oz+=n.z-q.z}const l=Math.max(1,Math.hypot(ox,oz));m.dest=root.MurimSolid.free(n.x+ox/l*30,n.z+oz/l*30);m.until=d.clock+25;a.target=null;a.threat=0;if(n.hostile&&Math.hypot(n.x-s.x,n.z-s.z)<30)root.MurimCore.log(s,n.name+' loses nerve and runs');return true}return false}
/* Contact: a whole-body aura burns anyone who touches it, both ways. */
function tick(s,dt){if(s.soul)return;s.contactAt=(s.contactAt||0)-dt;const Pw=P();if(!Pw)return;
 if(s.contactAt<=0){s.contactAt=.6;for(const n of s.npcs){if(!root.MurimCore.living(n)||n.kind==='monster'&&false)continue;const near=Math.hypot(n.x-s.x,n.z-s.z);if(near>1.9)continue;const g=n.genesis,fight=n.hostile&&g&&g.threat>0;
  if(s.auraOn&&(s.realm||0)>=3&&(fight||g?.target===null&&n.hostile)){Pw.by=s;const out=Pw.absorb(s,n,(5+power(s)*1.4)*.6);if(out>0){n.hp-=out;s.qi=Math.max(0,s.qi-1.2)}}
  if(n.auraOn&&(n.realm||0)>=3&&fight){const out=Pw.hitPlayer(s,n,(4+power(n)*1.2)*.6);if(out>0&&root.MurimNotice&&Math.random()<.2)root.MurimNotice(n.name+'’s aura scorches you')}}}
 s.npcMindAt=(s.npcMindAt||0)-dt;if(s.npcMindAt<=0){s.npcMindAt=12;for(const n of s.npcs){if(!root.MurimCore.living(n)||(n.realm||0)<4||!n.hostile||!(n.genesis?.threat>0))continue;if(Math.hypot(n.x-s.x,n.z-s.z)>14)continue;if(Math.random()<.5)continue;if(power(n)*10+will(n)*2+60>pressure(s,state(s).lv)){const l=Math.round(s.qi*.25);s.qi-=l;root.MurimNotice?.(n.name+' crushes your mind with Qi · -'+l+' Qi');break}}}}
const skills=[{id:'qi-mind',name:'Qi Mind Control',unlock:'First Rate',users:'Player and Transcendent+ hostile NPCs',levels:LV}];
root.MurimMind={unlocked,state,pressure,resist,cost,describe,cast,flee,tick,will,skills}})(typeof window==='undefined'?globalThis:window);
