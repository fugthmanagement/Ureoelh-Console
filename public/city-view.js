import './city-vehicle-fx.js?v=324';
import {createUmbrella,sampleUmbrella} from './city-umbrella.js?v=324';
// H7 embodied first-person view: the same anatomical arm builder, two-bone
// joints, actual gait/strike state, and camera grip anchors for game props.
import * as T from './vendor/three.module.js';
import {weaponProfile} from './city-weapon-catalog.js?v=324';
import {replaceCityWeaponArt,CITY_WEAPON_ART} from './city-weapon-art.js?v=324';
import {makeH7ViewArms,reachH7View} from './city-h7.js?v=324';
import {G,save,say,panel} from './city3d.js?v=324';
const button=document.createElement('button');button.id='cityViewToggle';button.textContent='1P';button.title='Toggle first-person / third-person view';
button.style.cssText='position:fixed;right:12px;top:54px;z-index:7;min-width:58px;height:42px;border-radius:12px;background:#071a2bef;border:1px solid #39e8ff;color:#fff;font:800 13px system-ui';document.body.append(button);
const mirrorButton=document.createElement('button');mirrorButton.id='cityVehicleMirror';mirrorButton.textContent='🪞 Car mirror';mirrorButton.hidden=true;mirrorButton.title='Use the vanity mirror while safely seated and stopped';document.body.append(mirrorButton);
const css=document.createElement('style');css.textContent='body.city-car-grooming-view #hud,body.city-car-grooming-view #say,body.city-car-grooming-view #mission,body.city-car-grooming-view #acts,body.city-car-grooming-view #stick,body.city-car-grooming-view #drive,body.city-car-grooming-view #moreBtn,body.city-car-grooming-view #weaponBtn,body.city-car-grooming-view #tray,body.city-car-grooming-view #radar{visibility:hidden!important}#panel.city-car-grooming{max-height:90vh;width:min(280px,39vw);left:auto;right:12px;transform:none;bottom:14px;z-index:15}#panel.city-car-grooming button{font-size:12px;padding:9px 6px}@media(orientation:portrait){#panel.city-car-grooming{width:94vw;left:3vw;right:auto;max-height:42vh}}';document.head.append(css);
G.firstPerson=!!G.s.firstPerson;G.aiming=!!G.aiming;
const rig=new T.Group();rig.name='Maverick first-person arms and weapon';G.camera.add(rig);
const view=makeH7ViewArms(G.hero);rig.add(view.root);
const handMarker=new T.Object3D();handMarker.name='Maverick first-person right grip';rig.add(handMarker);
const leftMarker=new T.Object3D();leftMarker.name='Maverick first-person left grip';rig.add(leftMarker);
const metal=new T.MeshStandardMaterial({color:'#394653',metalness:.7,roughness:.35}),dark=new T.MeshStandardMaterial({color:'#171d27',metalness:.25,roughness:.6}),wood=new T.MeshStandardMaterial({color:'#866344',roughness:.8}),glass=new T.MeshBasicMaterial({color:'#46e6ff',transparent:true,opacity:.65});
const box=(p,m,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
const cyl=(p,m,x,y,z,r,l)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,l,12),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);p.add(o);return o};
function makeWeapon(name,optic){const g=new T.Group();if(name==='Fists')return g;if(name==='Knife'){box(g,dark,0,-.04,-.20,.10,.14,.22);box(g,metal,0,-.04,-.40,.07,.075,.27);return g}if(name==='Bat'){cyl(g,wood,0,-.04,-.63,.065,.8);box(g,dark,0,-.04,-.25,.12,.12,.12);return g}if(name==='Umbrella')return createUmbrella(G.s.umColor||'#45e6ff')
 const category=weaponProfile(name)?.category,long=['Shotgun','Rifle','LMG','Sniper'].includes(category),smg=category==='SMG';box(g,metal,0,-.08,-.42,smg?.3:.23,.17,long?1.05:smg?.8:.56);cyl(g,dark,0,-.055,-.84,long?.045:.032,long?.55:.38);box(g,dark,0,-.2,-.38,.13,.28,.2);box(g,metal,0,-.08,-.13,.14,.09,.12);if(name==='Revolver')box(g,dark,0,-.08,-.28,.23,.19,.22);if(long)box(g,wood,0,-.08,.02,.22,.2,.48);
 // Iron sights are built in on every firearm; paid optics are optional.
 box(g,dark,-.055,.035,-.34,.045,.08,.08);box(g,dark,.055,.035,-.34,.045,.08,.08);box(g,metal,0,.045,-.87,.055,.1,.07);
 const baseChildren=new Set(g.children);if(optic==='Red Dot'||optic==='2× Scope'||optic==='Holographic'){box(g,metal,0,.11,-.48,.19,.13,.26);const lens=new T.Mesh(new T.CylinderGeometry(.065,.065,.015,16),glass);lens.rotation.x=Math.PI/2;lens.position.set(0,.12,-.61);g.add(lens);if(optic==='Red Dot'||optic==='Holographic'){const dot=new T.Mesh(new T.SphereGeometry(.012,8,8),new T.MeshBasicMaterial({color:'#ff3131'}));dot.position.set(0,.12,-.62);g.add(dot)}if(optic==='2× Scope')box(g,dark,0,.12,-.48,.23,.16,.42)}
 const keep=g.children.filter(o=>!baseChildren.has(o));for(const child of g.children){child.position.y+=.2;child.position.z+=.38}
 replaceCityWeaponArt(g,name,{firstPerson:true,keep});g.userData.fictionalGrip=true;return g}

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,deltaAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const up=V(0,1,0),forward=V(0,0,-1);let active='',model=null,lastPose=-1,lastSwing=-1,strikeAt=-Infinity,strikeKind='melee',motion=0,bob=0,lastFoot=null,lastAnchor=null,hiddenHero=false;
let cabin=null,inspectCar=null,inspectMirrorId=null;
const currentVehicle=()=>G.car||G.ride||null,down=()=>!!G.heroDown||!!G.ragdoll?.bodies?.has(G.hero);
function permitted(){return G.playing&&G.firstPerson&&!G.aircraft?.active&&!G.cinematicInputLocked?.()&&!G.storySceneActive&&!G.minigameActive&&!G.carjack?.active&&!down()&&!document.body.classList.contains('ks-scene')}
function seated(){const c=currentVehicle();return c&&G.hero.parent===c.g&&!c.dead&&!c.sinking&&!c.sunk?c:null}
function viewActive(){return permitted()&&(!currentVehicle()||!!seated())}
function parked(c){return !!(viewActive()&&c&&c===seated()&&!c.kind?.bike&&!G.phoneOpen&&!G.wheelOpen&&Math.max(Math.abs(c.v||0),Math.abs(c.roll||0),Math.abs(c.impactV||0))<.35)}
function inspection(){const p=document.getElementById('panel');return inspectCar&&p&&!p.hidden&&p.classList.contains('city-car-grooming')&&p.querySelector('h3')?.textContent==='Car · vanity mirror'}
function clearInspect(close=false){const p=document.getElementById('panel');if(close&&inspection())p.hidden=true;p?.classList.remove('city-car-grooming');document.body.classList.remove('city-car-grooming-view');inspectCar=null;inspectMirrorId=null}
function canShowHero(){return !viewActive()||G.swim&&down()||document.body.classList.contains('h7-grooming-view')||G.storySceneActive}
function heroVisibility(){if(G.aircraft?.active){G.hero.visible=false;hiddenHero=false;return}// Restore only visibility controlled by this view, never another gameplay system.
 if(viewActive()&&!canShowHero()){G.hero.visible=false;hiddenHero=true}else if(hiddenHero){G.hero.visible=true;hiddenHero=false}
}
function refreshModel(){
 view.sync(G.hero);
 const actual=G.s.weapon||'Fists',held=G.range?.active?'Pistol':G.rain?.heroCarry&&['Fists','Umbrella'].includes(actual)?'Umbrella':actual==='Umbrella'&&!G.rain?.heroOpen?'Fists':actual;
 const name=currentVehicle()?'Fists':held,optic=G.s.attachments?.[name]?.optic||(weaponProfile(name)?.scope?'2× Scope':'Iron Sights');
 if(active===name+'|'+optic)return;
 active=name+'|'+optic;if(model){rig.remove(model);if(!model.userData.umbrella)model.traverse(o=>{if(o.isMesh&&!o.parent?.name?.startsWith('console-art:')&&!o.userData?.shared&&o.parent===model)o.geometry?.dispose()})}
 model=makeWeapon(name,optic);rig.add(model);model.visible=name!=='Fists';model.name='H7 held fictional prop · '+name;
}
function gripPoint(i){rig.updateWorldMatrix(true,true);return rig.worldToLocal(view.arms[i].grip.getWorldPosition(V()))}
function aimArm(i,shoulder,grip,axis,curl,pole=null,spread=0){reachH7View(view,i,{shoulder,wrist:grip.clone().addScaledVector(axis,-.082),pole,handAxis:axis,curl,spread})}
function propPose(t){
 const c=seated(),on=viewActive()&&!G.swim&&!inspection()&&!document.body.classList.contains('h7-grooming-view'),vehicle=c&&!c.kind?.bike;
 rig.visible=!!on;if(!on)return;
 const held=active.split('|')[0]||'Fists',isGun=!!CITY_WEAPON_ART[held],aim=G.aiming&&isGun;
 // Real displacement supplies motion, so a stuck joystick against a wall
 // does not falsely run the arm animation. The player's H7 gait phase supplies swing.
 const phase=G.hero.h7?.phase??t*9,step=motion*Math.sin(phase),idle=Math.sin(t*1.8)*.009;
 rig.position.set(0,0,0);rig.rotation.set(0,0,0);
 if(vehicle){model.visible=false;const cameraYaw=G.cameraYaw??c.g.rotation.y,angle=deltaAngle(cameraYaw,c.g.rotation.y);
  if(!cabin||Math.abs(angle)>.9){rig.visible=false;return}
  if(G.car===c){const motion=G.vehicleFeedback?.motion(c),reverse=motion?.reverse||0,theta=Math.PI-reverse*.8;const points=[V(.145*Math.cos(theta),.145*Math.sin(theta),0),V(.145,0,0)];
   for(let i=0;i<2;i++){const p=cabin.wheel.localToWorld(points[i]),shift=cabin.group.localToWorld(V(-.04,cabin.wheel.position.y-.12,.16));if(i&&reverse>.01)p.lerp(shift,reverse);const grip=rig.worldToLocal(p),shoulder=V(i?.28:-.28,-.43,.03);aimArm(i,shoulder,grip,V(0,-.22,-.98).normalize(),i&&reverse>.45?.38:.7)}
  }else{for(let i=0;i<2;i++){aimArm(i,V(i?.28:-.28,-.42,.05),V(i?.25:-.25,-.27,-.37),V(0,-.25,-.97).normalize(),.22)}}
  leftMarker.position.copy(gripPoint(0));handMarker.position.copy(gripPoint(1));return;
 }
 if(c?.kind?.bike){model.visible=false;const angle=deltaAngle(G.cameraYaw??c.g.rotation.y,c.g.rotation.y);if(G.car!==c||Math.abs(angle)>1){rig.visible=false;return}const targets=G.vehicleFeedback?.bikeGrips(c);if(!targets){rig.visible=false;return}for(let i=0;i<2;i++){const shoulder=rig.worldToLocal(G.hero.h7.arms[i].g.getWorldPosition(V())),grip=rig.worldToLocal(targets[i]);aimArm(i,shoulder,grip,V(0,-.20,-.98).normalize(),.82)}leftMarker.position.copy(gripPoint(0));handMarker.position.copy(gripPoint(1));return}
 const strike=Math.max(0,Math.min(1,(t-strikeAt)/.34)),pulse=t-strikeAt<.34?Math.sin(Math.PI*strike):0;
 const hPose=G.hero.h7?.poseUntil>t?G.hero.h7.pose:'idle',inspectionIdle=G.hero.h7?.idleInspection||0,stretchIdle=G.hero.h7?.idleStretch||0;
 for(let i=0;i<2;i++){
  const side=i?1:-1,swing=i?step:-step;
  let shoulder=V(side*.30,-.39+motion*.012*Math.cos(phase),.045),grip=V(side*.215,-.22+idle+swing*.034,-.465+swing*.065),axis=V(side*.07,-.15,-.985).normalize(),curl=.34+motion*.12;
  if(held==='Fists'){curl=G.combatUntil>performance.now()||pulse>.01?.91:.55;if(i&&pulse>.01){shoulder.z-=.085*pulse;grip.x-=.11*pulse;grip.y+=.10*pulse;grip.z-=.135*pulse}}
  else if(isGun){const kick=(G.recoil||0)*.045,target=V(aim?.015:.17,aim?-.105:-.205+idle*.42,-.47+kick);
   if(i){grip.copy(target);axis=V(0,-.36,-.93).normalize();curl=.86}
   else{grip.copy(target);grip.x-=.12;grip.y+=.015;grip.z-=Math.min(.16,(CITY_WEAPON_ART[held]?.[1]||.7)*.15);axis=V(.32,-.12,-.94).normalize();curl=.76}
  }else if(held==='Bat'||held==='Knife'||held==='Umbrella'){if(i){grip.set(.20,held==='Umbrella'&&!G.rain?.heroOpen?-.29:-.16+idle*.5,-.45);if((held==='Bat'||held==='Knife')&&pulse>.01){grip.y+=.08*pulse;grip.z-=.09*pulse;shoulder.z-=.06*pulse}axis=V(0,-.45,-.90).normalize();curl=.9}}
  if(hPose==='idle'&&!aim&&pulse<.01){if(held==='Fists'){grip.x+=side*.10*stretchIdle;grip.y+=.06*stretchIdle;grip.z+=.04*stretchIdle}else if(i||isGun){grip.y+=.09*inspectionIdle;grip.z+=.05*inspectionIdle;axis.y-=.25*inspectionIdle;axis.normalize()}}
  if(/^push|^forearm/.test(hPose)&&i===Number(!hPose.endsWith('-left'))){grip.set(side*.12,-.15,-.59);shoulder.z-=.04;curl=.10}
  else if(hPose==='fixture-wash'){grip.set(side*.09,-.27,-.40);axis=V(0,-.36,-.94).normalize();curl=.3}
  aimArm(i,shoulder,grip,axis,curl,null,isGun&&i?-.22:0)
 }
 leftMarker.position.copy(gripPoint(0));handMarker.position.copy(gripPoint(1));
 if(model){model.visible=held!=='Fists'&&(held!=='Umbrella'||!G.doorBusy&&!G.handsUp&&!G.phoneOpen&&hPose==='idle');model.position.copy(handMarker.position);if(held==='Umbrella')sampleUmbrella(model,G.rain?.visualProgress?.()||0,G.s.umColor||'#45e6ff');else model.rotation.set((G.recoil||0)*.05-((held==='Bat'||held==='Knife')?pulse*.65:0),0,held==='Bat'?-.28+Math.sin(t*1.6)*.02:0)}
}
function update(dt,t){
 if(t!==lastPose){lastPose=t;const p=G.hero.getWorldPosition(V()),d=lastFoot?p.distanceTo(lastFoot):0,velocity=!currentVehicle()&&d<2.2?d/Math.max(.01,dt):0;lastFoot=p;
  const want=G.hero.h7?.moving&&!down()?clamp(velocity/7,0,1):0;motion=mix(motion,want,1-Math.exp(-dt*11));bob=mix(bob,Math.sin((G.hero.h7?.phase||t*9)*2)*.016*motion,1-Math.exp(-dt*12));
  const serial=G.h7SwingSerial||0;if(serial!==lastSwing){if(lastSwing>=0){strikeAt=t;strikeKind=G.h7AttackPose?.kind||'melee'}lastSwing=serial}
  else if(!serial&&(G.h7StrikeUntil||0)>t&&t-strikeAt>.4){strikeAt=t}
 }
 button.hidden=!G.playing||!!G.cinematicInputLocked?.()||!!G.range?.active||!!G.carjack?.active||down();button.textContent=G.firstPerson?'3P':'1P';
 if(!viewActive()||!seated()||seated().kind?.bike){if(cabin)releaseCabin();if(inspectCar)clearInspect(true)}else if(cabin?.vehicle!==seated()&&G.cityFixtures?.attachMirror)createCabin(seated());
 if(inspection()&&!parked(inspectCar)){clearInspect(true);say('Mirror put away while moving.',1.8)}
 else if(!inspection()&&inspectCar)clearInspect(false);
 mirrorButton.hidden=!parked(seated())||!cabin?.mirror||!!G.cinematicInputLocked?.();
 document.body.classList.toggle('city-car-grooming-view',!!inspection());
 if(cabin){hideExterior(cabin);updateMirror(cabin)}
 heroVisibility();refreshModel();propPose(t);
}
// A single lightweight cabin proxy is attached to the actual occupied vehicle
// only in first person. The exterior GLB remains unchanged and is restored
// immediately upon leaving; this avoids viewing opaque outer body panels from
// inside and keeps all other cars' existing meshes and seat logic.
const interiorMats={dash:new T.MeshStandardMaterial({color:'#202a35',roughness:.86}),trim:new T.MeshStandardMaterial({color:'#56616b',roughness:.76}),seat:new T.MeshStandardMaterial({color:'#343b46',roughness:.9}),wheel:new T.MeshStandardMaterial({color:'#161b21',roughness:.9}),glass:new T.MeshBasicMaterial({color:'#86bcd3',transparent:true,opacity:.055,depthWrite:false}),screen:new T.MeshBasicMaterial({color:'#8fd8c9'})};
function createCabin(c){
 if(cabin)releaseCabin();const group=new T.Group();group.name='First-person occupied cabin';group.userData.cityFirstPersonCabin=true;c.g.add(group);
 const localHead=c.g.worldToLocal(G.hero.h7.head.getWorldPosition(V())),ey=localHead.y+.035,base=clamp(ey-.22,.25,1.0),width=1.76,roof=ey+.48;
 box(group,interiorMats.dash,0,base,.98,width,.20,.73);box(group,interiorMats.trim,0,base+.13,.97,width,.06,.68);
 box(group,interiorMats.dash,0,base- .09,1.64,1.85,.16,.77);
 for(const side of [-1,1]){box(group,interiorMats.seat,side*.85,base-.16,-.15,.11,.57,1.65);box(group,interiorMats.trim,side*.85,roof-.28,1.04,.10,.57,.10);box(group,interiorMats.trim,side*.85,roof-.28,-.81,.10,.57,.10);box(group,interiorMats.seat,side*.34,base-.34,-.03,.54,.21,.66);box(group,interiorMats.seat,side*.34,base-.07,-.38,.52,.53,.13)}
 box(group,interiorMats.trim,0,roof,0,1.74,.055,2.0);box(group,interiorMats.trim,0,base+.05,-.94,1.65,.11,.15);
 const windshield=new T.Mesh(new T.PlaneGeometry(1.54,.56),interiorMats.glass);windshield.material.side=T.DoubleSide;windshield.position.set(0,(base+roof)*.5+ .03,1.08);windshield.rotation.x=-.18;group.add(windshield);
 const wheel=new T.Group();wheel.name='Steering wheel';wheel.position.set(-.34,base+.10,.52);group.add(wheel);
 const rim=new T.Mesh(new T.TorusGeometry(.155,.028,8,24),interiorMats.wheel);wheel.add(rim);box(wheel,interiorMats.trim,0,0,0,.25,.035,.035);box(wheel,interiorMats.trim,0,0,0,.04,.22,.035);box(wheel,interiorMats.wheel,0,0,.025,.12,.09,.07);
 box(group,interiorMats.screen,-.34,base+.145,.80,.25,.054,.018);box(group,interiorMats.screen,.25,base+.125,.83,.24,.055,.02);
 const mirror=G.cityFixtures.attachMirror({parent:group,id:'vehicle:mirror:'+String(c.trafficId||c.g.id),vehicle:c,x:0,y:ey+.26,z:.74,width:.38,height:.15,keep:true,yaw:Math.PI,onGroom:()=>openMirror()});
 const frame=box(group,interiorMats.trim,0,ey+.26,.762,.405,.175,.025);frame.name='Rear-view/vanity mirror frame';
 cabin={vehicle:c,group,wheel,mirror,frame,hidden:new Map(),eyeY:ey};hideExterior(cabin);updateMirror(cabin);
}
function hideExterior(q){const c=q.vehicle,skin=c.g.userData.skin?.wrap;
 for(const o of c.g.children)if(o!==q.group&&(o===skin||o.isMesh&&!o.userData.cityFirstPersonCabin)){if(!q.hidden.has(o))q.hidden.set(o,o.visible);o.visible=false}}
