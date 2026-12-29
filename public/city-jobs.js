import {fitCityProp} from './city-models.js?v=2';
// Jewelry and bank heists, clubs, your crew, five story missions.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,solids,person,walk,move,say,save,panel} from './city3d.js?v=21';
import {createCrew} from './crew.js?v=1';
const unit=new T.BoxGeometry(1,1,1),mats={},S=()=>G.s,HALF=166;
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.6}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const sign=(text,x,y,z,c)=>{const cv=document.createElement('canvas');cv.width=512;cv.height=96;const g=cv.getContext('2d');g.fillStyle='#0b0d14';g.fillRect(0,0,512,96);g.fillStyle=c;g.font='bold 52px system-ui';g.textAlign='center';g.fillText(text,256,66);const m=new T.Mesh(new T.PlaneGeometry(11,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),side:2}));m.position.set(x,y,z);G.scene.add(m)};
/* storefronts on the East Side */
const DOORS=[];
function front(id,name,x,c,sc){const fallback=bx(G.scene,c,x,4,-124+10,18,8,10);fitCityProp('city-kit/low-building-'+({jewels:3,bank:6,club:7,lounge:9}[id]||1),G.scene,{position:[x,0,-114],size:[18,8,10],hide:[fallback]});solids.push({x,z:-114,w:9,d:5});sign(name,x,6.5,-108.9,sc);DOORS.push({id,name,x,z:-107})}
function hall(id,i,floor,wall){const m={id,x:900+i*60,z:0,w:10,d:9,solids:[],g:new T.Group()};m.g.position.x=m.x;G.scene.add(m.g);rooms.push(m);bx(m.g,floor,0,0,0,20,.1,18);bx(m.g,wall,0,2,-9,20,4,.3);bx(m.g,wall,-10,2,0,.3,4,18);bx(m.g,wall,10,2,0,.3,4,18);bx(m.g,wall,0,.2,9,20,.4,.3);bx(m.g,'#2bd56f',0,.12,8.2,2.4,.06,1.2);return m}
const prop=(m,c,x,z,sx,sz,h)=>{bx(m.g,c,x,h/2,z,sx,h,sz);m.solids.push({x:m.x+x,z,w:sx/2,d:sz/2})};
front('jewels','ICE BOX JEWELERS',HALF+24,'#2c3553','#9fe8ff');front('bank','FIRST CITY BANK',HALF+56,'#cfc8b4','#ffe07a');front('club','CLUB PULSE',HALF+92,'#3a1d52','#ff5fd2');front('lounge','VELVET LOUNGE',HALF+126,'#521d2b','#ff6b6b');
const H={jewels:hall('jewels',0,'#e8e4da','#2c3553'),bank:hall('bank',1,'#bdb6a4','#6b6450'),club:hall('club',2,'#1a1030','#3a1d52'),lounge:hall('lounge',3,'#2a0d14','#521d2b')};
for(const x of [-6,0,6]){prop(H.jewels,'#7a5a3a',x,-3,3.4,1.4,1);bx(H.jewels.g,'#9fe8ff',x,1.15,-3,2.8,.2,1)}
prop(H.bank,'#5b3b27',-4,1,7,1.2,1.2);prop(H.bank,'#8a9099',6.5,-7.4,3.4,1.6,3);bx(H.bank.g,'#d9b23a',6.5,1.6,-6.55,.9,.9,.1);
for(const m of [H.club,H.lounge]){prop(m,'#111318',0,-7,8,2.4,1);prop(m,'#4a2a6a',-8,0,1.4,8,1.1)}
const tiles=[];for(let x=-3;x<=3;x++)for(let z=-2;z<=2;z++)tiles.push(bx(H.club.g,'#2a2450',x*1.6,.09,z*1.6,1.5,.04,1.5));
const hues=['#ff2a9d','#29d0ff','#ffe14d','#7dff9b'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.5}));
const dancers=[],borrowed=new Map();
function reserve(name,activity,x,z){const pool=(G.people||[]).filter(n=>n.g&&!n.down&&!n.angry&&!n.cop&&!n.vehicle&&!n.crew&&!n.squat&&!n.activityOverride);const n=pool.find(n=>n.name===name)||pool.find(n=>n.job===name)||pool[0];if(!n)return null;borrowed.set(n.g,{n,at:n.g.position.clone()});n.activityOverride=activity;n.squat=true;n.g.position.set(x,0,z);return n}
function release(g){const r=borrowed.get(g);if(!r)return;r.n.activityOverride=null;r.n.squat=false;g.position.copy(r.at);g.visible=true;borrowed.delete(g)}
if(H.lounge)for(const x of [-2.5,0,2.5])bx(H.lounge.g,'#d8dde6',x+.6,2.5,-7,.1,3,.1);
/* heists */
let job=null,dance=0,back=null,inside=null;
function enter(d){const h=G.hero.position;back={x:h.x,z:h.z};inside=d.id;h.set(H[d.id].x,0,7);
 if(d.id==='jewels'||d.id==='bank'){const guards=(d.id==='bank'?[[-6,-4],[5,0]]:[[7,-1]]).map(([x,z])=>{const n=reserve('Security','security',H[d.id].x+x,z);if(!n)return null;return {g:n.g,n,get hp(){return n.hp??90},set hp(v){n.hp=v},get down(){return n.down},set down(v){n.down=v},cool:2}}).filter(Boolean);job={id:d.id,guards,hot:false,alarm:25,off:false,locked:false,door:0,looted:[],code:100+Math.random()*900|0,knows:d.id!=='bank'};say(d.id==='bank'?'Guards on the floor. The safe code is somewhere in here.':'Smash the cases when ready. Watch the guard.',4)}else{for(const [x,z] of [[-3,-1],[2,1],[4,-3]]){const n=reserve(null,'nightlife',H[d.id].x+x,z);if(n)dancers.push(n.g)}say(d.name+'. Enjoy the night.')}}
