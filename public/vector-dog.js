// Guardian Dog: a friendly companion for Vector Strike. It trots with the player and attacks enemies/infected that get close.
// Host `h` supplies: scene(), height(x,z), damage(target,n,by), msg(text), now(), noise?.  Turn it off with localStorage 'vector-dog' = 'off'.
import {GLTFLoader} from './vendor/GLTFLoader.js';
export const DOG_FILE='assets/models/animals/guardian-dog-lite.glb';
export function createDog(T,h){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),g=new T.Group(),rig=new T.Group();g.add(rig);g.visible=false;
 // model faces +z natively; the group heading is atan2(dx,dz), so no flip is needed
 const self={team:0,name:'Guardian Dog',isDog:true,alive:true,hp:999,maxHp:999,armor:0,kills:0,deaths:0,assists:0,perks:[],sup:0,pos:g.position};
 let added=false,loaded=false,loading=false,target=null,pickIn=0,biteIn=0,barkIn=0,lunge=0,gait=0,speed=0,heading=0,idle=0;
 const on=()=>{try{return localStorage.getItem('vector-dog')!=='off'}catch{return true}};
 function load(){if(loading)return;loading=true;new GLTFLoader().loadAsync(new URL(DOG_FILE,import.meta.url).href).then(gl=>{gl.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false});rig.add(gl.scene);loaded=true}).catch(()=>{loading=false;self.failed=true})}
 const foe=(a,p)=>a.alive&&!a.downed&&a.team!==p.team&&!a.remote&&!a.isDog&&!(a.emerge>0)&&!a.flying;
 function place(x,z){g.position.set(x,h.height(x,z),z)}
 function spawn(p){if(!added){h.scene().add(g);added=true}load();const a=Math.random()*6.28;place(p.pos.x+Math.sin(a)*2.5,p.pos.z+Math.cos(a)*2.5);g.visible=loaded;target=null;self.alive=true}
 function step(to,sp,dt){const dx=to.x-g.position.x,dz=to.z-g.position.z,d=Math.hypot(dx,dz);if(d<.05)return d;const s=Math.min(d,sp*dt);heading=Math.atan2(dx,dz);place(g.position.x+dx/d*s,g.position.z+dz/d*s);speed=s/dt;return d-s}
 return {
  get actor(){return self},get ready(){return loaded},
  hide(){g.visible=false;target=null},
  update(dt,p,bots,active){
   if(!on()||!active||!p?.alive){if(added)g.visible=false;return}
   if(!added||!g.visible&&loaded)spawn(p);if(!loaded){return}g.visible=true;speed=0;
   const dp=g.position.distanceTo(p.pos);if(dp>55){place(p.pos.x-Math.sin(heading)*3,p.pos.z-Math.cos(heading)*3);target=null}
   if((pickIn-=dt)<=0){pickIn=.35;target=null;let best=26;for(const a of bots){if(!foe(a,p))continue;const d=a.pos.distanceTo(g.position),near=a.pos.distanceTo(p.pos);if(near<34&&d<best){best=d;target=a}}}
   if(target&&!foe(target,p))target=null;
   if(target){if(barkIn<=0&&g.position.distanceTo(target.pos)>6){barkIn=14;h.msg('GUARDIAN DOG · contact')}const left=step(target.pos,8.6,dt);biteIn-=dt;
    if(left<1.5&&biteIn<=0){biteIn=.85;lunge=.3;h.damage(target,22,self)}}
   else{const far=dp>4.5;if(far)step(p.pos,dp>12?9:6,dt);else if(dp<2.1&&dp>.1){const dx=g.position.x-p.pos.x,dz=g.position.z-p.pos.z;step(V(g.position.x+dx,0,g.position.z+dz),2,dt)}idle=far?0:idle+dt;if(idle>2.5&&!far){const lk=Math.atan2(p.pos.x-g.position.x,p.pos.z-g.position.z);heading+=(Math.sin(h.now()*.7)*.9+lk-heading)*Math.min(1,dt*1.5)}}
   barkIn-=dt;lunge=Math.max(0,lunge-dt);gait+=dt*speed*1.4;
   g.rotation.y=heading;rig.position.y=Math.abs(Math.sin(gait))*.07*Math.min(1,speed/5);rig.rotation.x=-.12*Math.min(1,speed/8)-lunge*.9;rig.rotation.z=Math.sin(gait)*.04*Math.min(1,speed/5);rig.position.z=lunge*.45;
  },
  reset(){target=null;if(added)g.visible=false}}}
