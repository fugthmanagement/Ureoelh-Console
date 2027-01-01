// H7 (Humanoid Seven): one authored, articulated block rig for every City resident.
// All geometry is procedural primitive geometry; no imported character files or fallback avatars.
import {applyActivityPose,clearActivityPose} from './city-world-activity-pose.js?v=325';
import * as T from './vendor/three.module.js';
import {isFirearm,twoHanded} from './city-weapon-catalog.js?v=325';
import {hairGeometry,hairMaterial} from './city-h7-hair.js?v=325';
import {faceGeometry,faceAccents,faceIndex,H7_FACE_VARIANTS,torsoGeometry,limbGeometry,hipGeometry} from './city-h7-face.js?v=325';
export {H7_FACE_VARIANTS};
const unit=new T.BoxGeometry(1,1,1),mats=new Map(),portraitMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return mats.get(c)};
const pick=a=>a[Math.random()*a.length|0];
const groups=(p,name,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g};
const cube=(p,name,c,x,y,z,sx,sy,sz)=>{const geo=name==='H7 torso'?torsoGeometry:name==='H7 hips'?hipGeometry:/upper arm| forearm| thigh| calf|H7 neck/.test(name)?limbGeometry:unit;const m=new T.Mesh(geo,mat(c));m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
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
 const hair=groups(head,'H7 hair'),geometry=hairGeometry(profile.hairStyle,profile.hero),mesh=new T.Mesh(geometry,hairMaterial(profile.hairColor));mesh.name='H7 sculpted locs';hair.add(mesh);
 return{group:hair,mesh,locks:geometry.userData.locks};
}
export function styleH7(g,style){
 if(!g?.h7)return false;const r=g.h7,h=r.hair;style=safeHair(style);r.profile.hairStyle=style;g.userData.h7HairStyle=style;
 h.mesh.geometry=hairGeometry(style,r.profile.hero);h.mesh.material=hairMaterial(r.profile.hairColor);h.mesh.updateMorphTargets();h.locks=h.mesh.geometry.userData.locks;return true;
}
export function setH7Face(g,index){if(!g?.h7)return false;const r=g.h7,i=faceIndex(index),shape=faceGeometry(i);r.profile.face=i;r.faceBody.geometry=shape.head;r.faceBody.material=mat(r.profile.skin);r.faceDetails.geometry=shape.details;r.faceDetails.material=mat(r.profile.skin);r.facial.geometry=faceAccents(i,r.profile.skin,r.profile.hairColor);g.userData.h7Face=i;return true}
export function makeH7(shirt,opts={}){
 const profile={shirt,face:faceIndex(opts.face??(opts.hero?0:[shirt,opts.skin,opts.pants,opts.hairColor,opts.shoe].join('').split('').reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,0)%H7_FACE_VARIANTS)),hero:!!opts.hero,skin:opts.skin||pick(['#8d5a3b','#c68a5e','#e0ac7e','#6b4128']),pants:opts.pants||pick(['#1d2233','#2c3e57','#3a3228','#22252b']),hairColor:opts.hairColor||pick(['#14100e','#2a1a10','#4a2c17','#0c0a09']),shoe:opts.shoe||pick(['#f4f1ea','#15130f','#8a5a32','#b03a32']),hairStyle:safeHair(opts.hairStyle||(opts.hero?styles[0]:pick(styles)))};
 if(opts.sex||opts.gender)profile.gender=opts.gender||opts.sex;
 const g=new T.Group();g.rotation.order='YXZ';g.name='Humanoid 7';g.userData.cityCharacterStyle='H7';g.userData.h7Rig=true;g.userData.citySkinActive=false;g.userData.citySkinModel='H7';
 const torso=cube(g,'H7 torso',shirt,0,1.30,0,.64,.72,.37),hips=cube(g,'H7 hips',profile.pants,0,.91,0,.53,.21,.35),neck=cube(g,'H7 neck',profile.skin,0,1.72,0,.16,.17,.17);
 const head=groups(g,'H7 head',0,1.98,0);
 const portrait=faceGeometry(profile.face),faceBody=new T.Mesh(portrait.head,mat(profile.skin)),faceDetails=new T.Mesh(portrait.details,mat(profile.skin)),facial=new T.Mesh(faceAccents(profile.face,profile.skin,profile.hairColor),portraitMaterial);
 faceBody.name='head block';faceDetails.name='H7 nose and ears';facial.name='H7 eyes brows and lips';head.add(faceBody,faceDetails,facial);
 const details=[facial],legs=[leg(g,profile,-1,details),leg(g,profile,1,details)],arms=[arm(g,profile,-1,details),arm(g,profile,1,details)];
 g.legs=legs.map(a=>a.g);g.arms=arms.map(a=>a.g);
 g.h7={profile,torso,hips,neck,head,faceBody,faceDetails,facial,legs,arms,detail:details,hair:dreadRoots(head,profile,details),lastYaw:0,lastX:0,lastZ:0,velocity:0,turn:0,pose:'idle',poseUntil:0,phase:0,moving:false};
 styleH7(g,profile.hairStyle);g.userData.h7Face=profile.face;return g;
}
// One coherent stride length drives both world travel and the articulated gait.
// At a contact the stance foot moves backwards by exactly the distance travelled
// (outside turn/acceleration transitions). The actual H7 shoe sole determines
// ankle height; the pelvis lowers only as far as the two leg lengths require.
export const h7Stride=run=>1.50+1.12*clamp(run,0,1);
const UPPER=.37,LOWER=.361,REACH=UPPER+LOWER-.004;
const TAU=Math.PI*2;
const smooth=x=>x*x*(3-2*x);
const soleHeight=p=>Math.max(.164*Math.cos(p)+(p>=0?.1425:-.0925)*Math.sin(p),.167*Math.cos(p)+(p>=0?.2855:.1245)*Math.sin(p));
export function sampleH7Gait(phase,blend,run,turnRate=0){
 blend=clamp(blend,0,1);run=clamp(run,0,1);
 const duty=.57-.23*run,span=duty*h7Stride(run)*.5,cycle=phase/TAU,legs=[];
 let supportZ=0,supportWeight=0;
 for(let i=0;i<2;i++){
  const u=((cycle+i*.5)%1+1)%1,stance=u<duty,v=stance?u/duty:(u-duty)/(1-duty),arch=stance?0:Math.sin(Math.PI*v);
  // Contact rolls from heel to toe; swing arcs through instead of translating
  // two straight leg blocks. Both heel and toe remain clear of the ground.
  const pitch=(stance?-.19*(1-smooth(clamp(v/.16,0,1)))+.34*smooth(clamp((v-.76)/.24,0,1)):.34-.53*smooth(v))*blend,
   z=(stance?span*(1-2*v):-span+2*span*smooth(v))*blend-.025*blend,
   lift=arch*(.135+.19*run)*blend, y=soleHeight(pitch)+lift;
  legs.push({u,stance,v,z,y,lift,pitch});
  if(stance){const weight=Math.sin(Math.PI*v)**2+.12;supportWeight+=weight;supportZ+=z*weight}
 }
 const pelvisZ=supportWeight?clamp(supportZ/supportWeight*.14,-.065,.065):0,
  bank=clamp(-turnRate*.018,-.14,.14)*blend,
  lean=blend*(.045+.14*run),sway=Math.sin(phase)*(.022+.01*run)*blend,
  twist=Math.cos(phase)*(.105+.09*run)*blend;
 // Do not clamp an unreachable ankle distance after solving: lower the
 // actual joint origin first. This is what prevents visibly floating shoes.
 const preferred=.89-blend*(.028+.025*(1-run))+.016*blend*Math.cos(phase*2);
 let hipY=preferred;
 for(const a of legs){const z=a.z-pelvisZ;hipY=Math.min(hipY,a.y+Math.sqrt(Math.max(.09,REACH*REACH-z*z)))}
 for(const a of legs){
  const z=a.z-pelvisZ,dy=Math.max(.18,hipY-a.y),distance=clamp(Math.hypot(dy,z),.15,REACH),
   knee=Math.PI-Math.acos(clamp((UPPER*UPPER+LOWER*LOWER-distance*distance)/(2*UPPER*LOWER),-1,1)),
   thigh=Math.atan2(-z,dy)-Math.acos(clamp((UPPER*UPPER+distance*distance-LOWER*LOWER)/(2*UPPER*distance),-1,1));
  a.thigh=thigh;a.knee=knee;a.ankle=a.pitch-thigh-knee;
  // Opposite arm advances with the planted foot. Relax shoulders during the
  // walk and tighten elbow bend only as actual cruise speed approaches sprint.
  a.swing=Math.cos((a.u+.018)*TAU)*blend;
 }
 return {drop:.89-hipY,hipY,pelvisZ,lean,bank,sway,twist,blend,run,legs};
}
export function walkH7(g,moving,t,rate=9,motion=null){
 if(!g?.h7||g.userData.cityGroundPose)return;
 const r=g.h7;r.moving=!!moving;r.phase=motion?.phase??t*rate;
 const blend=motion?(r.gaitBlend??0)+((moving?clamp(motion.speed/1.65,0,1):0)-(r.gaitBlend??0))*(1-Math.exp(-motion.dt*11)):(moving?1:0);
 r.gaitBlend=blend;
 if(!motion){r.gaitVisual=null;r.gaitMode=moving?'walk':'idle';for(let i=0;i<2;i++){const phase=t*rate+i*Math.PI,s=moving?Math.sin(phase):0;g.legs[i].rotation.x=s*.55;g.legs[i].rotation.z=0;g.legs[i].rotation.y=0;g.arms[i].rotation.x=-s*.36;const l=r.legs[i],a=r.arms[i];l.knee.rotation.x=moving?Math.max(0,Math.sin(phase-.5))*.72:0;l.ankle.rotation.x=moving?(-l.g.rotation.x-l.knee.rotation.x)*.85:0;l.toe.rotation.x=0;if(r.poseUntil<=t){a.elbow.rotation.x=moving?-.17-Math.max(0,s)*.24:0;a.wrist.rotation.x=moving?s*.07:0}}return}
 if(motion.airborne){r.gaitVisual=null;r.gaitMode='jump';r.gaitBlend*=Math.exp(-motion.dt*8);for(let i=0;i<2;i++){const l=r.legs[i],a=r.arms[i];l.g.rotation.x=i?-.40:-.68;l.g.rotation.z=0;l.knee.rotation.x=i?.62:.98;l.ankle.rotation.x=-.24;l.toe.rotation.x=.08;a.g.rotation.x=i?-.55:-.9;a.g.rotation.z=(i?1:-1)*.16;a.elbow.rotation.x=-.67}return}
 const run=clamp(motion.sprintBlend??(motion.sprint?motion.speed/6:0),0,1),v=sampleH7Gait(r.phase,blend,run,motion.turnRate||0);
 r.gaitVisual=v;r.gaitMode=blend<.08?'idle':run>.55?'sprint':run>.22?'jog':'walk';
 for(let i=0;i<2;i++){
  const l=r.legs[i],a=r.arms[i],q=v.legs[i],s=q.swing;
  l.g.rotation.set(q.thigh,0,0);l.knee.rotation.x=q.knee;l.ankle.rotation.x=q.ankle;l.toe.rotation.x=0;
  if(r.poseUntil<=t){a.g.rotation.x=s*(.38+.39*run)-.08*run-v.lean*.25;a.g.rotation.z=(i?1:-1)*(.045+.06*run)*blend;a.g.rotation.y=0;
   a.elbow.rotation.x=-(.18+.99*run)*blend-Math.max(0,-s)*(.14+.13*run);a.wrist.rotation.x=s*.06;}
 }
}
export function poseH7(g,pose,t=0,strength=1,duration=.24){
 if(!g?.h7)return false;g.h7.pose=pose;g.h7.poseStrength=clamp(Number(strength)||0,0,1);g.h7.poseStart=t;g.h7.poseUntil=t+duration;return true;
}
export function tickH7(g,t,dt,{near=true,hero=false,held='',strike=0,shot=0,seated=false,look=null,motion=null,aiming=false}={}){
 const r=g?.h7;if(!r)return;
 if(!hero&&g.userData.cityGroundPose){for(const d of r.detail)d.visible=near;return}
 restoreGaitVisual(r);
 if(!hero)clearActivityPose(g);
 const drive=seated&&g.userData.cityVehicleSeat?.role==='driver'?g.userData.cityDrivePose:null;if(!drive&&r.driveActive){r.driveActive=false;for(const [i,a] of r.arms.entries()){a.g.position.set(i?.40:-.40,1.65,0);a.g.rotation.set(0,0,0);a.elbow.rotation.set(0,0,0);a.wrist.rotation.set(0,0,0)}r.head.rotation.set(0,0,0)}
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
  const a=r.arms[i],l=r.legs[i],right=i===1,grip=held&&(right||twoHanded(held));
  if(fixture){const seat=explicit==='fixture-sit'||explicit==='fixture-rest',wash=explicit==='fixture-wash',drink=explicit==='fixture-drink';l.g.rotation.x=seat?-1.1:0;l.knee.rotation.x=seat?1.38:.12;l.ankle.rotation.x=seat?-.22:0;a.g.rotation.x=seat?-.40:wash?-.72:drink&&right?-1.05:right?-.62:0;a.elbow.rotation.x=seat?-.28:wash?-1.05:drink&&right?-1.35:right?-.58:0;a.wrist.rotation.x=wash?.16*Math.sin(t*9):0;if(explicit==='fixture-sit'&&Number.isFinite(g.userData.fixtureSeatY))g.position.y=g.userData.fixtureSeatY}
  else if(restroom){const sitting=explicit==='restroom-seated';l.g.rotation.x=sitting?-.66:0;l.knee.rotation.x=sitting?1.3:.08;l.ankle.rotation.x=sitting?-.35:0;a.g.rotation.x=sitting?-.34:(right?-.20:0);a.elbow.rotation.x=-.40;a.wrist.rotation.x=0}
  else if(seated){const bike=g.userData.cityVehicleSeat?.bike;l.g.rotation.x=bike?-1.03:-1.4;l.g.rotation.z=bike?(right?1:-1)*.44:0;l.knee.rotation.x=bike?1.68:1.42;l.ankle.rotation.x=bike?-.60:-.2;l.toe.rotation.x=0;a.elbow.rotation.x=-.46;if(bike&&!drive)r.head.rotation.x=-g.rotation.x*.82}
  else if(['hands-up','pointed-cower','pointed-challenge'].includes(explicit)){const cower=explicit==='pointed-cower',challenge=explicit==='pointed-challenge';a.g.rotation.x=challenge?-.55:cower?-2.15:-2.75;a.g.rotation.z=(right?1:-1)*(challenge?.22:cower?.18:.40);a.elbow.rotation.x=challenge?-.65:cower?-.95:-.34;a.wrist.rotation.x=0;l.g.rotation.x=cower?-.22:0;l.knee.rotation.x=cower?.38:.05}
  else if(explicit.startsWith('prison-')){const k=explicit.slice(7),v=(1-Math.cos(t*5))/2;if(k==='dumbbell'){a.g.rotation.x=-.2-v*.8;a.elbow.rotation.x=-.2-v*1.6;l.g.rotation.x=0;l.knee.rotation.x=0}else if(k==='squat'){l.g.rotation.x=-.2-v*.8;l.knee.rotation.x=.2+v*1.5;a.g.rotation.x=-.9;a.elbow.rotation.x=-.18}else if(k==='pushup'){a.g.rotation.x=-1.2;a.elbow.rotation.x=-.4-v*.95;l.g.rotation.x=-.15;l.knee.rotation.x=.15}}
  else if(explicit==='basketball-shot'){const k=clamp((t-r.poseStart)/Math.max(.1,r.poseUntil-r.poseStart),0,1),raise=Math.sin(Math.PI*Math.min(1,k*.9));a.g.rotation.x=-1.0-1.55*raise;a.g.rotation.z=(right?1:-1)*.13;a.elbow.rotation.x=-.85*(1-k);a.wrist.rotation.x=.48*k;l.g.rotation.x=-.3*Math.sin(Math.PI*k);l.knee.rotation.x=.62*Math.sin(Math.PI*k)}
  else if(explicit==='stomp'){const k=clamp((t-r.poseStart)/Math.max(.1,r.poseUntil-r.poseStart),0,1),lift=Math.sin(Math.PI*k);l.g.rotation.x=right?-.78*lift:.04;l.knee.rotation.x=right?1.05*lift:.10;l.ankle.rotation.x=right?-.25*lift:0;a.g.rotation.x=-.18*lift;a.elbow.rotation.x=-.25*lift}
  else if(['slap','backhand'].includes(explicit)){const k=clamp((t-r.poseStart)/Math.max(.1,r.poseUntil-r.poseStart),0,1),arc=Math.sin(Math.PI*k);a.g.rotation.x=right?-.75-.8*arc:-.2;a.g.rotation.y=right?(explicit==='slap'?1:-1)*Math.cos(Math.PI*k)*1.15:0;a.g.rotation.z=right?-.55*arc:0;a.elbow.rotation.x=right?-.4:0;a.wrist.rotation.x=right?.15:0}
  else if(['melee-punch','melee-prop','knife-swing'].includes(explicit)){const k=clamp((t-r.poseStart)/Math.max(.1,r.poseUntil-r.poseStart),0,1),arc=Math.sin(Math.PI*k);a.g.rotation.x=right?-.38-1.25*arc:-.18;a.elbow.rotation.x=right?-.55*(1-arc):-.18;a.wrist.rotation.x=right?.14*arc:0}
  else if(door){a.elbow.rotation.x=i===doorSide?(forearm?-.54-force*.45:-.13-force*.21):0;a.wrist.rotation.x=i===doorSide?(forearm?.14:-.12-force*.20):0;}
  else if(hero&&grip){a.elbow.rotation.x=0;a.wrist.rotation.x=0}
  else if(hero&&strike>0){a.elbow.rotation.x=right?-.12:0}
  const curl=['slap','backhand'].includes(explicit)?.04:groom?.24:door&&i===doorSide?(forearm?.48:0):grip?.96:hero&&strike>0?1:r.moving?.28:.12;
  for(const [j,f] of a.fingers.entries()){
   // Index bends separately during the fictional firing animation; other fingers keep their grip.
   const bend=grip&&right&&j===0&&isFirearm(held)?.24+shot*.63:curl;
   f.base.rotation.x=-bend*1.05;f.end.rotation.x=-bend*1.13;
  }
  a.thumb.rotation.x=-(grip||strike>0?.71:.06);a.thumbTip.rotation.x=-(grip||strike>0?.9:.13);
 }
 if(groom){r.groomingActive=true;groomHead(r,t)}
 // Independent gaze plus restrained idle variations. Higher-priority
 // interaction, aiming and vehicle poses hold their existing control.
 if(hero){
  const free=look&&motion&&!motion.airborne&&!seated&&explicit==='idle'&&!strike&&!aiming,rest=free&&motion.idle>2.5,cycle=rest?(motion.idle-2.5)%19:0,
   stretch=rest&&!held&&cycle>6&&cycle<9?Math.sin((cycle-6)/3*Math.PI)**2:0,
   inspect=rest&&held&&cycle>2&&cycle<4.8?Math.sin((cycle-2)/2.8*Math.PI)**2:0,
   neck=rest&&cycle>13&&cycle<16?Math.sin((cycle-13)/3*Math.PI)**2:0,
   gazeY=free?clamp(look.yaw,-1.05,1.05)+neck*.16:0,gazeX=free?-clamp(look.pitch,-.40,.40)+inspect*.35-stretch*.12:0,headAlpha=1-Math.exp(-dt*8);
  r.idleInspection=inspect;r.idleStretch=stretch;
  r.head.rotation.y+=(clamp(gazeY,-1.1,1.1)-r.head.rotation.y)*headAlpha;
  r.head.rotation.x+=(gazeX-r.head.rotation.x)*headAlpha;
  r.head.rotation.z+=(neck*.18-r.head.rotation.z)*headAlpha;
  if(free&&!held&&stretch){for(const [i,a] of r.arms.entries()){a.g.rotation.z=(i?1:-1)*stretch*.55;a.g.rotation.x-=stretch*.42;a.elbow.rotation.x-=stretch*.45}}
  if(free&&held&&inspect){const a=r.arms[1];a.g.rotation.x-=inspect*.20;a.elbow.rotation.x-=inspect*.28}
 }
 if(explicit==='slap-reaction'){r.slapReaction=true;const k=clamp((t-r.poseStart)/Math.max(.1,r.poseUntil-r.poseStart),0,1);r.head.rotation.y=.8*Math.sin(Math.PI*k);r.head.rotation.z=-.16*Math.sin(Math.PI*k)}else if(r.slapReaction){r.slapReaction=false;r.head.rotation.y=r.head.rotation.z=0}
 if(explicit==='idle'&&r.slapStyle){r.slapStyle=false;for(const a of r.arms){a.g.rotation.y=a.g.rotation.z=0}}else if(['slap','backhand'].includes(explicit))r.slapStyle=true;
 if(drive)applyH7DrivePose(g,drive);
 if(!hero&&g.userData.worldActivityPose)applyActivityPose(g,t,seated);
 applyCoverPosture(g,t,dt,seated);
 if(hero&&motion&&!motion.airborne&&!seated&&explicit==='idle'&&!strike&&!g.userData.coverCrouch&&!(r.coverAmount>.015)&&!g.userData.swimming)applyGaitVisual(g,r,!!look&&!aiming);
 if(!near)return;
 // Smoothed head-local inertia: individual loc tips sway oppositely to a
 // turn, then settle. No per-strand meshes, extra physics bodies or rig changes.
 const loosen=r.profile.hairStyle==='Tied-back dreads'?.28:r.profile.hairStyle==='Half-up dreads'?.52:1;
 const morph=r.hair.mesh.morphTargetInfluences;if(morph){const alpha=1-Math.exp(-Math.max(0,dt)*9),speed=Math.min(1,r.velocity/5.5),bounce=(.04+speed*(.28+.20*Math.sin(t*(r.moving?9:6))))*loosen,turn=clamp(-r.turn*.12,-.82,.82)*loosen;const targets=[bounce,Math.max(0,turn),Math.max(0,-turn)];for(let i=0;i<morph.length;i++)morph[i]=clamp(morph[i]+((targets[i]||0)-morph[i])*alpha,0,1)}
}
function restoreGaitVisual(r){
 for(const q of r.gaitOffsets||[]){const {part,key,axis,before,after}=q;if(Math.abs(part[key][axis]-after)<1e-6)part[key][axis]=before;}r.gaitOffsets=[];
}
function applyGaitVisual(g,r,upper=true){const v=r.gaitVisual;if(!v)return;
 const {torso,hips,neck}=r;
 const change=(part,key,axis,delta)=>{if(!part||Math.abs(delta)<1e-7)return;const before=part[key][axis],after=before+delta;part[key][axis]=after;r.gaitOffsets.push({part,key,axis,before,after})};
 for(const part of [torso,hips,neck,r.head,...g.arms,...g.legs]){change(part,'position','y',-v.drop);change(part,'position','z',v.pelvisZ)}
 if(!upper)return;
 const sway=v.sway,bank=v.bank+sway*.55;
 for(const part of [torso,neck,r.head,...g.arms]){const height=part.position.y-.9+v.drop;change(part,'position','z',height*v.lean);change(part,'position','x',sway+height*(-bank)*.6)}
 // +Z is H7's forward axis; negative X rotation creates a forward lean.
 // The torso and pelvis counter-rotate, with modest secondary shoulder and
 // head motion. Articulated feet remain at their solved floor contact.
 change(torso,'rotation','x',-v.lean);change(torso,'rotation','z',bank);change(torso,'rotation','y',v.twist);
 change(hips,'rotation','z',bank*.40);change(hips,'rotation','y',-v.twist*.72);change(hips,'position','x',sway*.55);
 for(let i=0;i<2;i++){const a=g.arms[i],side=i?1:-1;change(a,'position','z',-side*.40*Math.sin(v.twist));change(a,'rotation','y',v.twist*.45)}
 change(neck,'rotation','x',-v.lean*.45);change(r.head,'rotation','z',bank*.24);change(r.head,'rotation','y',-v.twist*.25);
}
// A crouch offsets the articulated body pieces without altering the game-world
// position, collision radius or root scale. Restore only our own position offsets.
function applyCoverPosture(g,t,dt,seated){
 const r=g.h7;for(const row of r.coverOffsets||[]){if(Math.abs(row.part.position.y-row.applied)<1e-5)row.part.position.y=row.before}r.coverOffsets=[];
 const active=!seated&&g.userData.coverCrouch===true&&!g.userData.fall&&!g.userData.swimming;r.coverAmount=(r.coverAmount||0)+((active?1:0)-(r.coverAmount||0))*(1-Math.exp(-Math.max(0,dt)*13));const a=r.coverAmount;if(a<.015){r.coverAmount=0;return}
 const drop=.32*a,parts=[g.getObjectByName('H7 torso'),g.getObjectByName('H7 hips'),g.getObjectByName('H7 neck'),r.head,...g.arms,...g.legs];for(const part of parts){if(!part)continue;const before=part.position.y;part.position.y-=drop;r.coverOffsets.push({part,before,applied:part.position.y})}
 for(let i=0;i<2;i++){const l=r.legs[i],step=r.moving?Math.sin(t*8+i*Math.PI)*.15:0;l.g.rotation.x=l.g.rotation.x*(1-a)+(-.83+step)*a;l.knee.rotation.x=l.knee.rotation.x*(1-a)+(1.65+step)*a;l.ankle.rotation.x=l.ankle.rotation.x*(1-a)-.82*a}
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
 const cuffs=arms.map(a=>{const list=[];a.g.traverse(o=>{if(!o.isMesh)return;o.material=/upper arm/.test(o.name)?sleeveMat:skinMat;o.castShadow=false;o.receiveShadow=false;if(/forearm|elbow joint/.test(o.name))list.push(o)});return list});
 return{root,arms,sleeveMat,skinMat,sync(s){const shirt=s?.children[0]?.material?.color,skin=s?.h7?.arms?.[1]?.palm?.material?.color;if(shirt)sleeveMat.color.copy(shirt);if(skin)skinMat.color.copy(skin);for(const [i,list] of cuffs.entries())for(const o of list){const source=s?.h7?.arms?.[i]?.g?.getObjectByName(o.name);o.material=source?.material===s?.children[0]?.material?sleeveMat:skinMat}}};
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

// Vehicle grip targets are in this actor's local rig, so the actual articulated
// shoulders and hands work for compact seat scales and human NPC passengers.
export function applyH7DrivePose(g,p){const r=g?.h7;if(!r||!p?.grips)return false;r.driveActive=true;for(let i=0;i<2;i++){const side=i?1:-1,grip=new T.Vector3(...p.grips[i]),axis=new T.Vector3(0,p.bike?-.30:-.12,.99).normalize();reachH7View(r,i,{shoulder:new T.Vector3(side*.40,1.65,0),wrist:grip.addScaledVector(axis,-.082),pole:new T.Vector3(side*.5,-.86,.08),handAxis:axis,curl:i===1&&p.reverse>.45?.38:.78})}r.head.rotation.y=-Math.min(p.bike?.52:1.15,Number(p.reverse)||0)*(p.bike?.48:1.05);r.head.rotation.x=p.bike?-g.rotation.x*.9:(Number(p.reverse)||0)*.04;return true}
