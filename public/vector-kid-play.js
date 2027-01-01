// Separate, noncompetitive alphabet/number practice. No combat, hit damage,
// weapon effects, match rewards or multiplayer messages run while active.
export function createKidPlay(T,{scene,start,yaw=0,pitch=0,open,ground,visible,announce,sound,volume=()=>.5}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),seq=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',...Array.from({length:20},(_,i)=>String(i+1))];
 const group=new T.Group();group.name='kid-practice';scene.add(group);
 const camera=new T.PerspectiveCamera(66,1,.15,450),pos=start.clone(),robots=[],cards=[],textures=new Map(),audioCache=new Map(),shared=[];
 let heading=yaw,tilt=clamp(pitch,-.25,.25),time=0,cool=0,tags=0,last='',target=null,manualAt=0,disposed=false,playing=null;
 const toneColors=['#83cde9','#f4c971','#a4d7a0','#bdadeb','#edabd1','#edb591'];
 const bodyGeo=new T.SphereGeometry(1,14,10),irisGeo=new T.SphereGeometry(.095,9,7),footGeo=new T.SphereGeometry(.18,9,7);
 const eyeMat=new T.MeshBasicMaterial({color:'#26383e'}),glintMat=new T.MeshBasicMaterial({color:'#f8fbeb'});shared.push(bodyGeo,irisGeo,footGeo,eyeMat,glintMat);
 const materialColors=toneColors.map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.19,roughness:.8}));shared.push(...materialColors);
 function spriteFor(s){if(!textures.has(s)){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');c.fillStyle='#fff4d5';c.beginPath();if(c.roundRect)c.roundRect(10,10,236,236,38);else c.rect(10,10,236,236);c.fill();c.strokeStyle='#64a6bd';c.lineWidth=7;c.stroke();c.fillStyle='#203f52';c.font='900 '+(s.length===2?145:180)+'px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,128,139);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;textures.set(s,tex)}const m=new T.SpriteMaterial({map:textures.get(s),transparent:true,depthTest:true,depthWrite:false});const spr=new T.Sprite(m);spr.name='Learning billboard '+s;spr.scale.set(2.1,2.1,1);return spr}
 function findSpot(i){for(let k=0;k<96;k++){const a=(i*2.4+k*.43),r=5+(k%5)*1.7,x=pos.x+Math.cos(a)*r,z=pos.z+Math.sin(a)*r,y=ground(x,z);const q=V(x,y,z);if(open(x,z,.75)&&visible(pos.clone().add(V(0,1.3,0)),q.clone().add(V(0,1.2,0)))&&robots.every(b=>!b.active||b.pos.distanceTo(q)>1.6))return q}return null}
 function createBot(i){const g=new T.Group();g.name='Friendly letter robot';const body=new T.Mesh(bodyGeo,materialColors[i%materialColors.length]);body.scale.set(.63,.69,.53);body.position.y=1.06;g.add(body);
  for(const x of [-.19,.19]){const e=new T.Mesh(irisGeo,eyeMat);e.position.set(x,1.16,-.48);g.add(e);const dot=new T.Mesh(irisGeo,glintMat);dot.scale.setScalar(.32);dot.position.set(x-.025,1.19,-.56);g.add(dot);const f=new T.Mesh(footGeo,materialColors[i%materialColors.length]);f.position.set(x,.3,0);f.scale.set(1.35,.9,1.25);g.add(f)}
  g.visible=false;group.add(g);const q={id:i,g,pos:V(),active:false,wait:0};robots.push(q);return q}
 function respawn(b){const q=findSpot(b.id);if(!q){b.wait=.7;return}b.pos.copy(q);b.g.position.copy(q);b.active=true;b.wait=0;b.g.visible=true}
 for(let i=0;i<7;i++)respawn(createBot(i));for(const key of ['letter-a','letter-b','number-1']){try{const a=new Audio('kid-audio/'+key+'.mp3');a.preload='auto';audioCache.set(key,a)}catch{}}
 function nearest(){const from=pos.clone().add(V(0,1.3,0));let b=null,dist=Infinity;for(const r of robots){if(!r.active)continue;const d=r.pos.distanceToSquared(pos);if(d<dist&&visible(from,r.pos.clone().add(V(0,1.1,0)))){b=r;dist=d}}return b}
 function step(q,dx,dz,r=.55){if(open(q.x+dx,q.z,r))q.x+=dx;if(open(q.x,q.z+dz,r))q.z+=dz;q.y=ground(q.x,q.z)}
 function aim(dt){const card=cards.at(-1);const current=target?.active&&visible(pos.clone().add(V(0,1.3,0)),target.pos.clone().add(V(0,1.1,0)))?target:null;target=current||nearest();const focus=card&&card.age<1.3?card.sprite.position:target?.pos.clone().add(V(0,1.1,0));if(!focus)return;const a=focus.clone().sub(pos.clone().add(V(0,1.3,0)));const desired=-Math.atan2(a.x,-a.z),diff=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));heading+=clamp(diff,-dt*3.1,dt*3.1);const pt=clamp(Math.atan2(a.y,Math.hypot(a.x,a.z)),-.20,.30);tilt+=(pt-tilt)*Math.min(1,dt*7)}
 function playSymbol(s){try{if(playing){playing.pause();playing.currentTime=0}const key=/^\d+$/.test(s)?'number-'+s:'letter-'+s.toLowerCase();let a=audioCache.get(key);if(!a){a=new Audio('kid-audio/'+key+'.mp3');a.preload='auto';audioCache.set(key,a)}a.volume=clamp(volume()*.65,0,.42);a.currentTime=0;playing=a;a.play().catch(()=>sound?.());}catch{sound?.()}}
 function tag(){if(disposed||cool>0||(cards.at(-1)?.age??2)>0&&(cards.at(-1)?.age??2)<1.3||(playing&&!playing.paused&&!playing.ended&&playing.currentTime<2.2))return false;const b=target?.active?target:nearest();if(!b)return false;cool=1.15;const s=seq[tags%seq.length];tags++;last=s;b.active=false;b.wait=2.3;b.g.visible=false;target=null;
  const spr=spriteFor(s);spr.position.copy(b.pos).add(V(0,1.55,0));group.add(spr);cards.push({sprite:spr,age:0});while(cards.length>4){const old=cards.shift();old.sprite.removeFromParent();old.sprite.material.dispose()}
  announce?.(tags,s);playSymbol(s);return true;
 }
 function update(dt,input={}){if(disposed)return;time+=dt;cool=Math.max(0,cool-dt);let x=clamp(input.x||0,-1,1),z=clamp(input.z||0,-1,1);if(Math.hypot(x,z)>.12){manualAt=time;const m=Math.max(1,Math.hypot(x,z));step(pos,(Math.cos(heading)*x-Math.sin(heading)*z)*dt*3.1/m,(-Math.sin(heading)*x-Math.cos(heading)*z)*dt*3.1/m)}else if(time-manualAt>1.5&&target?.active&&target.pos.distanceTo(pos)>4.5){const v=target.pos.clone().sub(pos);v.y=0;v.normalize();step(pos,v.x*dt*.68,v.z*dt*.68)}
  for(const b of robots){if(!b.active){b.wait-=dt;if(b.wait<=0)respawn(b);continue}const d=pos.clone().sub(b.pos);d.y=0;const len=d.length();if(len>2.6){d.normalize();step(b.pos,d.x*dt*1.3,d.z*dt*1.3,.55)}b.g.position.copy(b.pos);b.g.position.y+=.06*Math.sin(time*4+b.id);b.g.rotation.y=Math.atan2(-(pos.x-b.pos.x),-(pos.z-b.pos.z))}
  if(!nearest()){const r=robots.find(b=>b.active);if(r){r.active=false;r.g.visible=false;r.wait=0;respawn(r)}}
  aim(dt);if(input.fire)tag();for(let i=cards.length-1;i>=0;i--){const c=cards[i];c.age+=dt;c.sprite.position.y+=dt*.32;if(c.age>1.75)c.sprite.material.opacity=clamp((2.5-c.age)/.75,0,1);if(c.age>=2.5){c.sprite.removeFromParent();c.sprite.material.dispose();cards.splice(i,1)}}
 }
 function draw(renderer,keep){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();camera.rotation.order='YXZ';camera.position.copy(pos).add(V(0,1.3,0));camera.rotation.set(tilt,heading,0);
  const hidden=[];for(const o of scene.children)if(o!==group&&!o.isLight&&!keep(o)&&o.visible){hidden.push(o);o.visible=false}const background=scene.background,lighting=[];
  if(background?.isColor)scene.background=new T.Color('#b9d9ec');for(const o of scene.children)if(o.isLight){lighting.push([o,o.intensity,o.color.clone()]);o.intensity=Math.max(1.8,o.intensity);o.color.set('#ffffff')}
  const fog=scene.fog?.color?.clone();if(fog)scene.fog.color.set('#b9d9ec');
  try{renderer.setRenderTarget(null);renderer.render(scene,camera)}finally{for(const o of hidden)o.visible=true;scene.background=background;for(const [o,i,c] of lighting){o.intensity=i;o.color.copy(c)}if(fog)scene.fog.color.copy(fog)}
 }
 function close(){if(disposed)return;disposed=true;for(const a of audioCache.values()){a.pause();a.removeAttribute('src')}for(const c of cards)c.sprite.material.dispose();for(const t of textures.values())t.dispose();for(const o of shared)o.dispose();group.removeFromParent()}
 return {update,draw,tag,close,group,camera,pos,robots,cards,get tags(){return tags},get last(){return last},get heading(){return heading},get tilt(){return tilt}};
}
