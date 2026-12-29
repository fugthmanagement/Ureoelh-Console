// Cars and motorcycles you can take, police, wanted stars, busted -> County, and the chop shop.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel,save} from './city3d.js?v=18';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],unit=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.42,.42,.3,10);
const mesh=(p,geo,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.5}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const KINDS=[{name:'Sedan',price:60,max:22},{name:'Lowrider',price:90,max:21},{name:'Sports car',price:160,max:32,auto:true},{name:'Motorcycle',price:70,max:30,bike:true}];
function build(k,color){const g=new T.Group();if(k.bike){mesh(g,unit,color,0,.8,0,.35,.4,1.5);for(const z of [-.8,.8])mesh(g,wheel,'#111',0,.42,z).rotation.z=Math.PI/2;mesh(g,unit,'#bbb',0,1.15,.6,.9,.08,.08)}
 else{const low=k.name!=='Sedan'?-.12:0;mesh(g,unit,color,0,.8+low,0,2,.7,4.2);mesh(g,unit,'#1a2233',0,1.38+low,-.3,1.8,.55,2);for(const x of [-.95,.95])for(const z of [-1.35,1.35])mesh(g,wheel,'#111',x,.42,z).rotation.z=Math.PI/2;for(const x of [-.65,.65]){mesh(g,unit,'#fff6c0',x,.85+low,2.12,.45,.2,.05);mesh(g,unit,'#ff2a3c',x,.85+low,-2.12,.45,.2,.05)}}
 G.scene.add(g);return g}
function seated(shirt){const p=person(shirt);p.legs[0].rotation.x=p.legs[1].rotation.x=-1.4;p.arms[0].rotation.x=p.arms[1].rotation.x=-1.1;return p}
export const cars=Array.from({length:22},(_,i)=>{const taxi=i%8===0,kind=KINDS[i%7===3?2:i%4===1?3:i%5===2?1:0],g=build(kind,taxi?'#e4bd35':pick(['#c4323f','#2f6fd0','#e0b030','#1f9b8b','#7a3fa0','#d8d8e0','#222831'])),vertical=i%2===0,dir=i%4<2?1:-1,road=(i%7-4)*44+22+dir*3,p=rnd(-150,150);if(taxi){mesh(g,unit,'#fff2b2',0,1.82,0,.8,.16,.55);mesh(g,unit,'#111',0,1.94,0,.34,.08,.3)}
 const c={g,kind,kindIndex:KINDS.indexOf(kind),vertical,dir,road,baseRoad:road,p,speed:rnd(9,15),v:0,hp:100,driver:null,hot:false,taxi,parked:i>=18};
 if(!c.parked){c.driver=seated(pick(['#ffad72','#76d9ff','#74d6a0','#e8e8f0']));g.add(c.driver);c.driver.position.set(kind.bike?0:-.4,kind.bike?.25:-.7,0)}
 place(c);return c});
