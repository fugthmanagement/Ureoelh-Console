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
  await page.evaluate(()=>{const v=__vs;v.p.hp=1e9;const g=v.mountain.goal;v.p.pos.set(g.x,g.y,g.z);for(const b of v.bots)if(b.team===0){b.pos.copy(v.p.pos);b.g.position.copy(b.pos)}v.update(.05)});
  await page.waitForTimeout(1500);assert.ok(await page.isVisible('#cutscene'),'camp cutscene');
  await page.click('#cutscene button');await page.waitForTimeout(500);
  const play=()=>page.evaluate(()=>{const v=__vs;for(let i=0;i<200;i++){v.p.hp=1e9;v.update(.05)}return {round:v.mountain.round,x:v.p.pos.x,dogs:v.bots.filter(b=>b.dogLike&&b.alive).length,zombies:v.bots.filter(b=>b.isZombie&&b.alive).length,squad:v.bots.filter(b=>b.team===0).length}});
  const goal=async()=>{await page.evaluate(()=>{const v=__vs,g=v.mountain.goal;v.p.hp=1e9;v.p.downed=false;v.p.pos.set(g.x,g.y,g.z);for(const b of v.bots)if(b.team===0){b.pos.copy(v.p.pos);b.g.position.copy(b.pos)}v.update(.05)});await page.waitForTimeout(600);await page.click('#cutscene button');await page.waitForTimeout(600)};
  const r2=await play();console.log('round2',r2);assert.equal(r2.round,2);assert.ok(r2.zombies>0&&r2.dogs>0,'dogs in round 2');
  await page.screenshot({path:'/tmp/claude-0/mt-r2.png'});
  const sq=await page.evaluate(()=>{const v=__vs;for(let i=0;i<240;i++){v.p.hp=1e9;v.update(.05)}const a=v.bots.filter(b=>b.team===0&&b.alive);const near=a.map(b=>b.pos.distanceTo(v.p.pos)|0);v.p.pos.x+=60;for(let i=0;i<20;i++){v.p.hp=1e9;v.update(.05)}return {near,blur:document.getElementById('squadBlur')?.textContent||'',cut:!!v.mountain.cut}});console.log('squad',sq);assert.ok(sq.cut,'left behind fails the mission');
  await page.click('#cutscene button');await page.waitForTimeout(500);
  const back=await page.evaluate(()=>({round:__vs.mountain.round,stage:__vs.stage,x:__vs.p.pos.x|0,squad:__vs.bots.filter(b=>b.team===0&&b.alive).length}));console.log('checkpoint',back);assert.equal(back.round,2);assert.ok(back.x<-80);
  const LAST=+require('fs').readFileSync(__dirname+'/../public/vector-mountain.js','utf8').match(/const LAST=(\d)/)[1];
  await goal();
  for(let n=3;n<=Math.min(LAST,4);n++){
   const seen=await page.evaluate(()=>{const v=__vs,kinds=new Set(),intros=[];let lost=0;for(let i=0;i<1400;i++){const skip=document.querySelector('#cutscene button');if(v.mountain.cut){const t=document.getElementById('cutscene').textContent;intros.push(t.slice(0,30));const hp=v.p.hp;v.update(.05);if(v.p.hp<hp)lost++;skip.click();continue}v.p.hp=1e9;v.p.downed=false;for(const b of v.bots)if(b.team===0){b.hp=1e9;if(b.pos.distanceTo(v.p.pos)>15)b.pos.copy(v.p.pos)}v.update(.05);for(const z of v.bots)if(z.isZombie&&z.alive&&z.kind)kinds.add(z.kind);if(i%160===159)for(const z of v.bots)if(z.kind==='giant'&&z.alive){z.alive=false}}return {round:v.mountain.round,kinds:[...kinds],intros,lost}});
   console.log('round',n,seen);assert.equal(seen.round,n);assert.ok(seen.kinds.includes('giant'));assert.ok(n<4||seen.kinds.includes('wolf'));assert.equal(seen.lost,0);
   await page.screenshot({path:`/tmp/claude-0/mt-r${n}.png`});
   await page.evaluate(()=>{for(const z of __vs.bots)if(z.kind==='wolf')z.alive=false});
   await goal();}
  if(LAST===5){
   const h=await page.evaluate(()=>{const v=__vs,g=v.mountain.goal,skip=()=>{while(v.mountain.cut)document.querySelector('#cutscene button').click()};skip();v.p.hp=1e9;v.p.pos.set(g.x,g.y,g.z);for(const b of v.bots)if(b.team===0){b.pos.copy(v.p.pos);b.g.position.copy(b.pos)}v.update(.05);skip();
     const w=v.mountain.house.windows[0];v.p.pos.set(w.x,v.p.pos.y,w.z+1);v.update(.05);skip();const button=document.getElementById('boardButton');button?.click();
     for(let i=0;i<200;i++){skip();v.p.hp=1e9;v.p.downed=false;for(const b of v.bots)if(b.team===0){b.hp=1e9;if(b.pos.distanceTo(v.p.pos)>15)b.pos.copy(v.p.pos)}v.update(.05)}
     return {round:v.mountain.round,holding:!!v.mountain.hold,boarded:!!button,windowHp:w.hp}});
   console.log('summit',h);assert.ok(h.holding&&h.boarded);
   await page.waitForTimeout(500);await page.screenshot({path:'/tmp/claude-0/mt-r5.png'});
   await page.evaluate(()=>{const v=__vs;v.mountain.hold.t=.01;v.p.hp=1e9;v.update(.05)});await page.waitForTimeout(600);await page.click('#cutscene button');await page.waitForTimeout(600);
  }
  const end=await page.evaluate(()=>({stage:__vs.stage,text:document.getElementById('result')?.textContent}));console.log(end);
  assert.equal(end.stage,'result');assert.deepEqual(errors,[]);console.log('PASS mountain round 1');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
