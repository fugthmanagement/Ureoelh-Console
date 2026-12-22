/* Murim Forge: professions (Mining / Blacksmithing), veins, recipe-driven forging, engraved martial arts, Qi-plus weapons,
   output slider, current-Qi replenishment, attunement, commissions and the undead colour rule.
   Pure logic. All state lives in s.forge (created on demand, so old saves keep loading). Never touches save/load code. */
(function(root){
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),R=n=>Math.round(n),ri=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const RANKS=[['Itoeh',0],['Mitoeh',100],['Estoch',500],['Kinueh',1000]],QUALITY=['Low','Mid','High','Peak'];
const ATTUNE=['Unattuned','Initial','Synchronized','Harmonized','Soul Resonance'];
const TRANSCENDENT=4,GOLD='#ffd24a';
/* ---------- data ---------- */
const ORES={iron:{n:'Iron Ore',lvl:1,pur:.55,qi:0,w:1},black:{n:'Black Iron',lvl:3,pur:.62,qi:.05,w:2},silver:{n:'Moon Silver',lvl:5,pur:.7,qi:.15,w:3},
 spirit:{n:'Spirit Iron',lvl:6,pur:.75,qi:.5,w:4,bad:['beast']},sky:{n:'Skysteel',lvl:8,pur:.85,qi:.7,w:6},heaven:{n:'Heavenly Ore',lvl:9,pur:.95,qi:1,w:9,bad:['iron']}};
const EXTRA={qistone:{n:'Qi Stone'},crystal:{n:'Spirit Crystal'},beast:{n:'Beast Bone'},special:{n:'Special Ingredient'},faction:{n:'Faction Material'}};
const MATNAME=id=>(ORES[id]||EXTRA[id]||{n:id}).n;
const RECIPES={
 sword:{n:'Sword',lvl:1,metals:['iron','black','silver','spirit','sky','heaven'],limits:{primary:[4,10],secondary:[0,3],qistone:[0,2],special:[0,1]},order:['primary','secondary','qistone','special'],
  bands:[[.2,.4],[.35,.55],[.55,.75],[.5,.65]],hammer:[['heavy',.8],['precision',.5],['edge',.5],['edge',.5],['spine',.6],['final',.4]],chan:3,fx:'balanced'},
 spear:{n:'Spear',lvl:2,metals:['iron','black','silver','spirit','sky','heaven'],limits:{primary:[5,12],secondary:[0,3],qistone:[0,2],special:[0,1]},order:['primary','secondary','qistone','special'],
  bands:[[.25,.45],[.4,.6],[.55,.75],[.5,.7]],hammer:[['heavy',.7],['spine',.6],['spine',.6],['spine',.6],['alternate',.5],['final',.4]],chan:3,fx:'reach'},
 dagger:{n:'Dagger',lvl:1,metals:['iron','black','silver','spirit','sky','heaven'],limits:{primary:[2,6],secondary:[0,2],qistone:[0,1],special:[0,1]},order:['primary','secondary','qistone','special'],
  bands:[[.2,.35],[.3,.5],[.5,.7],[.45,.6]],hammer:[['precision',.3],['precision',.3],['edge',.3],['edge',.3],['final',.3]],chan:2,fx:'swift'},
 staff:{n:'Staff',lvl:3,metals:['iron','black','silver','spirit','sky','heaven'],limits:{primary:[4,9],secondary:[1,4],qistone:[0,3],special:[0,2]},order:['primary','secondary','qistone','special'],
  bands:[[.2,.4],[.35,.6],[.5,.7],[.5,.65]],hammer:[['heavy',.6],['alternate',.5],['alternate',.5],['final',.4]],chan:5,fx:'channel'},
 armor:{n:'Armor',lvl:4,metals:['iron','black','silver','spirit','sky','heaven'],limits:{primary:[8,16],secondary:[1,4],qistone:[0,2],special:[0,2]},order:['primary','secondary','qistone','special'],
  bands:[[.25,.45],[.4,.6],[.55,.8],[.55,.7]],hammer:[['heavy',.9],['heavy',.9],['precision',.5],['spine',.6],['alternate',.6],['final',.4]],chan:2,fx:'guard'}};
const MINE_SKILLS=[[1,'Vein Sense'],[2,'Ore Appraisal'],[3,'Controlled Extraction'],[5,'Deep Mining'],[6,'Qi Resonance'],[7,'Vein Preservation'],[8,'Grand Extraction'],[10,'Heavenly Vein Breakthrough']];
const SMITH_SKILLS=[[1,'Temperature Control'],[2,'Metal Purification'],[3,'Billet Formation'],[4,'Hammer Precision'],[5,'Qi Infusion'],[6,'Ore Compatibility'],[7,'Weapon Patterning'],[8,'Weapon Tempering'],[9,'Spiritual Weapon Crafting'],[10,'Divine Forging']];
const TITLES=l=>l>=10?'Pure':l>=9?'Master candidate':l>=7?'Expert':l>=5?'Skilled':l>=3?'Junior':'Apprentice';
const IMPRINT={single:{n:'Single skill',cost:1},set:{n:'Skill set',cost:3},art:{n:'Complete martial art',cost:6,minSmith:7,minQuality:2},support:{n:'Support imprint',cost:1},sealed:{n:'Sealed art',cost:8,minSmith:9,minQuality:2}};
/* ---------- state ---------- */
function init(s){const f=s.forge=s.forge||{};f.v=1;f.prof=f.prof||{};for(const k of ['mining','smithing'])f.prof[k]=f.prof[k]||{learned:false,xp:0,lvl:0,pure:false,exam:0};
 f.mats=f.mats||{};f.faction=f.faction||{};f.veins=f.veins||[];f.weapons=f.weapons||[];f.cores=f.cores||[];f.market=f.market||{};f.comm=f.comm||[];f.log=f.log||[];f.seq=f.seq||1;f.clock=f.clock||0;
 f.lostMax=f.lostMax||0;f.ledger=f.ledger||{burned:0,out:0};sanitize(s,f);f.qiLog=f.qiLog||[];f.equipped=f.equipped??null;f.manuals=f.manuals||[];f.session=null;return f}
const log=(f,t)=>{f.log.push((f.log.length?'':'')+t);if(f.log.length>80)f.log.shift()};
const qlog=(f,e)=>{f.qiLog.push(e);if(f.qiLog.length>60)f.qiLog.shift()};
const stat=(s,k,n=1)=>{const f=init(s);f.stats=f.stats||{};f.stats[k]=(f.stats[k]||0)+n};
const bagAdd=(bag,id,n)=>{bag[id]=(bag[id]||0)+n;if(bag[id]<=0)delete bag[id]};
/* repair damaged or hand-edited data without discarding progress */
const num=(v,d=0)=>Number.isFinite(v)?v:d;
function sanitize(s,f){f=f||s.forge;let fixed=0;const fix=(o,k,d,lo=-Infinity,hi=Infinity)=>{const v=Math.max(lo,Math.min(hi,num(o[k],d)));if(v!==o[k]){o[k]=v;fixed++}};
 for(const k of ['mining','smithing']){const p=f.prof[k];if(!p||typeof p!=='object')f.prof[k]=p={learned:false,xp:0,lvl:0,pure:false,exam:0};fix(p,'xp',0,0);fix(p,'lvl',p.learned?1:0,0,10);fix(p,'exam',0,0)}
 for(const b of ['mats','faction','market']){if(!f[b]||typeof f[b]!=='object')f[b]={};for(const k of Object.keys(f[b]))if(!(f[b][k]>0)||!Number.isFinite(f[b][k])){delete f[b][k];fixed++}}
 if(!Array.isArray(f.veins))f.veins=[];f.veins=f.veins.filter(v=>v&&typeof v==='object'&&Number.isFinite(v.size));for(const v of f.veins){fix(v,'left',0,0,v.size);fix(v,'stability',50,0,100)}
 if(!Array.isArray(f.weapons))f.weapons=[];const seen=new Set();f.weapons=f.weapons.filter(w=>w&&typeof w==='object'&&!seen.has(w.id)&&seen.add(w.id));
 for(const w of f.weapons){fix(w,'invested',0,0);fix(w,'cap',w.invested,0);fix(w,'reserve',0,0,w.cap);fix(w,'cond',100,0,100);fix(w,'stage',0,0,4);fix(w,'q',0,0,3);fix(w,'out',30,1);if(!w.auto||typeof w.auto!=='object')w.auto={on:false,target:1,floor:0};if(!Array.isArray(w.imprints))w.imprints=[];if(!Array.isArray(w.history))w.history=[];if(!w.stats)w.stats={attack:5,pen:3,dur:50,eff:1,chan:2};w.rank=rankOf(w.invested);w.rankName=RANKS[w.rank][0]}
 if(f.equipped!=null&&!f.weapons.some(w=>w.id===f.equipped))f.equipped=null;if(!Array.isArray(f.cores))f.cores=[];if(!Array.isArray(f.comm))f.comm=[];if(!Array.isArray(f.manuals))f.manuals=[];
 fix(f,'lostMax',0,0);fix(f,'seq',1,1);f.fixed=(f.fixed||0)+fixed;return fixed}
/* ---------- professions ---------- */
const need=l=>R(80*Math.pow(l,1.55)),masteryNeed=m=>R(600*Math.pow(m,1.35));
const MINE_MASTERY=['Heavenly Prospecting','Spirit Vein Reading','Deep Earth Extraction','Ore Preservation','Grandmaster Yield','Heavenly Vein Breakthrough'];
const SMITH_MASTERY=['Perfect Temperature','Material Harmony','Limit Break','Qi Imprint','Divine Tempering','Soul Reforging','Heavenly Forge'];
/* Teachers set a ceiling: a Level 2 teacher cannot take you past Level 2 and only a Level 10 teacher can examine you. */
const TEACHERS={2:{n:'Village teacher',cost:20,need:0},5:{n:'Master of the craft',cost:150,need:0},8:{n:'Guild elder',cost:600,proof:2},10:{n:'Pure Master',cost:2000,proof:5}};
const proof=(s,prof)=>prof==='smithing'?init(s).comm.filter(c=>c.state==='done').length:init(s).sold||0;
function learn(s,prof){const f=init(s),p=f.prof[prof];if(!p)return {ok:false,reason:'Unknown profession'};if(p.learned)return {ok:false,reason:'Already learned'};if(s.silver<20)return {ok:false,reason:'Tuition is 20 silver'};s.silver-=20;p.learned=true;p.lvl=1;p.xp=0;p.teacher=2;log(f,'Learned '+prof);return {ok:true}}
function findTeacher(s,prof,tier){const f=init(s),p=f.prof[prof],T=TEACHERS[tier];if(!p||!p.learned)return {ok:false,reason:'Learn the profession first'};if(!T)return {ok:false,reason:'No such teacher'};if((p.teacher||2)>=tier)return {ok:false,reason:'You already have a teacher of that level'};if(tier>(p.teacher||2)&&tier>5&&p.lvl<tier-2)return {ok:false,reason:'Reach level '+(tier-2)+' first'};
 if(T.proof&&proof(s,prof)<T.proof)return {ok:false,reason:'Complete '+T.proof+(prof==='smithing'?' commissions':' ore sales')+' as proof first'};if(s.silver<T.cost)return {ok:false,reason:'Needs '+T.cost+' silver'};s.silver-=T.cost;p.teacher=tier;log(f,T.n+' now teaches your '+prof);return {ok:true}}
const ceiling=(s,prof)=>Math.min(9,init(s).prof[prof].teacher||2);
function addXp(s,prof,xp){const f=init(s),p=f.prof[prof];if(!p.learned)return null;if(p.pure){p.mxp=(p.mxp||0)+xp;const max=(prof==='mining'?MINE_MASTERY:SMITH_MASTERY).length;let up=0;while((p.mastery||1)<max&&p.mxp>=masteryNeed(p.mastery||1)){p.mxp-=masteryNeed(p.mastery||1);p.mastery=(p.mastery||1)+1;up++}return {up,mastery:p.mastery}}
 p.xp+=xp;let up=0;const cap=ceiling(s,prof);while(p.lvl<cap&&p.lvl<9&&p.xp>=need(p.lvl)){p.xp-=need(p.lvl);p.lvl++;up++}if(p.lvl>=cap&&p.xp>need(p.lvl))p.xp=need(p.lvl);return {up,lvl:p.lvl,capped:p.lvl>=cap}}
/* Level 10 is a practical exam, judged by a Level 10 teacher, with the spec's pass rules. */
function startExam(s,prof){const f=init(s),p=f.prof[prof];if(!p.learned||p.lvl<9)return {ok:false,reason:'Reach level 9 first'};if(p.pure)return {ok:false,reason:'Already promoted'};if((p.teacher||2)<10)return {ok:false,reason:'Only a Level 10 teacher can examine you'};f.exam={prof,at:s.day||1};return {ok:true,rules:prof==='mining'?'Extract a fragile Qi-rich vein at 85%+ purity without fracturing it':'Forge a High or Peak blade with no catastrophic defect'}}
function finishExam(s,prof,passed){const f=init(s),p=f.prof[prof];f.exam=null;p.exam++;if(!passed)return {ok:false,reason:'Exam failed: try again'};p.lvl=10;p.pure=true;p.mastery=1;p.mxp=0;stat(s,'promoted');log(f,'Promoted to Pure '+(prof==='mining'?'Miner':'Blacksmith'));return {ok:true,promoted:true}}
const examVein=()=>({id:'exam',ore:'spirit',size:8,left:8,purity:.9,stability:45,rarity:4,qi:.8,depth:1,regen:0,need:1,exam:true});
function promote(s,prof,res){const f=init(s);if(!f.exam||f.exam.prof!==prof)return {ok:false,reason:'Start the exam with a Level 10 teacher first'};const ok=prof==='mining'?res.purity>=.85&&!res.fractured:res.quality>=2&&!res.catastrophic;return finishExam(s,prof,ok)}
const masteryList=(s,prof)=>{const p=init(s).prof[prof];return p.pure?(prof==='mining'?MINE_MASTERY:SMITH_MASTERY).slice(0,p.mastery||1):[]};
const skills=(s,prof)=>{const p=init(s).prof[prof];return (prof==='mining'?MINE_SKILLS:SMITH_SKILLS).filter(k=>p.learned&&p.lvl>=k[0]).map(k=>k[1]).concat(masteryList(s,prof))};
const has=(s,prof,name)=>skills(s,prof).includes(name);
const title=(s,prof)=>{const p=init(s).prof[prof];if(!p.learned)return 'Untrained';return p.pure?(prof==='mining'?'Pure Miner':'Pure Blacksmith')+' (mastery '+(p.mastery||1)+')':TITLES(p.lvl)+(prof==='mining'?' Miner':' Smith')};
/* ---------- mining ---------- */
function makeVein(rng,tier,id){const keys=Object.keys(ORES).filter(k=>ORES[k].lvl<=Math.max(1,tier+1)),ore=keys[Math.min(keys.length-1,Math.floor(Math.pow(rng(),1.6)*keys.length))],o=ORES[ore];
 return {id,ore,size:ri(rng,12,40)+tier*4,left:0,purity:clamp(o.pur+(rng()-.5)*.2),rarity:o.w,stability:R(60+rng()*40),qi:+(o.qi*(.6+rng()*.8)).toFixed(2),depth:ri(rng,1,3+tier),regen:o.w>=6?0:.02,need:o.lvl,claim:null,init:true}}
function ensureVeins(s,rng=Math.random){const f=init(s);if(f.veins.length)return f.veins;for(let i=0;i<8;i++){const v=makeVein(rng,i%5,f.seq++);v.left=v.size;f.veins.push(v)}return f.veins}
function survey(s,vein){const p=init(s).prof.mining,sense=has(s,'mining','Vein Sense'),app=has(s,'mining','Ore Appraisal');return {ore:MATNAME(vein.ore),canMine:p.learned&&p.lvl>=vein.need&&(vein.depth<=2||has(s,'mining','Deep Mining')),size:sense?vein.left:null,purity:app?+vein.purity.toFixed(2):null,qi:has(s,'mining','Qi Resonance')?vein.qi:null,stability:vein.stability,left:vein.left,depth:vein.depth}}
/* hits: accuracy 0..1 of each slider strike. position: opening force band accuracy 0..1 */
/* inp = {survey,pos,extract,recover} accuracies 0..1 (legacy: array of hit accuracies + position). score = .15 survey + .25 pos + .40 extract + .20 recover */
function mine(s,vein,inp,position=1,rng=Math.random){const f=init(s),p=f.prof.mining;if(!p.learned)return {ok:false,reason:'Learn Mining first'};if(!vein.exam&&p.lvl<vein.need)return {ok:false,reason:'Needs mining level '+vein.need};if(vein.depth>2&&!has(s,'mining','Deep Mining'))return {ok:false,reason:'Needs Deep Mining'};if(vein.left<=0)return {ok:false,reason:'Vein is exhausted'};
 const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:.5,st=Array.isArray(inp)?{survey:.8,pos:position,extract:avg(inp),recover:avg(inp)}:inp,
  score=clamp(.15*clamp(st.survey)+.25*clamp(st.pos)+.40*clamp(st.extract)+.20*clamp(st.recover)),perfect=score>=.9,fractured=score<.7,acc=score;
 let y=R((1+p.lvl*.35+(has(s,'mining','Grand Extraction')?2:0)+(has(s,'mining','Grandmaster Yield')?2:0))*(.4+acc*1.2)*(1+(s.strength||10)/80))+(perfect?1:0);y=Math.max(fractured?1:2,Math.min(y,vein.left));if(vein.left<2)y=vein.left;
 const dmg=R((1-acc)*30*(has(s,'mining','Vein Preservation')?.5:1)*(has(s,'mining','Controlled Extraction')?.8:1)*(has(s,'mining','Ore Preservation')?.6:1)+(fractured?10:0));vein.stability=Math.max(0,vein.stability-dmg);
 let collapsed=false;if(vein.stability<=0&&acc<.5){collapsed=true;y=Math.min(y,1);vein.left=Math.max(0,vein.left-Math.max(1,R(vein.left*.4)))}
 vein.left=Math.max(0,vein.left-y);
 const pur=clamp(vein.purity+(acc-.76)*.12+(perfect?.06:0)-(fractured?.15:0)+(has(s,'mining','Controlled Extraction')?.03:0)),bonus=perfect&&rng()<.35?1:0;
 if(vein.exam){const done=!f.exam||f.exam.prof!=='mining'?null:promote(s,'mining',{purity:pur,fractured:fractured||collapsed});return {ok:true,exam:true,yield:y,purity:pur,perfect,fractured,collapsed,promotion:done}}
 if(y>0){bagAdd(f.mats,vein.ore+'|'+R(pur*100),y);stat(s,'mined',y)}
 let extra=null;if(bonus&&vein.qi>0.1){bagAdd(f.mats,'qistone',1);extra='qistone'}else if(bonus){bagAdd(f.mats,vein.ore+'|'+R(pur*100),1)}
 if(has(s,'mining','Heavenly Vein Breakthrough')&&rng()<.03&&f.veins.length<16){const nv=makeVein(rng,5,f.seq++);nv.left=nv.size;f.veins.push(nv);log(f,'A hidden deposit is revealed!')}
 const xp=addXp(s,'mining',R(6+y*1.5+(perfect?6:0)));log(f,'Mined '+y+' '+MATNAME(vein.ore)+' @'+R(pur*100)+'%'+(collapsed?' (vein fractured)':fractured?' (fractured)':''));
 return {ok:true,yield:y,purity:pur,perfect,fractured,collapsed,extra,xp,left:vein.left,score}}
function veinTick(s,dt,rng=Math.random){const f=init(s);f.clock+=dt;for(const v of f.veins){if(v.regen>0&&v.left<v.size&&v.stability>=30)v.left=Math.min(v.size,v.left+v.regen*dt*.1);if(v.stability<100)v.stability=Math.min(100,v.stability+dt*.05)}
 if(f.clock>=45){f.clock=0;const miner=(s.npcs||[]).filter(n=>n&&n.job==='Miner'&&n.dead!==1&&(root.MurimCore?root.MurimCore.living(n):true));
  for(const n of miner.slice(0,3)){const v=f.veins.find(v=>v.left>0&&v.need<=3);if(!v)break;const y=Math.min(v.left,ri(rng,1,2));v.left-=y;v.stability=Math.max(0,v.stability-1);bagAdd(f.market,v.ore,y)}
  if(f.veins.filter(v=>v.left>0).length<5){const v=makeVein(rng,ri(rng,0,4),f.seq++);v.left=v.size;f.veins.push(v);if(f.veins.length>14)f.veins=f.veins.filter(v=>v.left>0||v.regen>0)}}}
/* ---------- materials & storage ---------- */
const matBase=id=>String(id).split('|')[0],matPur=id=>(String(id).split('|')[1]|0)/100||.5;
function count(bag,base){let n=0;for(const k in bag)if(matBase(k)===base)n+=bag[k];return n}
function takeMat(bag,base,n){let left=n,pur=0,taken=0;for(const k of Object.keys(bag).filter(k=>matBase(k)===base).sort((a,b)=>matPur(b)-matPur(a))){const t=Math.min(left,bag[k]);pur+=matPur(k)*t;taken+=t;bag[k]-=t;left-=t;if(bag[k]<=0)delete bag[k];if(!left)break}return {taken,purity:taken?pur/taken:0}}
function stock(s,where){const f=init(s);return where==='faction'?f.faction:f.mats}
function factionAccess(s,action){return !!(s.sect||s.faction)&&(s.factionRank===undefined||s.factionRank>=0)}
function deposit(s,base,n){const f=init(s);if(!factionAccess(s))return {ok:false,reason:'You need a faction'};if(count(f.mats,base)<n)return {ok:false,reason:'Not enough'};const t=takeMat(f.mats,base,n);bagAdd(f.faction,base+'|'+R(t.purity*100),t.taken);log(f,'AUDIT deposit '+t.taken+' '+MATNAME(base));return {ok:true}}
function withdraw(s,base,n){const f=init(s);if(!factionAccess(s))return {ok:false,reason:'Permission required'};if(count(f.faction,base)<n)return {ok:false,reason:'Faction storage short'};const t=takeMat(f.faction,base,n);bagAdd(f.mats,base+'|'+R(t.purity*100),t.taken);log(f,'AUDIT withdraw '+t.taken+' '+MATNAME(base));return {ok:true}}
/* ---------- forging ---------- */
const meltSkill=s=>(has(s,'smithing','Temperature Control')?.1:0)+(has(s,'smithing','Metal Purification')?.05:0);
/* samples: slider 0..1 values evenly across the melt. Returns score 0..1 and fault flags. */
const PROCS={1:{p:0,w:1,h:0,o:1},2:{p:.12,w:.85,h:3,o:1.15},3:{p:.04,w:.74,h:3,o:1.3},5:{p:.01,w:.58,h:4,o:1.6},10:{p:.001,w:.38,h:6,o:2.35}};
function meltScore(recipe,samples,s,mult=1){const PR=PROCS[mult]||PROCS[1],R_=recipe.bands.map(([lo,hi])=>{const c=(lo+hi)/2,hw=(hi-lo)/2*PR.w*((s&&has(s,'smithing','Perfect Temperature'))?1.3:1);return [c-hw,c+hw]}),n=samples.length;if(!n)return {score:0,cold:1,hot:0,unstable:0,severe:true};let good=0,cold=0,hot=0,sevH=0;const dev=[];
 samples.forEach((v,i)=>{const [lo,hi]=R_[Math.min(3,Math.floor(i*4/n))],pad=.05+(s?meltSkill(s):0);if(v>=lo-pad&&v<=hi+pad)good++;else if(v<lo){cold++;dev.push(lo-v)}else{hot++;dev.push(v-hi);if(v>hi+.28/PR.o)sevH++}});
 let jitter=0;for(let i=1;i<n;i++)jitter+=Math.abs(samples[i]-samples[i-1]);jitter/=Math.max(1,n-1);
 return {score:clamp(good/n-jitter*.2),cold:cold/n,hot:hot/n,unstable:jitter>.18?jitter:0,severe:sevH/n>.25||cold/n>.6}}
function limitsFor(s,recipe,mult=1){const L={};for(const k in recipe.limits)L[k]=[recipe.limits[k][0],R(recipe.limits[k][1]*mult)];return L}
function rollProc(s,rng=Math.random){if(!has(s,'smithing','Billet Formation'))return 1;const b=has(s,'smithing','Limit Break')?1:.6,r=rng();return r<PROCS[10].p*b?10:r<(PROCS[10].p+PROCS[5].p)*b?5:r<(PROCS[10].p+PROCS[5].p+PROCS[3].p)*b?3:r<(PROCS[10].p+PROCS[5].p+PROCS[3].p+PROCS[2].p)*b?2:1}
/* steps: ordered list of {slot,mat,qty}. Validates limits per material slot, order, compatibility. Does NOT consume. */
function checkPour(s,recipe,steps,mult=1,where=null){const f=init(s),L=limitsFor(s,recipe,mult),tot={},errors=[],warns=[];let penalty=0,lastIdx=-1,metals=new Set(),mats={};
 for(const st of steps){const idx=recipe.order.indexOf(st.slot);if(idx<0){errors.push('Unknown slot '+st.slot);continue}if(idx<lastIdx){penalty+=.08;warns.push('Ingredient order: '+st.slot+' added too late')}lastIdx=Math.max(lastIdx,idx);
  tot[st.slot]=(tot[st.slot]||0)+st.qty;const key=st.slot+'|'+st.mat;mats[key]=(mats[key]||0)+st.qty;if(st.slot==='primary'||st.slot==='secondary'){if(!recipe.metals.includes(st.mat))errors.push(MATNAME(st.mat)+' cannot be used in a '+recipe.n);metals.add(st.mat)}}
 for(const slot in L){const [lo,hi]=L[slot],t=tot[slot]||0;if(t>hi)errors.push(slot+' limit '+hi+' (selected '+t+')');if(t<lo)errors.push(slot+' needs at least '+lo)}
 for(const m of metals){const bad=ORES[m]?.bad||[];for(const b of bad)if(metals.has(b)){penalty+=.1;warns.push(MATNAME(m)+' conflicts with '+MATNAME(b))}}
 const bags=[];const src=where==='faction'?f.faction:f.mats,use={};for(const k in mats){const mat=k.split('|')[1];use[mat]=(use[mat]||0)+mats[k]}
 for(const m in use)if(count(src,m)<use[m])errors.push('Missing '+MATNAME(m)+' ('+count(src,m)+'/'+use[m]+')');
 return {ok:!errors.length,errors,warns,penalty,use,totals:tot,limits:L}}
function hammerScore(recipe,hits,mult=1){const need=recipe.hammer.length+(PROCS[mult]||PROCS[1]).h;let sum=0,sev=0,bad=0;for(let i=0;i<need;i++){const h=hits[i]??0;sum+=h;if(h<.15)sev++;else if(h<.5)bad++}return {score:sum/need,severe:sev,minor:bad,missed:Math.max(0,need-hits.length)}}
function qualityIdx(score){return score<.45?0:score<.72?1:score<.9?2:3}
const rankOf=inv=>{let r=0;for(let i=0;i<RANKS.length;i++)if(inv>=RANKS[i][1])r=i;return r};
const rankName=inv=>RANKS[rankOf(inv)][0];
const qiFloor=s=>root.MurimCore&&root.MurimCore.qiFloor?root.MurimCore.qiFloor(s):R(120*Math.pow(1.75,(s.realm||0)+(s.stage||0)/4));
const hardFloor=s=>Math.max(100,R(.35*qiFloor(s)));const safeInvest=s=>Math.max(0,Math.floor((s.maxQi||0)-hardFloor(s)));
function channelCap(s,w){const p=init(s).prof.smithing;return 2+w.q*2+Math.floor(p.lvl/3)+(has(s,'smithing','Divine Forging')?2:0)+Math.floor((w.invested||0)/500)+(w.rtype==='staff'?2:0)}
/* imprint = {kind, name, skills:[ids], source:'learned'|'manual'|'authorized', manualId} */
function imprintCheck(s,w,imp,smithLvl){const k=IMPRINT[imp.kind];if(!k)return {ok:false,reason:'Unknown imprint kind'};const f=init(s),lvl=smithLvl??f.prof.smithing.lvl;
 if(k.minSmith&&lvl<k.minSmith)return {ok:false,reason:k.n+' needs smith level '+k.minSmith};if(k.minQuality!==undefined&&w.q<k.minQuality)return {ok:false,reason:k.n+' needs a '+QUALITY[k.minQuality]+'+ weapon'};
 if(imp.source==='authorized'){if(!f.manuals.some(m=>m.id===imp.manualId&&m.licensed))return {ok:false,reason:'No licence for that manual'}}
 else{const known=s.learned||[];for(const id of imp.skills||[])if(!known.includes(id))return {ok:false,reason:'You have not learned that skill; owning a manual is not mastery'}}
 const used=(w.imprints||[]).reduce((a,i)=>a+IMPRINT[i.kind].cost,0);if(used+k.cost>channelCap(s,w))return {ok:false,reason:'Channel capacity '+(used+k.cost)+'/'+channelCap(s,w)};return {ok:true,cost:k.cost}}
/* Full forging job. job = {recipe, where, steps, melt:[samples], hammer:[acc], mult, qi, imprints:[...], name, procMult}
   Everything is validated first, then materials/Qi are consumed once. */
function forge(s,job,rng=Math.random){const f=init(s),p=f.prof.smithing;if(!p.learned)return {ok:false,reason:'Learn Blacksmithing first'};const rec=RECIPES[job.recipe];if(!rec)return {ok:false,reason:'Unknown recipe'};if(p.lvl<rec.lvl)return {ok:false,reason:rec.n+' needs smith level '+rec.lvl};
 const mult=job.mult||1,pour=checkPour(s,rec,job.steps||[],mult,job.where);if(!pour.ok)return {ok:false,reason:pour.errors[0],errors:pour.errors};
 const qi=Math.max(0,Math.floor(job.qi||0));if(qi>safeInvest(s))return {ok:false,reason:'Safe limit: you can invest at most '+safeInvest(s)+' Qi (floor '+hardFloor(s)+')'};
 const preview=[];const dummy={q:0,rtype:job.recipe,invested:qi,imprints:[]};
 // consume materials ONCE (after preview/validation)
 const bag=job.where==='faction'?f.faction:f.mats;let purSum=0,purN=0,metalUnits=0,qiStones=0;const consumed={};
 for(const m in pour.use){const t=takeMat(bag,m,pour.use[m]);consumed[m]=t.taken;if(ORES[m]){purSum+=t.purity*t.taken;purN+=t.taken;metalUnits+=t.taken}if(m==='qistone')qiStones+=t.taken}
 const melt=meltScore(rec,job.melt||[],s,mult),ham=hammerScore(rec,job.hammer||[],mult),purity=purN?purSum/purN:.5,cmplx=Math.max(1,1+(mult-1)*.06);
 let score=melt.score*.32+clamp(1-pour.penalty)*.2+ham.score*.3+purity*.18;score=clamp(score/cmplx+(p.lvl-1)*.008+(job.quench!=null?(num(job.quench,.5)-.5)*.08:0));
 const sev=(melt.severe?1:0)+ham.severe+(ham.missed>1?1:0),catastrophic=sev>=3||ham.score<.15||(melt.severe&&ham.score<.35);
 let serious=!catastrophic&&sev>=1;
 // Qi is invested at the moment of casting (permanent, debit once)
 s.maxQi-=qi;s.qi=Math.min(s.qi,s.maxQi);f.lostMax+=qi;qlog(f,{t:'invest',amt:qi,from:'maxQi',max:s.maxQi});
 const xpGain=R(15+rec.lvl*6+score*20);
 if(catastrophic){const back={};const rate=(.15+p.lvl*.02+(has(s,'smithing','Metal Purification')?.1:0)),cap=.5;for(const m in consumed)if(ORES[m]){const g=Math.min(Math.floor(consumed[m]*Math.min(cap,rate)),consumed[m]-1);if(g>0){bagAdd(bag,m+'|'+R(purity*70),g);back[m]=g}}
  let core=null;if(qi>0){core={id:f.seq++,qi,recipe:job.recipe,by:s.name||'You'};f.cores.push(core)}const scrap={salvaged:back,core};log(f,'Forge FAILED: '+rec.n+' destroyed'+(core?' (core holds '+qi+' Qi)':''));if(f.exam&&f.exam.prof==='smithing')finishExam(s,'smithing',false);addXp(s,'smithing',R(xpGain/3));return {ok:true,failed:true,destroyed:true,...scrap,melt,ham}}
 let q=qualityIdx(score);if(serious)q=Math.max(0,q-1);
 const w=makeWeapon(s,{name:job.name,rtype:job.recipe,rec,q,invested:qi,melt,ham,purity,qiStones,serious,score,rng,penalty:pour.penalty,ores:Object.keys(consumed).filter(k=>ORES[k])});
 const placed=[],rejected=[];for(const imp of job.imprints||[]){const c=imprintCheck(s,w,imp);if(!c.ok){rejected.push(imp.name+': '+c.reason);continue}
  // poor hammer work can corrupt an imprint; final temper stabilises it
  const risk=clamp(.45-ham.score*.45-(has(s,'smithing','Weapon Tempering')?.1:0));if(rng()<risk){rejected.push(imp.name+': imprint failed');continue}w.imprints.push({kind:imp.kind,name:imp.name,skills:(imp.skills||[]).slice(),source:imp.source,manualId:imp.manualId});placed.push(imp.name)}
 f.weapons.push(w);stat(s,'forged');if(w.q>=2)stat(s,'fine');addXp(s,'smithing',xpGain);let promotion=null;if(f.exam&&f.exam.prof==='smithing')promotion=promote(s,'smithing',{quality:w.q,catastrophic:false});log(f,'Forged '+w.name+' ('+w.rankName+' '+QUALITY[w.q]+')');
 return {ok:true,weapon:w,melt,ham,pour,placed,rejected,serious,xpGain,promotion}}
function makeWeapon(s,o){const f=init(s),rt=o.rtype,q=o.q,mat=o.purity,eff=+(1+.1*q+(has(s,'smithing','Weapon Tempering')?.05:0)).toFixed(2);const base=R((8+o.rec.lvl*2)*(1+q*.3)*(.6+mat));
 const w={id:f.seq++,name:o.name||(MATNAME(o.ores[0]||'iron')+' '+o.rec.n),rtype:rt,q,invested:o.invested,cap:o.invested,reserve:o.invested,creator:s.name||'You',creatorId:'player',owner:'player',attuned:null,stage:0,progress:0,
  cond:100-(o.serious?15:0),unstable:!!o.serious,imprints:[],history:[{t:'forged',by:s.name||'You',day:s.day||1,qi:o.invested,materials:o.ores}],
  stats:{attack:base,pen:R(base*(.4+mat*.4)),dur:R(60+q*40+mat*60-(o.serious?20:0)),eff,chan:o.rec.chan,res:R(base*(.6+mat+q*.4)),stab:R(55+q*14+mat*25-(o.serious?15:0)-o.penalty*60),fx:o.rec.fx},min:1,max:Math.max(1,R(o.invested/2)),special:null,auto:{on:false,target:1,floor:0},out:30,fx:o.rec.fx};
 w.rank=rankOf(w.invested);w.rankName=RANKS[w.rank][0];w.price=price(w);
 if(w.rank>=3&&q>=2&&o.rng()<.5){w.special={rejects:true,minRealm:w.rank+1,element:['fire','ice','thunder','wind'][ri(o.rng,0,3)]};w.hostility=+(.2+o.rng()*.6).toFixed(2)};return w}
function price(w){return R((w.stats.attack+w.stats.pen+w.stats.dur/4)*(1+w.q*.8)*(1+w.rank*.9)+w.invested*.4)}
/* Conservation ledger: maxQi + weapon reserves capacity + cores + burned + sold-away stays constant across every forge operation */
const ledgerSum=s=>{const f=init(s);return Math.round(s.maxQi+f.weapons.reduce((a,w)=>a+w.cap,0)+f.cores.reduce((a,c)=>a+c.qi,0)+f.ledger.burned+f.ledger.out)};
/* ---------- Qi-plus, output slider, replenishment ---------- */
function invest(s,w,amt){amt=Math.floor(amt);if(amt<=0)return {ok:false,reason:'Invalid amount'};if(amt>safeInvest(s))return {ok:false,reason:'Safe limit: at most '+safeInvest(s)+' Qi (hard floor '+hardFloor(s)+')'};const f=init(s);s.maxQi-=amt;s.qi=Math.min(s.qi,s.maxQi);f.lostMax+=amt;w.invested+=amt;w.cap+=amt;w.reserve+=amt;w.rank=rankOf(w.invested);w.rankName=RANKS[w.rank][0];w.price=price(w);w.max=Math.max(w.max,Math.round(w.cap/2));qlog(f,{t:'invest',w:w.id,amt});return {ok:true,max:s.maxQi,invested:w.invested}}
const outputLimits=w=>({min:w.min||1,max:Math.min(w.max||w.cap,w.cap)});
const outputCost=(w,out)=>{const l=outputLimits(w);return clamp(Math.round(out),l.min,l.max)};
function effect(w,out){return +(w.stats.eff*Math.pow(Math.max(1,out),.7)/6).toFixed(2)}   // diminishing returns: max output is never automatically optimal
function accessible(s,w,who='player'){return w.attuned===who&&w.stage>=1&&w.owner===who&&!(w.unstable&&w.stage<2&&false)}
function beginStrike(s){const f=init(s);f.pending=1;const w=f.weapons.find(w=>w.id===f.equipped);if(!w||!accessible(s,w)||s.weapon==='Unarmed')return null;const rj=rejection(s,w);if(rj===1||rj===3){f.pending=1;return {w,spent:0,refused:true}}const out=outputCost(w,w.out);if(w.reserve<out)return {w,spent:0,empty:true};if(rj===2){s.qi=Math.max(0,s.qi-Math.ceil(s.qi*(.08+Math.random()*.07)));f.instab=8}
 w.reserve-=out;w.cond=Math.max(0,w.cond-.05);f.pending=(1+effect(w,out)*(w.stage>=3?1.15:1)*(w.cond<20?.5:1))*(f.instab>0?.8:1);qlog(f,{t:'spend',w:w.id,amt:out,reserve:w.reserve});return {w,spent:out}}
const strikeMult=s=>{const p=s.forge&&s.forge.pending;return p>1?p:1};
/* Replenish from the wielder's CURRENT Qi only, never max. Debit once, credit once. */
function refill(w,src,rate){if(!w.auto.on||w.reserve>=w.cap)return {amt:0,why:w.auto.on?'full':'off'};const goal=Math.min(w.cap,Math.round(w.cap*clamp(w.auto.target))),need=goal-w.reserve;if(need<=0)return {amt:0,why:'at target'};
 const avail=Math.max(0,Math.floor(src.qi-(w.auto.floor||0)));if(avail<=0)return {amt:0,why:'safety floor'};const amt=Math.min(need,avail,Math.max(1,Math.floor(rate)));src.qi-=amt;w.reserve+=amt;return {amt,why:'ok'}}
function manualRefill(s,w,amt){const free=w.cap-w.reserve,a=Math.min(Math.floor(amt),free,Math.floor(s.qi));if(a<=0)return {ok:false,reason:free<=0?'Reserve full':'No current Qi'};s.qi-=a;w.reserve+=a;qlog(init(s),{t:'refill',w:w.id,amt:a,src:'manual'});return {ok:true,amt:a}}
function weaponTick(s,dt){const f=init(s);for(const w of f.weapons){if(!w.auto.on)continue;let src=null;if(w.owner==='player'&&w.attuned==='player'&&!s.paused)src=s;else if(typeof w.owner==='number'){const n=(s.npcs||[]).find(n=>n.id===w.owner);if(n&&typeof n.qi==='number'&&n.dead!==1)src=n}if(!src)continue;
  const before=w.reserve,r=refill(w,src,Math.max(1,w.cap*.02)*dt);if(r.amt>0)qlog(f,{t:'refill',w:w.id,amt:r.amt,src:w.owner==='player'?'player':'npc'+w.owner,from:before,to:w.reserve});else if(r.why==='safety floor'&&w.paused!==r.why){qlog(f,{t:'pause',w:w.id,why:r.why})}w.paused=r.amt>0?null:r.why}}
/* ---------- attunement ---------- */
const stageCap=(s,w)=>{const r=s.realm||0;let c=1;if(r>=w.rank)c=2;if(r>=w.rank+2&&w.q>=1)c=3;if(r>=w.rank+4&&w.q>=2)c=4;return w.unstable?Math.min(c,2):c};
const activeCap=s=>1+Math.floor((s.realm||0)/2);
/* Option C: severity = min(1, realmGap*.35 + affinityMismatch*.35 + hostility*.30). 0 none, 1 refuse (A), 2 backlash (B), 3 both (C) */
function severity(s,w,who='player'){if(!w.special||!w.special.rejects)return (w.hostility||0)>=.3?Math.min(1,(w.hostility||0)*.3):0;const r=who==='player'?(s.realm||0):who,gap=clamp((w.special.minRealm-r)/Math.max(1,w.special.minRealm)),mis=who==='player'&&s.element&&w.special.element?(s.element===w.special.element?0:1):.5;return Math.min(1,gap*.35+mis*.35+(w.hostility||0)*.30)}
function rejection(s,w,who='player'){const v=severity(s,w,who);return v<.25?0:v<.55?1:v<.8?2:3}
function attuneCost(w){return 20*(w.rank+1)*(1+w.q*.25)}
function beginAttune(s,w,who='player'){const f=init(s);if(w.owner!==who)return {ok:false,reason:'Not your weapon'};if(w.attuned&&w.attuned!==who)return {ok:false,reason:'Bound to another wielder: release or sever first'};if(w.attuned===who)return {ok:false,reason:'Already attuned'};
 const rej=rejection(s,w,who);w.attuning={who,progress:w.releasedBonus?30:0,rej};w.releasedBonus=false;return {ok:true,rejection:rej}}
/* One attunement attempt: costs time (caller passes dt seconds) and current Qi. Failure never destroys the weapon. */
function attuneStep(s,w,dt=5,rng=Math.random){const a=w.attuning;if(!a)return {ok:false,reason:'Begin attunement first'};const cost=Math.ceil(attuneCost(w)*dt/5);if(s.qi<cost)return {ok:false,reason:'Need '+cost+' Qi'};s.qi-=cost;
 const rl=(s.realm||0),aff=clamp(.55+rl*.05-w.rank*.12+(has(s,'smithing','Ore Compatibility')?.08:0)-(w.unstable?.15:0)-(w.cond<30?.1:0)+(w.creatorId==='player'?.1:0)),r=rng();
 if(r>aff){if(a.rej>=2&&r>.85){const pc=a.rej>=3?.2:.08+rng()*.07;s.qi=Math.max(0,s.qi-Math.ceil(s.qi*pc));if(a.rej>=3)s.stun=2;a.progress=Math.max(0,a.progress-20);return {ok:true,backlash:true,progress:a.progress}}a.progress=Math.max(0,a.progress-8);return {ok:true,backlash:false,failed:true,progress:a.progress}}
 a.progress+=Math.max(8,R(34*aff*dt/5));if(a.progress>=100){stat(s,'attuned');w.attuning=null;w.attuned=a.who;w.stage=Math.max(w.stage,1);w.history.push({t:'attuned',who:a.who,day:s.day||1});return {ok:true,done:true,stage:w.stage}}return {ok:true,progress:a.progress}}
function advanceStage(s,w){if(w.attuned!=='player')return {ok:false,reason:'Attune first'};const cap=stageCap(s,w);if(w.stage>=cap)return {ok:false,reason:w.stage>=4?'Already Soul Resonance':'Cultivation or craft too low for the next stage (cap '+ATTUNE[cap]+')'};const rej=rejection(s,w);if(rej>=1&&w.stage>=1)return {ok:false,reason:'The weapon refuses advanced synchronization'};
 const fe=init(s);if(w.stage>=2){const act=fe.weapons.filter(x=>x.attuned==='player'&&x.stage>=3&&x!==w).length;if(act>=activeCap(s)&&w.stage+1>=3)return {ok:false,reason:'Active attunement limit '+activeCap(s)}}
 const cost=Math.ceil(attuneCost(w)*(w.stage+1)*2);if(s.qi<cost)return {ok:false,reason:'Need '+cost+' Qi'};s.qi-=cost;w.stage++;w.history.push({t:'stage',stage:ATTUNE[w.stage]});return {ok:true,stage:w.stage}}
const release=(s,w)=>{if(w.attuned!=='player')return {ok:false};w.attuned=null;w.stage=0;w.attuning=null;w.releasedBonus=true;w.history.push({t:'released'});return {ok:true}};
function sever(s,w,rng=Math.random){if(!w.attuned||w.attuned==='player')return {ok:false,reason:'Nothing to sever'};if(s.silver<60)return {ok:false,reason:'Ritual costs 60 silver'};s.silver-=60;w.attuned=null;w.stage=0;w.history.push({t:'severed'});if(rng()<.35){w.cond=Math.max(1,w.cond-20);w.unstable=true}return {ok:true,unstable:w.unstable}}  // invested Qi is NOT returned
function transfer(s,w,to,{sell=false,price:p=0}={}){const old=w.owner;w.owner=to;w.history.push({t:sell?'sold':'transferred',from:old,to,day:s.day||1});if(w.attuned===old&&sell)w.attuned=w.attuned;
 if(old==='player'&&sell&&w.attuned==='player'){w.attuned=null;w.stage=0;w.attuning=null}if(old!=='player'&&to==='player'&&w.attuned===old){w.attuned=w.attuned}return {ok:true}}  // a stolen weapon keeps the old attunement until severed
function steal(s,w){w.history.push({t:'stolen',day:s.day||1});w.owner='player';return beginAttuneBlocked(w)}
const beginAttuneBlocked=w=>({ok:true,locked:w.attuned&&w.attuned!=='player'})
/* ---------- rare Qi recovery (redistribute, never duplicate) ---------- */
function soulReforge(s,w,rng=Math.random){const f=init(s);if(!has(s,'smithing','Soul Reforging'))return {ok:false,reason:'Needs the Soul Reforging mastery'};if(w.invested<=0)return {ok:false,reason:'Nothing invested'};const back=Math.floor(w.invested*.55),burn=Math.floor(w.invested*.2),gone=back+burn;w.invested-=gone;w.cap=Math.max(0,w.cap-gone);w.reserve=Math.min(w.reserve,w.cap);s.maxQi+=back;f.lostMax=Math.max(0,f.lostMax-back);f.ledger.burned+=burn;w.rank=rankOf(w.invested);w.rankName=RANKS[w.rank][0];if(rng()<.25){w.cond=Math.max(1,w.cond-25);w.unstable=true}qlog(f,{t:'soul-reforge',back,burn,kept:w.invested});return {ok:true,back,burn,kept:w.invested}}
function divineRecast(s,a,b,amt){const f=init(s);if(!has(s,'smithing','Divine Forging'))return {ok:false,reason:'Needs Divine Forging'};if(a===b||a.rtype!==b.rtype)return {ok:false,reason:'Weapons must be compatible (same type)'};amt=Math.min(Math.floor(amt),a.invested);if(amt<=0)return {ok:false,reason:'Nothing to move'};const loss=Math.ceil(amt*.1),moved=amt-loss;a.invested-=amt;a.cap-=amt;a.reserve=Math.min(a.reserve,a.cap);b.invested+=moved;b.cap+=moved;b.reserve+=moved;f.ledger.burned+=loss;for(const w of [a,b]){w.rank=rankOf(w.invested);w.rankName=RANKS[w.rank][0];w.price=price(w)}qlog(f,{t:'recast',moved,burned:loss});return {ok:true,moved,burned:loss}}
function heavenlyResonance(s){const f=init(s);if(count(f.mats,'special')<1)return {ok:false,reason:'Needs a Special Ingredient'};if(f.ledger.burned<=0)return {ok:false,reason:'No lost Qi to restore'};takeMat(f.mats,'special',1);const back=Math.max(1,Math.floor(f.ledger.burned*.15));f.ledger.burned-=back;s.maxQi+=back;qlog(f,{t:'resonance',amt:back});return {ok:true,back}}
function restoreCore(s,id){const f=init(s),c=f.cores.find(c=>c.id===id);if(!c)return {ok:false,reason:'No such core'};if(!init(s).prof.smithing.pure)return {ok:false,reason:'Only a Pure Blacksmith can restore a core'};const back=Math.floor(c.qi*.5);s.maxQi+=back;f.ledger.burned+=c.qi-back;f.cores=f.cores.filter(x=>x!==c);qlog(f,{t:'core',amt:back,lost:c.qi-back});return {ok:true,back,lost:c.qi-back}}
/* ---------- commissions ---------- */
const COMM_TYPES=['sword','spear','dagger','staff','armor'];
function genCommissions(s,rng=Math.random){const f=init(s);f.comm=f.comm.filter(c=>c.state!=='open'||c.day>(s.day||1)-6);if(f.comm.filter(c=>c.state==='open').length>=5)return;const kinds=['standard','faction','signature','manual','art','war'],clients=['Ash Village Guard','Reed Sect','Jade Clan','North Watch','East Harbor Guild','Wandering Master'];
 const k=kinds[ri(rng,0,kinds.length-1)],q=ri(rng,0,3);const c={id:f.seq++,kind:k,client:clients[ri(rng,0,clients.length-1)],rtype:COMM_TYPES[ri(rng,0,COMM_TYPES.length-1)],minQuality:q,minRank:k==='war'?1:0,pay:R((40+q*50)*(k==='war'?1.8:k==='art'?2.4:k==='signature'?1.6:1)),deposit:0,deadline:(s.day||1)+ri(rng,3,10),day:s.day||1,state:'open',imprint:k==='manual'||k==='art'?{kind:k==='art'?'art':'single'}:null,qty:k==='faction'?3:1,delivered:0,dispute:null};c.deposit=R(c.pay*.2);f.comm.push(c);return c}
function acceptCommission(s,id){const f=init(s),c=f.comm.find(c=>c.id===id);if(!c||c.state!=='open')return {ok:false,reason:'Not available'};if(!f.prof.smithing.learned)return {ok:false,reason:'Learn Blacksmithing'};if(c.imprint){const need=IMPRINT[c.imprint.kind];if(need.minSmith&&f.prof.smithing.lvl<need.minSmith)return {ok:false,reason:'Needs smith level '+need.minSmith}}c.state='accepted';s.silver+=c.deposit;c.paidDeposit=c.deposit;log(f,'Accepted commission #'+c.id);return {ok:true}}
function fulfill(s,id,wid,confirm=false){const f=init(s),c=f.comm.find(c=>c.id===id),w=f.weapons.find(w=>w.id===wid);if(!c||c.state!=='accepted')return {ok:false,reason:'Not accepted'};if(!w||w.owner!=='player')return {ok:false,reason:'Pick a weapon you own'};if(!confirm)return {ok:false,reason:'Confirm delivery: the weapon leaves your hands',needsConfirm:true};
 if(w.rtype!==c.rtype)return {ok:false,reason:'Wrong weapon type'};if(w.q<c.minQuality||w.rank<c.minRank)return {ok:false,reason:'Quality or rank too low'};if(c.imprint&&!w.imprints.some(i=>i.kind===c.imprint.kind||IMPRINT[i.kind].cost>=IMPRINT[c.imprint.kind].cost))return {ok:false,reason:'Missing required imprint'};
 if((s.day||1)>c.deadline){c.state='failed';c.dispute='late';s.silver=Math.max(0,s.silver-c.paidDeposit);log(f,'Commission #'+c.id+' late: deposit returned');return {ok:false,reason:'Deadline passed: deposit returned'}}
 c.delivered++;stat(s,'delivered');f.ledger.out+=w.cap;f.weapons=f.weapons.filter(x=>x!==w);if(c.delivered>=c.qty||c.qty===1){c.state='done';s.silver+=c.pay-c.paidDeposit;s.fame=(s.fame||0)+2;addXp(s,'smithing',20+c.minQuality*10);log(f,'Commission #'+c.id+' delivered for '+c.pay+' silver')}return {ok:true,paid:c.pay,state:c.state}}
const dispute=(s,id,why)=>{const c=init(s).comm.find(c=>c.id===id);if(!c)return {ok:false};c.dispute=why||'client';c.state='disputed';return {ok:true}}
/* ---------- economy: supply and demand, wages, trade ---------- */
const BASE_PRICE=id=>(ORES[id]?ORES[id].w*7:id==='qistone'?30:id==='crystal'?45:id==='beast'?18:id==='special'?90:10);
const TARGET_STOCK=id=>ORES[id]?Math.max(6,30-ORES[id].w*2):8;
function warHeat(s){const w=s.war;if(!w||!w.camps)return 0;return Math.min(1,w.camps.length/5+((s.raid||0)>0?.15:0))}
function demand(s,type){const d=(s.day||1),noise=((Math.sin(d*12.9898+(type.charCodeAt?type.charCodeAt(0):1)*78.233)*43758.5453)%1+1)%1;return +(0.85+noise*.3+warHeat(s)*(type==='armor'?.5:.35)).toFixed(2)}
function matPrice(s,id,side='buy'){const f=init(s),st=count(f.market,id),tg=TARGET_STOCK(id),scar=clamp((tg-st)/tg,-.5,1),p=BASE_PRICE(id)*(1+scar*.6+warHeat(s)*.15);return Math.max(1,R(side==='buy'?p*1.15:p*.8))}
function buyMat(s,id,n,rng=Math.random){const f=init(s);n=Math.floor(n);if(n<=0)return {ok:false,reason:'Pick a quantity'};if(!(id in ORES)&&!(id in EXTRA))return {ok:false,reason:'Unknown material'};const stock=count(f.market,id)+(id==='qistone'||id==='beast'?20:0);if(stock<n)return {ok:false,reason:'Market only has '+stock};const cost=matPrice(s,id,'buy')*n;if((s.silver||0)<cost)return {ok:false,reason:'Need '+cost+' silver'};s.silver-=cost;const have=count(f.market,id);if(have>0)takeMat(f.market,id,Math.min(n,have));bagAdd(f.mats,ORES[id]?id+'|'+R(ORES[id].pur*100):id,n);log(f,'Bought '+n+' '+MATNAME(id)+' for '+cost);return {ok:true,cost}}
function sellMat(s,key,n){const f=init(s);n=Math.floor(n);const base=matBase(key);if(n<=0||(f.mats[key]||0)<n)return {ok:false,reason:'Not enough'};const pur=matPur(key),gain=R(matPrice(s,base,'sell')*n*(ORES[base]?(.6+pur*.8):1));bagAdd(f.mats,key,-n);bagAdd(f.market,base,n);stat(s,'sold',n);s.silver=(s.silver||0)+gain;log(f,'Sold '+n+' '+MATNAME(base)+' for '+gain);return {ok:true,gain}}
function weaponValue(s,w){const d=demand(s,w.rtype);return R(w.price*d*(w.cond/100)*(w.unstable?.7:1))}
function sellWeapon(s,wid,confirm=false){const f=init(s),w=f.weapons.find(x=>x.id===wid);if(!w||w.owner!=='player')return {ok:false,reason:'Not your weapon'};if(!confirm)return {ok:false,reason:'Confirm the sale',needsConfirm:true};const v=weaponValue(s,w);f.ledger.out+=w.cap;f.weapons=f.weapons.filter(x=>x!==w);if(f.equipped===w.id)f.equipped=null;f.sold=(f.sold||0)+1;s.silver=(s.silver||0)+v;f.market['_w'+w.rtype]=(f.market['_w'+w.rtype]||0)+1;log(f,'Sold '+w.name+' for '+v+' (its invested Qi stays inside)');return {ok:true,gain:v,note:'Original investment stays in the weapon'}}
function priceBoard(s){return Object.keys(ORES).concat(['qistone','crystal','beast','special']).map(id=>({id,name:MATNAME(id),buy:matPrice(s,id,'buy'),sell:matPrice(s,id,'sell'),stock:count(init(s).market,id)}))}
function marketTick(s,dt,rng){const f=init(s);f.mk=(f.mk||0)+dt;if(f.mk<30)return;f.mk=0;for(const id of Object.keys(ORES)){const st=count(f.market,id),tg=TARGET_STOCK(id);if(st>tg*2)takeMat(f.market,id,1);else if(st<tg/3&&rng()<.3&&ORES[id].lvl<=5)bagAdd(f.market,id,1)}}   // NPC trade drifts stock back toward its target; rare ores are never conjured
/* ---------- NPC / undead hooks ---------- */
function undeadColor(s,n){if(n&&(n.inferchange||n.form==='Inferchange'||n.infernalForm==='Inferchange'))return GOLD;if(n&&(n.realm||0)>=TRANSCENDENT)return GOLD;return (s&&s.aura)||(n&&n.infernalColor)||'#62e5ca'}
function equipCheck(s,w){const rj=rejection(s,w);if(rj>=3){s.qi=Math.max(0,s.qi-Math.ceil(s.qi*.2));s.stun=2;return {ok:true,backlash:true}}return {ok:true}}
function tick(s,dt,rng=Math.random){const f=init(s);if(root.MurimMissions)MurimMissions.check(s);if(f.instab>0)f.instab=Math.max(0,f.instab-dt);f.san=(f.san||0)+dt;if(f.san>=60){f.san=0;sanitize(s,f)}if(!f.veins.length)ensureVeins(s,rng);veinTick(s,dt,rng);marketTick(s,dt,rng);weaponTick(s,dt);f.acc=(f.acc||0)+dt;if(f.acc>=60){f.acc=0;if(f.comm.filter(c=>c.state==='open').length<3)genCommissions(s,rng)}}
root.MurimForge={makeWeapon,RANKS,QUALITY,ATTUNE,ORES,EXTRA,RECIPES,IMPRINT,MINE_SKILLS,SMITH_SKILLS,init,learn,findTeacher,TEACHERS,ceiling,startExam,finishExam,examVein,masteryNeed,masteryList,PROCS,qiFloor,hardFloor,safeInvest,ledgerSum,severity,equipCheck,addXp,promote,skills,has,title,need,makeVein,ensureVeins,survey,mine,veinTick,count,takeMat,deposit,withdraw,stock,meltScore,checkPour,rollProc,hammerScore,qualityIdx,rankOf,rankName,channelCap,imprintCheck,forge,price,invest,outputLimits,outputCost,effect,beginStrike,strikeMult,refill,manualRefill,weaponTick,stageCap,activeCap,rejection,attuneCost,beginAttune,attuneStep,advanceStage,release,sever,transfer,steal,soulReforge,divineRecast,heavenlyResonance,restoreCore,genCommissions,acceptCommission,fulfill,dispute,undeadColor,tick,sanitize,demand,matPrice,buyMat,sellMat,sellWeapon,weaponValue,priceBoard,marketTick,matName:MATNAME,GOLD}})(typeof window==='undefined'?globalThis:window);
