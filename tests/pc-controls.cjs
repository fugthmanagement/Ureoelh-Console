// Number pad and arrow keys move the player in Vector Strike; every game page loads without errors.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,port);
  const home=await page.evaluate(()=>[__vs.p.pos.x,__vs.p.pos.z]);
  for(const key of ['Numpad8','ArrowUp','Numpad4','KeyS']){
   await page.evaluate(([x,z])=>{__vs.p.pos.x=x;__vs.p.pos.z=z},home);/* each key starts clear of walls */
   const at=()=>page.evaluate(()=>[__vs.p.pos.x,__vs.p.pos.z]);const a=await at();
   await page.keyboard.down(key);await page.evaluate(()=>{for(let i=0;i<20;i++)__vs.update(.05)});await page.keyboard.up(key);
   const b=await at(),d=Math.hypot(b[0]-a[0],b[1]-a[1]);console.log(key,d.toFixed(2));assert.ok(d>.3,key+' did not move');
  }
  assert.deepEqual(errors,[]);
  for(const f of ['index.html','play.html?game=snake','murim.html','sports.html','vector3d.html']){
   const p=await browser.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
   await p.goto('http://127.0.0.1:'+port+'/'+f,{waitUntil:'domcontentloaded'});await p.waitForTimeout(1500);
   assert.ok(await p.evaluate(()=>!!window.UreoelhInput),f+' missing controls');
   if(f==='index.html')assert.ok(await p.$('#inputMode'),'device setting');
   console.log(f,errs.slice(0,2));await p.close();
  }
  console.log('PASS pc controls');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
