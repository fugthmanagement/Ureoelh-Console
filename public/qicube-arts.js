// Sharing martial arts, training that really teaches, and the arts / inventory pages of the pause menu.
export function init(Q,W){
 const {folk,EX,hero}=Q,say=(t,s=4)=>Q.say(t,s),lore=()=>Q.state.lore||(Q.state.lore={skills:[],cult:[],flags:{}});
 const arts=()=>[{name:'Village Sword',kind:'sword'},{name:'Village Fist',kind:'fist'},{name:'Qi Aura',kind:'qi'},...((Q.state.dark||0)>=3?[{name:'Void Palm',kind:'qi+magic'}]:[]),...lore().skills];
 const known=()=>lore().known||(lore().known={});
 const people=()=>[...folk.filter(n=>lore().cult.includes(n.name)).map(n=>({key:'f:'+n.name,p:n,folk:n})),...(W.S?.recs||[]).filter(r=>r.side==='player'&&W.live(r)).map(r=>({key:'r:'+r.id,p:r}))];
 const keep=x=>{if(x.folk){const i=folk.indexOf(x.folk);(Q.state.vil||={})[i]=[x.folk.rank,Math.round(x.folk.qi||0)]}};
 const up=(x,n=1)=>{const p=x.p;p.rank=Math.min(Q.maxStep,p.rank+n);if(x.folk)p.max=p.hp=100*Q.power(p.rank);else{const g=W.rigs.get(p.id);if(g){g.rank=p.rank;g.max=g.hp=W.maxHp(p)}}keep(x)};
 function teach(art,x){const k=known()[x.key]||(known()[x.key]=[]);if(k.includes(art.name))return false;k.push(art.name);up(x);return true}
 function share(art){const list=people(),done=x=>(known()[x.key]||[]).includes(art.name);
  Q.chat(`Share ${art.name}`,list.length?'Who learns it? Each new art raises them one stage.':'Nobody follows you yet.',[...(list.length?[['Teach EVERYONE',()=>{let n=0;for(const x of list)n+=teach(art,x)?1:0;Q.save();say(`${n} learned ${art.name}.`)}]]:[]),...list.map(x=>[`${done(x)?'✔':'○'} ${x.p.name} (${Q.rankName(x.p.rank)})`,()=>{say(teach(art,x)?`${x.p.name} learns ${art.name}.`:`${x.p.name} already knows it.`);Q.save();share(art)}])])}
 EX.menuExtra=(tab,body,btn,line,resume,reopen)=>{
  if(tab==='Martial Arts'){line(`Arts known: ${arts().length}`);for(const a of arts()){const learned=Object.values(known()).filter(k=>k.includes(a.name)).length;line(`📖 ${a.name} · ${a.kind}${a.kind==='sword'||a.kind==='fist'?` · mastery ${Math.min(100,Math.floor((Q.state[a.kind]||0)/2))}%`:''} · ${learned} students`);btn(body,`Share ${a.name}`,()=>{resume();share(a)})}}
  if(tab==='Inventory'){line(`Manuals: ${lore().skills.length} / 8`);line(`Undead retainers: ${(Q.undead||[]).length}`);line(`Followers: ${people().length}`);line(`Branches: ${(lore().branches||[]).length}`);line(`Dark pact: ${Q.state.pact||0}`)}};
 /* training beside you teaches them */
 let got=0,who=null;EX.tick.push(dt=>{const s=Q.sparring;if(!s){who=null;got=0;return}const x=s.rec?{key:'r:'+s.rec.id,p:s.rec}:{key:'f:'+s.name,p:s,folk:s};
  if(who!==x.key){who=x.key;got=0}if((got+=dt)>=15){got=0;if(x.p.rank<Q.state.step){up(x);say(`${x.p.name} breaks through from training: ${Q.rankName(x.p.rank)}.`)}else say(`${x.p.name} has learned all they can from sparring you for now.`,3);Q.save()}})}
