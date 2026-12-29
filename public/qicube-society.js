// Every person has a plan, every faction has a leader and missions, and you have a campaign to win.
import{plan}from'./qicube-goap.js?v=1';
export function init(Q){const W=Q.world,{hero,EX,T,scene,camera,renderer}=Q,S=()=>W.S,lore=()=>Q.state.lore||(Q.state.lore={skills:[],cult:[],flags:{}}),hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],say=(t,s=5)=>Q.say(t,s);
 const A=(id,cost,pre,eff)=>({id,cost,pre,eff});
 const LIFE=[A('sleep',1,{night:true},{rested:true}),A('eat',1,{meal:true},{fed:true}),A('report',1,{hasMission:true},{atPost:true}),A('mission',1,{atPost:true},{served:true}),
  A('spar',1,{ambition:'strength'},{grown:true}),A('forage',1,{ambition:'wealth'},{grown:true}),A('wander',1,{ambition:'travel'},{grown:true}),A('tend',1,{ambition:'home'},{grown:true})];
 const AMB=['strength','wealth','travel','home'];
 const hour=()=>(Q.state.time%240)/10; /* one day = 8 minutes */
 /* ---------- faction leaders and missions ---------- */
 function leader(e){const l=e.list.find(r=>r.leader&&!r.dead);if(l)return l;const n=e.list.filter(r=>r.role!=='child').sort((a,b)=>b.rank-a.rank)[0];if(n){n.leader=true;n.role='captain';if(e.side==='player'&&e.id!=='home')say(`${n.name} now leads ${e.s.name}.`,4)}return n}
 function rivals(e,all){return all.filter(o=>o!==e&&o.side!==e.side&&!(e.side==='player'&&o.side==='village')&&!(e.side==='village'&&o.side==='player')&&hyp(o.s.x-e.s.x,o.s.z-e.s.z)<140).sort((a,b)=>hyp(a.s.x-e.s.x,a.s.z-e.s.z)-hyp(b.s.x-e.s.x,b.s.z-e.s.z))}
 function create(e,all){const s=e.s,n=e.list.length,near=rivals(e,all)[0],opts=[];
  if(e.intruder)opts.push('defend','defend','defend');if((s.wood||0)<40)opts.push('gather','gather');if(n<e.cap)opts.push('recruit');opts.push('train','scout');if(near&&n>=8&&near.list.length<n)opts.push('raid','raid');
  const type=pick(opts),to=type==='raid'?near.s:type==='scout'?{x:s.x+rnd(-50,50),z:s.z+rnd(-50,50)}:type==='defend'&&e.intruder?e.intruder:s;
  s.mission={type,x:to.x,z:to.z,target:type==='raid'?near.s.name:'',p:0,need:{defend:20,gather:45,recruit:50,train:40,scout:15,raid:30}[type],end:Q.state.time+150}}
 function finish(e){const s=e.s,m=s.mission;s.done=(s.done||0)+1;const l=leader(e);
  if(m.type==='gather')s.wood=(s.wood||0)+30;else if(m.type==='recruit'&&e.list.length<e.cap&&e.id!=='home')W.newRec(e.id.startsWith('b')?null:e.id,e.side,'guard',s.x+rnd(-4,4),s.z+rnd(-4,4),Math.max(1,(l?.rank||3)-3),e.id.startsWith('b')?{branch:+e.id.slice(1)}:{});
  else if(m.type==='train')for(const r of e.list.slice(0,6))r.rank=Math.min(Q.maxStep,r.rank+(Math.random()<.4?1:0));else if(l)l.rank=Math.min(Q.maxStep,l.rank+(Math.random()<.3?1:0));
  s.mission=null}
 /* ---------- each person ---------- */
 function live(r,e,i){if(r.dead||r.gone||r.foe||r.held||r.yielded||r.obj||r.order&&!r.soc)return;const m=e?.s.mission,h=hour();r.amb??=AMB[(r.id|0)%4];
  const away=m&&(m.type==='raid'||m.type==='scout'||m.type==='defend'),serve=!!away&&r.role!=='child'&&r.role!=='elder'&&i%5<3;
  const f={night:(h<6||h>21)&&i%6!==0,meal:(h>11&&h<13)||(h>18&&h<19),hasMission:serve,ambition:r.amb};
  const goal=f.night&&!(serve&&m.type!=='scout')?{rested:true}:serve?{served:true}:f.meal?{fed:true}:{grown:true};
  const step=plan(f,goal,LIFE)[0];r.plan2=step;if(!e)return;const s=e.s;let to=null;
  if(step==='report'){if(hyp(r.x-m.x,r.z-m.z)<9){m.p+=.6}else to={x:m.x,z:m.z}}
  else if(step==='sleep'||step==='eat')to=hyp(r.x-s.x,r.z-s.z)>7?{x:s.x,z:s.z}:null;
  else if(step==='wander'){if(!r.trip||Q.state.time>r.trip.end)r.trip={x:s.x+rnd(-35,35),z:s.z+rnd(-35,35),end:Q.state.time+40};to=r.trip}
  else if(step==='spar'){r.xp=(r.xp||0)+1}
  else if(step==='forage'){r.coin=(r.coin||0)+1;if(r.coin>30){r.coin=0;s.wood=(s.wood||0)+5}}
  if(to){r.order={x:to.x,z:to.z,until:Q.clock+4};r.soc=1;const g=W.rigs.get(r.id);if(g&&Q.life&&hyp(to.x-r.x,to.z-r.z)>14&&Math.random()<.12)Q.life.leap(g,to.x-r.x,to.z-r.z,13)}else if(r.soc){r.order=null;r.soc=0}}
 /* ---------- your campaign ---------- */
 const C=()=>lore().camp||(lore().camp={ch:0,renown:0,job:null,done:0,day:0});
 const seats=()=>W.faction?.seats()||[],mine=()=>seats().filter(e=>e.side==='player').length,taken=()=>seats().filter(e=>e.side!=='player'&&e.side!=='village').length;
 const CH=[['Gather your people',()=>`Win 3 missions (${Math.min(3,C().done)}/3)`,()=>C().done>=3],['Spread the faith',()=>`Hold 3 seats (${mine()}/3)`,()=>mine()>=3],['Break the mainland',()=>`Earn 300 renown (${C().renown}/300)`,()=>C().renown>=300],['Heavenly Demon',()=>`Hold 8 seats (${mine()}/8)`,()=>mine()>=8]];
 const alive=x=>S().recs.filter(r=>W.live(r)&&r.side!=='player'&&r.side!=='village'&&hyp(r.x-x.x,r.z-x.z)<30);
 function offers(){const foes=seats().filter(e=>e.side!=='player'&&e.side!=='village'&&e.list.length).sort((a,b)=>hyp(a.s.x-hero.pos.x,a.s.z-hero.pos.z)-hyp(b.s.x-hero.pos.x,b.s.z-hero.pos.z)),friends=seats().filter(e=>e.side==='village'||e.side==='player'&&e.id!=='home'),out=[];
  if(foes[0]&&alive(foes[0].s).length)out.push({type:'hunt',name:`Cut down 3 at ${foes[0].s.name}`,x:foes[0].s.x,z:foes[0].s.z,need:3,silver:60,renown:40});
  if(foes[1])out.push({type:'scout',name:`Scout ${foes[1].s.name}`,x:foes[1].s.x,z:foes[1].s.z,need:1,silver:25,renown:15});
  const f=friends.length?pick(friends):{s:{name:'Ash Village',x:-3,z:13}};out.push({type:'guard',name:`Stand guard at ${f.s.name} for 40s`,x:f.s.x,z:f.s.z,need:40,silver:35,renown:25});return out}
 function board(){const c=C(),ch=CH[c.ch],opts=c.job?[['Abandon mission',()=>{c.job=null}]]:offers().map(o=>[`${o.name} · ${o.silver} silver, ${o.renown} renown`,()=>{if(o.type==='hunt'){o.ids=alive(o).map(r=>r.id);o.need=Math.min(o.need,o.ids.length);if(!o.need)return say('No opponents remain. Choose another mission.')}o.p=0;c.job=o;say('Mission taken: '+o.name)}]);
  const mains=seats().filter(e=>e.s.mission).sort((a,b)=>(b.side==='player')-(a.side==='player')).slice(0,6).map(e=>`${e.s.name}: ${e.s.mission.type} ${e.s.mission.target}`).join(' · ');
  Q.chat('📜 Missions',`${ch?`Chapter ${c.ch+1}, ${ch[0]}: ${ch[1]()}`:'You rule as Heavenly Demon.'}\nRenown ${c.renown}${c.job?`\nNow: ${c.job.name} (${Math.floor(c.job.p)}/${c.job.need})`:''}\nWorld: ${mains}`,opts)}
 const btn=document.createElement('button');btn.id='qiMissions';btn.style.cssText='position:fixed;left:8px;top:142px;z-index:4;max-width:230px;font:700 12px system-ui;background:#112238ee;color:#fff;border:1px solid #ffd34d;border-radius:10px;padding:8px;text-align:left';btn.hidden=true;document.body.append(btn);btn.onclick=()=>{if(Q.mode==='play')board()};
 function campaign(dt){const c=C(),j=c.job;if(j){const at=hyp(hero.pos.x-j.x,hero.pos.z-j.z);if(j.type==='scout'&&at<22)j.p=1;else if(j.type==='guard'&&at<25&&!hero.down)j.p+=dt;else if(j.type==='hunt')j.p=(j.ids||[]).filter(id=>{const r=S().recs.find(r=>r.id===id);return !r||r.dead||r.yielded}).length;
   if(j.p>=Math.min(j.need,j.ids?.length||j.need)){c.job=null;c.done++;c.renown+=j.renown;Q.state.silver=(Q.state.silver||0)+j.silver;Q.gain(40);say(`Mission complete: +${j.silver} silver, +${j.renown} renown.`,6);Q.save()}}
  const ch=CH[c.ch];if(ch&&ch[2]()){c.ch++;Q.state.silver=(Q.state.silver||0)+150;Q.gain(200);say(`Chapter complete: ${ch[0]}. +150 silver.`,8);Q.save()}
  btn.hidden=Q.mode!=='play';btn.textContent=c.job?`📜 ${c.job.name} ${Math.floor(c.job.p)}/${c.job.need}`:`📜 ${CH[c.ch]?CH[c.ch][1]():'Missions'}`}
 let t=0;EX.tick.push(dt=>{if(!S()?.recs)return;campaign(dt);if((t-=dt)>0)return;t=1;const all=seats(),of=new Map();
  for(const e of all){if(!e.list.length)continue;leader(e);const m=e.s.mission;if(!m||Q.state.time>m.end)create(e,all);else{if(m.type==='gather'||m.type==='train'||m.type==='recruit')m.p+=1;if(m.p>=m.need)finish(e)}e.list.forEach((r,i)=>of.set(r,[e,i]))}
  for(const r of S().recs){const v=of.get(r);live(r,v?.[0],v?.[1]??r.id|0)}});
 /* ---------- bloom: bright parts, shrunk, blurred, added back ---------- */
 const size=()=>[Math.max(64,innerWidth>>2),Math.max(64,innerHeight>>2)];let[w,h]=size();
 const rt=new T.WebGLRenderTarget(w,h),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene();
 const mat=new T.ShaderMaterial({uniforms:{t:{value:rt.texture},px:{value:new T.Vector2(1/w,1/h)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D t;uniform vec2 px;varying vec2 v;void main(){vec3 c=vec3(0.);for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec3 s=texture2D(t,v+vec2(float(x),float(y))*px*2.).rgb;c+=max(s-.62,0.);}gl_FragColor=vec4(c*.07,1.);}',blending:T.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true});
 sc.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 let nextBloom=0;EX.post=()=>{if(innerWidth<1100||navigator.maxTouchPoints>0||Q.clock<nextBloom)return;nextBloom=Q.clock+.07;const[a,b]=size();if(a!==w||b!==h){w=a;h=b;rt.setSize(w,h);mat.uniforms.px.value.set(1/w,1/h)}renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);const auto=renderer.autoClear;renderer.autoClear=false;renderer.render(sc,cam);renderer.autoClear=auto};
 return{board,offers,campaign:C}}
