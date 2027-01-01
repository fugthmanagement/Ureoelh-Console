const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,open}=require('./vector-browser.cjs');
(async()=>{const s=await serve(),b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 const {page,errors}=await open(b,s.address().port,'Frontline','Mid-City');
 const r=await page.evaluate(()=>{const v=__vs,X=v.X,p=v.p,foes=v.bots.filter(a=>a.team!==p.team),a=foes[0],strong=foes[1];
  const classes=new Set(v.bots.map(q=>q.weapon)).size;
  X.reset();X.call('heli',p.team,p,'offense');const h=X.support.helis[0],initialShields=h.shields;
  a.airDefeats=2;a.arcadeLoadout={rank:1};X.spawn(a);a.pos.copy(h.g.position);a.pos.y=0;
  const before=h.hp,used=[];for(let i=0;i<3;i++){a.airCounterAt=0;used.push(X.arcadeAirCounter(a))}
  a.airCounterAt=0;const fourth=X.arcadeAirCounter(a),afterShields=h.shields,shieldedHp=h.hp;
  strong.airDefeats=3;strong.arcadeLoadout={rank:3};X.spawn(strong);strong.pos.copy(h.g.position);strong.pos.y=0;strong.airCounterAt=0;h.shields=2;
  const advanced=X.arcadeAirCounter(strong),advancedHp=h.hp,advancedShields=h.shields;
  return {classes,initialShields,used,fourth,before,shieldedHp,afterShields,advanced,advancedHp,advancedShields,low:a.airCounter,high:strong.airCounter};
 });
 assert.ok(r.classes>=4);assert.equal(r.initialShields,3);assert.deepEqual(r.used,[true,true,true]);assert.equal(r.fourth,false);assert.equal(r.before,r.shieldedHp);assert.equal(r.afterShields,0);assert.equal(r.low,'pulse');assert.equal(r.high,'phase');assert.ok(r.advanced&&r.advancedHp<r.before);assert.equal(r.advancedShields,2);assert.deepEqual(errors,[]);
 console.log('PASS fictional arcade counter loadouts and visual shield charge state',JSON.stringify(r));
 }finally{await b.close();s.close()}})().catch(e=>{console.error(e);process.exitCode=1});
