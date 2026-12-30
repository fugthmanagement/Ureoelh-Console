// Manhattan-style skyline, ATMs set into buildings, the military tank and random street encounters.
import * as T from './vendor/three.module.js';
import {G,say,panel,save} from './city3d.js?v=312';
import {spawnCar} from './city-cars.js?v=312';
const unit=new T.BoxGeometry(1,1,1),rnd=(a,b)=>a+Math.random()*(b-a);
/* Real district meshes are the only skyline. The old procedural tower extensions
   and circular scatter were laid out for the pre-expansion map; they now overlap
   homes, parks and active traffic corridors, so never add them. */
/* ATMs sit in the wall of the closest building */
for(const a of G.atms||[]){let best=null,bd=1e9;for(const m of G.towers){const hw=m.scale.x/2+.08,hd=m.scale.z/2+.08,{x,z}=m.position;for(const [px,pz,nx,nz] of [[x+hw,z,1,0],[x-hw,z,-1,0],[x,z+hd,0,1],[x,z-hd,0,-1]]){const d=Math.hypot(px-a.x,pz-a.z);if(d<bd&&!G.blocked(px+nx*1.2,pz+nz*1.2,.3)){bd=d;best={px,pz,nx,nz}}}}
 if(best&&a.g){a.g.position.set(best.px-best.nx*.25,0,best.pz-best.nz*.25);a.g.rotation.y=Math.atan2(best.nx,best.nz);a.x=best.px+best.nx;a.z=best.pz+best.nz}}
/* at six stars the army brings a tank, and you can take it */
let tank=null,reload=0;const fire=document.createElement('button');fire.id='cannonBtn';fire.textContent='Cannon';fire.hidden=true;document.getElementById('acts').append(fire);
function makeTank(x,z){const c=spawnCar(0,'#4d5a32',x,z);c.g.clear();const mat=new T.MeshStandardMaterial({color:'#4d5a32',roughness:.8}),dark=new T.MeshStandardMaterial({color:'#171a12'}),add=(m,px,py,pz,sx,sy,sz)=>{const q=new T.Mesh(unit,m);q.position.set(px,py,pz);q.scale.set(sx,sy,sz);c.g.add(q)};add(mat,0,1,0,3.2,.9,5.4);add(mat,0,1.8,-.4,2.2,.8,2.4);add(mat,0,1.9,2.2,.3,.3,3.6);for(const s of [-1.6,1.6])add(dark,s,.5,0,.6,.9,5.6);c.kind={name:'Tank',price:0,max:14};c.tank=true;c.hp=100;return c}
fire.onpointerdown=e=>{e.preventDefault();const c=G.car;if(!c?.tank||reload>0)return;reload=1.4;const a=c.g.rotation.y,p=c.g.position,fx=Math.sin(a),fz=Math.cos(a);
 let hit=null,bd=60;for(const v of [...G.cars,...(G.police?.squad||[]).map(q=>({g:q.g,q}))]){if(v===c||v.dead)continue;const dx=v.g.position.x-p.x,dz=v.g.position.z-p.z,f=dx*fx+dz*fz;if(f>3&&f<bd&&Math.abs(dx*fz-dz*fx)<3.5){bd=f;hit=v}}
 if(hit?.q){hit.q.hp=0;hit.q.down=10;hit.g.rotation.x=-1.5}else if(hit)G.explode?.(hit);say('BOOM!',.8);G.crime?.(1,'Cannon fire.')};
/* random street encounters */
let next=35;
function encounter(n){const name=n.name||'A stranger',pay=Math.round(rnd(20,70));
 const scenes=[
  [`${name}: "I got a lick. Quick in, quick out. You in?"`,[["I'm in",()=>{const p=G.places?.store?.door;if(p)G.side?.lick(name,p,pay*2,'Hustler','Corner Store');else say('They could not arrange a pickup. Try another contact.',3)}],['Pass',()=>say(`${name}: "Your loss."`)]]],
  [`${name}: "Hey, can you spare $10? I'll remember it."`,[['Give $10',()=>{if(G.s.cash<10)return say('You do not have it.');G.s.cash-=10;G.s.rep=(G.s.rep||0)+1;say(`${name}: "Real one." (+respect)`)}],['Rob them',()=>{G.s.cash+=pay;G.hurt?.(n,30);G.crime?.(1,'Robbery.');say(`You took $${pay}.`)}]]],
  [`${name}: "You got a problem? You keep looking."`,[['Squabble up',()=>{n.angry=true;n.brave=true}],['"We good."',()=>say(`${name}: "Aight then."`)]]],
  [`${name}: "Somebody snatched my bag. I'll pay if you walk me to the corner."`,[['Sure',()=>{const h=G.hero.position,candidates=[G.places?.court?.door,G.places?.store?.door,G.places?.diner?.door].filter(p=>p&&!G.blocked(p.x,p.z,.7)&&Math.hypot(p.x-h.x,p.z-h.z)>14).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z));const p=candidates[0];if(p)G.side?.offer({type:'favor',from:name,title:'Neighborhood favor',text:'Meet me by the marked corner, then check in for your payment.',x:p.x,z:p.z,pay,left:300});else say('They will find their own way.',3)}],['Not my problem',()=>say(`${name} shakes their head.`)]]]];
 const [line,choices]=scenes[Math.random()*scenes.length|0];panel('Street encounter',line,choices)}
