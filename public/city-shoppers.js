// Stores feel open for business: stocked wall shelves and shoppers pushing carts.
import * as T from './vendor/three.module.js';
import {G,rooms,person,walk,move} from './city3d.js?v=18';
const unit=new T.BoxGeometry(1,1,1),mats={},bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const rnd=(a,b)=>a+Math.random()*(b-a),goods=['#e8a22c','#c8253a','#1fa6e0','#4fae5a','#e8e8e8','#7a4bd1'];
const NOT_A_STORE=/home|apartment|bank|club|lounge|hospital|prison|jewels/i,made=new Map();
function stock(m){const list=[];
 for(const side of [-1,1]){const x=side*(m.w-.45);for(const y of [.7,1.5,2.3]){bx(m.g,'#6b5342',x,y,0,.6,.08,m.d*1.2);for(let z=-m.d*.55;z<=m.d*.55;z+=.8)bx(m.g,goods[Math.random()*goods.length|0],x,y+.25,z,.4,.4,.45)}}
 for(let i=0;i<3;i++){const g=person(['#2d5f9a','#8c2f5a','#3f7a4a','#c07a2a'][i%4]),cart=new T.Group();g.position.set(m.x+rnd(-m.w+2,m.w-2),0,rnd(.5,m.d-1.5));
  bx(cart,'#aab4c0',0,.75,0,.7,.4,.9);for(const x of [-.3,.3])for(const z of [-.35,.35])bx(cart,'#222831',x,.3,z,.08,.5,.08);bx(cart,goods[i],0,1.05,0,.45,.25,.5);G.scene.add(cart);
  list.push({g,cart,tx:g.position.x,tz:g.position.z,wait:rnd(0,3)})}
 made.set(m,list);return list}
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;
 for(const m of rooms){if(NOT_A_STORE.test(m.id)||(m.kind&&m.kind!=='store'))continue;const here=Math.abs(h.x-m.x)<m.w+1&&Math.abs(h.z-(m.z||0))<m.d+1;let list=made.get(m);if(!list&&here)list=stock(m);if(!list)continue;
  for(const s of list){s.g.visible=s.cart.visible=here&&!s.g.userData.gone;if(!here)continue;const p=s.g.position;
   if(s.wait>0){s.wait-=dt;walk(s.g,false,t)}else{const dx=s.tx-p.x,dz=s.tz-p.z,d=Math.hypot(dx,dz),was={x:p.x,z:p.z};
    if(d>.3){move(p,dx/d*1.6*dt,dz/d*1.6*dt);s.g.rotation.y=Math.atan2(dx,dz);walk(s.g,true,t);if(Math.hypot(p.x-was.x,p.z-was.z)<.4*dt)d>0&&(s.tx=p.x,s.tz=p.z)}
    else{s.wait=rnd(1,4);s.tx=m.x+rnd(-m.w+1.6,m.w-1.6);s.tz=rnd(-m.d+2,m.d-1.6)}}
   const f=s.g.rotation.y;s.cart.position.set(p.x+Math.sin(f)*.9,0,p.z+Math.cos(f)*.9);s.cart.rotation.y=f;s.g.arms[0].rotation.x=s.g.arms[1].rotation.x=-1.1}}});
G.shoppers=made;
