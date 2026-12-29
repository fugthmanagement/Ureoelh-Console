// Indoors: nothing outside is visible, people inside can be talked to, punched, robbed or held, and police come in through the door.
import * as T from './vendor/three.module.js';
import {G,rooms,person,walk,move,say} from './city3d.js?v=17';
const S=()=>G.s,GUNS=['Pistol','Revolver','Uzi','SMG','Shotgun','Carbine'],armed=()=>GUNS.includes(S().weapon),people=()=>G.people||[];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
/* a black shell around the room you are in */
const shell=new T.Mesh(new T.BoxGeometry(70,80,70),new T.MeshBasicMaterial({color:'#05070c',side:T.BackSide,fog:false}));shell.visible=false;G.scene.add(shell);
const doorG=new T.Group(),hinge=new T.Group(),slab=new T.Mesh(new T.BoxGeometry(1.8,2.6,.12),new T.MeshStandardMaterial({color:'#7a4a2a'}));slab.position.set(.9,1.3,0);hinge.position.x=-.9;hinge.add(slab);doorG.add(hinge);doorG.visible=false;G.scene.add(doorG);
let room=null,locals=[],cops=[],timer=0,siege=0,hostage=null,swing=0,warned=0;
const add=o=>{people().push(o);return o},drop=o=>{G.scene.remove(o.g);const i=people().indexOf(o);if(i>=0)people().splice(i,1)};
const free=(x,z)=>!G.blocked(x,z,.4);
function enterRoom(m){room=m;hostage=null;siege=Math.ceil(G.wanted||0);timer=0;shell.position.set(m.x,39.9,0);shell.visible=true;doorG.position.set(m.x,0,m.d-.35);doorG.visible=true;
 const names=['Keisha','Andre','Lupe','Mr. Banks'];let n=0;for(const [dx,dz] of [[-m.w+2,1],[m.w-2,0],[-m.w+2.5,m.d-3],[m.w-2.5,-1.5]]){if(n>=3)break;const x=m.x+dx,z=dz;if(!free(x,z))continue;const g=person(['#ffad72','#76d9ff','#d58bff','#74d6a0'][n]);g.position.set(x,0,z);g.rotation.y=Math.atan2(-dx,-dz);locals.push(add({g,name:names[n],squat:true,indoor:true,hp:70,speed:3,tx:x,tz:z}));n++}}
function leaveRoom(){for(const o of [...locals,...cops])drop(o);locals=[];cops=[];room=null;hostage=null;shell.visible=doorG.visible=false}
function officer(swat,i){const g=person(swat?'#15171c':'#1b2a55'),cap=new T.Mesh(new T.BoxGeometry(.5,swat?.34:.18,.54),new T.MeshStandardMaterial({color:swat?'#0b0c10':'#10162e'}));cap.position.set(0,2.28,.02);g.add(cap);g.position.set(room.x+(i%2?.7:-.7),0,room.d-1.2);
 return add({g,name:swat?'SWAT':'Officer',squat:true,indoor:true,cop:true,swat,hp:swat?160:90,cool:1})}
