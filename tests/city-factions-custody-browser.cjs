const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const page=await browser.newPage({viewport:{width:740,height:400},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:180000});await page.waitForFunction(()=>window.__city?.prison?.campuses&&window.__city?.factions,null,{timeout:180000});
 const data=await page.evaluate(()=>{const G=window.__city;G.started=G.playing=true;G.paused=true;G.renderer.render=()=>{};G.endCine();G.hero.position.set(-700,0,-945);const prison=G.prison;
 if(!prison.begin({type:'violent',charge:'Fictional game case',offense:{stars:4,violent:true}}))throw Error('Could not enter custody');
 G.s.clock=640;prison.enter('yard:men');
 const world=G.hooks.find(f=>f.toString().includes('if(!built){built=true;hood()')),ticks=[...prison.campuses.values()].map(q=>q.tick);if(!ticks.length||!world)throw Error('Missing world/custody tick');
 let t=0;const tick=n=>{for(let i=0;i<n;i++)for(const f of ticks)f(.1,t+=.1)};tick(8);
 const api=prison.campuses.get(prison.site.id),guard=api.guard,active=[...api.actors.values()];if(!guard?.g?.parent||active.length<2)throw Error('Missing active guard / residents');
 const [a,b]=active;for(const r of prison.residents())r.factionId=null;
 a.r.factionId='lantern';b.r.factionId='foundry';a.r.risk=b.r.risk=3;
 const place=()=>{a.activityOverride=b.activityOverride=null;a.g.position.copy(guard.g.position);b.g.position.copy(guard.g.position);a.g.position.x-=1;b.g.position.x+=1;};
 place();world(.1,t);place();world(16,t+16);place();world(16,t+32);
 const event=G.factions.events.find(e=>e.status==='active'&&e.actors.includes(a.r.id)&&e.actors.includes(b.r.id));if(!event)throw Error('No active custody event from actual residents');
 // Presentation runs with the real active campus callback, not an invented actor.
 const names=[a.name,b.name,guard.name];
 for(let i=0;i<170&&event.status==='active';i++)tick(1);
 return {event,names,cleared:!a.activityOverride&&!b.activityOverride&&!guard.activityOverride,health:[a.hp??100,b.hp??100],wanted:G.wanted};
 });
 console.log(JSON.stringify(data));assert(data.event.status==='resolved'&&data.event.outcome==='guard-separated'&&data.event.scope.startsWith('custody:'));assert(data.names.every(Boolean)&&data.cleared&&data.health.every(n=>n>0)&&data.wanted===0);assert.deepEqual(errors,[]);console.log('PASS actual named custody residents, scheduled faction evidence and guard intervention');
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
