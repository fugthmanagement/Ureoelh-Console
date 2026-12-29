const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{serve}=require('./vector-browser.cjs');
const screenshots=process.env.SPORTS_SCREENSHOTS||'sports-screenshots';
(async()=>{
const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const snap=p=>p.evaluate(()=>window.sportsDebug());
async function until(p,pred,timeout=25000){await p.waitForFunction(pred,null,{timeout})}
async function camera(p,name){for(let i=0;i<5;i++){if((await p.locator('#camera').textContent())===name)return;await p.locator('#camera').tap()}assert.fail('camera not found '+name)}
async function freezeMatch(p){await p.locator('#pause').tap();await p.locator('#pauseMenu').getByText('Quit to menu').tap();await p.locator('#saveMatch').tap()}
async function openSaved(p,game,edit){await freezeMatch(p);await p.evaluate(({game,editString})=>{const k='ureoelh-sports-v1-'+game+'-match',s=JSON.parse(localStorage.getItem(k));const fn=new Function('s',editString);fn(s);s.freeze=0;localStorage.setItem(k,JSON.stringify(s))},{game,editString:edit});await p.locator('#loadMatch').tap();await p.locator('#resume').tap()}
try{fs.mkdirSync(screenshots,{recursive:true});
for(const game of ['soccer','hoops','football','tennis']){
 const p=await browser.newPage({viewport:{width:914,height:411},hasTouch:true,isMobile:true,deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await p.goto('http://127.0.0.1:'+server.address().port+'/sports.html?game='+game+'&debug',{waitUntil:'domcontentloaded'});
 await until(p,()=>window.sportsDebug&&window.Sports3D);if(game==='soccer'){assert.equal(await p.locator('#camera').textContent(),'3D TV');await p.screenshot({path:path.join(screenshots,'soccer-hub.png')});await p.locator('#mode').selectOption('league')}
 await p.locator('#start').tap();await until(p,()=>window.sportsDebug().freeze<=0&&document.querySelector('#renderStatus').textContent.startsWith('WEBGL'));
 await camera(p,'3D TV');await p.waitForTimeout(250);await p.screenshot({path:path.join(screenshots,game+'-broadcast.png')});
 let initial=await snap(p);assert.ok(initial.players.length);if(game==='soccer'){const visible=await p.locator('#actions button:not([hidden]) b').allTextContents();assert.deepEqual([...visible].sort(),['A','B','C']);assert.equal(initial.players.length,22);let stick=await p.locator('#stick').boundingBox();await p.mouse.move(stick.x+stick.width/2,stick.y+stick.height/2);await p.mouse.down();await p.mouse.move(stick.x+stick.width*.97,stick.y+stick.height/2);await until(p,()=>window.sportsDebug().raw?.boost===true);await p.waitForTimeout(500);let moved=await snap(p);assert.ok(moved.players[moved.active].stamina<100);await p.mouse.up();}
 await camera(p,'3D Chase');await p.waitForTimeout(250);await p.locator('[data-act=pass]').tap();await p.locator('[data-act=shoot]').tap();await p.waitForTimeout(200);await p.screenshot({path:path.join(screenshots,game+'-chase.png')});assert.match(await p.locator('#renderStatus').textContent(),/WEBGL/);await camera(p,'2D');await p.locator('#arena3d').waitFor({state:'hidden'});
 if(game==='soccer'){
  await openSaved(p,game,"s.cameraMode=0;s.ball={x:964,y:280,z:0,vx:0,vy:0,owner:10,last:0};s.players[10].x=964;s.players[10].y=280;s.players[10].fx=1;s.players[10].fy=0;s.active=10;s.scores=[0,0]");
  await until(p,()=>window.sportsDebug().scores[0]===1);let scored=await snap(p);assert.equal(scored.players[scored.ball.owner].t,1,'opponent kickoff');
  await openSaved(p,game,"s.cameraMode=0;s.ball={x:500,y:489,z:0,vx:0,vy:220,owner:-1,last:0};s.scores=[0,0]");
  await until(p,()=>document.querySelector('#notice').textContent.includes('Throw-in'));assert.equal((await snap(p)).players[(await snap(p)).ball.owner].t,1);
  await freezeMatch(p);let saved=await snap(p);await p.reload({waitUntil:'domcontentloaded'});await until(p,()=>window.sportsDebug&&window.Sports3D);await p.locator('#loadMatch').tap();assert.equal((await snap(p)).clock,saved.clock);await p.locator('#clubHub button').filter({hasText:/^Scenario/}).tap();await until(p,()=>!window.sportsDebug().paused);let scenario=await snap(p);assert.deepEqual(scenario.scores,[0,1]);assert.ok(Object.keys(scenario.competitionBook).some(k=>k.startsWith('league:')),'quick scenario must preserve league');console.log('PASS soccer A/B/C, boost, kickoff, throw-in, saved game and preserved league scenario');
 }else if(game==='hoops'){
  await openSaved(p,game,"s.cameraMode=0;s.shotClock=.01;s.shotTeam=0;s.ball.owner=0;s.active=0;s.players[0].x=400;s.players[0].y=280");await until(p,()=>document.querySelector('#notice').textContent.includes('Shot clock violation'));let m=await snap(p);assert.equal(m.players[m.ball.owner].t,1);console.log('PASS basketball shot clock turnover');
 }else if(game==='football'){
  await openSaved(p,game,"s.cameraMode=0;s.flight=null;s.ball.owner=0;s.active=0;s.down=1;s.poss=0;s.driveStart=230;s.players[0].x=255;s.players[0].y=280;s.players[11].x=256;s.players[11].y=280");await until(p,()=>window.sportsDebug().down===2);let m=await snap(p);assert.equal(m.driveStart,230);assert.equal(m.poss,0);assert.ok(Math.abs(m.players[0].x-m.ball.x)<2);console.log('PASS football tackled at scrimmage with retained drive');
 }else{
  await openSaved(p,game,"s.cameraMode=0;s.ball={x:700,y:280,vx:5,vy:0,z:0,vz:-12,owner:-1,last:0};s.bounce=1;s.tenPoints=[0,0]");await until(p,()=>window.sportsDebug().tenPoints[0]===1);console.log('PASS tennis double bounce point');
 }
 assert.deepEqual(errors,[]);console.log('PASS actual 2D / WebGL',game);await p.close();
}
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
