// Frag: kills outright up close, wounds and then bleeds farther out.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,server.address().port);
  const r=await page.evaluate(()=>{const v=__vs,foes=v.bots.filter(b=>b.team===1&&b.alive),[a,b]=foes;v.walls.length=0;
   for(const f of foes){f.pos.set(200,0,200)}const o=v.p.pos.clone();a.pos.set(o.x+1,o.y,o.z);b.pos.set(o.x+7,o.y,o.z);v.p.pos.set(300,0,300);for(const f of [a,b]){f.hp=100;f.armor=0;f.perks=[]}
   v.equipmentBlast(o,10,v.p,'frag');const near={alive:a.alive,hp:a.hp};
   // the spawn is random, so try directions until one has a clear line to the far target
   let dir=0;for(;dir<16;dir++){b.pos.set(o.x+Math.cos(dir*Math.PI/8)*7,o.y,o.z+Math.sin(dir*Math.PI/8)*7);b.hp=100;b.bleed=null;b.med=0;v.equipmentBlast(o,10,v.p,'frag');if(b.hp<100)break}
   const far=b.pos.clone(),hp=b.hp,bleed=!!b.bleed;for(let i=0;i<60;i++){b.pos.copy(far);v.update(.05)}return {near,hp,bleed,later:b.hp,far:b.alive}});
  console.log(r);assert.equal(r.near.alive,false,'close range kills');assert.ok(r.hp>0&&r.hp<100&&r.bleed,'far hit wounds');assert.ok(r.later<r.hp,'bleeds');assert.deepEqual(errors,[]);
  console.log('PASS grenade');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
