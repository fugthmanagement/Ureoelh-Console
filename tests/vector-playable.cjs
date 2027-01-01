/* Every mode must start through the real UI and keep running: clock advances, player moves, no page errors. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serve,root}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),port=server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let failed=false;
 try{const modes=process.env.MODES?process.env.MODES.split(','):null;
  const probe=await browser.newPage();await route(probe);await probe.goto('http://127.0.0.1:'+port+'/vector3d.html?debug');await probe.waitForFunction(()=>window.__vs);
  const list=modes||await probe.evaluate(()=>[...document.getElementById('mode').options].map(o=>o.value));await probe.close();
  async function route(page){await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:require('node:path').join(root,'vendor','three.module.js'),contentType:'text/javascript'}))}
  for(const mode of list){const page=await browser.newPage({viewport:{width:900,height:420},hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));await route(page);
   await page.goto('http://127.0.0.1:'+port+'/vector3d.html?debug');await page.waitForFunction(()=>window.__vs,null,{timeout:30000});
   await page.evaluate(m=>{document.getElementById('mode').value=m;document.getElementById('mode').dispatchEvent(new Event('change'));if(m==='Zombie Survival')document.getElementById('map').value='Green Valley';document.getElementById('deploy').click()},mode);
   await page.waitForTimeout(2500);
   await page.evaluate(()=>{const b=document.getElementById('briefGo');if(b&&b.offsetParent)b.click()});
   await page.waitForFunction(()=>['air','match'].includes(window.__vs.stage),null,{timeout:30000}).catch(()=>{});
   if(await page.evaluate(()=>window.__vs.stage==='air'))for(let i=0;i<60;i++){await page.evaluate(()=>{window.__vs.action('jump');for(let k=0;k<20;k++)window.__vs.update(.05)});if(await page.evaluate(()=>window.__vs.stage==='match'))break}
   // Objective modes deliberately open with a skippable cinematic; movement begins
   // after this modal, not during the frozen site tour.
   if(['Search & Destroy','Capture Territory'].includes(mode)){await page.waitForSelector('#objectiveCut button',{state:'visible',timeout:10000}).catch(()=>{});if(await page.locator('#objectiveCut button').isVisible())await page.locator('#objectiveCut button').click();}
   const read=()=>page.evaluate(()=>{const v=window.__vs;return {stage:v.stage,x:v.p.pos.x,z:v.p.pos.z,hp:v.p.hp,ammo:document.getElementById('ammo')?.textContent}});
   const a=await read();let b=a;
   // The real key handler drives each update. Fixed simulation steps and all four
   // directions keep this regression independent of headless GPU speed or a nearby wall.
   for(const key of ['w','s','a','d']){await page.keyboard.down(key);await page.evaluate(()=>{for(let i=0;i<45;i++)window.__vs.update(.05)});await page.keyboard.up(key);b=await read();if(Math.hypot(b.x-a.x,b.z-a.z)>=.5)break}
   const moved=+Math.hypot(b.x-a.x,b.z-a.z).toFixed(2);const ok=b.stage==='match'&&moved>=.5&&!errors.length;failed=failed||!ok;
   console.log(ok?'ok  ':'FAIL',mode,JSON.stringify({stage:b.stage,moved,hp:Math.round(b.hp),errors:errors.slice(0,2)}));await page.close()}
 }finally{await browser.close();server.close()}
 assert.equal(failed,false,'a mode is not playable');
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
