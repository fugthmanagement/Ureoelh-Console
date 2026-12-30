const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve();let browser;try{
browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__city?.reactions&&window.__city?.hustle&&document.querySelector('#cityViewToggle'));
const r=await page.evaluate(()=>{const G=window.__city;G.playing=true;G.s.weapon='Pistol';G.firstPerson=true;G.aiming=false;G.hero.position.set(22,0,22);G.hooks.forEach(f=>f(.1,1));
const n=G.people.find(n=>n.g?.parent===G.scene&&!n.cop&&!n.crew&&!n.vehicle&&!n.down&&!n.angry);
if(!n)return {error:'no civilian'};
for(const o of G.people)if(o!==n&&o.g)o.g.visible=false;
n.g.visible=true;n.g.position.set(22,0,27);n.squat=false;n.activityOverride=null;n.encounterId=null;n.calling=false;n.record={id:'review-fixture',name:'Review resident',traits:{social:.9}};
G.camera.position.set(22,1.62,22);G.camera.lookAt(22,1.62,27);G.camera.updateMatrixWorld(true);
const photo=G.reactions.capturePhoto(),repeated=G.reactions.capturePhoto();
const rig=G.camera.getObjectByName('Maverick first-person arms and weapon'),hand=rig.getObjectByName('Maverick first-person right grip'),prop=rig.children.find(c=>c.userData.fictionalGrip);
return {photo,repeated,aligned:prop&&hand.position.distanceTo(prop.position)<.001,visible:rig.visible};
});
console.log(r,errors);assert.equal(r.photo?.attitude,'pose');assert.equal(r.repeated?.attitude,'object');assert.ok(r.aligned&&r.visible);assert.equal(errors.length,0);
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
