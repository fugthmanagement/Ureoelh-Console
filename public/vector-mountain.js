import {createBeasts} from './vector-beasts.js?v=1';
/* Gray Mountain: a storm map for Zombie Survival. Round 1: helicopter crash, then climb to camp 1. */
export const MOUNTAIN='Gray Mountain',SIZE=120,GOAL_X=92;
export const mountainHeight=(x,z)=>{
 const t=Math.max(0,Math.min(1,(x+120)/212)),smooth=t*t*(3-2*t);
 const climb=30*smooth,summit=17*Math.exp(-Math.pow((x-90)/36,2));
 const ridges=3.8*Math.exp(-Math.pow((x-36)/16,2))+2.2*Math.exp(-Math.pow((x-8)/12,2));
 const shoulders=Math.max(0,Math.abs(z)-35)*.52,rock=Math.sin(x*.045)*Math.cos(z*.06)*1.2;
 return Math.max(0,climb+summit+ridges+shoulders+rock);
};
export function createMountain(T,h){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rand=(a,b)=>a+Math.random()*(b-a);
 const mat=c=>new T.MeshLambertMaterial({color:c}),part=(parent,color,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);parent.add(m);return m};
 const rainLines=(count,spread,tall)=>{const a=new Float32Array(count*6);for(let i=0;i<count;i++){const x=rand(-spread,spread),y=rand(0,tall),z=rand(-spread,spread);a.set([x,y,z,x+.06,y+.8,z],i*6)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0xaec6d8,transparent:true,opacity:.55}));l.frustumCulled=false;return l};
 const fall=(rain,dt,tall)=>{const a=rain.geometry.attributes.position.array;for(let i=0;i<a.length;i+=6){let y=a[i+1]-dt*24;if(y<0)y+=tall;a[i+1]=y;a[i+4]=y+.8}rain.geometry.attributes.position.needsUpdate=true};
 let rain,flash,saved=null,apart=0,fails=0,beacon,bolt=4,banner,cut=null,done=false,half=false,round=1,syringes=0,dogClock=0;
 const LAST=5,TITLES=['Climb to Camp 1','Dog country · reach Camp 2','The rot · reach Camp 3','The alpha · kill it, then reach Camp 4','The summit · get to the house'],CAMPS=['Patched up. Three syringes: you can bring a fallen man back.','Something big is moving further up. Stay together.','Camp 3 secured. Something is howling above.','The pack is broken. The summit is next.',''];
 /* live intro: the thing walks in while the camera circles it; the fight is frozen so nobody gets hit */
 function intro(z,kind,title){if(cut||!beasts.firstTime(kind))return;const camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.1,400);z.emerge=0;z.pos.y=h.height(z.pos.x,z.pos.z);
  cut={scene:h.scene(),camera,t:0,len:4.5,after:()=>h.guard(3),tick(dt){const to=h.player().pos,dx=to.x-z.pos.x,dz=to.z-z.pos.z,l=Math.hypot(dx,dz)||1,s=z.g.scale.y;if(l>6){z.pos.x+=dx/l*dt*1.2;z.pos.z+=dz/l*dt*1.2;z.pos.y=h.height(z.pos.x,z.pos.z)}z.g.position.copy(z.pos);z.g.rotation.y=Math.atan2(-dx,-dz);const u=z.g.userData;u.legs?.forEach((q,i)=>q.rotation.x=Math.sin(this.t*7+i*Math.PI)*.5);u.arms?.forEach((q,i)=>q.rotation.x=1.4+Math.sin(this.t*5+i)*.35);
   const swing=Math.sin(this.t*.6)*.7,a=Math.atan2(dz,dx)+swing,d=2.6+s*1.9;camera.position.set(z.pos.x+Math.cos(a)*d,z.pos.y+1+s*.7,z.pos.z+Math.sin(a)*d);camera.lookAt(z.pos.x,z.pos.y+s*.9,z.pos.z);say(title,false)}};cut.tick(0)}
 const beasts=createBeasts(T,h,part,intro);
 function hound(z){const g=new T.Group(),body=new T.Group();g.add(body);const fur=['#3b3430','#544437','#2c2f2a'][Math.floor(Math.random()*3)];part(body,fur,0,.62,0,.42,.4,1.05);part(body,fur,0,.9,-.62,.34,.32,.36);part(body,'#241e1b',0,.83,-.86,.18,.14,.2);for(const x of [-.09,.09]){part(body,'#ff3b2f',x,.96,-.81,.05,.05,.03);part(body,fur,x*1.6,1.12,-.58,.08,.16,.08)}part(body,'#7a1f1f',.16,.7,.1,.12,.16,.3);part(body,fur,0,.8,.68,.1,.1,.42).rotation.x=.5;
  const legs=[-.16,.16].map(x=>{const l=new T.Group();l.position.set(x,.52,0);body.add(l);for(const z2 of [-.38,.38])part(l,fur,0,-.27,z2,.11,.52,.12);return l}),arms=[new T.Group(),new T.Group()];arms.forEach(a=>a.visible=false);
  z.g.remove(z.g.userData.body);z.g.add(body);z.g.userData={body,arms,legs,zombie:true};z.dogLike=true;z.name='Zombie dog';z.hp=40;z.speed=rand(3.6,4.6);z.army=false}
 function syringeUi(p,bots){let b=document.getElementById('syringeButton');const fallen=round>=2&&syringes>0&&p.alive&&!p.downed?bots.find(a=>a.team===0&&(!a.alive||a.downed)&&a.pos.distanceTo(p.pos)<3.5):null;if(!b){if(!fallen)return;b=document.createElement('button');b.id='syringeButton';b.type='button';b.style.cssText='position:absolute;left:50%;top:70%;transform:translateX(-50%);z-index:31;padding:11px 18px;border-radius:12px;border:2px solid #5dff8a;background:#10261bee;color:#fff;font:800 14px system-ui;pointer-events:auto';b.onpointerdown=e=>e.stopPropagation();document.getElementById('hud').append(b)}
  b.hidden=!fallen;if(fallen){b.textContent=`SYRINGE ${fallen.name} · ${syringes} left`;b.onclick=e=>{e.stopPropagation();if(syringes<=0)return;syringes--;h.revive(fallen);b.hidden=true}}}
 function hideBlur(){document.getElementById('squadBlur')?.remove()}
 /* Left 4 Dead rule: nobody gets left behind */
 function leash(dt,p,bots){if(done||!p.alive)return;let far=0,who=null;for(const a of bots)if(a.team===0&&a.alive){const d=a.pos.distanceTo(p.pos);if(d>far){far=d;who=a}}
  if(far<=20){apart=0;hideBlur();return}apart+=dt;let el=document.getElementById('squadBlur');if(!el){el=document.createElement('div');el.id='squadBlur';el.style.cssText='position:fixed;inset:0;z-index:25;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;font:900 26px system-ui;color:#fff;text-shadow:0 2px 8px #000';document.body.append(el)}
  const k=Math.min(1,Math.max((far-20)/16,apart/14));el.style.backdropFilter=el.style.webkitBackdropFilter=`blur(${(1+k*7).toFixed(1)}px)`;el.style.background=`rgba(40,0,0,${(k*.45).toFixed(2)})`;el.textContent=`WAIT FOR THEM! ${who.name} · ${Math.round(far)}m`;
  if(far>36||apart>14)this.fail('You left your squad behind')}
 /* finale: a farmhouse on the summit, boardable windows, five minutes to the helicopter */
 let hold=null,house=null;
 function buildHouse(scene){const gx=GOAL_X,gz=0,y=mountainHeight(gx,gz);for(const [dx,dz,w,d] of [[-3.55,-5,4.9,.4],[3.55,-5,4.9,.4],[-3.55,5,4.9,.4],[3.55,5,4.9,.4],[-6,-3.05,.4,3.9],[-6,3.05,.4,3.9],[6,-3.05,.4,3.9],[6,3.05,.4,3.9]])h.wall(gx+dx,gz+dz,w,d);
  part(scene,'#3b2a22',gx,y+3.4,gz,13,.3,11);part(scene,'#2b1f1a',gx,y+3.8,gz,9,.5,7);part(scene,'#4a3b2c',gx,y+.02,gz,12,.06,10);
  const windows=[[0,-5,0,-1],[0,5,0,1],[-6,0,-1,0],[6,0,1,0]].map(([dx,dz,nx,nz])=>({x:gx+dx,z:gz+dz,nx,nz,hp:0,boards:null}));
  const dogs=[0,1,2].map(i=>{const g=new T.Group();part(g,'#2e2a27',0,.45,0,.34,.34,.95);part(g,'#2e2a27',0,.7,-.55,.3,.28,.34);part(g,'#ff3b2f',0,.74,-.73,.2,.05,.03);for(const x of [-.12,.12])for(const z of [-.32,.32])part(g,'#241f1c',x,.16,z,.1,.36,.1);scene.add(g);return {g,a:i*2.1}});
  for(let i=0;i<10;i++){const x=gx+rand(-4.5,4.5),z=gz+rand(-3.6,3.6);h.addLoot(V(x,mountainHeight(x,z),z),[5,6,1,4,2,6,5,3,6,5][i])}
  house={x:gx,z:gz,y,windows,dogs}}
 function boards(w){const g=new T.Group();for(const up of [.8,1.35,1.9]){const m=part(g,'#9a7442',0,up,0,w.nz?2.4:.14,.3,w.nz?.14:2.4);m.rotation[w.nz?'z':'x']=rand(-.1,.1)}g.position.set(w.x,mountainHeight(w.x,w.z),w.z);h.scene().add(g);w.boards=g;w.hp=100}
 function boardUi(p){let b=document.getElementById('boardButton');const w=hold&&p.alive&&!p.downed?house.windows.find(w=>w.hp<=0&&Math.hypot(w.x-p.pos.x,w.z-p.pos.z)<2.4):null;if(!b){if(!w)return;b=document.createElement('button');b.id='boardButton';b.type='button';b.textContent='BOARD THE WINDOW';b.style.cssText='position:absolute;left:50%;top:60%;transform:translateX(-50%);z-index:31;padding:11px 18px;border-radius:12px;border:2px solid #d8a65a;background:#2a1e10ee;color:#fff;font:800 14px system-ui;pointer-events:auto';document.getElementById('hud').append(b)}b.hidden=!w;if(w)b.onclick=b.onpointerdown=e=>{e.stopPropagation();e.preventDefault();if(w.hp<=0){boards(w);h.noise(.25,.5,300);b.hidden=true}}}
 function holdout(dt,p,bots){hold.t-=dt;boardUi(p);
  for(const w of house.windows){if(w.hp<=0)continue;for(const z of bots){if(!z.isZombie||!z.alive)continue;const dx=z.pos.x-w.x,dz=z.pos.z-w.z,out=dx*w.nx+dz*w.nz,along=Math.abs(dx*w.nz-dz*w.nx);if(out<1.2&&out>-.4&&along<1.4){z.pos.x+=w.nx*(1.2-out);z.pos.z+=w.nz*(1.2-out);z.g.position.copy(z.pos);w.hp-=7*dt;w.boards.position.y=mountainHeight(w.x,w.z)+Math.random()*.04}}
   if(w.hp<=0){h.scene().remove(w.boards);w.boards=null;h.noise(.5,.6,220);h.msg('They punched through a window!')}}
  for(const d of house.dogs){d.a+=dt*.9;d.g.position.set(house.x+Math.cos(d.a)*5,house.y+3.55,house.z+Math.sin(d.a)*4);d.g.rotation.y=Math.atan2(Math.sin(d.a),-Math.cos(d.a)*.8)}
  const left=Math.max(0,Math.ceil(hold.t));banner.textContent=`HOLD THE SUMMIT · ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} · windows ${house.windows.filter(w=>w.hp>0).length}/4`;
  if(hold.t<=0)rescue(p,bots)}
 function rescue(p,bots){done=true;document.getElementById('boardButton')?.remove();banner.remove();banner=null;const alive=1+bots.filter(a=>a.team===0&&a.alive).length,scene=h.scene(),camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.1,400),at=V(house.x-15,mountainHeight(house.x-15,0),0),heli=new T.Group();
  part(heli,'#2f4a39',0,1.5,0,2.4,1.8,4.6);part(heli,'#2f4a39',0,1.9,3.8,.5,.5,3.4);part(heli,'#8fd0e0',0,1.8,-2.4,1.9,1,.2);for(const x of [-1.1,1.1])part(heli,'#1c2224',x,.2,0,.14,.14,3.8);const rotor=new T.Group();rotor.position.y=2.75;part(rotor,'#15191a',0,0,0,10,.08,.34);part(rotor,'#15191a',0,0,0,.34,.08,10);heli.add(rotor);scene.add(heli);
  cut={scene,camera,t:0,len:11,after:()=>h.finish(`VICTORY · SUMMIT SURVIVED · ${alive} of 5 flew home`),tick(dt){const k=Math.min(1,this.t/6),up=Math.max(0,this.t-8.5);rotor.rotation.y+=dt*28;heli.position.set(at.x,at.y+(1-k)*(1-k)*22+up*up*2,at.z);camera.position.set(at.x-10,at.y+4+up,at.z+11);camera.lookAt(heli.position.x,heli.position.y+1,heli.position.z);say(this.t<6?'The helicopter is here.':this.t<8.5?'Get on. Everyone who is left.':`Off the mountain · ${alive} of 5`,this.t>10)}};cut.tick(0)}
 const overlay=()=>{let o=document.getElementById('cutscene');if(!o){o=document.createElement('div');o.id='cutscene';o.innerHTML='<p></p><button type="button">SKIP</button>';o.style.cssText='position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:14px;padding:5vh 16px;color:#fff;font:800 22px system-ui;text-align:center;text-shadow:0 2px 6px #000';o.lastChild.style.cssText='align-self:flex-end;padding:10px 20px;border-radius:20px;border:1px solid #fff8;background:#0008;color:#fff;font:800 13px system-ui';o.lastChild.onclick=()=>cut&&end();o.onpointerdown=e=>e.stopPropagation();document.body.append(o)}return o};
 const say=(text,dark=0)=>{hideHud(true);const o=overlay();if(o.firstChild.textContent!==text)o.firstChild.textContent=text;o.style.background=`rgba(0,0,0,${dark})`};
 const hideHud=on=>{const e=document.getElementById('hud');if(e)e.style.visibility=on?'hidden':''};
 function end(){hideHud(false);const after=cut.after;cut=null;document.getElementById('cutscene')?.remove();after?.()}
 /* the flight in: ten aboard, then mayday */
 function crash(after){const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.1,200),cabin=new T.Group();scene.background=new T.Color('#3c4750');scene.fog=new T.Fog('#3c4750',8,60);const amb=new T.HemisphereLight('#cfe0ee','#30343a',1.6),red=new T.PointLight('#ff2a1a',0,14);red.position.set(0,2.2,-1);scene.add(amb,red,cabin);
  part(cabin,'#2c3436',0,-.1,0,3.6,.2,7);part(cabin,'#394245',0,2.75,0,3.6,.2,7);part(cabin,'#465055',-1.8,1.3,0,.15,2.8,7);part(cabin,'#465055',1.8,.35,0,.15,.9,7);for(const z of [-3.4,-1.1,1.2,3.4])part(cabin,'#465055',1.8,1.6,z,.15,2.4,.3);part(cabin,'#222a2c',0,1.3,-3.5,3.6,2.8,.15);
  const crew=[];for(let i=0;i<9;i++){const g=h.soldier(h.uniforms[i%3]),side=i%2?1:-1;g.scale.setScalar(.82);g.position.set(side*1.25,-.25,-2.9+Math.floor(i/2)*1.15);g.rotation.y=side*Math.PI/2;cabin.add(g);crew.push(g)}
  const storm=rainLines(500,14,12);storm.position.y=-4;scene.add(storm);camera.position.set(0,1.7,3);
  cut={scene,camera,after,t:0,len:13,tick(dt){const t=this.t;fall(storm,dt*1.6,12);const hit=t>4&&t<9.5,k=hit?Math.min(1,(t-4)/3):0;cabin.rotation.z=Math.sin(t*2)*.02+(hit?Math.sin(t*9)*.09*k+Math.max(0,t-7)*.22:0);cabin.rotation.x=hit?Math.sin(t*13)*.05*k+Math.max(0,t-7)*.12:0;cabin.position.y=hit?Math.sin(t*31)*.07*k:Math.sin(t*3)*.02;red.intensity=hit?(Math.sin(t*14)>0?30:2):0;amb.intensity=Math.random()<.015?5:1.6;camera.lookAt(Math.sin(t*.5)*1.2,1.2,-2);
   if(hit&&Math.random()<dt*3)h.noise(.35,.3,500);
   if(t<4)say('Ten of you, nine minutes out from Gray Mountain…');else if(t<6.5)say('PILOT: MAYDAY! MAYDAY! We are hit!');else if(t<9.5)say('HOLD ON! We are going down!',Math.max(0,(t-8.8)*1.4));else{if(!this.boom){this.boom=true;h.noise(1,.9,300)}say(t<11.3?'CRASH':'10 aboard. 5 made it. Get to Camp 1.',1)}}};cut.tick(0)}
 return {
  get cut(){return cut},get hold(){return hold},get house(){return house},get shielded(){return !!cut||done},
  checkpoint(){saved=h.snapshot()},
  restoreRound(n){if(!Number.isInteger(n)||n<1||n>LAST)return false;round=n;syringes=n>=2?3:0;done=false;half=false;apart=0;return true},
  fail(reason){if(cut)return;hideBlur();const n=round,scene=h.scene(),camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.1,400),at=this.lastPos||this.goal;
   cut={scene,camera,t:0,len:5,after:()=>{done=false;half=false;syringes=n>=2?3:0;apart=0;beasts.clear();h.restart(n,saved||[]);h.msg(`CHECKPOINT · ROUND ${n}`)},tick(){camera.position.set(at.x+6,at.y+7,at.z+8);camera.lookAt(at.x,at.y+1,at.z);say(`MISSION FAILED · ${reason}`,this.t>3.5)}};cut.tick()},get round(){return round},get syringes(){return syringes},get goal(){return V(GOAL_X,mountainHeight(GOAL_X,0),0)},
  /* what each freshly spawned zombie turns into */
  dress(z){if(beasts.dress(z,round))return;if(round>=2&&Math.random()<.3)hound(z)},
  step(dt){if(!cut)return;cut.t+=dt;cut.tick(dt);if(cut.t>=cut.len)end()},
  skip(){cut&&end()},
  reset(){hold=null;document.getElementById('boardButton')?.remove();beasts.reset();hideHud(false);hideBlur();apart=0;saved=null;cut=null;done=false;half=false;round=1;syringes=0;document.getElementById('syringeButton')?.remove();document.getElementById('cutscene')?.remove();banner?.remove();banner=null},
  /* dress the location; only this stretch of the mountain exists */
  build(){const scene=h.scene();hold=null;house=null;document.getElementById('boardButton')?.remove();if(round===LAST)buildHouse(scene);
   for(let i=0;i<110;i++){const x=rand(-112,112),z=rand(14,100)*(Math.random()<.5?-1:1);h.tree(x,z)}
   for(let i=0;i<46;i++){const x=rand(-95,82),z=rand(-40,40);if(Math.abs(z)<6||(round===LAST&&x>70))continue;const s=rand(1.4,3.6);h.rock(x,z,s)}
   for(let i=0;i<16;i++){const x=-88+i*11.5;h.addLoot(V(x,mountainHeight(x,0),rand(-16,16)),[5,6,1,4,2,6,5,3][i%8])}
   part(scene,'#4c5557',-108,mountainHeight(-108,8)+.9,8,6,1.8,2.6).rotation.z=.25;part(scene,'#333b3d',-102,mountainHeight(-102,13)+.4,13,7,.2,.5).rotation.y=.7;
   beacon=new T.Group();const beam=new T.Mesh(new T.CylinderGeometry(.5,.5,40,10,1,true),new T.MeshBasicMaterial({color:'#5dff8a',transparent:true,opacity:.35,depthWrite:false,fog:false}));beam.position.y=20;beacon.add(beam);part(beacon,'#6b5a3a',3,1.2,0,3,2.4,4);part(beacon,'#3f5c40',3,2.6,0,3.4,.4,4.4);beacon.position.set(GOAL_X,mountainHeight(GOAL_X,0),0);scene.add(beacon);
   rain=rainLines(900,24,18);scene.add(rain);flash=new T.AmbientLight('#dbe9ff',0);scene.add(flash)},
  begin(after){crash(after)},
  spawnPoint(p){const ahead=Math.random()<.78?rand(22,46):-rand(22,34),x=Math.max(-112,Math.min(112,p.pos.x+ahead)),z=Math.max(-42,Math.min(42,p.pos.z+rand(-28,28)));return h.spot(x,z,6)},
  update(dt,p,bots){if(!rain)return;fall(rain,dt,18);rain.position.set(p.pos.x,p.pos.y-3,p.pos.z);
   flash.intensity=Math.max(0,flash.intensity-dt*7);if((bolt-=dt)<=0){bolt=rand(5,12);flash.intensity=3.2;h.noise(1.4,.45,180)}
   const left=Math.max(0,Math.round(Math.hypot(GOAL_X-p.pos.x,p.pos.z)));
   if(!banner){banner=document.createElement('div');banner.id='campBanner';banner.style.cssText='position:absolute;left:50%;top:44px;transform:translateX(-50%);z-index:25;padding:6px 14px;border-radius:16px;background:#07160ccc;border:1px solid #5dff8a;color:#d8ffe2;font:800 13px system-ui;white-space:nowrap;pointer-events:none';document.getElementById('hud').append(banner)}
   const text=`ROUND ${round} · CAMP ${round} ▲ ${left}m`;beasts.update(dt,p,bots);if(cut)return;syringeUi(p,bots);this.lastPos=p.pos.clone();leash.call(this,dt,p,bots);if(cut)return;if(banner.textContent!==text)banner.textContent=text;
   if(!half&&p.pos.x>-8){half=true;h.msg('WAVE 2 · The horde is closing in')}
   const straggler=bots.find(a=>a.team===0&&a.alive&&a.pos.distanceTo(this.goal)>16);if(left<8&&straggler&&!done)banner.textContent=`WAIT FOR YOUR SQUAD · ${straggler.name} is still behind`;
  if(hold){holdout(dt,p,bots);return}
  if(round===LAST){if(left<9&&!straggler&&p.alive&&!p.downed){hold={t:300};syringes=5;h.restock();h.msg('THE SUMMIT · board the windows · 5 minutes')}else if(left<9&&straggler)banner.textContent=`WAIT FOR YOUR SQUAD · ${straggler.name} is still behind`;return}
  if(left<8&&beasts.bossAlive&&!done)banner.textContent='KILL THE ALPHA TO GET PAST';
  if(!done&&p.alive&&!p.downed&&left<8&&!straggler&&!beasts.bossAlive){done=true;banner.remove();banner=null;const alive=1+bots.filter(a=>a.team===0&&a.alive).length,n=round;
    const scene=h.scene(),camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.1,400),g=this.goal;
    cut={scene,camera,after:()=>{if(n>=LAST){h.finish(`VICTORY · ROUND ${n} CLEARED · ${alive} of 5 alive`);return}round++;beasts.clear();done=false;half=false;syringes=3;h.relocate(round);h.msg(`ROUND ${round} · ${TITLES[round-1]}`)},t:0,len:8,tick(){const a=this.t*.35;camera.position.set(g.x+Math.cos(a)*13,g.y+6,g.z+Math.sin(a)*13);camera.lookAt(g.x,g.y+1.5,g.z);say(this.t<4?`CAMP ${n} REACHED · ${alive} of 5 made it`:CAMPS[n-1])}};cut.tick()}}
 }
}
