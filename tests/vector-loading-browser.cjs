const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,root}=require('./vector-browser.cjs'),path=require('node:path');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const url='http://127.0.0.1:'+server.address().port+'/vector3d.html?debug',p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 let allow;const gate=new Promise(r=>allow=r);await p.route('**/vector-models/shotgun.json',async route=>{await gate;await route.continue()});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.getElementById('loadProgress').value>=4);
 const held=await p.evaluate(()=>({n:document.getElementById('loadProgress').value,max:document.getElementById('loadProgress').max,hidden:document.getElementById('loading').hidden}));
 assert.equal(held.max,10);assert(held.n>=4&&held.n<=5);assert(!held.hidden,'loading remains visible while real resource is missing');allow();
 await p.waitForFunction(()=>document.getElementById('loading').hidden&&document.querySelector('#vsx [data-a=play]')&&document.getElementById('loadProgress').value===10);
 assert(await p.locator('#lobby').isVisible());assert.deepEqual(errors,[]);console.log('PASS real gated resource, renderer and lobby readiness',held);
 const q=await browser.newPage();await q.route('**/vector-models/shotgun.json',r=>r.fulfill({status:503,body:'offline fixture'}));await q.goto(url,{waitUntil:'domcontentloaded'});await q.waitForSelector('#loadRetry',{state:'visible'});assert(await q.locator('#loading').isVisible());assert.match(await q.locator('#loadText').textContent(),/Could not/);console.log('PASS failed required resource exposes Retry instead of false ready');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1})
