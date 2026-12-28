/* Vector Strike mobile HUD support: scorestreak dock, tactical-map access, and touch spacing. */
(()=>{'use strict';
const $=id=>document.getElementById(id),ready=fn=>{if(window.VS)fn();else setTimeout(()=>ready(fn),60)};
let spaceTimer=null;
const ANCHORS=['#streakDock','#stick','#actions button','#weaponDock','#radar','#posture','#hip','#equipControls button'];
const CONTROLS=['#stick','#hip','#posture','#equipControls button','#actions button','#pause','#squadToggle','#vsAllBtn','#streakDock'];
const offsets=new Map();
ready(()=>{
 const h=$('hud');if(!h)return;let dock=$('streakDock');
 if(!dock){dock=document.createElement('div');dock.id='streakDock';dock.setAttribute('aria-label','Equipped scorestreaks');h.append(dock)}
 const old=$('streakButton');if(old)old.hidden=true;
 /* rows inside the weapon dock: streaks over the primary, equipment over the secondary */
 const wd=$('weaponDock'),eq=$('equipControls');if(wd){wd.append(dock);if(eq)wd.append(eq)}
 const render=()=>{if(!window.VS?.equipped)return;const state=window.VS.uiState?.()||{},active=state.stage==='match'&&!state.paused&&!state.briefing;document.body.classList.toggle('vs-briefing',!!state.briefing);const mapButton=$('vsAllBtn');if(mapButton)mapButton.hidden=!active;dock.hidden=!active;if(!active){dock.replaceChildren();return}const st=window.VS.mapState?.()?.mode==='Battle Royale'?(window.VS.brInventory?.()?.active||[]):(window.VS.equipped()||[]);
  dock.replaceChildren(...Array.from({length:3},(_,i)=>{const id=st[i],b=document.createElement('button');b.type='button';b.dataset.streak=id||'';b.title=id?'Use '+id:'Empty scorestreak slot';b.textContent=id?(({uav:'UAV',heli:'HELI',sentry:'SENTRY',grenade:'BARRAGE',mortar:'MORTAR',armor:'ARMOR',dog:'K9',flame:'FLAME'})[id]||String(id).toUpperCase()):'EMPTY';b.classList.toggle('empty',!id);if(id&&window.VS.streakInfo&&window.VS.mapState?.()?.mode!=='Battle Royale'){const q=window.VS.streakInfo(id);b.textContent+=q.have>=q.cost?' ✓':' '+q.have+'/'+q.cost;b.classList.toggle('ready',q.have>=q.cost)}b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(id==='heli'&&window.VS.mapState?.()?.mode!=='Battle Royale'&&window.VS.chooseHeli)window.VS.chooseHeli();else if(id==='sentry')openSentryPicker();else if(id)window.VS.useStreak(id);else if(window.VS.mapState?.()?.mode==='Battle Royale')window.dispatchEvent(new Event('vector-market-open'))});return b}));
 };
 render();setInterval(render,850);
 const squad=$('squadToggle'),menu=$('squad');
 const squadCheck=()=>{const ui=window.VS?.uiState?.()||{},st=window.VS?.mapState?.(),has=ui.stage==='match'&&!ui.paused&&!ui.briefing&&st?.mode!=='Battle Royale'&&!!st?.bots?.some(b=>b.alive&&b.team===st?.p?.team);if(squad){squad.hidden=!has;if(has)squad.textContent='SQUAD ▾'}if(menu&&!has)menu.hidden=true};
 squadCheck();setInterval(squadCheck,700);
});
async function openSentryPicker(){
 let pack=window.VSPack,vs=window.VS;for(let i=0;i<30&&(!pack||!vs);i++){await new Promise(r=>setTimeout(r,100));pack=window.VSPack;vs=window.VS}
 if(!pack||!Array.isArray(pack.SENTRIES)||!vs){const note=document.createElement('div');note.textContent='Sentry models are still loading. Try again in a moment.';note.style.cssText='position:fixed;z-index:1600;top:18%;left:50%;transform:translateX(-50%);padding:14px;background:#182633;color:#fff;border:1px solid #d8c46b';document.body.append(note);setTimeout(()=>note.remove(),2400);return}
 document.getElementById('vsSentryPicker')?.remove();
 const modal=document.createElement('section');modal.id='vsSentryPicker';modal.setAttribute('role','dialog');modal.setAttribute('aria-label','Choose sentry gun');
 modal.style.cssText='position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:14px;background:#050a10ed;color:#fff;font:700 13px system-ui';
 const card=document.createElement('div');card.style.cssText='width:min(680px,96vw);max-height:88vh;overflow:auto;padding:14px;background:#111d26;border:1px solid #d8c46b;box-shadow:0 18px 60px #000c';
 const head=document.createElement('header');head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;color:#f3d56a;font-size:16px';head.textContent='SELECT SENTRY PLATFORM';
 const close=document.createElement('button');close.textContent='CLOSE';close.style.cssText='padding:8px 12px;background:#283a43;color:#fff;border:1px solid #ffffff55';close.onclick=()=>modal.remove();head.append(close);
 const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px';
 const note=document.createElement('p');note.style.cssText='min-height:18px;color:#ffcf87;font-size:11px;margin:10px 0 0';
 for(const row of pack.SENTRIES){
  const id=row[0],name=row[1],level=row[2],cost=row[3],lock={key:'sentry:'+id,level,cost},unlocked=pack.isOpen(lock),selected=pack.sentrySkin()===id;
  const b=document.createElement('button');b.type='button';b.style.cssText='position:relative;min-height:126px;padding:8px;background:#1a2b35;color:#fff;border:1px solid '+(selected?'#f4d15c':'#ffffff44')+';text-align:left';b.setAttribute('aria-pressed',String(selected));
  const title=document.createElement('strong');title.textContent=name;b.append(title);
  const meta=document.createElement('small');meta.style.cssText='display:block;margin-top:5px;color:#c4d0cf';meta.textContent=unlocked?'UNLOCKED · READY':'LOCKED · LEVEL '+level+' / COST '+cost;b.append(meta);
  if(pack.sentrySkin()===id){const selected=document.createElement('small');selected.style.cssText='display:block;color:#f4d15c;margin-top:4px';selected.textContent='CURRENT MODEL';b.append(selected)}
  if(pack.sentryPicture){const img=document.createElement('img');img.alt=name+' 3D model';img.style.cssText='display:block;width:100%;height:72px;object-fit:contain;margin-top:4px;background:linear-gradient(135deg,#202e38,#0b1218)';b.append(img);pack.sentryPicture(id).then(src=>{img.src=src}).catch(()=>{img.alt=name+' preview unavailable'})}
  b.onclick=()=>{if(!pack.selectSentry(id)){note.textContent='Not enough cash to unlock '+name+'.';return}modal.remove();vs.useStreak('sentry')};
  grid.append(b);
 }
 card.append(head,grid,note);modal.append(card);modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});document.body.append(modal);
}
function spaceOut(){
 let hasSavedLayout=false;try{hasSavedLayout=!!localStorage.getItem('vector-hud-layout-v1')}catch{}if($('hud')?.hidden||document.body.classList.contains('vs-hud-edit')||hasSavedLayout)return;
 const els=CONTROLS.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length>0);
 for(const e of els){offsets.delete(e);e.style.translate=''}
 const anchor=e=>ANCHORS.some(s=>e.matches(s)),GAP=10;
 for(let pass=0;pass<10;pass++){let moved=false;for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
  const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect(),ox=Math.min(a.right,b.right)-Math.max(a.left,b.left)+GAP,oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+GAP;
  if(ox<=0||oy<=0)continue;const mover=anchor(els[j])?els[i]:els[j],ref=mover===els[j]?a:b,mr=mover===els[j]?b:a;if(anchor(mover))continue;
  const o=offsets.get(mover)||{x:0,y:0},mc=(mr.left+mr.right)/2,rc=(ref.left+ref.right)/2,mcy=(mr.top+mr.bottom)/2,rcy=(ref.top+ref.bottom)/2;
  if(ox<oy)o.x+=(mc>=rc?ox:-ox);else o.y+=(mcy>=rcy?oy:-oy);offsets.set(mover,o);mover.style.translate=o.x+'px '+o.y+'px';moved=true;
 }if(!moved)break}
}
const scheduleSpace=()=>{clearTimeout(spaceTimer);spaceTimer=setTimeout(spaceOut,120)};
ready(()=>{window.addEventListener('resize',scheduleSpace);const h=$('hud');if(h)new MutationObserver(scheduleSpace).observe(h,{attributes:true,attributeFilter:['hidden']});const b=$('briefing');if(b)new MutationObserver(scheduleSpace).observe(b,{attributes:true,attributeFilter:['hidden']});setTimeout(scheduleSpace,700)});
ready(()=>{
 const h=$('hud');if(!h)return;
 let b=$('vsAllBtn');if(!b){b=document.createElement('button');b.id='vsAllBtn';b.type='button';b.hidden=true;b.textContent='MAP';b.setAttribute('aria-label','Open full tactical map');h.append(b)}
 b.onclick=()=>{if(window.VS?.openTacticalMap)window.VS.openTacticalMap();else $('radar')?.click()};
});
ready(()=>{const radar=$('radar');if(radar&&!radar.dataset.mapTapBound){radar.dataset.mapTapBound='1';radar.addEventListener('click',()=>window.VS?.openTacticalMap?.())}});
})();ready(()=>{const style=document.createElement('style');style.textContent=`
#stats,#tally,#tripButton{display:none!important}
#topBar{left:50%!important;right:auto!important;top:8px!important;transform:translateX(-50%)!important;width:max-content!important;max-width:calc(100vw - 166px)!important;flex-wrap:wrap!important;justify-content:center!important;border-radius:3px!important;gap:0!important}
#topBar span{padding:5px 7px!important;min-width:46px!important}
#radar{left:auto!important;right:10px!important;top:10px!important;width:88px!important;height:88px!important;border-radius:2px!important;border:2px solid #dce5e1!important;box-shadow:0 0 0 3px #1018209c,0 6px 18px #0009!important;pointer-events:auto!important;cursor:zoom-in!important}
#feed{left:auto!important;right:10px!important;top:108px!important;bottom:auto!important;width:min(160px,30vw)!important;max-height:92px!important;overflow:hidden!important;padding:5px 7px!important;border-radius:4px!important;background:#07121cb8!important;font-size:10px!important;line-height:1.25!important;text-align:right!important;white-space:pre-line!important}
#tacticalMap .mapTop{border-radius:2px!important}
#mapLarge{border-radius:2px!important}
#vsSentryPicker button{touch-action:manipulation}
@media(max-width:700px){#topBar{top:6px!important;max-width:calc(100vw - 166px)!important}#topBar span{padding:4px 5px!important;min-width:42px!important}#topBar small{font-size:7px!important}#topBar b{font-size:11px!important}#radar{width:76px!important;height:76px!important;right:7px!important;top:7px!important}#feed{top:90px!important;right:7px!important;width:128px!important;max-height:76px!important;font-size:9px!important}}
`;document.head.append(style)});
+cost;b.append(meta);
  if(pack.sentrySkin()===id){const selected=document.createElement('small');selected.style.cssText='display:block;color:#f4d15c;margin-top:4px';selected.textContent='CURRENT MODEL';b.append(selected)}
  if(pack.sentryPicture){const img=document.createElement('img');img.alt=name;img.style.cssText='display:block;width:100%;height:54px;object-fit:contain;margin-top:4px';b.append(img);pack.sentryPicture(id).then(src=>{img.src=src}).catch(()=>{})}
  b.onclick=()=>{if(!pack.selectSentry(id)){note.textContent='Not enough cash to unlock '+name+'.';return}modal.remove();vs.useStreak('sentry')};
  grid.append(b);
 }
 card.append(head,grid,note);modal.append(card);modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});document.body.append(modal);
}
function spaceOut(){
 if($('hud')?.hidden)return;
 const els=CONTROLS.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length>0);
 for(const e of els){offsets.delete(e);e.style.translate=''}
 const anchor=e=>ANCHORS.some(s=>e.matches(s)),GAP=10;
 for(let pass=0;pass<10;pass++){let moved=false;for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
  const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect(),ox=Math.min(a.right,b.right)-Math.max(a.left,b.left)+GAP,oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+GAP;
  if(ox<=0||oy<=0)continue;const mover=anchor(els[j])?els[i]:els[j],ref=mover===els[j]?a:b,mr=mover===els[j]?b:a;if(anchor(mover))continue;
  const o=offsets.get(mover)||{x:0,y:0},mc=(mr.left+mr.right)/2,rc=(ref.left+ref.right)/2,mcy=(mr.top+mr.bottom)/2,rcy=(ref.top+ref.bottom)/2;
  if(ox<oy)o.x+=(mc>=rc?ox:-ox);else o.y+=(mcy>=rcy?oy:-oy);offsets.set(mover,o);mover.style.translate=o.x+'px '+o.y+'px';moved=true;
 }if(!moved)break}
}
const scheduleSpace=()=>{clearTimeout(spaceTimer);spaceTimer=setTimeout(spaceOut,120)};
ready(()=>{window.addEventListener('resize',scheduleSpace);const h=$('hud');if(h)new MutationObserver(scheduleSpace).observe(h,{attributes:true,attributeFilter:['hidden']});const b=$('briefing');if(b)new MutationObserver(scheduleSpace).observe(b,{attributes:true,attributeFilter:['hidden']});setTimeout(scheduleSpace,700)});
ready(()=>{
 const h=$('hud');if(!h)return;
 let b=$('vsAllBtn');if(!b){b=document.createElement('button');b.id='vsAllBtn';b.type='button';b.hidden=true;b.textContent='MAP';b.setAttribute('aria-label','Open full tactical map');h.append(b)}
 b.onclick=()=>{if(window.VS?.openTacticalMap)window.VS.openTacticalMap();else $('radar')?.click()};
});
ready(()=>{const radar=$('radar');if(radar&&!radar.dataset.mapTapBound){radar.dataset.mapTapBound='1';radar.addEventListener('click',()=>window.VS?.openTacticalMap?.())}});
})();ready(()=>{const style=document.createElement('style');style.textContent=`
#stats,#tally,#tripButton{display:none!important}
#topBar{left:50%!important;right:auto!important;top:8px!important;transform:translateX(-50%)!important;width:max-content!important;max-width:calc(100vw - 166px)!important;flex-wrap:wrap!important;justify-content:center!important;border-radius:3px!important;gap:0!important}
#topBar span{padding:5px 7px!important;min-width:46px!important}
#radar{left:auto!important;right:10px!important;top:10px!important;width:88px!important;height:88px!important;border-radius:2px!important;border:2px solid #dce5e1!important;box-shadow:0 0 0 3px #1018209c,0 6px 18px #0009!important;pointer-events:auto!important;cursor:zoom-in!important}
#feed{left:auto!important;right:10px!important;top:108px!important;bottom:auto!important;width:min(160px,30vw)!important;max-height:92px!important;overflow:hidden!important;padding:5px 7px!important;border-radius:4px!important;background:#07121cb8!important;font-size:10px!important;line-height:1.25!important;text-align:right!important;white-space:pre-line!important}
#tacticalMap .mapTop{border-radius:2px!important}
#mapLarge{border-radius:2px!important}
#vsSentryPicker button{touch-action:manipulation}
@media(max-width:700px){#topBar{top:6px!important;max-width:calc(100vw - 166px)!important}#topBar span{padding:4px 5px!important;min-width:42px!important}#topBar small{font-size:7px!important}#topBar b{font-size:11px!important}#radar{width:76px!important;height:76px!important;right:7px!important;top:7px!important}#feed{top:90px!important;right:7px!important;width:128px!important;max-height:76px!important;font-size:9px!important}}
`;document.head.append(style)});
