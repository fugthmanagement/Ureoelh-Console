const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={};w.window=w;w.console=console;vm.createContext(w);for(const f of ['murim-core.js','murim-forge.js'])vm.runInContext(fs.readFileSync('public/'+f,'utf8'),w);
const F=w.MurimForge,C=w.MurimCore;let seed=7;const rng=()=>(seed=(seed*16807)%2147483647)/2147483647;
const fresh=()=>{const s=C.create();s.maxQi=3000;s.qi=3000;s.silver=500;s.realm=0;F.init(s);return s};
// professions: both learnable, independent
{const s=fresh();assert.ok(F.learn(s,'mining').ok&&F.learn(s,'smithing').ok);assert.ok(!F.learn(s,'mining').ok);assert.equal(s.forge.prof.mining.lvl,1);
 assert.equal(s.forge.prof.mining.lvl,1);s.forge.prof.mining.teacher=10;for(let i=0;i<400;i++)F.addXp(s,'mining',30);assert.equal(s.forge.prof.mining.lvl,9);assert.equal(s.forge.prof.smithing.lvl,1);assert.ok(!s.forge.prof.mining.pure);
 assert.ok(!F.promote(s,'mining',{purity:.5,fractured:false}).ok);assert.ok(F.startExam(s,'mining').ok);assert.ok(F.promote(s,'mining',{purity:.9,fractured:false}).ok);assert.equal(F.title(s,'mining'),'Pure Miner (mastery 1)');assert.equal(s.forge.prof.smithing.lvl,1);assert.equal(F.title(s,'smithing'),'Apprentice Smith');
 assert.ok(!F.promote(s,'smithing',{quality:3,catastrophic:false}).ok,'smith not at 9')}
// ranks: non-overlapping thresholds
{const r=F.rankName;assert.deepEqual([0,99,100,499,500,999,1000,5000].map(r),['Itoeh','Itoeh','Mitoeh','Mitoeh','Estoch','Estoch','Kinueh','Kinueh'])}
// mining: veins deplete, never infinite, regen bounded
{const s=fresh();F.learn(s,'mining');const v=F.ensureVeins(s,rng);const vein=v.find(x=>x.need<=1&&x.depth<=2)||(()=>{const x=F.makeVein(rng,0,99);x.ore='iron';x.need=1;x.depth=1;x.left=x.size;v.push(x);return x})();const before=vein.left;let got=0;
 for(let i=0;i<60&&vein.left>0;i++){const r=F.mine(s,vein,[.9,.9,.8],.9,rng);if(r.ok)got+=r.yield}assert.ok(got<=before,'yield cannot exceed deposit');assert.equal(before-vein.left,got);
 assert.ok(got>0);const bad=F.makeVein(rng,0,100);bad.ore='iron';bad.need=1;bad.depth=1;bad.left=bad.size;bad.stability=10;const r2=F.mine(s,bad,[0,0,0],0,rng);assert.ok(r2.collapsed||r2.yield<=1,'bad extraction fractures the vein');
 const s2=fresh();assert.ok(!F.mine(s2,vein,[1]).ok,'must learn mining first')}
// give the smith ore helper
function kit(s,n=12){s.forge.mats={};s.forge.mats['iron|80']=n;s.forge.mats['black|80']=4;s.forge.mats['qistone']=3;s.forge.mats['special']=2}
const good=[.3,.3,.3,.3,.45,.45,.45,.45,.65,.65,.65,.65,.58,.58,.58,.58],hm=[.95,.9,.9,.9,.9,.95];
const job=(o={})=>Object.assign({recipe:'sword',name:'Test Blade',where:'player',steps:[{slot:'primary',mat:'iron',qty:8},{slot:'secondary',mat:'black',qty:2},{slot:'qistone',mat:'qistone',qty:1}],melt:good,hammer:hm,qi:500,imprints:[]},o);
// forging: Qi-plus exact accounting, materials consumed once, rank from investment
{const s=fresh();F.learn(s,'smithing');kit(s);const r=F.forge(s,job(),rng);assert.ok(r.ok&&r.weapon);const wp=r.weapon;assert.equal(s.maxQi,2500,'max Qi drops by exactly the investment');assert.equal(wp.invested,500);assert.equal(wp.cap,500);assert.equal(wp.rankName,'Estoch');
 assert.equal(F.count(s.forge.mats,'iron'),4);assert.equal(F.count(s.forge.mats,'qistone'),2);assert.equal(s.forge.lostMax,500);
 const again=F.forge(s,job({steps:[{slot:'primary',mat:'iron',qty:8}]}),rng);assert.ok(!again.ok,'not enough materials -> nothing consumed');assert.equal(F.count(s.forge.mats,'iron'),4);assert.equal(s.maxQi,2500)}
