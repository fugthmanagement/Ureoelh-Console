// Punching, weapons and ammo, residents who bark and fight back.
import * as T from './vendor/three.module.js';
import {worldMaterial} from './city-audio-events.js?v=325';
import {replaceCityWeaponArt} from './city-weapon-art.js?v=325';
import {G,PLACES,walk,move,say,panel,save} from './city3d.js?v=325';
import './city-injury.js?v=325';
import {normalizeUnarmed,unarmedStyles} from './city-interactions-core.js?v=325';
import {actionFor,gameMelee,canGroundContact} from './city-melee-core.js?v=325';
import {GAME_QUIZ,PERMIT_FEE,gearState,permitStatus,issueGamePermit,purchaseCheck,recordGamePurchase,carriedGameGear,vendorStatus,inventoryQuote,consumeInventory} from './city-carry-core.js?v=325';
import {WEAPON_PROFILES,WEAPON_CATEGORIES,FIREARM_IDS,weaponProfile,twoHanded,categoryItems} from './city-weapon-catalog.js?v=325';
const pick=a=>a[Math.random()*a.length|0],barks=['What you looking at?','You just got out, huh?','Nice fit.','Move around.','Heard the dice is hot tonight.','Watch the police on Main.','Long time, fam.','You got a light?'];
const fists={Fists:{dmg:20,reach:2.4},Bat:{dmg:40,reach:3},Knife:{dmg:28,reach:2.25},Pistol:{dmg:60,reach:32,gun:true,rate:.42},Revolver:{dmg:72,reach:38,gun:true,rate:.62},Uzi:{dmg:35,reach:28,gun:true,rate:.14},SMG:{dmg:38,reach:30,gun:true,rate:.12},Shotgun:{dmg:82,reach:19,gun:true,rate:.82},Carbine:{dmg:58,reach:42,gun:true,rate:.22},Umbrella:{dmg:14,reach:2.6}};
Object.assign(fists,WEAPON_PROFILES);
const FIREARMS=FIREARM_IDS;
G.weaponCatalog={profile:weaponProfile,categories:WEAPON_CATEGORIES,ids:FIREARMS,items:categoryItems,ammo:ammoFor,select(id){if(!(G.s.owned||[]).includes(id)&&!(id==='Umbrella'&&G.s.umbrella))return false;ammoFor();G.clearNPCSelection?.();G.s.weapon=id;G.s.ammo=ammoFor(id);return true}};
function ammoFor(w=G.s.weapon){G.s.ammoByWeapon??={};if(!G.s._ammoMigrated){const current=G.s.weapon||'Fists';if(G.s.ammoByWeapon[current]==null)G.s.ammoByWeapon[current]=G.s.ammo||0;G.s._ammoMigrated=true}return G.s.ammoByWeapon[w]??0}
function addAmmo(w,n){G.s.ammoByWeapon??={};G.s.ammoByWeapon[w]=(G.s.ammoByWeapon[w]??0)+n;if(w===G.s.weapon)G.s.ammo=G.s.ammoByWeapon[w]}
function spendAmmo(w){G.s.ammoByWeapon[w]=Math.max(0,ammoFor(w)-1);if(w===G.s.weapon)G.s.ammo=G.s.ammoByWeapon[w]}
const acts=document.getElementById('acts'),btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;acts.append(b);return b};
const hitBtn=btn('Punch',attack),swapBtn=btn('Weapon',()=>{const o=G.s.owned||['Fists'];G.s.weapon=o[(o.indexOf(G.s.weapon||'Fists')+1)%o.length];save()});G.attack=attack;hitBtn.hidden=swapBtn.hidden=true;hitBtn.style.display=swapBtn.style.display='none';
const bubble=document.createElement('div');bubble.style.cssText='position:fixed;transform:translate(-50%,-100%);background:#000c;border-radius:9px;padding:4px 9px;font:700 12px system-ui;pointer-events:none;white-space:nowrap';bubble.hidden=true;document.body.append(bubble);
const tracer=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#fff2a0'}));tracer.visible=false;tracer.frustumCulled=false;G.scene.add(tracer);
let cool=0,swing=0,shotT=0,speaker=null,bubbleT=0,quiet=3;
function bark(n,text){speaker=n;bubble.textContent=text;bubbleT=2.6}
const driverRecords=new WeakMap();
G.combatPosition=n=>n.g.getWorldPosition(new T.Vector3());
const vehicles=()=>[...(G.cars||[]),...(G.trafficPolice||[])].filter(c=>c?.g?.parent&&c.g.visible!==false&&!c.dead&&!c.sinking&&!c.sunk&&c!==G.car&&c!==G.ride);
G.combatTargets=()=>{const people=[...(G.people||[])].filter(n=>!n.vehicle&&n.g?.parent===G.scene&&n.g.visible!==false&&!n.dead&&!n.emergencyCarried),seen=new Set(people.map(n=>n.g));for(const c of vehicles()){
 if(!c.driver?.getWorldPosition||c.driver.parent!==c.g||seen.has(c.driver)||!c.kind?.bike)continue;
 // Closed car bodies are solid at game level; exposed riders remain normal
 // character targets and leave the same vehicle via the existing game physics.
 let n=driverRecords.get(c.driver);if(!n){n={g:c.driver,vehicle:c,name:'Rider',hp:100};driverRecords.set(c.driver,n)}n.vehicle=c;n.rid=c.driverRecord?.id;n.record=c.driverRecord;n.name=c.driverRecord?.name||n.name;people.push(n);seen.add(n.g)}return people};
G.hurt=(n,dmg,car=false,context={})=>{if(!n)return false;const from=context.from||((G.car?.g||G.ride?.g||G.hero).position),result=G.injury.damageNPC(n,dmg,{...context,source:'player',actorId:'player',from,kinetic:!!car||!!context.kinetic,region:context.region||'core'});if(!result)return false;
 if(n.cop||n.record?.role==='police')G.crime?.(1,'You attacked an officer.',false,G.combatPosition(n));if(car)G.crime?.(1,'Hit and run.',false,G.combatPosition(n));
 if(!n.vehicle&&!n.generic&&!n.wrapped){if(result.down)bark(n,'Down!');else if(n.angry)bark(n,pick(['Hey!','Back off!','What was that?']));else bark(n,'Get help!')}return result};
