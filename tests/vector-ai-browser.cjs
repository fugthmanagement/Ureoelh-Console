/* Focused real-game regressions: NPC decisions, movement and nav budget in two modes. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const mode of ['Frontline','Capture Territory']){
   const {page,errors}=await open(browser,server.address().port,mode,'Mid-City');
   if(await page.locator('#objectiveCut button').isVisible())await page.locator('#objectiveCut button').click();
   const info=await page.evaluate(()=>{
    const v=window.__vs,actors=v.bots.filter(b=>!b.remote),starts=actors.map(b=>({x:b.pos.x,z:b.pos.z})),states=new Set();
    let decisions=0,maxPaths=0;
    for(let i=0;i<65;i++){
     v.update(.05);
     for(const b of actors)states.add(b.state);
     const d=v.AI.diagnostics();decisions+=d.thoughts;maxPaths=Math.max(maxPaths,d.paths);
    }
    return {stage:v.stage,states:[...states],moved:actors.filter((b,i)=>Math.hypot(b.pos.x-starts[i].x,b.pos.z-starts[i].z)>.5).length,count:actors.length,decisions,maxPaths};
   });
   assert.equal(info.stage,'match');assert.ok(info.moved>=Math.max(1,info.count*.5));assert.ok(info.decisions>0);
   assert.ok(info.maxPaths<=3,'path search must remain bounded per tick');assert.deepEqual(errors,[]);
   console.log('PASS real NPC decision scheduler and movement',mode,JSON.stringify(info));await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