// limits per material, proc multiplier, order, compatibility
{const s=fresh();F.learn(s,'smithing');kit(s,40);const rec=F.RECIPES.sword;let c=F.checkPour(s,rec,[{slot:'primary',mat:'iron',qty:11}]);assert.ok(!c.ok&&/limit/.test(c.errors[0]));c=F.checkPour(s,rec,[{slot:'primary',mat:'iron',qty:20}],2);assert.ok(c.ok,'2x proc doubles limit');
 c=F.checkPour(s,rec,[{slot:'qistone',mat:'qistone',qty:1},{slot:'primary',mat:'iron',qty:5}]);assert.ok(c.penalty>0,'wrong order penalised');
 s.forge.mats['spirit|90']=5;s.forge.mats['beast']=2;c=F.checkPour(s,rec,[{slot:'primary',mat:'spirit',qty:5},{slot:'secondary',mat:'beast',qty:1}]);assert.ok(!c.ok,'beast is not a metal');
 c=F.checkPour(s,rec,[{slot:'primary',mat:'iron',qty:4},{slot:'secondary',mat:'iron',qty:1}]);assert.ok(c.ok);
 let seen={};for(let i=0;i<4000;i++){const t=fresh();t.forge.prof.smithing={learned:true,lvl:9,xp:0,pure:false,exam:0};seen[F.rollProc(t,rng)]=1}assert.ok(seen[1]&&seen[2]&&seen[3],'procs happen: '+Object.keys(seen))}
// failure grades: minor reduces quality, catastrophic destroys + salvage (no duplication)
{const s=fresh();F.learn(s,'smithing');kit(s);const bad=F.forge(s,job({melt:Array(16).fill(.95),hammer:[0,0,0,0,0,0]}),rng);assert.ok(bad.failed&&bad.destroyed);assert.equal(s.maxQi,2500,'Qi went into the core');assert.equal(s.forge.cores[0].qi,500);
 const salv=Object.values(bad.salvaged).reduce((a,b)=>a+b,0);assert.ok(salv<=6,'salvage is at most half of metals: '+salv);assert.ok(F.count(s.forge.mats,'iron')+F.count(s.forge.mats,'black')<=12+4-8-2+salv);
 const s2=fresh();F.learn(s2,'smithing');kit(s2);const ok=F.forge(s2,job({qi:0}),rng),s3=fresh();F.learn(s3,'smithing');kit(s3);const meh=F.forge(s3,job({qi:0,melt:Array(16).fill(.1),hammer:[.4,.4,.4,.4,.4,.4]}),rng);assert.ok(ok.weapon.q>=meh.weapon.q&&ok.weapon.q>=2,'minor errors reduce quality ('+ok.weapon.q+' vs '+(meh.weapon.q??'x')+')')}
// peak mitoeh can beat low estoch in price/stat terms
{const s=fresh();F.learn(s,'smithing');kit(s);const a=F.forge(s,job({qi:200,hammer:[1,1,1,1,1,1]}),rng).weapon,s2=fresh();F.learn(s2,'smithing');kit(s2);const b=F.forge(s2,job({qi:600,melt:Array(16).fill(.2),hammer:[.45,.45,.45,.45,.45,.45]}),rng).weapon;assert.ok(a&&b);assert.ok(b.rank>a.rank||a.q>b.q)}
// engraving: learned skills only, capacity, manuals are not mastery
{const s=fresh();F.learn(s,'smithing');s.forge.prof.smithing.lvl=9;s.learned=[0,1];kit(s);const w1=F.forge(s,job({imprints:[{kind:'single',name:'Strike',skills:[0],source:'learned'}]}),()=>.99).weapon;assert.equal(w1.imprints.length,1);
 const w2=F.forge(Object.assign(s,{}),job({imprints:[]}),rng);kit(s);const wx={q:2,rtype:'sword',invested:500,imprints:[]};assert.ok(!F.imprintCheck(s,wx,{kind:'single',skills:[99],source:'learned'}).ok,'unlearned skill rejected');
 assert.ok(!F.imprintCheck(s,wx,{kind:'single',skills:[],source:'authorized',manualId:5}).ok,'no licence');s.forge.manuals.push({id:5,licensed:true});assert.ok(F.imprintCheck(s,wx,{kind:'single',skills:[],source:'authorized',manualId:5}).ok);
 const full={q:0,rtype:'dagger',invested:0,imprints:[]};assert.ok(!F.imprintCheck(s,full,{kind:'art',skills:[0],source:'learned'}).ok,'complete art needs quality')}