G.hooks.push(dt=>{reload-=dt;const stars=Math.ceil(G.wanted||0),me=(G.car?.g||G.ride?.g||G.hero).position;
 if(stars>=6&&(!tank||tank.dead||(tank!==G.car&&tank.g.position.distanceTo(me)>120))){tank??=makeTank(0,0);tank.dead=0;tank.hp=100;tank.g.position.set(Math.round((me.x-22)/44)*44+22,0,me.z+24);say('A tank rolls up.',3)}
 fire.hidden=!G.car?.tank;
 if((next-=dt)<=0){next=rnd(50,90);if(!G.car&&!G.ride&&!stars&&!G.cine&&!G.phoneOpen&&!G.wheelOpen&&!G.doorBusy&&!G.minigameActive&&!G.s.dayShift&&!G.journal?.active&&!G.contracts?.active&&!(G.jobs?.story?.live>=0)&&!(G.jobs?.story?.selected>=0)&&!(G.side?.list()||[]).some(h=>h.status==='on')&&!G.action&&document.getElementById('panel').hidden){const n=(G.people||[]).find(n=>!n.down&&!n.angry&&n.g.position.distanceTo(G.hero.position)<6);if(n)encounter(n);else next=8}}});
G.metro={encounter,makeTank};

// The expanded districts are not scenery: local residents offer work at real registered addresses.
// A job is a normal tracked favor with a physical check-in and one settlement via the side-job ledger.
const localJobs=[
 {re:/market|grocery|grocer/i,title:'Community supply run',line:'Collect the community parcel at',pay:32},
 {re:/clinic|pharmacy/i,title:'Health office delivery',line:'Check in at the reception for a delivery receipt at',pay:45},
 {re:/repair|auto|hardware/i,title:'Parts desk runner',line:'Confirm a parts delivery at',pay:40},
 {re:/cafe|restaurant|deli|coffee/i,title:'Lunch break cover',line:'Check in with the shift manager at',pay:36},
 {re:/gallery|book|clothing/i,title:'Small business errand',line:'Confirm an order with the local merchant at',pay:38},
 {re:/park|plaza|beach/i,title:'Neighborhood event check-in',line:'Meet the volunteer coordinator at',pay:30}
];
function districtDestinations(){const p=(G.car?.g||G.ride?.g||G.hero).position;if(p.x>500)return[];return (G.addressBook||[]).filter(a=>(a.kind==='store'||a.kind==='park'||a.kind==='plaza'||a.kind==='beach')&&!G.isWater?.(a.x,a.z)&&Math.hypot(a.x-p.x,a.z-p.z)>22&&Math.hypot(a.x-p.x,a.z-p.z)<170).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,14)}
function offerDistrict(a){if(!a||!G.playing||G.car||G.ride)return;if(G.side?.list().some(h=>h.type==='favor'&&h.districtBusiness===a.id))return say('That local job is already on your list.');const p=G.hero.position,actors=(G.people||[]).filter(n=>Number.isInteger(n.rid)&&!n.cop&&!n.down&&!n.angry&&n.g.parent===G.scene&&n.g.visible&&Math.hypot(n.g.position.x-p.x,n.g.position.z-p.z)<65),caller=actors.sort((x,y)=>Math.hypot(x.g.position.x-p.x,x.g.position.z-p.z)-Math.hypot(y.g.position.x-p.x,y.g.position.z-p.z))[0];const j=localJobs.find(j=>j.re.test(a.businessType||a.name))||localJobs.find(j=>j.re.test(a.name))||{title:'Local business errand',line:'Confirm the pickup at',pay:30};const fare=j.pay+Math.min(15,Math.round(Math.hypot(a.x-p.x,a.z-p.z)/15)),text=`${j.line} ${a.name} (${a.address||a.district}). Speak to the contact at the marked entrance, then confirm your check-in.`;const job=G.side?.offer({type:'favor',districtBusiness:a.id,from:caller?.name||'Neighborhood board',actorId:caller?.rid,title:j.title+' · '+a.name,text,x:a.x,z:a.z,pay:fare,left:420});if(job){G.events?.emit('district-work-offer',{district:a.district,businessId:a.id,actorId:caller?.rid,pay:fare});save()}return job}
function localWork(){const options=districtDestinations();panel('Local jobs','Find work nearby. Each job has a real address, a map marker and a check-in.',options.length?options.map(a=>[a.name+' · '+(a.address||a.district),()=>offerDistrict(a)]):[['No nearby listings · try another district',()=>{}]])}
G.neighborhoodJobs={open:localWork,destinations:districtDestinations,offer:offerDistrict};(G.phoneApps||=[]).push(['📍','Local jobs','#3b8c79',()=>{G.hustle?.close?.();localWork()}]);
let localClock=30;G.hooks.push(dt=>{if(!G.playing||(localClock-=dt)>0)return;localClock=55+Math.random()*35;const p=G.hero.position;if(!(p.x<-342||p.z<-166)||G.car||G.ride||G.wanted||G.cine||G.phoneOpen||G.wheelOpen||G.minigameActive||!document.getElementById('panel').hidden||G.journal?.active||G.contracts?.active||G.jobs?.story?.live>=0||G.side?.list()?.some(h=>h.status==='on'||h.status==='new'))return;const a=districtDestinations();if(a.length)offerDistrict(a[Math.random()*a.length|0]);});
