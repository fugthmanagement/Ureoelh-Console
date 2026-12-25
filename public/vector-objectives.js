// Search & Destroy: one side plants a bomb at A, B or C, the other side guards the sites and defuses.
export function createObjectives(T,h){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),FUSE=40,COL=['#4ab8ff','#ff6b55'];
 let sites=[],bomb=null,round=0,intel=null,timers={plant:0,defuse:0},action=null,plan=null,hud=null,button=null;
 const mesh=(parent,geo,color,x,y,z)=>{const m=new T.Mesh(geo,new T.MeshLambertMaterial({color}));m.position.set(x,y,z);parent.add(m);return m};
 const box=(p,color,x,y,z,w,hh,d)=>mesh(p,new T.BoxGeometry(w,hh,d),color,x,y,z);
 function letter(text,color){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=color;g.beginPath();g.arc(64,64,54,0,7);g.fill();g.lineWidth=8;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font='900 76px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,64,68);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(2.2,2.2,1);s.renderOrder=9;return s}
 function bombModel(){const g=new T.Group();box(g,'#2b3027',0,0,0,.7,.28,.45);for(const x of [-.22,0,.22]){const s=mesh(g,new T.CylinderGeometry(.08,.08,.5,8),'#b23a28',x,.2,0);s.rotation.x=Math.PI/2}box(g,'#111',0,.3,.02,.3,.06,.2);box(g,'#59ff7a',0,.335,.02,.22,.01,.1);const wire=mesh(g,new T.TorusGeometry(.18,.018,6,16,Math.PI),'#f2d12b',.1,.24,.1);wire.rotation.y=.5;mesh(g,new T.TorusGeometry(.2,.018,6,16,Math.PI),'#2f6fd0',-.1,.22,-.08);const led=new T.Mesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:'#ff2a1a'}));led.position.set(.28,.22,.12);g.add(led);g.userData.led=led;return g}
 const attack=()=>h.sideSwap()?1:0;
 const alive=(t)=>h.all().filter(a=>a.alive&&!a.downed&&a.team===t);
 const near=(list,pos)=>list.slice().sort((a,b)=>a.pos.distanceToSquared(pos)-b.pos.distanceToSquared(pos))[0];
 function setup(){const scene=h.scene(),L=h.limit();clear();round=h.round();intel=null;action=null;timers={plant:0,defuse:0};
  sites=[['A',.2,-.52],['B',.42,0],['C',.2,.52]].map(([id,x,z])=>{const pos=h.spot(L*x,L*z,5),g=new T.Group();g.position.copy(pos);const ring=new T.Mesh(new T.RingGeometry(3.2,3.8,32),new T.MeshBasicMaterial({color:'#ffcf3a',side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.2;g.add(ring);for(const [dx,dz] of [[-2,-2],[2,-2],[2,2]]){box(g,'#8a6b3a',dx,.55,dz,1.1,1.1,1.1);box(g,'#4a3a22',dx,.55,dz,1.14,.14,1.14)}const tag=letter(id,'#c98a12');tag.position.y=5;g.add(tag);scene.add(g);return {id,pos,g}});
  const carriers=alive(attack()),me=carriers.find(a=>a===h.player()),carrier=me||carriers[Math.floor(Math.random()*carriers.length)];
  const g=bombModel();scene.add(g);bomb={g,carrier,pos:carrier?carrier.pos.clone():h.spot(-L*.6,0,5),planted:false,site:null,fuse:FUSE,done:false};
  plan={site:sites[Math.floor(Math.random()*3)],decoy:null,lost:alive(attack()).length};plan.decoy=sites.find(s=>s!==plan.site);
  h.msg(attack()===h.player().team?(me?'ATTACK · you have the bomb · plant at A, B or C':'ATTACK · protect the bomb carrier'):'DEFEND · guard A, B and C')}
 function clear(){const scene=h.scene();for(const s of sites)scene.remove(s.g);if(bomb)scene.remove(bomb.g);sites=[];bomb=null;button?.remove();hud?.remove();button=hud=null}
 function plant(site){bomb.planted=true;bomb.site=site;bomb.carrier=null;bomb.pos.copy(site.pos);bomb.fuse=FUSE;action=null;h.noise(.3,.5,900);h.msg(`BOMB PLANTED AT ${site.id} · ${FUSE}s`);h.radio(`Bomb planted at ${site.id}.`);h.cine?.('planted',site,bomb)}
 function end(winner,why){if(bomb.done)return;bomb.done=true;action=null;h.msg(why);h.radio(why);button?.remove();button=null;h.cine?.('end',bomb.site,bomb,winner,why,()=>h.win(winner));if(!h.cine)h.win(winner)}
 function ui(p,dt){const atk=attack();if(!hud){hud=document.createElement('div');hud.id='sndHud';hud.style.cssText='position:absolute;left:50%;top:46px;transform:translateX(-50%);z-index:6;padding:5px 14px;border-radius:14px;background:#0b1418d9;color:#fff;font:800 13px system-ui;white-space:nowrap;pointer-events:none';document.getElementById('hud').append(hud)}
  const role=p.team===atk?'ATTACK':'DEFEND',where=bomb.planted?`BOMB AT ${bomb.site.id} · ${Math.ceil(bomb.fuse)}s`:bomb.carrier===p?'YOU HAVE THE BOMB':bomb.carrier?(p.team===atk?`${bomb.carrier.name} has the bomb`:'Guard A · B · C'):(p.team===atk?'BOMB DROPPED · pick it up':'Guard A · B · C');
  hud.textContent=`${role} · ${where} · ${h.wins()[p.team]}-${h.wins()[1-p.team]}`;
  let want=null;if(p.alive&&!p.downed&&!bomb.done){if(!bomb.planted&&bomb.carrier===p){const s=sites.find(s=>s.pos.distanceTo(p.pos)<4);if(s)want=['plant',s]}else if(bomb.planted&&p.team!==atk&&p.pos.distanceTo(bomb.pos)<2.8)want=['defuse',bomb.site]}
  if(!button&&want){button=document.createElement('button');button.id='sndButton';button.type='button';button.style.cssText='position:absolute;left:50%;top:64%;transform:translateX(-50%);z-index:31;padding:12px 20px;border-radius:12px;border:2px solid #ffcf3a;background:#2a220bee;color:#fff;font:800 14px system-ui;pointer-events:auto';document.getElementById('hud').append(button)}
  if(button){button.hidden=!want;if(want){button.onclick=button.onpointerdown=e=>{e.stopPropagation();e.preventDefault();start()};const pct=action?Math.round(timers[action.kind]/(action.kind==='plant'?3:5)*100):0;button.textContent=action?`${action.kind==='plant'?'PLANTING':'DEFUSING'} ${pct}% · stay still`:want[0]==='plant'?`PLANT THE BOMB AT ${want[1].id}`:'DEFUSE THE BOMB'}}
  function start(){if(!action&&want){action={kind:want[0],at:p.pos.clone()};timers[action.kind]=0}}
  if(action){if(!want||p.pos.distanceTo(action.at)>1.2){action=null;timers={plant:0,defuse:0}}else{timers[action.kind]+=dt;if(action.kind==='plant'&&timers.plant>=3)plant(want[1]);else if(action.kind==='defuse'&&timers.defuse>=5)end(p.team,'BOMB DEFUSED · defenders take the round')}}}
 /* squad brains: attackers escort, decoy and push; defenders split up, rotate, camp when outnumbered */
 function orders(dt){const atk=attack(),p=h.player(),A=alive(atk),D=alive(1-atk),mates=b=>b!==p&&!b.order;
  const go=(b,x,z,force)=>{if(!mates(b))return;if(!force&&b.target?.alive&&b.pos.distanceTo(b.target.pos)<18)return;b.goal.set(x,0,z);b.state='Objective';if(b.pos.distanceTo(b.goal)>5)b.stance=0};
  if(!bomb.planted){const c=bomb.carrier;
   if(c){const seen=D.find(d=>d.pos.distanceTo(c.pos)<30&&h.sees(d,c));if(seen)intel={site:near(sites,c.pos),pos:c.pos.clone(),t:6}}
   if(A.length<=plan.lost-2){plan.lost=A.length;const other=sites.filter(s=>s!==plan.site);plan.site=other[Math.floor(Math.random()*other.length)];plan.decoy=sites.find(s=>s!==plan.site)}
   const fetch=c?null:near(A.filter(mates),bomb.pos);
   A.forEach((b,i)=>{if(b===c)go(b,plan.site.pos.x,plan.site.pos.z,!b.target||b.pos.distanceTo(b.target.pos)>9);else if(b===fetch)go(b,bomb.pos.x,bomb.pos.z,true);else if(i%4===3)go(b,plan.decoy.pos.x,plan.decoy.pos.z);else{const lead=c||bomb,a=i*2.1;go(b,lead.pos.x+Math.cos(a)*4+2,lead.pos.z+Math.sin(a)*4)}});
   if(c&&c!==p){const s=sites.find(s=>s.pos.distanceTo(c.pos)<3.5);if(s&&!c.downed){go(c,c.pos.x,c.pos.z,true);if((c.planting=(c.planting||0)+dt)>=3){c.planting=0;plant(s)}}else c.planting=0}
   if(intel&&(intel.t-=dt)<=0)intel=null;
   D.forEach((b,i)=>{const home=sites[i%3],a=b.phase||i,camp=D.length<=2||i%3===0&&D.length>2;
    if(D.length<=2){const s=intel?.site||sites[1];go(b,s.pos.x+Math.cos(a)*5,s.pos.z+Math.sin(a)*5)}
    else if(intel&&!(camp&&i<3)){go(b,intel.site.pos.x+Math.cos(a)*6,intel.site.pos.z+Math.sin(a)*6)}
    else if(camp){go(b,home.pos.x+Math.cos(a)*5,home.pos.z+Math.sin(a)*5)}
    else{const beat=sites[(i+Math.floor(h.elapsed()/14))%3];go(b,beat.pos.x+Math.cos(a)*7,beat.pos.z+Math.sin(a)*7)}})}
  else{const defuser=near(D.filter(mates),bomb.pos);
   D.forEach((b,i)=>{const a=i*1.7;if(b===defuser){go(b,bomb.pos.x,bomb.pos.z,true)}else go(b,bomb.pos.x+Math.cos(a)*7,bomb.pos.z+Math.sin(a)*7,b.pos.distanceTo(bomb.pos)>22)});
   A.forEach((b,i)=>{const a=(b.phase||i)+i;go(b,bomb.pos.x+Math.cos(a)*9,bomb.pos.z+Math.sin(a)*9,b.pos.distanceTo(bomb.pos)>20)});
   if(defuser){if(defuser.pos.distanceTo(bomb.pos)<2.5){defuser.goal.copy(defuser.pos);if((defuser.defusing=(defuser.defusing||0)+dt)>=5){defuser.defusing=0;end(defuser.team,`BOMB DEFUSED by ${defuser.name}`)}}else defuser.defusing=0}}}
 /* Capture Territory: who holds A, B and C is always on screen, holding them scores, and both squads spread out to attack and defend */
 let score=[0,0],cap=null,held=[],warned={},capHud=null;
 function capture(dt){const zones=h.zones(),p=h.player();if(!zones.length)return;
  if(cap!==zones){cap=zones;score=[0,0];held=zones.map(z=>z.owner);warned={};capHud?.remove();capHud=document.createElement('div');capHud.id='capHud';capHud.style.cssText='position:absolute;left:50%;top:44px;transform:translateX(-50%);z-index:6;display:flex;gap:8px;align-items:center;color:#fff;font:900 14px system-ui;pointer-events:none;text-shadow:0 1px 3px #000';document.getElementById('hud').append(capHud);for(const z of zones){z.tag=null;z.seenOwner=undefined}}
  zones.forEach((z,i)=>{if(z.seenOwner!==z.owner){z.seenOwner=z.owner;if(z.tag)z.g.remove(z.tag);z.tag=letter(z.id,z.owner<0?'#8a8570':COL[z.owner===p.team?0:1]);z.tag.position.y=5.4;z.g.add(z.tag);if(held[i]!==z.owner){h.msg(z.owner===p.team?`WE TOOK ${z.id}`:`ENEMY TOOK ${z.id}`);held[i]=z.owner}}
   if(z.owner>=0)score[z.owner]+=dt;
   const foe=h.all().some(a=>a.alive&&a.team!==p.team&&a.pos.distanceTo(z.pos)<8);if(foe&&z.owner===p.team&&!(warned[z.id]>h.elapsed())){warned[z.id]=h.elapsed()+12;h.msg(`ENEMY IS TAKING ${z.id}`)}});
  capHud.innerHTML=`<b style="color:#4ab8ff">${Math.floor(score[p.team])}</b>`+zones.map(z=>{const col=z.owner<0?'#6d6a58':COL[z.owner===p.team?0:1],pct=Math.min(100,Math.abs(z.progress)*20),into=(z.progress>0?0:1)===p.team?COL[0]:COL[1],here=p.pos.distanceTo(z.pos)<8;return `<span style="min-width:34px;padding:5px 9px;border-radius:9px;text-align:center;border:2px solid ${here?'#fff':'transparent'};background:linear-gradient(to top,${into} ${pct}%,${col} ${pct}%)">${z.id}</span>`}).join('')+`<b style="color:#ff6b55">${Math.floor(score[1-p.team])}</b><small>to 250</small>`;
  zoneOrders(zones,p);
  if(score[0]>=250||score[1]>=250||h.elapsed()>=300)h.finish(score[p.team]>score[1-p.team]?'VICTORY':score[p.team]<score[1-p.team]?'DEFEAT':'DRAW')}
 function zoneOrders(zones,p){for(const team of [0,1]){const squad=alive(team).filter(b=>b!==p&&!b.order),foes=alive(1-team);
   const threatened=zones.filter(z=>z.owner===team&&foes.some(f=>f.pos.distanceTo(z.pos)<14));
   squad.forEach((b,i)=>{const open=zones.filter(z=>z.owner!==team),mine=zones.filter(z=>z.owner===team);
    let z=i%2===0&&threatened.length?near(threatened,b.pos):i%4===3&&mine.length?mine[(i>>2)%mine.length]:open.length?open[i%open.length]:mine[i%mine.length];
    if(b.target?.alive&&b.pos.distanceTo(b.target.pos)<16&&b.pos.distanceTo(z.pos)>9)return;
    const a=(b.phase||i)+i*1.9;b.goal.set(z.pos.x+Math.cos(a)*4,0,z.pos.z+Math.sin(a)*4);b.state=(z.owner===team?'Defend ':'Capture ')+z.id;if(b.pos.distanceTo(b.goal)>6)b.stance=0})}}
 return {
  capture,get score(){return score},
  get sites(){return sites},get bomb(){return bomb},clear,
  reset(){round=0;clear();cap=null;capHud?.remove();capHud=null},
  plant:id=>plant(sites.find(s=>s.id===id)),
  tick(dt){if(round!==h.round()||!bomb)setup();if(bomb.done)return;const p=h.player(),atk=attack();
   if(bomb.carrier&&(!bomb.carrier.alive||bomb.carrier.downed)){bomb.pos.copy(bomb.carrier.pos);bomb.pos.y=h.height(bomb.pos.x,bomb.pos.z);bomb.carrier=null;h.msg('BOMB DROPPED')}
   if(!bomb.carrier&&!bomb.planted){const a=alive(atk).find(a=>a.pos.distanceTo(bomb.pos)<1.8);if(a){bomb.carrier=a;h.msg(a===p?'You picked up the bomb':`${a.name} has the bomb`)}}
   const g=bomb.g,t=h.elapsed(),c=bomb.carrier;
   if(c){g.visible=c!==p;bomb.pos.copy(c.pos);g.position.set(c.pos.x+Math.sin(c.g.rotation.y)*.36,c.pos.y+1.15,c.pos.z+Math.cos(c.g.rotation.y)*.36);g.rotation.set(Math.PI/2,c.g.rotation.y,0);g.scale.setScalar(.8)}
   else{g.visible=true;g.scale.setScalar(bomb.planted?1.2:1.5);g.position.set(bomb.pos.x,bomb.pos.y+(bomb.planted?.25:1+Math.sin(t*3)*.15),bomb.pos.z);g.rotation.set(0,bomb.planted?0:t*2.5,0)}
   g.userData.led.visible=Math.sin(t*(bomb.planted?4+(FUSE-bomb.fuse)*.5:5))>0;
   if(bomb.planted){bomb.fuse-=dt;if((bomb.beep=(bomb.beep||0)-dt)<=0){bomb.beep=Math.max(.2,bomb.fuse/30);h.noise(.04,.25,2600)}if(bomb.fuse<=0){h.blast(bomb.pos);end(atk,`SITE ${bomb.site.id} DESTROYED · attackers take the round`);return}}
   ui(p,dt);if(bomb.done)return;orders(dt);if(bomb.done)return;
   if(!alive(1-atk).length)end(atk,'DEFENDERS ELIMINATED');
   else if(!bomb.planted&&!alive(atk).length)end(1-atk,'ATTACKERS ELIMINATED');
   else if(!bomb.planted&&h.elapsed()>150)end(1-atk,'TIME · the sites held')}
 }
}
