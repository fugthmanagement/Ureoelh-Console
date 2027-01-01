/* Real WebGL art regression: map styles, range-batched decoration, rebuilds, urban surfaces,
   and mobile play. Uses the committed renderer and no external requests. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,root}=require('./vector-browser.cjs'),path=require('node:path');
(async()=>{const s=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio']});
try {
 const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 await p.goto('http://127.0.0.1:'+s.address().port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__vs);
 for (const name of (process.env.MAPS||'Green Valley,Mid-City,Subway,Neon District').split(',')){
  await p.evaluate(name=>{const mode=document.getElementById('mode');mode.value='Frontline';mode.dispatchEvent(new Event('change'));document.getElementById('map').value=name;document.getElementById('deploy').click()},name);
  await p.waitForFunction(()=>window.__vs.stage==='match',null,{timeout:50000});
  await p.evaluate(()=>{const v=window.__vs;document.getElementById('briefGo')?.click();v.snd.skip();for(let i=0;i<150;i++)v.update(.05);v.snd.skip();for(let i=0;i<25;i++)v.update(.05)});
  const out=await p.evaluate(name=>{const v=window.__vs,world=v.scene,env=v.environment;
    const root=world.children.filter(o=>o.name==='vector-biome-environment');const stats=env.stats();const meshes=root[0]?.children.filter(o=>o.isInstancedMesh)||[];
    const scales=[];for(const m of meshes.filter(o=>o.name==='vector-world-trunk'))for(let i=0;i<m.count;i++){const a=m.instanceMatrix.array,o=i*16;scales.push(Math.hypot(a[o+4],a[o+5],a[o+6]))}
    const terrain=world.children.find(o=>o.material?.map?.name?.startsWith('VS ')&&o.material?.vertexColors);
    const initial={roots:root.length,stats,meshes:meshes.length,materials:new Set(meshes.map(m=>m.material.uuid)).size,sky:world.background.getHexString(),texture:terrain?.material?.map?.name,terrainUV:terrain?.material?.map?.repeat.x,surface:env.surfaceAt({x:0,z:0}),walls:v.walls.length,treeRange:scales.length?[Math.min(...scales),Math.max(...scales)]:[],allFinite:meshes.every(m=>m.boundingSphere&&Number.isFinite(m.boundingSphere.radius))};
    v.p.pos.set(v.limit-6,0,v.limit-6);env.update(.31,v.p);
    initial.corner=env.stats();
    // Put camera near a lane so screenshots expose the actual world materials and geometry.
    v.p.pos.set(name==='Green Valley'?0:name==='Subway'?-5.4:0,0,name==='Green Valley'?18:4);v.setLook(0,0);env.update(.31,v.p);
    return initial;
  },name);
  await p.waitForTimeout(350);
  await p.screenshot({path:'/tmp/vs-graphics-'+name.toLowerCase().replaceAll(' ','-')+'.png'});
  assert.equal(out.roots,1);assert.ok(out.stats.instances>0&&out.meshes>0);assert.ok(out.allFinite);
  assert.ok(out.materials<out.meshes);assert.ok(out.corner.visible<out.corner.chunks);assert.ok(out.walls>20);
  assert.ok(out.texture?.startsWith('VS '));assert.ok(out.terrainUV>5);
  if(name==='Green Valley')assert.ok(out.treeRange.length===2&&out.treeRange[0]>1&&out.treeRange[1]>out.treeRange[0]);
  if(name==='Mid-City')assert.equal(out.surface,'concrete');
  assert.deepEqual(errors,[]);
  console.log('PASS',name,JSON.stringify(out));
  await p.evaluate(()=>{document.getElementById('pause').click();document.getElementById('exit').click()});
  await p.waitForFunction(()=>window.__vs.stage==='lobby');
 }
}finally{await browser.close();s.close()}})().catch(e=>{console.error(e);process.exitCode=1});
