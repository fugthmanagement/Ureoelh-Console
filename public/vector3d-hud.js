/* Vector Strike HUD pass (v1): full tactical map redraw and automatic spacing for touch controls.
 * Reads live battle state through window.VS.mapState(), exposed by vector3d.js. Presentation only. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const ready=cb=>window.VS?cb():setTimeout(()=>ready(cb),60);

ready(()=>{const h=$('hud');if(!h)return;const dock=document.createElement('div');dock.id='streakDock';dock.setAttribute('aria-label','Equipped scorestreaks');h.append(dock);const old=$('streakButton');if(old)old.hidden=true;const render=()=>{if(!window.VS?.equipped)return;const state=window.VS.mapState?.(),br=state?.mode==='Battle Royale',inv=br?window.VS.brInventory?.():null,st=br?(inv?.active||[]):(window.VS.equipped()||[]);dock.replaceChildren(...Array.from({length:3},(_,i)=>{const id=st[i],b=document.createElement('button');b.type='button';b.dataset.streak=id||'';b.title=id?'Use '+id:'Empty scorestreak slot';b.textContent=id?(({uav:'UAV',heli:'HELI',sentry:'SENTRY',grenade:'BARRAGE',mortar:'MORTAR',armor:'ARMOR',dog:'K9',flame:'FLAME'})[id]||id.toUpperCase()):'EMPTY';b.classList.toggle('empty',!id);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(id)window.VS.useStreak(id);else if(br)window.dispatchEvent(new Event('vector-market-open'))});return b}));};render();setInterval(render,850);const squad=$('squadToggle'),menu=$('squad');const squadCheck=()=>{const st=window.VS?.mapState?.(),has=st?.mode!=='Battle Royale'&&!!st?.bots?.some(b=>b.alive&&b.team===st?.p?.team);if(squad){squad.hidden=!has;if(has)squad.textContent='SQUAD ▾';}if(menu&&!has)menu.hidden=true};squadCheck();setInterval(squadCheck,700)});
/* ---------- Full tactical map ---------- */
function drawMap(){
 const cv=document.querySelector('#vsMapOverlay canvas');
 if(!cv||!window.VS)return;
 const st=window.VS.mapState();
 const S=900;cv.width=S;cv.height=S;
 const g=cv.getContext('2d');
 const L=st.limit||200,k=(S-40)/(2*L),ox=S/2,oz=S/2;
 const X=x=>ox+x*k,Z=z=>oz+z*k;
 // Terrain
 g.fillStyle='#2e4a38';g.fillRect(0,0,S,S);
 for(let i=0;i<400;i++){g.fillStyle=(i%3?'#35553f':'#27402f');g.fillRect((i*131)%S,(i*197)%S,6,6)}
 // Grid and coordinates
 g.strokeStyle='#ffffff26';g.lineWidth=1;g.fillStyle='#e7efe9cc';g.font='bold 14px Arial';
 for(let i=0;i<=8;i++){const p=20+i*(S-40)/8;g.beginPath();g.moveTo(p,0);g.lineTo(p,S);g.moveTo(0,p);g.lineTo(S,p);g.stroke();
  if(i<8){g.fillText(String.fromCharCode(65+i),p+6,16);g.fillText(String(i+1),6,p+18)}}
 // Battle Royale safe zone
 if(st.mode==='Battle Royale'&&st.zone){g.beginPath();g.arc(X(st.zone.x),Z(st.zone.z),st.zone.r*k,0,Math.PI*2);g.fillStyle='#9bcaff18';g.fill();g.strokeStyle='#9bcaff';g.lineWidth=3;g.setLineDash([10,6]);g.stroke();g.setLineDash([])}
 // Walls and cover
 g.fillStyle='#b8c6bd';for(const w of st.walls||[])g.fillRect(X(w.x)-2.5,Z(w.z)-2.5,5,5);
 // Loot
 g.fillStyle='#ffd45e';for(const q of st.loot||[]){if(!q.pos)continue;g.beginPath();const x=X(q.pos.x),y=Z(q.pos.z);g.moveTo(x,y-6);g.lineTo(x+6,y);g.lineTo(x,y+6);g.lineTo(x-6,y);g.closePath();g.fill()}
 // Territories
 if(st.mode==='Capture Territory')for(const t of st.territories||[]){const c=t.owner===st.p.team?'#4ab8ff':t.owner===undefined||t.owner===null||t.owner===2?'#e2d6a3':'#ff6b55';g.beginPath();g.arc(X(t.pos.x),Z(t.pos.z),12,0,Math.PI*2);g.fillStyle=c+'66';g.fill();g.strokeStyle=c;g.lineWidth=3;g.stroke();g.fillStyle='#fff';g.font='bold 16px Arial';g.fillText(t.id,X(t.pos.x)-5,Z(t.pos.z)+5)}
 // Players
 for(const b of st.bots||[]){if(!b.alive)continue;const friend=b.team===st.p.team;g.beginPath();g.arc(X(b.pos.x),Z(b.pos.z),6,0,Math.PI*2);g.fillStyle=friend?'#70d8ff':'#ff6b55';g.fill();g.strokeStyle='#0b1119';g.lineWidth=2;g.stroke()}
 // Player with heading
 if(st.p.alive){const x=X(st.p.pos.x),y=Z(st.p.pos.z),fx=Math.sin(st.yaw),fz=Math.cos(st.yaw);g.beginPath();g.moveTo(x+fx*22,y+fz*22);g.lineTo(x+fz*9-fx*6,y-fx*9-fz*6);g.lineTo(x-fz*9-fx*6,y+fx*9-fz*6);g.closePath();g.fillStyle='#fff';g.fill();g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fillStyle='#fff';g.fill();g.strokeStyle='#0b1119';g.lineWidth=2;g.stroke()}
 // Field merchants
 for(const m of st.merchants||[]){if(!m?.pos)continue;const x=X(m.pos.x),y=Z(m.pos.z);g.fillStyle='#f5c34d';g.strokeStyle='#18252b';g.lineWidth=3;g.beginPath();g.moveTo(x,y-10);g.lineTo(x+10,y);g.lineTo(x,y+10);g.lineTo(x-10,y);g.closePath();g.fill();g.stroke();g.fillStyle='#17212a';g.font='bold 11px Arial';g.fillText(' g.fillStyle='#f2d65e';g.font='bold 18px Arial';g.fillText('N',S-26,30);
}
let mapTimer=null;
ready(()=>{
 const ov=$('vsMapOverlay');
 if(!ov)return;
 const set=()=>{clearInterval(mapTimer);if(ov.classList.contains('open')){drawMap();mapTimer=setInterval(drawMap,220)}};
 new MutationObserver(set).observe(ov,{attributes:true,attributeFilter:['class']});
});

/* ---------- Automatic touch-control spacing ----------
 * Touch controls that overlap get nudged apart by a few pixels, and anchors stay put. */
const ANCHORS=['#streakDock','#stick','#actions #fire','#weaponDock','#radar'];
const CONTROLS=['#stick','#hip','#posture','#actions [data-act=scope]','#actions [data-act=reload]','#actions [data-act=jump]','#actions #fire','#pause','#squadToggle','#vsAllBtn','#streakDock'];
const offsets=new Map();
function spaceOut(){
 if($('hud')?.hidden)return;
 const els=CONTROLS.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length>0);
 for(const e of els){offsets.delete(e);e.style.translate=''}
 const anchor=e=>ANCHORS.some(s=>e.matches(s));
 const GAP=10;
 for(let pass=0;pass<10;pass++){
  let moved=false;
  for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
   const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect();
   const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left)+GAP;
   const oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+GAP;
   if(ox<=0||oy<=0)continue;
   // Move the non-anchor (or the later one), along the axis with the smaller overlap.
   let mover=anchor(els[j])?els[i]:els[j],ref=mover===els[j]?a:b,mr=mover===els[j]?b:a;
   if(anchor(mover))continue;
   const o=offsets.get(mover)||{x:0,y:0};
   const mc=(mr.left+mr.right)/2,rc=(ref.left+ref.right)/2,mcy=(mr.top+mr.bottom)/2,rcy=(ref.top+ref.bottom)/2;
   if(ox<oy)o.x+=(mc>=rc?ox:-ox);else o.y+=(mcy>=rcy?oy:-oy);
   offsets.set(mover,o);mover.style.translate=`${o.x}px ${o.y}px`;moved=true;
  }
  if(!moved)break;
 }
}
let spaceTimer=null;
const scheduleSpace=()=>{clearTimeout(spaceTimer);spaceTimer=setTimeout(spaceOut,120)};
ready(()=>{
 window.addEventListener('resize',scheduleSpace);
 const hud=$('hud');
 if(hud)new MutationObserver(scheduleSpace).observe(hud,{attributes:true,attributeFilter:['hidden']});
 setTimeout(scheduleSpace,700);
});