G.worldDamage=(n,damage,source='world',context={})=>G.injury.damageNPC(n,damage,{...context,source,actorId:context.actorId??null});
// One game hit query shared by tap-selected melee, assisted fire, free aim,
// and vehicle contact. Coarse rigid-body proxy volumes follow the rendered H7
// rig rather than an infinite cylinder or a hidden person's root coordinates.
// No region has a real-world vulnerability multiplier.
const box=(a,b)=>new T.Box3(new T.Vector3(...a),new T.Vector3(...b));
const coreBox=box([-.51,.77,-.31],[.51,1.72,.31]),edgeBox=box([-.28,1.72,-.28],[.28,2.34,.31]),lowerBox=box([-.36,0,-.35],[.36,.79,.35]),legBox=box([-.17,-.9,-.17],[.17,.08,.23]);
function boxContact(ray,g,b,max){if(!g)return null;g.updateWorldMatrix(true,false);const inv=g.matrixWorld.clone().invert(),local=ray.clone().applyMatrix4(inv),q=local.intersectBox(b,new T.Vector3());if(!q)return null;const p=g.localToWorld(q),d=p.distanceTo(ray.origin);return d<=max?{point:p,distance:d}:null}
function actorHit(ray,n,max){const g=n.g,rig=g.h7;let best=null;const test=(node,b,region)=>{const x=boxContact(ray,node,b,max);if(x&&(!best||x.distance<best.distance))best={...x,type:'actor',target:n,region}};
 const drop=(g.h7?.coverAmount||0)*.32,offset=drop?new T.Vector3(0,-drop,0):null;test(g,offset?coreBox.clone().translate(offset):coreBox,'core');test(g,offset?edgeBox.clone().translate(offset):edgeBox,'edge');
 // The motion proxy is attached to the game's articulated lower rig so it
 // follows seated/stepping poses. Fallback for the few older generic meshes.
 if(rig?.legs?.length)for(const l of rig.legs)test(l.g,legBox,'movement');else test(g,lowerBox,'movement');return best
}
const vehicleBoxes={car:box([-1.15,.08,-2.19],[1.15,1.68,2.19]),bike:box([-.47,.12,-1.13],[.47,.88,1.13]),tank:box([-1.65,.05,-2.65],[1.65,2.12,2.65])};
function vehicleHit(ray,c,max){const hit=boxContact(ray,c.g,c.kind?.bike?vehicleBoxes.bike:c.tank?vehicleBoxes.tank:vehicleBoxes.car,max);return hit&&{...hit,type:'vehicle',target:c,region:'core'}}
const floorBase=()=>G.habitatFloors?.active?.y??(G.car?.g||G.ride?.g||G.hero).position.y??0;
function sameFloor(n,base){return Math.abs(G.combatPosition(n).y-base)<1.6}
G.combatSameFloor=n=>sameFloor(n,floorBase());
function worldContact(ray,max,base){const h=(G.car?.g||G.ride?.g||G.hero).position,room=G.interiorContext?.(h);
 for(let d=.18;d<=max;d+=.22){const q=ray.at(d,new T.Vector3());if(room&&!room.open&&(q.y<room.y+.09||q.y>room.y+room.ceilingHeight-.10)||G.blocked(q.x,q.z,.035,base))return{point:q,distance:d,type:'world',region:'core'}}return null}
