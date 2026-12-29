// Capture actual rendered Maverick City play scenes using the packaged city, hero,
// patrol actors, and GLB models. The separate browser context never uses a real save.
// Run with CHROMIUM_PATH=/path/to/chromium node tools/capture-maverick-loading.cjs
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{serve}=require('../tests/vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{let v=0x6a19f28d;Math.random=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296)});
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__city?.fitCityProp&&window.__city?.police,null,{timeout:45000});
 await page.waitForFunction(()=>window.__city.buildings.filter(b=>b.mesh).length>=100,null,{timeout:90000});
 // Make the regular game initialize its current actors and model library, then pause the simulation.
 await page.waitForSelector('#loading',{state:'detached',timeout:45000});
 await page.locator('#gs [data-a=new]').click();
 await page.evaluate(()=>window.__city.endCine());
 await page.waitForFunction(()=>window.__city.police.roster?.length>=30);
 const shots=await page.evaluate(async()=>{
  let G=window.__city;G.endCine();G.playing=false;G.paused=true;
  const src=document.querySelector('script[src^="city3d.js"]').src,{person,walk}=await import(src),T=await import('/vendor/three.module.js');
  const allPeople=new Set([...(G.people||[]).map(n=>n.g),...G.police.roster.map(o=>o.g)]);for(const g of allPeople)if(g!==G.hero)g.visible=false;
  for(const c of [...(G.cars||[]),...(G.trafficPolice||[])])c.g.visible=false;
  const hero=G.hero,officers=G.police.roster.slice(0,3).map(o=>o.g),local=person('#d78434');
  const cruiser=await G.fitCityProp('cars/police-car',G.scene,{size:[2.3,1.75,4.7]});
  const getaway=await G.fitCityProp('cars/sports-car',G.scene,{size:[2.15,1.45,4.4]});
  const dog=await G.fitCityProp('animals/guardian-dog-lite',G.scene,{size:[.62,1.06,1.65]});
  // The actual model plus practical red/blue lighting, like the cruiser lightbar in play.
  const red=new T.PointLight('#ff2e37',18,9,1.5),blue=new T.PointLight('#2c73ff',19,9,1.5);
  const lightbar=new T.Group();const redBulb=new T.Mesh(new T.BoxGeometry(.38,.12,.18),new T.MeshBasicMaterial({color:'#ff2525'})),blueBulb=new T.Mesh(new T.BoxGeometry(.38,.12,.18),new T.MeshBasicMaterial({color:'#259aff'}));redBulb.position.x=-.24;blueBulb.position.x=.24;lightbar.add(redBulb,blueBulb);cruiser.add(lightbar);lightbar.position.set(0,1.8,0);cruiser.add(red,blue);red.position.set(-.4,2.0,0);blue.position.set(.4,2.0,0);
  const models=[hero,...officers,local,cruiser,getaway,dog];
  const pose=(g,x,z,ry,run=0)=>{g.visible=true;g.position.set(x,0,z);g.rotation.set(0,ry,0);if(g.arms&&g.legs){for(const limb of [...g.arms,...g.legs])limb.rotation.set(0,0,0);walk(g,run!==0,run);if(run){g.rotation.x=.18;const phase=Math.sin(run*9)>=0?1:-1;g.position.y=.11;g.legs[0].rotation.x=.95*phase;g.legs[1].rotation.x=-.79*phase;g.arms[0].rotation.x=-1.04*phase;g.arms[1].rotation.x=.84*phase;}}};
  const style=({night=false,dusk=false}={})=>{const sky=night?'#10182f':dusk?'#c88769':'#91b8d6';G.scene.background.set(sky);G.scene.fog.color.set(sky);G.scene.fog.far=160;G.hemi.color.set(night?'#b9cdfc':'#d6e8ff');G.hemi.groundColor.set('#778076');G.hemi.intensity=night?1.55:2.1;G.sun.color.set(night?'#7a9eff':dusk?'#ffd29b':'#fff3d7');G.sun.intensity=night?.8:2.7;G.sun.position.set(-90,78,40);red.intensity=night?28:12;blue.intensity=night?32:12;G.renderer.toneMappingExposure=night?1.15:1.1};
  const render=(at,look,setting)=>{style(setting);G.camera.position.set(...at);G.camera.lookAt(...look);G.camera.fov=45;G.camera.updateProjectionMatrix();for(const c of G.scene.children){if(Number.isFinite(c.cx)&&Number.isFinite(c.cz)){c.visible=Math.hypot(c.cx-at[0],c.cz-at[2])<110;if(c.visible)for(const prop of c.children){if(!prop.userData.cityMesh)continue;const d=Math.hypot(prop.position.x-at[0],prop.position.z-at[2]);prop.visible=d<130;if(prop.userData.cityLod){prop.userData.cityLod.near.visible=d<=prop.userData.cityLod.distance;prop.userData.cityLod.far.visible=d>prop.userData.cityLod.distance}}}}G.renderer.render(G.scene,G.camera);return G.renderer.domElement.toDataURL('image/jpeg',.91).slice(23)};
  const reset=()=>{for(const g of models)g.visible=false};
  const results=[];
  // Foot pursuit in the actual downtown street with a patrol cruiser behind.
  reset();pose(hero,22.6,20.6,-.4,.19);pose(officers[0],24,17.5,-.5,.49);pose(officers[1],19.8,16.3,.1,.17);pose(cruiser,26,11,.05);results.push(render([19.8,1.7,26.7],[22.7,1.22,18.4],{dusk:true}));
  // An in-engine staged sparring / arrest confrontation under the street lights.
  reset();pose(hero,-66,21.1,.9);pose(officers[0],-64.9,21.9,-2.05);pose(officers[1],-62.6,22.8,-1.9);pose(cruiser,-62,16,.25);
  hero.arms[0].rotation.x=-1.6;hero.arms[1].rotation.x=-.75;hero.arms[0].rotation.z=-.19;hero.legs[0].rotation.x=.2;officers[0].arms[0].rotation.x=-1.8;officers[0].arms[1].rotation.x=-1.45;officers[0].rotation.z=.19;officers[1].arms[0].rotation.x=-1.2;
  results.push(render([-68.5,1.8,26.5],[-65,1.36,21.8],{night:true}));
  // Car escape framed from street level, with the hero visible by the getaway vehicle.
  reset();pose(hero,109,22.5,.3,.4);pose(getaway,106.3,20.1,-.4);pose(cruiser,110.7,13.3,.04);pose(officers[0],110.9,16.9,.2,.31);pose(officers[1],113.3,18.3,-.5,.56);results.push(render([102.7,2.0,28.8],[109.7,1.2,20],{}));
  // Comic scene: the city's existing guardian dog chases a panicked, fully-clothed local.
  reset();pose(hero,-109.8,65.2,.9);pose(local,-107.5,66.8,.65,.2);local.arms[0].rotation.x=local.arms[1].rotation.x=-2.36;pose(dog,-109.1,66.2,.8);hero.arms[1].rotation.x=-1.9;
  pose(officers[0],-111.5,62.8,.8);officers[0].arms[0].rotation.x=-1.2;results.push(render([-104.9,1.8,71.5],[-108.5,1.14,65.7],{}));
  return results;
 });
 if(shots.length!==4)throw Error('Missing screenshots');for(const [i,base64] of shots.entries()){const image=Buffer.from(base64,'base64');if(image.length<10000)throw Error('Empty frame '+(i+1));fs.writeFileSync(path.join(__dirname,'../public/city-load',String(i+1)+'.jpg'),image)}
 console.log('Captured',shots.length,'actual 1600×900 render frames; page errors:',errors);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
