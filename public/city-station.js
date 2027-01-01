// Original authored Central Police station. Public desk, interview and staff
// rooms, booking desk and four physical holding cells. No copied game assets/layout.
import * as T from './vendor/three.module.js';
import {G,say,panel,save,walk,move} from './city3d.js?v=323';
import {pointIn} from './city-landmarks.js?v=323';
import {recordPrecinctChoice,tayPending} from './city-precinct-dialogue.js?v=323';
import {startBooking,advanceBooking,STATION_CELLS,settleBailPayment,eligibleCollateral,pledgeGameCollateral,eligibleSupport,requestGameSupport,repayGameBailDebt,collectGameCollateral} from './city-station-core.js?v=323';
export function authorStation(room,{mesh,fixture,placard}){
 const {g,x,z}=room,doors=[],cells=[];
 const wall=(lx,lz,w,d,h=3.4,color='#98a8b0')=>{mesh(g,color,lx,h/2,lz,w,h,d);room.solids.push({x:x+lx,z:z+lz,w:w/2,d:d/2})};
 const spot=(lx,lz,label,run)=>room.spots.push({x:x+lx,z:z+lz,label,run});
 const sign=(text,lx,lz,yaw=0)=>{placard(room,text,lx,lz);g.children.at(-1).rotation.y=yaw};
 // Public atrium, signed reception, interview rooms and closed staff spaces.
 for(const [lx,lz,w,d,c] of [[0,7,27.2,9.3,'#a6b2b8'],[-8.5,0,10.6,5,'#7f9a9d'],[8.5,0,10.6,5,'#9dadae'],[0,-6.7,27.2,9.8,'#88979e']])mesh(g,c,lx,.07,lz,w,.04,d);
 // Service facade: broad original stone-and-metal counter, three transaction
 // windows with a pass-through gap. Thin glass is visually translucent while
 // the solid desk preserves collision and the public approach.
 const reception=mesh(g,'#354e62',-6.7,.53,5.7,5.65,1.06,1.5);reception.name='Central Police reception counter';room.solids.push({x:x-6.7,z:z+5.7,w:2.825,d:.75});
 mesh(g,'#dce0de',-6.7,1.10,5.7,5.85,.14,1.65);mesh(g,'#243946',-6.7,.15,5.7,5.68,.20,1.53);
 const glass=new T.MeshStandardMaterial({color:'#b3dce4',transparent:true,opacity:.28,roughness:.14,metalness:.04,depthWrite:false});
 for(const [i,dx] of [-1.84,0,1.84].entries()){const pane=mesh(g,'#b3dce4',-6.7+dx,1.98,5.70,1.77,1.4,.075);pane.material=glass;pane.name='Reception glass window '+(i+1);mesh(g,'#82969e',-6.7+dx,1.20,5.7,1.77,.065,.09)}
 for(const dx of [-2.84,-.93,.93,2.84])mesh(g,'#516a79',-6.7+dx,1.99,5.7,.10,1.65,.12);
 mesh(g,'#516a79',-6.7,2.79,5.7,5.82,.12,.13);
 // Visible monitor backs, small bases and paperwork on the staff side.
 for(const lx of [-8.4,-5]){mesh(g,'#24333f',lx,1.58,5.15,.74,.51,.18);mesh(g,'#809994',lx,1.58,5.25,.65,.38,.04);mesh(g,'#384b58',lx,1.25,5.15,.30,.13,.34);mesh(g,'#d6d8d1',lx+.53,1.19,5.25,.32,.035,.27)}
 fixture(room,'furniture/chair-17',-6.7,4.20,1.1,1.25,1.1,'#53687a');
 for(const lx of [6.2,9.5])fixture(room,'furniture/couch-08',lx,8.4,2.9,1.3,1.1,'#697b8c');
 fixture(room,'furniture/work-table-06',8,5.8,2.4,.7,1.25,'#a5a7a0');
 for(const dx of [-.6,.6])mesh(g,'#d1ddd8',8+dx,.73,5.8,.35,.035,.25);
 // Real foyer finishes, darker lower wall rail, ceiling lights and an original
 // precinct identity plaque (not a copied police insignia).
 mesh(g,'#657f8a',0,.11,9.4,3.6,.045,3.8);mesh(g,'#c8b996',0,.115,6.8,3.7,.045,.10);
 for(const lx of [-11,11]){mesh(g,'#456375',lx,.82,11.5,4.7,.24,.13);mesh(g,'#d9dfd9',lx,3.64,7.2,3.9,.10,.42,true)}
 for(const dz of [-8,0,8]){mesh(g,'#ebf5ee',0,3.64,dz,3.5,.1,.42,true);for(const lx of [-8,8])mesh(g,'#d9e6dd',lx,3.64,dz,3.0,.1,.38,true)}
 sign('PUBLIC RECEPTION',-6.8,3.4);sign('VISITOR LOUNGE',8.3,4.5);sign('CENTRAL POLICE',0,2.6);
 sign('REPORTS / INFORMATION',-6.8,8.7,Math.PI);sign('SERVICE • RESPECT',8.0,11.45,Math.PI);
 // Interior partition: open central corridor, ordinary sliding room doors.
 for(const s of [-1,1]){wall(s*8.5,-2.7,10.7,.24);wall(s*8.5,2.72,10.7,.24)}
 function gate(id,lx,lz,length,{axis='z',bars=false,locked=false}={}){
  const doorGroup=new T.Group();doorGroup.position.set(lx,0,lz);g.add(doorGroup);
  const sx=axis==='z'?.13:length,sz=axis==='z'?length:.13;
  if(bars){const color='#354b5c';for(let u=-length/2+.14;u<length/2;u+=.20)mesh(doorGroup,color,axis==='z'?0:u,1.34,axis==='z'?u:0,.068,2.68,.068);for(const py of [.18,2.54])mesh(doorGroup,color,0,py,0,sx,.14,sz)}else mesh(doorGroup,'#4e6575',0,1.30,0,sx,2.6,sz);
  const collision={x:x+lx,z:z+lz,w:sx/2,d:sz/2};room.solids.push(collision);const door={id,x:lx,z:lz,length,axis,doorGroup,collision,locked,bars,open:0};doors.push(door);return door
 }
 for(const [s,id] of [[-1,'interview'],[1,'staff']]){
  for(const v of [-1,1])wall(s*2.9,v*2.0,.23,1.35);
  gate(id,s*2.9,0,2.75);
  for(const side of [-1,1])spot(s*2.9+side*1.1,0,'Open '+id+' room',()=>{const d=doors.find(q=>q.id===id);d.hold=4;G.cityAudio?.sfx?.('door')});
  sign(id.toUpperCase(),s*2.65,0,s<0?Math.PI/2:-Math.PI/2)
 }
 fixture(room,'furniture/work-table-06',-10.1,-.5,3.0,1.1,1.25,'#687c84');
 for(const lz of [-1.8,1.1])fixture(room,'furniture/chair-17',-10.1,lz,1.1,1.25,1.1,'#5e717f');
 for(const lx of [7,10.4])fixture(room,'furniture/closet-01',lx,-1.3,2.2,2.3,.75,'#94a1a4');
 fixture(room,'furniture/work-table-06',9.2,1.2,2.8,1.05,.80,'#53687c');
 fixture(room,'furniture/chair-17',10.4,.05,1.0,1.1,1.0,'#657e8b');
 mesh(g,'#273846',9.6,1.32,1.15,.6,.40,.15);mesh(g,'#94b1b3',9.6,1.34,1.24,.52,.28,.03);for(const dx of [-.55,-.25])mesh(g,'#d7d8d2',9.2+dx,1.10,1.1,.19,.025,.24);
 sign('RECORDS OFFICE',9.1,2.42,Math.PI);sign('INTERVIEW ROOM',-9.2,2.42,Math.PI);
 sign('BOOKING / HOLDING',0,-2.8);
 // Explicit game-money bail, no real legal meaning. Payment service performs
 // the debit and callback exactly once; old saves without the shared service
 // have a bounded local cash/bank fallback with the same receipt contract.
 const funds=()=>G.wallet?.totals?.()||{cash:Number(G.s.cash)||0,bank:Number(G.s.bank)||0};
 const capacity=()=>G.devices?.capacity?.()||4;
 function payGame(amount,description,commit,key){
  if(G.gamePayments?.choose)return G.gamePayments.choose(amount,description,receipt=>{if(!commit(receipt))return false;save();return true});
  const f=funds(),actions=[];for(const source of ['cash','bank-total']){const balance=source==='cash'?f.cash:f.bank;if(balance<amount)continue;
   actions.push(['Pay $'+amount+' · '+(source==='cash'?'cash':'game bank'),()=>{
    const prop=source==='cash'?'cash':'bank',before=Number(G.s[prop])||0;if(before<amount)return say('Not enough game funds.');
    const balances=source==='bank-total'&&G.s.economy?.accounts?{...G.s.economy.accounts}:null;G.s[prop]=before-amount;const r={id:'fallback-'+key,source,amount};if(!commit(r)){if(balances)Object.assign(G.s.economy.accounts,balances);else G.s[prop]=before;return say('Payment was not applied. Funds unchanged.')}save()
   }])}
  panel(description,'Choose an explicit fictional payment source. No real funds are involved. Cash $'+f.cash+' · Game bank $'+f.bank,[...actions,['Cancel',()=>{}]])
 }
 function bailPanel(){
  const c=G.s.stationCustody;if(!c||c.state!=='held')return panel('Central Police · Release','You have no active fictional holding record.',[['Review bail records',debtPanel]]);
  if(!c.bail)return say('Processing · '+Math.ceil(c.remaining)+'s remaining.');
  const b=c.bail;
  if(b.status!=='pending')return say('Release approved · '+Math.ceil(c.remaining)+'s of processing left.');
  const f=funds(),choices=[];
  if(f.cash>=b.amount||f.bank>=b.amount)choices.push(['Pay game bail · $'+b.amount,()=>payGame(b.amount,'Game bail · '+b.charge,r=>{const ok=settleBailPayment(G.s,c.id,r);if(ok)say('Game bail paid. Release follows processing.');return ok},'bail-'+c.id)]);
  for(const {item,index} of eligibleCollateral(G.s,b.amount).slice(0,4))choices.push(['Pledge '+item.name+' · game collateral',()=>panel('Pledge fictional property','This owned game item will be held in property storage. The game bail obligation of $'+b.amount+' stays recorded until repayment. No automatic sale.',[['Confirm property pledge',()=>{if(!pledgeGameCollateral(G.s,c.id,index,item.id))return say('Property is no longer available.');save();say('Property held. Release follows processing.')}],['Back',bailPanel]])]);
  for(const name of eligibleSupport(G.s))choices.push(['Ask '+name+' for game support',()=>panel('Fictional contact support',name+' can cover this game bail. A game debt of $'+b.amount+' is recorded; no real lending or communication occurs.',[['Confirm contact support',()=>{if(!requestGameSupport(G.s,c.id,name))return say('Contact support unavailable.');G.inbox?.receive?.({id:'game-bail-support-'+c.id,from:name,subject:'Game support',text:'I covered your game bail. You can settle the game balance at the booking desk later.'});save();say('Game support recorded. Release follows processing.')}],['Back',bailPanel]])]);
  choices.push(['Wait for game release · '+Math.ceil((c.remaining||0)+(b.waitRemaining||0))+'s',()=>say('You can wait here. No game payment is required for time-served release.')]);
  panel((c.stationName||'Central Police')+' · Game bail','Fictional offense: '+b.charge+' · game severity '+b.severity+'/3. Game bail $'+b.amount+'. Cash $'+f.cash+' · Bank $'+f.bank+'. You can wait for game release instead.',choices)
 }
 function debtPanel(){
  const list=(G.s.gameBailDebts||[]).filter(d=>d.status==='open'||d.returnPending),choices=[];
  for(const d of list){if(d.status==='open')choices.push(['Repay '+d.label+' · $'+d.amount,()=>payGame(d.amount,'Game bail repayment',r=>{const ok=repayGameBailDebt(G.s,d.id,r,capacity());if(ok)say(d.returnPending?'Game debt settled. Make room to collect your property.':'Game debt settled.');return ok},d.id)]);
   else if(d.returnPending)choices.push(['Collect '+d.item?.name,()=>{if(!collectGameCollateral(G.s,d.id,capacity()))return say('Make room in your inventory.');save();say('Property returned.')}])}
  panel('Central Police · Game bail records',list.length?'Recorded fictional game obligations and held property.':'No outstanding game bail obligations.',choices)
 }
 // The rear wings contain four distinct enclosed cells on a public corridor.
 for(const [i,id] of STATION_CELLS.entries()){
  const lx=[-10,-4,4,10][i],lz=-8.4,left=lx-3,right=lx+3;
  wall(left,lz,.22,6.7);if(i===1||i===3)wall(right,lz,.22,6.7);
  for(const off of [-1,1])wall(lx+off*2.17,-5.05,1.66,.24,3.4,'#87969a');
  gate('cell-'+id,lx,-5.05,2.64,{axis:'x',bars:true,locked:true});
  fixture(room,'furniture/bed-02',lx-1.75,-9.3,1.5,.83,2.8,'#8f9da1');
  fixture(room,'furniture/chair-17',lx+2.0,-10.5,1.1,1.15,1.1,'#6b7f89');
  sign('HOLDING '+id,lx,-4.78);
  const cell={id,x:lx,z:-8.1};cells.push(cell);
  spot(lx,-7.25,'Holding cell '+id,()=>{const c=G.s.stationCustody;if(c?.state==='held'&&c.cell===id)return bailPanel();say('Holding cell '+id+' · Booking desk controls access.')})
 }
 // Low desk along the rear corridor, out of its walking route.
 fixture(room,'furniture/work-table-06',10.3,-3.8,4.1,1.12,.8,'#516578');
 spot(10.3,-4.6,'Booking records',()=>panel('Central Police · Booking','Your fictional booking record.',[['Review arrest history',()=>G.records?.()],['Current custody / game bail',bailPanel],['Bail, support and property records',debtPanel]]));
 function receptionDialogue(){
  const ask=G.question||panel,actor=room.clerk?.g;
  const choose=choice=>{const record=recordPrecinctChoice(G.s,{context:'station-reception',choice,actorId:room.clerk?.rid});if(!record)return;if(record.actorId!=null)G.population?.remember?.(record.actorId,'precinct-'+choice,record.change);G.events?.emit?.('precinct-conversation',record);save();say(record.line);if(G.s.tayPrecinctFollowup?.id===record.id)say(record.line+' You send Tay a quick update.')};
  ask('Central Police · Public desk','Clerk: How can I help you today?',[['Ask for help politely',()=>choose('cooperate')],['Decline and leave respectfully',()=>choose('decline')],['Respond rudely',()=>choose('rude')]],{speaker:actor,tag:'CENTRAL POLICE • PUBLIC DESK',dismissible:true})
 }
 spot(-6.7,7.2,'Talk to reception',()=>panel('Central Police · Public desk','Visitor information and your in-game records.',[['Speak with the clerk',receptionDialogue],['Review my record',()=>G.records?.()],['Ask about city precincts',()=>say('Central Police serves Old Town and Downtown. Other departments have their own precincts.')],['Ask about court hearings',()=>G.court?.openCase?.(G.court?.cases?.find(c=>c.actorId==='player')?.id)],['Ask about booking',()=>say('Booking and holding are handled at the rear desk.')]]));

 room.stationPlan={doors,cells};
 const point=q=>pointIn(room,q.x,q.z);
 const insideCell=(q,p)=>Math.abs(p.x-q.x)<2.8*(room.scaleX||1)&&p.z<q.z+3.1*(room.scaleZ||1)&&p.z>q.z-3.5*(room.scaleZ||1);
 // A finite handful of already-materialized, persistent residents visit the
 // station. No copies, no fabricated identity, and no offscreen visit claims.
 const visitors=new Map(),lastVisit=new WeakMap(),visitCap=3;
 const roles=[{id:'office',dest:{x:5.1,z:.2},wait:22},{id:'visitor-a',dest:{x:6.2,z:7.05},wait:12},{id:'visitor-b',dest:{x:9.5,z:7.05},wait:16}];
 let visitClock=0,scan=0;
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const inside=p=>Math.abs(p.x-room.x)<room.w-.1&&Math.abs(p.z-room.z)<room.d-.1;
 const way=q=>point(q);
 function actualResident(n){return !!(n?.g?.parent===G.scene&&n.g.visible&&Number.isInteger(n.rid)&&n.record?.role==='civilian'&&G.population?.active?.get(n.rid)===n.g&&!n.dead&&!n.down&&!n.angry&&!n.calling&&!n.vehicle&&!n.cop&&!n.crew&&!n.squat&&!n.activityOverride&&!n.emergencyCase)}
 function clearVisit(n,v,{interrupted=false}={}){
  visitors.delete(n);lastVisit.set(n,visitClock);if(interrupted&&n.g?.parent&&!n.down&&!n.emergencyCase&&inside(n.g.position))n.pendingVenueExit={x:room.entry.x,z:room.entry.z+1};if(n.activityOverride==='station-visit'){n.activityOverride=null;n.replanPending=true;if(n.g?.parent&&!n.emergencyCase&&!n.dead){n.g.visible=true;if(!n.down)walk(n.g,false,visitClock)}}
  if(!interrupted){G.population?.remember?.(n.rid,'precinct-visit',0);G.events?.emit?.('station-visit',{actorId:n.rid,role:v.role.id,state:'departed'})}
 }
 function localWalk(n,q,dt){const p=n.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.23)return true;const k=Math.min(d,1.8*dt)/d,bx=p.x,bz=p.z;move(p,dx*k,dz*k,.40);n.g.rotation.y=Math.atan2(dx,dz);walk(n.g,Math.hypot(p.x-bx,p.z-bz)>.008,visitClock);return false}
 function outbound(v){v.phase='leave';v.path=v.role.id==='office'?[{x:4,z:0},{x:0,z:0},{x:0,z:8.8},{x:0,z:10.6}]:[{x:0,z:7.05},{x:0,z:9.8},{x:0,z:10.7}];v.age=0}
 function visitorTick(dt){
  dt=Math.min(.12,Math.max(0,dt));visitClock+=dt;if(!room.g.parent){for(const [n,v] of visitors)clearVisit(n,v,{interrupted:true});return}
  const p=G.hero.position,near=room.g.visible&&(inside(p)||gap(p,room.entry)<9);
  if((scan-=dt)<=0){scan=1.4;if(near&&visitors.size<visitCap){
   const available=(G.people||[]).filter(n=>actualResident(n)&&!inside(n.g.position)&&gap(n.g.position,room.entry)<52&&visitClock-(lastVisit.get(n)??-100)>48);
   const office=n=>['clerk','office worker','service worker'].includes(n.job);
   const role=roles.find(r=>![...visitors.values()].some(v=>v.role.id===r.id)&&(r.id!=='office'||available.some(office)));
   if(role){const candidates=available.filter(n=>role.id!=='office'||office(n));candidates.sort((a,b)=>gap(a.g.position,room.entry)-gap(b.g.position,room.entry));
    const n=candidates[0];if(n){n.activityOverride='station-visit';n.replanPending=true;visitors.set(n,{role,phase:'approach',age:0,wait:role.wait,path:[]})}
   }
  }}
  for(const [n,v] of visitors){
   const q=n.g?.position;if(!n.g?.parent||n.down||n.dead||n.angry||n.emergencyCase||n.activityOverride!=='station-visit'){clearVisit(n,v,{interrupted:true});continue}
   v.age+=dt;if((v.phase==='leave'||v.phase==='exit'||v.phase==='entry')&&v.age>45){clearVisit(n,v,{interrupted:true});continue}if(inside(q))n.g.visible=room.g.visible;else n.g.visible=true;
   if(!near&&v.phase==='approach'){clearVisit(n,v,{interrupted:true});continue}
   if(!near&&v.phase==='wait')outbound(v);
   if(v.phase==='approach'){
    const target={x:room.x,z:room.front+1.15};if(gap(q,target)>1.0){const moving=G.police?.moveToward?.(n,target.x,target.z,2.2,dt);walk(n.g,!!moving,visitClock);if(v.age>28)clearVisit(n,v,{interrupted:true});continue}
    v.phase='entry';v.age=0;G.cityLandmarks.openFor('station',n.g,1.8);continue
   }
   if(v.phase==='entry'){
    if(!room.open)G.cityLandmarks.openFor('station',n.g,1.8);
    if(localWalk(n,{x:room.x,z:room.front-1.5},dt)){v.phase='inside';v.age=0;v.path=v.role.id==='office'?[{x:0,z:0},{x:4,z:0},v.role.dest]:[{x:0,z:7.05},v.role.dest]}
    continue
   }
   if(v.phase==='inside'||v.phase==='leave'){
    if(v.role.id==='office'&&Math.abs(q.z-room.z)<2&&Math.abs(q.x-way({x:2.9,z:0}).x)<2.6){const d=doors.find(d=>d.id==='staff');if(d)d.hold=3}
    if(v.path.length){const target=way(v.path[0]);if(localWalk(n,target,dt))v.path.shift();if(v.age>35&&v.phase==='inside')outbound(v);continue}
    if(v.phase==='leave'){v.phase='exit';v.age=0;G.cityLandmarks.openFor('station',n.g,1.8);continue}
    v.phase='wait';v.age=0;walk(n.g,false,visitClock);G.events?.emit?.('station-visit',{actorId:n.rid,role:v.role.id,state:'arrived'});continue
   }
   if(v.phase==='wait'){
    const receptionPoint=way({x:-6.7,z:5.7});n.g.rotation.y=Math.atan2(receptionPoint.x-q.x,receptionPoint.z-q.z);walk(n.g,false,visitClock);
    if((v.wait-=dt)<=0)outbound(v);continue
   }
   if(v.phase==='exit'){if(!room.open)G.cityLandmarks.openFor('station',n.g,1.8);if(localWalk(n,{x:room.x,z:room.front+1.5},dt))clearVisit(n,v)}
  }
 }
 let activeWorld=null,saveClock=0;
 function positionBooking(c){if(c.stationId&&G.ruralServices?.positionBooking?.(c))return true;const q=cells.find(q=>q.id===c.cell);if(!q)return false;G.cityLandmarks.load('station');const p=point(q);G.hero.position.set(p.x,0,p.z);G.hero.rotation.y=0;G.resetMovement?.();return true}
 function begin(record,options){if(G.prison?.begin(record))return true;options={...(options&&typeof options==='object'?options:{}),waitSeconds:180+Math.min(420,Math.max(0,(Number(options?.offense?.stars)||0)-1)*120)};const hub=G.ruralServices?.stationFor?.(record);if(hub)options={...(options&&typeof options==='object'?options:{}),station:{id:hub.stationId,name:hub.stationName}};const c=startBooking(G.s,record,options);if(!c)return false;G.ragdoll?.reset?.(G.hero);G.injury?.clear?.(G.hero);G.heroDown=0;activeWorld=G.s;positionBooking(c);return true}
 function tick(dt){
  if(!G.playing)return;const callback=tayPending(G.s);if(callback&&!G.cine&&!G.cityLandmarks?.insideLandmark?.('station')&&G.inbox?.receive){if(G.inbox.receive(callback)||G.inbox.messages.some(m=>m.id===callback.id)){delete G.s.tayPrecinctFollowup;save()}}const c=G.s.stationCustody;
  if(activeWorld!==G.s){for(const [n,v] of visitors)clearVisit(n,v,{interrupted:true});activeWorld=G.s;if(c?.state==='held')positionBooking(c)}
  if(c?.state==='held'&&!G.cine){saveClock+=dt;const old=c.remaining,oldWait=c.bail?.waitRemaining;if(advanceBooking(G.s,dt)){say((c.bail?.status==='time-served'?'Game time-served release.':'Processing finished.')+' Cell unlocked; return to the public lobby.');G.events?.emit('player-booking-released',{bookingId:c.id,station:c.stationName||'Maverick Central Police'});save();saveClock=0}else if(saveClock>=2&&(old!==c.remaining||oldWait!==c.bail?.waitRemaining)){save();saveClock=0}}
  visitorTick(dt);if(!room.g.parent)return;const p=G.hero.position;
  for(const d of doors){const q=point(d),cell=cells.find(k=>'cell-'+k.id===d.id),released=cell&&!c?.stationId&&c?.cell===cell.id&&c.state==='released';
   if(!d.locked&&(room.g.visible&&Math.hypot(p.x-q.x,p.z-q.z)<1.8||[...visitors.keys()].some(n=>gap(n.g.position,q)<1.8)))d.hold=3;
   if(d.hold>0)d.hold-=dt;
   const want=d.locked?released&&(insideCell(point(cell),p)||Math.hypot(p.x-q.x,p.z-q.z)<2):d.hold>0;
   d.open=Math.max(0,Math.min(1,d.open+(want?1:-1)*dt*2.5));
   if(d.axis==='x'){d.doorGroup.position.x=d.x+d.open*d.length;d.collision.x=q.x+d.open*d.length*(room.scaleX||1)/2;d.collision.w=d.open>.97?-2:d.length*(room.scaleX||1)*(1-d.open)/2}
   else{d.doorGroup.position.z=d.z+d.open*d.length;d.collision.z=q.z+d.open*d.length*(room.scaleZ||1)/2;d.collision.d=d.open>.97?-2:d.length*(room.scaleZ||1)*(1-d.open)/2}
  }
 }
 G.station={room,cells,doors,begin,tick,bailPanel,debtPanel,get inCustody(){return G.s.stationCustody?.state==='held'||!!G.prison?.inCustody},cellPoint:id=>{const current=G.s.stationCustody;if(current?.stationId){const p=G.ruralServices?.cellPoint?.(current.stationId,id);if(p)return p}const q=cells.find(q=>q.id===id);return q?point(q):null},clerkSpot:()=>point({x:-8.1,z:4.25}),get visitors(){return [...visitors].map(([n,v])=>({id:n.rid,actor:n,role:v.role.id,phase:v.phase}))},visitCap};
 G.hooks.push(tick);
}
