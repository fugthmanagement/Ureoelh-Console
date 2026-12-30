const assert=require('node:assert/strict'),{chromium}=require('playwright'),{serve}=require('./vector-browser.cjs');
(async()=>{const server=await serve(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{const page=await browser.newPage({viewport:{width:760,height:420},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.text().includes('unrecordable city fact'))console.log(m.text())});await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/city.html?debug',{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'detached',timeout:120000});await page.evaluate(()=>document.querySelector('#gs [data-a=new]').click());await page.waitForFunction(()=>window.__city?.playing&&window.__city.residentFacts&&window.__city.dialogue&&window.__city.court&&window.__city.traffic);
 const result=await page.evaluate(async()=>{const G=window.__city;G.endCine();G.s.settings.pauseOnFocus=false;G.setRenderQuality?.(.5);G.s.clock=100;G.nav.clear();G.residentFacts.bind();G.social?.refresh?.();G.hero.position.set(22,0,22);
 const ready=n=>n.g?.parent===G.scene&&n.g.visible&&!n.down&&!n.dead&&!n.activityOverride&&!n.squat&&!n.angry&&!n.calling&&!n.crew&&!n.emergencyCase;
 const group=G.residentAI.active.filter(ready).slice(0,6);if(group.length<4)throw Error('Not enough real registered residents');
 for(const [i,n] of group.entries()){n.g.position.set(22+(i%3)*1.5,0,22+Math.floor(i/3)*1.5);n.g.visible=true}
 const witness=group[0],other=group[1],{spawnCar,ensureDriver}=await import(document.querySelector('script[src^="city-cars.js"]').src);let c=G.cars.find(c=>c.g?.parent&&Number.isInteger(c.driverRecord?.id)&&c.driverRecord.id!==witness.rid);if(!c){c=spawnCar(0,'#778899',24,25);ensureDriver(c)}if(!Number.isInteger(c.driverRecord?.id))throw Error('Could not bind real traffic driver');c.g.position.set(24,0,25);for(const [i,n] of group.entries()){n.g.position.set(22+(i%3)*1.5,0,22+Math.floor(i/3)*1.5);n.g.visible=true}
 const traffic=G.traffic.incident('collision',c,{rid:other.rid});if(!traffic)throw Error('Native collision event not created');const key='traffic:'+traffic.eventId;
 const fact=G.residentFacts.get(witness.rid,'incident').find(f=>f.key===key);if(!fact)throw Error('Collision fact not delivered to actual witness '+JSON.stringify(G.residentFacts.records().slice(-8)));
 const offscreen=G.population.records.find(r=>r.role==='civilian'&&!G.population.active.has(r.id)),unseen=offscreen&&!G.residentFacts.get(offscreen.id,'incident').some(f=>f.key===key);
 G.hero.position.set(witness.g.position.x+.8,0,witness.g.position.z);G.talk(witness);const before=document.querySelector('#panel').innerText,noStrangerSAE=!before.includes('S.A.E.'),button=[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='What happened?');if(!button)throw Error('Resident menu missing what happened');button.click();const first=document.querySelector('#panel').innerText;
 const count=G.residentFacts.records().length;G.dialogue.ask(witness,'incident',key);const second=document.querySelector('#panel').innerText,sameFact=G.residentFacts.records().length===count;
 const m=G.population.memory(witness.rid);m.cash=500;const caseRecord=G.court.issue(witness.rid,'Failure to yield',47,{source:'camera',position:{x:22,z:22}});if(!caseRecord)throw Error('Actual court issue failed');G.court.pay(caseRecord);const caseFactKey='case:'+caseRecord.id+':ticket',ticket=G.dialogue.answer(witness,'legal',caseFactKey).text,payment=G.residentFacts.get(witness.rid,'legal').some(x=>x.kind==='payment');
 const post=G.social.state.posts.find(p=>p.key===key),poster=post&&G.residentAI.active.find(n=>n.rid===post.author),postLink=poster&&G.dialogue.answer(poster,'posts').text.includes(post.caption);
 // Start a real GOAP confrontation and advance its native director until the
 // fighting state is reached; resolve through actual police separation hook.
 document.querySelector('#panel').hidden=true;const loop=G.hooks.find(f=>f.toString().includes('T0+=dt'));
 loop(.05,0);const a=group[2],b=group[3];a.g.position.set(22,0,22);b.g.position.set(24.6,0,22);
 for(const n of [a,b]){n.angry=false;n.squat=false;n.activityOverride=null;n.encounterId=null;n.nextSocialAt=0;n.calling=false;n.down=0}
 const encounter=G.npcInteractions.start('conflict',a,b);if(!encounter)throw Error('Native confrontation did not start');
 for(let i=0;i<50&&!G.residentFacts.get(a.rid,'incident').some(f=>f.key==='fight:'+encounter.id);i++)loop(.15,i*.15);
 const fought=G.residentFacts.get(a.rid,'incident').some(f=>f.key==='fight:'+encounter.id);if(fought)G.npcInteractions.resolve(encounter.id,a.rid);
 const fight=G.dialogue.answer(a,'incident','fight:'+encounter.id).text;
 // Persist exactly these observed facts in a real save slot.
 const saved=G.writeSaveSlot(1),snap=G.saveSlots.load(1),persist=snap?.residentFacts?.rows?.some(f=>f.key===key)&&snap?.residentFacts?.rows?.some(f=>f.key===caseFactKey);
 const unrelated=G.dialogue.saeChoices({id:witness.rid,name:witness.name,persona:'geek'}).length===0;
 const p=G.places.phone.door;G.hero.position.set(p.x,0,p.z);G.doors.phone();
 const findBtn=pattern=>[...document.querySelectorAll('button')].find(b=>pattern.test(b.textContent)&&b.getBoundingClientRect().height>0);
 const ask=findBtn(/Ask what S\.A\.E\. stands for|Ask why it is called S\.A\.E\./i);if(!ask)throw Error('S.A.E. salesperson joke missing from shop');ask.click();const joke1=document.querySelector('#panel').innerText;
 const again=findBtn(/Ask for another explanation/i);if(!again)throw Error('No repeat-aware clerk choice');again.click();const joke2=document.querySelector('#panel').innerText;
 const visits=Object.values(G.s.saeDialogue||{}).some(v=>v.asked>=2);
 return{unseen,noStrangerSAE,first,second,sameFact,ticket,payment,postLink,fought,fight,persist,saved,unrelated,joke1,joke2,visits,identities:{witness:witness.name,driver:G.population.records[c.driverRecord.id].name}}
 });console.log(JSON.stringify(result,null,2));assert.ok(result.unseen&&result.noStrangerSAE&&result.sameFact);assert.match(result.first,/road collision/i);assert.match(result.second,/Like I said.*road collision/i);assert.match(result.ticket,/Failure to yield.*\$47.*paid/i);assert.ok(result.payment&&result.postLink);assert.ok(result.fought);assert.match(result.fight,/confrontation.*Officers separated/i);assert.ok(result.persist&&result.saved&&result.unrelated&&result.visits);assert.match(result.joke1,/Smart Ass Electronics/);assert.match(result.joke2,/Back for another explanation/);assert.notEqual(result.joke1,result.joke2);assert.deepEqual(errors,[]);console.log('PASS actual City collision witness, citation/payment, authored Buzz post, GOAP confrontation, save and repeat-aware S.A.E. clerk.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
