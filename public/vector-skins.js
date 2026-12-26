// Vector Strike: zombies wear the downloaded zombie models. Hitboxes, AI and damage are unchanged.
import * as MK from './model-kit.js?v=3';
const MAX=8,pending=new Set;let near=new Set,t=0;
window.VectorSkins=(dt,bots,camera)=>{if(!MK.on())return;
 if((t-=dt)<=0){t=.4;const d=b=>b.g.position.distanceToSquared(camera.position);const next=new Set(bots.filter(b=>b.isZombie&&b.alive&&d(b)<900).sort((a,b)=>d(a)-d(b)).slice(0,MAX));
  for(const b of near)if(!next.has(b))b.g.userData.skin?.visible(false);near=next;
  for(const b of near)if(!b.g.userData.skin&&!pending.has(b)){pending.add(b);MK.character(b.g,MK.pick('zombie',pending.size),{height:1.95,yaw:Math.PI,hide:()=>b.g.userData.body?[b.g.userData.body]:[]}).finally(()=>pending.delete(b))}}
 for(const b of near){const s=b.g.userData.skin;if(s){s.visible(true);s.update(dt)}}};
