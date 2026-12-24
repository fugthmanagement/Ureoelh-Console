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
  // weapon stations: four on the map, buying one takes the coins
  const buy=await page.evaluate(()=>{const v=__vs,s=v.stations[0];v.p.pos.set(s.pos.x,0,s.pos.z);v.coins=500;v.update(.05);const b=document.getElementById('zombieBuy');const shown=!!b&&!b.hidden;b.click();return {n:v.stations.length,shown,paid:500-v.coins,cost:s.cost}});
  console.log(buy);assert.equal(buy.n,4);assert.ok(buy.shown);assert.equal(buy.paid,buy.cost);
  await page.evaluate(()=>{const c=document.getElementById('lootClose');if(c)c.click()});
  // clear every wave: a shop must open after each round and round 5 must end the match
  const seen=[];
  for(let r=1;r<=5;r++){
   const x=await page.evaluate(()=>{const shop=()=>{const e=document.getElementById('zombieShop');return !!e&&!e.hidden};let i=0;const waves=[];
    while(!shop()&&__vs.stage==='match'&&i<6000){__vs.p.hp=100;for(const b of __vs.bots)if(b.isZombie)b.alive=false;__vs.update(.05);i++}
    return {shop:shop(),stage:__vs.stage,i,line:document.getElementById('zombieShop')?.textContent.slice(0,60)}});
   seen.push(x);console.log('round',r,x.shop,x.stage,x.i);
   if(x.shop)await page.click('#zombieNext');else break;
  }
  await page.waitForTimeout(500);
  const end=await page.evaluate(()=>{for(let i=0;i<200;i++)__vs.update(.05);return {stage:__vs.stage,alive:__vs.bots.filter(b=>b.isZombie&&b.alive).length,title:document.body.innerText.slice(0,200)}});
  console.log(end);assert.deepEqual(errors,[]);assert.ok(seen.filter(x=>x.shop).length>=4,'shop opens between rounds');assert.equal(end.stage,'result','round 5 ends the match');
  console.log('PASS zombie wave');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