function traceGameImpact(ray,reach,{world=true,base=floorBase()}={}){if(!ray||!Number.isFinite(reach)||reach<=0)return null;
 let best=null,bd=reach;const near=(g,r)=>{const p=g.getWorldPosition(new T.Vector3());return p.distanceTo(ray.origin)<=bd+r&&ray.distanceSqToPoint(p)<r*r};
 // Body volumes can be visited only if they are a currently visible actor on
 // the same game floor and within a broad inexpensive radius test.
 for(const n of G.combatTargets()){if(n.down||!sameFloor(n,base)||!near(n.g,2.8))continue;const q=actorHit(ray,n,bd);if(q){best=q;bd=q.distance}}
 for(const c of vehicles()){if(Math.abs(c.g.position.y-base)>1.6||!near(c.g,3.5))continue;const q=vehicleHit(ray,c,bd);if(q){best=q;bd=q.distance}}
 if(world){const q=worldContact(ray,bd,base);if(q&&(!best||q.distance<best.distance-.035))return q}
 return best
}
function damageVehicle(c,amount,{melee=false}={}){if(!c||c.dead||c.sinking||c.sunk||!c.g?.parent)return false;
 const hp=Math.max(0,Number.isFinite(c.hp)?c.hp:100),loss=Math.min(hp,melee?Math.max(1,Math.min(6,Math.round(amount*.12))):Math.max(1,Math.min(24,Math.round(amount*.25))));if(!loss)return false;
 c.damageSource='player';c.damageActorId='player';c.hp=hp-loss;c.hitFlash=.18;G.injury?.flash?.(c.g,{region:'core'});G.events?.emit?.('combat-hit',{actorId:'player',targetId:c.trafficId||null,source:'player',region:'vehicle',damage:loss,armorAbsorbed:0,down:c.hp<=0,position:{x:c.g.position.x,y:c.g.position.y,z:c.g.position.z}});if(c.hp>0&&c.hp<40)say('Vehicle damaged.',1.1);return true
}
G.gameCombat={trace:traceGameImpact,damageVehicle,actorHit,vehicleHit};
G.combatLOS=n=>{const base=floorBase();if(!n?.g?.parent||!sameFloor(n,base))return false;const h=(G.car?.g||G.ride?.g||G.hero).position,source=new T.Vector3(h.x,base+1.12,h.z),q=n.g.localToWorld(new T.Vector3(0,1.12,0)),d=q.distanceTo(source);if(d<.15)return true;const ray=new T.Ray(source,q.clone().sub(source).normalize());return !worldContact(ray,Math.max(.05,d-.20),base)};
// Grounded actors retain a separate context from normal standing combat. Their
// visible laid-out mesh is eligible at its body position, not only its root.
const groundEligible=n=>!!n?.g&&canGroundContact({down:n.down,dead:n.dead,settled:n.g.userData.cityGroundPose==='settled',carried:n.emergencyCarried,vehicle:n.vehicle});
function* groundCandidates(){const seen=new Set();for(const list of [G.people||[],G.police?.squad||[]])for(const n of list)if(groundEligible(n)&&!seen.has(n.g)){seen.add(n.g);yield n}}
function groundPoint(n,from){const g=n.g,p=G.combatPosition(n);if(Math.abs(g.rotation.x)>1){const q=g.localToWorld(new T.Vector3(0,.95,0));if(Math.hypot(q.x-from.x,q.z-from.z)<Math.hypot(p.x-from.x,p.z-from.z))return q}return p}
function gameNear(actor,target,reach=2.25,ground=false){
 const a=actor===G.hero?actor:actor?.g,b=target?.g;if(!a?.parent||!b?.parent||a===b||target.emergencyCarried||target.vehicle||b.visible===false||ground&&!groundEligible(target)||!ground&&target.dead)return false;
 const p=a.getWorldPosition(new T.Vector3()),q=ground?groundPoint(target,p):b.getWorldPosition(new T.Vector3()),d=Math.hypot(q.x-p.x,q.z-p.z);
 return d<=reach&&Math.abs(p.y-q.y)<1.35&&G.los?.(p,q)!==false
}
function nearestContext(ground){
 const a=G.hero,p=a.position,selected=G.selectedTarget,valid=n=>!!n&&(ground?groundEligible(n):!n.down&&!n.dead)&&gameNear(a,n,ground?1.95:2.05,ground);
 if(valid(selected))return selected;
 let best=null,bd=Infinity;const fx=Math.sin(a.rotation.y),fz=Math.cos(a.rotation.y);
 for(const n of ground?groundCandidates():G.combatTargets()){if(!valid(n))continue;const q=ground?groundPoint(n,p):G.combatPosition(n),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
  if(d<bd&&(ground||d<.5||(dx*fx+dz*fz)/(d||1)>.15)){best=n;bd=d}}
 return best
}
function context(){
 const weapon=G.s.weapon||'Fists',aim=!!G.manualAimActive?.(),passenger=!!G.ride,range=!!G.range?.active;
 const unarmedStyle=normalizeUnarmed(G.s.unarmedStyle),ground=!aim&&!passenger&&!range?nearestContext(true):null,close=!ground&&!aim&&!passenger&&!range&&(FIREARMS.includes(weapon)||weapon==='Fists'&&unarmedStyle!=='Punch')?nearestContext(false):null;
 return {label:actionFor({weapon,aim,passenger,range,grounded:!!ground,close:!!close,unarmedStyle}),target:ground||close}
}
function contextMelee(actor,target,label){
 const rule=gameMelee[label],isPlayer=actor===G.hero,g=isPlayer?actor:actor?.g;
 const ground=label==='Stomp';if(!rule||!gameNear(actor,target,ground?1.95:2.25,ground)||!ground&&target.down)return false;
 const at=g.getWorldPosition(new T.Vector3()),p=ground?groundPoint(target,at):G.combatPosition(target);g.rotation.y=Math.atan2(p.x-at.x,p.z-at.z);G.poseH7?.(g,rule.pose,1,label==='Stomp'?.52:.35);G.cityAudio?.sfx('punch','',at);if(rule.nonlethal)G.poseH7?.(target.g,'slap-reaction',1,.42);
 if(isPlayer){G.h7SwingSerial=(G.h7SwingSerial||0)+1;G.h7AttackPose={startedAt:G.h7Time||0,kind:label.toLowerCase()};G.h7StrikeUntil=(G.h7Time||0)+.32}
 // A downed zero-HP actor is already awaiting the game's medical loop; play
 // the requested contact pose without a second injury, ragdoll or death.
 const detail={action:label.toLowerCase(),region:'core',actorId:isPlayer?'player':actor.rid,from:at,nonlethal:!!rule.nonlethal};
 const result=!target.dead&&(target.hp??100)>0&&!target.emergencyCase?(isPlayer?G.hurt(target,rule.damage,false,detail):G.worldDamage(target,rule.damage,'npc',detail)):null;
 G.events?.emit?.('melee-action',{action:detail.action,actorId:detail.actorId,targetId:target.rid??null,position:{x:p.x,y:p.y,z:p.z},damage:result?.damage||0,inert:!!target.dead});
 if(isPlayer&&!target.dead)G.crime?.(1,'Assault.',false,at);
 return true
}
G.contextMelee={choose:context,perform:contextMelee};
G.unarmedStyle={get selected(){return normalizeUnarmed(G.s.unarmedStyle)},select(style){if(!unarmedStyles.includes(style))return false;G.s.unarmedStyle=style;save();return true},menu(){if(G.s.weapon&&G.s.weapon!=='Fists'||G.car||G.ride||G.cinematicInputLocked?.())return false;panel('Unarmed game style','Choose your next hand animation. Slap and Backhand are nonlethal game actions.',unarmedStyles.map(style=>[style,()=>{G.unarmedStyle.select(style);say(style+' selected.',1)}]));return true}};
function attack(){if(!G.playing||G.cinematicInputLocked?.()||G.cine||G.car||G.paused||G.pauseOverlayOpen||G.onlinePanelOpen||G.wheelOpen||G.phoneOpen||G.minigameActive||G.heroDown||G.carjack?.active||!document.getElementById('panel').hidden||cool>0)return;
 if(G.range?.active){if(G.range.shoot()){cool=.28;G.lastWeaponShot=(G.lastWeaponShot||0)+1;G.recoil=1;G.cityAudio?.sfx('gun','Pistol')}return}
 if(G.swim==='moving')return say('Tread still to shoot.',1);
 const contextual=context();if(['Slap','Backhand'].includes(contextual.label)){const rule=gameMelee[contextual.label];if(!contextual.target||!contextMelee(G.hero,contextual.target,contextual.label)){G.poseH7?.(G.hero,rule.pose,1,.35);G.cityAudio?.sfx('punch')}cool=.48;return}
 if(contextual.target&&['Stomp','Melee'].includes(contextual.label)){if(contextMelee(G.hero,contextual.target,contextual.label)){cool=contextual.label==='Stomp'?.62:.48;return}}
 const w=fists[G.s.weapon||'Fists']||fists.Fists;if(G.ride&&!w.gun)return;
 const manual=w.gun&&(G.manualAimActive?.()||!!G.ride),h=(G.ride?.g||G.hero).position,selected=manual?null:G.prepareAttack?.(w);
 if(!G.prepareAttack&&!G.aiming&&!manual)G.assist?.(w);const face=G.hero.rotation.y,fx=Math.sin(face),fz=Math.cos(face),base=floorBase(),source=new T.Vector3(h.x,base+(G.ride?1.55:w.gun?1.48:1.12),h.z);
 if(w.gun){if(!ammoFor())return say('Out of ammo. Ammo & Supply sells more.',2);spendAmmo(G.s.weapon);G.lastWeaponShot=(G.lastWeaponShot||0)+1;G.recoil=1;G.cityAudio?.sfx('gun',weaponProfile(G.s.weapon)?.audio||G.s.weapon,source)}else{G.cityAudio?.sfx('punch');G.h7SwingSerial=(G.h7SwingSerial||0)+1;G.h7AttackPose={startedAt:G.h7Time||0,kind:G.s.weapon==='Knife'?'stab':'melee'};G.poseH7?.(G.hero,G.s.weapon==='Knife'?'knife-swing':G.s.weapon==='Bat'?'melee-prop':'melee-punch',1,.35);G.h7StrikeUntil=(G.h7Time||0)+.28}
 cool=w.rate||(w.gun?.45:.4);swing=.28;
 let target=null,aimAt=null;if(manual){const cameraRay=G.aimRay?.();if(cameraRay){const preview=traceGameImpact(cameraRay,w.reach+Math.min(8,cameraRay.origin.distanceTo(source)),{base,world:false});aimAt=preview?.point||cameraRay.at(w.reach+5,new T.Vector3())}}
 else{
  // Tap selection / assisted mode supplies only a valid visible game actor.
  // No ghost hits when a solid vehicle or wall lies in front of that actor.
  target=selected&&sameFloor(selected,base)?selected:null;
  if(!target){let bd=w.reach;for(const n of G.combatTargets()){if(n.down||!sameFloor(n,base))continue;const p=G.combatPosition(n),dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>(w.gun?.96:.3)){bd=d;target=n}}}
  if(target)aimAt=target.g.localToWorld(new T.Vector3(0,1.16,0))
 }
 const dir=aimAt?aimAt.clone().sub(source).normalize():new T.Vector3(fx,0,fz),ray=new T.Ray(source,dir),hit=traceGameImpact(ray,w.reach,{base}),endpoint=hit?.point||ray.at(w.reach,new T.Vector3());
 if(w.gun){tracer.geometry.setFromPoints([source,endpoint]);tracer.visible=true;shotT=.08;G.crime?.(1,'Shots fired.',true,source.clone());if(G.ride)G.rideApp?.passengerFire?.()}
 if(hit?.type==='actor'){const result=G.hurt(hit.target,w.dmg,false,{region:hit.region,from:source,action:w.gun?'shoot':contextual.label.toLowerCase()});if(result&&!w.gun)G.crime?.(1,'Assault.',false,h.clone())}
 else if(hit?.type==='vehicle'){if(damageVehicle(hit.target,w.dmg,{melee:!w.gun})&&!w.gun)G.crime?.(1,'Vehicle damage.',false,hit.point)}
 else if(hit?.type==='world'){G.events?.emit?.('game-audio-impact',{kind:'world-impact',material:worldMaterial(G,hit.point),position:{x:hit.point.x,y:hit.point.y,z:hit.point.z},eventId:'surface:'+G.lastWeaponShot+':'+performance.now()})}
}
addEventListener('keydown',e=>{if(e.key==='f')attack()});
// Abstract in-world credentials. No real jurisdiction or screening process is
// represented; the quiz covers game controls, consequences and record UI.
function permitPanel(back=null){const st=permitStatus(G.s),g=gearState(G.s),rows=[];if(!st.active&&g.review!=='pending')rows.push(['Start game permit quiz',()=>permitQuiz(back)]);rows.push(['Purchase receipts · '+g.receipts.length,()=>receiptPanel(back)]);if(back)rows.push(['Return',back]);return panel('Maverick City · Fictional open-carry permit',st.active?'FICTIONAL GAME ONLY · '+st.permit.id+' · Active':st.reason+' · only for the fictional visible-carry roleplay system; not required to buy gear. No real permit or legal guidance.',rows)}
function permitQuiz(back=null){const owner=G.s,answers=[];function next(){if(G.s!==owner)return;if(answers.length===GAME_QUIZ.length){const correct=GAME_QUIZ.every((q,i)=>q.correct===answers[i]);if(!correct)return panel('Game quiz · Try again','Review the equipment wheel, pause menu, normal gameplay consequences and personal receipts. No fee charged.',[['Retake game quiz',()=>permitQuiz(back)],['Return',()=>permitPanel(back)]]);return panel('Game quiz complete','4 / 4. Issue a fictional game permit for '+PERMIT_FEE+' game credits?',[['Issue game permit · $'+PERMIT_FEE,()=>{if(G.s!==owner)return;const r=issueGamePermit(owner,answers);if(!r.ok)return say(r.reason,3);save();G.events?.emit?.('game-permit-issued',{id:r.permit.id,actorId:'player'});say('Game permit active.',3);permitPanel(back)}],['Return',()=>permitPanel(back)]])}const q=GAME_QUIZ[answers.length];panel('Game permit quiz '+(answers.length+1)+' / '+GAME_QUIZ.length,q.question,q.options.map((label,i)=>[label,()=>{answers.push(i);next()}]))}next()}
function receiptPanel(back=null){const g=gearState(G.s),rows=g.receipts.slice().reverse().map(r=>[r.id+' · '+r.item+' · $'+r.amount,()=>panel('Game purchase receipt',r.id+' · '+r.item+' · '+r.quantity+' unit(s) · $'+r.amount+' game credits · Vendor '+r.vendor+' · Permit '+(r.permitId||'not required for purchase')+(r.quality?' · '+r.quality:'')+(r.paymentSource?' · '+r.paymentSource:'')+' · Game purchase acknowledged',[['Back to receipts',()=>receiptPanel(back)]])]);rows.push(['Back to game permit',()=>permitPanel(back)]);panel('Game equipment receipts',g.receipts.length?'Saved purchases in fictional Maverick City.':'No new game equipment purchases recorded. Older inventory remains yours.',rows)}
function vendorKey(branch){return String(branch?.id||branch?.business?.id||'ammo-supply')}
function gearCheck(branch){return purchaseCheck(G.s,vendorKey(branch),{licensed:branch?.business?.gameEquipmentLicensed!==false,review:branch?.business?.gameEquipmentReview==='pending'?'pending':'clear'})}
function showPermitToOfficer(){const status=permitStatus(G.s);say(status.active?'Officer: your fictional game permit is active.':'Officer: no active fictional game equipment permit on file.',4);G.events?.emit?.('game-permit-reviewed',{actorId:'player',active:status.active});return status.active}
G.carryPermit={open:permitPanel,receipts:receiptPanel,status:()=>permitStatus(G.s),vendor:branch=>vendorStatus(G.s,vendorKey(branch)),inventory:branch=>shopGoods.map(([item,base])=>stock(branch,item,base)),check:gearCheck,show:showPermitToOfficer,visible:()=>!G.car&&!G.ride&&!G.swim&&!G.heroDown&&(FIREARMS.includes(G.s.weapon)||Object.values(G.carryVisual?.state()||{}).some(v=>v.visible)),get receiptList(){return gearState(G.s).receipts.slice()}};
// The game stockroom varies by fictional branch and game day, not by real
// availability. Purchases use only pre-existing in-game inventory items.
const shopGoods=FIREARMS.map(id=>[id,WEAPON_PROFILES[id].price,WEAPON_PROFILES[id].ammo]);
const legacyGoods=new Set(['Pistol','Revolver','Uzi','SMG','Shotgun','Carbine']);
function categoryShop(branch,category){const rows=categoryItems(category).map(id=>{const p=weaponProfile(id),q=stock(branch,id,p.price);return [id+' + '+p.ammo+' rounds — $'+q.price+((G.s.owned||[]).includes(id)?' · Owned':q.stock?'':' · Sold out'),()=>q.stock?buy(id,p.price,p.ammo,branch,q):say('Clerk: This game item is sold out.')]});rows.push(['Return to shop',()=>shop(branch)]);panel(category+' · Game equipment', 'Choose a fictional variant. Price and ownership are saved independently.',rows)}
const shopUpgrades=[['Red Dot',95],['2× Scope',160],['Holographic',125]];
const stock=(branch,sku,base)=>inventoryQuote(G.s,vendorKey(branch),sku,base);
function vendorSale(branch,amount){const b=branch?.business;if(b)G.events?.emit('business-sale',{businessId:branch.id,ownerId:b.ownerId,brandId:b.brandId,sector:b.sector,amount})}
function inventoryConversation(branch){const check=gearCheck(branch);if(!check.ok)return panel('Store clerk',check.reason+'. Sales are unavailable at this game vendor.',[['Return to shop',()=>shop(branch)]]);const lines=shopGoods.map(([item,base])=>{const q=stock(branch,item,base);return item+' · '+(q.stock?q.stock+' in stock · $'+q.price+' · '+q.quality:'Sold out')});panel('Store clerk · stock report','Here is what is currently in our fictional stockroom. Cosmetic finish does not affect item performance.\n'+lines.join('\n'),[['Return to shop',()=>shop(branch)]])}
const shop=(branch=null)=>{const location=branch?.business,status=gearCheck(branch),choices=[[permitStatus(G.s).active?'View game equipment permit':'Apply for game equipment permit',()=>permitPanel(()=>shop(branch))],['Game purchase receipts',()=>receiptPanel(()=>shop(branch))],['Ask clerk what is in stock',()=>inventoryConversation(branch)]];
 if(status.ok){for(const category of WEAPON_CATEGORIES)choices.push([category+' · Browse variants',()=>categoryShop(branch,category)]);for(const [item,base,ammo] of shopGoods.filter(([id])=>legacyGoods.has(id))){const q=stock(branch,item,base);choices.push([item+' + '+ammo+' rounds — $'+q.price+(q.stock?'':' · Sold out'),()=>q.stock?buy(item,base,ammo,branch,q):say('Clerk: This game item is sold out.')])}
  const q=stock(branch,'resupply',25);choices.push(['Ammo for equipped firearm — $'+q.price+(q.stock?'':' · Sold out'),()=>q.stock?buy(null,25,24,branch,q):say('Sold out.')]);for(const [value,base] of shopUpgrades){const q=stock(branch,'upgrade:'+value,base);choices.push([({'Red Dot':'Red-dot optic','2× Scope':'2× optic',Holographic:'Holographic sight'}[value]||value)+' — $'+q.price+(q.stock?'':' · Sold out'),()=>q.stock?buyAttachment('optic',value,base,branch,q):say('Sold out.')])}}
 else choices.push(['Vendor sales unavailable',()=>say(status.reason+'. No game items sold.')] );
 if(status.ok)choices.push(['Bat — $20',()=>buyOrdinary('Bat',20,branch)],['Knife — $18',()=>buyOrdinary('Knife',18,branch)],['Protective gear (100 game armor) — $65',()=>{if(G.s.cash<65)return say('Not enough cash.');if((G.s.armor||0)>=100)return say('Gear already full.');G.s.cash-=65;G.s.armor=100;vendorSale(branch,65);save();say('Protective gear equipped.')}],['Snack (restore health) — $5',()=>{if(G.s.cash<5)return say('Not enough cash.');G.s.cash-=5;G.s.hp=100;vendorSale(branch,5);save()}]);if(!location&&status.ok)choices.push(['🎯 Shooting range — $5',()=>range()]);else choices.push(['About this branch',()=>G.businessDirectory?.about(location,()=>shop(branch))]);
 return panel(branch?.name||'AMMO & SUPPLY',(location?location.ownershipLabel+' · '+location.ownerName+' · ':'')+'Fictional game vendor · '+(status.ok?'current stock is saved by branch; purchase receipts and open-carry permits are separate game systems.':'Sales unavailable: '+status.reason+'.'),choices)
};
G.weaponShop=shop;
function payStock(branch,base,quote,item,quantity,apply,valid=()=>true){const owner=G.s,commit=(payment=null)=>{if(G.s!==owner)return false;const check=gearCheck(branch);if(!check.ok||!valid()||!consumeInventory(owner,quote,base)){say(check.ok?'Stock changed; ask the clerk again.':check.reason);return false}apply();recordGamePurchase(owner,{item,amount:quote.price,quantity,vendor:vendorKey(branch),permitId:check.permit?.id||null,quality:quote.quality,paymentSource:payment?.source||'cash',paymentId:payment?.id||null});vendorSale(branch,quote.price);save();say(item+' purchased. '+quote.quality+'.');return true};
 if(G.gamePayments){G.gamePayments.choose(quote.price,'Fictional store item',commit);return}if(owner.cash<quote.price)return say('Not enough game funds.');if(commit()){owner.cash-=quote.price;save()}}
