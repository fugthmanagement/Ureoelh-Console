'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.VS?.lobbyPreviewState&&document.querySelector('.vsxStage')&&document.getElementById('loading').hidden);
  const initial=await page.evaluate(()=>({preview:VS.lobbyPreviewState(),primary:VS.career.presets[VS.career.activePreset].primary,secondary:VS.career.presets[VS.career.activePreset].secondary}));
  assert.equal(initial.preview.index,initial.primary);
  await page.locator('.vsxCard.gun[data-v=secondary] em').tap();await page.waitForFunction(()=>VS.lobbyPreviewState().slot==='secondary');
  assert.equal(await page.evaluate(()=>VS.lobbyPreviewState().index),initial.secondary);assert.equal(await page.locator('.vsxSelectedWeapon strong').textContent(),await page.evaluate(()=>VS.PW(VS.career.presets[VS.career.activePreset].secondary).name));
  assert.equal(await page.evaluate(()=>VS.career.presets[VS.career.activePreset].primary),initial.primary);
  await page.locator('.vsxSelectedWeapon [data-a=custom]').tap();assert.ok((await page.locator('#vsxSheet header').textContent()).includes(await page.locator('.vsxSelectedWeapon strong').textContent()));
  await page.locator('#vsxSheet [data-a=finish][data-v=tan]').tap();
  await page.locator('#vsxSheet [data-a=close]').tap();
  assert.equal(await page.evaluate(()=>VS.lobbyPreviewState().slot),'secondary');assert.equal(await page.evaluate(()=>VS.career.finishes[VS.career.presets[VS.career.activePreset].secondary]),'tan');
  await page.locator('.vsxCard.gun[data-v=secondary] [data-a=armory]').tap();
  await page.locator('#vsxSheet [data-a=cls][data-v="4"]').tap();await page.locator('#vsxSheet [data-a=equip][data-v=smg5]').tap();
  await page.locator('#vsxSheet [data-a=close]').tap();
  await page.waitForFunction(()=>VS.lobbyPreviewState().index===4&&VS.lobbyPreviewState().model,null,{timeout:15000});
  assert.equal(await page.evaluate(()=>VS.career.presets[VS.career.activePreset].primary),initial.primary);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.VS?.lobbyPreviewState&&VS.lobbyPreviewState().index===4&&document.getElementById('loading').hidden);
  assert.equal(await page.evaluate(()=>VS.lobbyPreviewState().slot),'secondary');
  const rounded=await page.evaluate(()=>{VS.career.variants[4]='dash';VS.career.finishes[4]='arctic';VS.refresh();return VS.lobbyPreviewState()});assert(rounded.roundedParts>=3&&!rounded.model,JSON.stringify(rounded));
  for(const [w,h] of [[844,390],[667,375],[390,844],[360,740],[1280,720]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(180);
   const geometry=await page.evaluate(()=>{let s=document.querySelector('.vsxStage').getBoundingClientRect(),p=document.querySelector('.vsxPanel').getBoundingClientRect(),n=document.querySelector('.vsxMenu').getBoundingClientRect(),g=document.querySelector('.vsxPlay').getBoundingClientRect();return {stage:{x:s.x,y:s.y,w:s.width,h:s.height},overlap:[p,n,g].some(r=>Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1),at:document.elementFromPoint(s.x+s.width/2,s.y+s.height/2)?.closest('button')?.textContent||null}});
   assert(!geometry.overlap,JSON.stringify({w,h,geometry}));assert(!geometry.at,'center operator occluded');assert(geometry.stage.w>=w*.38&&geometry.stage.h>=h*.32,JSON.stringify({w,h,geometry}));
   console.log('PASS clear operator stage',w,h,geometry.stage);
   if(process.env.VS_LOBBY_SCREENSHOTS)await page.screenshot({path:'/tmp/vector37-lobby-'+w+'x'+h+'.png'});
  }
  await page.locator('.vsxCard.gun[data-v=primary] em').tap();assert.equal(await page.evaluate(()=>VS.lobbyPreviewState().index),initial.primary);
  assert.deepEqual(errors,[]);console.log('PASS primary/secondary selection, edit retention, SMG GLB loaded and reload persisted.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