function leaveRoom(){const h=G.hero.position;h.set(back?.x??PLACES.home.door.x,0,back?.z??PLACES.home.door.z);back=null;if(job){for(const g of job.guards)release(g.g);if(job.hot)G.crime?.(job.off?1:3,job.off?'They saw your face.':'Silent alarm!');job=null}for(const g of dancers.splice(0))release(g);inside=null;dance=0}
function start(){if(job.hot)return;job.hot=true;say(`Alarm in ${job.alarm|0}s unless you cut it!`,4)}
function loot(key,amount){if(job.looted.includes(key))return say('Already emptied.');if(G.s.weapon==='Fists'&&!job.guards.every(g=>g.down))return say('Guards first. Or bring a weapon.');job.looted.push(key);start();S().cash+=amount;S().licks++;S().heists=(S().heists||0)+1;(S().did||={})[job.id]=true;say('+$'+amount+' bagged.',3);save()}
function vault(){if(!job.knows)return say('You need the code. Check the manager desk.');const wrong=[job.code+111,job.code-37];const opts=[job.code,...wrong].sort(()=>Math.random()-.5);panel('Vault keypad','Enter the code.',opts.map(c=>[String(c),()=>{if(c===job.code)loot('vault',2500+Math.random()*2000|0);else{start();job.alarm=Math.min(job.alarm,6);say('Wrong code! The alarm is waking up.')}}]))}
function spots(){const m=H[inside],list=[];const at=(x,z,label,run)=>list.push({x:m.x+x,z,label,run});
 if(inside==='jewels'){for(const x of [-6,0,6])at(x,-1.6,'Smash case',()=>loot('case'+x,250+Math.random()*350|0))}
 if(inside==='bank'){at(-4,2.6,'Manager desk',()=>{job.knows=true;say('Sticky note: safe code '+job.code,6)});at(6.5,-5.6,'Vault',vault)}
 if(job){at(-9,-7,job.off?'Alarm is off':'Cut alarm',()=>{job.off=true;say('Alarm cut.')});at(0,7,job.locked?'Unlock door':'Lock door',()=>{job.locked=!job.locked;say(job.locked?'Door locked. They will have to bust it down.':'Door open.')})}
 if(inside==='club')at(0,0,'Dance',()=>{dance=8;say('You caught the beat.')});
 if(inside==='lounge')at(0,-4.8,'Tip the dancers $20',()=>{if(S().cash<20)return say('Short on cash.');S().cash-=20;S().rep+=1;say('The room shows you love. Rep +1')});
 return list}
/* crew: same orders in any game (crew.js) */
const crew=createCrew({leader:()=>G.hero.position,facing:()=>G.hero.rotation.y,move,los:(a,b)=>G.los(a,b),pose:(m,mv,t)=>walk(m.g,mv,t),
 enemies:()=>[...(job?job.guards.map(g=>({pos:g.g.position,down:g.down,hit:d=>hitGuard(g,d)})):[]),...(G.people||[]).filter(n=>n.angry).map(n=>({pos:n.g.position,down:n.down,hit:d=>G.hurt(n,d)}))]});