function place(c){c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road);c.g.rotation.y=c.vertical?(c.dir>0?0:Math.PI):c.dir*Math.PI/2}
/* traffic lights: a post at every crossing, shared lamp colours */
const lampA=new T.MeshBasicMaterial({color:'#2bff6a'}),lampB=new T.MeshBasicMaterial({color:'#ff2a3c'});
for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){const x=i*44+22+7,z=j*44+22+7;mesh(G.scene,unit,'#222831',x,2,z,.18,4,.18);for(const [m,dx] of [[lampA,0],[lampB,.34]]){const l=new T.Mesh(unit,m);l.position.set(x+dx,4.1,z);l.scale.set(.28,.28,.28);G.scene.add(l)}}
/* ---------- police ---------- */
export const cops=Array.from({length:9},()=>{const g=build(KINDS[0],'#101418');mesh(g,unit,'#e8ecf4',0,.82,0,2.03,.4,1.6);const l=mesh(g,unit,'#ff2a3c',0,1.75,-.3,1.2,.18,.4);g.visible=false;return {g,light:l,out:false,responding:false}});
let heatT=0,caught=0,flee=[];
const rc=document.createElement('canvas');rc.width=rc.height=80;rc.style.cssText='position:fixed;right:12px;top:150px;width:54px;height:54px;pointer-events:none';document.body.append(rc);const rg=rc.getContext('2d');
function ring(stars,c){rg.clearRect(0,0,80,80);rc.hidden=!stars;if(!stars)return;const fill=Math.max(c,(G.wanted||0)/6),col=G.isViolent?.()?'#ff2a3c':fill<.34?'#ffd23c':'#ff8a2a';rg.lineWidth=10;rg.strokeStyle='#0008';rg.beginPath();rg.arc(40,40,32,0,7);rg.stroke();rg.strokeStyle=col;rg.beginPath();rg.arc(40,40,32,-1.57,-1.57+(G.wanted/6)*6.283);rg.stroke();rg.fillStyle=col;rg.globalAlpha=.85;rg.beginPath();rg.moveTo(40,40);rg.arc(40,40,25,-1.57,-1.57+c*6.283);rg.fill();rg.globalAlpha=1}
// line of sight: walls block bullets and eyes
G.los=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/1.2);for(let i=1;i<n;i++)if(G.blocked(a.x+dx*i/n,a.z+dz*i/n,.1))return false;return true};
G.crime=(stars,why,violent=false,at=(G.car?.g||G.ride?.g||G.hero).position)=>{G.wanted=Math.min(3,Math.max(G.wanted||0,Math.ceil(stars)));G.s.heat++;heatT=0;if(violent)G.deadlyForceUntil=Date.now()+12000;G.zone={x:at.x,z:at.z,r:34+G.wanted*11};if(why)say(why+' Police are looking for you.')};
// Deadly force is a behavior flag, never a wanted-star threshold. Minor crimes alone cannot authorize gunfire.
G.deadlyForceUntil=0;
G.isViolent=()=>Date.now()<(G.deadlyForceUntil||0);G.lethal=()=>G.isViolent()&&!!G.aiming&&!(G.joy&&Math.hypot(G.joy.x||0,G.joy.y||0)>.25)&&!G.keys?.w&&!G.keys?.a&&!G.keys?.s&&!G.keys?.d&&!G.keys?.shift;
G.busted=(why='BUSTED.')=>{if(G.ride)leaveRide();leave(true);G.wanted=0;caught=0;const lost=Math.ceil(G.s.cash*.3);G.s.cash-=lost;G.s.hp=100;G.s.weapon='Fists';G.s.owned=['Fists'];G.s.ammo=0;G.hero.position.set(PLACES.prison.door.x,0,PLACES.prison.door.z+2);say(`${why} Back outside County, $${lost} lighter. The mission is still on.`,7);save();G.cutscene?.([why+' Booked and processed.',`They kept $${lost} and your weapons.`,'Released. Again.'],PLACES.prison.door.x,PLACES.prison.door.z)};
G.hospital=why=>{if(G.ride)leaveRide();leave(true);G.wanted=0;caught=0;const bill=Math.min(G.s.cash,25);G.s.cash-=bill;G.s.hp=100;const d=PLACES.hospital.door;G.hero.position.set(d.x,0,d.z+12);save();G.cutscene?.([why,`Doctors patched you up. Bill: $${bill}.`,'Back on your feet.'],d.x,d.z+10)};
/* ---------- getting in and out ---------- */
const drive=document.getElementById('drive'),stick=document.getElementById('stick'),run=document.getElementById('run'),act=document.getElementById('act');
const exitBtn=document.createElement('button');exitBtn.id='exitBtn';exitBtn.textContent='Get out';exitBtn.hidden=true;document.getElementById('acts').prepend(exitBtn);
for(const b of drive.children){const k=b.dataset.k;b.onpointerdown=()=>G.keys[k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>G.keys[k]=0}
let gas=0,brake=0;const hold=(el,set)=>{el.addEventListener('pointerdown',()=>set(1));for(const e of ['pointerup','pointerleave','pointercancel'])el.addEventListener(e,()=>set(0))};hold(act,v=>gas=v);hold(run,v=>brake=v);
let oldRun='';
function ui(on){drive.hidden=!on;stick.hidden=on;exitBtn.hidden=!on;if(on){oldRun=run.textContent;run.textContent='Brake';act.textContent='Gas'}else run.textContent=oldRun||'Run';gas=brake=0;G.keys.a=G.keys.d=0}
export function spawnCar(i,color,x,z){const kind=KINDS[i]||KINDS[0],g=build(kind,color);g.position.set(x,0,z);const c={g,kind,kindIndex:i,vertical:true,dir:1,road:x,p:z,speed:0,v:0,hp:100,driver:null,hot:false,parked:true};cars.push(c);return c}
export function enter(c){if(c.driver){const d=c.driver;c.g.remove(d);G.scene.add(d);d.position.copy(c.g.position);d.position.x+=2;d.legs[0].rotation.x=d.legs[1].rotation.x=0;d.arms[0].rotation.x=d.arms[1].rotation.x=0;flee.push({g:d,t:6});c.driver=null;c.hot=true;G.everyone?.register?.();say(pick(['Driver: HEY! That is my ride!','Driver: Somebody call the police!','Driver: You picked the wrong one!']));G.crime(1,'Carjacking.',false,c.g.position)}
 else if(!c.mine){c.hot=true;G.crime(1,'Vehicle taken.',false,c.g.position)}
 c.mine=true;c.v=0;G.resetMovement?.();G.car=c;G.hero.visible=true;c.g.add(G.hero);G.hero.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0);G.hero.rotation.set(0,0,0);G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=-1.4;ui(true)}
