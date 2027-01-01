/* Vector Strike mobile HUD support: scorestreak dock, tactical-map access, and touch spacing. */
(()=>{'use strict';
const $=id=>document.getElementById(id),ready=fn=>{if(window.VS)fn();else setTimeout(()=>ready(fn),60)};
let spaceTimer=null;
const CONTROLS=['#stick','#hip','#posture','#equipControls button','#actions button','#pause','#squadToggle','#vsAllBtn','#streakDock'];
ready(()=>{
 const h=$('hud');if(!h)return;let dock=$('streakDock');
 if(!dock){dock=document.createElement('div');dock.id='streakDock';dock.setAttribute('aria-label','Equipped scorestreaks');h.append(dock)}
 const old=$('streakButton');if(old)old.hidden=true;
 /* Scorestreaks stay above the primary weapon; equipment stays above the secondary. */
 const wd=$('weaponDock'),eq=$('equipControls');if(wd){wd.append(dock);if(eq)wd.append(eq)}
 const counter=document.createElement('button');counter.type='button';counter.id='airCounterAction';counter.hidden=true;counter.style.cssText='position:absolute;bottom:calc(100% + 3px);left:50%;transform:translateX(-50%);width:max-content!important;max-width:100%;min-height:34px!important;padding:4px 10px!important;z-index:10;pointer-events:auto;border:1px solid #eabf65!important;background:#253f4b!important';counter.onclick=e=>{e.preventDefault();e.stopPropagation();window.VS.X?.playerUseCounter();render()};if(wd)wd.append(counter);
 const labels={uav:'UAV',heli:'HELI',sentry:'SENTRY',grenade:'BARRAGE',mortar:'MORTAR',armor:'ARMOR',dog:'K9',flame:'FLAME'};
 const entries=Array.from({length:3},(_,i)=>{const b=document.createElement('button');b.type='button';b.onclick=e=>{e.preventDefault();e.stopPropagation();const id=b.dataset.streak;if(id==='heli'&&window.VS.mapState?.()?.mode!=='Battle Royale'&&window.VS.chooseHeli)window.VS.chooseHeli();else if(id)window.VS.useStreak(id);else if(window.VS.mapState?.()?.mode==='Battle Royale')document.dispatchEvent(new Event('vector-market-open'))};return b});
 dock.replaceChildren(...entries);
 const render=()=>{if(!window.VS?.equipped)return;const state=window.VS.uiState?.()||{},active=state.stage==='match'&&!state.paused&&!state.briefing;document.body.classList.toggle('vs-briefing',!!state.briefing);const mapButton=$('vsAllBtn');if(mapButton)mapButton.hidden=!active;dock.hidden=!active;const air=active?window.VS.X?.playerCounterStatus?.():null;counter.hidden=!air?.available||!air.charges;if(!counter.hidden){counter.disabled=air.cooldown>.05;const text=air.label.toUpperCase()+' ×'+air.charges+(counter.disabled?' · '+Math.ceil(air.cooldown)+'s':'');if(counter.textContent!==text)counter.textContent=text;counter.setAttribute('aria-label',text)}if(!active)return;
  const br=window.VS.mapState?.()?.mode==='Battle Royale',st=br?(window.VS.brInventory?.()?.active||[]):(window.VS.equipped()||[]);
  entries.forEach((b,i)=>{const id=st[i]||'',q=id&&!br?window.VS.streakInfo?.(id):null,status=q?(q.have>=q.cost?' ✓':' '+q.have+'/'+q.cost):'',name=id?(labels[id]||String(id).toUpperCase())+(status):'EMPTY';
   b.dataset.streak=id;b.title=id==='sentry'?'Deploy '+(window.VSPack?.SENTRIES.find(r=>r[0]===window.VSPack.sentrySkin())?.[1]||'sentry'):id?'Use '+id:'Empty scorestreak slot';b.setAttribute('aria-label',name);if(b.textContent!==name)b.textContent=name;b.classList.toggle('empty',!id);b.classList.toggle('ready',!!(q&&q.have>=q.cost));});
 };
 render();setInterval(render,400);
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
