/* Power system: sub-levels, health by level, auto-heal, aura ward, level-gap damage, NPC cultivation and aura, presence, flight. */
(function(root){const C=()=>root.MurimCore,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),SUB=['Low','Mid','High','Peak'];
const raw=n=>(n.realm||0)*4+(n.stage||0),power=n=>n.followers&&n.linkRealm&&n.realm>0?Math.round(Math.max(0,((n.output??40)-5)/95)*(n.realm||0))*4+((n.output??40)>=100?(n.stage||0):0):raw(n),maxWard=n=>Math.round(40+raw(n)*35+(n.willpower||10)*2),gap=(by,to)=>clamp(1+(power(by)-power(to))*.18,.12,3.5);
let by=null;
/* Ward vs attack: weak blows (under a third of the ward) cost almost nothing; half the ward or more pierces a little; overflow hurts. */
function ward(s,t,A,aura){if(!aura||t.ward<=0)return A;const D=t.ward,r=A/D;if(r<1/3){t.ward-=A*.2;return 0}t.ward=Math.max(0,D-A);return Math.max(0,A-D)+(r>=.5?A*.25*(r-.4):0)}
function hitPlayer(s,n,A){A*=gap(n,s)*(globalThis.MurimCamp?MurimCamp.dmgMul(n):1);s.lastHit=s.time;const on=s.auraOn;const out=ward(s,s,A,on);if(on)s.qi=Math.max(0,s.qi-A*.1*(1+s.realm*.1)*Math.min(1,400/Math.max(1,s.maxQi)));s.hp-=out;return out}
function absorb(s,n,A){const b=by||s;by=null;A*=gap(b,n)*(globalThis.MurimCamp?MurimCamp.dmgMul(b):1);n.lastHit=s.time;const g=n.genesis;if(g&&(g.threat>0||g.target!=null)){n.auraOn=true;if(n.ward===undefined)n.ward=maxWard(n)}return ward(s,n,A,!!n.auraOn&&n.ward>0)}
const find=(s,n)=>s.war?.orders?.[n.id];
function npcCultivate(s,n,dt){const g=n.genesis;if(!g)return;const fighting=g.threat>0||g.target!=null;if(fighting){n.cultLeft=60;n.auraOn=true;return}n.auraOn=false;if(n.nextCult===undefined)n.nextCult=20+Math.random()*120;if((n.nextCult-=dt)<=0&&!(n.cultLeft>0)){n.cultLeft=50;n.nextCult=150+Math.random()*100}
if(!(n.cultLeft>0)||n.yielded||n.companion||s.followers.includes(n.id)||find(s,n)||n.hold)return;n.cultLeft-=dt;g.goal='Cultivating';g.walk=false;g.dest=n.home?{x:n.home.x,z:n.home.z}:g.dest;n.cult=(n.cult||0)+dt*(1+(n.talent||0)*.2);if(n.cult>=60+power(n)*18&&(n.realm||0)<5){n.cult=0;n.stage=(n.stage||0)+1;n.maxHp+=12;n.hp=Math.min(n.maxHp,n.hp+30);if(n.stage>=4){n.stage=0;n.realm++;n.maxHp+=15;if(Math.hypot(n.x-s.x,n.z-s.z)<60)C().log(s,n.name+' broke through to '+C().realms[n.realm])}}}
function tick(s,dt,clock){if(s.soul)return;const calm=s.time-(s.lastHit||-9)>5,p=power(s);
const hpMin=100+p*22+((s.willpower||10)-10)*4;if(s.maxHp<hpMin){s.hp+=hpMin-s.maxHp;s.maxHp=hpMin}
s.hp=Math.min(s.maxHp,s.hp+s.maxHp*(.003+s.realm*.0025+((s.willpower||10)-10)*.0002)*(calm?2:1)*dt);
if(s.ward===undefined||s.ward>maxWard(s))s.ward=Math.min(s.ward??maxWard(s),maxWard(s));
if(s.auraOn){s.qi=clamp(s.qi+dt*(1+s.realm*.5)-dt*(.6+s.realm*.25)*(calm?1:1.8),0,s.maxQi);const fill=Math.min(maxWard(s)-s.ward,maxWard(s)*.06*dt,s.qi*5);if(fill>0){s.ward+=fill;s.qi-=fill*.2}if(s.qi<=0){s.auraOn=false;if(root.document)root.dispatchEvent?.(new Event('aura-off'))}}
else s.ward=Math.min(maxWard(s),s.ward+maxWard(s)*.01*dt);
const bar=root.document?.getElementById('ward');if(bar){bar.hidden=!s.auraOn;bar.firstChild.style.width=Math.round(s.ward/maxWard(s)*100)+'%'}
if(s.flying){s.qi=Math.max(0,s.qi-dt*1.5);if(s.qi<=0)s.flying=false;const r=Math.hypot(s.x,s.z);if(r>168){s.x*=168/r;s.z*=168/r;if(s.time-(s.sigAt||-9)>4){s.sigAt=s.time;root.MurimNotice?.('The Heavenly Mother’s signal fades over the sea.')}}}
for(const n of s.npcs){if(!C().living(n))continue;n.slow=1;const q=60+power(n)*18;if(n.maxHp<q){n.hp+=q-n.maxHp;n.maxHp=q}const g=n.genesis;if(!g||n.kind==='monster')continue;
if(!(g.threat>0)&&s.time-(n.lastHit||-9)>5)n.hp=Math.min(n.maxHp,n.hp+n.maxHp*.005*(1+(n.realm||0)*.3)*dt);if(n.ward!==undefined)n.ward=Math.min(maxWard(n),n.ward+maxWard(n)*(n.auraOn?.02:.05)*dt);
const d=p-power(n);if(s.auraOn&&d>=3&&(n.hostile||g.threat>0)&&Math.hypot(n.x-s.x,n.z-s.z)<14){n.slow=clamp(1-d*.07,.3,.8);if(n.hp>n.maxHp*.22)n.hp-=n.maxHp*.004*Math.min(d,10)*dt}
npcCultivate(s,n,dt)}}
function jumpTap(s,now){if(s.realm<4||s.soul)return false;if(now-(s.jt||-9)<.4){s.jt=-9;s.flying=!s.flying;return s.flying?'You rise into the air':'You descend'}s.jt=now;return false}
/* Glow on a villager or raider hand, sword and body, by realm. */
function npcAura(T,o,n){const on=!!n.auraOn&&n.arrived,k=on?n.realm+1:0;if(o.userData.auraKey===k)return;o.userData.auraKey=k;(o.userData.glow||[]).forEach(m=>m.parent?.remove(m));o.userData.glow=[];if(!k)return;const arm=o.userData.arms?.[1],col=({poison:'#6bd44a',drain:'#ff4a2a',sword:'#8fd4ff',stagger:'#e0b04a',knock:'#d6c48a'})[root.MurimWorld?.style(n).kind]||(n.kind==='invader'?'#e0524d':'#8fd4ff'),add=(parent,geo,y,z,a)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,transparent:true,opacity:a,depthWrite:false,blending:T.AdditiveBlending}));m.position.set(0,y,z);parent.add(m);o.userData.glow.push(m)};if(arm){add(arm,new T.SphereGeometry(.2,8,6),-.7,0,.6);if(k>=2)add(arm,new T.BoxGeometry(.18,1.5,.16),-1.5,.06,.4)}if(k>=3)add(o,new T.SphereGeometry(.7+(k-3)*.15,10,8),1.3,0,.16)}
root.MurimPower={power,maxWard,gap,ward,hitPlayer,absorb,tick,jumpTap,npcAura,SUB,set by(v){by=v},get by(){return by}}})(typeof window==='undefined'?globalThis:window);