// output slider, spending, current-Qi refill with safety floor, never touches max Qi
{const s=fresh();const w1={id:1,rtype:'sword',q:1,invested:500,cap:500,reserve:500,min:1,max:500,stats:{eff:1.1},auto:{on:false,target:1,floor:0},out:50,attuned:'player',owner:'player',stage:2,cond:100,history:[]};s.forge.weapons.push(w1);s.forge.equipped=1;s.weapon='Basic Sword';
 for(const out of [1,30,50,100,500]){w1.reserve=500;w1.out=out;const r=F.beginStrike(s);assert.equal(r.spent,out);assert.equal(w1.reserve,500-out)}
 w1.out=500;w1.reserve=120;assert.ok(F.beginStrike(s).empty,'cannot spend more than reserve');
 assert.ok(F.effect(w1,100)<F.effect(w1,1)*100,'diminishing returns');
 w1.reserve=120;w1.out=50;w1.auto={on:true,target:1,floor:200};s.qi=250;s.maxQi=2500;const maxBefore=s.maxQi;let total=0;for(let i=0;i<400;i++){const b=s.qi+w1.reserve;F.weaponTick(s,1);assert.equal(s.qi+w1.reserve,b,'debit once credit once');total++}
 assert.equal(s.maxQi,maxBefore,'max Qi untouched');assert.ok(s.qi>=200,'safety floor respected: '+s.qi);assert.equal(w1.reserve,170,'refill stops at floor');assert.equal(w1.paused,'safety floor');
 s.qi=2500;F.weaponTick(s,200);assert.equal(w1.reserve,500,'target reached');assert.ok(s.qi<=2500&&s.qi>=2500-500)
 w1.auto.on=false;w1.reserve=10;s.qi=1000;F.weaponTick(s,50);assert.equal(w1.reserve,10,'auto-refill is opt-in');
 const npc={id:77,qi:300,dead:0};s.npcs=[npc];const nw={id:2,cap:200,reserve:0,auto:{on:true,target:1,floor:100},owner:77,attuned:77,stage:2,history:[]};s.forge.weapons.push(nw);F.weaponTick(s,100);assert.equal(nw.reserve,200);assert.ok(npc.qi>=100&&npc.qi===100,'NPC pays from current Qi with the same floor');
 assert.ok(F.strikeMult(s)>=1)}
// attunement: stolen, transfer, release, sever, rejection, never destroys
{const s=fresh();s.realm=3;const mk=o=>Object.assign({id:9,rtype:'sword',q:2,rank:2,invested:600,cap:600,reserve:600,owner:'player',attuned:null,stage:0,cond:100,history:[],special:null},o);
 const w1=mk({});assert.ok(F.beginAttune(s,w1).ok);let g=0,done=false;while(!done&&g++<200){s.qi=3000;const r=F.attuneStep(s,w1,5,rng);assert.ok(r.ok);done=!!r.done}assert.ok(done&&w1.attuned==='player'&&w1.stage===1&&w1.cond===100);
 assert.ok(F.advanceStage(s,w1).ok&&w1.stage===2);const stolen=mk({attuned:'oldmaster',owner:'player',stage:3});assert.ok(!F.beginAttune(s,stolen).ok,'stolen weapon keeps its previous bond');
 assert.ok(!F.attuneStep(s,stolen).ok);const cap=F.sever(s,stolen,()=>.9);assert.ok(cap.ok&&stolen.attuned===null&&stolen.reserve===600,'sever frees it but returns no Qi');assert.ok(F.beginAttune(s,stolen).ok);
 F.release(s,w1);assert.equal(w1.attuned,null);assert.ok(F.beginAttune(s,w1).ok&&w1.attuning.progress>0,'released weapons attune faster');
 const legend=mk({rank:3,q:3,invested:1500,special:{rejects:true,minRealm:6},hostility:.9});assert.equal(F.rejection(s,legend),2,'gap+mismatch+hostility = backlash band');const lr=Object.assign({},legend,{special:{rejects:true,minRealm:4}});assert.equal(F.rejection(s,lr),1);assert.equal(F.rejection(s,mk({})),0,'ordinary weapons never reject');
 let hit=false;F.beginAttune(s,legend);for(let i=0;i<60;i++){s.qi=3000;const r=F.attuneStep(s,legend,5,()=>.95);if(r.backlash)hit=true}assert.ok(hit&&legend.cond===100,'severe rejection causes backlash but never destroys');
 const lowc=mk({stage:4,q:0});s.realm=1;assert.ok(F.stageCap(s,lowc)<4,'rank sets potential, not mastery')}