function buy(item,base,ammo,branch,quote){const owner=G.s,target=item||owner.weapon,check=gearCheck(branch);if(!check.ok)return say(check.reason+'. No money deducted.');if(!FIREARMS.includes(target)||!quote?.stock)return say('This game item is unavailable.');if(item&&(owner.owned||[]).includes(item))return say('You already have that game item.');panel('Confirm fictional game purchase',(item||'Ammo for '+target)+' · $'+quote.price+' game credits · '+quote.quality+'. Confirm the game purchase acknowledgement; carry permit remains separate.',[['Confirm game purchase',()=>{if(G.s!==owner||!item&&owner.weapon!==target)return;payStock(branch,base,quote,item||'Ammo for '+target,item?1:ammo,()=>{const o=owner.owned||=['Fists'];if(item&&!o.includes(item))o.push(item);ammoFor();if(item){G.clearNPCSelection?.();owner.weapon=item}addAmmo(target,ammo);owner.ammo=ammoFor()},()=>item?!(owner.owned||[]).includes(item):owner.weapon===target)}],['Return to shop',()=>shop(branch)]])}
function buyOrdinary(item,cost,branch){if(G.s.cash<cost)return say('Not enough cash.');const o=G.s.owned||=['Fists'];if(o.includes(item))return say('You already have it.');G.s.cash-=cost;o.push(item);vendorSale(branch,cost);save();say(item+' purchased.')}
function buyAttachment(slot,value,base,branch,quote){const owner=G.s,w=owner.weapon;if(!FIREARMS.includes(w)||!(owner.owned||[]).includes(w))return say('Buy and equip a game item first.');const check=gearCheck(branch);if(!check.ok)return say(check.reason+'. No money deducted.');if(owner.attachments?.[w]?.[slot]===value)return say('That upgrade is already installed.');panel('Confirm fictional game purchase',value+' · $'+quote.price+' · '+quote.quality,[['Confirm game purchase',()=>{if(G.s!==owner||owner.weapon!==w)return;payStock(branch,base,quote,w+' · '+value,1,()=>{owner.attachments??={};owner.attachments[w]??={optic:'Iron Sights'};owner.attachments[w][slot]=value},()=>owner.weapon===w&&owner.attachments?.[w]?.[slot]!==value)}],['Return to shop',()=>shop(branch)]])}
G.hooks.push((dt,t)=>{cool-=dt;const h=(G.car?.g||G.ride?.g||G.hero).position;hitBtn.hidden=swapBtn.hidden=true;G.combatLabel=context().label;G.s.ammo=ammoFor();
 const held=G.car||G.ride||G.swim||G.heroDown?'':G.s.weapon;if(held&&weaponProfile(held)&&!models[held])attachHeldModel(held);for(const k in models)models[k].visible=k===held&&k!=='Umbrella';if(models[held]&&held!=='Umbrella'&&!G.swim&&!G.heroDown){const idle=Math.sin(t*1.35)*.035,two=twoHanded(held);G.hero.arms[1].rotation.x=(held==='Bat'?-.7:two?-1.05:-1.35)+idle;G.hero.arms[0].rotation.x=two?-.95+idle*.5:0;G.hero.arms[0].rotation.y=two?-.28:0;G.hero.arms[0].rotation.z=two?-.12:0;const art=models[held].userData.cityAsset;const a=G.hero.h7?.arms[1],arm=G.hero.arms[1];if(a){a.elbow.rotation.x=0;a.wrist.rotation.x=0;models[held].position.copy(arm.worldToLocal(a.grip.getWorldPosition(new T.Vector3())));}else models[held].position.set(0,-.71,0);models[held].rotation.x=art?-Math.PI/2-arm.rotation.x:0;models[held].rotation.z=Math.sin(t*1.35)*.008;G.recoil=Math.max(0,(G.recoil||0)-dt*5)}if(swing>0){swing-=dt;if(!fists[G.s.weapon]?.gun){G.hero.arms[1].rotation.x=-1.6;G.h7StrikeUntil=(G.h7Time||0)+.26}}if(shotT>0&&(shotT-=dt)<=0)tracer.visible=false;
 if(!G.car&&!G.ride){const d=PLACES.guns.door;if(Math.hypot(d.x-h.x,d.z-h.z)<4.5)G.action={label:'Shop',run:shop}}
 let near=null,nd=7;for(const n of G.people||[]){const p=n.g.position;
  if(n.dead||n.wrapped||n.generic||!n.g.parent||n.g.visible===false)continue;
  if(n.down){if(n.emergencyCase||n.emergencyCarried||n.hp<=0)continue;if((n.down-=dt)<=0){n.down=0;n.g.rotation.x=0;p.y=G.habitatFloors?.active?.y??G.landHeight?.(p.x,p.z)??0;n.tx=p.x;n.tz=p.z;if(n.hp>=100)G.injury?.clear(n);delete n.damageSource}continue}
  const dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;
  if(n.angry&&n.armed&&G.cover?.npcStep(n,dt,t,d<16&&!G.car&&!G.ride&&!!G.isViolent?.()))continue;
  if(n.angry&&n.armed&&d<16&&!G.car&&!G.ride&&G.los(p,h)){const beat=G.cover?.ready(n,h,dt);if(beat?.fire){G.traffic?.noteDanger?.(p);G.cityAudio?.sfx('gun','Pistol',p);if(beat.hit&&!G.cover.blockedByCover(p,h)){G.injury.damagePlayer(9,{source:'npc',actorId:n.rid,region:'core',from:p,message:'You were injured.'});say('Shots! You are hit.',1)}else say('A shot flies past.',1)}continue}if(n.angry&&n.armed)G.cover?.npcStep(n,0,t,false);
  if(n.angry){if(d>24||G.car||G.ride){n.angry=false;n.tx=p.x;n.tz=p.z;continue}n.g.rotation.y=Math.atan2(dx,dz);if(d>1.6)move(p,dx/d*5.5*dt*(G.injury?.moveScale(n)??1),dz/d*5.5*dt*(G.injury?.moveScale(n)??1));walk(n.g,d>1.6,t);n.cool=(n.cool||0)-dt;n.g.arms[1].rotation.x=n.cool>.7?-1.6:-.9;if(d<=1.9&&n.cool<=0&&G.los(p,h)){n.cool=1;G.injury.damagePlayer(5,{source:'npc',actorId:n.rid,region:'core',from:p,message:'You got knocked out.'});say('You got hit!',1);G.report?.('assault',n,n.g.position);G.events?.emit('crime',{stars:1,why:`${n.name||'An NPC'} assaulted the player.`,source:'npc-assault'});G.events?.emit('assault',{attacker:n,victim:'player',position:{x:h.x,z:h.z}});if(G.s.hp<=0){n.angry=false;G.hospital?.('You got knocked out.')}}}
  else if(d<nd){nd=d;near=n}}
 if((quiet-=dt)<0&&near){bark(near,pick(barks));quiet=5+Math.random()*6}
 if((G.s.hp??100)>0&&(G.s.hp??100)<100&&!G.emergencyServices?.playerWaiting&&!G.heroDown&&!G.injury?.state(G.hero)&&!(G.people||[]).some(n=>n.angry))G.s.hp=Math.min(100,(G.s.hp??100)+dt*2);
 bubbleT-=dt;bubble.hidden=bubbleT<=0||!speaker;if(!bubble.hidden){const v=G.combatPosition(speaker);v.y+=2.8;v.project(G.camera);bubble.hidden=v.z>1;bubble.style.left=(v.x*.5+.5)*innerWidth+'px';bubble.style.top=(.5-v.y*.5)*innerHeight+'px'}});

