// H7 (Humanoid Seven): one authored, articulated block rig for every City resident.
// All geometry is procedural primitive geometry; no imported character files or fallback avatars.
import * as T from './vendor/three.module.js';
const unit=new T.BoxGeometry(1,1,1),mats=new Map();
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return mats.get(c)};
const pick=a=>a[Math.random()*a.length|0];
const groups=(p,name,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g};
const cube=(p,name,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mat(c));m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const styles=Object.freeze(['Loose dreads','Tied-back dreads','Middle-part dreads','Half-up dreads']);
export const H7_HAIR_STYLES=styles;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safeHair=s=>styles.includes(s)?s:styles[0];

function fingers(p,skin,side,name,detail){
 const palm=cube(p,name+' palm',skin,0,-.065,0,.15,.13,.135),digits=groups(p,name+' digits',0,-.116,0);
 detail.push(digits);const list=[];
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.034,d=groups(digits,name+' finger '+i,x,0,.012),length=[.075,.088,.082,.064][i];
  cube(d,'proximal',skin,0,-length*.24,0,.027,length*.53,.038);
  const end=groups(d,'distal',0,-length*.48,0);cube(end,'tip',skin,0,-length*.25,0,.026,length*.53,.036);
  list.push({base:d,end});
 }
 const thumb=groups(digits,name+' thumb',-.075*side,.038,.005);thumb.rotation.z=-side*.68;
 cube(thumb,'thumb base',skin,0,-.035,0,.04,.07,.047);
 const tip=groups(thumb,'thumb tip',0,-.06,0);cube(tip,'thumb tip block',skin,0,-.025,0,.037,.05,.04);
 return {palm,fingers:list,thumb,thumbTip:tip};
}
function arm(root,profile,side,detail){
 const name=side<0?'left':'right',g=groups(root,name+' shoulder',side*.40,1.65,0);
 cube(g,name+' upper arm',profile.shirt,0,-.16,0,.19,.32,.18);
 // Keep the legacy arm child 1 skin material available for view and clothing consumers.
 cube(g,name+' elbow joint',profile.skin,0,-.315,0,.15,.105,.15);
 const elbow=groups(g,name+' elbow',0,-.32,0);
 cube(elbow,name+' forearm',profile.skin,0,-.13,0,.15,.27,.15);
 const wrist=groups(elbow,name+' wrist',0,-.267,0);
 cube(wrist,name+' wrist block',profile.skin,0,-.014,0,.12,.07,.125);
 const hand=fingers(wrist,profile.skin,side,name,detail);
 const grip=groups(wrist,name+' grip',0,-.082,0);
 return {g,elbow,wrist,grip,...hand};
}
function leg(root,profile,side,detail){
 const name=side<0?'left':'right',g=groups(root,name+' hip',side*.165,.89,0);
 cube(g,name+' thigh',profile.pants,0,-.18,0,.255,.37,.255);
 const knee=groups(g,name+' knee',0,-.37,0);
 cube(knee,name+' knee cap',profile.pants,0,-.003,.04,.21,.115,.24);
 cube(knee,name+' calf',profile.pants,0,-.176,0,.205,.36,.205);
 const ankle=groups(knee,name+' ankle',0,-.361,0);
 cube(ankle,name+' ankle block',profile.pants,0,-.035,0,.17,.085,.16);
 cube(ankle,name+' shoe heel',profile.shoe,0,-.073,.025,.245,.153,.23);
 cube(ankle,name+' heel sole','#252629',0,-.151,.025,.25,.026,.235);
 const toe=groups(ankle,name+' toe joint',0,-.08,.13);
 cube(toe,name+' toe shoe',profile.shoe,0,.011,.075,.24,.145,.16);
 cube(toe,name+' toe sole','#252629',0,-.073,.075,.244,.028,.161);
 const toeDetail=groups(toe,name+' individual toes',0,.008,.153);detail.push(toeDetail);
 for(let i=0;i<5;i++)cube(toeDetail,name+' toe '+(i+1),profile.shoe,(i-2)*.044,0,(2-Math.abs(i-1))*.009,.042,.125,.025);
 return {g,knee,ankle,toe};
}
function dreadRoots(head,profile,detail){
 const hair=groups(head,'H7 hair'),cap=cube(hair,'dread crown',profile.hairColor,0,.192,-.025,.39,.11,.39);
 const locks=[],count=profile.hero?14:8;
 for(let i=0;i<count;i++){
  const a=2*Math.PI*(i/(count+1)+.06),sx=Math.sin(a),sz=-Math.cos(a),base=groups(hair,'dread '+(i+1),sx*.174,.17,sz*.17);
  // Each lock has a separate hinge and tip; no static "helmet" or imported hair mesh.
  const len=(sz>.12?.13:.24)+.039*(i%4),first=cube(base,'lock root',profile.hairColor,0,-len*.27,0,.051,len*.59,.061);
  const tip=groups(base,'lock tip hinge',0,-len*.56,0);
  cube(tip,'lock tip',profile.hairColor,0,-len*.35,0,.046,len*.72,.056);
  locks.push({base,tip,a,len});
 }
 const tie=cube(hair,'hair tie','#32261f',0,.055,-.29,.13,.085,.12);tie.visible=false;
 return {group:hair,cap,locks,tie};
}
export function styleH7(g,style){
 if(!g?.h7)return false;const r=g.h7,h=r.hair;style=safeHair(style);r.profile.hairStyle=style;g.userData.h7HairStyle=style;
 h.tie.visible=style==='Tied-back dreads'||style==='Half-up dreads';
 for(const [i,l] of h.locks.entries()){
  const side=Math.sin(l.a),back=-Math.cos(l.a);
  l.base.position.set(side*.174,.17,back*.17);
  let x=0,z=-side*.10;
  if(style==='Tied-back dreads'||style==='Half-up dreads'&&i%2===0){
   l.base.position.set(side*.08,.13,-.245);x=.74;z=-side*.18;
  }else if(style==='Middle-part dreads'){
   l.base.position.x+=side*.025;l.base.position.z-=.022;z=-side*.32;
  }else x=.13;
  l.base.rotation.set(x,0,z);l.tip.rotation.set(.10,0,0);l.restX=x;l.restZ=z;
 }
 return true;
}
export function makeH7(shirt,opts={}){
 const profile={shirt,hero:!!opts.hero,skin:opts.skin||pick(['#8d5a3b','#c68a5e','#e0ac7e','#6b4128']),pants:opts.pants||pick(['#1d2233','#2c3e57','#3a3228','#22252b']),hairColor:opts.hairColor||pick(['#14100e','#2a1a10','#4a2c17','#0c0a09']),shoe:opts.shoe||pick(['#f4f1ea','#15130f','#8a5a32','#b03a32']),hairStyle:safeHair(opts.hairStyle||(opts.hero?styles[0]:pick(styles)))};
 if(opts.sex||opts.gender)profile.gender=opts.gender||opts.sex;
 const g=new T.Group();g.rotation.order='YXZ';g.name='Humanoid 7';g.userData.cityCharacterStyle='H7';g.userData.h7Rig=true;g.userData.citySkinActive=false;g.userData.citySkinModel='H7';
 cube(g,'H7 torso',shirt,0,1.30,0,.64,.72,.37);
 cube(g,'H7 hips',profile.pants,0,.91,0,.53,.21,.35);
 cube(g,'H7 neck',profile.skin,0,1.72,0,.16,.17,.17);
 const head=groups(g,'H7 head',0,1.98,0);
 cube(head,'head block',profile.skin,0,0,0,.38,.42,.38);
 for(const x of [-.085,.085]){cube(head,'eye white','#f4f1ea',x,.044,.193,.081,.05,.026);cube(head,'eye pupil','#17100c',x,.044,.213,.038,.04,.02);cube(head,'brow',profile.hairColor,x,.11,.194,.103,.022,.029)}
 cube(head,'nose',profile.skin,0,-.03,.212,.065,.087,.062);
 cube(head,'mouth','#744438',0,-.102,.196,.13,.025,.023);
 for(const d of [-1,1])cube(head,'ear',profile.skin,d*.19,.001,0,.047,.105,.07);
 const details=[],legs=[leg(g,profile,-1,details),leg(g,profile,1,details)],arms=[arm(g,profile,-1,details),arm(g,profile,1,details)];
 g.legs=legs.map(a=>a.g);g.arms=arms.map(a=>a.g);
 g.h7={profile,head,legs,arms,detail:details,hair:dreadRoots(head,profile,details),lastYaw:0,lastX:0,lastZ:0,velocity:0,turn:0,pose:'idle',poseUntil:0,phase:0,moving:false};
 styleH7(g,profile.hairStyle);return g;
}
export function walkH7(g,moving,t,rate=9,motion=null){
 if(!g?.h7)return;
 const r=g.h7;r.moving=!!moving;r.phase=motion?.phase??t*rate;
 const blend=motion?(r.gaitBlend??0)+((moving?Math.min(1,motion.speed/(motion.sprint?5.5:2.6)):0)-(r.gaitBlend??0))*(1-Math.exp(-motion.dt*11)):(moving?1:0);
 r.gaitBlend=blend;
 if(!motion){for(let i=0;i<2;i++){const phase=t*rate+i*Math.PI,s=moving?Math.sin(phase):0;g.legs[i].rotation.x=s*.64;g.arms[i].rotation.x=-s*.61;const l=r.legs[i],a=r.arms[i];l.knee.rotation.x=moving?Math.max(0,Math.sin(phase+.65))*.65:0;l.ankle.rotation.x=moving?(-s*.26-l.knee.rotation.x*.24):0;l.toe.rotation.x=moving?Math.max(0,-Math.sin(phase+.9))*.25:0;if(r.poseUntil<=t){a.elbow.rotation.x=moving?-.12-Math.max(0,-s)*.28:0;a.wrist.rotation.x=moving?s*.07:0}}return}
 const run=motion?.sprint?Math.min(1,motion.speed/6):0;
 for(let i=0;i<2;i++){
  const phase=r.phase+i*Math.PI,s=Math.sin(phase)*blend;
  g.legs[i].rotation.x=s*(.48+.22*run);g.arms[i].rotation.x=-s*(.40+.22*run);
  const l=r.legs[i],a=r.arms[i];
  l.knee.rotation.x=Math.max(0,Math.sin(phase+.65))*(.45+.36*run)*blend;
  l.ankle.rotation.x=-s*.26-l.knee.rotation.x*.24;
  l.toe.rotation.x=Math.max(0,-Math.sin(phase+.9))*.25*blend;
  if(r.poseUntil<=t){a.g.rotation.z=0;a.elbow.rotation.x=-.12*blend-Math.max(0,-s)*(.24+run*.18);a.wrist.rotation.x=s*.07}
 }
}
export function poseH7(g,pose,t=0,strength=1,duration=.24){
 if(!g?.h7)return false;g.h7.pose=pose;g.h7.poseStrength=clamp(Number(strength)||0,0,1);g.h7.poseStart=t;g.h7.poseUntil=t+duration;return true;
}
export function tickH7(g,t,dt,{near=true,hero=false,held='',strike=0,shot=0,seated=false,look=null,motion=null,aiming=false}={}){
 const r=g?.h7;if(!r)return;
 const world=g.getWorldPosition(_v),m=clamp(Math.hypot(world.x-r.lastX,world.z-r.lastZ)/Math.max(dt,.016),0,15);
 const yaw=g.rotation.y,dy=Math.atan2(Math.sin(yaw-r.lastYaw),Math.cos(yaw-r.lastYaw));
 r.velocity+=(m-r.velocity)*Math.min(1,dt*7);r.turn+=(clamp(dy/Math.max(dt,.016),-7,7)-r.turn)*Math.min(1,dt*8);
 r.lastX=world.x;r.lastZ=world.z;r.lastYaw=yaw;
 for(const d of r.detail)d.visible=near;
 // Animation is a reusable articulated pose. Higher-level City state still controls shoulders/hips.
 const explicit=r.poseUntil>t?r.pose:'idle',fixture=explicit.startsWith('fixture-'),groom=explicit==='groom-hair',restroom=explicit==='restroom'||explicit==='restroom-seated',door=/^(push|forearm)(?:-(left|right))?$/.test(explicit),doorSide=explicit.endsWith('-left')?0:1,forearm=explicit.startsWith('forearm'),force=r.poseStrength||0;
 if(!groom&&r.groomingActive){r.groomingActive=false;for(const a of r.arms){a.g.rotation.y=a.g.rotation.z=0;a.elbow.rotation.set(0,0,0);a.wrist.rotation.set(0,0,0)}}
 if(explicit==='idle'&&r.pose!=='idle'){r.pose='idle';for(const a of r.arms){a.elbow.rotation.x=0;a.wrist.rotation.x=0}}
 for(let i=0;i<2;i++){
  const a=r.arms[i],l=r.legs[i],right=i===1,grip=held&&(right||['Uzi','SMG','Shotgun','Carbine'].includes(held));
  if(fixture){const seat=explicit==='fixture-sit'||explicit==='fixture-rest',wash=explicit==='fixture-wash',drink=explicit==='fixture-drink';l.g.rotation.x=seat?-1.1:0;l.knee.rotation.x=seat?1.38:.12;l.ankle.rotation.x=seat?-.22:0;a.g.rotation.x=seat?-.40:wash?-.72:drink&&right?-1.05:right?-.62:0;a.elbow.rotation.x=seat?-.28:wash?-1.05:drink&&right?-1.35:right?-.58:0;a.wrist.rotation.x=wash?.16*Math.sin(t*9):0;if(explicit==='fixture-sit'&&Number.isFinite(g.userData.fixtureSeatY))g.position.y=g.userData.fixtureSeatY}
  else if(restroom){const sitting=explicit==='restroom-seated';l.g.rotation.x=sitting?-.66:0;l.knee.rotation.x=sitting?1.3:.08;l.ankle.rotation.x=sitting?-.35:0;a.g.rotation.x=sitting?-.34:(right?-.20:0);a.elbow.rotation.x=-.40;a.wrist.rotation.x=0}
  else if(seated){l.knee.rotation.x=1.42;l.ankle.rotation.x=-.2;l.toe.rotation.x=0;a.elbow.rotation.x=-.46}
  else if(door){a.elbow.rotation.x=i===doorSide?(forearm?-.54-force*.45:-.13-force*.21):0;a.wrist.rotation.x=i===doorSide?(forearm?.14:-.12-force*.20):0;}
  else if(hero&&grip){a.elbow.rotation.x=0;a.wrist.rotation.x=0}
  else if(hero&&strike>0){a.elbow.rotation.x=right?-.12:0}
  const curl=groom?.24:door&&i===doorSide?(forearm?.48:0):grip?.96:hero&&strike>0?1:r.moving?.28:.12;
  for(const [j,f] of a.fingers.entries()){
   // Index bends separately during the fictional firing animation; other fingers keep their grip.
   const bend=grip&&right&&j===0&&['Pistol','Revolver','Uzi','SMG','Shotgun','Carbine'].includes(held)?.24+shot*.63:curl;
   f.base.rotation.x=-bend*1.05;f.end.rotation.x=-bend*1.13;
  }
  a.thumb.rotation.x=-(grip||strike>0?.71:.06);a.thumbTip.rotation.x=-(grip||strike>0?.9:.13);
 }
 if(groom){r.groomingActive=true;groomHead(r,t)}
 // Independent gaze plus restrained idle variations. Higher-priority
 // interaction, aiming and vehicle poses hold their existing control.
 if(hero){
  const free=look&&motion&&!seated&&explicit==='idle'&&!strike&&!aiming,rest=free&&motion.idle>2.5,cycle=rest?(motion.idle-2.5)%19:0,
   stretch=rest&&!held&&cycle>6&&cycle<9?Math.sin((cycle-6)/3*Math.PI)**2:0,
   inspect=rest&&held&&cycle>2&&cycle<4.8?Math.sin((cycle-2)/2.8*Math.PI)**2:0,
   neck=rest&&cycle>13&&cycle<16?Math.sin((cycle-13)/3*Math.PI)**2:0,
   gazeY=free?clamp(look.yaw,-1.05,1.05)+neck*.16:0,gazeX=free?-clamp(look.pitch,-.40,.40)+inspect*.35-stretch*.12:0,headAlpha=1-Math.exp(-dt*8);
  r.idleInspection=inspect;r.idleStretch=stretch;
  r.head.rotation.y+=(clamp(gazeY,-1.1,1.1)-r.head.rotation.y)*headAlpha;
  r.head.rotation.x+=(gazeX-r.head.rotation.x)*headAlpha;
  r.head.rotation.z+=(neck*.18-r.head.rotation.z)*headAlpha;
  if(free&&!held){for(const [i,a] of r.arms.entries()){a.g.rotation.z=(i?1:-1)*stretch*.55;a.g.rotation.x-=stretch*.42;a.elbow.rotation.x-=stretch*.45}}
  if(free&&held&&inspect){const a=r.arms[1];a.g.rotation.x-=inspect*.20;a.elbow.rotation.x-=inspect*.28}
 }
 if(!near)return;
 for(const [i,l] of r.hair.locks.entries()){
  const loosen=r.profile.hairStyle==='Tied-back dreads'?.31:r.profile.hairStyle==='Half-up dreads'&&i%2===0?.4:1,phase=t*6+i*.9;
  l.base.rotation.x=l.restX+(Math.min(.48,r.velocity*.035)+Math.sin(phase)*Math.min(.19,.02+r.velocity*.012))*loosen;
  l.base.rotation.z=l.restZ+(clamp(r.turn*.036,-.26,.26)+Math.cos(phase)*.04)*loosen;
  l.tip.rotation.x=.10+Math.sin(phase-.5)*(.04+r.velocity*.012)*loosen;l.tip.rotation.z=clamp(r.turn*.045,-.23,.23)*loosen;
 }
}
// Two-joint reach to the side/crown of the head with a gentle hand rub.
const downAxis=new T.Vector3(0,-1,0),q1=new T.Quaternion(),q2=new T.Quaternion(),q0=new T.Quaternion();
function groomHead(r,t){
 const a=r.arms[1],phase=Math.max(0,Math.min(1,Math.min((t-r.poseStart)/.42,(r.poseUntil-t)/.35)));
 const blend=phase*phase*(3-2*phase),shoulder=a.g.position,reach=new T.Vector3(.247,2.06+.035*Math.sin(t*10),.116+.028*Math.sin(t*7));
 const delta=reach.clone().sub(shoulder),dist=Math.min(.582,delta.length()),dir=delta.normalize(),upper=.32,lower=.267,along=(upper*upper-lower*lower+dist*dist)/(2*dist);
 const outward=new T.Vector3(1,0,0);outward.addScaledVector(dir,-outward.dot(dir)).normalize();
 const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(outward,Math.sqrt(Math.max(0,upper*upper-along*along)));
 q1.setFromUnitVectors(downAxis,elbow.clone().sub(shoulder).normalize());q2.setFromUnitVectors(downAxis,reach.clone().sub(elbow).normalize().applyQuaternion(q1.clone().invert()));
 a.g.quaternion.copy(q0).slerp(q1,blend);a.elbow.quaternion.copy(q0).slerp(q2,blend);a.wrist.rotation.x=.16*blend*Math.sin(t*9);
}
const _v=new T.Vector3();

