import * as T from './vendor/three.module.js';
import {ASHEN_AIRSTRIP as A,airstripPose} from './city-ashen-airstrip-core.js?v=322';
const cube=new T.BoxGeometry(1,1,1),mats=new Map();
const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(c)};
function box(g,c,x,y,z,w,h,d){const o=new T.Mesh(cube,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
function smallPlane(color){const g=new T.Group();g.name='Original fictional light aircraft';const fuselage=new T.Mesh(new T.CylinderGeometry(.47,.57,4.6,12),mat(color));fuselage.rotation.x=Math.PI/2;fuselage.position.y=1.03;g.add(fuselage);
 const nose=new T.Mesh(new T.SphereGeometry(.49,12,8),mat(color));nose.position.set(0,1.03,2.24);g.add(nose);box(g,'#2b4b5b',0,1.37,.54,.71,.53,1.05);box(g,'#b3b7b7',0,1.13,.08,9.0,.17,1.25);box(g,color,0,1.05,-2.03,3.25,.14,.66);box(g,color,0,1.65,-2.05,.13,1.31,.64);
 for(const side of [-1,1]){box(g,'#455764',side*1.2,.54,.10,.13,.76,.16);const w=new T.Mesh(new T.CylinderGeometry(.25,.25,.15,10),mat('#242a2b'));w.rotation.z=Math.PI/2;w.position.set(side*1.2,.26,.1);g.add(w);box(g,'#6b7c83',side*.49,1.05,0,.035,.13,3.0)}
 const front=new T.Mesh(new T.CylinderGeometry(.18,.18,.12,9),mat('#252b2d'));front.rotation.z=Math.PI/2;front.position.set(0,.18,1.69);g.add(front);box(g,'#52616a',0,.44,1.69,.12,.63,.14);
 const prop=new T.Group();prop.position.set(0,1.03,2.72);box(prop,'#515954',0,0,0,.15,2.12,.12);box(prop,'#e3b65b',0,.91,0,.17,.23,.14);box(prop,'#e3b65b',0,-.91,0,.17,.23,.14);g.add(prop);g.userData.prop=prop;g.userData.airportVisual=true;return g;
}
function sign(g,caption,x,y,z,w){const c=document.createElement('canvas');c.width=384;c.height=80;const ctx=c.getContext('2d');ctx.fillStyle='#526159';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#d6be8c';ctx.lineWidth=3;ctx.strokeRect(3,3,c.width-6,c.height-6);ctx.fillStyle='#fff4d5';ctx.font='bold 29px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(caption,192,40,370);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w*.21),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));m.position.set(x,y,z);g.add(m)}
export function installAshenAirstrip(G,{solids,say,panel}){
 const base=new T.Group();base.name=A.name;base.userData.airstrip=true;const stand=new T.Group();stand.name='Airstrip parking and local aircraft';base.add(stand);const rows=[];
 const add=(c,x,y,z,w,h,d)=>rows.push({c,x,y,z,w,h,d}),wall=(c,x,y,z,w,h,d)=>{add(c,x,y,z,w,h,d);solids.push({x,z,w:w/2,d:d/2})};
 const r=A.runway,ap=A.apron,office=A.terminal,h=A.hangar;add('#4b5153',r.x,.055,r.z,r.width,.11,r.length);for(const s of [-1,1])add('#dfd5b2',r.x+s*(r.width/2-.28),.124,r.z,.16,.03,r.length-1);
 for(let z=r.minZ+8;z<r.maxZ-8;z+=12)add('#eee5c7',r.x,.126,z,.20,.035,5.2);
 for(const end of [-1,1])for(let x=-4;x<=4;x+=1.6)add('#eee5c7',r.x+x,.126,r.z+end*(r.length/2-6),.7,.035,3.5);
 add('#8f8472',ap.x,.041,ap.z,ap.w,.082,ap.d);add('#777b73',-851,.072,-1099,34,.144,10);add('#777b73',-851,.072,-1043,45,.144,10);add('#777b73',-825,.072,-1072,10,.144,58);
 add('#6c7169',-770,.056,-1060,30,.112,12);for(let i=0;i<5;i++)add('#c8c5a9',-778+i*4,.125,-1056,.10,.024,6);
 for(const p of A.stands){for(const dx of [-5.4,5.4])add('#e2bd62',p.x+dx,.123,p.z,.16,.026,9);add('#e2bd62',p.x,.123,p.z-4.5,10.8,.026,.13)}
 // Open-sided service hangar: collision is only actual walls, never across
 // the open bay or runway. The public office is a small covered kiosk.
 const front=h.z+h.d/2,side=h.w/2;wall('#a79b85',h.x,2.75,h.z-h.d/2,h.w,5.5,.35);for(const s of [-1,1])wall('#9f9685',h.x+s*side,2.75,h.z,.35,5.5,h.d);
 for(const s of [-1,1])wall('#929887',h.x+s*9,2.75,front,6,5.5,.35);add('#646b64',h.x,5.65,h.z,h.w+.8,.30,h.d+.8);add('#6a7164',h.x,5.38,front,12,.30,.45);for(const s of [-1,1])add('#52615e',h.x+s*9,3.3,front+.21,3.2,1.5,.08);
 add('#aa9680',office.x,.045,office.z,office.w,.09,office.d);wall('#978f7c',office.x,1.5,office.z-office.d/2,office.w,3,.24);for(const s of [-1,1])wall('#978f7c',office.x+s*office.w/2,1.5,office.z,.24,3,office.d);add('#5e706b',office.x,3.15,office.z,office.w+.6,.30,office.d+.7);wall('#756856',office.x,.48,office.z-2,6,.96,1.2);add('#c5c0a3',office.x,1.02,office.z-2,6.3,.13,1.4);
 const obj=new T.Object3D(),colors=new T.Color(),inst=new T.InstancedMesh(cube,mat('#ffffff'),rows.length);inst.name='Airstrip runway, apron, parking and physical hangars';for(const [i,q] of rows.entries()){obj.position.set(q.x,q.y,q.z);obj.scale.set(q.w,q.h,q.d);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);inst.setColorAt(i,colors.set(q.c))}inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;inst.computeBoundingSphere();base.add(inst);
 sign(base,'ASHEN COUNTY AIRSTRIP',office.x,2.73,office.z+office.d/2+.34,15);sign(base,'GENERAL AVIATION',h.x,4.5,front+.45,10);
 // Runway lamps, an orange field windsock and two original miniature aircraft.
 const lights=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:'#cde8dd'}),24);let li=0;for(const s of [-1,1])for(let i=0;i<12;i++){obj.position.set(r.x+s*(r.width/2+.4),.24,r.minZ+3+i*(r.length-6)/11);obj.scale.set(.20,.37,.20);obj.updateMatrix();lights.setMatrixAt(li++,obj.matrix)}lights.instanceMatrix.needsUpdate=true;lights.computeBoundingSphere();base.add(lights);
 box(base,'#8e9084',-851,2.4,-1164,.11,4.8,.11);const sock=new T.Group();sock.position.set(-851,4.6,-1164);base.add(sock);for(let i=0;i<4;i++){const ring=new T.Mesh(new T.CylinderGeometry(.30-i*.047,.27-i*.047,.44,8,1,true),mat(i%2?'#e8ddc4':'#c96c3b'));ring.rotation.z=Math.PI/2;ring.position.x=.25+i*.40;sock.add(ring)}
 const parked=smallPlane('#d9c5a3'),moving=smallPlane('#dbe5e0');parked.position.set(A.stands[1].x,.03,A.stands[1].z);parked.rotation.y=.2;stand.add(parked,moving);G.aircraft?.register(parked,{kind:'light',staticPlane:true});G.aircraft?.register(moving,{kind:'light',available:()=>current.stage==='parked'});let current=airstripPose(0),lastStage='parked',audioState={active:false,position:moving.position,airborne:false};
 function registerMap(){const row={id:A.id,name:A.name,kind:'airport',district:'Ashen County',x:A.access.x,z:A.access.z,address:'Ashen County · General aviation airstrip',commercial:false};if(G.landmarks&&!G.landmarks.some(q=>q.id===A.id))G.landmarks.push({...row});if(G.addressBook&&!G.addressBook.some(q=>q.id===A.id||q.name===A.name))G.addressBook.push({...row})}
 function info(){panel(A.name,'General aviation · local aircraft activity. Stage: '+current.stage+'. Two plane stands, open maintenance hangar, marked landing strip. Scheduled passenger tickets remain at the commercial airports.',[['Set airstrip waypoint',()=>G.nav?.set(A.access.x,A.access.z,A.name)],['Close',()=>{}]])}
 function tick(dt,t){registerMap();if(G.airportAction?.label==='Airstrip information')G.airportAction=null;if(!G.playing)return;const p=(G.car?.g||G.ride?.g||G.hero).position,gap=Math.hypot(p.x-A.x,p.z-A.z),near=gap<235,room=G.interiorContext?.(p),show=near&&!(room&&!room.roof&&G.renderBudget?.exterior?.mode==='sealed');
  if(show&&!base.parent)G.scene.add(base);else if(!show&&base.parent)base.removeFromParent();current=airstripPose(G.s.clock);if(!G.aircraft?.owns(moving)){moving.position.set(current.x,current.y,current.z);moving.rotation.y=current.yaw;moving.userData.prop.rotation.z+=current.moving?dt*25:0;}sock.rotation.y=Math.sin(t*.55)*.35;
  audioState={active:!G.aircraft?.owns(moving)&&show&&current.moving&&Math.hypot(p.x-current.x,p.z-current.z)<160,position:moving.position,airborne:current.y>5};if(show&&current.stage==='takeoff'&&lastStage!=='takeoff')G.cityAudio?.sfx?.('plane-takeoff','',moving.position);lastStage=current.stage;
  if(show&&!G.car&&!G.ride&&!G.doorBusy&&Math.hypot(p.x-A.office.x,p.z-A.office.z)<4.5)G.airportAction={label:'Airstrip information',run:info};
 }
 registerMap();G.hooks.push(tick);G.ashenAirstrip={site:A,group:base,parked,moving,tick,info,get stage(){return current.stage},get audioState(){return audioState},get streamed(){return !!base.parent}};return G.ashenAirstrip;
}
