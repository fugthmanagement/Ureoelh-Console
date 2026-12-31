const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{const page=await browser.newPage({viewport:{width:760,height:420},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[],shaders=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|VALIDATE_STATUS/i.test(m.text()))shaders.push(m.text())});await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForSelector('#loading',{state:'detached',timeout:120000});await page.evaluate(()=>document.querySelector('#gs [data-a=new]').click());await page.waitForFunction(()=>window.__city?.playing&&window.__city.wildlife&&window.__city.animalStruggle&&window.__city.pets);
 const result=await page.evaluate(async()=>{const G=window.__city;G.endCine();G.s.settings.pauseOnFocus=false;G.hero.position.set(22,0,22);G.pets.refresh();const pet=G.pets.linked[0];if(!pet)throw Error('No real linked companion');
 const owner=pet.owner,dog=pet.g;owner.g.position.set(24,0,22);dog.position.set(22.8,0,22);dog.visible=true;owner.g.visible=true;G.s.hp=100;const events=[];G.events.on('animal-struggle',e=>events.push(e));
 const before=G.s.hp;G.hurt(owner,5,false,{region:'core',from:G.hero.position});const guard=dog.userData.petDefense.target==='player';G.pets.tick(.6,2);const struggle=G.animalStruggle.stats(),ui=!document.getElementById('cityAnimalStruggle').hidden,hp=G.s.hp;
 const btn=document.querySelector('#cityAnimalStruggle button');btn.click();btn.click();btn.click();const released=!G.animalStruggle.active&&document.getElementById('cityAnimalStruggle').hidden,stopped=dog.userData.petDefense.target===null;
 const art=dog.userData.skin;dog.position.x+=.45;art.update(.1);const gait=art.gait;
 G.hero.position.set(-484,0,-484);for(let i=0;i<8;i++)G.wildlife.refresh(true);const stats=G.wildlife.stats(),fauna=G.wildlife.animals;
 if(!fauna.length)throw Error('No local forest wildlife');const a=fauna.find(q=>!q.def.water&&q.key!=='snake')||fauna[0];G.hero.position.set(a.g.position.x+.2,a.g.position.y,a.g.position.z);const first=G.wildlife.interact(a);
 const click=text=>[...document.querySelectorAll('#panel button')].find(b=>b.textContent.includes(text))?.click();
 click('Observe and give space');const respect=G.karma.score;G.wildlife.interact(a);click('Observe and give space');const noRepeat=G.karma.score===respect;
 G.wildlife.interact(a);click('Disturb wildlife');const disturbed=G.karma.score,retreat=a.retreat;
 const T=await import('/vendor/three.module.js'),sizes=fauna.map(q=>({kind:q.key,size:q.def.size,bound:new T.Box3().setFromObject(q.g).getSize(new T.Vector3()).length(),habitat:q.habitat}));
 const desertSites=[[-200,-1155],[-40,-1210],[-245,-1500],[240,-990],[-470,-870],[275,-1563]],desert=[];let snake=null;
 for(const [x,z] of desertSites){G.hero.position.set(x,G.landHeight(x,z),z);for(let i=0;i<12;i++)G.wildlife.refresh(true);let pop=G.wildlife.animals;
  desert.push({at:[x,z],count:pop.length,species:[...new Set(pop.map(q=>q.key))],snakes:pop.filter(q=>q.key==='snake').length});
  if(!snake&&(snake=pop.find(q=>q.key==='snake'&&Math.hypot(q.g.position.x-x,q.g.position.z-z)<36)))break;
 }
 if(!snake)throw Error('Rare snake was not found after regional sampling');
 const beforeBite=100;G.s.hp=beforeBite;G.s.armor=0;G.hero.position.copy(snake.g.position);
 let approach=null;for(let i=0;i<12;i++){const a=i*Math.PI/6,x=snake.g.position.x+Math.sin(a)*1.3,z=snake.g.position.z+Math.cos(a)*1.3,y=G.landHeight(x,z);if(!G.blocked(x,z,.25,y)&&G.los(snake.g.position,{x,y,z})&&Math.abs(y-snake.g.position.y)<1){approach={x,y,z};break}}
 if(!approach)throw Error('No clear position near this snake');G.hero.position.set(approach.x,approach.y,approach.z);
 const wildlifeEvents=[];G.events.on('wildlife-encounter',e=>wildlifeEvents.push(e));
 G.wildlife.interact(snake);click('Disturb wildlife');const warning=snake.state;
 const startGap=Math.hypot(snake.g.position.x-G.hero.position.x,snake.g.position.z-G.hero.position.z);
 G.wildlife.interact(snake);click('Disturb wildlife');const charge=snake.state;
 for(let j=0;j<14;j++)G.wildlife.tick(.1,10+j*.1);
 const snakeResult={warning,charge,after:snake.state,damage:beforeBite-G.s.hp,events:[...wildlifeEvents],animation:snake.attackArt,startGap};
 for(let j=0;j<90;j++)G.wildlife.tick(.1,15+j*.1);
 const preCrowd=G.s.hp;for(let j=0;j<55;j++){G.hero.position.copy(snake.g.position);G.hero.position.x+=.3;G.wildlife.tick(.1,25+j*.1);if(G.s.hp<preCrowd)break}
 snakeResult.crowdingDamage=preCrowd-G.s.hp;

 const greenSites=[[-860,-420],[-980,-550],[-1320,-440],[-1420,76],[-835,-260],[-1240,-210],[-1100,-110]];
 let bee;
 for(const [x,z] of greenSites){G.hero.position.set(x,G.landHeight(x,z),z);G.wildlife.refresh(true);if(G.wildlife.hive){bee=G.wildlife.hive;break}}
 if(!bee)throw Error('No local forest tree colony found');
 const hivePos=bee.group.position.clone(),bees=bee.swarm[0],m0=new T.Matrix4(),m1=new T.Matrix4();
 G.hero.position.set(hivePos.x+2,G.landHeight(hivePos.x+2,hivePos.z),hivePos.z);G.wildlife.refresh(true);bees.getMatrixAt(0,m0);G.wildlife.tick(.15,31.1);bees.getMatrixAt(0,m1);
 const honey={visible:bee.group.visible,buzz:!!G.wildlife.buzzSource,count:bees.count,moved:!m0.equals(m1),size:[...new T.Vector3().setFromMatrixScale(m1).toArray()]};
 G.hero.position.set(22,0,22);G.wildlife.refresh(true);honey.removed=!bee.group.parent&&!G.wildlife.buzzSource;
 G.playing=false;return{desert,snakeResult,honey,guard,before,hp,struggle,ui,released,stopped,events,gait,stats,first,respect,noRepeat,disturbed,retreat,sizes}
 });
 await page.waitForFunction(()=>window.__city.pets.linked[0]?.g.userData.skin?.gait.loaded,{},{timeout:90000});
 const loaded=await page.evaluate(()=>{const G=window.__city,dog=G.pets.linked[0].g,skin=dog.userData.skin;dog.visible=true;dog.position.x+=.23;skin.update(.1);let gaitMaterial=0;skin.wrap.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.customProgramCacheKey?.()==='city-guardian-gait-v1')gaitMaterial++});G.hero.position.copy(dog.position);G.camera.position.set(dog.position.x+3,dog.position.y+1.8,dog.position.z+2);G.camera.lookAt(dog.position.x,dog.position.y+.4,dog.position.z);G.renderer.render(G.scene,G.camera);return{gait:skin.gait,gaitMaterial}});
 result.loaded=loaded;console.log(JSON.stringify(result,null,2));assert.ok(loaded.gait.loaded&&loaded.gait.animated&&loaded.gaitMaterial>0);assert.ok(result.guard&&result.hp<result.before&&result.struggle?.need===3&&result.ui&&result.released&&result.stopped);assert.ok(result.events.some(e=>e.state==='freed'));assert.ok(result.gait.speed>0&&result.gait.phase>0);assert.ok(result.stats.count>0&&result.stats.count<=12);assert.ok(result.first&&result.respect===1&&result.noRepeat&&result.disturbed===-1&&result.retreat>0);assert.ok(result.sizes.every(a=>a.size<=2&&a.bound<3));assert.ok(result.desert.every(d=>d.snakes<=1&&d.count<=12)&&result.desert.some(d=>d.species.includes('lizard')));assert.equal(result.snakeResult.warning,'warning');assert.equal(result.snakeResult.charge,'charge');assert.equal(result.snakeResult.after,'cooldown');assert.ok(result.snakeResult.damage>0&&result.snakeResult.crowdingDamage>0&&result.snakeResult.events.some(e=>e.state==='bite'));assert.ok(result.honey.visible&&result.honey.buzz&&result.honey.count===8&&result.honey.moved&&result.honey.removed&&Math.max(...result.honey.size)<.03);assert.deepEqual(errors,[]);assert.deepEqual(shaders,[]);console.log('PASS actual wildlife ecology, natural mesh bounds, pet gait and native linked dog struggle tap release; bounded karma');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
