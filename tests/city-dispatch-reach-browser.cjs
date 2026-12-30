// Incidents far from any patrol, across districts and off the road, must be reached.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
const SPOTS=[[0,0],[-132,44],[240,30],[-330,-330],[320,-420],[-44,-300],[88,100],[-470,110],[198,-110],[-240,-200],[30,-420],[330,132]];
(async()=>{const server=await serve();let browser;try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__city?.dispatch&&window.__city?.police&&window.__city?.court);
const rows=await page.evaluate(async spots=>{const G=window.__city;G.playing=true;const rows=[];let t=0;const tick=()=>{t+=.1;G.hooks.forEach(f=>f(.1,t))};
for(const [x0,z0] of spots){let x=x0,z=z0;for(let r=0;r<40&&(G.blocked(x,z,.6)||G.isWater?.(x,z));r++){x=x0+Math.cos(r)*r;z=z0+Math.sin(r)*r}
G.s.card={};G.s.hp=100;G.endCine?.();document.getElementById('panel').hidden=true;G.handsUp=false;G.wanted=0;G.zone=null;G.hero.position.set(x,0,z);tick();
const m=G.dispatch.reportPlayer('Passenger gunfire reported',{x,z},'test');let arrived=false,secs=0;
for(let i=0;i<2400&&m;i++){G.hero.position.set(x,0,z);G.s.hp=100;tick();secs=i/10;if(m.history.some(h=>h.state==='arrived')){arrived=true;break}if(['resolved','expired','cancelled'].includes(m.state))break}
rows.push({x:Math.round(x),z:Math.round(z),arrived,secs,state:m?.state,outcome:m?.outcome||''});G.dispatch.resolvePlayerSearch('test');}
return rows},SPOTS);
console.table(rows);console.log('reached',rows.filter(r=>r.arrived).length+'/'+rows.length,errors);assert.equal(errors.length,0);assert.ok(rows.every(r=>r.arrived),'every incident must be reached');
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
