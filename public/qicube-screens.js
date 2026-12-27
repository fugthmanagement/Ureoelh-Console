// Island panel with tap-to-look camera and ground ring, GOAP inspector, and a morale / alert readout.
const hyp=Math.hypot,esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
export function init(Q,W){
 const {T,hero,camera,V}=Q;
 const css=document.createElement('style');css.textContent=`.isle{position:fixed;z-index:6;top:120px;width:min(300px,calc(100vw - 20px));max-height:52vh;overflow:auto;background:#08101ce6;border:1px solid #c9a96a88;border-radius:12px;padding:9px 11px;font:12px/1.4 ui-monospace,monospace;color:#eef4ff;touch-action:pan-y}.isle .row{padding:6px 4px;border-bottom:1px solid #ffffff14;cursor:pointer}.isle .on{background:#ffd98a22}.isle h3{margin:0 0 4px;font-size:11px;letter-spacing:.12em;color:#ffd98a}.isleBtn{position:fixed;z-index:4;top:8px;min-height:40px}#mood{position:fixed;left:50%;transform:translateX(-50%);bottom:4px;z-index:3;font:700 11px system-ui;background:#081525cc;border:1px solid #8eb7db55;border-radius:999px;padding:2px 9px;pointer-events:none;white-space:nowrap}`;document.head.append(css);
 const make=(tag,cls,text,parent=document.body)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;parent.append(e);return e};
 const world=make('div','isle','');world.style.right='10px';const goap=make('div','isle','');goap.style.left='10px';world.hidden=goap.hidden=true;
 const bW=make('button','isleBtn','🗺 Island'),bG=make('button','isleBtn','🧠');bW.style.right='200px';bG.style.right='298px';bW.hidden=bG.hidden=true;
 const mood=make('div','','');mood.id='mood';
 bW.onclick=()=>{world.hidden=!world.hidden;goap.hidden=true;draw()};bG.onclick=()=>{goap.hidden=!goap.hidden;world.hidden=true;draw()};
 addEventListener('keydown',e=>{if(Q.mode!=='play')return;if(e.key==='m')bW.onclick();if(e.key==='g')bG.onclick();if(e.key==='Escape')focus=null});
 let focus=null;
 const ring=new T.Mesh(new T.RingGeometry(5,5.6,40),new T.MeshBasicMaterial({color:'#ffd98a',transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.visible=false;Q.scene.add(ring);
 world.onclick=e=>{const row=e.target.closest('[data-k]');if(!row)return;const k=row.dataset.k;focus=k==='me'?null:k.startsWith('b')?{x:312,z:W.BEACH[+k.slice(1)].z,c:'#ff5b6e',k}:(s=>s&&{x:s.x,z:s.z,c:s.kind==='village'?'#6ee7a8':s.side==='mainland'?'#ff5b6e':'#ff9a62',k})(W.S.sites[k]);draw()};
 function draw(){const S=W.S;if(!S)return;
  if(!world.hidden){const sites=Object.entries(S.sites).filter(([,s])=>s.status!=='gone'),held=sites.filter(([,s])=>s.side==='mainland'&&s.status==='active').length,act=sites.filter(([,s])=>s.status==='active').length,sea=S.recs.filter(r=>r.side==='mainland'&&W.live(r)).length;
   world.innerHTML=`<h3>ISLAND · mainland holds ${held} of ${act}</h3>`+(focus?'<div class="row" data-k="me">◀ Back to me</div>':'')+sites.map(([id,s])=>`<div class="row${focus?.k===id?' on':''}" data-k="${id}">${s.kind==='village'?'🏘':'⛺'} ${esc(s.name)}<br>${s.status==='ruined'?'RUINED':s.alert>1?'FIGHTING':s.alert?'ALERT':'calm'} · morale ${Math.round(s.morale)} · supplies ${s.supplies} · ${W.membersOf(id).length} people</div>`).join('')+`<div class="row" data-k="b${S.wave%3}">⛵ Wave ${S.wave} · ${sea} ashore · next landing ${Math.max(0,Math.ceil(S.timer))}s</div>`}
  if(!goap.hidden){const rows=[...W.rigs.values()].slice(0,16).map(g=>{const r=g.rec;return`<div class="row">${esc(r.name)} <small>(${r.side})</small><br>step: ${r.held?'writing report':r.yielded?'yielded':r.order?'answering report':r.plan?.join(' → ')||r.job||'-'}</div>`});goap.innerHTML='<h3>GOAP INSPECTOR</h3>'+(rows.join('')||'Nobody near.')}}
 let t=0;
 Q.EX.tick.push(dt=>{bW.hidden=bG.hidden=false;if((t-=dt)<=0){t=.5;draw();const S=W.S,camp=Object.values(S?.sites||{}).filter(s=>s.status==='active'&&s.kind==='camp').sort((a,b)=>hyp(a.x-hero.pos.x,a.z-hero.pos.z)-hyp(b.x-hero.pos.x,b.z-hero.pos.z))[0];
   mood.textContent=`${['Calm','Raiders on the road','RAID!'][W.alert]} · Ash ${Math.round(S?.ashMorale??60)}${camp?` · ${camp.name} ${Math.round(camp.morale)}`:''}`;mood.style.borderColor=W.alert>1?'#ff5b6e':W.alert?'#ffb347':'#8eb7db55'}});
 Q.EX.after.push(()=>{ring.visible=!!focus;if(!focus)return;if(hero.foe||hero.stun>0){focus=null;return}const y=Q.ground(focus.x);ring.position.set(focus.x,y+.15,focus.z);ring.material.color.set(focus.c);ring.scale.setScalar(1+Math.sin(Q.clock*3.4)*.04);Q.EX.look=focus});
 Q.EX.view=()=>focus&&{p:V(focus.x+22,Q.ground(focus.x)+28,focus.z+30),l:V(focus.x,Q.ground(focus.x)+1,focus.z)}}
