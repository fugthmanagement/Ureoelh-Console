/* Headless browser check of the Dev dashboard and the Settings -> Dev link. Run: node tests/dev-library.cjs */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.join(__dirname,'..','public'),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png'};
const serve=()=>new Promise(r=>{const s=http.createServer((q,res)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(0,()=>r(s))});
(async()=>{const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const idx=JSON.parse(fs.readFileSync(path.join(root,'assets/models/index.json')));
 // every indexed file exists on disk and has the new library fields
 for(const m of idx.models){assert.ok(fs.existsSync(path.join(root,m.file)),'missing '+m.file);assert.ok(m.category&&m.pack&&m.style&&m.format&&Array.isArray(m.games),'untagged '+m.id)}
 assert.ok(idx.packs.length>=19&&idx.models.length>=936);
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto(`http://127.0.0.1:${port}/dev.html`);await page.waitForSelector('.card');
 assert.equal(await page.locator('#pack option').count(),idx.packs.length+1);
 await page.fill('#q','guardian dog');await page.waitForFunction(()=>document.querySelectorAll('.card').length===1);
 await page.click('.card');await page.waitForFunction(()=>document.getElementById('dname').textContent==='animals/guardian-dog');
 await page.waitForFunction(()=>document.querySelector('#view').width>0&&!document.getElementById('detail').hidden);
 await page.fill('#q','');await page.selectOption('#cat','furniture');await page.waitForFunction(()=>document.getElementById('count').textContent.startsWith('47 of'));
 await page.selectOption('#cat','');await page.selectOption('#wired','y');await page.waitForFunction(n=>document.getElementById('count').textContent.startsWith(n+' of'),String(idx.models.filter(m=>m.games.length).length));
 await page.click('[data-tab=packs]');assert.ok(await page.locator('#packrows tr').count()>=19);
 await page.click('[data-tab=genesis]');await page.click('[data-tab=cardinal]');
 // live feed from a game would arrive on this channel
 await page.evaluate(()=>{const c=new BroadcastChannel('ureoelh-systems');c.postMessage({type:'genesis',game:'Test',actors:[{id:'a',kind:'human',hp:50,max:100,alive:true}],stats:{}});c.postMessage({type:'cardinal',game:'Test',event:'kill',t:Date.now(),data:{}})});
 await page.waitForFunction(()=>document.getElementById('clog').textContent.includes('kill'),null,{timeout:5000});
 const home=await browser.newPage();home.on('pageerror',e=>errors.push(e.message));await home.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await home.goto(`http://127.0.0.1:${port}/index.html`);await home.click('#settingsBtn');
 assert.equal(await home.getAttribute('#devLink','target'),'_blank');assert.equal(await home.getAttribute('#devLink','href'),'dev.html');
 assert.deepEqual(errors.filter(e=>!/Failed to fetch|ERR_FAILED/.test(e)),[],'page errors');
 console.log('PASS dev-library',idx.models.length,'models');await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
