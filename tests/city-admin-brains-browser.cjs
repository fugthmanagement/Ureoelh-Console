// Exercise actual City planner and Cardinal reporting hook, not synthetic rows.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__city?.population&&window.__city.everyone&&window.UreoelhDiagnostics,null,{timeout:45000});
 await p.evaluate(()=>{const G=window.__city;G.playing=true;G.endCine?.();G.cine=null;G.s.clock=0;document.querySelector('#panel').hidden=true;});
 await p.waitForFunction(()=>window.UreoelhDiagnostics.brainSnapshot()?.rows.length>0,null,{timeout:45000});
 const r=await p.evaluate(()=>({report:window.UreoelhDiagnostics.brainSnapshot(),aggregates:window.UreoelhDiagnostics.snapshots(),raw:localStorage.getItem('ureoelh-cardinal-diag-v1:brain:citybreakout')}));
 assert.ok(r.report.rows.length>0&&r.report.rows.length<=32);assert.ok(r.report.observed>=r.report.rows.length);
 for(const row of r.report.rows){assert.ok(Number.isInteger(row.id)&&row.id>=0&&row.id<400);assert.ok(['GOAP','Q-learning'].includes(row.engine));assert.ok(typeof row.goal==='string');assert.deepEqual(Object.keys(row).filter(k=>!['id','engine','goal','q','taskPhase','taskOutcome'].includes(k)),[])}
 assert.doesNotMatch(r.raw,/"name"|"email"|"coords"|"relationship"|"hp"|"x"|"z"/);
 assert.ok(r.aggregates.some(x=>x.game==='citybreakout'&&x.system==='goap'));
 assert.deepEqual(errors,[]);
 console.log('PASS real City planner -> bounded individual brain observations:',r.report.rows.length,'of',r.report.observed);
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
