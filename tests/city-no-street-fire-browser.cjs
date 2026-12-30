const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:180000});await page.waitForFunction(()=>window.__city?.npcInteractions&&window.__city?.emergencyServices,null,{timeout:180000});
 const result=await page.evaluate(()=>{const G=window.__city;G.playing=true;G.hero.position.set(220,0,-65);G.setRenderQuality(.5);G.endCine();const h=G.hooks.find(f=>f.toString().includes('if(!built){built=true;hood()'));if(!h)throw Error('Missing world director');h(.05,1);let permanent=0;G.scene.traverse(o=>{if(o.isMesh&&o.geometry?.type==='ConeGeometry'&&o.material?.color?.getHexString?.()==='ff8a1f')permanent++});
 return {permanent,emergency:typeof G.emergencyServices.reportFire==='function'}});
 console.log(result,errors);assert.equal(result.permanent,0);assert.ok(result.emergency);assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