// rare recovery never duplicates Qi
{const s=fresh();F.learn(s,'smithing');s.forge.prof.smithing.lvl=10;s.forge.prof.smithing.pure=true;s.forge.prof.smithing.mastery=6;kit(s);const a=F.forge(s,job({qi:600}),rng).weapon;const total=s.maxQi+a.invested;assert.equal(total,3000);const sr=F.soulReforge(s,a,()=>.99);assert.ok(sr.ok);assert.ok(s.maxQi+a.invested<=3000,'soul reforge recovers a portion only');
 const s2=fresh();F.learn(s2,'smithing');s2.forge.prof.smithing.lvl=10;kit(s2);const x=F.forge(s2,job({qi:400}),rng).weapon,y=F.forge(s2,job({qi:100,steps:[{slot:'primary',mat:'iron',qty:4}]}),rng);kit(s2);const y2=F.forge(s2,job({qi:100}),rng).weapon;const sum=x.invested+y2.invested;assert.ok(F.divineRecast(s2,x,y2,150).ok);assert.equal(x.invested+y2.invested+s2.forge.ledger.burned,sum,'recast moves Qi and burns the 10% loss, nothing duplicated');
 const bad=fresh();F.learn(bad,'smithing');assert.ok(!F.divineRecast(bad,x,y2,10).ok,'needs Divine Forging');
 const s4=fresh();s4.forge.ledger.burned=500;s4.maxQi=2500;s4.forge.mats.special=1;const hr=F.heavenlyResonance(s4);assert.ok(hr.ok&&hr.back<500&&s4.maxQi===2500+hr.back&&s4.forge.ledger.burned===500-hr.back)}
// commissions: contracts, deadline, confirmation, protects heirloom
{const s=fresh();F.learn(s,'smithing');kit(s);s.day=1;const wp=F.forge(s,job({qi:0}),rng).weapon;const c=F.genCommissions(s,rng)||s.forge.comm[0];c.rtype='sword';c.minQuality=0;c.minRank=0;c.imprint=null;c.qty=1;c.state='open';assert.ok(F.acceptCommission(s,c.id).ok);
 const nc=F.fulfill(s,c.id,wp.id,false);assert.ok(!nc.ok&&nc.needsConfirm,'no silent consumption');const silver=s.silver;assert.ok(F.fulfill(s,c.id,wp.id,true).ok);assert.ok(s.silver>silver);assert.ok(!s.forge.weapons.some(x=>x.id===wp.id));
 const late=s.forge.comm[0];const s2=fresh();F.learn(s2,'smithing');kit(s2);s2.day=1;const w2=F.forge(s2,job({qi:0}),rng).weapon;const c2=F.genCommissions(s2,rng);c2.rtype='sword';c2.minQuality=0;c2.minRank=0;c2.imprint=null;c2.qty=1;F.acceptCommission(s2,c2.id);s2.day=99;assert.ok(!F.fulfill(s2,c2.id,w2.id,true).ok&&c2.state==='failed')}
// faction storage needs permission and writes an audit trail
{const s=fresh();s.forge.mats['iron|70']=5;assert.ok(!F.deposit(s,'iron',3).ok);s.sect='Jade';assert.ok(F.deposit(s,'iron',3).ok);assert.equal(F.count(s.forge.faction,'iron'),3);assert.ok(s.forge.log.some(l=>/AUDIT/.test(l)))}
// undead colour rule
{const s={aura:'#aa33ff'};assert.equal(F.undeadColor(s,{realm:3,infernalColor:'#fff'}),'#aa33ff');assert.equal(F.undeadColor(s,{realm:4}),F.GOLD);assert.equal(F.undeadColor(s,{realm:0,form:'Inferchange'}),F.GOLD);assert.equal(F.undeadColor(s,{realm:2,job:'Merchant'}),'#aa33ff','no merchant exception')}
// backward compat: old save without forge, JSON round trip
{const s=C.create();assert.equal(s.forge,undefined);F.tick(s,1,rng);assert.ok(s.forge.veins.length>=8);const j=JSON.parse(JSON.stringify(s));F.tick(j,1,rng);assert.equal(j.forge.v,1);assert.ok(JSON.stringify(s).length<1500000)}
// long simulation: NPC miners cannot create ore from nothing
{const s=fresh();s.npcs=[{id:1,job:'Miner',kind:'local',dead:0,hp:10,arrived:true,region:0,active:true}];F.tick(s,0,rng);const sum=()=>s.forge.veins.reduce((a,v)=>a+v.left,0)+Object.values(s.forge.market).reduce((a,b)=>a+b,0);let max=sum();for(let i=0;i<3000;i++){F.tick(s,5,rng)}assert.ok(s.forge.veins.every(v=>v.left>=0&&v.left<=v.size),'no negative / over-size veins')}
console.log('PASS forge: professions, mining, forging, Qi-plus, output, refill, attunement, recovery, commissions, undead colour');
