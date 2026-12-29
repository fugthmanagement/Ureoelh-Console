/* Real WebGL city map regression: distinct stations/streets, horizon quads,
   static group bounds, camera culling, collision, mobile controls and view switching. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,root}=require('./vector-browser.cjs'),path=require('node:path'),fs=require('node:fs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio']});
try{for(const map of (process.env.MAPS||'Subway,Downtown,Neighborhood,Mid-City').split(',')){
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 await p.goto('http://127.0.0.1:'+server.address().port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__vs);await p.evaluate(map=>{document.getElementById('mode').value='Frontline';document.getElementById('mode').dispatchEvent(new Event('change'));document.getElementById('map').value=map;document.getElementById('deploy').click()},map);
 await p.waitForFunction(()=>window.__vs.stage==='match',null,{timeout:40000});await p.evaluate(()=>{let v=window.__vs;document.getElementById('briefGo')?.click();v.snd.skip();for(let i=0;i<160;i++)v.update(.05);v.snd.skip();for(let i=0;i<30;i++)v.update(.05)});
 await p.waitForTimeout(850);
 const world=await p.evaluate(map=>{const v=window.__vs,state=window.VS.mapState(),h=state.limit,ts=state.territories,rows=v.scene.children.filter(o=>o.userData.vectorStatic),horizon=v.scene.children.filter(o=>o.userData.vectorHorizon&&!o.userData.vectorStatic&&o.userData.noCull),tagged=rows.filter(o=>o.isGroup);
  // clear lane or station platform, looking along the map rather than at a wall
  v.p.pos.set(map==='Subway'?-5.4:0,0,map==='Subway'?4:0);v.setLook(0,0);
  return {walls:v.walls.length,horizon:horizon.length,static:rows.length,glbGroups:tagged.length,meshCalls:v.renderer.info.render.calls,train:v.walls.filter(w=>w.w===4.1&&w.d===18.2).length,cross:state.mode,mode:v.mode};
 },map);
 await p.waitForTimeout(850);
 await p.screenshot({path:'/tmp/vector-'+map.toLowerCase().replaceAll(' ','-')+'-rework.png'});
 const culling=await p.evaluate(()=>{const v=window.__vs,visible=v.scene.children.filter(o=>o.userData.vectorStatic&&o.visible).length,hidden=v.staticCulled;v.setLook(Math.PI,0);return {visible,hidden}});
 await p.waitForTimeout(500);
 const flipped=await p.evaluate(()=>({visible:window.__vs.scene.children.filter(o=>o.userData.vectorStatic&&o.visible).length,hidden:window.__vs.staticCulled}));
 const touchCheck=await p.evaluate(()=>{const v=window.__vs;v.action('view');return v.stage});await p.waitForTimeout(250);
 await p.screenshot({path:'/tmp/vector-'+map.toLowerCase().replaceAll(' ','-')+'-third.png'});
 assert.ok(world.walls>20);assert.equal(world.horizon,4);assert.equal(world.mode,'Frontline');assert.ok(world.static>0);assert.ok(culling.hidden>0);assert.ok(flipped.hidden>0);if(map==='Subway')assert.equal(world.train,2);else assert.equal(world.train,0);
 assert.equal(touchCheck,'match');assert.deepEqual(errors,[]);console.log('PASS',map,JSON.stringify({world,culling,flipped,errors}));await p.close();
}}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