function releaseCabin(){const q=cabin;if(!q)return;for(const [o,visible] of q.hidden)if(o.parent===q.vehicle.g)o.visible=visible;
 G.cityFixtures?.detach(q.group);const geometry=new Set();q.group.traverse(o=>{if(o.isMesh)geometry.add(o.geometry)});for(const g of geometry)g.dispose();
 q.group.removeFromParent();cabin=null}
function updateMirror(q){const m=q.mirror;if(!m||!m.mesh.parent)return;
 const c=q.vehicle,actual=c.g.worldToLocal(G.hero.h7.head.getWorldPosition(V()));q.group.position.y=actual.y+.035-q.eyeY;const head=q.group.worldToLocal(G.hero.h7.head.getWorldPosition(V())),fold=inspection()===true;
 const center=fold?V(head.x,head.y+.13,head.z+.62):V(0,q.eyeY+.26,.74),aim=V(head.x,head.y+.03,head.z);
 m.mesh.position.copy(center);m.mesh.scale.set(fold?1.62:1,fold?1.8:1,1);
 m.mesh.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(aim,center,up));
 q.frame.position.copy(center).add(V(0,0,.018));q.frame.quaternion.copy(m.mesh.quaternion);q.frame.scale.copy(m.mesh.scale);
 q.wheel.rotation.z=G.vehicleFeedback?.motion(c)?.wheel??(c.st||0)*.36;
}
function openMirror(){const c=seated();if(!parked(c)||!cabin?.mirror)return say('Stop safely in first-person before using the car mirror.',2),false;
 inspectCar=c;inspectMirrorId=cabin.mirror.id;
 const current=G.s.hairStyle||G.H7HairStyles[0];
 panel('Car · vanity mirror','Live reflection. Your seat and outfit stay the same. Parked vehicle only.',G.H7HairStyles.map(style=>[(current===style?'✓ ':'')+style,()=>{if(!parked(c))return clearInspect(true);G.setH7Hair(style);G.poseH7?.(G.hero,'groom-hair',1,2);save();openMirror()}]));
 document.getElementById('panel').classList.add('city-car-grooming');updateMirror(cabin);return true;
}
mirrorButton.onclick=openMirror;
function setFirstPerson(want=!G.firstPerson){if(!G.playing||G.range?.active||G.cinematicInputLocked?.()||G.carjack?.active||down())return false;
 const c=currentVehicle();G.firstPerson=!!want;G.s.firstPerson=G.firstPerson;
 const yaw=c?c.g.rotation.y+(want?0:Math.PI):(G.cameraYaw||0)+Math.PI;G.setCameraLook?.(yaw,G.cameraPitch||0);G.resetVehicleCinema?.();G.aiming=false;clearInspect(true);if(!want&&cabin)releaseCabin();save();button.textContent=want?'3P':'1P';say(want?'First-person view enabled.':'Third-person view enabled.',1.5);return true}