function hitGuard(g,d){if(g.down)return;g.hp-=d;start();if(g.hp<=0){g.down=true;g.g.rotation.x=-1.5;g.g.position.y=.3}}
const bar=document.createElement('div');bar.style.cssText='position:fixed;left:8px;top:122px;display:grid;gap:4px;z-index:6';document.body.append(bar);
const crewOn=()=>{bar.replaceChildren();if(!crew.members.length)return;for(const [o,l] of [['follow','Stay with me'],['hold','Hold here'],['flank','Flank'],['attack','Attack']]){const b=document.createElement('button');b.textContent=l;b.style.cssText='font:700 12px system-ui;padding:6px 8px;border-radius:8px;border:1px solid #fff5;color:#fff;background:'+(crew.order===o?'#d8324a':'#000a');b.onclick=()=>{crew.set(o);say('"'+l+'!"',1);crewOn()};bar.append(b)}};
function callCrew(){const s=S();if(crew.members.length){for(const m of crew.members)release(m.g);crew.clear();crewOn();return say('Crew went home.')}const names=(s.contacts||[]).slice(0,3);if(!names.length)return say('No numbers to call yet.');const h=G.hero.position;names.forEach((name,i)=>{const n=reserve(name,'crew',h.x+i-1,h.z+2);if(n)crew.add({name:n.name,g:n.g})});crew.set('follow');crewOn();say(names.join(', ')+' pulled up.')}
/* five story missions */
const M=[
 {name:'Welcome Home',intro:['Four years gone. The block kept moving.','Your people stayed in the projects.','Go see your door.'],to:()=>PLACES.home.door,done:()=>near(PLACES.home.door,6),pay:50},
 {name:'Run That Money',intro:['Rent does not wait.','Put $150 cash in your pocket. How you get it is on you.'],done:()=>S().cash>=150,pay:80},
 {name:'The Front',intro:['Big Ru watched you come up.','Sell what you are holding: move three bags.'],start:()=>{const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};h.bags+=4;S().phone=true;S().m3=h.bags},done:()=>(S().hustle?.bags??9)<=S().m3-3,pay:150},
 {name:'Ice Box',intro:['Diamonds under glass, one tired guard.','In and out of Ice Box Jewelers.'],to:()=>DOORS[0],done:()=>S().did?.jewels&&!inside,pay:300},
 {name:'First City',intro:['One vault. One code. No second try.','Rob First City Bank, then lose every star.'],to:()=>DOORS[1],done:()=>S().did?.bank&&!inside&&!G.wanted,pay:1500}];
const near=(p,r)=>Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z)<r;
let live=-1,selected=-1,storySave=null;
const GOAL=['Goal: walk to your door at home.','Goal: get $150 cash in your pocket.','Goal: sell three bags.','Goal: rob Ice Box Jewelers and get out.','Goal: rob First City Bank, then lose the police.'];
const TALK=[
 [['Tay','Cuz! Four years. Look at you.'],['Mael','What I miss?'],['Tay','Mama kept your room. She won’t say it, but she been waiting.'],['Tay','Go see her before you see anybody else. I’ll holler after.']],
 [['Tay','Mama ain’t gon’ tell you, but rent is due Friday.'],['Mael','How much I need?'],['Tay','Hundred fifty in your pocket. Carry crates at the court, run a favor, whatever.'],['Mael','Say less.']],
 [['Tay','You paid rent with crate money. Big Ru noticed you don’t quit.'],['Mael','What he want?'],['Tay','Three bags moved. He fronting them. Watch who you talk to, some of them call it in.'],['Mael','And if one does?'],['Tay','Then you run.']],
 [['Tay','Ru counting you in now. That means a real one.'],['Tay','Ice Box Jewelers. One guard, glass cases.'],['Mael','He got kids?'],['Tay','He does. So nobody gets hurt that don’t have to. In and out.']],
 [['Tay','After Ice Box they looking for new faces. So this is the last one.'],['Tay','First City. The code is on the manager’s desk. Cut the alarm, lock the door.'],['Mael','And after?'],['Tay','Lose every star before you come home. Don’t bring that to Mama’s door.']]];
