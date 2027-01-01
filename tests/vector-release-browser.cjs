/* Real mobile WebGL smoke: visible controls, real input, no hidden runtime faults. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {serve,root}=require(path.join(process.env.VECTOR_TEST_ROOT||__dirname,'vector-browser.cjs'));
(async()=>{
 const server=await serve();
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await context.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const base='http://127.0.0.1:'+server.address().port+'/';
 await p.goto(base+'vector3d.html?debug',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.__vs);
 await p.waitForSelector('#vsx');await p.waitForTimeout(1300);if(await p.locator('#vsRewards').isVisible())await p.locator('#vsRewards [data-close]').first().click();
 await p.locator('[data-a=menu][data-v=mp]').click();
 await p.locator('[data-a=maps]').click();await p.locator('[data-k=map][data-v="Mid-City"]').click();
 assert.equal(await p.locator('#mode').inputValue(),'Frontline');assert.equal(await p.locator('#map').inputValue(),'Mid-City');
 await p.screenshot({path:'/tmp/vector36-mobile-lobby.png'});
 await p.locator('[data-a=play]').click();await p.waitForFunction(()=>window.__vs.stage==='match',{},{timeout:40000});
 if(await p.locator('#briefGo').isVisible())await p.locator('#briefGo').click();
 await p.evaluate(()=>{window.__vs.snd.skip();window.__vs.update(.05);window.__vs.snd.skip()});
 await p.waitForFunction(()=>!window.__vsRuntime.state.paused);
 const state=()=>p.evaluate(()=>({...window.__vsRuntime.state,ammo:window.__vs.ammo,bots:window.__vs.bots.length,fault:window.__vsRuntime.fault}));
 let a=await state();assert.equal(a.mode,'Frontline');assert(a.bots>=5);
 // Use normal DOM control, not debug action, and advance the simulation clock.
 const stick=p.locator('#stick'),r=await stick.boundingBox();
 assert(r&&r.width>35&&r.height>35,'visible movement stick');
 const cdp=await context.newCDPSession(p);
 const x=r.x+r.width/2,y=r.y+r.height/2;let b=a;
 await p.screenshot({path:'/tmp/vector36-match-before-touch.png'});
 const hit=await p.evaluate(()=>['#stick','#fire','#pause','#viewToggle','#radar'].map(sel=>{let e=document.querySelector(sel),r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [sel,e.contains(t),r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1]}));
 for(const [sel,target,inBounds] of hit){assert(target,sel+' is covered by another control');assert(inBounds,sel+' is outside the viewport')}
 for(const [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0]]){
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+dx*r.width*.30,y:y+dy*r.height*.30,id:1}]});
 await p.waitForFunction(()=>Math.hypot(window.__vsRuntime.state.joy.x,window.__vsRuntime.state.joy.y)>.2,{},{timeout:5000});
 await p.evaluate(()=>{for(let i=0;i<25;i++)window.__vs.update(.05)});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 b=await state();if(Math.hypot(b.position[0]-a.position[0],b.position[2]-a.position[2])>.25)break;}
 assert(Math.hypot(b.position[0]-a.position[0],b.position[2]-a.position[2])>.25,'movement touch drives player: '+JSON.stringify([a,b]));
 // Pause is intentional: the simulated clock must stop, then resume.
 await p.locator('#pause').click();await p.waitForFunction(()=>window.__vsRuntime.state.paused);
 const paused=await state();await p.evaluate(()=>{for(let i=0;i<8;i++)window.__vs.update(.05)});
 const after=await state();assert.equal(after.elapsed,paused.elapsed);
 await p.locator('#resume').click();await p.waitForFunction(()=>!window.__vsRuntime.state.paused);
 await p.locator('#viewToggle').click();await p.evaluate(()=>window.__vs.update(.05));await p.locator('#viewToggle').click();
 // Pull trigger through the visible touch control; ammunition should change.
 const fire=p.locator('#fire'),f=await fire.boundingBox();assert(f&&f.width>25);
 const ammo0=(await state()).ammo;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:f.x+f.width/2,y:f.y+f.height/2,id:2}]});
 await p.evaluate(()=>{for(let i=0;i<12;i++)window.__vs.update(.05)});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const ammo1=(await state()).ammo;assert(ammo1<ammo0,'visible fire button consumes ammunition');
 const reload=p.locator('#actions [data-act=reload]');await p.waitForTimeout(250);if(await reload.isVisible())await reload.click();else{await p.locator('#vsKitQuick').click();await p.locator('#vsKitManual [data-manual=reload]').click()}
 await p.evaluate(()=>{for(let i=0;i<100;i++)window.__vs.update(.05)});
 const ammo2=(await state()).ammo;assert(ammo2>ammo1,'reload restores magazine');
 await p.screenshot({path:'/tmp/vector36-mobile-match.png'});
 const outcome=await state();assert(!outcome.fault,JSON.stringify(outcome.fault));assert.deepEqual(errors,[]);
 console.log('PASS mobile Frontline input, pause/resume, camera, fire/reload',JSON.stringify({moved:Math.hypot(b.position[0]-a.position[0],b.position[2]-a.position[2]),ammo:[ammo0,ammo1,ammo2],elapsed:outcome.elapsed,bots:a.bots}));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
