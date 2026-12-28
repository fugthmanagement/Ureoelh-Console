// Vector Strike III biome dressing, wet-surface interaction, and procedural footstep audio.
// Visual-only environment layer: does not alter combat, collision, map IDs, or saved game data.
export function createEnvironment({ T, scene, rand = Math.random }) {
  const root = new T.Group();
  root.name = 'vector-biome-environment';
  scene.add(root);
  let puddles = [], ripples = [], audio = null, lastPos = null, stepDistance = 0, activeMap = 'Green Valley', activeLimit = 46, lastSurface = null, stepSide = 0;
  const profiles = {
    'Green Valley': { ground: '#728b4e', wet: '#465d3c', rock: '#77796a', grass: '#789452', puddles: 18, rocks: 34, shrubs: 70, logs: 8, trees: 24, fog: 0.008 },
    Pinewood: { ground: '#536b42', wet: '#354d39', rock: '#68695e', grass: '#61794b', puddles: 24, rocks: 58, shrubs: 110, logs: 26, trees: 52, fog: 0.012 },
    'Iron District': { ground: '#727978', wet: '#384b50', rock: '#62696a', grass: '#65705d', puddles: 15, rocks: 18, shrubs: 12, logs: 0, trees: 0, fog: 0.007 },
    'Coastal Port': { ground: '#9a927d', wet: '#385d6c', rock: '#777d79', grass: '#8b9879', puddles: 22, rocks: 42, shrubs: 32, logs: 5, trees: 12, fog: 0.009 },
    'Mid-City':{ground:'#555b5d',wet:'#39464b',rock:'#666d70',grass:'#596164',puddles:5,rocks:5,shrubs:0,logs:0,trees:0,fog:.008},'Downtown':{ground:'#454b51',wet:'#303a40',rock:'#62696d',grass:'#535d62',puddles:3,rocks:4,shrubs:0,logs:0,trees:0,fog:.006},'Subway':{ground:'#343b40',wet:'#29343a',rock:'#596166',grass:'#414b50',puddles:10,rocks:2,shrubs:0,logs:0,trees:0,fog:.012},'Neighborhood':{ground:'#6e755f',wet:'#46584a',rock:'#74766b',grass:'#71805e',puddles:8,rocks:8,shrubs:4,logs:0,trees:2,fog:.008},'Neon District': { ground: '#353746', wet: '#263a4b', rock: '#555767', grass: '#505c55', puddles: 20, rocks: 10, shrubs: 8, logs: 0, trees: 0, fog: 0.006 },
    Nuketown: { ground: '#a99a70', wet: '#566b70', rock: '#77766c', grass: '#7c9256', puddles: 9, rocks: 12, shrubs: 36, logs: 0, trees: 10, fog: 0.006 },
    Crash: { ground: '#b29a6b', wet: '#685b48', rock: '#8a795e', grass: '#8d8758', puddles: 7, rocks: 76, shrubs: 24, logs: 3, trees: 4, fog: 0.006 },
    Highlands: { ground: '#647b59', wet: '#3e5a50', rock: '#73786e', grass: '#738b60', puddles: 36, rocks: 120, shrubs: 140, logs: 38, trees: 44, fog: 0.004 },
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
    const geometries = new Set(), materials = new Set();
    root.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) for (const material of (Array.isArray(node.material) ? node.material : [node.material])) materials.add(material);
    });
    root.clear();
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  }
  function build({ map, mode, limit, height, isBlocked = () => false }) {
    if (root.parent !== scene) scene.add(root); clearEnvironment(); puddles = []; ripples = []; lastPos = null; stepDistance = 0; lastSurface = null; stepSide = 0; activeMap = mode === 'Battle Royale' ? (map === 'River Valley' ? 'River Valley' : 'Highlands') : map; activeLimit = limit;
    const profile = profiles[mode === 'Battle Royale' ? (map === 'River Valley' ? 'River Valley' : 'Highlands') : map] || profiles['Green Valley'];
    const randomPoint = (margin = 7) => { let p; for (let n = 0; n < 18; n++) { p = { x: (rand() * 2 - 1) * (limit - margin), z: (rand() * 2 - 1) * (limit - margin) }; if (!isBlocked(p.x, p.z)) return p; } return p; };
    // Wet ground stains and shallow puddles are separate, non-blocking render layers.
    const wetMat = mat(profile.wet, .28, .05), waterMat = new T.MeshStandardMaterial({ color: map === 'Coastal Port' || map === 'River Valley' ? '#4c91a4' : '#526f79', roughness: .16, metalness: .12, transparent: true, opacity: .78, depthWrite: false });
    const stainGeo = new T.CircleGeometry(1, 20), waterGeo = new T.CircleGeometry(1, 28);
    for (let i = 0; i < profile.puddles; i++) {
      const p = randomPoint(10), r = rand(1.1, map === 'River Valley' || map === 'Coastal Port' ? 4.2 : 2.5), y = height(p.x, p.z) + .035;
      const stain = new T.Mesh(stainGeo, wetMat); stain.rotation.x = -Math.PI / 2; stain.position.set(p.x, y, p.z); stain.scale.set(r * 1.45, r * .85, 1); root.add(stain);
      const water = new T.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.set(p.x, y + .025, p.z); water.scale.set(r, r * .62, 1); root.add(water);
      puddles.push({ x: p.x, z: p.z, r, mesh: water, phase: rand(0, Math.PI * 2) });
    }
    const rockGeo = new T.DodecahedronGeometry(1, 0), rockMat = mat(profile.rock);
    for (let i = 0; i < profile.rocks; i++) {
      const p = randomPoint(6), s = rand(.18, map === 'Crash' || mode === 'Battle Royale' ? 1.35 : .72);
      const rock = new T.Mesh(rockGeo, rockMat); rock.position.set(p.x, height(p.x, p.z) + s * .34, p.z);
      rock.scale.set(s * rand(.8, 1.5), s * rand(.45, .9), s * rand(.8, 1.35)); rock.rotation.set(rand(-.3,.3),rand(0,6),rand(-.3,.3)); root.add(rock);
    }
    const shrubGeo = new T.IcosahedronGeometry(1, 0), shrubMat = mat(profile.grass);
    for (let i = 0; i < profile.shrubs; i++) {
      const p = randomPoint(5), s = rand(.35, 1.25), bush = new T.Mesh(shrubGeo, shrubMat);
      bush.position.set(p.x, height(p.x, p.z) + s * .38, p.z); bush.scale.set(s * 1.3, s * .65, s); root.add(bush);
    }
    // Distinct vegetation silhouettes make each map read as a biome, not a recolored floor.
    if (profile.trees) {
      const trunkMat = mat(map === 'Coastal Port' ? '#806044' : '#594936');
      const canopyMat = mat(profile.grass);
      for (let i = 0; i < profile.trees; i++) {
        const p = randomPoint(11), h = rand(2.4, map === 'Pinewood' || map === 'Highlands' ? 5.8 : 3.8);
        const trunk = new T.Mesh(new T.CylinderGeometry(.12, .22, h * .58, 7), trunkMat);
        trunk.position.set(p.x, height(p.x,p.z) + h * .29, p.z); root.add(trunk);
        if (map === 'Coastal Port') {
          for (let k = 0; k < 5; k++) {
            const crown = new T.Mesh(new T.ConeGeometry(.13, h * .48, 5), canopyMat);
            crown.position.set(p.x + Math.cos(k * 1.256) * h * .24, height(p.x,p.z) + h * .8, p.z + Math.sin(k * 1.256) * h * .24);
            crown.rotation.z = Math.cos(k * 1.256) * .72; crown.rotation.x = Math.sin(k * 1.256) * .72; root.add(crown);
          }
        } else {
          const crown = new T.Mesh(new T.ConeGeometry(map === 'Pinewood' ? h * .34 : h * .48, h * .72, map === 'Pinewood' ? 7 : 6), canopyMat);
          crown.position.set(p.x, height(p.x,p.z) + h * .76, p.z); root.add(crown);
          if (map !== 'Pinewood') { const crown2 = new T.Mesh(new T.SphereGeometry(h * .28, 7, 5), canopyMat); crown2.position.set(p.x + .16, height(p.x,p.z) + h * .92, p.z); root.add(crown2); }
        }
      }
    }
    const logMat = mat('#594a36');
    for (let i = 0; i < profile.logs; i++) {
      const p = randomPoint(8), len = rand(2, 5), log = new T.Mesh(new T.CylinderGeometry(.13,.17,len,7), logMat);
      log.rotation.z = Math.PI / 2; log.rotation.y = rand(0,6); log.position.set(p.x,height(p.x,p.z)+.18,p.z); root.add(log);
    }
    // Lightweight surface flecks break up uniform ground without adding collision objects.
    const fleckGeo = new T.ConeGeometry(.11,.28,3), fleckMat = mat(profile.grass);
    const count = mode === 'Battle Royale' ? 1800 : /Iron|Port|Neon/.test(map) ? 100 : 420;
    const flecks = new T.InstancedMesh(fleckGeo, fleckMat, count), dummy = new T.Object3D();
    for (let i = 0; i < count; i++) { const p = randomPoint(4); dummy.position.set(p.x,height(p.x,p.z)+.10,p.z); dummy.rotation.y=rand(0,6); dummy.scale.set(rand(.55,1.4),rand(.4,1.3),rand(.55,1.4)); dummy.updateMatrix(); flecks.setMatrixAt(i,dummy.matrix); }
    root.add(flecks);
  }
  function rippleAt(pos, strength = 1) {
    const ring = new T.Mesh(new T.RingGeometry(.12,.2,18), new T.MeshBasicMaterial({ color:'#c4e5e8', transparent:true, opacity:.62, side:T.DoubleSide, depthWrite:false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(pos.x, pos.y + .085, pos.z); ring.userData.life = .62; ring.userData.duration = .62; ring.userData.scale = strength; ring.scale.setScalar(strength); root.add(ring); ripples.push(ring);
  }
  function splash(ctx, pos, speed) {
    if (!ctx) return;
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
    const puddle = puddles.find(p => distance2(p, pos) < p.r * p.r * .72);
    if (puddle) return 'water';
    // Distinct map-specific surface acoustics; nearby puddles take precedence.

    const tile = Math.abs(Math.floor(pos.x / 12) * 7 + Math.floor(pos.z / 12) * 13) % 5;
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
    for (const p of puddles) { p.phase += dt; p.mesh.material.opacity = .70 + Math.sin(p.phase * 1.7) * .045; }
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
  return { build, update, profiles, getPuddles: () => puddles.length };
}
