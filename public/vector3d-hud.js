/* Vector Strike mobile HUD: direct combat controls, contextual actions, compact kit/support trays. */
(()=>{'use strict';
const $=id=>document.getElementById(id),ready=fn=>{if(window.VS)fn();else setTimeout(()=>ready(fn),60)};
let spaceTimer=null;
const CONTROLS=['#stick','#hip','#posture','#actions button','#pause','#squadToggle','#vsKitQuick','#vsSupportQuick'];
ready(()=>{
 const h=$('hud');if(!h)return;let dock=$('streakDock');
 if(!dock){dock=document.createElement('div');dock.id='streakDock';dock.setAttribute('aria-label','Equipped scorestreaks');h.append(dock)}
 const old=$('streakButton');if(old)old.hidden=true;
 /* Preserve the existing hold/throw, tactical and scorestreak handlers in
    compact drawers. No duplicate permanent movement/firing controls. */
 const wd=$('weaponDock'),eq=$('equipControls');
 h.dataset.compactHud='true';
 const mk=(tag,id,label)=>{const e=document.createElement(tag);e.id=id;if(tag==='button'){e.type='button';e.textContent=label;e.setAttribute('aria-label',label)}return e};
 const kit=mk('button','vsKitQuick','KIT ▴'),supportQuick=mk('button','vsSupportQuick','SUPPORT ▴');
 const kitTray=mk('div','vsKitTray'),supportTray=mk('div','vsSupportTray');
 kitTray.setAttribute('role','group');kitTray.setAttribute('aria-label','Equipment and manual actions');
 supportTray.setAttribute('role','group');supportTray.setAttribute('aria-label','Scorestreaks');
 const trayHeader=(tray,name)=>{const header=document.createElement('header');header.textContent=name;const btn=document.createElement('button');btn.type='button';btn.textContent='×';btn.setAttribute('aria-label','Close '+name);btn.onclick=()=>setTray('');header.append(btn);tray.append(header)};
 let tray='';
 function setTray(name){tray=tray===name?'':name;kitTray.hidden=tray!=='kit';supportTray.hidden=tray!=='support';kit.setAttribute('aria-expanded',String(!kitTray.hidden));supportQuick.setAttribute('aria-expanded',String(!supportTray.hidden));h.dataset.vsTray=tray}
 trayHeader(kitTray,'FIELD KIT');trayHeader(supportTray,'SUPPORT');
 const manual=mk('div','vsKitManual');for(const [act,label] of [['reload','RELOAD'],['use','USE / INTERACT'],['heal','HEAL'],['melee','MELEE']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.manual=act;b.onclick=e=>{e.stopPropagation();$('actions').querySelector('[data-act="'+act+'"]')?.click();setTray('')};manual.append(b)}
 if(eq)kitTray.append(eq);kitTray.append(manual);supportTray.append(dock);
 if(wd)wd.append(kit,supportQuick,kitTray,supportTray);
 kit.onclick=e=>{e.stopPropagation();setTray('kit')};supportQuick.onclick=e=>{e.stopPropagation();setTray('support')};
 kit.setAttribute('aria-controls','vsKitTray');supportQuick.setAttribute('aria-controls','vsSupportTray');
 setTray('');
 eq?.querySelector('[data-act="tactical"]')?.addEventListener('click',()=>setTray(''));
 // Keep the original lethal pointer-hold/release action; close only after release.
 eq?.querySelector('[data-act="lethal"]')?.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'||e.button===0)setTimeout(()=>{if(tray==='kit')setTray('')},0)});
 const counter=document.createElement('button');counter.type='button';counter.id='airCounterAction';counter.hidden=true;counter.style.cssText='position:absolute;bottom:calc(100% + 3px);left:50%;transform:translateX(-50%);width:max-content!important;max-width:100%;min-height:30px!important;padding:4px 10px!important;z-index:10;pointer-events:auto;border:1px solid #eabf65!important;background:#253f4b!important';counter.onclick=e=>{e.preventDefault();e.stopPropagation();window.VS.X?.playerUseCounter();render()};if(wd)wd.append(counter);
 const contextButtons=Object.fromEntries(['use','reload','heal','melee'].map(a=>[a,$('actions').querySelector('[data-act="'+a+'"]')]));
 // The original action buttons are reused, not virtualized: native engine input handlers remain.
 for(const [act,b] of Object.entries(contextButtons)){b.addEventListener('click',()=>setTimeout(render,0));b.classList.add('vsContext');b.hidden=true}
 function showContext(c){const act=c?.active?(c.useLabel?'use':c.urgentHeal&&c.healReady?'heal':c.reloadReady&&c.lowAmmo?'reload':c.healReady?'heal':c.reloadReady?'reload':''):'';h.dataset.vsContext=act;
  for(const [a,b] of Object.entries(contextButtons)){b.hidden=a!==act;const label=a==='use'?c?.useLabel||'USE':a==='heal'?'HEAL ×'+(c?.heals||0):a==='reload'?'RELOAD':'MELEE';const span=b.querySelector('span');if(span&&span.textContent!==label)span.textContent=label;b.setAttribute('aria-label',label)}
 }
 const labels={uav:'UAV',heli:'HELI',sentry:'SENTRY',grenade:'BARRAGE',mortar:'MORTAR',armor:'ARMOR',dog:'K9',flame:'FLAME'};
 const entries=Array.from({length:3},(_,i)=>{const b=document.createElement('button');b.type='button';b.onclick=e=>{e.preventDefault();e.stopPropagation();const id=b.dataset.streak;if(id==='heli'&&window.VS.mapState?.()?.mode!=='Battle Royale'&&window.VS.chooseHeli)window.VS.chooseHeli();else if(id)window.VS.useStreak(id);else if(window.VS.mapState?.()?.mode==='Battle Royale')document.dispatchEvent(new Event('vector-market-open'));setTray('')};return b});
 dock.replaceChildren(...entries);
 const render=()=>{if(!window.VS?.equipped)return;
  const state=window.VS.uiState?.()||{},c=window.VS.mobileHudContext?.()||{},active=!!c.active,air=!!c.air;
  document.body.classList.toggle('vs-briefing',!!state.briefing);
  const mapButton=$('vsAllBtn');if(mapButton)mapButton.hidden=!active;
  h.dataset.vsAir=String(air);kit.hidden=!active;supportQuick.hidden=!active;dock.hidden=!active;showContext(c);
  if(!active&&tray)setTray('');
  const cr=active?window.VS.X?.playerCounterStatus?.():null;
  counter.hidden=!cr?.available||!cr.charges||!!tray;
  if(!counter.hidden){counter.disabled=cr.cooldown>.05;const text=cr.label.toUpperCase()+' ×'+cr.charges+(counter.disabled?' · '+Math.ceil(cr.cooldown)+'s':'');if(counter.textContent!==text)counter.textContent=text;counter.setAttribute('aria-label',text)}
  if(!active)return;
  const br=window.VS.mapState?.()?.mode==='Battle Royale',st=br?(window.VS.brInventory?.()?.active||[]):(window.VS.equipped()||[]);
  let readyCount=0;
  entries.forEach((b,i)=>{const id=st[i]||'',q=id&&!br?window.VS.streakInfo?.(id):null,status=q?(q.have>=q.cost?' ✓':' '+q.have+'/'+q.cost):'',name=id?(labels[id]||String(id).toUpperCase())+(status):'EMPTY';
   b.dataset.streak=id;b.title=id==='sentry'?'Deploy '+(window.VSPack?.SENTRIES.find(r=>r[0]===window.VSPack.sentrySkin())?.[1]||'sentry'):id?'Use '+id:'Empty scorestreak slot';b.setAttribute('aria-label',name);if(b.textContent!==name)b.textContent=name;b.classList.toggle('empty',!id);const available=!!(br?id:q&&q.have>=q.cost);b.classList.toggle('ready',available);readyCount+=+available;});
  const status=readyCount?'SUPPORT · '+readyCount+' READY':'SUPPORT ▴';if(supportQuick.textContent!==status)supportQuick.textContent=status;supportQuick.classList.toggle('ready',readyCount>0);
  for(const b of manual.querySelectorAll('button')){const key=b.dataset.manual,badge=key==='heal'?'HEAL ×'+(c.heals||0):key==='reload'&&c.reloading?'RELOADING':null;if(badge&&b.textContent!==badge)b.textContent=badge;else if(key==='reload'&&!badge&&b.textContent!=='RELOAD')b.textContent='RELOAD'}
 };
 render();setInterval(render,200);
 // Drop any open drawer on pause, context changes, or an input outside the dock.
 h.addEventListener('pointerdown',e=>{if(tray&&!wd.contains(e.target))setTray('')},{passive:true});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&tray)setTray('')});
 /* Keep aim assist in the actual settings panel instead of across the health bar.
    This is the existing engine-owned control, so its handler and preference are unchanged. */
 const moveAssist=()=>{const b=[...document.body.children].find(e=>e.tagName==='BUTTON'&&/^AIM ASSIST (ON|OFF)$/.test(e.textContent));const panel=$('controlSettings')?.querySelector('.panel');if(!b||!panel)return;b.id='vsAimAssistSetting';b.removeAttribute('style');panel.append(b)};
 moveAssist();setTimeout(moveAssist,500);
 const leftFire=$('pref-leftFire');if(leftFire){const sync=()=>{h.dataset.leftFire=String(leftFire.checked)};sync();leftFire.addEventListener('input',sync);leftFire.addEventListener('change',sync)}
 const radar=$('radar');if(radar)radar.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();window.VS?.openTacticalMap?.()}});
 const squad=$('squadToggle'),menu=$('squad');
 const squadCheck=()=>{const ui=window.VS?.uiState?.()||{},st=window.VS?.mapState?.(),has=ui.stage==='match'&&!ui.paused&&!ui.briefing&&st?.mode!=='Battle Royale'&&!!st?.bots?.some(b=>b.alive&&b.team===st?.p?.team);if(squad){squad.hidden=!has;if(has)squad.textContent='SQUAD ▾'}if(menu&&!has)menu.hidden=true};
 squadCheck();setInterval(squadCheck,700);
});
function spaceOut(){
 const h=$('hud');if(!h)return;
 // Geometry is CSS-owned; avoid translating children and breaking the saved HUD.
 h.dataset.layout=innerHeight>innerWidth?'portrait':innerHeight<501?'compact':'wide';
 h.dataset.touchControls=String(CONTROLS.flatMap(s=>[...h.querySelectorAll(s)]).length);
}

const scheduleSpace=()=>{clearTimeout(spaceTimer);spaceTimer=setTimeout(spaceOut,120)};
ready(()=>{window.addEventListener('resize',scheduleSpace);const h=$('hud');if(h)new MutationObserver(scheduleSpace).observe(h,{attributes:true,attributeFilter:['hidden']});const b=$('briefing');if(b)new MutationObserver(scheduleSpace).observe(b,{attributes:true,attributeFilter:['hidden']});setTimeout(scheduleSpace,700)});
ready(()=>{
 const h=$('hud');if(!h)return;
 let b=$('vsAllBtn');if(!b){b=document.createElement('button');b.id='vsAllBtn';b.type='button';b.hidden=true;b.textContent='MAP';b.setAttribute('aria-label','Open full tactical map');h.append(b)}
 b.onclick=()=>{if(window.VS?.openTacticalMap)window.VS.openTacticalMap();else $('radar')?.click()};
});
ready(()=>{const radar=$('radar');if(radar&&!radar.dataset.mapTapBound){radar.dataset.mapTapBound='1';if(!radar.onclick)radar.addEventListener('click',()=>window.VS?.openTacticalMap?.())}});
})();
