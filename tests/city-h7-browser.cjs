// Real game-entry regression: H7 identity, live cinematic, segmented gait, hair mirror and save persistence.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',req=>requests.push(req.url()));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#loading',{state:'detached',timeout:90000});
 await page.locator('#gs [data-a=new]').tap();await page.waitForFunction(()=>window.__city?.cine,null,{timeout:60000});
 const intro=await page.evaluate(()=>{const G=window.__city,visible=id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'};return {hero:G.hero.name,style:G.hero.userData.cityCharacterStyle,model:G.hero.userData.citySkinModel,mesh:G.hero.userData.citySkinActive,cine:visible('cityLiveCinematic'),hud:visible('hud'),radar:visible('radar'),controls:visible('acts'),menu:visible('menuBtn'),video:document.querySelectorAll('video').length,canvas:document.querySelector('.city-render-canvas').getBoundingClientRect().width}});
 assert.deepEqual({...intro,canvas:0},{hero:'Humanoid 7',style:'H7',model:'H7',mesh:false,cine:true,hud:false,radar:false,controls:false,menu:false,video:0,canvas:0});assert.ok(intro.canvas>0);
 await page.screenshot({path:'/tmp/h7-live-intro.png'});
 await page.locator('#cityLiveCinematic').tap();await page.waitForFunction(()=>window.__city?.s?.ks?.step==='release',null,{timeout:60000});
 await page.waitForFunction(()=>window.__city.hero.h7&&window.__city.people?.length>20,null,{timeout:60000});
 const rig=await page.evaluate(()=>{const G=window.__city,g=G.hero;return {stable:g.userData.citySkinModel,people:G.people.every(n=>!n.g?.legs||n.g.userData.h7Rig===true),knees:g.h7.legs.every(l=>l.knee.name.includes('knee')),ankles:g.h7.legs.every(l=>l.ankle.name.includes('ankle')),toes:g.h7.legs.every(l=>l.toe.name.includes('toe')),fingers:g.h7.arms.map(a=>a.fingers.length),locks:g.h7.hair.locks.length,rigChildren:g.children.filter(o=>o.isSkinnedMesh).length}});
 assert.equal(rig.stable,'H7');assert.ok(rig.people&&rig.knees&&rig.ankles&&rig.toes);assert.deepEqual(rig.fingers,[4,4]);assert.equal(rig.locks,32);assert.equal(rig.rigChildren,0);
 const motion=await page.evaluate(async()=>{const {G,walk}=await import('/city3d.js?v=307'),g=G.hero;G.hero.position.set(22,0,22);G.playing=false;walk(g,true,.19);const a=g.h7.legs.map(l=>l.knee.rotation.x);walk(g,true,.53);const b=g.h7.legs.map(l=>l.knee.rotation.x);G.playing=true;return {a,b}});
 assert.notDeepEqual(motion.a,motion.b);assert.ok(motion.a.some(a=>a>0)||motion.b.some(a=>a>0));
 // Ensure the selected game model remains H7 when changing gameplay state.
 await page.evaluate(()=>{const G=window.__city;G.s.weapon='Pistol';G.s.owned=['Fists','Pistol'];G.s.ammoByWeapon.Pistol=8;G.setCameraLook(0,.18)});
 await page.waitForTimeout(1000);assert.equal(await page.evaluate(()=>window.__city.hero.userData.citySkinActive),false);
 await page.evaluate(()=>{const G=window.__city,d=G.places.home.door;G.s.weapon='Fists';G.hero.position.set(d.x,0,d.z+1);G.shop.enter('home')});await page.waitForFunction(()=>window.__city.chapterOne.homeInside()&&!window.__city.cityLandmarks?.busy,null,{timeout:60000});await page.evaluate(()=>{const G=window.__city;G.s.ks.step='done';const spot=G.h7Mirror.spot;G.hero.position.set(spot.x,0,spot.z);document.getElementById('panel').hidden=true;});
 // Completing the synthetic setup above opens the same real mission-result card as gameplay.
 await page.waitForFunction(()=>window.__city.missionResultOpen,null,{timeout:60000});await page.getByText('MISSION COMPLETE',{exact:true}).tap();
 await page.waitForFunction(()=>window.__city.action?.label==='Bathroom mirror'&&!document.getElementById('act').hidden,null,{timeout:60000});
 assert.equal(await page.evaluate(()=>{const G=window.__city,m=G.h7Mirror.spot;return G.blocked(m.x,m.z,.3)}),false);
 await page.locator('#act').tap();await page.getByRole('button',{name:'Half-up dreads',exact:true}).tap();
 assert.equal(await page.evaluate(()=>window.__city.hero.userData.h7HairStyle),'Half-up dreads');
 await page.waitForFunction(()=>window.__city.h7Mirror.preview.userData.h7HairStyle==='Half-up dreads',null,{timeout:60000});
 await page.screenshot({path:'/tmp/h7-bathroom.png'});
 await page.evaluate(()=>{const G=window.__city;G.writeSaveSlot(1)});
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'detached',timeout:90000});await page.locator('#gs [data-a=cont]').tap();
 await page.waitForFunction(()=>window.__city?.playing&&window.__city.hero.userData.h7HairStyle==='Half-up dreads',null,{timeout:60000});
 assert.ok(!requests.some(r=>/\/city-load\/|\/models\/men\//.test(r)),'recorded screenshots or imported human models fetched');
 assert.deepEqual(errors,[]);console.log('PASS H7 model without imported people, live HUD-free intro, segmented gait, mirror hair style and Continue persistence',rig,motion);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
