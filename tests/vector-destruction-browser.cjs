const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve,open}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
for(const map of ['Mid-City','Downtown','Subway','Neighborhood']){
 const {page,errors}=await open(b,server.address().port,'Frontline',map);
 const r=await page.evaluate(async()=>{const v=__vs,d=v.destruction;v.snd.skip();const before=d.buildings.length,one=d.buildings[0],others=d.buildings.slice(1);
  const a=v.V(one.x-one.w/2-.8,one.y+one.h*.47,one.z),z=v.V(one.x+one.w/2+.8,one.y+one.h*.47,one.z);
  const hits=d.damageRay(a,z,45);d.tick(.2);const state=one.state,scar=!!one.cut;d.damageRay(a,z,55);d.tick(.2);const falling=one.state;let budget=d.activeCount;
  for(let i=0;i<16;i++)d.tick(.12);
  const after=one.state,removedWalls=one.walls.every(w=>!v.walls.includes(w)),mapType=one.mapTag.type,otherRuins=others.filter(x=>x.state==='collapsed').length;
  const past=d.damageRay(a,z,10);
  return{before,hitId:hits?.buildingId,expected:one.id,state,scar,falling,after,removedWalls,mapType,otherRuins,budget,hitAgain:past?.buildingId===one.id}
 });
 assert(r.before>=8,'registered destructible urban structures');assert.equal(r.hitId,r.expected);assert.equal(r.state,'damaged');assert(r.scar);assert.equal(r.falling,'collapsing');assert.equal(r.after,'collapsed');assert(r.removedWalls);assert.equal(r.mapType,'rubble');assert.equal(r.otherRuins,0);assert(r.budget<=2);assert(!r.hitAgain);assert.deepEqual(errors,[]);
 if(map==='Mid-City'){const stress=await page.evaluate(()=>{const d=__vs.destruction,v=__vs;d.tick(.1);for(const b of d.buildings.slice(1,5)){const a=v.V(b.x,b.y+b.h*.5,b.z);d.damageRay(a,a.clone().add(v.V(.1,0,0)),100)}d.tick(.05);const queued=d.buildings.slice(1,5).every(b=>b.health===100);d.tick(.06);const started=d.activeCount;let peak=started;for(let i=0;i<45;i++){d.tick(.12);peak=Math.max(peak,d.activeCount)}const ruins=d.buildings.filter(b=>b.state==='collapsed').length;document.getElementById('deploy').click();const rebuilt=__vs.destruction.buildings.length,clean=__vs.destruction.buildings.every(b=>b.health===100&&b.state==='intact');return {queued,started,peak,ruins,rebuilt,clean}});assert(stress.queued&&stress.started===2&&stress.peak===2&&stress.ruins===5&&stress.rebuilt===r.before&&stress.clean,JSON.stringify(stress));console.log('PASS 10Hz budget and next-match reset',stress)}
 console.log('PASS',map,r);await page.close();
}
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
