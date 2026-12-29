const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('ureoelh-citybreakout3d:settings'))localStorage.setItem('ureoelh-citybreakout3d:settings',JSON.stringify({quality:'Low',resolutionScale:.8,frameRate:'30 FPS'}))});
 await p.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await p.waitForSelector('#loading',{state:'detached',timeout:60000});await p.locator('#gs [data-a=new]').tap();await p.waitForFunction(()=>window.__city.playing);await p.evaluate(()=>window.__city.endCine());
 const graphics=await p.evaluate(()=>{const G=window.__city;return {quality:G.s.settings.quality,preference:G.renderBudget.framePreference,target:G.renderBudget.target,ratio:G.renderer.getPixelRatio(),expected:Math.max(.5,Math.min(devicePixelRatio*.65*.8,1.75))}});
 assert.equal(graphics.quality,'Low');assert.equal(graphics.preference,'30 FPS');assert.equal(graphics.target,graphics.expected);assert.equal(graphics.ratio,graphics.target);
 await p.waitForFunction(()=>window.__city.people?.some(n=>!n.cop&&!n.down&&n.g.visible));
 const setup=await p.evaluate(()=>{const G=window.__city;G.hero.position.set(22,0,22);const n=G.npcs.find(n=>!n.cop&&!n.down&&n.g.visible&&!n.inVehicle&&!n.angry&&!n.activityOverride&&!n.crew);if(!n)throw Error('missing resident');n.g.position.set(24,0,22);n.tx=24;n.tz=22;n.wait=90;n.squat=false;return n.name});
 await p.waitForFunction(()=>window.__city.action?.label==='Talk',null,{timeout:15000});
 assert.equal(await p.locator('#act').innerText(),'Talk');await p.locator('#act').tap();assert.ok((await p.locator('#panel').innerText()).includes(setup));await p.locator('#panel button').filter({hasText:/^Chat$/}).tap();
 // Open the actual old phone panel while a movement key is held; no stuck movement.
 await p.keyboard.down('w');await p.evaluate(()=>window.__city.oldPhone());const cleared=await p.evaluate(()=>window.__city.keys.w===0&&window.__city.joy.x===0&&window.__city.joy.y===0);await p.keyboard.up('w');assert.equal(cleared,true);
 await p.locator('#panel button').filter({hasText:/Mission journal/}).tap();const journal=await p.locator('#panel').innerText();assert.ok(/Mission|Journal|Story/i.test(journal));const close=p.locator('#panel button').filter({hasText:/^Close$/});if(await close.isVisible())await close.tap();
 // Map route is interactive even while paused; small movements do not trigger repeated graph solves.
 await p.locator('#menuBtn').tap();await p.locator('#mvpause [data-page=map]').tap();
 const route=await p.evaluate(()=>{const G=window.__city;G.hero.position.set(22,0,22);G.nav.clear();let calls=0,old=G.traffic.route;G.traffic.route=(...args)=>{calls++;return old(...args)};try{G.nav.set(286,22,'Test waypoint');let initial=G.nav.path.length,firstCalls=calls,paused=G.paused,current=G.nav.target.x;for(let i=0;i<5;i++){G.hero.position.x+=.5;G.nav.refresh()}return{initial,firstCalls,calls,paused,current,start:G.nav.path[0][0]}}finally{G.traffic.route=old}});
 assert.ok(route.initial>2);assert.equal(route.paused,true);assert.equal(route.current,286);assert.equal(route.calls,route.firstCalls);assert.ok(route.start>22);await p.locator('#mvresume').tap();
 // Safe cash formatting in the real HUD when a simulated trade produces cents.
 await p.evaluate(()=>window.__city.s.cash=123.456789);await p.waitForFunction(()=>document.querySelector('#hud .money')?.textContent==='$000123');
 // A change made while playing wins over older start-menu settings on Continue.
 await p.evaluate(()=>{const G=window.__city;G.s.settings.quality='Medium';G.s.settings.resolutionScale=.75;G.applyCitySettings();G.writeSaveSlot(1)});
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#loading',{state:'detached',timeout:60000});await p.locator('#gs [data-a=cont]').tap();await p.waitForFunction(()=>window.__city.playing);
 const continued=await p.evaluate(()=>{const G=window.__city;return{quality:G.s.settings.quality,scale:G.s.settings.resolutionScale,ratio:G.renderBudget.target,expected:Math.max(.5,Math.min(devicePixelRatio*.85*.75,1.75))}});
 assert.equal(continued.quality,'Medium');assert.equal(continued.scale,.75);assert.equal(continued.ratio,continued.expected);assert.deepEqual(errors,[]);
 console.log({graphics,conversation:setup,cleared,journal:journal.slice(0,100),route,continued,errors});
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
