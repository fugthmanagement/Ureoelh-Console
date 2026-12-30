// Integration checks against the actual Maverick City entry point.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html',{waitUntil:'domcontentloaded'});await page.waitForSelector('#atkBtn',{state:'attached'});
const out=await page.evaluate(async()=>{const {G}=await import('/city3d.js?v=306'),{spawnCar,boardRide,leave,enter}=await import('/city-cars.js?v=306');
const c=spawnCar(0,'#ccc',22,22);G.playing=true;G.cine=null;G.s.cash=100;G.hero.position.set(22,0,22);const panel=document.querySelector('#panel');panel.hidden=true;
const controlHook=G.hooks.find(f=>f.toString().includes('atk.hidden=!on||!fireAllowed()'));if(!controlHook)throw Error('control hook missing');const tick=()=>controlHook(.05,0);
G.attack=()=>G.testAttacks=(G.testAttacks||0)+1;G.action={label:'Talk',run:()=>G.testTalk=true};tick();
const attack=document.querySelector('#atkBtn'),act=document.querySelector('#act'),a=attack.getBoundingClientRect(),b=act.getBoundingClientRect();attack.setPointerCapture=()=>{};attack.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,bubbles:true}));attack.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,bubbles:true}));
const normal={distinct:a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,attacks:G.testAttacks,talk:G.testTalk};
boardRide(c);G.rideApp.cruise(c);tick();const rider={joystick:document.querySelector('#stick').hidden,drive:document.querySelector('#drive').hidden,attack:attack.hidden,passenger:G.ride===c&&!G.car};
G.nav.set(66,22);G.hooks.forEach(f=>f(.01,0));G.nav.set(110,22);G.hooks.forEach(f=>f(.01,0));const goal=G.rideApp.trip?.goal;G.leaveRide();c.driver=null;c.mine=true;enter(c);G.rideApp.cruise(c);tick();const autoHidden=document.querySelector('#drive').hidden;G.rideApp.stop(c);tick();const manual=!document.querySelector('#drive').hidden;leave(true);return {normal,rider,goal,autoHidden,manual}});
console.log(out,errors);assert.ok(out.normal.distinct&&out.normal.attacks===1&&!out.normal.talk);assert.ok(Object.values(out.rider).every(Boolean));assert.equal(out.goal?.x,110);assert.ok(out.autoHidden&&out.manual);assert.equal(errors.length,0);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
