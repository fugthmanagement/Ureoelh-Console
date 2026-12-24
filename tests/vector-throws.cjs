// Zombie mode: ordinary zombies throw junk about every 30s, never grenades; trip mines work, teammates' blasts spare you.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,server.address().port,'Zombie Survival');
  const r=await page.evaluate(()=>{const v=__vs,p=v.p;for(let i=0;i<120;i++){p.hp=100;v.update(.05)}
   v.walls.length=0;const z=v.bots.find(b=>b.isZombie),mate=v.bots.find(b=>b.team===0);z.army=false;z.emerge=0;
   for(const b of v.bots)if(b.isZombie&&b!==z)b.emerge=99;// the spawn is random: try directions until the zombie can see the player
   for(let d=0;d<16&&!v.junk.length;d++){z.pos.set(p.pos.x+Math.cos(d*Math.PI/8)*10,p.pos.y,p.pos.z+Math.sin(d*Math.PI/8)*10);v.zombieThrows(40)}for(let i=0;i<20;i++)v.zombieThrows(.05);const thrown=v.junk.length,lost=z.g.userData.arms.filter(a=>!a.visible).length;p.hp=100;for(let i=0;i<30;i++)v.zombieThrows(.05);const hit=100-p.hp,again=v.junk.length;
   const nades=(()=>{z.lethalAmmo=1;z.army=true;v.zombieThrows(40);for(let i=0;i<20;i++)v.zombieThrows(.05);return v.projectiles?.length||0})();
   v.placeTrip(p);const mate2=v.bots.find(b=>b.team===0);z.pos.copy(p.pos);z.hp=65;z.alive=true;z.emerge=0;p.guardUntil=0;for(let i=0;i<30;i++){z.pos.copy(p.pos);v.updateTrips(.05)}const mine=!z.alive;
   const tough=mate.maxHp;p.hp=100;p.armor=0;v.equipmentBlast(p.pos.clone(),10,mate,'frag');const mateHp=p.hp;return {thrown,lost,hit,again,mine,tough,mateHp}});
  console.log(r);assert.equal(r.thrown,1);assert.ok(r.lost>=1,'it lost the arm it threw');assert.equal(r.again,0);assert.ok(r.mine,'trip mine kills');assert.equal(r.tough,320);assert.equal(r.mateHp,100);assert.deepEqual(errors,[]);
  console.log('PASS throws');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