const DIALOG=['Mama: You came home. Do not make me lose you twice.','Landlord: Friday. Not Saturday.','Big Ru: Move it quiet and you eat with us.','Tay: One guard. He got kids. Think about that.','Tay: After this, the whole city knows your face.'];
function destination(n){return M[n]?.to?.()||PLACES.home.door}
function markStory(n){if(!M[n]||live>=0)return;selected=n;S().storySelected=n;const m=M[n],p=destination(n);G.manual=true;G.objective={text:'Meet your contact · '+m.name,x:p.x,z:p.z,at:n===0?'home':undefined};G.nav?.set(p.x,p.z,'Mission');say('Go to the mission marker to start.',3)}
function beginStory(n){if(n!==selected||!M[n]||!near(destination(n),7)||G.car||G.ride)return;G.captureCheckpoint?.(M[n].name);const m=M[n];selected=-1;S().storySelected=-1;live=n;S().storyLive=n;if(n>=3&&S().did)S().did[n===3?'jewels':'bank']=false;m.start?.();if(G.talkScene)G.talkScene(TALK[n],()=>say(GOAL[n],6));else say(GOAL[n],6);save()}
function playStory(n){markStory(n)}
function retryStory(){return G.restoreCheckpoint?.()||false}
function missions(){const n=S().mission||0;panel('🎬 Missions & crew',n>=5?'All five done. The city knows your name.':`Mission ${n+1}/5: ${M[n].name}`,[...(n<5&&live!==n?[['Play mission',()=>playStory(n)]]:[]),['📞 Call / dismiss crew',callCrew]])}
const btn=document.createElement('button');btn.textContent='🎬';btn.style.cssText='position:fixed;right:176px;top:10px;width:44px;height:40px;border-radius:10px;border:1px solid #fc6;background:#0b1424cc;font-size:18px;z-index:6';btn.onclick=()=>(G.missionMenu||missions)();btn.hidden=true;document.body.append(btn);
G.hooks.push((dt,t)=>{btn.hidden=true;if(!G.playing)return;const h=G.hero.position;
 if(storySave!==S()){storySave=S();live=S().storyLive??-1;selected=S().storySelected??-1}crew.update(dt,t);G.storyAction=selected>=0&&near(destination(selected),7)&&!G.car&&!G.ride?{label:'Start '+M[selected].name,run:()=>beginStory(selected)}:null;
 if(live>=0&&M[live].done()){const m=M[live];S().cash+=m.pay;S().mission=live+1;S().rep+=2;live=-1;S().storyLive=-1;G.clearCheckpoint?.();G.manual=false;S().way=null;if(G.missionDone)G.missionDone(m.name,m.pay,2,['Your block knows you are back.','Rent is paid. The landlord nods.','Big Ru counts you in.','Jewelers hire a second guard now.','Police will know your face.'][S().mission-1]);save()}
 const beat=Math.floor(t*3);if(inside==='club'||inside==='lounge'){tiles.forEach((m,i)=>m.material=hues[(i+beat)%4]);dancers.forEach((g,i)=>{const s=Math.sin(t*5+i*2);g.arms[0].rotation.x=-2+s;g.arms[1].rotation.x=-2-s;g.rotation.y=s});if(dance>0){dance-=dt;G.hero.rotation.y=t*5;G.hero.arms[0].rotation.x=G.hero.arms[1].rotation.x=-2.5+Math.sin(t*9)}}
 if(h.x<850){if(inside){inside=null;if(job){for(const g of job.guards)release(g.g);job=null}}for(const d of DOORS)if(!G.car&&near(d,4))G.action={label:'Enter',run:()=>enter(d)};return}
 if(!inside){if(Object.values(H).some(r=>Math.abs(h.x-r.x)<(r.w||8)))h.set(PLACES.home.door.x,0,PLACES.home.door.z);return}
 G.action=null;const s=spots().find(s=>Math.hypot(s.x-h.x,s.z-h.z)<2.2);if(s)G.action={label:s.label,run:s.run};else if(h.z>7.3)G.action={label:'Exit',run:leaveRoom};
 if(!job)return;
 const ammo=S().ammo||0;if(job.ammo!=null&&ammo===job.ammo-1){const f=G.hero.rotation.y,g=job.guards.find(g=>{const dx=g.g.position.x-h.x,dz=g.g.position.z-h.z,d=Math.hypot(dx,dz)||1;return !g.down&&(dx*Math.sin(f)+dz*Math.cos(f))/d>.9});if(g)hitGuard(g,50)}job.ammo=ammo;
 for(const g of job.guards){if(g.down)continue;const p=g.g.position,dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;if(!job.hot&&d<2.5)start();if(!job.hot)continue;g.g.rotation.y=Math.atan2(dx,dz);if(d>5){move(p,dx/d*3*dt,dz/d*3*dt);walk(g.g,true,t)}g.g.arms[1].rotation.x=-1.5;if((g.cool-=dt)<=0){g.cool=1.4;if(Math.random()<.4){S().hp=(S().hp??100)-7;say('Guard is shooting!',.6);if(S().hp<=0){leaveRoom();G.hospital?.('Shot by security.')}}}}
 if(!job)return;
 if(job.hot&&!job.off&&job.alarm>0){job.alarm-=dt;say(`Alarm in ${Math.ceil(job.alarm)}s`,.3);if(job.alarm<=0){job.door=job.locked?15:5;say('Alarm! Police are on the way.',3)}}
 else if(job.door>0){job.door-=dt;say(job.locked?`They are busting the door… ${Math.ceil(job.door)}s`:`Police arriving… ${Math.ceil(job.door)}s`,.3);if(job.door<=0){leaveRoom();G.crime?.(1,'Police breached!')}}});
G.jobs={get guards(){return job?.guards||[]},story:{list:M,play:playStory,mark:markStory,retry:retryStory,begin:beginStory,get selected(){return selected},get live(){return live}},enter:id=>enter(DOORS.find(d=>d.id===id)),crew,callCrew,missions};
