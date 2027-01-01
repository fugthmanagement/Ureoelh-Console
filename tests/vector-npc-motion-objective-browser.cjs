const {chromium}=require('playwright'),assert=require('node:assert/strict'),{serve,open}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});try{
 const first=await open(browser,server.address().port,'Frontline','Mid-City'),p=first.page;
 const result=await p.evaluate(()=>{const v=__vs,b=v.bots.find(a=>a.team===1),player=v.p;
  let point=null;const free=(x,z)=>!v.walls.some(w=>Math.abs(x-w.x)<w.w/2+.8&&Math.abs(z-w.z)<w.d/2+.8);
  for(let x=-35;x<=32&&!point;x++)for(let z=-35;z<=35&&!point;z++){if(free(x,z)&&free(x+9,z)&&v.clearLine(v.V(x,1.4,z),v.V(x+9,1.4,z)))point={x,z}}
  if(!point)throw Error('No free test lane');
  const {x,z}=point;b.pos.set(x,0,z);player.pos.set(x+9,0,z);player.guardUntil=1e9;b.hp=10000;b.armor=100;
  for(const a of v.bots){a.nextDecision=Infinity;a.lethalAmmo=0;a.sup=0;a.plan=null;if(a!==b){a.target=null;a.goal.copy(a.pos);a.shot=1e9;a.hp=10000}}
  b.goal.copy(b.pos);b.target=player;b.weapon=1;b.ammo=30;b.reserve=90;b.aim=3;b.aimActor=player;b.shot=0;b.g.rotation.y=Math.PI/2;b.state='Combat';
  let premature=false,shot=false,turned=false,minErr=Infinity;
  for(let i=0;i<55;i++){const before=b.ammo;v.update(.04);minErr=Math.min(minErr,b.err);if(b.ammo<before){shot=true;if(b.err>.16)premature=true}if(b.err<.16)turned=true}
  b.target=null;b.aim=0;b.goal.set(x+7,0,z);b.pos.set(x,0,z);b.g.rotation.y=-Math.PI/2;b.state='Patrol';b.stance=0;b.reloadBusy=false;b.flairT=0;b.flairNext='slide';b.jy=b.jv=b.slideT=0;
  let hop=0,slide=0;for(let i=0;i<16;i++){v.update(.04);hop=Math.max(hop,b.jy||0)}const moved=Math.hypot(b.pos.x-x,b.pos.z-z);
  b.flairT=0;b.flairNext='hop';b.jy=b.jv=0;b.slideT=0;b.goal.set(x+8.5,0,z);for(let i=0;i<16;i++){v.update(.04);slide=Math.max(slide,b.slideT||0)}
  b.weapon=3;b.target=player;b.aimActor=player;b.g.rotation.y=Math.atan2(-(player.pos.x-b.pos.x),-(player.pos.z-b.pos.z));b.err=0;b.aim=.4;b.perks=['stopping'];v.updateScopeCue(b,20);const glow=b.g.userData.scopeCue?.visible,depth=b.g.userData.scopeCue?.material.depthTest;b.perks=['ghost'];v.updateScopeCue(b,20);const hidden=!b.g.userData.scopeCue?.visible;
  return {premature,shot,turned,minErr,hop,slide,moved,glow,depth,hidden};
 });
 assert.equal(result.premature,false);assert.ok(result.shot&&result.turned);assert.ok(result.moved>1&&result.hop>.10&&result.slide>.20);assert.ok(result.glow&&result.depth&&result.hidden);assert.deepEqual(first.errors,[]);console.log('PASS in-match facing, settled firing, moving hop/slide and concealed game cue',result);await first.page.close();
 const two=await open(browser,server.address().port,'Search & Destroy','Mid-City');
 const outcome=await two.page.evaluate(()=>{const v=__vs,p=v.p;v.snd.skip();for(let i=0;i<4;i++){v.update(.05);v.snd.skip()}const bomb=v.snd.bomb,allies=v.bots.filter(a=>a.team===0&&a.alive),candidate=allies[0];candidate.pos.copy(p.pos);candidate.pos.x+=.4;v.action('mission');for(let i=0;i<30;i++){v.update(.05);v.snd.skip()}const delegated=bomb.carrier&&bomb.carrier!==p&&bomb.carrier.team===0;if(!delegated)return {delegated,states:v.bots.map(a=>a.state)};
  const site=v.snd.sites[0],carrier=bomb.carrier;carrier.pos.copy(site.pos);carrier.hp=1e8;carrier.armor=100;carrier.nextDecision=Infinity;for(let i=0;i<70&&!bomb.planted;i++){carrier.pos.copy(site.pos);v.update(.05);v.snd.skip()}return {delegated,planted:bomb.planted,site:bomb.site?.id,states:v.bots.map(a=>a.gameObjective?.state||a.state)}});
 assert.ok(outcome.delegated,'finish mission passes objective to nearby ally');assert.ok(outcome.planted,'ally completes native objective game action');assert.equal(outcome.site,'A');assert.deepEqual(two.errors,[]);console.log('PASS Search & Destroy squad delegation and native objective execution',outcome);await two.page.close();
 const three=await open(browser,server.address().port,'Capture Territory','Mid-City');
 const flags=await three.page.evaluate(()=>{const v=__vs;v.action('mission');for(let i=0;i<50;i++){v.snd.skip();v.update(.05)}return {objects:v.bots.map(a=>a.gameObjective?.state).filter(Boolean),positions:new Set(v.bots.map(a=>Math.round(a.goal.x)+':'+Math.round(a.goal.z))).size}});
 assert.ok(flags.objects.some(x=>/Capture|Defend/.test(x))&&flags.positions>2);assert.deepEqual(three.errors,[]);console.log('PASS capture mission rotates named zone objectives',flags);
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
