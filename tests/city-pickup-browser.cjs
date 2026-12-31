// Integration of a real spawned mission companion and persistent patrols in the game.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await p.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__city?.side&&window.__city?.dispatch);
const result=await p.evaluate(async()=>{const G=window.__city,{spawnCar,enter,leave,cops}=await import('/city-cars.js?v=319');G.playing=true;G.cine=null;G.hero.position.set(22,0,22);G.s.side=[];G.s.sideTrack=null;const tick=()=>G.hooks.forEach(f=>f(.03,0));tick();
function mission(id){const h={id,type:'lick',from:'Test contact '+id,title:'Pickup',left:420,pay:10,status:'on',stage:'pickup',meet:{x:22,z:22},x:22,z:22,target:{x:66,z:22}};G.s.side.push(h);G.s.sideTrack=id;return h}
const h=mission('foot');tick();const foot=G.sideAction?.label;G.sideAction?.run();const footStage=h.stage;G.side.drop(h);
const c=spawnCar(0,'#ccc',22,22);c.mine=true;enter(c);const j=mission('car');tick();const vehicle=G.sideAction?.label;G.sideAction?.run();const carStage=j.stage;G.side.drop(j);leave(true);
return {foot,footStage,vehicle,carStage,patrols:cops.filter(c=>c.init&&c.g.visible).length,wanted:G.wanted}});
console.log('pickup and patrol',result,errors);assert.match(result.foot,/Link up/);assert.equal(result.footStage,'go');assert.match(result.vehicle,/Link up/);assert.equal(result.carStage,'go');assert.equal(result.patrols,9);assert.equal(errors.length,0);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1})