// Camera rendering uses the same shoulder/elbow/wrist/finger builder as the
// actual H7. A two-bone reach keeps every joint connected; nothing scales an
// arm into a stick to chase a prop. Materials are private to the view model.
export function makeH7ViewArms(source){
 const profile=source?.h7?.profile||{shirt:'#263d55',skin:'#8d5a3b'},root=new T.Group(),detail=[],arms=[arm(root,profile,-1,detail),arm(root,profile,1,detail)];
 const sleeveMat=new T.MeshStandardMaterial({color:profile.shirt,roughness:.8}),skinMat=new T.MeshStandardMaterial({color:profile.skin,roughness:.9});
 root.name='Articulated H7 first-person upper body';root.userData.h7ViewArms=true;
 for(const a of arms)a.g.traverse(o=>{if(!o.isMesh)return;o.material=/upper arm/.test(o.name)?sleeveMat:skinMat;o.castShadow=false;o.receiveShadow=false});
 return{root,arms,sleeveMat,skinMat,sync(s){const shirt=s?.children[0]?.material?.color,skin=s?.h7?.arms?.[1]?.palm?.material?.color;if(shirt)sleeveMat.color.copy(shirt);if(skin)skinMat.color.copy(skin)}};
}
const axisDown=new T.Vector3(0,-1,0),eyeZ=new T.Vector3(0,0,-1);
export function reachH7View(rig,index,{shoulder,wrist,pole=null,handAxis=null,curl=.65,spread=0}={}){
 const a=rig.arms[index],side=index?1:-1;
 if(!a||!shoulder?.isVector3||!wrist?.isVector3)return false;
 a.g.position.copy(shoulder);
 const delta=wrist.clone().sub(shoulder),distance=delta.length(),d=clamp(distance,.09,.584),direction=distance>.0001?delta.divideScalar(distance):eyeZ.clone();
 const upper=.32,lower=.267,along=(upper*upper-lower*lower+d*d)/(2*d),height=Math.sqrt(Math.max(0,upper*upper-along*along));
 const bend=(pole||new T.Vector3(side*.65,-.78,.15)).clone();bend.addScaledVector(direction,-bend.dot(direction));
 if(bend.lengthSq()<.0001)bend.set(side,0,0).addScaledVector(direction,-side*direction.x);
 bend.normalize();
 const elbow=shoulder.clone().addScaledVector(direction,along).addScaledVector(bend,height);
 const end=shoulder.clone().addScaledVector(direction,d),upperRotation=new T.Quaternion().setFromUnitVectors(axisDown,elbow.clone().sub(shoulder).normalize());
 const lowerDirection=end.clone().sub(elbow).normalize(),lowerRotation=new T.Quaternion().setFromUnitVectors(axisDown,lowerDirection.clone().applyQuaternion(upperRotation.clone().invert()));
 a.g.quaternion.copy(upperRotation);a.elbow.quaternion.copy(lowerRotation);
 const total=upperRotation.clone().multiply(lowerRotation),desired=new T.Quaternion().setFromUnitVectors(axisDown,(handAxis||lowerDirection).clone().normalize());
 a.wrist.quaternion.copy(total.invert().multiply(desired));
 for(const [j,f] of a.fingers.entries()){const bend=clamp(curl+(j===0?spread:0),0,1);f.base.rotation.x=-1.05*bend;f.end.rotation.x=-1.13*bend}
 a.thumb.rotation.x=-.71*curl;a.thumbTip.rotation.x=-.85*curl;
 return true;
}
