import {createSeason} from './vector-season.js?v=328';
// Vector Strike III biome dressing, wet-surface interaction, and procedural footstep audio.
// Visual-only environment layer: does not alter combat, collision, map IDs, or saved game data.
// The palette/texture choices are art-only. Gameplay treats all ground and scenery
// exactly as before; nothing in this layer adds a collision body or changes map sizes.
export const MAP_ATMOSPHERES = {
  'Green Valley': {kind:'grass',sun:0xffddae,hemi:0xc7def0,bounce:0x53634a,fog:.0065,sky:'#b3c8ca'},
  Pinewood:{kind:'forest',sun:0xe5d8b3,hemi:0xc3d4da,bounce:0x4e5541,fog:.011,sky:'#a7b9bb'},
  'Iron District':{kind:'asphalt',sun:0xe4cfae,hemi:0xcad6df,bounce:0x51575a,fog:.009,sky:'#acc0c5'},
  'Coastal Port':{kind:'concrete',sun:0xffe2ad,hemi:0xc8e1ef,bounce:0x68716a,fog:.007,sky:'#b7d0dc'},
  'Neon District':{kind:'asphalt',sun:0xb3bce8,hemi:0x92aacc,bounce:0x626a83,fog:.010,sky:'#303a55',night:true},
  Nuketown:{kind:'sand',sun:0xffd6a1,hemi:0xc7dbe8,bounce:0x80745c,fog:.0056,sky:'#d3c8b4'},
  Crash:{kind:'sand',sun:0xffcd98,hemi:0xd6d7cc,bounce:0x7c6856,fog:.008,sky:'#cdb89b'},
  'Mid-City':{kind:'asphalt',sun:0xffd6ab,hemi:0xb4cfdf,bounce:0x4c5358,fog:.0075,sky:'#a3b4c0'},
  Downtown:{kind:'asphalt',sun:0xdad7ca,hemi:0xb9d3e7,bounce:0x535962,fog:.0078,sky:'#92a7b3'},
  Subway:{kind:'concrete',sun:0xd6dadd,hemi:0xbad0e2,bounce:0x4d5657,fog:.010,sky:'#8997a0'},
  Neighborhood:{kind:'asphalt',sun:0xffd9ad,hemi:0xb9d5e2,bounce:0x686b51,fog:.007,sky:'#b1c4c4'},
  Highlands:{kind:'grass',sun:0xffe1b6,hemi:0xc0d8e8,bounce:0x56664e,fog:.003,sky:'#acc8d9'},
  'River Valley':{kind:'grass',sun:0xffe2c2,hemi:0xc3dbe8,bounce:0x52664c,fog:.0034,sky:'#acc9d9'},
  'Gray Mountain':{kind:'forest',sun:0xe6d4bf,hemi:0x9cb5c3,bounce:0x495345,fog:.011,sky:'#758691'}
};
const urbanMap=name=>['Mid-City','Downtown','Subway','Neighborhood'].includes(name);
const seedRand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
export function createEnvironment({ T, scene, rand: rng = Math.random }) {
  let source=rng;
  // The engine passes a zero-argument Math.random source, not a ranged random.
  // Convert ranges explicitly, including tree height, stone size and wet patches.
  const rand=(a=0,b=1)=>a+(b-a)*source();
  const season=createSeason(T,scene,{audioContext:()=>audioContext()});
  const root = new T.Group();
  root.name = 'vector-biome-environment';
  scene.add(root);
  let puddles = [], ripples = [], audio = null, lastPos = null, stepDistance = 0, activeMap = 'Green Valley', activeLimit = 46, lastSurface = null, stepSide = 0;
  let chunks=[], chunkTick=0, waterMaterial=null, waterTime=0, decorationCount=0;
  const textureCache=new Map(), surfaceTextures=new Set(), surfaceMaterials=new Set();
  function masterTexture(kind) {
    if(textureCache.has(kind))return textureCache.get(kind);
    const cv=document.createElement('canvas');cv.width=cv.height=256;const ctx=cv.getContext('2d'),rnd=seedRand(67+kind.length*71);
    const tint=kind==='snow'?245:kind==='asphalt'?219:kind==='concrete'?219:kind==='sand'?219:kind==='forest'?190:204;
    ctx.fillStyle='rgb('+tint+','+tint+','+tint+')';ctx.fillRect(0,0,256,256);
    // Multiscale grain and broad colour variation are baked into one mipmapped atlas.
    for(let i=0;i<90;i++){const px=rnd()*256,py=rnd()*256,r=8+rnd()*38,shade=rnd()>.5?0:255;const halo=ctx.createRadialGradient(px,py,0,px,py,r);halo.addColorStop(0,'rgba('+shade+','+shade+','+shade+','+(.025+rnd()*.12)+')');halo.addColorStop(1,'rgba('+shade+','+shade+','+shade+',0)');ctx.fillStyle=halo;ctx.fillRect(px-r,py-r,r*2,r*2)}
    for(let i=0;i<9800;i++){const v=95+Math.floor(rnd()*160);ctx.fillStyle='rgba('+v+','+v+','+v+','+(.10+rnd()*.28)+')';ctx.fillRect(rnd()*256,rnd()*256,.7+rnd()*2.7,.7+rnd()*2)}
    if(kind==='asphalt'||kind==='concrete'){
      // Fine cracks/ruts with tapered branching segments; less repetitive than solid concrete.
      for(let n=0;n<8;n++){let x=rnd()*256,y=rnd()*256;ctx.strokeStyle='rgba(44,47,45,.22)';ctx.lineWidth=.55+rnd()*.9;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<5;j++){x+=rnd()*22-9;y+=rnd()*17-4;ctx.lineTo(x,y)}ctx.stroke()}
      if(kind==='concrete'){ctx.strokeStyle='#66635d39';ctx.lineWidth=1.5;for(const p of[0,128,255]){ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,256);ctx.moveTo(0,p);ctx.lineTo(256,p);ctx.stroke()}}
    }else if(kind==='sand'){
      for(let i=0;i<50;i++){const x=rnd()*256,y=rnd()*256;ctx.strokeStyle='rgba(80,75,65,.10)';ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+10,y-2,x+20+rnd()*12,y+1);ctx.stroke()}
    }else{
      for(let i=0;i<1300;i++){const x=rnd()*256,y=rnd()*256;ctx.fillStyle=rnd()>.5?'#4a4a3838':'#dadaca49';ctx.fillRect(x,y,.6,1+rnd()*3.4)}
    }
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;tex.name='VS '+kind+' surface atlas';textureCache.set(kind,tex);return tex;
  }
  function groundTexture(map,mode,w,d=w,kind=null){
    if(mode==='Battle Royale')map=map==='River Valley'?'River Valley':'Highlands';
    if(season.winter)kind='snow';
    kind||=(MAP_ATMOSPHERES[map]||MAP_ATMOSPHERES['Green Valley']).kind;
    const tex=masterTexture(kind).clone();tex.repeat.set(Math.max(1,w/9),Math.max(1,d/9));tex.needsUpdate=true;surfaceTextures.add(tex);return tex;
  }
  function styleSurface(mesh,kind,w,d){
    if(!mesh?.material)return mesh;
    const m=mesh.material.clone();m.map=groundTexture(activeMap,null,w,d,kind);m.roughness=.91;m.color.multiplyScalar(1.10);season.surfaceColor(m.color,kind);m.needsUpdate=true;surfaceMaterials.add(m);mesh.material=m;return mesh;
  }
  function styleLighting(map,mode){
    if(mode==='Battle Royale')map=map==='River Valley'?'River Valley':'Highlands';
    const style=MAP_ATMOSPHERES[map]||MAP_ATMOSPHERES['Green Valley'];
    scene.background.set(style.sky);scene.fog.color.set(style.sky);scene.fog.density=style.fog;
    for(const light of scene.children){
      if(light.isHemisphereLight){light.color.setHex(style.hemi);light.groundColor.setHex(style.bounce);light.intensity=style.night?2.12:1.50;}
      else if(light.isDirectionalLight){light.color.setHex(style.sun);light.intensity=style.night?1.58:2.05;light.position.set(-65,82,40);}
    }
    season.setLighting(style);
  }
  function releaseSurfaces(){for(const t of surfaceTextures)t.dispose();surfaceTextures.clear();for(const m of surfaceMaterials)m.dispose();surfaceMaterials.clear()}
  function shadowTexture(){
    if(textureCache.has('contact'))return textureCache.get('contact');
    const cv=document.createElement('canvas');cv.width=cv.height=64;const ctx=cv.getContext('2d'),grad=ctx.createRadialGradient(32,32,3,32,32,31);
    grad.addColorStop(0,'rgba(0,0,0,.82)');grad.addColorStop(.66,'rgba(0,0,0,.42)');grad.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;textureCache.set('contact',tex);return tex;
  }
  const profiles = {
    'Green Valley': { ground: '#728b4e', wet: '#465d3c', rock: '#77796a', grass: '#789452', puddles: 18, rocks: 34, shrubs: 70, logs: 8, trees: 24, fog: 0.008 },
    Pinewood: { ground: '#536b42', wet: '#354d39', rock: '#68695e', grass: '#61794b', puddles: 24, rocks: 58, shrubs: 110, logs: 26, trees: 52, fog: 0.012 },
    'Iron District': { ground: '#727978', wet: '#384b50', rock: '#62696a', grass: '#65705d', puddles: 15, rocks: 18, shrubs: 12, logs: 0, trees: 0, fog: 0.007 },
    'Coastal Port': { ground: '#9a927d', wet: '#385d6c', rock: '#777d79', grass: '#8b9879', puddles: 22, rocks: 42, shrubs: 32, logs: 5, trees: 12, fog: 0.009 },
    'Mid-City':{ground:'#555b5d',wet:'#39464b',rock:'#666d70',grass:'#596164',puddles:5,rocks:5,shrubs:0,logs:0,trees:0,fog:.008},'Downtown':{ground:'#454b51',wet:'#303a40',rock:'#62696d',grass:'#535d62',puddles:3,rocks:4,shrubs:0,logs:0,trees:0,fog:.006},'Subway':{ground:'#343b40',wet:'#29343a',rock:'#596166',grass:'#414b50',puddles:10,rocks:2,shrubs:0,logs:0,trees:0,fog:.012},'Neighborhood':{ground:'#6e755f',wet:'#46584a',rock:'#74766b',grass:'#71805e',puddles:8,rocks:8,shrubs:4,logs:0,trees:2,fog:.008},'Neon District': { ground: '#353746', wet: '#263a4b', rock: '#555767', grass: '#505c55', puddles: 20, rocks: 10, shrubs: 8, logs: 0, trees: 0, fog: 0.006 },
    Nuketown: { ground: '#a99a70', wet: '#566b70', rock: '#77766c', grass: '#7c9256', puddles: 9, rocks: 12, shrubs: 36, logs: 0, trees: 10, fog: 0.006 },
    Crash: { ground: '#b29a6b', wet: '#685b48', rock: '#8a795e', grass: '#8d8758', puddles: 7, rocks: 76, shrubs: 24, logs: 3, trees: 4, fog: 0.006 },
    Highlands: { ground: '#647b59', wet: '#3e5a50', rock: '#73786e', grass: '#738b60', puddles: 36, rocks: 120, shrubs: 140, logs: 38, trees: 44, fog: 0.004 },
    'Gray Mountain':{ground:'#59604f',wet:'#45594e',rock:'#70766d',grass:'#65765d',puddles:18,rocks:62,shrubs:65,logs:16,trees:20,fog:.011},
    'River Valley': { ground: '#6b8254', wet: '#345b63', rock: '#73776a', grass: '#77945e', puddles: 48, rocks: 78, shrubs: 130, logs: 22, trees: 32, fog: 0.005 }
  };
  const mat = (color, roughness = .95, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const distance2 = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return x*x + z*z; };
  function audioContext() {
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); return audio; } catch { return null; }
  }
  function noise(ctx, duration, filterType, frequency, gain, when = ctx.currentTime) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.2);
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain();
    source.buffer = buffer; filter.type = filterType; filter.frequency.value = frequency;
    amp.gain.setValueAtTime(gain, when); amp.gain.exponentialRampToValueAtTime(.0001, when + duration);
    source.connect(filter).connect(amp).connect(ctx.destination); source.start(when);
  }
  function footstep(surface, speed) {
    if(surface==='snow'){season.snowStep(speed);return}
    const ctx = audioContext(); if (!ctx) return;
    const t = ctx.currentTime, scale = Math.min(1.25, .65 + speed / 10);
    const spec = {
      grass: ['lowpass', 850, .10, .075], dirt: ['lowpass', 520, .16, .085],
      gravel: ['highpass', 1800, .075, .11], concrete: ['lowpass', 1100, .12, .10],
      metal: ['bandpass', 1250, .16, .095], sand: ['lowpass', 700, .10, .07],
      mud: ['lowpass', 360, .20, .12], water: ['lowpass', 1200, .13, .15],
      wood: ['bandpass', 650, .11, .095]
    }[surface] || ['lowpass', 750, .12, .08];
    noise(ctx, spec[2], spec[0], spec[1], spec[3] * scale, t);
    if (surface === 'gravel') noise(ctx, .045, 'highpass', 2600, .035 * scale, t + .025);
    if (surface === 'water' || surface === 'mud') {
      const osc = ctx.createOscillator(), amp = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(surface === 'water' ? 190 : 105, t);
      osc.frequency.exponentialRampToValueAtTime(surface === 'water' ? 75 : 55, t + .12);
      amp.gain.setValueAtTime(.045 * scale, t); amp.gain.exponentialRampToValueAtTime(.0001, t + .13);
      osc.connect(amp).connect(ctx.destination); osc.start(t); osc.stop(t + .14);
    }
  }
  function clearEnvironment() {
    season.clear();
    const geometries = new Set(), materials = new Set();
    root.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) for (const material of (Array.isArray(node.material) ? node.material : [node.material])) materials.add(material);
      if(node.isInstancedMesh)node.dispose?.();
    });
    root.clear();
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    chunks=[];ripples=[];puddles=[];waterMaterial=null;decorationCount=0;
  }
  function build({ map, mode, limit, height, isBlocked = () => false, objects=[] }) {
    if (root.parent !== scene) scene.add(root); clearEnvironment(); styleLighting(map,mode); lastPos = null; stepDistance = 0; lastSurface = null; stepSide = 0; activeMap = mode === 'Battle Royale' ? (map === 'River Valley' ? 'River Valley' : 'Highlands') : map; activeLimit = limit;
    const city=urbanMap(activeMap),br=mode==='Battle Royale',baseProfile = profiles[activeMap] || profiles['Green Valley'],profile=season.winter?{...baseProfile,puddles:0,rock:'#c3d0d6',grass:'#91afa9',logs:Math.floor(baseProfile.logs*.75)}:baseProfile;
    // Rebuilding a particular map uses the same environmental detail layout. Cover is checked
    // against this round's collision grid, but decoration never participates in collision.
    source=seedRand(Array.from(activeMap+mode).reduce((n,ch)=>Math.imul(n,31)+ch.charCodeAt(0)|0,149));
    const randomPoint = (margin = 7, radius=0) => {for(let n=0;n<18;n++) {const p={x:rand(-limit+margin,limit-margin),z:rand(-limit+margin,limit-margin)};if(!isBlocked(p.x,p.z,radius))return p;}return null;};
    // One geometry/material per dressing class, batched spatially. The bounding volumes
    // of each instance chunk are computed once and range-culling never touches gameplay.
    const cell=city?32:br?52:32,bins=new Map(),dummy=new T.Object3D();
    const stamp=(key,geo,material,p,sx,sy,sz,rx=0,ry=0,rz=0,color=null)=>{
      const gx=Math.floor(p.x/cell),gz=Math.floor(p.z/cell),id=key+':'+gx+':'+gz;
      let bin=bins.get(id);if(!bin){bin={key,geo,material,gx,gz,items:[]};bins.set(id,bin)}
      dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
      bin.items.push({matrix:dummy.matrix.clone(),color});
    };
    const shades=[.80,.91,1,1.06,1.13].map(v=>new T.Color(v,v,v));
    const tone=()=>shades[Math.floor(rand(0,shades.length))];
    // Wet stains and water get distinct mip-friendly geometry; the water material is
    // shared and animated only once, rather than rewritten for every puddle every frame.
    const wetMat=mat(profile.wet,.49,.04),waterMat=new T.MeshStandardMaterial({color:map==='Coastal Port'||map==='River Valley'?'#4a6975':'#4a6873',roughness:.24,metalness:.08,transparent:true,opacity:.65,depthWrite:false});
    waterMaterial=waterMat;waterTime=0;
    const stainGeo=new T.CircleGeometry(1,16),waterGeo=new T.CircleGeometry(1,20);
    for(let i=0;i<profile.puddles;i++){
      const p=randomPoint(10,1.3);if(!p)continue;const r=rand(.75,map==='River Valley'||map==='Coastal Port'?3.4:2.1),y=height(p.x,p.z)+(activeMap==='Subway'&&Math.abs(p.x)>4.5&&Math.abs(p.x)<11.5?.19:city?.105:.045);
      stamp('stain',stainGeo,wetMat,{...p,y},r*1.4,r*.80,1,-Math.PI/2,0,rand(0,6.28));
      stamp('water',waterGeo,waterMat,{...p,y:y+.014},r,r*.64,1,-Math.PI/2,0,rand(0,6.28));
      puddles.push({x:p.x,z:p.z,r});
    }
    const rockGeo=new T.DodecahedronGeometry(1,0),rockMat=mat(profile.rock),shrubGeo=new T.IcosahedronGeometry(1,0),shrubMat=mat(profile.grass);
    for(let i=0;i<profile.rocks;i++){
      const p=randomPoint(6,.5);if(!p)continue;const s=rand(.15,map==='Crash'||br?1.08:.65);
      stamp('rock',rockGeo,rockMat,{...p,y:height(p.x,p.z)+s*.20},s*rand(.8,1.5),s*rand(.4,.78),s*rand(.8,1.3),rand(-.3,.3),rand(0,6),rand(-.3,.3),tone());
    }
    for(let i=0;i<profile.shrubs;i++){
      const p=randomPoint(5,.4);if(!p)continue;const s=rand(.28,.95);
      stamp('shrub',shrubGeo,shrubMat,{...p,y:height(p.x,p.z)+s*.29},s*1.25,s*.52,s,0,rand(0,6),0,tone());
    }
    // Distinct vegetation silhouettes. Instancing avoids a unique geometry and
    // material draw for each trunk/crown/log; all transforms have believable ranges.
    const trunkGeo=new T.CylinderGeometry(.12,.22,1,7),trunkMat=mat(map==='Coastal Port'?'#806044':'#594936');
    const canopyGeo=new T.ConeGeometry(1,1,7),canopyMat=mat(profile.grass),roundGeo=new T.SphereGeometry(1,7,5);
    if(profile.trees)for(let i=0;i<profile.trees;i++){
      const p=randomPoint(11,1.5);if(!p)continue;const h=rand(2.4,map==='Pinewood'||br?5.4:3.8),base=height(p.x,p.z);
      // Trees stay at the periphery on compact arenas to preserve visibility in combat lanes.
      if(!br&&!city&&Math.max(Math.abs(p.x),Math.abs(p.z))<limit*.68)continue;
      stamp('trunk',trunkGeo,trunkMat,{...p,y:base+h*.29},.85,h*.58,.85);
      if(map==='Coastal Port'){
        for(let k=0;k<5;k++){const a=k*1.256;stamp('crown',canopyGeo,canopyMat,{x:p.x+Math.cos(a)*h*.24,y:base+h*.8,z:p.z+Math.sin(a)*h*.24},h*.10,h*.57,h*.10,Math.sin(a)*.7,0,Math.cos(a)*.7,tone())}
      }else{
        stamp('crown',canopyGeo,canopyMat,{...p,y:base+h*.69},h*.32,h*.78,h*.32,0,rand(0,6),0,tone());
        stamp(map==='Pinewood'?'crown':'round',map==='Pinewood'?canopyGeo:roundGeo,canopyMat,{...p,y:base+h*.91},h*.23,map==='Pinewood'?h*.46:h*.24,h*.23,0,rand(0,6),0,tone());
      }
    }
    const logMat=mat('#594a36'),logGeo=new T.CylinderGeometry(.13,.17,1,7);
    for(let i=0;i<profile.logs;i++){const p=randomPoint(8,.5);if(!p)continue;stamp('log',logGeo,logMat,{...p,y:height(p.x,p.z)+.15},1,rand(1.8,3.5),1,0,rand(0,6),Math.PI/2,tone())}
    // Ground flecks break up broad flat colours without adding collision. Urban
    // maps use actual painted/grit chips; they do not spawn grass in the subway.
    const sparse=city||/Iron|Port|Neon/.test(map),fleckGeo=sparse?new T.CircleGeometry(1,5):new T.ConeGeometry(.11,.28,3),fleckMat=mat(sparse?'#737b78':profile.grass);
    const count=br?1300:city?94:sparse?100:340;
    for(let i=0;i<count;i++){const p=randomPoint(4,.2);if(!p)continue;
      if(sparse)stamp('fleck',fleckGeo,fleckMat,{...p,y:height(p.x,p.z)+.10},rand(.035,.22),rand(.04,.13),1,-Math.PI/2,0,rand(0,6),tone());
      else stamp('fleck',fleckGeo,fleckMat,{...p,y:height(p.x,p.z)+.10},rand(.4,1.2),rand(.35,1.15),rand(.4,1.2),0,rand(0,6),0,tone());
    }
    // Soft baked contact shadows anchor solid cover to the ground with no shadow-map
    // passes or additional lights. Ground decal never participates in line-of-sight.
    const shadowGeo=new T.PlaneGeometry(2,2),shadowMat=new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,opacity:city?.55:.49,depthWrite:false});
    for(const o of objects){
      if(!['building','cover','vehicle','barrier','crate','container','transit'].includes(o.type)||(map==='Subway'&&o.type!=='transit'))continue;
      const w=o.w||o.size||1.5,d=o.d||o.size||1.5;if(Math.max(w,d)>30)continue;
      const p={x:o.x+w*.05,z:o.z-d*.045};stamp('contact',shadowGeo,shadowMat,{...p,y:height(p.x,p.z)+(city?.085:.050)},w*.79,d*.72,1,-Math.PI/2,0,0);
      // Directional baked shade follows the actual sun direction. Offset and
      // elongation remain bounded so an arena does not become a uniformly dark floor.
      if(map!=='Neon District'&&map!=='Subway'){
        const elevation=o.h||(o.type==='building'?4.5:o.type==='container'?3:1.3),length=Math.min(8,elevation*.5);
        const cast={x:p.x+length*.58,z:p.z-length*.37};stamp('contact',shadowGeo,shadowMat,{...cast,y:height(cast.x,cast.z)+(city?.086:.051)},w*.67+length*.51,d*.72+length*.26,1,-Math.PI/2,0,.33);
      }
    }
    for(const bin of bins.values()){
      const mesh=new T.InstancedMesh(bin.geo,bin.material,bin.items.length);
      for(let i=0;i<bin.items.length;i++){mesh.setMatrixAt(i,bin.items[i].matrix);if(bin.items[i].color)mesh.setColorAt(i,bin.items[i].color)}
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.name='vector-world-'+bin.key;root.add(mesh);decorationCount+=bin.items.length;
      chunks.push({mesh,r:mesh.boundingSphere.radius,x:mesh.boundingSphere.center.x,z:mesh.boundingSphere.center.z});
    }
    // Dispose geometry/material classes that had no valid instance positions.
    const used=new Set([...bins.values()].flatMap(b=>[b.geo,b.material]));
    for(const asset of[wetMat,waterMat,stainGeo,waterGeo,rockGeo,rockMat,shrubGeo,shrubMat,trunkGeo,trunkMat,canopyGeo,canopyMat,roundGeo,logMat,logGeo,fleckGeo,fleckMat,shadowGeo,shadowMat])if(!used.has(asset))asset.dispose();
    if(!used.has(waterMat))waterMaterial=null;
    source=rng;chunkTick=0;season.startMap({map:activeMap,mode,limit,height,isBlocked,objects});
  }
  function rippleAt(pos, strength = 1) {
    const ring = new T.Mesh(new T.RingGeometry(.12,.2,18), new T.MeshBasicMaterial({ color:'#c4e5e8', transparent:true, opacity:.62, side:T.DoubleSide, depthWrite:false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(pos.x,pos.y+(activeMap==='Subway'&&Math.abs(pos.x)>4.5&&Math.abs(pos.x)<11.5?.23:urbanMap(activeMap)?.15:.085),pos.z); ring.userData.life = .62; ring.userData.duration = .62; ring.userData.scale = strength; ring.scale.setScalar(strength); root.add(ring); ripples.push(ring);
  }
  function splash(ctx, pos, speed) {
    if (!ctx) {rippleAt(pos, 1);return;}
    const t = ctx.currentTime, intensity = Math.min(1.35, .65 + speed / 13);
    noise(ctx, .095, 'highpass', 2300, .095 * intensity, t);
    noise(ctx, .16, 'lowpass', 620, .11 * intensity, t + .012);
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(240, t); osc.frequency.exponentialRampToValueAtTime(62, t + .16);
    amp.gain.setValueAtTime(.065 * intensity, t); amp.gain.exponentialRampToValueAtTime(.0001, t + .17);
    osc.connect(amp).connect(ctx.destination); osc.start(t); osc.stop(t + .18);
    rippleAt(pos, .85 + intensity * .18);
  }
  function surfaceAt(pos) {
    if(season.winter)return 'snow';
    const puddle = puddles.find(p => distance2(p, pos) < p.r * p.r * .72);
    if (puddle) return 'water';
    // Distinct map-specific surface acoustics; nearby puddles take precedence.

    const tile = Math.abs(Math.floor(pos.x / 12) * 7 + Math.floor(pos.z / 12) * 13) % 5;
    if (activeMap === 'Subway') return Math.abs(pos.x)<3.2?'metal':'concrete';
    if (urbanMap(activeMap)) return activeMap==='Neighborhood'&&Math.abs(pos.x)>activeLimit*.27&&Math.abs(pos.z)>10&&tile===0?'grass':'concrete';
    if (activeMap === 'Iron District' || activeMap === 'Neon District') return tile === 0 ? 'metal' : 'concrete';
    if (activeMap === 'Coastal Port') return Math.abs(pos.x) > activeLimit * .58 || tile === 0 ? 'sand' : 'gravel';
    if (activeMap === 'Crash') return tile < 4 ? 'sand' : 'gravel';
    if (activeMap === 'Pinewood') return tile === 0 ? 'wood' : 'dirt';
    if (activeMap === 'Nuketown') return tile < 2 ? 'concrete' : 'grass';
    if (activeMap === 'River Valley' || activeMap === 'Highlands') return tile === 0 ? 'gravel' : 'grass';
    return tile === 0 ? 'dirt' : 'grass';
  }
  function update(dt, player) {
    // Animate and retire effects every frame, even while the player is standing still.
    if(waterMaterial){waterTime+=dt;waterMaterial.opacity=.67+Math.sin(waterTime*1.4)*.018}
    // Static scene chunks have bounded draw ranges. This runs four times/second,
    // does not allocate per instance, and never hides other actors or map geometry.
    chunkTick-=dt;if(chunkTick<=0&&player?.pos){chunkTick=.25;const range=activeLimit>100?72:urbanMap(activeMap)?43:56;
      for(const q of chunks){const dx=q.x-player.pos.x,dz=q.z-player.pos.z,reach=range+Math.min(q.r,35);q.mesh.visible=dx*dx+dz*dz<reach*reach;}
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.userData.life -= dt;
      const progress = 1 - Math.max(0, r.userData.life) / r.userData.duration;
      r.scale.setScalar((r.userData.scale || 1) * (1 + progress * 2.6));
      r.material.opacity = Math.max(0, r.userData.life / r.userData.duration) * .62;
      if (r.userData.life <= 0) { root.remove(r); r.geometry.dispose(); r.material.dispose(); ripples.splice(i,1); }
    }
    if (!player?.pos || !player.alive || player.downed) { lastPos = player?.pos?.clone?.() || null; stepDistance = 0; lastSurface = null; return; }
    if (!lastPos) { lastPos = player.pos.clone(); lastSurface = surfaceAt(player.pos); return; }
    const dx = player.pos.x - lastPos.x, dz = player.pos.z - lastPos.z, moved = Math.hypot(dx, dz);
    lastPos.copy(player.pos);
    if (moved < .0005) return;
    const surface = surfaceAt(player.pos), speed = moved / Math.max(dt, .001);
    // Entering a puddle makes a one-shot splash; each following step gets a wet footfall.
    if (surface === 'water' && lastSurface !== 'water') { splash(audioContext(), player.pos, speed); stepDistance = 0; }
    lastSurface = surface;
    stepDistance += moved;
    const threshold = speed > 9 ? .95 : speed > 5 ? 1.35 : 1.65;
    if (stepDistance >= threshold) {
      stepDistance %= threshold;
      stepSide ^= 1;
      footstep(surface, speed * (stepSide ? 1.04 : .96));
      if (surface === 'water') rippleAt(player.pos, .72 + Math.min(.35, speed / 30));
    }
  }
  return { build, update, season, profiles, groundTexture,styleSurface,styleLighting,releaseSurfaces,root,
    surfaceAt,clearEnvironment,getPuddles: () => puddles.length,
    stats:()=>({instances:decorationCount,chunks:chunks.length,visible:chunks.filter(q=>q.mesh.visible).length,puddles:puddles.length}) };
}