export function leave(quiet){const c=G.car;if(!c)return;G.rideApp?.stop(c);c.g.rotation.x=c.g.rotation.z=0;c.vh=undefined;c.st=0;G.car=null;G.scene.add(G.hero);const a=c.g.rotation.y,x=c.g.position.x,z=c.g.position.z;G.hero.position.set(x,0,z);for(const s of [2.2,-2.2]){const nx=x+Math.cos(a)*s,nz=z-Math.sin(a)*s;if(!G.blocked(nx,nz)){G.hero.position.set(nx,0,nz);break}}G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=0;ui(false)}
exitBtn.onclick=()=>G.ride?G.leaveRide?.():leave();
function sell(c){if(G.wanted>0)return say('Chop shop: You are too hot. Lose the police first.');const value=Math.round(c.kind.price*(c.hp/100)*(c.hot?.6:1));
 panel('Chop Shop',`${c.kind.name}, ${Math.round(c.hp)}% condition${c.hot?', reported stolen (pays less)':''}.`,[['📝 Register to me — $20',()=>G.register?.(c)],[`Sell for $${value}`,()=>{if(c.reg!=null)return say('That one is registered to you. It is not for sale.');leave();G.s.cash+=value;c.mine=c.hot=false;c.hp=100;c.parked=true;c.g.position.set(rnd(-150,150),0,(Math.random()<.5?-1:1)*(44*(1+Math.random()*2|0))+19);say('Sold: +$'+value)}]])}