/* ALL button and map legend */
ready(()=>{
 const h=$('hud');
 if(h&&!$('vsAllBtn')){const b=document.createElement('button');b.id='vsAllBtn';b.type='button';b.textContent='ALL';b.setAttribute('aria-label','Open full tactical map');b.onclick=()=>$('radar')?.click();h.append(b)}
 const mf=document.querySelector('#vsMapOverlay .mapFrame');
 if(mf&&!mf.querySelector('.vsLegend')){const L=document.createElement('div');L.className='vsLegend';
  L.innerHTML=[['#fff','You'],['#70d8ff','Teammates'],['#ff6b55','Enemies'],['#ffd45e','Supplies'],['#b8c6bd','Cover'],['#9bcaff','Safe zone']].map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join('');mf.append(L)}
});
})();
,x-3.5,y+4)}
 // North marker
 g.fillStyle='#f2d65e';g.font='bold 18px Arial';g.fillText('N',S-26,30);
}
let mapTimer=null;
ready(()=>{
 const ov=$('vsMapOverlay');
 if(!ov)return;
 const set=()=>{clearInterval(mapTimer);if(ov.classList.contains('open')){drawMap();mapTimer=setInterval(drawMap,220)}};
 new MutationObserver(set).observe(ov,{attributes:true,attributeFilter:['class']});
});

