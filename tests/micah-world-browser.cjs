const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--mute-audio']});try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await p.addInitScript(()=>{window.recorded=[];localStorage.setItem('ureoelh-kids-settings',JSON.stringify({voice:true,sound:true,lang:'en-US',track:-1,recordedAlbumV2:true,albumDefaultV1:true}));const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.src.includes('kid-audio/'))window.recorded.push(this.src);return play.apply(this,arguments)}})
 const url='http://127.0.0.1:'+server.address().port+'/kids.html';
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.getByText('Micah & Friends',{exact:true}).first().tap();assert(await p.locator('.mw-yard .mw-scene').isVisible());
 const tap=label=>p.getByRole('button',{name:label,exact:true}).tap();
 await tap('Milo the mouse');assert(await p.locator('[data-friend=milo]').evaluate(b=>b.classList.contains('mw-happy')));
 for(let i=1;i<=5;i++)await tap('Grow flower '+i);assert.equal(await p.locator('[data-bloom]').count(),5);assert((await p.locator('.mw-prompt').textContent()).includes('blooming'));
 await p.screenshot({path:'/tmp/micah-world-garden-portrait.png'});
 await tap('Pond');for(let i=1;i<=4;i++)await tap('Lily pad '+i);assert.equal(await p.locator('.mw-lily').filter({hasText:'🐸'}).count(),4);
 await tap('Toy house');for(let i=1;i<=4;i++)await tap('Open toy box '+i);assert.equal(await p.locator('[data-open]').count(),4);await tap('Play Do');
 await tap('Rainbow hill');for(const color of ['Red','Orange','Yellow','Green','Blue','Purple'])await tap(color);assert.equal(await p.locator('.mw-colored').count(),6);
 await tap('Play games');assert.equal(await p.locator('.mw-card').count(),21);await p.screenshot({path:'/tmp/micah-world-games-portrait.png'});
 const games=[
 ['Letter Train',async()=>{await tap('A');await tap('B');await tap('C');assert.equal(await p.locator('.mg-cart').count(),3)}],
 ['Letter Cargo',async()=>{await tap('Load apple');await tap('Load ball');await tap('Load cat');assert(await p.locator('.mg-plane.mg-fly').count())}],
 ['Letter Garage',async()=>{for(const l of ['A','B','C'])await tap('Park '+l);assert.equal(await p.locator('.mg-parked').count(),3)}],
 ['Big & Little',async()=>{for(const l of ['A','a','B','b'])await tap(l);assert.equal(await p.locator('.mg-bin-item').count(),4)}],
 ['Balloon Pop',async()=>{for(let i=0;i<6;i++){await tap('Pop '+['A','B','C'][i%3]+' balloon '+(i+1));await p.waitForFunction(n=>document.querySelectorAll('.mg-popped').length===n,i+1)}assert.equal(await p.locator('.mg-popped').count(),6)}],
 ['Animal Letters',async()=>{for(const x of ['Feed bunny','Feed bear','Feed kitten'])await tap(x);assert.equal(await p.locator('.mg-fed').count(),3)}],
 ['Surprise Doors',async()=>{for(let i=1;i<=3;i++)await tap('Open door '+i);assert.equal(await p.locator('.mg-open-door').count(),3)}],
 ['Letter Builder',async()=>{for(let i=1;i<=4;i++)await tap('Place piece '+i);assert(await p.locator('.mg-completed-letter').count())}],
 ['Fishing Letters',async()=>{for(const l of ['A','B','C'])await tap('Fish '+l);assert.equal(await p.locator('.mg-fish-found').count(),3)}],
 ['Trace Letters',async()=>{await p.locator('canvas.mg-canvas').tap();await tap('⭐ Done');assert(await p.locator('.mw-stage[data-complete]').count())}],
 ['Count the Fruit',async()=>{for(let i=1;i<=3;i++)await tap('Pick apple '+i);assert.equal(await p.locator('.mg-basket span').count(),3)}],
 ['Memory Match',async()=>{for(const i of [1,5,2,4,3,6])await tap('Flip card '+i);assert.equal(await p.locator('.mg-matched').count(),6)}],
 ['Color Match',async()=>{for(const x of ['Pink','Blue','Yellow','Green','Purple'])await tap(x);assert.equal(await p.locator('.mg-color-flower.mg-filled').count(),5)}],
 ['Shape Match',async()=>{for(const x of ['Circle','Triangle','Square','Star'])await tap(x);assert.equal(await p.locator('.mg-slot.mg-filled').count(),4)}],
 ['Missing Letter',async()=>{for(const x of ['A','B','C'])await tap(x);assert.equal(await p.locator('.mg-stepped').count(),3)}],
 ['Coloring Pad',async()=>{await p.locator('canvas.mg-canvas').tap();await tap('⭐ Done');assert(await p.locator('.mw-stage[data-complete]').count())}],
 ['Trampoline',async()=>{for(let i=0;i<3;i++)await tap('Make Leo jump');assert((await p.locator('.mg-stars').textContent()).includes('★ ★ ★'))}],
 ['Letter Sorting',async()=>{for(const l of ['A','a','B','b'])await tap(l);assert.equal(await p.locator('.mg-bin-item').count(),4)}],
 ['Letter Bingo',async()=>{for(let i=0;i<9;i++)await p.locator('.mg-bingotile').nth(i).tap();assert.equal(await p.locator('.mg-bingotile.mg-filled').count(),9)}],
 ['First Sounds',async()=>{await tap('A');await tap('apple');assert((await p.locator('.mg-status').textContent()).includes('A is for apple'))}]
 ];
 for(const [title,check] of games){await tap(title);await check();console.log('PASS',title);assert.equal(await p.locator('.mw-stage .mg-title').count(),1);await tap('🎲 All games');}
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('ureoelh-micah-world-v2')));assert(saved.stickers.length>=22);assert(await p.evaluate(()=>recorded.some(x=>x.includes('letter-a.mp3'))));await p.reload();await p.getByText('Micah & Friends',{exact:true}).first().tap();assert((await p.locator('.mw-sticker').textContent()).includes(String(saved.stickers.length)));await p.close();
 const l=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});l.on('pageerror',e=>errors.push(e.message));await l.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await l.goto(url,{waitUntil:'domcontentloaded'});await l.getByText('Micah & Friends',{exact:true}).first().tap();await l.screenshot({path:'/tmp/micah-world-garden-landscape.png'});await l.getByRole('button',{name:'Play games',exact:true}).tap();await l.getByRole('button',{name:'Trampoline',exact:true}).tap();await l.getByRole('button',{name:'Make Leo jump',exact:true}).tap();await l.screenshot({path:'/tmp/micah-world-trampoline-landscape.png'});
 assert.deepEqual(errors,[]);console.log('PASS 4 discovery spaces, 20 distinct mini-games, recorded lesson audio, local stickers persistence, portrait and landscape touch flows');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
