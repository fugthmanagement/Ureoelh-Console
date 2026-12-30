// Actual city entry point: art/collision agree; old tower scatter and road obstacles are gone.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__city?.streetLighting&&window.__city?.railway&&window.__city?.cityOverhaul);
 await page.waitForFunction(()=>window.__city.buildings.every(b=>b.habitat&&b.parts[0]?.userData.habitatFacade),null,{timeout:90000});
 const out=await page.evaluate(async()=>{
 const G=window.__city,T=await import('/vendor/three.module.js'),box=new T.Box3(),net=G.roadNetwork;
 const road=(x,z,w,d)=>(net.xs.some(xx=>Math.abs(x-xx)<w/2+5.65)&&Math.abs(z)<162)||(net.zs.some(zz=>Math.abs(z-zz)<d/2+5.65)&&x>-336&&x<414);
 const registry=G.buildings.filter(b=>road(b.x,b.z,b.w,b.d)).map(b=>b.id);
 const models=[],floats=[],orphan=[],supports=[],legacy=[];
 for(const s of G.railway.supports)if(road(s.x,s.z,.7,.7))supports.push(s);
 G.scene.traverse(o=>{
  if(o.isInstancedMesh&&o.count===150&&o.material?.type==='MeshBasicMaterial')legacy.push(o.id);
  if(o.isMesh&&!o.isInstancedMesh&&o.geometry.type==='BoxGeometry'&&o.visible&&o.position.y>7&&o.scale.y>10&&!o.userData.cityMeshReplaced&&!G.buildings.some(b=>b.parts.includes(o)))orphan.push(o.id);
  if(!o.userData.cityMesh||!/^(city-kit|houses)\//.test(o.userData.cityMesh))return;
  box.setFromObject(o,true);const p=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
  if(Math.abs(box.min.y)>.1)floats.push(o.userData.cityMesh);if(road(p.x,p.z,s.x,s.z))models.push([o.userData.cityMesh,p.x,p.z]);
 });
 const openDoors=Object.entries(G.places).filter(([id,p])=>p.door&&G.blocked(p.door.x,p.door.z,.5)).map(([id])=>id);
 const badSpecial=Object.entries(G.specialStorefronts).filter(([id,b])=>!b.habitat||G.blocked(b.door.x,b.door.z,.5)).map(([id])=>id);
 const b=G.buildings.find(b=>!b.specialId&&b.kind==='house'&&b.x<-166);
 const badFallbacks=G.buildings.filter(b=>!b.habitat||!b.parts.some(m=>m.visible)).map(b=>b.id);
 return {registry,models,floats,orphan,supports,legacy,openDoors,badSpecial,badFallbacks,modelCount:G.buildings.length,specialCount:Object.keys(G.specialStorefronts).length,railSupports:G.railway.supports.length,oldAnnexRoadOpen:!G.blocked(88,-110,1),solidFacade:G.blocked(b.x,b.z,.4),reachableFacade:!G.blocked(b.door.x,b.door.z,.4)};
 });
 console.log('Geometry',out,errors);
 for(const key of ['registry','models','floats','orphan','supports','legacy','openDoors','badSpecial','badFallbacks'])assert.deepEqual(out[key],[],key+' must be empty');
 assert.ok(out.modelCount>300&&out.specialCount===5&&out.railSupports>40&&out.oldAnnexRoadOpen&&out.solidFacade&&out.reachableFacade);
 await page.waitForSelector('#loading',{state:'detached',timeout:45000});await page.locator('#gs [data-a=new]').tap();await page.evaluate(()=>window.__city.endCine());
 async function enter(id,roomId){await page.evaluate(id=>{const G=window.__city;G.endCine?.();document.getElementById('panel').hidden=true;G.hero.position.set(G.places[id].door.x,0,G.places[id].door.z);},id);
  await page.waitForFunction(()=>window.__city.action&&document.getElementById('act').textContent!=='Action',null,{timeout:20000});await page.locator('#act').tap();
  await page.waitForFunction(roomId=>{const G=window.__city,r=G.rooms?.find?.(x=>x.id===roomId)||G.cityOverhaul.namedRooms.get(roomId.replace('named-',''))||G.shop.rooms[roomId];return r&&Math.abs(G.hero.position.x-r.x)<r.w&&Math.abs(G.hero.position.z-r.z)<r.d},roomId,{timeout:20000});
  return await page.evaluate(()=>({x:window.__city.hero.position.x,z:window.__city.hero.position.z}));
 }
 const store=await enter('store','store');
 // Exterior exit resets only the test game position and uses the same actual input flow for courthouse.
 const court=await enter('courthouse','named-courthouse');
 console.log('Reached grocery, courthouse interiors',store,court);
 if(process.env.CITY_GEOMETRY_SCREENSHOT){await page.evaluate(()=>{const G=window.__city;G.hero.position.set(88,0,-110);G.s.clock=0;G.firstPerson=false;G.camera.position.set(88,3,-122);G.camera.lookAt(88,2,-110)});await page.waitForTimeout(1600);await page.screenshot({path:process.env.CITY_GEOMETRY_SCREENSHOT});}
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
