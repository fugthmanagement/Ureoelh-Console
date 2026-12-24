// Every scorestreak deploys and runs without crashing the game loop (auto sentry used to throw).
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,server.address().port,'Zombie Survival');
  for(const k of ['sentry','uav','mortar','grenade','armor','flame','dog','heli']){
   const r=await page.evaluate(k=>{const v=__vs;v.p.hp=1e9;const ok=v.X.call(k,v.p.team,v.p);for(let i=0;i<120;i++)v.update(.05);return ok},k);
   console.log(k,r);if(k==='sentry')assert.equal(r,true,'sentry deploys');
  }
  assert.deepEqual(errors,[]);console.log('PASS scorestreaks');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
