// Zombie scorestreaks stack to 3, enemy support can be shot down, and a coin revive restocks and protects.
const assert=require('assert');
const {chromium}=require('playwright');
const {serve,open}=require('./vector-browser.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const {page,errors}=await open(browser,server.address().port,'Zombie Survival');
  const r=await page.evaluate(()=>{const v=__vs,X=v.X,p=v.p;p.guardUntil=1e9;
   const stack=['sentry','dog','heli'].map(k=>[1,2,3,4].map(()=>!!X.call(k,0,p)).join(''));
   for(let i=0;i<300;i++)v.update(.05);
   // enemy support shot by the player
   X.call('dog',1,v.bots[0]);X.call('sentry',1,v.bots[0]);X.call('heli',1,v.bots[0],'offense');X.call('uav',1,v.bots[0]);v.update(.05);
   const S=X.support,aim=pos=>{const o=p.pos.clone();o.y+=1.5;const d=pos.clone().sub(o),len=d.length();return X.heliHit(o,d.normalize(),len+1,1000,p)};
   const e=k=>S[k].find(q=>q.team===1),up=(o,y)=>{const c=o.clone();c.y+=y;return c};
   const shot={dog:aim(up(e('dogs').g.position,.6)),sentry:aim(up(e('sentries').g.position,.9)),heli:aim(e('helis').g.position),uav:aim(S.drones[1].g.position)};
   // coin revive
   p.guardUntil=0;p.downed=true;p.downedTimer=20;p.hp=1;v.update(.05);
   return {stack,shot}});
  await page.waitForSelector('#zombieSelfRevive',{state:'attached'});await page.evaluate(()=>document.getElementById('zombieSelfRevive').click());
  Object.assign(r,await page.evaluate(()=>{const v=__vs,p=v.p;v.update(.05);
   const hp=p.hp;v.damage?.(p,500,v.bots[0]);
   return {hp,downed:p.downed,guard:p.guardUntil>0}}));
  console.log(JSON.stringify(r));
  for(const s of r.stack)assert.equal(s,'truetruetruefalse');
  assert.deepEqual(Object.values(r.shot),[true,true,true,true]);
  assert.ok(!r.downed&&r.hp>=100&&r.guard);assert.deepEqual(errors,[]);
  console.log('PASS support');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
