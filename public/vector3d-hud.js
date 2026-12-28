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
  dock.replaceChildren(...Array.from({length:3},(_,i)=>{const id=st[i],b=document.createElement('button');b.type='button';b.dataset.streak=id||'';b.title=id?'Use '+id:'Empty scorestreak slot';b.textContent=id?(({uav:'UAV',heli:'HELI',sentry:'SENTRY',grenade:'BARRAGE',mortar:'MORTAR',armor:'ARMOR',dog:'K9',flame:'FLAME'})[id]||String(id).toUpperCase()):'EMPTY';b.classList.toggle('empty',!id);if(id&&window.VS.streakInfo&&window.VS.mapState?.()?.mode!=='Battle Royale'){const q=window.VS.streakInfo(id);b.textContent+=q.have>=q.cost?' ✓':' '+q.have+'/'+q.cost;b.classList.toggle('ready',q.have>=q.cost)}b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(id==='heli'&&window.VS.mapState?.()?.mode!=='Battle Royale'&&window.VS.chooseHeli)window.VS.chooseHeli();else if(id)window.VS.useStreak(id);else if(window.VS.mapState?.()?.mode==='Battle Royale')window.dispatchEvent(new Event('vector-market-open'))});return b}));
 };
 render();setInterval(render,850);
 const squad=$('squadToggle'),menu=$('squad');
 const squadCheck=()=>{const ui=window.VS?.uiState?.()||{},st=window.VS?.mapState?.(),has=ui.stage==='match'&&!ui.paused&&!ui.briefing&&st?.mode!=='Battle Royale'&&!!st?.bots?.some(b=>b.alive&&b.team===st?.p?.team);if(squad){squad.hidden=!has;if(has)squad.textContent='SQUAD ▾'}if(menu&&!has)menu.hidden=true};
 squadCheck();setInterval(squadCheck,700);
});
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
})();