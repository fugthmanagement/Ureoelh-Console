// Capture original, HUD-free frames from an actual local Maverick City game.
// Uses a disposable browser profile and controlled camera/position only.
const {chromium}=require('playwright'),{serve}=require('./vector-browser.cjs'),fs=require('node:fs'),path=require('node:path');
const out=path.join(__dirname,'../public/city-load/original');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'});page.on('pageerror',e=>console.error('pageerror',e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'detached',timeout:180000});await page.locator('#gs [data-a=new]').click({timeout:180000});await page.waitForFunction(()=>window.__city?.cine&&window.__city?.renderBudget,null,{timeout:180000});await page.evaluate(()=>{const G=__city;G.endCine();G.freshGame=false;G.s.ks={step:'done',got:[],seen:[]};G.s.chapter=2;G.s.settings.pauseOnFocus=false;G.s.settings.shadows=false;G.s.settings.quality='High';G.s.clock=800;G.setRenderQuality(1);G.hero.visible=true});
 const specs=[
 {id:'downtown',at:[22,22],cam:[-7,17,11],look:[34,1,-35],day:800},
 {id:'home-facade',place:'home',cam:[-15,5.8,24],look:[0,6,0],day:800},
 {id:'home-lobby',room:'home',cam:[.2,1.85,9.1],look:[-3,.9,4.8],day:800},
 {id:'family-room',room:'home',unit:true,cam:[0,2.2,-.9],look:[2,1.2,-5.5],day:800},
 {id:'county-desk',room:'prison',cam:[-1,2.3,4],look:[-2,1.4,-1],day:800},
 {id:'community-court',place:'court',cam:[15,6,19],look:[-4,1,0],day:800},
 {id:'eastside-avenue',at:[220,-110],cam:[14,6,16],look:[0,1,-40],day:800},
 {id:'coast',at:[20,155],cam:[-8,9,-14],look:[0,-.4,42],day:800},
 {id:'verdant-hills',at:[-1050,-110],cam:[-25,13,23],look:[-75,2,-62],day:800},
 {id:'reedmere-wetlands',at:[-1450,66],cam:[-18,6,-5],look:[42,0,26],day:800},
 {id:'ashen-pass',at:[-374,-1420],cam:[-30,18,30],look:[40,2,-70],day:800},
 {id:'airport-terminal',place:'airport',cam:[25,10,34],look:[-5,3,0],day:800},
 {id:'airport-apron',at:[242,-565],cam:[14,20,-10],look:[0,2,-65],day:800},
 {id:'downtown-dusk',at:[-22,22],cam:[15,7,-12],look:[-40,1,32],day:1200},
 {id:'lake-aster',at:[-1060,-110],cam:[20,16,-16],look:[-70,-1,-200],day:800}
 ];
 for(const spec of specs){try{
   const info=await page.evaluate(spec=>{const G=__city;G.endCine();if(G.storyCinematic?.active)G.storyCinematic.skip();if(G.chapterOneCinematic?.active)G.chapterOne.skip();G.hero.visible=true;G.s.clock=spec.day;G.setRenderQuality(1);
    let origin,anchor,room=null;
    if(spec.room){room=G.cityLandmarks.load(spec.room);origin={x:room.x,z:room.z,y:room.y||0};anchor=spec.unit?G.homeApartment.point(0,1):spec.room==='home'?G.homeApartment.lobby():G.cityLandmarks.pointIn(room,0,2)}
    else if(spec.place){const p=G.places[spec.place];origin={x:p.x,z:p.z,y:0};anchor=p.door||origin}
    else{origin={x:spec.at[0],z:spec.at[1],y:G.landHeight(spec.at[0],spec.at[1])||0};anchor=origin}
    const y=anchor.y??(room?room.y||0:G.landHeight(anchor.x,anchor.z)||0);G.hero.position.set(anchor.x,y,anchor.z);G.resetMovement();
    const cp=[origin.x+spec.cam[0],origin.y+spec.cam[1],origin.z+spec.cam[2]],lp=[origin.x+spec.look[0],origin.y+spec.look[1],origin.z+spec.look[2]];
    window.captureFrame=0;G.view=()=>{G.camera.position.set(...cp);G.camera.lookAt(...lp);window.captureFrame++};G.s.settings.shadows=false;return {anchor:[anchor.x,y,anchor.z],cp,lp,room:!!room}
   },spec);
   await page.waitForFunction(()=>window.captureFrame>=3,null,{timeout:180000});const image=await page.evaluate(()=>{const G=__city;G.renderer.setPixelRatio(1);G.renderer.render(G.scene,G.camera);return G.renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1]});const file=path.join(out,spec.id+'.jpg');fs.writeFileSync(file,Buffer.from(image,'base64'));console.log('CAPTURE',spec.id,fs.statSync(file).size,JSON.stringify(info));
 }catch(e){console.error('CAPTURE_FAILED',spec.id,e.message)}}
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
