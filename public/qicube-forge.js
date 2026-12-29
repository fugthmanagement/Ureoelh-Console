// A persistent, physical smithy on the island. All work checks player proximity.
// No resources are awarded twice, and a half-finished blade survives Continue.
export function init(Q) {
 const {T,scene,hero,EX}=Q,station={x:13,z:10},nodes=[
  {x:19,z:10,kind:'ore'},{x:22,z:13,kind:'ore'},{x:19,z:17,kind:'ore'},
  {x:13,z:14,kind:'wood'},{x:9,z:17,kind:'wood'},{x:19,z:4,kind:'wood'}];
 const d=p=>Math.hypot(p.x-hero.pos.x,p.z-hero.pos.z),near=()=>d(station)<7;
 const data=()=>{const s=(Q.state.smithy||={});s.ore=Math.max(0,s.ore||0);s.wood=Math.max(0,s.wood||0);s.level=Math.max(1,s.level||1);s.xp=s.xp||0;s.stock=s.stock||[];s.harvest=s.harvest||{};return s};
 const save=()=>Q.save(),say=t=>Q.say(t,4),g=new T.Group();g.position.set(station.x,Q.ground(station.x),station.z);scene.add(g);
 const box=(c,x,y,z,sx,sy,sz)=>Q.box(g,c,x,y,z,sx,sy,sz);
 box('#655747',0,.08,0,7,.16,5.6);for(const x of [-3,3])for(const z of [-2,2])box('#57412b',x,1.7,z,.23,3.4,.23);
 box('#342a24',0,3.5,0,6.4,.24,4.8);box('#514b48',-2,.62,.1,1.9,1.24,1.5);box('#211c1a',-2,.82,.9,1.05,.65,.08);
 const flame=Q.put(g,Q.ball,'#ff9e25',-2,.88,1,.43,.32,.14,'#ff5510');
 box('#62452d',.1,.42,0,.8,.8,.8);box('#7e8b96',.1,.88,0,1.35,.28,.65);box('#ac9b79',1.8,.44,0,1.3,.88,1);
 box('#6a4c33',0,2.5,2.2,3.5,.7,.13);const sign=document.createElement('canvas');sign.width=256;sign.height=64;const ctx=sign.getContext('2d');ctx.fillStyle='#6a4c33';ctx.fillRect(0,0,256,64);ctx.fillStyle='#f7dbac';ctx.font='bold 27px Georgia';ctx.textAlign='center';ctx.fillText('BAE & SONS',128,42);const tex=new T.CanvasTexture(sign),label=new T.Mesh(new T.PlaneGeometry(3.5,.7),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));label.position.set(0,2.5,2.29);g.add(label);
 Q.solids.push({x:station.x-2,z:station.z,r:.85},{x:station.x+.1,z:station.z,r:.55});
 nodes.forEach((n,i)=>{n.g=new T.Group();n.g.position.set(n.x,Q.ground(n.x),n.z);scene.add(n.g);if(n.kind==='ore'){for(let j=0;j<3;j++){const rock=Q.put(n.g,new T.DodecahedronGeometry(1,0),'#66727b',j*.35-.4,.45+j*.16,0,.49,.48,.53);rock.rotation.z=j*.57;Q.put(n.g,Q.ball,'#e1aa63',j*.35-.4,.68+j*.16,.35,.13,.13,.1)}}else{for(let j=0;j<3;j++){const log=Q.put(n.g,new T.CylinderGeometry(.22,.22,1.5,6),'#86613d',j*.42-.4,.3+j*.1,0,1,1,1);log.rotation.z=Math.PI/2}}});
 const closeNode=()=>nodes.findIndex((n,i)=>d(n)<3&&(data().harvest[i]||0)<=Q.state.time);
 const harvest=()=>{const i=closeNode();if(i<0)return say('No loose ore or timber is within reach.');const n=nodes[i],s=data();s[n.kind]+=2;s.harvest[i]=Q.state.time+90;save();say('+2 '+(n.kind==='ore'?'iron ore':'firewood')+' collected. More will be available in 90 seconds.')};
 function act(action,temperature,input){
  const s=data();if(!near()){say('Walk to Bae & Sons at Ash Village to work.');return false}
  const f=s.work;
  if(action==='light'){if(f)return false;if(s.wood<1){say('Collect a bundle of nearby firewood first.');return false}s.wood--;s.work={stage:1,heat:0};}
  else if(!f)return false;
  else if(action==='clean'&&f.stage===1){f.stage=2;}
  else if(action==='load'&&f.stage===2){if(s.ore<2){say('Two iron ores are needed. Collect from the rocky deposits.');return false}s.ore-=2;f.stage=3;f.heat=650;}
  else if(action==='heat'&&f.stage===3){const heat=Number(temperature);if(!Number.isFinite(heat)||heat<600||heat>1350)return false;f.heat=heat;f.stage=4;}
  else if(action==='pour'&&f.stage===4){const deviation=Math.abs(f.heat-1000),timing=Math.abs((Number(input)||0)-50);const score=Math.max(0,100-deviation*.12-timing*1.5),quality=Math.round(score);
   s.work=null;s.xp+=Math.max(8,Math.floor(score/3));while(s.xp>=s.level*45){s.xp-=s.level*45;s.level++;}
   if(score<35){say('The blade cracked in the mold. Gain experience, but the ore is spent.');save();return true}
   const blade={name:quality>=85?'Tempered Iron Sword':quality>=60?'Balanced Iron Sword':'Rough Iron Sword',quality,bonus:1+quality/250,id:(s.lastId||0)+1};s.lastId=blade.id;s.stock.push(blade);if(s.stock.length>12)s.stock.shift();s.equipped=blade.id;say(blade.name+' forged & equipped · Quality '+quality+'/100');
  }else if(action==='cancel'){s.work=null;say('Work abandoned. Used fuel and ore cannot be recovered.')}
  else return false;
  save();return true;
 }
 const panel=document.createElement('div');panel.id='qiSmithy';panel.hidden=true;panel.style.cssText='position:fixed;inset:auto 0 0;max-height:92vh;overflow:auto;z-index:38;padding:16px max(16px,env(safe-area-inset-left));background:#122132f5;color:#eef4ff;border-top:2px solid #c9a96a;touch-action:pan-y;box-shadow:0 -10px 40px #0008;font:14px system-ui';document.body.append(panel);
 let wasNear=false;const close=()=>{panel.hidden=true};
 function show(){wasNear=near();panel.hidden=false;draw()}
 function draw(){panel.replaceChildren();const s=data(),f=s.work;const h=document.createElement('h2');h.textContent='⚒ Bae & Sons · Smithy';h.style.margin='0 0 8px';panel.append(h);
  const line=t=>{const p=document.createElement('p');p.textContent=t;p.style.margin='8px 0';panel.append(p)};
  const btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.style.margin='5px';b.onclick=fn;panel.append(b);return b};
  line('Smith Lv. '+s.level+' · '+s.xp+'/'+s.level*45+' experience · Ore '+s.ore+' · Wood '+s.wood);
  line(near()?'Work at the furnace, anvil and casting mold.':'Smithy is '+Math.round(d(station))+'m away, east of the Ash Village well. You must stand within 7m.');
  if(!f)btn('1 · Light furnace (1 wood)',()=>{act('light');draw()}).disabled=!near();
  else if(f.stage===1)btn('2 · Clean the anvil',()=>{act('clean');draw()}).disabled=!near();
  else if(f.stage===2)btn('3 · Add 2 ores from inventory',()=>{act('load');draw()}).disabled=!near();
  else if(f.stage===3){line('4 · Heat the billet. Target 1000°C (fictional crafting minigame).');const inpt=document.createElement('input');inpt.id='qiHeat';inpt.type='range';inpt.min=600;inpt.max=1350;inpt.step=25;inpt.value=f.heat;inpt.style.width='min(420px,90%)';const label=document.createElement('output');label.textContent=inpt.value+'°C';inpt.oninput=()=>label.textContent=inpt.value+'°C';panel.append(inpt,label);btn('Temper billet',()=>{act('heat',+inpt.value);draw()}).disabled=!near();}
  else if(f.stage===4){line('5 · Lock the mold when the moving marker reaches the center. Heat '+f.heat+'°C.');const track=document.createElement('progress');track.max=100;track.value=0;track.id='qiCast';track.style.cssText='height:24px;width:min(420px,90%);display:block';panel.append(track);const born=performance.now();const loop=()=>{if(!track.isConnected||panel.hidden)return;track.value=50+50*Math.sin((performance.now()-born)/480-Math.PI/2);requestAnimationFrame(loop)};loop();btn('Pour into mold',()=>{act('pour',0,track.value);draw()}).disabled=!near();}
  if(f)btn('Abandon work',()=>{act('cancel');draw()}).disabled=!near();
  line('Forged inventory: '+(s.stock.length||0)+' blades. A high-quality blade improves sword damage.');
  for(const b of s.stock.slice().reverse())btn((s.equipped===b.id?'✓ ':'')+b.name+' · '+b.quality+'%',()=>{s.equipped=b.id;save();draw()});
  const gather=btn('Gather nearest deposit',()=>{harvest();draw()});gather.disabled=closeNode()<0;btn('Close',close);
 }
 const interact=document.createElement('button');interact.id='qiSmithyAction';interact.style.cssText='position:fixed;bottom:20px;left:145px;z-index:5;min-height:48px;background:#3e3020;border-color:#dfb16a';interact.hidden=true;document.body.append(interact);
 interact.onclick=()=>{if(closeNode()>=0)harvest();else if(near())show()};
 EX.tick.push(()=>{const s=data();flame.visible=!!s.work;nodes.forEach((n,i)=>n.g.visible=(s.harvest[i]||0)<=Q.state.time);const i=closeNode();interact.hidden=Q.mode!=='play'||(!near()&&i<0);interact.textContent=i>=0?'Gather '+nodes[i].kind:'⚒ Smithy';if(!panel.hidden&&near()!==wasNear){wasNear=near();draw()}});
 EX.forgePower=()=>{const s=data();return s.stock.find(b=>b.id===s.equipped)?.bonus||1};
 return {show,close,station,nodes,act,harvest,data,near};
}
