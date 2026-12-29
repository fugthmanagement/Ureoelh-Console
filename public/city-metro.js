// Manhattan-style skyline, ATMs set into buildings, the military tank and random street encounters.
import * as T from './vendor/three.module.js';
import {G,say,panel,save} from './city3d.js?v=18';
import {spawnCar} from './city-cars.js?v=20';
const unit=new T.BoxGeometry(1,1,1),rnd=(a,b)=>a+Math.random()*(b-a);
/* upper floors on the blocks you walk between */
for(const m of [...G.towers]){if(Math.random()<.2)continue;let {x,z}=m.position,w=m.scale.x*.8,d=m.scale.z*.8,top=m.scale.y+.6;for(let i=0;i<(Math.random()<.45?2:1);i++){const h=rnd(12,34),t=new T.Mesh(unit,m.material);t.position.set(x,top+h/2,z);t.scale.set(w,h,d);m.parent.add(t);top+=h;w*=.66;d*=.66}
 if(Math.random()<.35){const s=new T.Mesh(unit,new T.MeshBasicMaterial({color:'#c9d4e4'}));s.position.set(x,top+5,z);s.scale.set(.3,10,.3);m.parent.add(s)}}
/* skyline across the water */
const far=new T.InstancedMesh(unit,new T.MeshBasicMaterial({color:'#2c3656'}),150),o=new T.Object3D();for(let i=0;i<150;i++){const a=i/150*6.283+rnd(-.02,.02),r=rnd(245,330),h=rnd(25,110);o.position.set(Math.cos(a)*r,h/2-3,Math.sin(a)*r);o.scale.set(rnd(9,20),h,rnd(9,20));o.updateMatrix();far.setMatrixAt(i,o.matrix)}G.scene.add(far);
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
  [`${name}: "I got a lick. Quick in, quick out. You in?"`,[["I'm in",()=>{if(Math.random()<.65){G.s.cash+=pay*2;G.s.licks=(G.s.licks||0)+1;say(`It went smooth. Your cut: $${pay*2}.`)}else say('It was a setup!');G.crime?.(Math.random()<.65?1:2,'The lick.')}],['Pass',()=>say(`${name}: "Your loss."`)]]],
  [`${name}: "Hey, can you spare $10? I'll remember it."`,[['Give $10',()=>{if(G.s.cash<10)return say('You do not have it.');G.s.cash-=10;G.s.rep=(G.s.rep||0)+1;say(`${name}: "Real one." (+respect)`)}],['Rob them',()=>{G.s.cash+=pay;G.hurt?.(n,30);G.crime?.(1,'Robbery.');say(`You took $${pay}.`)}]]],
  [`${name}: "You got a problem? You keep looking."`,[['Squabble up',()=>{n.angry=true;n.brave=true}],['"We good."',()=>say(`${name}: "Aight then."`)]]],
  [`${name}: "Somebody snatched my bag. I'll pay if you walk me to the corner."`,[['Sure',()=>{G.s.cash+=pay;say(`${name} paid you $${pay}.`)}],['Not my problem',()=>say(`${name} shakes their head.`)]]]];
 const [line,choices]=scenes[Math.random()*scenes.length|0];panel('Street encounter',line,choices)}
G.hooks.push(dt=>{reload-=dt;const stars=Math.ceil(G.wanted||0),me=(G.car?.g||G.ride?.g||G.hero).position;
 if(stars>=6&&(!tank||tank.dead||(tank!==G.car&&tank.g.position.distanceTo(me)>120))){tank??=makeTank(0,0);tank.dead=0;tank.hp=100;tank.g.position.set(Math.round((me.x-22)/44)*44+22,0,me.z+24);say('A tank rolls up.',3)}
 fire.hidden=!G.car?.tank;
 if((next-=dt)<=0){next=rnd(50,90);if(!G.car&&!stars&&document.getElementById('panel').hidden){const n=(G.people||[]).find(n=>!n.down&&!n.angry&&n.g.position.distanceTo(G.hero.position)<6);if(n)encounter(n);else next=8}}});
G.metro={encounter,makeTank};