button.onclick=()=>setFirstPerson();
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='v'&&!e.repeat){e.preventDefault();button.click()}});
function camera(dt,at,yaw,pitch,interior){
 if(!viewActive())return false;
 const c=seated(),cam=G.camera,head=G.hero.h7.head.getWorldPosition(V());let eye;
 if(c){if(!c.kind?.bike&&(!cabin||cabin.vehicle!==c)&&G.cityFixtures?.attachMirror)createCabin(c);
  eye=head.add(V(0,.035,0));if(inspection()&&cabin?.mirror){updateMirror(cabin);cam.position.copy(eye);cam.lookAt(cabin.mirror.mesh.getWorldPosition(V()));return true}
 }else{
  eye=G.hero.position.clone();eye.y=G.swim?Math.max(G.waterSurface+.12,G.hero.position.y+(G.swim==='moving'?.9:1.62)):head.y+.035+bob;
  if(interior&&!interior.roof)eye.y=clamp(eye.y,interior.y+.26,interior.y+interior.ceilingHeight-.23);
  // Body heading and gaze are resolved by the locomotion controller, not camera rendering.
 }
 // No trailing position interpolation through walls, stairwells, elevators or
 // moving vehicles. Only the small gait bob above is smoothed.
 const angle=c?clamp(deltaAngle(yaw,c.g.rotation.y),-1.5,1.5)+c.g.rotation.y:yaw,vertical=clamp(pitch,c?-.42:-1.10,c?.kind?.bike ? .80 : c ? .80 : 1.10);
 cam.position.copy(eye);cam.lookAt(eye.clone().add(V(Math.sin(angle)*Math.cos(vertical),Math.sin(vertical),Math.cos(angle)*Math.cos(vertical)).multiplyScalar(20)));return true
}
G.firstPersonView={camera,update,active:viewActive,set:setFirstPerson,openMirror,parked:()=>parked(seated()),get vehicle(){return seated()},get vehicleMirror(){return cabin?.mirror||null},get cabin(){return cabin},rig,arms:view.arms,get motion(){return motion},get strikeAt(){return strikeAt},get inspect(){return !!inspection()}};
G.hooks.push((dt,t)=>update(dt,t));
