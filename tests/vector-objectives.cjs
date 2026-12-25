// Search & Destroy: three sites, one bomb, plant/drop/defuse and both sides move with a plan.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,server.address().port,'Search & Destroy');
  await page.waitForTimeout(1500);
  const step=code=>page.evaluate(code);
  const a=await step(()=>{const v=__vs;for(let i=0;i<200;i++){v.p.hp=1e9;(v.snd.skip(),v.update(.05))}const s=v.snd,team=[0,1].map(t=>[...v.bots,v.p].filter(b=>b.team===t).length);return {sites:s.sites.map(q=>q.id),carrier:s.bomb.carrier===v.p,team}});
  console.log(a);assert.deepEqual(a.sites,['A','B','C']);assert.ok(a.carrier,'player starts with the bomb');
  await page.screenshot({path:'/tmp/claude-0/snd.png'});
  await step(()=>{__vs.snd.reset();__vs.update(.05)});await page.waitForTimeout(3600);assert.ok(await page.isVisible('#objectiveCut'),'site flyover');await page.screenshot({path:'/tmp/claude-0/cine.png'});await page.click('#objectiveCut button');
  const b=await step(()=>{const v=__vs,s=v.snd,A=s.sites[0];v.p.hp=1e9;v.p.pos.copy(A.pos);(v.snd.skip(),v.update(.05));document.getElementById('sndButton').click();for(let i=0;i<80&&!s.bomb.planted;i++){v.p.hp=1e9;v.p.pos.copy(A.pos);(v.snd.skip(),v.update(.05))}return {planted:s.bomb.planted,site:s.bomb.site?.id}});
  console.log(b);assert.ok(b.planted);assert.equal(b.site,'A');
  const c=await step(()=>{const v=__vs,s=v.snd;for(const q of v.bots)if(q.team===1){q.alive=true;q.hp=0;q.alive=false}for(let i=0;i<20;i++){v.p.hp=1e9;(v.snd.skip(),v.update(.05))}return {done:s.bomb.done,hud:document.getElementById('sndHud')?.textContent}});
  console.log(c);assert.ok(c.done,'round ends');
  await page.waitForTimeout(12000);
  const d=await step(()=>{const v=__vs;for(let i=0;i<400;i++){v.p.hp=1e9;(v.snd.skip(),v.update(.05))}const s=v.snd;return {round:document.getElementById('sndHud')?.textContent,planted:s.bomb.planted,carrier:s.bomb.carrier?.team,done:s.bomb.done}});
  console.log(d);assert.ok(/DEFEND|ATTACK/.test(d.round));
  const two=await open(browser,server.address().port,'Capture Territory');await two.page.waitForTimeout(800);
  const e=await two.page.evaluate(()=>{const v=__vs;for(let i=0;i<1800;i++){v.p.hp=1e9;(v.snd.skip(),v.update(.05))}return {score:v.snd.score.map(Math.floor),hud:document.getElementById('capHud')?.textContent}});
  console.log(e);assert.ok(e.hud.includes('A')&&e.score[0]+e.score[1]>0,'flags are taken and score');
  await two.page.screenshot({path:'/tmp/claude-0/cap.png'});errors.push(...two.errors);
  assert.deepEqual(errors,[]);console.log('PASS objectives');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