const hurt=G.hurt;G.hurt=(n,dmg,car)=>{if(!n.cop)return hurt?.(n,dmg,car);n.hp-=dmg;G.cityAudio?.sfx('hit');G.crime?.(1,'You attacked an officer.',true);if(n.hp<=0){n.down=99;n.g.rotation.x=-1.5;n.g.position.y=.3}};
function release(){if(hostage)say(hostage.name+' got away from you.',3);hostage=null}
function rob(o){o.robbed=true;const take=30+(Math.random()*90|0);S().cash+=take;say(o.name+': "Take it! Just don’t shoot!" +$'+take,4);G.crime?.(2,'Armed robbery.')}
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;
 const m=h.x>500?rooms.find(r=>Math.abs(h.x-r.x)<r.w&&Math.abs(h.z-(r.z||0))<r.d):null;
 if(m!==room){if(room)leaveRoom();if(m)enterRoom(m)}
 if(!room)return;
 siege=Math.max(siege,Math.ceil(G.wanted||0));if(siege)G.wanted=Math.max(G.wanted||0,siege);
 /* people inside */
 let near=null,best=2.4;for(const o of locals){if(o.down)continue;const d=dist(o.g.position,h);if(d<best){best=d;near=o}
  if(o===hostage){const f=G.hero.rotation.y;o.g.position.set(h.x+Math.sin(f)*.9,0,h.z+Math.cos(f)*.9);o.g.rotation.y=f;o.g.arms[0].rotation.x=o.g.arms[1].rotation.x=-2.8}else if(!o.angry){const scared=armed()&&d<7;o.g.arms[0].rotation.x=o.g.arms[1].rotation.x=scared?-2.8:0}}
 if(hostage&&(hostage.down||!armed()))release();
 if(hostage)G.action={label:'Let '+hostage.name+' go',run:release};
 else if(near&&!near.angry&&(!G.action||!/exit/i.test(G.action.label))){const o=near;G.action=armed()?{label:o.robbed?'Take hostage':'Rob / hostage',run:()=>{if(o.robbed)return void(hostage=o);G.side&&rob(o);hostage=o}}:{label:'Talk to '+o.name,run:()=>{o.g.rotation.y=Math.atan2(h.x-o.g.position.x,h.z-o.g.position.z);say(o.name+': "'+['You new around here?','Line been slow all day.','I ain’t see nothing.'][t%3|0]+'"',4)}}}
 /* police use the door */
 const stars=Math.ceil(G.wanted||0),swat=stars>=4,alive=cops.filter(c=>!c.down);
 if(!stars){for(const c of cops)drop(c);cops=[];siege=0;timer=0;return}
 if(!alive.length){if(hostage&&!swat){if((warned-=dt)<=0){warned=7;say('Police outside: "Let the hostage go and come out!"',4)}timer=0}
  else if((timer+=dt)>(swat?3:7)){timer=0;swing=1;G.cityAudio?.sfx('door');for(let i=0;i<(swat?4:2);i++)cops.push(officer(swat,i));say(swat?'SWAT: "GO GO GO!"':'Officer: "FREEZE! Let me see your hands!"',4)}}
 if(swing>0){swing=Math.max(0,swing-dt*.6);hinge.rotation.y=Math.sin(Math.min(1,(1-swing)*3)*Math.PI/2)*1.7*(swing>0?1:0)}
 const covered=locals.some(o=>!o.down&&dist(o.g.position,h)<2.5);
 for(const c of cops){if(c.down)continue;const p=c.g.position,d=dist(p,h);
  if(hostage&&!swat){const dz=room.d-1.2-p.z;if(Math.abs(dz)>.3){move(p,0,Math.sign(dz)*2*dt);walk(c.g,true,t)}else{drop(c);cops=cops.filter(x=>x!==c)}continue}
  c.g.rotation.y=Math.atan2(h.x-p.x,h.z-p.z);const stop=swat?5:1.3;if(d>stop){move(p,(h.x-p.x)/d*2.6*dt,(h.z-p.z)/d*2.6*dt);walk(c.g,true,t)}else walk(c.g,false,t);
  c.g.arms[1].rotation.x=-1.5;
  if(!swat&&d<1.8&&(G.handsUp||!armed())){G.held=true;if((c.hold=(c.hold||0)+dt)>2.5){leaveRoom();G.busted?.('Cuffed inside.');return}}else c.hold=0;
  const shoot=!covered&&!G.handsUp&&(swat||(armed()&&G.lethal?.()));
  if(shoot&&(c.cool-=dt)<=0){c.cool=swat?.8:1.6;G.cityAudio?.sfx('gun','Pistol');if(Math.random()<.4){S().hp=(S().hp??100)-(swat?11:7);say('You are hit!',1);if(S().hp<=0){leaveRoom();G.hospital?.('Shot by the police.');return}}}}});
G.indoor={get cops(){return cops},get locals(){return locals},get hostage(){return hostage},get room(){return room}};