let chopAsked=false,lastRideOffer=null;
function leaveRide(){const c=G.ride;if(!c)return;G.rideApp?.stop(c);G.ride=null;c.parked=true;G.scene.add(G.hero);const a=c.g.rotation.y;G.hero.position.set(c.g.position.x,0,c.g.position.z);for(const d of [2.4,-2.4,3.8,-3.8]){const x=c.g.position.x+Math.cos(a)*d,z=c.g.position.z-Math.sin(a)*d;if(!G.blocked(x,z)){G.hero.position.set(x,0,z);break}}G.hero.visible=true;G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=0;ui(false);say('Ride ended. Thanks for the lift.',2);save()}
G.leaveRide=leaveRide;
export function ensureDriver(c){if(!c.driver){c.driver=seated('#76d9ff');c.g.add(c.driver);c.driver.position.set(c.kind.bike?0:-.4,c.kind.bike?.25:-.7,0)}return c.driver}
export function boardRide(c){ensureDriver(c);G.resetMovement?.();G.ride=c;G.car=null;c.v=0;G.joy.x=G.joy.y=0;for(const k of ['a','d','w','s',' '])G.keys[k]=0;G.scene.remove(G.hero);c.g.add(G.hero);G.hero.position.set(c.kind.bike?0:.48,c.kind.bike?.45:-.7,-.3);G.hero.rotation.set(0,0,0);G.hero.visible=true;G.hero.legs[0].rotation.x=G.hero.legs[1].rotation.x=-1.4;ui(false);stick.hidden=true;exitBtn.hidden=false}

function requestRide(c){const taxi=!!c.taxi,fee=taxi?15:0;panel(taxi?'Taxi service':'Ask for a ride',taxi?'Need a lift? A local taxi will take you across town for $15.':'Ask the driver if they can give you a lift.',[['Ask for a ride'+(fee?' — $15':''),()=>{if(G.s.cash<fee)return say('You need $15 for the taxi.');if(!taxi&&Math.random()>.38)return say(pick(['Nah, I do not know you like that.','Sorry, I am already late.','Not today, boss.']),3);if(taxi&&Math.random()>.92)return say('Taxi is off duty. Try another one.');G.s.cash-=fee;boardRide(c);if(G.s.way)G.rideApp?.destination(c,G.s.way);else G.rideApp?.cruise(c);G.ridePanel?.();say(taxi?'Taxi driver: Where to?':'Driver: Hop in.',3);save()}],['Never mind',()=>{}]])}

