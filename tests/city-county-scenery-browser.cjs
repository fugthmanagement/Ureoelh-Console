const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const page=await browser.newPage({viewport:{width:760,height:460},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|VALIDATE_STATUS|WebGLProgram/i.test(m.text()))errors.push(m.text())});await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForSelector('#loading',{state:'detached',timeout:120000});await page.evaluate(()=>document.querySelector('#gs [data-a=new]').click());await page.waitForFunction(()=>window.__city?.playing&&window.__city.countyTerrain.scenery);
 const result=await page.evaluate(async()=>{const G=window.__city,T=await import('/vendor/three.module.js');G.endCine();G.s.settings.pauseOnFocus=false;G.playing=false;const C=G.countyTerrain,manager=C.scenery,heading={x:-1,z:0},p={x:-1230,z:-480,y:G.landHeight(-1230,-480)};
  G.hero.position.set(p.x,p.y,p.z);C.update(p,{pressure:0,quality:'High',heading});const initial=C.stats().scenery;await manager.ready;
  for(let i=0;i<14;i++)C.update(p,{pressure:0,quality:'High',heading});
  for(let i=0;i<10;i++)manager.refresh(p,{pressure:0,quality:'High',heading,activeTiles:new Set(C.stats().ids)});
  const high=C.stats(),group=G.scene.getObjectByName('Nearby natural scenery · instanced');const real={count:group.children.reduce((s,m)=>s+(m.visible?m.count:0),0),batches:group.children.filter(m=>m.visible&&m.count).length,instances:group.children.every(m=>m.isInstancedMesh),naturalGrass:group.children.filter(m=>m.name.startsWith('County grass')).map(m=>m.geometry.boundingSphere.radius)};
  C.update(p,{pressure:3,quality:'Low',heading});const low=C.stats();
  C.update({...p,y:p.y+30},{pressure:0,quality:'High',heading});const flight=C.stats();
  const w={x:-1390,z:95,y:G.landHeight(-1390,95)};G.hero.position.set(w.x,w.y,w.z);for(let i=0;i<14;i++)C.update(w,{pressure:0,quality:'High',heading:{x:1,z:-.2}});
  for(let i=0;i<10;i++)manager.refresh(w,{pressure:0,quality:'High',heading:{x:1,z:-.2},activeTiles:new Set(C.stats().ids)});
  const swamp=C.stats();const camera=new T.PerspectiveCamera(57,760/460,.12,220);camera.position.set(w.x,w.y+2,w.z);camera.lookAt(w.x+20,w.y+1,w.z-8);G.renderer.render(G.scene,camera);
  C.update(w,{sealed:true});const sealed=C.stats(),detached=!G.scene.getObjectByName('Nearby natural scenery · instanced');
  return {initial,high,real,low,flight,swamp,sealed,detached}
 });
 console.log(JSON.stringify(result,null,2));assert.ok(result.initial.cacheMisses<=8&&result.initial.pendingCells>0);assert.ok(result.high.scenery.attached>300&&result.high.scenery.loadedAssets===3&&result.high.scenery.cache<=96&&result.high.scenery.pendingCells===0);
 assert.ok(result.real.instances&&result.real.count===result.high.scenery.drawnInstances&&result.real.batches===result.high.scenery.batches&&result.real.naturalGrass.every(r=>r<1.8));assert.ok(result.high.scenery.tiles.every(id=>result.high.ids.includes(id)));
 assert.ok(result.low.scenery.attached<result.high.scenery.attached&&result.low.scenery.counts.grass<=132&&result.low.scenery.radius===20);assert.ok(result.flight.scenery.attached===0&&result.flight.active>0);
 assert.ok(result.swamp.scenery.counts.reed>0&&result.swamp.scenery.counts.pad>0&&result.swamp.scenery.tiles.every(id=>result.swamp.ids.includes(id)));assert.ok(result.sealed.active===0&&result.sealed.scenery.attached===0&&result.sealed.scenery.drawnInstances===0&&result.detached);assert.deepEqual(errors,[]);
 console.log('PASS actual County native terrain/vegetation: normalized bundled assets, bounded incremental cell build, adaptive instance budget, wetlands, high altitude and sealed detach');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
