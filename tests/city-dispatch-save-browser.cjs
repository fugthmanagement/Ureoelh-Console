const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve();let browser;try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 const url='http://127.0.0.1:'+server.address().port+'/city.html?debug',wait=()=>page.waitForSelector('#loading',{state:'detached',timeout:45000});
 await page.goto(url,{waitUntil:'domcontentloaded'});await wait();await page.locator('#gs [data-a=new]').tap();await page.evaluate(()=>window.__city.endCine());
 await page.waitForFunction(()=>window.__city.police.roster.some(o=>o.g.visible&&!o.down));
 const before=await page.evaluate(()=>{
  const G=window.__city;G.s.settings.mods={...G.s.settings.mods,fastClock:true};G.s.clock=10000;
  G.writeSaveSlot(1);G.hero.position.set(22,0,22);
  const o=G.police.roster.find(o=>o.g.visible&&!o.down);o.g.position.copy(G.hero.position);
  G.crime(2,'Continue test',false,G.hero.position);
  const m=G.dispatch.missions.find(m=>m.charge==='Continue test');for(let i=0;i<2;i++)G.hooks.forEach(f=>f(.1,i*.1));G.writeSaveSlot(2);
  return {id:m.id,state:m.state,wanted:G.wanted,known:m.identified,clock:G.s.card.dispatch.clock,created:m.createdAt,savedWanted:G.saveSlots.load(2).law?.wanted,worldClock:G.s.clock,heat:G.s.heat};
 });
 assert.ok(['assigned','travel','arrived'].includes(before.state));assert.equal(before.wanted,2);assert.equal(before.savedWanted,2);assert.equal(before.known,true);assert.ok(before.worldClock>before.clock+150);
 await page.reload({waitUntil:'domcontentloaded'});await wait();await page.locator('#gs [data-a=cont]').tap();
 await page.waitForFunction(()=>window.__city.playing&&window.__city.dispatch.missions.some(m=>m.charge==='Continue test'));
 // Wait until a live assignment has actually resumed.
 await page.waitForFunction(()=>window.__city.dispatch.missions.some(m=>m.charge==='Continue test'&&['assigned','travel','arrived','resolved','expired'].includes(m.state)),null,{timeout:15000});
 const restored=await page.evaluate(id=>{const G=window.__city,m=G.dispatch.missions.find(m=>m.id===id);return {wanted:G.wanted,count:G.dispatch.missions.filter(x=>x.charge==='Continue test').length,known:m.identified,state:m.state,clock:G.s.card.dispatch.clock,created:m.createdAt,heat:G.s.heat,worldClock:G.s.clock}},before.id);
 assert.equal(restored.wanted,2);assert.equal(restored.count,1);assert.equal(restored.known,true);assert.ok(['assigned','travel','arrived'].includes(restored.state));assert.equal(restored.created,before.created);assert.equal(restored.heat,before.heat);assert.ok(restored.clock-before.clock<20);assert.ok(restored.worldClock>restored.clock+150);
 const outcome=await page.evaluate(id=>{const G=window.__city,m=G.dispatch.missions.find(m=>m.id===id);const u=G.police.roster.find(o=>'officer-'+o.rid===m.unitId)||G.trafficPolice.find((_,i)=>'cruiser-'+i===m.unitId);u.g.position.copy(G.hero.position);G.dispatch.unitPoint(u).copy(G.hero.position);G.handsUp=true;for(let i=0;i<8;i++)G.hooks.forEach(f=>f(.1,i*.1));return {state:m.state,wanted:G.wanted,outcome:m.outcome}},before.id);
 assert.equal(outcome.wanted,0);assert.equal(outcome.state,'resolved');assert.equal(outcome.outcome,'surrendered');
 await page.evaluate(()=>{const G=window.__city;G.endCine?.();G.loadSaveSlot(1)});await page.waitForLoadState('domcontentloaded');await wait();
 await page.waitForFunction(()=>window.__city?.playing,null,{timeout:15000});
 const clean=await page.evaluate(()=>({wanted:window.__city.wanted,zone:window.__city.zone??null,missions:window.__city.dispatch.missions.filter(m=>m.charge==='Continue test').length}));assert.deepEqual(clean,{wanted:0,zone:null,missions:0});assert.deepEqual(errors,[]);
 console.log({before,restored,outcome,clean,errors});
 }finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