G.hooks.push((dt,t)=>{const h=G.ride?G.ride.g.position:G.hero.position,me=G.car?G.car.g.position:h;
 // traffic
 const phase=(t/9|0)%2;lampA.color.set(phase?'#ff2a3c':'#2bff6a');lampB.color.set(phase?'#2bff6a':'#ff2a3c');
 for(const c of cars){if(c===G.car||c===G.ride||G.rideApp?.trip?.c===c||c.parked||c.driverDisabled||!c.driver)continue;const x=c.g.position.x,z=c.g.position.z,ahead=c.vertical?(me.z-z)*c.dir:(me.x-x)*c.dir,side=c.vertical?Math.abs(me.x-x):Math.abs(me.z-z);const fx=Math.sin(c.g.rotation.y),fz=Math.cos(c.g.rotation.y),jam=[...cars,...cops].some(o=>{if(o===c||!o.g.visible)return false;const dx=o.g.position.x-x,dz=o.g.position.z-z,f=dx*fx+dz*fz;return f>0&&f<7&&Math.abs(dx*fz-dz*fx)<2.4});c.stuck=jam?(c.stuck||0)+dt:0;if(c.stuck>2.2&&!c.laneShift){c.laneShift=(Math.random()<.5?-1:1)*2.6;c.road=(c.baseRoad??=c.road)+c.laneShift}else if(!jam&&c.laneShift&&c.stuck>0.8){c.road=c.baseRoad;c.laneShift=0}
  const inWay=side<2.2&&ahead>0&&ahead<9;c.wait=inWay?(c.wait||0)+dt:0;if(c.wait>2.5&&c.wait-dt<=2.5&&Math.hypot(me.x-x,me.z-z)<12)say('🚗 HONK! HONK! "Move!"',1.6);if(c.wait>5)c.swerve=2.5;c.swerve=Math.max(0,(c.swerve||0)-dt);
  const next=((c.p*c.dir-22)%44+44)%44,red=(c.vertical?phase===1:phase===0)&&next>35&&next<39;const goal=((inWay&&!c.swerve)||(jam&&c.stuck<=5)||red)?0:c.speed*(G.stopAt&&c.g.position.distanceTo({x:G.stopAt.x,y:0,z:G.stopAt.z})<25?.3:1);c.roll=(c.roll??goal)+(goal-(c.roll??goal))*Math.min(1,dt*(goal?1.5:6));c.p+=c.roll*c.dir*dt;if(c.p*c.dir>160)c.p=-160*c.dir;place(c);if(c.swerve){const k=Math.sin(Math.min(1,c.swerve/2.5)*Math.PI)*3.2*c.dir;if(c.vertical)c.g.position.x-=k;else c.g.position.z+=k}}
 for(const f of flee){f.t-=dt;move(f.g.position,6*dt,3*dt);f.g.rotation.y=1.1;walk(f.g,true,t);if(f.t<0)G.scene.remove(f.g)}flee=flee.filter(f=>f.t>0);
 const c=G.car;
 if(c&&G.rideApp?.trip?.c!==c){const k=G.keys,throttle=(gas||k.w||k[' '])?1:(brake||k.s)?-1:0,steer=(k.a?1:0)-(k.d?1:0);c.v+=throttle*(throttle<0&&c.v>0?17:c.kind.bike?11:8)*dt;c.v*=1-dt*(throttle?.22:.55);c.v=Math.max(-8,Math.min(c.kind.max,c.v));c.st=(c.st||0)+(steer-(c.st||0))*Math.min(1,dt*(c.kind.bike?7:3.5));c.g.rotation.order='YXZ';c.g.rotation.y+=c.st*dt*(c.kind.bike?2.3:1.65)*Math.max(-1,Math.min(1,c.v/7))*(1-Math.min(.45,Math.abs(c.v)/70));
  /* weight: the body leans out of turns and dips when braking; the car keeps sliding the way it was going */
  c.lean=(c.lean||0)+((c.kind.bike?.012:-.0042)*c.st*c.v-(c.lean||0))*Math.min(1,dt*4);c.pitch=(c.pitch||0)+((c.v>1?-throttle*(throttle<0?-.04:.022):0)-(c.pitch||0))*Math.min(1,dt*5);c.g.rotation.z=c.lean;c.g.rotation.x=c.pitch;
  const a=c.g.rotation.y,p=c.g.position,bx=p.x,bz=p.z;if(c.vh===undefined||Math.abs(c.v)<3)c.vh=a;c.vh+=Math.atan2(Math.sin(a-c.vh),Math.cos(a-c.vh))*Math.min(1,dt*(c.kind.bike?9:4.2));move(p,Math.sin(c.vh)*c.v*dt,Math.cos(c.vh)*c.v*dt);if(Math.hypot(p.x-bx,p.z-bz)<Math.abs(c.v)*dt*.6){if(Math.abs(c.v)>10){c.hp=Math.max(20,c.hp-Math.abs(c.v)*.6);say('Crash!',1.5)}c.v*=.3}
  for(const o of [...cars,...cops]){if(o===c||!o.g.visible)continue;const q=o.g.position,dx=p.x-q.x,dz=p.z-q.z,gap=Math.hypot(dx,dz);if(gap<3.4&&gap>0){move(p,dx/gap*(3.4-gap),dz/gap*(3.4-gap));if(Math.abs(c.v)>8){c.hp=Math.max(20,c.hp-6);say('You hit a car!',1.2)}c.v*=-.25}}
  c.g.rotation.z=c.kind.bike?-steer*Math.min(.35,c.v/60):0;
  for(const n of G.people||[])if(!n.down&&Math.abs(c.v)>6&&n.g.position.distanceTo(p)<2){G.hurt(n,100,true);c.v*=.7}
  G.action={label:'Gas',run(){}};
  const d=PLACES.chop.door,inShop=Math.hypot(p.x-d.x,p.z-d.z)<9&&Math.abs(c.v)<3;if(inShop&&!chopAsked)sell(c);chopAsked=inShop}
 else if(!c&&!G.ride){let best=null,bd=3.6;for(const v of cars){if(v.dead||!v.g.visible)continue;const q=v.g.position.distanceTo(h);if(q<bd){bd=q;best=v}}if(best){G.action=best.driver&&!best.driverDisabled?{label:best.taxi?'Taxi':'Ride',run:()=>requestRide(best)}:{label:'Drive',run:()=>enter(best)};if(lastRideOffer!==best){lastRideOffer=best;say(best.taxi?'🚕 Taxi nearby · tap TAXI to request a ride.':'🚗 Driver nearby · tap RIDE to ask for a lift.',2.2)}}else lastRideOffer=null}
 // Persistent cruisers: dispatch assigns existing route units, never creates units at the player.
 const stars=Math.ceil(G.wanted||0);let seen=false;
 cops.forEach((k,i)=>{
   const p=k.g.position,route=k.route??=[{x:-110+i%3*88,z:-110+Math.floor(i/3)*88},{x:-66+i%3*88,z:-110+Math.floor(i/3)*88},{x:-66+i%3*88,z:-66+Math.floor(i/3)*88},{x:-110+i%3*88,z:-66+Math.floor(i/3)*88}];
   if(!k.init){p.set(route[0].x,0,route[0].z);k.init=true;k.g.visible=true;k.routeIndex=1}
   k.responding=!!G.dispatch?.assigned?.has(k)&&!!G.zone;
   const known=k.responding&&G.dispatch?.identified;
   const visible=known&&p.distanceTo(me)<30&&G.los(p,me);
   if(visible){seen=true;G.zone={x:me.x,z:me.z,r:34+stars*11}}
   const snap=v=>Math.max(-3,Math.min(3,Math.round((v-22)/44)))*44+22;
   const goal=k.responding?{x:snap(G.zone.x),z:snap(G.zone.z)}:route[k.routeIndex];
   const key=goal.x+','+goal.z;
   if(k.routeGoal!==key){k.routeGoal=key;const x=snap(p.x),z=snap(p.z);k.path=Math.abs(p.x-x)<Math.abs(p.z-z)?[{x,z:p.z},{x,z},{x:goal.x,z},{x:goal.x,z:goal.z}]:[{x:p.x,z},{x,z},{x,z:goal.z},{x:goal.x,z:goal.z}];}
   while(k.path.length>1&&Math.hypot(k.path[0].x-p.x,k.path[0].z-p.z)<1.5)k.path.shift();
   const aim=k.path[0]||goal,dx=aim.x-p.x,dz=aim.z-p.z,d=Math.hypot(dx,dz),stop=1.1;
   if(d>stop){const speed=Math.min(d-stop,(k.responding?12:7)*dt);move(p,dx/d*speed,dz/d*speed);k.g.rotation.y=Math.atan2(dx,dz)}
   else if(!k.responding)k.routeIndex=(k.routeIndex+1)%route.length;
   k.light.visible=k.responding;
   if(!k.responding)k.out=false;
 });
 if(stars){heatT+=dt; if(G.held&&G.dispatch?.identified&&(!G.car||Math.abs(G.car.v)<2))caught+=dt*.3;else caught=Math.max(0,caught-dt*.5);G.held=false;if(caught>=1)G.busted();
 const z=G.zone;if(z){if(seen)heatT=0;if(heatT>22){G.wanted=0;G.zone=null;say('Search ended.')}}}
 else{caught=0;if(!G.dispatch?.assigned?.size)G.zone=null}
 ring(stars,caught);
 G.blips=cops.filter(k=>k.g.visible).map(k=>({x:k.g.position.x,z:k.g.position.z,c:'#2f6fff'}))});
G.cars=cars;
