const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {serve}=require('./vector-browser.cjs');const server=await serve();
 const args=process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args});
 try {
 const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/city.html',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#atkBtn',{state:'attached',timeout:60000});
 await p.waitForFunction(async()=>{const {G}=await import('/city3d.js?v=303');return G.hero.arms[1].children.filter(o=>o.userData.cityAsset).length===6},{},{timeout:60000});
 const result=await p.evaluate(async()=>{
 const {G,person}=await import('/city3d.js?v=303'),{spawnCar}=await import('/city-cars.js?v=303');
 const model=G.hero.arms[1].children.filter(o=>o.userData.cityAsset).map(o=>o.userData.cityAsset);
 G.playing=true;G.cine=null;G.s.weapon='Pistol';G.s.ammoByWeapon.Pistol=5;G.s._ammoMigrated=true;document.querySelector('#panel').hidden=true;G.hero.position.set(22,0,22);G.hero.rotation.y=0;
 const c=spawnCar(0,'#eee',22,29);c.driver=person('#aaa');c.g.add(c.driver);c.driver.position.set(0,0,0);c.parked=false;
 const n=G.combatTargets().find(n=>n.vehicle===c);const pos=G.combatPosition(n).toArray();
 G.aiming=true;G.attack();
 return {model,pos,driverStopped:c.parked&&c.driverDisabled&&n.hp===40,ammo:G.s.ammoByWeapon.Pistol,vehicleStillInScene:!!c.driver.parent};
 });
 console.log(result,errors);assert.equal(result.model.length,6);assert.equal(result.pos[2],29);assert.ok(result.driverStopped&&result.vehicleStillInScene);assert.equal(result.ammo,4);assert.equal(errors.length,0);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
