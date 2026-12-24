// Gray Mountain: crash cutscene, 5 survivors, endless climb, camp 1 ends round 1.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/vector3d.html?debug=1');await page.waitForTimeout(2500);
  await page.evaluate(()=>{document.getElementById('vsRewards')?.remove();const m=document.getElementById('mode');m.value='Zombie Survival';m.dispatchEvent(new Event('change'));document.getElementById('map').value='Gray Mountain';document.getElementById('deploy').click()});
  await page.waitForTimeout(5000);await page.screenshot({path:'/tmp/claude-0/mt-cut.png'});
  assert.ok(await page.isVisible('#cutscene'),'cutscene plays');
  await page.click('#cutscene button');
  const a=await page.evaluate(()=>{const v=__vs;v.p.hp=1e9;for(let i=0;i<300;i++){v.p.hp=1e9;v.update(.05)}return {allies:v.bots.filter(b=>b.team===0).length,zombies:v.bots.filter(b=>b.isZombie&&b.alive).length,y:v.p.pos.y,stage:v.stage}});
  console.log(a);assert.equal(a.allies,4);assert.ok(a.zombies>0);assert.ok(a.y>0,'standing on the slope');
  await page.waitForTimeout(800);await page.screenshot({path:'/tmp/claude-0/mt-play.png'});
  await page.evaluate(()=>{const v=__vs;v.p.hp=1e9;const g=v.mountain.goal;v.p.pos.set(g.x,g.y,g.z);v.update(.05)});
  await page.waitForTimeout(1500);assert.ok(await page.isVisible('#cutscene'),'camp cutscene');
  await page.click('#cutscene button');await page.waitForTimeout(500);
  const play=()=>page.evaluate(()=>{const v=__vs;for(let i=0;i<200;i++){v.p.hp=1e9;v.update(.05)}return {round:v.mountain.round,x:v.p.pos.x,dogs:v.bots.filter(b=>b.dogLike&&b.alive).length,zombies:v.bots.filter(b=>b.isZombie&&b.alive).length,squad:v.bots.filter(b=>b.team===0).length}});
  const goal=async()=>{await page.evaluate(()=>{const v=__vs,g=v.mountain.goal;v.p.hp=1e9;v.p.downed=false;v.p.pos.set(g.x,g.y,g.z);v.update(.05)});await page.waitForTimeout(600);await page.click('#cutscene button');await page.waitForTimeout(600)};
  const r2=await play();console.log('round2',r2);assert.equal(r2.round,2);assert.ok(r2.zombies>0&&r2.dogs>0,'dogs in round 2');
  await page.screenshot({path:'/tmp/claude-0/mt-r2.png'});
  await goal();
  const end=await page.evaluate(()=>({stage:__vs.stage,text:document.getElementById('result')?.textContent}));console.log(end);
  assert.equal(end.stage,'result');assert.deepEqual(errors,[]);console.log('PASS mountain round 1');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