/* ---------- visible, hand-fitted third-person weapon models ---------- */
const part=(g,c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,metalness:.35,roughness:.55}));m.position.set(x,y,z);g.add(m);return m};
const models={};
function makeModel(name){
 const g=new T.Group(),metal='#3d4b5a',steel='#77899a',dark='#171d27',poly='#252e3b',wood='#8b6847',accent='#39aee8';
 const p=(partName,c,x,y,z,w,h,d)=>{const m=part(g,c,x,y,z,w,h,d);m.name=partName;return m};
 const rail=(z,len)=>{p('top-rail',dark,0,.055,z,.12,.055,len);for(let i=0;i<5;i++)p('rail-notch-'+i,steel,0,.09,z-len*.42+i*len*.21,.16,.025,.035)};
 if(name==='Knife'){p('stylized-handle',dark,0,-.10,0,.12,.22,.13);p('stylized-blade',steel,0,.08,0,.075,.27,.055);return g}
 if(name==='Bat'){p('wood-bat',wood,0,-.38,.12,.16,.16,1.05);p('taped-grip',dark,0,-.12,.12,.18,.18,.2);p('barrel-cap','#c9a36c',0,.14,.12,.21,.21,.24);return g}
 if(name==='Umbrella'){p('umbrella-shaft','#525e6b',0,-.3,.08,.055,.055,.82);p('umbrella-canopy','#202a38',0,.12,.08,.62,.12,.62);p('umbrella-handle','#aebdca',0,-.68,.08,.17,.16,.2);return g}
 if(name==='Pistol'){
  p('pistol-slide',metal,0,-.015,-.29,.2,.17,.58);p('pistol-barrel',steel,0,-.005,-.67,.095,.085,.23);p('pistol-frame',poly,0,-.14,-.22,.18,.14,.47);p('pistol-grip',dark,0,-.34,.015,.15,.34,.19);p('pistol-mag-base',steel,0,-.51,.04,.17,.045,.22);p('pistol-trigger-guard',dark,0,-.25,-.12,.16,.045,.2);p('pistol-trigger',steel,0,-.28,-.2,.035,.1,.04);p('pistol-front-sight',dark,0,.09,-.55,.055,.045,.07);p('pistol-rear-sight',dark,0,.09,-.04,.12,.045,.06);p('pistol-slide-serration-a',dark,-.105,.0,-.04,.018,.11,.07);p('pistol-slide-serration-b',dark,.105,.0,-.04,.018,.11,.07);
 }else if(name==='Revolver'){
  p('revolver-barrel',steel,0,-.005,-.56,.13,.13,.62);p('revolver-muzzle',dark,0,-.005,-.9,.15,.15,.08);p('revolver-frame',metal,0,-.13,-.2,.22,.19,.35);p('revolver-cylinder',steel,0,-.12,-.36,.25,.22,.24);p('revolver-cylinder-band',dark,0,-.12,-.24,.26,.235,.035);p('revolver-grip',wood,0,-.34,.035,.16,.34,.2);p('revolver-trigger-guard',dark,0,-.27,-.08,.18,.05,.17);p('revolver-trigger',steel,0,-.3,-.13,.035,.09,.04);p('revolver-hammer',dark,0,.005,.0,.09,.13,.09);p('revolver-front-sight',dark,0,.09,-.79,.05,.045,.07);
 }else if(name==='Uzi'){
  p('uzi-receiver',metal,0,-.07,-.28,.27,.22,.58);p('uzi-upper-cover',steel,0,.055,-.3,.25,.045,.52);p('uzi-barrel',steel,0,-.045,-.69,.095,.095,.28);p('uzi-muzzle',dark,0,-.045,-.84,.14,.12,.07);p('uzi-vertical-magazine',dark,0,-.32,-.12,.17,.39,.19);p('uzi-mag-floorplate',steel,0,-.52,-.12,.19,.045,.21);p('uzi-pistol-grip',poly,0,-.34,.12,.16,.31,.17);p('uzi-rear-stock',dark,0,-.08,.22,.22,.17,.34);p('uzi-front-sight',dark,0,.12,-.58,.055,.07,.06);rail(-.3,.48);
 }else if(name==='SMG'){
  p('smg-receiver',metal,0,-.07,-.25,.25,.2,.64);p('smg-handguard',poly,0,-.065,-.56,.21,.18,.34);p('smg-barrel',steel,0,-.035,-.78,.09,.09,.32);p('smg-muzzle',dark,0,-.035,-.96,.14,.12,.09);p('smg-magazine',dark,0,-.31,-.18,.15,.36,.2);p('smg-mag-floorplate',steel,0,-.5,-.18,.17,.04,.21);p('smg-grip',poly,0,-.32,.08,.16,.29,.17);p('smg-folding-stock',dark,0,-.08,.3,.2,.16,.46);p('smg-foregrip',dark,0,-.24,-.53,.12,.2,.14);p('smg-optic',accent,0,.14,-.24,.15,.12,.2);rail(-.3,.62);
 }else if(name==='Shotgun'){
  p('shotgun-wood-stock',wood,0,-.12,.47,.2,.2,.58);p('shotgun-receiver',metal,0,-.1,-.1,.22,.2,.38);p('shotgun-barrel',steel,0,-.015,-.68,.105,.105,.98);p('shotgun-muzzle',dark,0,-.015,-1.18,.15,.14,.08);p('shotgun-tube-magazine',dark,0,-.17,-.65,.085,.085,.9);p('shotgun-pump',wood,0,-.19,-.48,.17,.16,.32);p('shotgun-grip',wood,0,-.32,.05,.16,.3,.18);p('shotgun-trigger-guard',dark,0,-.27,-.08,.18,.045,.18);p('shotgun-front-bead',steel,0,.07,-1.04,.04,.045,.05);
 }else if(name==='Carbine'){
  p('carbine-adjustable-stock',dark,0,-.09,.48,.2,.18,.54);p('carbine-buffer-tube',steel,0,-.06,.2,.14,.12,.28);p('carbine-receiver',metal,0,-.08,-.12,.23,.2,.46);p('carbine-handguard',poly,0,-.055,-.53,.19,.18,.43);p('carbine-barrel',steel,0,-.02,-.93,.08,.08,.48);p('carbine-muzzle',dark,0,-.02,-1.19,.13,.12,.12);p('carbine-magazine',dark,0,-.32,-.12,.15,.42,.22);p('carbine-mag-floorplate',steel,0,-.54,-.12,.17,.04,.23);p('carbine-pistol-grip',poly,0,-.31,.08,.16,.3,.17);p('carbine-optic',accent,0,.13,-.19,.17,.12,.2);p('carbine-front-sight',dark,0,.1,-.82,.06,.11,.06);p('carbine-rear-sight',dark,0,.1,-.02,.06,.11,.06);rail(-.3,.76);
 }
 return g
}
function attachHeldModel(n){if(models[n])return models[n];const m=models[n]=makeModel(weaponProfile(n)?.art||n);m.visible=false;m.name='fictional-prop:'+n;m.position.set(0,-.16,-.12);G.hero.arms[1].add(m);replaceCityWeaponArt(m,n);return m}
for(const n of ['Bat','Knife','Pistol','Revolver','Uzi','SMG','Shotgun','Carbine','Umbrella'])attachHeldModel(n);
// Carried props are visibly stylized inventory badges on the H7 game rig,
// not functional weapon models or real-world mounting/concealment instructions.
// A selected item remains in the existing hand/aim renderer; never draw that
// same item on the body simultaneously. Body props are hidden while seated.
const carryGeo=new T.BoxGeometry(1,1,1),carryMats={case:new T.MeshStandardMaterial({color:'#344a60',roughness:.78}),stripe:new T.MeshStandardMaterial({color:'#d1a452',roughness:.7}),tag:new T.MeshStandardMaterial({color:'#8ac8ce',roughness:.7})},carryGroups=new Map(),carryLabels=new Map();
function carryLabel(name){if(carryLabels.has(name))return carryLabels.get(name);const cv=document.createElement('canvas');cv.width=128;cv.height=48;const c=cv.getContext('2d');c.fillStyle='#263748';c.fillRect(0,0,128,48);c.fillStyle='#a7dce3';c.font='bold 21px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(name,64,24,118);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tx,side:T.DoubleSide});carryLabels.set(name,m);return m}
const badgePlane=new T.PlaneGeometry(.31,.12);
function carryPiece(g,mat,x,y,z,w,h,d){const m=new T.Mesh(carryGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
function carryBadge(actor,slot){const g=new T.Group();g.name='Game equipment badge · '+slot;g.userData.cityCarrySlot=slot;const long=slot==='back';carryPiece(g,carryMats.case,0,0,0,long?.23:.19,long?.96:.28,.12);carryPiece(g,carryMats.stripe,0,long?.32:.08,-.07,long?.24:.20,.085,.05);carryPiece(g,carryMats.tag,0,long?-.32:-.085,-.07,.16,.065,.04);const label=new T.Mesh(badgePlane,carryLabel('Gear'));label.position.set(0,0,-.079);label.rotation.y=Math.PI;label.scale.setScalar(long?1:.7);g.add(label);g._badgeLabel=label;if(long)g.rotation.z=-.26;actor.add(g);g.visible=false;return g}
function equipBadge(actor,slot,name,wornBag=false){let state=carryGroups.get(actor);if(!state){if(!name)return;state={};carryGroups.set(actor,state)}let g=state[slot];if(!g&&name)g=state[slot]=carryBadge(actor,slot);if(!g)return;g.visible=!!name;if(!name)return;g.userData.item=name;g._badgeLabel.material=carryLabel(name);if(slot==='back')g.position.set(.26,1.41,wornBag?-.58:-.27);else g.position.set(.35,.90,-.10)}
let carryClock=0;
function updateCarry(dt){const s=G.s,state=carriedGameGear(s),seated=!!(G.car||G.ride||G.hero.userData.cityVehicleSeat),hide=seated||G.swim||G.heroDown;equipBadge(G.hero,'back',hide?null:state.back,!!s.bag);equipBadge(G.hero,'hip',hide?null:state.hip);if((carryClock-=dt)>0)return;carryClock=.35;const p=(G.car?.g||G.ride?.g||G.hero).position,near=(G.people||[]).filter(n=>n.g?.parent===G.scene&&n.g.visible!==false&&!n.vehicle&&!n.down&&!n.dead&&(n.armed||n.cop)&&Math.hypot(n.g.position.x-p.x,n.g.position.z-p.z)<45).slice(0,24),desired=new Set(near.map(n=>n.g));for(const n of near)equipBadge(n.g,'hip',n.cop?'Duty gear':'Gear');for(const [actor,state] of carryGroups){if(actor===G.hero||desired.has(actor))continue;for(const g of Object.values(state))g.removeFromParent();carryGroups.delete(actor)}}
G.hooks.push(updateCarry);G.carryVisual={update:updateCarry,state:actor=>{const s=carryGroups.get(actor||G.hero)||{};return Object.fromEntries(Object.entries(s).map(([k,g])=>[k,{item:g.userData.item,visible:g.visible,group:g}]))},get activeActors(){return carryGroups.size}};
/* ---------- San Andreas style weapon wheel ---------- */
const wheel=document.createElement('div');wheel.hidden=true;wheel.style.cssText='position:fixed;inset:0;z-index:16;background:#000a';document.body.append(wheel);
const ICON={Fists:'👊',Bat:'🏏',Pistol:'🔫',Revolver:'🎯',Uzi:'💥',SMG:'⚡',Shotgun:'🛡️',Carbine:'🎯',Umbrella:'☂️'};
swapBtn.onclick=()=>{if(G.car||!G.playing)return;const own=G.s.owned||['Fists'],names=Object.keys(ICON);wheel.replaceChildren();
 const mid=document.createElement('div');mid.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;font:800 13px system-ui';mid.innerHTML=`${G.s.weapon||'Fists'}<br>Ammo ${ammoFor()}`;wheel.append(mid);
 names.forEach((n,i)=>{const a=i/names.length*6.283-1.571,b=document.createElement('button'),has=own.includes(n);b.style.cssText=`position:absolute;left:calc(50% + ${Math.cos(a)*120}px - 40px);top:calc(50% + ${Math.sin(a)*120}px - 40px);width:80px;height:80px;border-radius:50%;font-size:12px;opacity:${has?1:.4};border:3px solid ${n===(G.s.weapon||'Fists')?'#ffc93c':'#fff5'}`;b.innerHTML=`<span style="font-size:26px">${ICON[n]}</span><br>${n}`;b.onclick=e=>{e.stopPropagation();if(!has)return say('Buy the '+n+' at Ammo & Supply (orange light).');G.s.weapon=n;wheel.hidden=true;save()};wheel.append(b)});
 wheel.hidden=false};
wheel.onclick=()=>wheel.hidden=true;G.openWheel=()=>swapBtn.onclick();
/* ---------- the gun store you can see from anywhere ---------- */
{const d=PLACES.guns.door,col=new T.Mesh(new T.CylinderGeometry(.9,.9,44,10,1,true),new T.MeshBasicMaterial({color:'#ff8a3d',transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false,fog:false}));col.position.set(d.x,28,d.z);G.scene.add(col)}
/* ---------- Manual first-person practice lane: real scene targets, no touch-to-score UI. ---------- */
let practice=null;
const rangeStyle=document.createElement('style');rangeStyle.textContent='.city-range-active #mission,.city-range-active #hud,.city-range-active #radar,.city-range-active #moreBtn{display:none!important}.city-range-active #say{display:none!important}';document.head.append(rangeStyle);
const rangeHud=document.createElement('div');rangeHud.id='cityRangeHud';rangeHud.hidden=true;rangeHud.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:12;background:#0a1426e8;border:1px solid #89a9c7;border-radius:12px;padding:10px;color:#fff;font:800 12px system-ui;text-align:center;max-width:58vw;pointer-events:none';document.body.append(rangeHud);
const leaveBtn=document.createElement('button');leaveBtn.id='cityRangeLeave';leaveBtn.textContent='Leave range';leaveBtn.hidden=true;leaveBtn.style.cssText='position:fixed;left:12px;bottom:148px;z-index:12;min-height:40px';document.body.append(leaveBtn);
function status(){if(!practice)return;rangeHud.textContent='MANUAL RANGE  ·  '+practice.hits+' hits / '+practice.shots+' shots  ·  '+(20-practice.shots)+' practice rounds  ·  '+Math.ceil(practice.left)+'s  |  Drag to aim • Shoot to fire'}
function range(){if(!G.rangeRoom)return say('Walk to the back door to enter the practice range.');if(G.s.cash<5)return say('The range costs $5.');if(practice||G.car||G.ride||!G.playing)return;
 const r=G.rangeRoom,shop=G.cityOverhaul?.namedRooms.get('guns');if(!shop||Math.abs(G.hero.position.x-shop.x)>shop.w)return say('Enter Ammo & Supply and use the rear range door.');
 G.s.cash-=5;practice={state:G.s,prior:G.firstPerson,shots:0,hits:0,left:45,targetIndex:0,returnPoint:{x:shop.x+6.1,z:-5.4},flash:0,target:r.targets[0]};save();
 G.hero.position.set(r.x,0,5.5);G.hero.rotation.y=Math.PI;G.firstPerson=true;G.setCameraLook?.(Math.PI,0);G.camera.position.set(r.x,1.62,5.5);G.camera.lookAt(r.x,1.62,-8);G.resetMovement?.();G.clearNPCSelection?.();G.aiming=true;
 for(let i=0;i<r.targets.length;i++)r.targets[i].visible=i===0;rangeHud.hidden=leaveBtn.hidden=false;document.body.classList.add('city-range-active');status()
}
function finishRange(reward=true){if(!practice)return;const p=practice;practice=null;const earned=reward&&p.hits>=10?p.hits*2:0;if(p.state===G.s){G.hero.position.set(p.returnPoint.x,0,p.returnPoint.z);G.firstPerson=p.prior;G.aiming=false;G.resetMovement?.();G.s.cash+=earned;G.s.rangeBest=Math.max(G.s.rangeBest||0,p.hits);save();if(reward)say('Practice complete: '+p.hits+'/'+p.shots+' hits. '+(earned?'Reward $'+earned:'10 hits to earn a reward.'),5)}rangeHud.hidden=leaveBtn.hidden=true;document.body.classList.remove('city-range-active');for(const t of G.rangeRoom?.targets||[])t.visible=true}
leaveBtn.onclick=()=>finishRange();
addEventListener('keydown',e=>{if(e.key==='Escape'&&practice){e.stopImmediatePropagation();finishRange()}},true);
function practiceShot(){if(!practice||practice.shots>=20)return false;const p=practice,ray=G.aimRay?.();if(!ray)return false;p.shots++;
 const raycast=new T.Raycaster(ray.origin,ray.direction,.15,40);p.target.updateMatrixWorld(true);const contacts=raycast.intersectObjects([p.target],true).filter(hit=>hit.object.userData.practiceFace);
 const end=contacts[0]?.point||ray.at(22,new T.Vector3());tracer.geometry.setFromPoints([ray.origin.clone().addScaledVector(ray.direction,.7),end]);tracer.visible=true;shotT=.11;
 if(contacts.length){p.hits++;p.flash=.18;p.target.visible=false;const items=G.rangeRoom.targets;p.targetIndex=(p.targetIndex+1+(p.hits%2))%items.length;p.target=items[p.targetIndex];p.target.visible=true;G.cityAudio?.sfx('impact',{material:'metal'},contacts[0].point)}
 status();if(p.shots>=20)G.deferWorld?.(300,()=>{if(practice===p)finishRange()});return true
}
G.range={get active(){return !!practice},get stats(){return practice?{hits:practice.hits,shots:practice.shots,left:practice.left}:null},open:range,shoot:practiceShot,finish:finishRange};
G.hooks.push((dt,t)=>{if(!practice)return;if(practice.state!==G.s){finishRange(false);return}if(!G.playing)return;practice.left-=dt;
 const r=G.rangeRoom;if(Math.hypot(G.hero.position.x-r.x,G.hero.position.z-r.z)>r.w+r.d){finishRange(false);return}
 // Targets slide on their rail. No NPC selection or assisted aim is used during this practice.
 practice.target.position.x=Math.sin(t*.8+practice.targetIndex*1.6)*.9+(practice.targetIndex-1)*3.3;
 if(practice.left<=0){finishRange();return}status()
});
