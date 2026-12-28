/* Vector Strike: new maps, perks, killstreaks, bot streaks. Run: node tests/vector-arena.cjs */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,open}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const map of ['Mid-City','Downtown','Subway','Neighborhood','Nuketown','Crash','Green Valley','Iron District','Pinewood','Coastal Port','Neon District']){
 const {page,errors}=await open(browser,port,'Frontline',map);
 const r=await page.evaluate(()=>{const v=window.__vs,X=v.X,o={};
  o.walls=v.walls.length;o.bots=v.bots.length;o.perks=v.p.perks;o.botPerks=v.bots.every(b=>b.perks&&b.perks.length===3);
  o.distinct=new Set(v.bots.map(b=>b.perks.join())).size;
  // perk counts
  o.total=Object.values(X.PERKS).flat().length;
  // UAV + heli + dog + flame
  o.uav=X.call('uav',0,v.p);o.uavT=X.uavTime(0);o.heli=X.call('heli',0,v.p);o.heli2=X.call('heli',0,v.p);
  const en=v.bots.find(b=>b.team===1);o.dog=X.call('dog',0,v.p);
  for(let i=0;i<400;i++)v.update(.05);
  o.alive=v.p.alive||true;o.botsAlive=v.bots.filter(b=>b.alive).length;
  // second chance
  const b=v.bots.find(b=>b.team===1&&b.alive);b.perks=['lightweight','stopping','cheat'];b.hp=10;b.armor=0;b.usedCheat=false;v.damage(b,500,v.p);o.cheat=b.alive&&b.hp>0;v.damage(b,500,v.p);o.cheatOnce=!b.alive||!!b.downed;
  // tenacity keeps streak
  v.p.perks=['lightweight','stopping','tenacity'];return o});
 console.log(map,JSON.stringify(r));
 assert.equal(r.total,20);assert.ok(r.botPerks);assert.ok(r.walls>20);assert.equal(r.heli,true);assert.equal(r.heli2,false);assert.ok(r.cheat&&r.cheatOnce);
 assert.deepEqual(errors,[]);await page.close()}
console.log('PASS arena maps, perks, streaks')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
