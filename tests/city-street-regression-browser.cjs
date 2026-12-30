const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await p.waitForSelector('#loading',{state:'detached',timeout:60000});await p.locator('#gs [data-a=new]').tap();await p.waitForFunction(()=>window.__city.playing);await p.evaluate(()=>window.__city.endCine());
 // Reach the actual weapons storefront, enter via its door, then interact with the clerk.
 await p.evaluate(()=>{const G=window.__city;G.s.cash=500;const d=G.places.guns.door;G.hero.position.set(d.x,0,d.z+1)});
 await p.waitForFunction(()=>/Open AMMO/i.test(window.__city.action?.label||''));await p.locator('#act').tap();
 await p.waitForFunction(()=>window.__city.hero.position.x>500);
 await p.evaluate(()=>{const G=window.__city,r=G.cityOverhaul.namedRooms.get('guns'),s=r.spots.find(s=>s.label==='Talk to ammo clerk');G.hero.position.set(s.x,0,s.z)});
 await p.waitForFunction(()=>window.__city.action?.label==='Talk to ammo clerk');await p.locator('#act').tap();await p.getByRole('button',{name:'Pistol + 24 rounds — $120',exact:true}).tap();await p.getByRole('button',{name:'Confirm game purchase',exact:true}).tap();
 const weapon=await p.evaluate(()=>({cash:window.__city.s.cash,equipped:window.__city.s.weapon,ammo:window.__city.s.ammoByWeapon.Pistol}));
 assert.deepEqual(weapon,{cash:380,equipped:'Pistol',ammo:24});
 // Controlled on-street setup; actual vehicle UI input and auto-route functions run the game.
 const initial=await p.evaluate(async()=>{const G=window.__city,{spawnCar,enter}=await import(document.querySelector('script[src^="city-cars.js"]').src);G.hero.position.set(22,0,22);const c=spawnCar(0,'#404040',22,24);c.mine=true;G.register(c);enter(c);c.g.rotation.y=Math.PI/2;c.vh=Math.PI/2;return {x:c.g.position.x,z:c.g.position.z,reg:c.reg}});
 await p.keyboard.down('w');await p.waitForTimeout(8000);await p.keyboard.up('w');
 const saved=await p.evaluate(()=>{const G=window.__city,c=G.car,r=G.s.garage[c.reg];G.writeSaveSlot(2);return {x:c.g.position.x,z:c.g.position.z,gx:r.x,gz:r.z,saved:G.saveSlots.load(2).garage[c.reg]}});
 assert.ok(Math.hypot(saved.x-initial.x,saved.z-initial.z)>1);assert.ok(Math.hypot(saved.x-saved.gx,saved.z-saved.gz)<.01);assert.ok(Math.hypot(saved.x-saved.saved.x,saved.z-saved.saved.z)<.01);
 const reroute=await p.evaluate(()=>{const G=window.__city,c=G.car;const ok=G.rideApp.destination(c,{x:110,z:22}),trip=G.rideApp.trip;if(!ok||!trip)throw Error('Could not create valid route');G.nav.refresh();const actualPath=G.nav.path.length===trip.pts.length+1;const lane=G.traffic.laneRoute;
 // Force the failure branch only; the previous route and player waypoint are real.
 G.traffic.laneRoute=()=>[];let rejected;try{rejected=G.rideApp.destination(c,{x:99999,z:99999})===false}finally{G.traffic.laneRoute=lane}
 const preserved=G.rideApp.trip===trip&&G.s.way.x===110&&G.s.way.z===22; c.roll=12;G.rideApp.stop(c);return{ok,actualPath,rejected,preserved,stopped:c.roll===0&&c.v===0}});
 assert.ok(Object.values(reroute).every(Boolean));
 assert.deepEqual(errors,[]);console.log({weapon,initial,saved,reroute,errors});
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
