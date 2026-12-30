const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{const page=await browser.newPage({viewport:{width:760,height:420},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForSelector('#loading',{state:'detached',timeout:120000});await page.evaluate(()=>document.querySelector('#gs [data-a=new]').click());await page.waitForFunction(()=>window.__city?.playing&&window.__city.populationDirector&&window.__city.rain);
 const result=await page.evaluate(()=>{const G=window.__city;G.endCine();G.paused=true;G.s.settings.pauseOnFocus=false;
  const p=G.hero.position;G.nav.clear();p.set(-88,0,97);
  const saved=G.s.way;G.nav.set(-484,-352,'Test waypoint');const dest={x:-484,z:-352};
  const observed=new Map();for(const r of G.population.records){const m=G.population.memory(r.id);if(m.location&&!G.population.active.has(r.id))observed.set(r.id,{...m.location})}
  for(let i=0;i<12;i++)G.populationDirector.refresh(1.5);
  const stats=G.populationDirector.stats(),nearDest=G.residentAI.active.filter(n=>Math.hypot(n.g.position.x-dest.x,n.g.position.z-dest.z)<92),atSaved=nearDest.filter(n=>observed.has(n.rid)&&Math.hypot(n.g.position.x-observed.get(n.rid).x,n.g.position.z-observed.get(n.rid).z)<.15).length;
  const unique=G.residentAI.active.every(n=>G.population.active.get(n.rid)===n.g)&&new Set(G.residentAI.active.map(n=>n.rid)).size===G.residentAI.active.length;
  const ready=n=>!n.down&&!n.angry&&!n.calling&&!n.activityOverride&&!n.squat&&!n.crew;
  const withUm=G.residentAI.active.find(n=>ready(n)&&n.hasUm),without=G.residentAI.active.find(n=>ready(n)&&!n.hasUm);
  if(!withUm||!without)throw Error('Expected at least two controlled pedestrians');
  for(const [i,n] of [withUm,without].entries()){n.g.position.set(22+i*1.5,0,22);n.g.visible=true}p.set(22,0,22);
  const uncovered=!G.rain.sheltered(p)&&[withUm,without].every(n=>!G.rain.sheltered(n.g.position));
  G.s.clock=330;G.s.weapon='Fists';G.s.umbrella=true;G.s.owned=['Fists','Umbrella'];G.aiming=false;let touches=[];
  G.events.on('rain-touch',e=>touches.push(e.actorId));G.rain.step(.3);
  const outdoors={player:G.rain.state('player'),owned:G.rain.state(withUm),unowned:G.rain.state(without),umbrella:withUm.um?.visible,wetEvent:touches.includes(withUm.rid)};
  const b=G.buildings.find(b=>b.h>8&&b.w>8&&b.d>8);p.set(b.x,0,b.z);withUm.g.position.set(b.x+1,0,b.z);without.g.position.set(b.x-1,0,b.z);
  const covered=G.rain.sheltered(p)&&G.rain.sheltered(withUm.g.position);const before=touches.length;G.rain.step(.25);
  const indoors={player:G.rain.state('player'),owned:G.rain.state(withUm),unowned:G.rain.state(without),umbrella:withUm.um?.visible,folded:withUm.um?.userData?.umbrellaFolded,newTouches:touches.length-before};
  withUm.g.position.y=b.h+.4;const rooftop=!G.rain.sheltered(withUm.g.position);p.set(22,0,22);withUm.g.position.set(22,0,23);G.rain.step(.3);const reopened=G.rain.state(withUm).open;
  return{stats,nearDest:nearDest.length,atSaved,unique,uncovered,outdoors,covered,indoors,rooftop,reopened}
 });console.log(JSON.stringify(result,null,2));assert.ok(result.unique);assert.ok(result.stats.identities===400&&result.stats.walkers<=result.stats.cap);assert.ok(result.stats.areas.some(a=>a.kind==='destination'));assert.ok(result.nearDest>0,'Actual saved residents warmed by selected destination');assert.ok(result.uncovered&&result.covered&&result.rooftop);assert.ok(result.outdoors.player.touch&&result.outdoors.owned.open&&result.outdoors.umbrella&&result.outdoors.wetEvent);assert.equal(result.outdoors.unowned.open,false);assert.ok(result.outdoors.unowned.contact);assert.equal(result.indoors.owned.open,false);assert.equal(result.indoors.player.open,false);assert.equal(result.indoors.unowned.touch,false);assert.equal(result.indoors.umbrella,true);assert.equal(result.indoors.folded,true);assert.ok(result.reopened);assert.deepEqual(errors,[]);console.log('PASS real City entry: focused persistent residents and weather contact/cover/umbrella');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
