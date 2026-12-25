// Gray Mountain special infected: toxic giants, spitters (round 3+), crows and the alpha wolf pack (round 4+).
export function createBeasts(T,h,part,intro){
 let list=[],fx=[],seen=new Set(),giantAt=0,wolf=null;
 const rand=(a,b)=>a+Math.random()*(b-a);
 const orb=(color,x,y,z,r)=>{const m=new T.Mesh(new T.SphereGeometry(r,8,6),new T.MeshBasicMaterial({color,transparent:true}));m.position.set(x,y,z);h.scene().add(m);return m};
 const ground=(x,z)=>h.height(x,z);
 function splat(at,color,n,reach){for(let i=0;i<n;i++){const a=rand(0,6.28),d=rand(.2,reach),m=orb(color,at.x,at.y+.8,at.z,rand(.08,.22));fx.push({m,t:rand(1.4,2.8),vx:Math.cos(a)*d*1.6,vz:Math.sin(a)*d*1.6,vy:rand(2,5)})}}
 function hurt(by,a,n){by.throwing=true;h.damage(a,n,by);by.throwing=false}
 function burst(z,p,bots){splat(z.pos,'#8ee83a',60,6);h.noise(.7,.7,180);for(const a of [p,...bots])if(a.team===0&&a.alive){const d=a.pos.distanceTo(z.pos);if(d<7)hurt(z,a,55*(1-d/8))}h.msg('The giant burst · stay back from the next one')}
 function swap(z,body,legs){const arms=[new T.Group(),new T.Group()];arms.forEach(a=>a.visible=false);z.g.remove(z.g.userData.body);z.g.add(body);z.g.userData={body,arms,legs,zombie:true};z.army=false}
 function add(z,kind,hp,speed){z.kind=kind;z.hp=z.maxHp=hp;z.speed=speed;z.armor=0;z.cool=rand(3,6);list.push(z);return z}
 function giant(z){add(z,'giant',650,1.05);z.name='Toxic giant';z.g.scale.setScalar(1.9);const b=z.g.userData.body;part(b,'#79b83c',0,1.05,-.18,.78,.7,.55);for(let i=0;i<9;i++)part(b,'#c6f04a',rand(-.38,.38),rand(.8,1.6),rand(-.5,-.38),.11,.11,.11);part(b,'#5d8f30',0,1.5,.2,.7,.42,.3);
  intro(z,'giant','TOXIC GIANT · it throws the dead · do not stand next to it when it dies')}
 function spitter(z){add(z,'spitter',90,1.6);z.name='Spitter';const b=z.g.userData.body;part(b,'#b6d94c',0,1.52,-.24,.3,.22,.18);part(b,'#d8ff5a',0,1.68,-.22,.14,.08,.08);intro(z,'spitter','SPITTER · acid from range')}
 function crow(z){const body=new T.Group();part(body,'#14151a',0,1.3,0,.26,.24,.5);part(body,'#14151a',0,1.45,-.32,.18,.18,.2);part(body,'#d9a321',0,1.42,-.47,.07,.06,.14);for(const x of [-.06,.06])part(body,'#ff3b2f',x,1.49,-.42,.04,.04,.02);
  const wings=[-1,1].map(s=>{const w=new T.Group();w.position.set(s*.12,1.34,0);body.add(w);part(w,'#202229',s*.34,0,0,.66,.05,.3);return w});swap(z,body,[new T.Group(),new T.Group()]);add(z,'crow',14,rand(5,6));z.name='Carrion crow';z.wings=wings;intro(z,'crow','CARRION CROWS · they come in over your head')}
 function wolfBody(z,fur,eye,s){const body=new T.Group();part(body,fur,0,.72,0,.55,.55,1.25);part(body,fur,0,.98,-.55,.66,.6,.5);part(body,fur,0,1.14,-.94,.42,.4,.42);part(body,'#17140f',0,1.02,-1.22,.24,.18,.26);for(const x of [-.12,.12]){part(body,eye,x,1.22,-1.16,.07,.06,.03);part(body,fur,x*1.4,1.46,-.86,.1,.24,.1);part(body,'#e8e2cf',x*.6,.93,-1.3,.04,.1,.04)}part(body,fur,0,.95,.82,.18,.18,.6).rotation.x=.6;for(let i=0;i<5;i++)part(body,'#8a2222',rand(-.28,.28),rand(.65,1.05),rand(-.4,.5),.06,.14,.14);
  const legs=[-.22,.22].map(x=>{const l=new T.Group();l.position.set(x,.6,0);body.add(l);for(const zz of [-.45,.45])part(l,fur,0,-.31,zz,.16,.6,.18);return l});swap(z,body,legs);z.g.scale.setScalar(s);z.dogLike=true}
 function alpha(z){wolfBody(z,'#55514c','#ffd21f',2.4);add(z,'wolf',2600,3.4);z.name='ALPHA WOLF';wolf=z;intro(z,'wolf','THE ALPHA · it calls its pups · kill it to get past')}
 function pup(z){wolfBody(z,'#77716a','#ff3b2f',.55);add(z,'pup',1,rand(5.2,6.2));z.name='Wolf pup'}
 return {
  get bossAlive(){return !!wolf?.alive},
  clear(){list=[];fx=[];wolf=null;giantAt=0},
  reset(){this.clear();seen.clear()},
  firstTime(kind){if(seen.has(kind))return false;seen.add(kind);return true},
  dress(z,round){if(round<3)return false;const giants=list.filter(q=>q.kind==='giant'&&q.alive).length;
   if(round>=4&&round<5&&!wolf){alpha(z);return true}
   if(giantAt<=0&&giants<(round>=5?2:1)){giantAt=round===3?18:28;giant(z);return true}
   const r=Math.random();if(r<.12){spitter(z);return true}if(round>=4&&r<.26){crow(z);return true}return false},
  update(dt,p,bots){giantAt-=dt;const now=h.now();
   for(const z of list){
    if(!z.alive){if(!z.popped){z.popped=true;if(z.kind==='giant')burst(z,p,bots);if(z.kind==='wolf'){splat(z.pos,'#8a1f1f',40,4);h.msg('THE ALPHA IS DOWN · move')}}continue}
    if(z.flying){const f=z.flying;f.t+=dt/1.1;const k=Math.min(1,f.t);z.pos.lerpVectors(f.from,f.to,k);z.pos.y=ground(z.pos.x,z.pos.z)+Math.sin(k*Math.PI)*4;z.g.position.copy(z.pos);z.g.rotation.x=k*6.28;if(k>=1){z.flying=null;z.g.rotation.x=0;z.pos.y=ground(z.pos.x,z.pos.z);z.g.position.copy(z.pos);splat(z.pos,'#4c5a2c',8,1.5);for(const a of [p,...bots])if(a.team===0&&a.alive&&a.pos.distanceTo(z.pos)<2.2)hurt(z,a,14)}continue}
    if(z.wings){const flap=Math.sin(now*16+z.phase||now*16);z.wings[0].rotation.z=flap*.8;z.wings[1].rotation.z=-flap*.8;z.g.userData.body.position.y=.35+Math.sin(now*3)*.25}
    z.cool-=dt;if(z.cool>0||(z.emerge||0)>0)continue;const d=z.pos.distanceTo(p.pos);
    if(z.kind==='giant'&&d>7&&d<34){z.cool=8;const t=h.make(z.pos.clone());t.emerge=0;t.hp=40;t.flying={t:0,from:z.pos.clone().add(new T.Vector3(0,2,0)),to:p.pos.clone()};t.stunUntil=now+1.25;list.push(t);h.msg('INCOMING · the giant threw one')}
    else if(z.kind==='spitter'&&d<20){z.cool=4.5;fx.push({m:orb('#c8ff3c',z.pos.x,z.pos.y+1.7,z.pos.z,.22),t:.9,from:z.pos.clone().add(new T.Vector3(0,1.7,0)),to:p.pos.clone(),by:z})}
    else if(z.kind==='wolf'&&d<45){z.cool=9;const alive=list.filter(q=>q.kind==='pup'&&q.alive).length;h.noise(1.2,.6,420);h.msg('The alpha howls · pups!');for(let i=0;i<Math.min(3,7-alive);i++){const at=z.pos.clone();at.x+=rand(-3,3);at.z+=rand(-3,3);const q=h.make(at);q.emerge=0;pup(q)}}
    else z.cool=.5}
   for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t-=dt;
    if(f.by){const k=1-Math.max(0,f.t)/.9;f.m.position.lerpVectors(f.from,f.to,k);f.m.position.y+=Math.sin(k*Math.PI)*2.5;if(f.t<=0){splat(f.to,'#c8ff3c',10,1.6);for(const a of [p,...bots])if(a.team===0&&a.alive&&a.pos.distanceTo(f.to)<1.8)hurt(f.by,a,12)}}
    else{f.vy-=12*dt;f.m.position.x+=f.vx*dt;f.m.position.z+=f.vz*dt;f.m.position.y+=f.vy*dt;const y=ground(f.m.position.x,f.m.position.z)+.05;if(f.m.position.y<y){f.m.position.y=y;f.vx=f.vz=f.vy=0;f.m.scale.y=.2}f.m.material.opacity=Math.min(1,f.t)}
    if(f.t<=0){h.scene().remove(f.m);fx.splice(i,1)}}}
 }
}
