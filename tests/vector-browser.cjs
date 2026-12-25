/* Headless browser checks for Vector Strike 3D: bullets stop at houses, bots need to see you. Run: node tests/vector-browser.cjs */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.join(__dirname,'..','public'),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/json'};
function serve(){return new Promise(r=>{const s=http.createServer((q,res)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}).listen(0,()=>r(s))})}
async function open(browser,port,mode='Frontline',mapName=null){const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(root,'vendor','three.module.js'),contentType:'text/javascript'}));
 await page.goto('http://127.0.0.1:'+port+'/vector3d.html?debug',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__vs,null,{timeout:30000});
 await page.evaluate(([m,mapName])=>{const sel=document.getElementById('mode');sel.value=m;sel.dispatchEvent(new Event('change'));if(m==='Zombie Survival'&&!mapName)mapName='Green Valley';if(mapName)document.getElementById('map').value=mapName;document.getElementById('deploy').click()},[mode,mapName]);
 await page.waitForFunction(()=>window.__vs.stage==='match',null,{timeout:30000});
 await page.evaluate(()=>{window.__vs.snd?.skip();window.__vs.update(.05);window.__vs.snd?.skip()});return {page,errors}}
module.exports={serve,open,root};
if(require.main===module)(async()=>{const server=await serve(),port=server.address().port,browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const {page,errors}=await open(browser,port);
  const out=await page.evaluate(()=>{const v=window.__vs,V=v.V;const leaks=[];let tested=0;
   // find a house: a long wall pair; shoot a bot placed inside from outside the back wall
   const back=v.walls.filter(w=>w.w>=6&&w.d<.5);let hit=0;
   for(const w of back.slice(0,12)){const bot=v.bots.find(b=>b.team===1&&b.alive);bot.pos.set(w.x,0,w.z+2.5);bot.hp=100;bot.armor=0;
    v.p.pos.set(w.x,0,w.z-12);v.p.alive=true;v.setLook(Math.PI,0);// looks toward +z? yaw=pi => forward -sin(pi)=0,-cos(pi)=+1
    v.cool=0;v.ammo=30;const hp=bot.hp;
    for(let i=0;i<8;i++){v.cool=0;v.ammo=30;v.shoot()}tested++;if(bot.hp<hp)hit++}
   return {tested,hit,mode:v.mode,walls:v.walls.length}});
  console.log(JSON.stringify(out));console.log('page errors',errors.slice(0,3));
 }finally{await browser.close();server.close()}})();
