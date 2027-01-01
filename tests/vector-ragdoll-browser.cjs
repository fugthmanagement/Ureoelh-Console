const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve,open}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});try{
 const {page,errors}=await open(b,server.address().port,'Frontline','Mid-City');
 const test=await page.evaluate(()=>{
 const v=__vs,m=v.rigMotion,p=v.p,t=v.bots.find(q=>q.team!==p.team),ally=v.bots.find(q=>q.team===p.team);
 v.snd.skip();p.guardUntil=1e9;t.perks=[];t.pos.copy(p.pos).add(v.V(0,0,-3));t.g.position.copy(t.pos);
 t.g.updateMatrixWorld(true);v.damage(t,10,p,false,t.g.localToWorld(v.V(-.3,1.4,0)));const hit=t.motionHit?.side===-1&&t.motionHit?.arm;
 t.target=ally; t.aim=2;t.reloadBusy=false;v.render();const u=t.g.userData,hinges=u.hinges.arms.every(a=>a.children.length>0),fixed=u.arms.every(a=>Math.abs(a.scale.x-1)<.001&&Math.abs(a.scale.y-1)<.001&&Math.abs(a.scale.z-1)<.001);
 t.forceDeath=true;t.hp=1;v.damage(t,90,p);const initial=m.state(t),start=initial.root.clone(),score=t.deaths,position=t.pos.clone();
 for(let i=0;i<45;i++){m.tick(.024)}v.render();const end=m.state(t);const tilt=Math.hypot(end.rx,end.rz),joints=end.joints.every(j=>Number.isFinite(j.h)&&j.h>=-1.6&&j.h<=1.58),ground=end.contacts>0,visible=t.g.visible,unmoved=t.pos.distanceTo(position)<.001;
 return {hit,hinges,fixed,tilt,joints,ground,visible,unmoved,dead:!t.alive,score,travel:end.root.distanceTo(start)};
 });
 assert(test.hit&&test.hinges&&test.fixed&&test.tilt>.4&&test.joints&&test.ground&&test.visible&&test.unmoved&&test.dead&&test.score===1,JSON.stringify(test));await page.screenshot({path:'/tmp/vector-ragdoll-dead.png'});
 const cam=await page.evaluate(()=>{const v=__vs,p=v.p,m=v.rigMotion,k=v.bots.find(q=>q.team!==p.team&&q.alive);p.guardUntil=0;p.perks=[];p.forceDeath=true;p.hp=1;k.pos.copy(p.pos).add(v.V(0,0,3));k.g.position.copy(k.pos);v.damage(p,90,k);v.render();const start=v.camera.position.clone(),valid=start.distanceTo(k.pos)<3,finite=Number.isFinite(v.camera.rotation.y),npcVisible=k.g.visible,corpse=v.rigMotion.corpse(p);
 k.airDefeats=0;for(let i=0;i<8;i++)m.tick(.05);v.render();const tilt=Math.hypot(m.state(p).rx,m.state(p).rz);return {valid,finite,npcVisible,corpse,tilt};
 });
 assert(cam.valid&&cam.finite&&cam.corpse&&cam.tilt>.05,JSON.stringify(cam));await page.screenshot({path:'/tmp/vector-ragdoll-killview.png'});assert.deepEqual(errors,[]);console.log('PASS real game grounded articulated ragdoll, fixed grip, hit impulse and safe elimination camera',JSON.stringify({test,cam}));
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
