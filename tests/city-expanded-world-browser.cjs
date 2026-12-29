// Real Maverick City browser entry: expanded connected boroughs, textured architecture,
// two beaches, asymmetric bounds, player/NPC swimming and shoreline recovery.
const { chromium }=require('playwright');const assert=require('node:assert/strict');const {serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.__city?.worldArea&&window.__city?.waterMotion&&window.__city?.traffic&&window.__city?.cityModels,{timeout:90000});
 await page.waitForFunction(()=>window.__city.buildings.filter(b=>b.mesh).length>=window.__city.buildings.length*.96,null,{timeout:120000});
 const world=await page.evaluate(()=>{const G=window.__city,textureCount=G.buildings.filter(b=>{let yes=false;b.mesh?.traverse(o=>{if(o.isMesh&&(Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.map))yes=true});return yes}).length;
 const crossing=G.traffic.route({x:-594,z:-506},{x:374,z:110});const badDoors=G.buildings.filter(b=>b.biome&&G.blocked(b.door.x,b.door.z,.4)).map(b=>({id:b.id,x:b.x,z:b.z,door:b.door}));
 return {bounds:G.bounds,areaRatio:G.worldArea.land/G.worldArea.prior,additionalBlocks:G.worldArea.additionalBlocks,buildings:G.buildings.length,addresses:G.addressBook.length,textured:textureCount,roads:[G.roadNetwork.xs.length,G.roadNetwork.zs.length],districts:G.neighborhoods.map(n=>n.name),beaches:G.beaches.map(b=>b.name),route:crossing.length,routeEnd:crossing.at(-1),wet:G.isWater(-396,210),dry:!G.isWater(-396,166),height:G.landHeight(-396,171),depth:G.waterDepth(-396,210),shore:G.shorePoint(-396,210),badDoors}});
 console.log('Expanded world',JSON.stringify(world));assert.ok(world.areaRatio>=3&&world.additionalBlocks>200&&world.buildings>650&&world.addresses>650);assert.ok(world.textured>world.buildings*.95);assert.equal(world.beaches.length,2);assert.ok(world.route>10);assert.deepEqual(world.routeEnd,{x:374,z:110});assert.ok(world.wet&&world.dry&&world.depth>1&&world.height<0);assert.ok(world.badDoors.length<5);
 await page.waitForSelector('#loading',{state:'detached',timeout:120000});await page.locator('#gs [data-a=new]').tap();await page.waitForFunction(()=>window.__city.playing&&window.__city.people?.length>0,null,{timeout:90000});await page.evaluate(()=>window.__city.endCine());
 const place=async(x,z,yaw=.0,pitch=.3)=>{await page.evaluate(({x,z,yaw,pitch})=>{const G=window.__city;G.car=null;G.ride=null;G.firstPerson=false;G.hero.position.set(x,0,z);G.s.clock=0;G.setCameraLook(yaw,pitch);G.camera.position.set(x+Math.sin(yaw)*9,3.6,z+Math.cos(yaw)*9)}, {x,z,yaw,pitch});await page.waitForTimeout(1700)};
 const dir=process.env.CITY_WORLD_SCREENSHOT_PREFIX||'/tmp/maverick-expanded-world';
 await place(22,-374,0,.28);await page.screenshot({path:dir+'-northgate.png'});
 await place(-462,-462,Math.PI*.75,.28);await page.screenshot({path:dir+'-pinewood.png'});
 await place(-396,174,Math.PI,.40);await page.screenshot({path:dir+'-beach.png'});
 await place(-396,210,Math.PI,.30);await page.waitForFunction(()=>['still','moving'].includes(window.__city.swim),null,{timeout:10000});
 await page.keyboard.down('w');await page.waitForTimeout(900);await page.screenshot({path:dir+'-swimming.png'});await page.keyboard.up('w');
 const swim=await page.evaluate(()=>{const G=window.__city;return{state:G.swim,y:G.hero.position.y,z:G.hero.position.z,pose:G.hero.rotation.x,arm:G.hero.arms[0].rotation.x,water:G.isWater(G.hero.position.x,G.hero.position.z),dive:!document.getElementById('diveBtn').hidden}});
 assert.ok(swim.water&&swim.y<0&&swim.dive&&swim.pose>.1);console.log('Player swimming',swim);
 await page.evaluate(()=>{document.getElementById('diveBtn').click()});await page.waitForFunction(()=>window.__city.waterMotion.diving&&window.__city.waterMotion.depth>.8,null,{timeout:12000});await page.screenshot({path:dir+'-diving.png'});
 const dive=await page.evaluate(()=>({depth:window.__city.waterMotion.depth,breath:window.__city.waterMotion.breath,air:!document.getElementById('swimAir').hidden}));assert.ok(dive.depth>.8&&dive.air);
 const npc=await page.evaluate(()=>{const G=window.__city,n=G.people.find(n=>!n.cop&&!n.down&&!n.activityOverride&&n.g.parent===G.scene);n.g.position.set(-393,0,210);n.g.visible=true;G.waterMotion.poseSwimmer(n.g,true,2,1);return{position:[n.g.position.x,n.g.position.y,n.g.position.z],pose:n.g.rotation.x,wet:n.g.userData.swimming}});assert.ok(npc.wet&&npc.pose>.5&&npc.position[1]<0);console.log('NPC swimming',npc);
 await place(-396,164,Math.PI,.38);await page.waitForFunction(()=>!window.__city.swim&&Math.abs(window.__city.hero.position.y)<.1,null,{timeout:15000});assert.deepEqual(errors,[]);console.log('PASS expanded city, texture maps, cross-city routes, beach and swimming, exits.');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