/* ---------- Automatic touch-control spacing ----------
 * Touch controls that overlap get nudged apart by a few pixels, and anchors stay put. */
const ANCHORS=['#streakDock','#stick','#actions #fire','#weaponDock','#radar'];
const CONTROLS=['#stick','#hip','#posture','#actions [data-act=scope]','#actions [data-act=reload]','#actions [data-act=jump]','#actions #fire','#pause','#squadToggle','#vsAllBtn','#streakDock'];
const offsets=new Map();
function spaceOut(){
 if($('hud')?.hidden)return;
 const els=CONTROLS.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length>0);
 for(const e of els){offsets.delete(e);e.style.translate=''}
 const anchor=e=>ANCHORS.some(s=>e.matches(s));
 const GAP=10;
 for(let pass=0;pass<10;pass++){
  let moved=false;
  for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
   const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect();
   const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left)+GAP;
   const oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+GAP;
   if(ox<=0||oy<=0)continue;
   // Move the non-anchor (or the later one), along the axis with the smaller overlap.
   let mover=anchor(els[j])?els[i]:els[j],ref=mover===els[j]?a:b,mr=mover===els[j]?b:a;
   if(anchor(mover))continue;
   const o=offsets.get(mover)||{x:0,y:0};
   const mc=(mr.left+mr.right)/2,rc=(ref.left+ref.right)/2,mcy=(mr.top+mr.bottom)/2,rcy=(ref.top+ref.bottom)/2;
   if(ox<oy)o.x+=(mc>=rc?ox:-ox);else o.y+=(mcy>=rcy?oy:-oy);
   offsets.set(mover,o);mover.style.translate=`${o.x}px ${o.y}px`;moved=true;
  }
  if(!moved)break;
 }
}
let spaceTimer=null;
const scheduleSpace=()=>{clearTimeout(spaceTimer);spaceTimer=setTimeout(spaceOut,120)};
ready(()=>{
 window.addEventListener('resize',scheduleSpace);
 const hud=$('hud');
 if(hud)new MutationObserver(scheduleSpace).observe(hud,{attributes:true,attributeFilter:['hidden']});
 setTimeout(scheduleSpace,700);
});

/* ALL button and map legend */
ready(()=>{
 const h=$('hud');
 if(h&&!$('vsAllBtn')){const b=document.createElement('button');b.id='vsAllBtn';b.type='button';b.textContent='ALL';b.setAttribute('aria-label','Open full tactical map');b.onclick=()=>$('radar')?.click();h.append(b)}
 const mf=document.querySelector('#vsMapOverlay .mapFrame');
 if(mf&&!mf.querySelector('.vsLegend')){const L=document.createElement('div');L.className='vsLegend';
  L.innerHTML=[['#fff','You'],['#70d8ff','Teammates'],['#ff6b55','Enemies'],['#ffd45e','Supplies'],['#b8c6bd','Cover'],['#9bcaff','Safe zone']].map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join('');mf.append(L)}
});
})();
