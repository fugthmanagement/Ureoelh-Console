// Survive first: nobody stands there and takes it. Plus sprint, jump, tree leaps, undead that persist, and distance LOD.
export function init(Q){const {T,EX,hero,folk,scene}=Q,S=()=>Q.state.lore||(Q.state.lore={skills:[],cult:[],flags:{}}),rnd=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const everyone=()=>[...folk,...(Q.raiders||[]),...EX.actors,...[...(Q.world?.rigs?.values()||[])]].filter((a,i,l)=>a&&a.g&&a.g.visible&&!a.recalled&&!a.away&&!a.dom&&l.indexOf(a)===i);
 const friendly=a=>a===hero||folk.includes(a)||a.undead||a.rec&&(a.rec.side==='player'||a.rec.side==='village'&&!a.rec.angry);
 const hurt=(t,d,by)=>{t.hp-=d;Q.spark(t,'#ffd34d');if(t.hp<=0&&!t.down){t.hp=0;Q.fall(t,by)}};
 const trees=()=>Q.solids.filter(s=>s.r===.6),TOP=4.6;
 /* ---------- leaping: ground to tree, tree to tree, anyone can ---------- */
 const air=new Map();
 function leap(a,dx,dz,far=15){const s=air.get(a),l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;let best=null,score=1e9;for(const t of trees()){const x=t.x-a.pos.x,z=t.z-a.pos.z,d=Math.hypot(x,z);if(d<1.5||d>far)continue;const c=(x*dx+z*dz)/d;if(c<.35)continue;const v=d*(2-c);if(v<score){score=v;best=t}}
  const h=s?.h||0,to=best?{x:best.x,z:best.z}:{x:a.pos.x+dx*(h>0?3:4),z:a.pos.z+dz*(h>0?3:4)};air.set(a,{from:{x:a.pos.x,z:a.pos.z},to,h,h0:h,h1:best?TOP:0,t:0,dur:best?.65:.55,tree:!!best,sit:0})}
 function flight(a,s,dt){if(s.t<s.dur){s.t=Math.min(s.dur,s.t+dt);const k=s.t/s.dur;a.pos.x=s.from.x+(s.to.x-s.from.x)*k;a.pos.z=s.from.z+(s.to.z-s.from.z)*k;s.h=s.h0+(s.h1-s.h0)*k+Math.sin(k*Math.PI)*2.4;a.legs[0].rotation.x=-.9;a.legs[1].rotation.x=.5}
  else if(s.tree){s.h=TOP;s.sit+=dt;a.pos.x=s.to.x;a.pos.z=s.to.z;if(a!==hero&&s.sit>2.5)air.set(a,{from:{...s.to},to:{x:s.to.x+1.6,z:s.to.z+1.6},h:TOP,h0:TOP,h1:0,t:0,dur:.5,tree:false,sit:0})}else{air.delete(a);return}
  a.pos.y=Q.ground(a.pos.x)+s.h}
 /* ---------- thrown stones ---------- */
 const rocks=[],rockGeo=new T.SphereGeometry(.16,6,5),rockMat=new T.MeshBasicMaterial({color:'#cfd3da'});
 function toss(a,t){const m=new T.Mesh(rockGeo,rockMat);m.position.set(a.pos.x,a.pos.y+1.3,a.pos.z);scene.add(m);rocks.push({m,t,by:a,life:1.2,d:6*Q.power(a.rank||0)})}
 /* ---------- survival brain: goal = stay alive. actions are picked by their conditions ---------- */
 const mind=new Map(),seen=new WeakMap();
 const ACTIONS=[
  {name:'climb',when:(a,m,d)=>a.hp<a.max*.3&&d<6&&!air.has(a)&&m.hop<=0,run:(a,m)=>{m.hop=5;leap(a,a.pos.x-m.t.pos.x,a.pos.z-m.t.pos.z,12)}},
  {name:'flee',when:a=>a.hp<a.max*.3,run:(a,m,d,dt)=>{const x=a.pos.x-m.t.pos.x,z=a.pos.z-m.t.pos.z,l=Math.hypot(x,z)||1,w=Math.sin(Q.state.time*5+m.seed)*.8;Q.step(a,(x/l-z/l*w)*4.6*dt,(z/l+x/l*w)*4.6*dt);a.face=Math.atan2(-x,-z);if(m.throw<=0&&d<14){m.throw=2.2;toss(a,m.t)}}},
  {name:'evade',when:(a,m)=>m.dodge>0,run:(a,m,d,dt)=>{const x=m.t.pos.x-a.pos.x,z=m.t.pos.z-a.pos.z,l=Math.hypot(x,z)||1;Q.step(a,-z/l*5*dt*m.side,x/l*5*dt*m.side)}},
  {name:'fight',when:()=>true,run:(a,m,d,dt)=>{const x=m.t.pos.x-a.pos.x,z=m.t.pos.z-a.pos.z;a.face=Math.atan2(-x,-z);if(d>1.7){Q.step(a,x/d*4*dt,z/d*4*dt);if(d>6&&m.throw<=0){m.throw=3;toss(a,m.t)}}else if(m.hit<=0){m.hit=.9;Q.attack(a);const qi=(a.rank||0)>=4&&(a.mp??60)>=8;if(qi){a.mp=(a.mp??60)-8;Q.spark(a,'#8ddcff')}hurt(m.t,7*Q.power(a.rank||0)*(qi?1.4:1),a);if(Math.random()<.3){m.dodge=.35;m.side=Math.random()<.5?1:-1}}}}];
 function threaten(a,t){if(a===hero||a===t)return;const m=mind.get(a)||{hit:0,throw:1,hop:0,dodge:0,side:1,seed:Math.random()*9};m.t=t;m.left=8;mind.set(a,m)}
 let engage=0;
 EX.tick.push(dt=>{const all=everyone();
  for(const a of [hero,...all]){const last=seen.get(a);seen.set(a,a.hp);if(last===undefined||a.hp>=last-.5)continue;a.calm=3;const mine=friendly(a);
   let t=null,best=9;for(const o of [hero,...all]){if(o===a||o.hp<=0||o.down>0||friendly(o)===mine)continue;const d=dist(o.pos,a.pos)-(o.swing>0?3:0);if(d<best){best=d;t=o}}if(!t)continue;threaten(a,t);
   for(const f of all)if(f!==a&&friendly(f)===mine&&!f.down&&dist(f.pos,a.pos)<16&&!mind.get(f)?.t)threaten(f,t)}
  if((engage-=dt)<=0){engage=.7;const mine=all.filter(a=>friendly(a)&&!a.down&&!a.away&&!a.dom&&a.hp>0&&a!==hero),them=all.filter(a=>!friendly(a)&&!a.down&&a.hp>0&&!a.rec?.yielded);
   for(const e of them)for(const f of mine){if(dist(e.pos,f.pos)>11||f.rec?.role==='child')continue;if(f.rec?.side==='village'&&!e.rec?.angry&&!e.enemy)continue;if(!mind.get(f))threaten(f,e);if(!mind.get(e))threaten(e,f);break}}
  for(const a of all)if(a.mp!==undefined){const m=mind.get(a);a.mp=m||a.foe?Math.max(0,a.mp-dt*((a.rank|0)>=12?2:0)):Math.min(60,a.mp+dt*4)}
  for(const [a,m] of mind){m.hit-=dt;m.throw-=dt;m.hop-=dt;m.dodge-=dt;m.left-=dt;if(m.left<=0||a.down>0||a.hp<=0||a.recalled||a.away||a.dom||!m.t||m.t.recalled||m.t.away||m.t.dom||!m.t.g.visible||m.t.hp<=0||m.t.down>0||m.t.yielded){mind.delete(a);continue}const d=dist(a.pos,m.t.pos)||.01;if(d>30){mind.delete(a);continue}if(d<6)m.left=Math.max(m.left,3);if(air.has(a))continue;const act=ACTIONS.find(x=>x.when(a,m,d));a.task=act.name;act.run(a,m,d,dt)}
  for(let i=rocks.length-1;i>=0;i--){const r=rocks[i],p=r.m.position,x=r.t.pos.x-p.x,y=r.t.pos.y+1.2-p.y,z=r.t.pos.z-p.z,l=Math.hypot(x,y,z),v=18*dt;r.life-=dt;if(l<.6||r.life<0){if(l<.9&&r.t.hp>0)hurt(r.t,r.d,r.by);scene.remove(r.m);rocks.splice(i,1)}else p.set(p.x+x/l*v,p.y+y/l*v,p.z+z/l*v)}});
 /* ---------- your sprint, jump and analog speed ---------- */
 let sprint=false,prev=null;
 const mk=(text,bottom,f)=>{const b=document.createElement('button');b.textContent=text;b.style.cssText=`position:fixed;right:172px;bottom:${bottom}px;z-index:20;width:76px;height:52px;border-radius:26px;background:#112238ee;color:#fff;border:2px solid #ffd34d;font:800 13px system-ui;touch-action:none`;b.hidden=true;document.body.append(b);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f(b)});return b};
 const runB=mk('🏃 Sprint',72,b=>{sprint=!sprint;b.style.background=sprint?'#8a5a12':'#112238ee'}),jumpB=mk('⤴ Jump',12,()=>jump());
 runB.id='qiSprint';jumpB.id='qiJump';
 function jump(){if(Q.mode!=='play'||hero.down>0||air.has(hero)&&air.get(hero).t<air.get(hero).dur)return;const j=Q.joy||{x:0,y:0},moving=prev&&dist(prev,hero.pos)>.01;leap(hero,-Math.sin(hero.face),-Math.cos(hero.face),sprint||moving?16:7)}
 addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='KeyF'){e.preventDefault();jump()}if(e.key==='Shift')sprint=true});addEventListener('keyup',e=>{if(e.key==='Shift')sprint=false});
 function move(){const j=Q.joy||{x:0,y:0},push=Math.min(1,Math.hypot(j.x,j.y))||1,s=air.get(hero);if(prev&&!s){const x=hero.pos.x-prev.x,z=hero.pos.z-prev.z,d=Math.hypot(x,z);if(d>.001&&d<1){let k=push<.55?.6:push<.85?1:1.35;if(sprint)k*=1.9+Math.min(1,(Q.state.step||0)*.07);Q.step(hero,x*(k-1),z*(k-1))}}
  if(s&&s.tree&&s.t>=s.dur&&Math.hypot(j.x,j.y)>.5){air.set(hero,{from:{...s.to},to:{x:s.to.x-Math.sin(hero.face)*2,z:s.to.z-Math.cos(hero.face)*2},h:TOP,h0:TOP,h1:0,t:0,dur:.45,tree:false,sit:0})}}
 /* ---------- far people are a box; up close they are people ---------- */
 const cube=new T.BoxGeometry(.7,1.7,.5),cubeMat=new T.MeshLambertMaterial({color:'#39465c'});
 EX.after=EX.after||[];let frame=Q.clock;EX.after.push(()=>{const dt=Math.min(.05,Math.max(0,Q.clock-frame));frame=Q.clock;runB.hidden=jumpB.hidden=Q.mode!=='play';move();for(const [a,s] of air)flight(a,s,dt);prev={x:hero.pos.x,z:hero.pos.z};
  for(const a of everyone()){const far=dist(a.pos,hero.pos)>70;if(far&&!a.box){a.box=new T.Mesh(cube,cubeMat);a.box.position.y=.85;a.g.add(a.box)}if(a.body)a.body.visible=!far;for(const l of [...(a.legs||[]),...(a.arms||[])])if(l.parent===a.g)l.visible=!far;if(a.box)a.box.visible=far}});
 const c=document.querySelector('canvas');if(c)c.style.filter='saturate(1.18) contrast(1.07) brightness(1.07)';
 return{mind,leap}}
