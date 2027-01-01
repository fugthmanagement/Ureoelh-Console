// Optional seasonal art and a game-world clock. Original procedural snow
// contact sound; no recordings or external media. All decoration is render-only.
export function createSeason(T,scene,{audioContext=()=>null,random=Math.random}={}){
 const root=new T.Group();root.name='vector-season';root.userData.keep=true;
 let theme='normal',start='random',vision='off',hour=12,daylight=1,style=null,lightClock=0,weatherClock=0,stepClock=0,nightProps=[],moon=null,flakes=null;
 let npcSteps=new WeakMap(),samples=null,soundCount=0,npcSoundCount=0,flurryBase=null,npcSerial=0;const opticsGeo=new T.BoxGeometry(.21,.042,.035),opticsMat=new T.MeshBasicMaterial({color:'#65f1af'});
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const DAY_LENGTH=720,DAY_UPDATE=.5,NPC_UPDATE=.2;
 const dayColor=new T.Color(),nightColor=new T.Color('#1a2c4b'),skyColor=new T.Color(),lightColor=new T.Color(),horizonColor=new T.Color(),snowColor=new T.Color('#dbe5e8');
 const winter=()=>theme==='winter';
 function configure(prefs={}){theme=prefs.theme==='winter'?'winter':'normal';start=['day','night','random'].includes(prefs.time)?prefs.time:'random';vision=['green','ice'].includes(prefs.vision)?prefs.vision:'off';hour=start==='day'?11:start==='night'?0.5:24*random();lightClock=weatherClock=stepClock=0;npcSteps=new WeakMap();soundCount=npcSoundCount=npcSerial=0;}
 function clear(){const geos=new Set(),mats=new Set();root.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isInstancedMesh)o.dispose?.()});root.clear();for(const g of geos)g.dispose();for(const m of mats)m.dispose();moon=flakes=null;flurryBase=null;nightProps=[];style=null}
 function ambient(){const s=Math.sin((hour-6)*Math.PI/12);const u=clamp((s+.23)/.72);return u*u*(3-2*u)}
 function applyLight(){
  daylight=ambient();if(!style||!scene.background?.isColor||!scene.fog)return;
  const n=1-daylight,boost=vision==='off'?0:n*.72,ice=vision==='ice',nv=vision==='green';
  dayColor.set(style.night?'#a7b9cf':style.sky);if(winter())dayColor.lerp(snowColor,.18);
  const dark=vision==='off'?nightColor:lightColor.set(ice?'#648799':'#3c6852');
  skyColor.copy(dayColor).lerp(dark,n);scene.background.copy(skyColor);scene.fog.color.copy(skyColor);scene.fog.density=style.fog*(1+n*.15+(winter()?.14:0)-boost*.45);
  for(const l of scene.children){
   if(l.isHemisphereLight){l.color.set(style.hemi).lerp(lightColor.set(vision==='off'?'#7399d5':ice?'#bce9ff':'#a0eab3'),n);l.groundColor.set(style.bounce).lerp(lightColor.set(vision==='off'?'#34405a':ice?'#577788':'#416b4b'),n);l.intensity=mix(.62,1.5,daylight)+boost*.9}
   else if(l.isDirectionalLight){l.color.set(style.sun).lerp(lightColor.set(vision==='off'?'#9ebcff':ice?'#d1f5ff':'#c1fac7'),n);l.intensity=mix(.31,2.05,daylight)+boost*.65;l.position.set(-65,82,40)}
  }
  if(moon){moon.visible=n>.22;moon.material.opacity=clamp((n-.22)/.40,.0,.96)}
  horizonColor.setScalar(mix(.38,1,daylight)+boost*.45);for(const m of nightProps)m.color.copy(horizonColor)
 }
 function setLighting(s){style=s;applyLight()}
 function setVision(v){vision=['green','ice'].includes(v)?v:'off';applyLight()}
 function setHour(v){hour=((Number(v)||0)%24+24)%24;applyLight()}
 const terrainColor=base=>winter()?base.lerp(snowColor,.91):base;
 const surfaceColor=(base,kind)=>winter()?base.lerp(snowColor,kind==='asphalt'?.70:kind==='concrete'?.77:.88):base;
 const sightScale=b=>mix(b?.npcNightVision ? .83 : .50+clamp((b?.skill||.65)-.55,0,.5)*.24,1,daylight);
 function syncNpcVision(b){if(!b?.npcNightVision)return;b.npcNightVisionActive=daylight<.55&&!!b.alive&&!b.downed;if(b.npcNightOptics)b.npcNightOptics.visible=b.npcNightVisionActive}
 function equipNpc(b,difficulty='regular',eligible=true){
  if(!eligible)return false;const i=++npcSerial;
  b.npcNightVision=difficulty==='veteran'||(difficulty==='regular'&&i%3===0);if(!b.npcNightVision)return false;
  if(b.g){const g=new T.Mesh(opticsGeo,opticsMat);g.name='fictional-night-optics';g.position.set(0,1.71,-.235);g.visible=false;(b.g.userData.body||b.g).add(g);b.npcNightOptics=g}
  syncNpcVision(b);return true
 }
 function startMap({map,limit,height,isBlocked,objects,mode}){
  if(root.parent!==scene)scene.add(root);
  nightProps=[...new Set(scene.children.filter(o=>o.userData.vectorHorizon&&o.material?.color).map(o=>o.material))];
  moon=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:'#dbe7fa',fog:false,transparent:true,opacity:0,depthWrite:false}));moon.name='vector-season-moon';moon.userData.keep=true;
  const radius=Math.min(7,Math.max(2.4,limit*.045));moon.scale.setScalar(radius);moon.position.set(-limit*.75,Math.max(42,limit*.72),-limit*.93);root.add(moon);
  if(winter()){
   let seed=2047+Array.from(map).reduce((a,c)=>a+c.charCodeAt(0),0),rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
   const batches=new Map(),dummy=new T.Object3D();
   const geo={pile:new T.SphereGeometry(1,7,5),tree:new T.ConeGeometry(1,1,8),box:new T.BoxGeometry(1,1,1),orb:new T.SphereGeometry(1,6,5)};
   const mat={snow:new T.MeshLambertMaterial({color:'#d8e5ec'}),green:new T.MeshLambertMaterial({color:'#25594c'}),wood:new T.MeshLambertMaterial({color:'#54453c'}),red:new T.MeshLambertMaterial({color:'#b63540'}),gold:new T.MeshLambertMaterial({color:'#d7ab52'}),lights:new T.MeshBasicMaterial({color:'#ffe3a2'})};
   const stamp=(g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const k=g+':'+m;let a=batches.get(k);if(!a)batches.set(k,a={g,m,items:[]});dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();a.items.push(dummy.matrix.clone())};
   const nearGround=(x,z,r=.45)=>Math.abs(x)<limit-2&&Math.abs(z)<limit-2&&!isBlocked(x,z,r);
   // Snow banks coat the edges of playable cover, never blocking movement or
   // attached to destructible building roof geometry.
   let drifts=0;
   for(const o of objects){if(drifts>=34)break;if(!['building','cover','vehicle','barrier','crate','container','transit'].includes(o.type))continue;
    const w=o.w||o.size||1.2,d=o.d||o.size||1.2;
    for(const sign of[-1,1]){const x=o.x+sign*(w/2+.50),z=o.z+(rnd()-.5)*d*.53;if(!nearGround(x,z,.4))continue;stamp('pile','snow',x,height(x,z)+.10,z,.60+rnd()*.50,.18+rnd()*.10,1+rnd()*.58,0,rnd()*6);drifts++;}}
   // A handful of holiday trees/presents near quiet edges, sparse in all modes.
   const clusters=mode==='Battle Royale'?3:2;let placed=0;
   for(let n=0;n<45&&placed<clusters;n++){
    const a=(n*.87+1.2),r=limit*(.63+.23*rnd()),x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(!nearGround(x,z,2.6))continue;const y=height(x,z),h=2.2+rnd()*.4;placed++;
    stamp('box','wood',x,y+.35,z,.24,.7,.24);
    for(let k=0;k<3;k++){const rad=1-k*.24,base=y+.95+k*.52;stamp('tree','green',x,base,z,rad,h*.58,rad,0,k*.2);stamp('tree','snow',x,base+.30,z,rad*.73,h*.34,rad*.73,0,k*.2)}
    for(let k=0;k<6;k++){const angle=k*1.047;stamp('orb',k%2?'red':'lights',x+Math.cos(angle)*.78,y+1.12+(k%2)*.42,z+Math.sin(angle)*.78,.075,.075,.075)}
    stamp('orb','gold',x,y+2.54,z,.13,.13,.13);
    for(let k=0;k<3;k++){const a=k*2.39,px=x+Math.cos(a)*1.08,pz=z+Math.sin(a)*1.08;if(!nearGround(px,pz,.2))continue;const py=height(px,pz)+.16;stamp('box',k%2?'red':'green',px,py,pz,.32,.32,.32);stamp('box','gold',px,py+.06,pz,.055,.34,.34)}
   }
   for(const a of batches.values()){const mesh=new T.InstancedMesh(geo[a.g],mat[a.m],a.items.length);mesh.name='vector-winter-'+a.g+'-'+a.m;a.items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh)}
   const used=new Set([...batches.values()].flatMap(a=>[geo[a.g],mat[a.m]]));for(const asset of [...Object.values(geo),...Object.values(mat)])if(!used.has(asset))asset.dispose();
   // One snow-flurry draw call centered above the local player. No collision,
   // world-wide particles or per-frame allocation; a small 5Hz update.
   const count=72,buffer=new Float32Array(count*3);for(let i=0;i<count;i++){buffer[i*3]=(rnd()-.5)*34;buffer[i*3+1]=3+rnd()*18;buffer[i*3+2]=(rnd()-.5)*34}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(buffer,3));g.computeBoundingSphere();flakes=new T.Points(g,new T.PointsMaterial({size:.095,color:'#f7fbff',transparent:true,opacity:.78,depthWrite:false}));flakes.name='vector-winter-flurry';flakes.frustumCulled=false;root.add(flakes);flurryBase=buffer;
  }
  applyLight()
 }
 // Four short original crunch bursts: mixed grain envelopes with staggered
 // tiny transients, cached in memory so each footfall only starts one source.
 function snowStep(speed=4,volume=1,npc=false){const ctx=audioContext();if(!ctx)return false;
  try{if(!samples||samples.ctx!==ctx){const buffers=[];for(let k=0;k<4;k++){const duration=.17+k*.014,n=Math.floor(ctx.sampleRate*duration),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);let prev=0,seed=811+k*131;for(let i=0;i<n;i++){seed=Math.imul(seed,1664525)+1013904223|0;const w=(seed>>>0)/2147483648-1,t=i/ctx.sampleRate,env=Math.pow(Math.max(0,1-i/n),1.5)*Math.min(1,i/(ctx.sampleRate*.008)),grain=.38+.6*Math.pow(Math.abs(Math.sin(t*197+k)),5);prev=.83*prev+.17*w;a[i]=(w*.31+prev*.64)*grain*env}buffers.push(b)}samples={ctx,buffers}}
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),t=ctx.currentTime;source.buffer=samples.buffers[Math.floor(random()*samples.buffers.length)%samples.buffers.length];source.playbackRate.value=.90+random()*.18+Math.min(.09,speed*.008);filter.type='bandpass';filter.frequency.value=1120;filter.Q.value=.75;gain.gain.setValueAtTime(Math.max(.0001,volume*(.14+Math.min(.10,speed*.014))),t);source.connect(filter).connect(gain).connect(ctx.destination);source.start(t);soundCount++;if(npc)npcSoundCount++;return true;
  }catch{return false}
 }
 function update(dt,player,bots=[]){
  if(!(dt>0))return;hour=(hour+dt*24/DAY_LENGTH)%24;lightClock+=dt;
  if(lightClock>=DAY_UPDATE){lightClock%=DAY_UPDATE;applyLight();for(const b of bots)syncNpcVision(b)}
  if(!winter()||!player?.pos)return;
  weatherClock+=dt;if(flakes&&weatherClock>=.20){const delta=weatherClock;weatherClock=0;flakes.position.set(player.pos.x,player.pos.y,player.pos.z);for(let i=0;i<flurryBase.length;i+=3){flurryBase[i]+=.35*delta;if(flurryBase[i]>17)flurryBase[i]=-17;flurryBase[i+1]-=1.4*delta;if(flurryBase[i+1]<.1)flurryBase[i+1]+=21}flakes.geometry.attributes.position.needsUpdate=true}
  stepClock+=dt;if(stepClock<NPC_UPDATE)return;const sample=stepClock;stepClock=0;let budget=3;
  if(!player.alive||player.downed)return;
  for(const bot of bots){if(!bot?.alive||bot.downed||!bot.pos)continue;const dx=bot.pos.x-player.pos.x,dz=bot.pos.z-player.pos.z,d2=dx*dx+dz*dz;if(d2>12*12){npcSteps.delete(bot);continue}
   let state=npcSteps.get(bot);if(!state){npcSteps.set(bot,{x:bot.pos.x,z:bot.pos.z,distance:0});continue}
   const moved=Math.hypot(bot.pos.x-state.x,bot.pos.z-state.z);state.x=bot.pos.x;state.z=bot.pos.z;
   if(moved>4){state.distance=0;continue}if(moved<.03)continue;state.distance+=moved;const speed=moved/sample,threshold=speed>7?1.0:1.45;if(state.distance>=threshold){state.distance%=threshold;if(budget>0){budget--;snowStep(speed,.36*clamp(1-Math.sqrt(d2)/13),true)}}}
 }
 return{root,configure,clear,setLighting,startMap,update,setVision,setHour,snowStep,equipNpc,terrainColor,surfaceColor,sightScale,get winter(){return winter()},stats:()=>({theme,start,vision,hour,daylight,draws:root.children.length,snowSteps:soundCount,npcSnowSteps:npcSoundCount,moon:!!moon?.visible})}
}
