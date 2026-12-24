// Zombie Survival: the first wave spawns, zombies move in, and the game keeps running.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,server.address().port,'Zombie Survival');
  const a=await page.evaluate(()=>{__vs.p.hp=1e9;for(let i=0;i<200;i++)__vs.update(.05);return {stage:__vs.stage,alive:__vs.bots.filter(b=>b.alive&&b.team===1).length}});
  console.log(a);assert.equal(a.stage,'match');assert.ok(a.alive>0,'zombies spawned');assert.deepEqual(errors,[]);
  console.log('PASS zombie wave');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
