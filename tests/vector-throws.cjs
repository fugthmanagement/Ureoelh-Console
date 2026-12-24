// Zombie mode: ordinary zombies throw junk about every 30s, army zombies throw weak grenades, teammates' blasts spare you.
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
   for(let d=0;d<16&&!v.junk.length;d++){z.pos.set(p.pos.x+Math.cos(d*Math.PI/8)*10,p.pos.y,p.pos.z+Math.sin(d*Math.PI/8)*10);v.zombieThrows(40)}const thrown=v.junk.length,name=v.junk[0]?.name;p.hp=100;for(let i=0;i<30;i++)v.zombieThrows(.05);const hit=100-p.hp,again=v.junk.length;
   p.hp=100;p.armor=0;v.equipmentBlast(p.pos.clone(),10,mate,'frag');const mateHp=p.hp;v.equipmentBlast(p.pos.clone(),10,z,'frag');return {thrown,name,hit,again,mateHp,armyHp:p.hp,alive:p.alive&&!p.downed}});
  console.log(r);assert.equal(r.thrown,1);assert.equal(r.again,0);assert.equal(r.mateHp,100);assert.ok(r.armyHp<100&&r.alive,'army grenade hurts but does not one-shot');assert.deepEqual(errors,[]);
  console.log('PASS throws');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
