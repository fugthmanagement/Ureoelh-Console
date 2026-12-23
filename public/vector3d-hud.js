/* Vector Strike HUD support: scorestreak dock, tactical map, and touch-control spacing.
 * This module is presentation-only and reads live state through window.VS.mapState(). */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const ready=fn=>{if(window.VS)fn();else setTimeout(()=>ready(fn),60)};
let mapTimer=null,spaceTimer=null;
const ANCHORS=['#streakDock','#stick','#actions #fire','#weaponDock','#radar'];
const CONTROLS=['#stick','#hip','#posture','#equipControls button','#actions button','#pause','#squadToggle','#vsAllBtn','#streakDock'];
const offsets=new Map();

ready(()=>{
 const h=$('hud');if(!h)return;
 let dock=$('streakDock');
 if(!dock){dock=document.createElement('div');dock.id='streakDock';dock.setAttribute('aria-label','Equipped scorestreaks');h.append(dock)}
 const old=$('streakButton');if(old)old.hidden=true;
 const render=()=>{
  if(!window.VS?.equipped)return;
  const state=window.VS.mapState?.(),br=state?.mode==='Battle Royale';
  const inv=br?window.VS.brInventory?.():null,st=br?(inv?.active||[]):(window.VS.equipped()||[]);
  dock.replaceChildren(...Array.from({length:3},(_,i)=>{
   const id=st[i],b=document.createElement('button');b.type='button';b.dataset.streak=id||'';
   b.title=id?'Use '+id:'Empty scorestreak slot';
   b.textContent=id?(({uav:'UAV',heli:'HELI',sentry:'SENTRY',grenade:'BARRAGE',mortar:'MORTAR',armor:'ARMOR',dog:'K9',flame:'FLAME'})[id]||String(id).toUpperCase()):'EMPTY';
   b.classList.toggle('empty',!id);
   b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(id)window.VS.useStreak(id);else if(br)window.dispatchEvent(new Event('vector-market-open'))});
   return b;
  }));
 };
 render();setInterval(render,850);
 const squad=$('squadToggle'),menu=$('squad');
 const squadCheck=()=>{const st=window.VS?.mapState?.(),has=st?.mode!=='Battle Royale'&&!!st?.bots?.some(b=>b.alive&&b.team===st?.p?.team);if(squad){squad.hidden=!has;if(has)squad.textContent='SQUAD ▾'}if(menu&&!has)menu.hidden=true};
 squadCheck();setInterval(squadCheck,700);
});

function drawMap(){
 const cv=document.querySelector('#vsMapOverlay canvas');
 if(!cv||!window.VS?.mapState)return;
 const st=window.VS.mapState(),S=900;cv.width=S;cv.height=S;
 const g=cv.getContext('2d');if(!g)return;
 const L=st.limit||200,k=(S-40)/(2*L),ox=S/2,oz=S/2;
 const X=x=>ox+x*k,Z=z=>oz+z*k;
 g.fillStyle='#2e4a38';g.fillRect(0,0,S,S);
 for(let i=0;i<400;i++){g.fillStyle=i%3?'#35553f':'#27402f';g.fillRect((i*131)%S,(i*197)%S,6,6)}
 g.strokeStyle='#ffffff26';g.lineWidth=1;g.fillStyle='#e7efe9cc';g.font='bold 14px Arial';
 for(let i=0;i<=8;i++){const p=20+i*(S-40)/8;g.beginPath();g.moveTo(p,0);g.lineTo(p,S);g.moveTo(0,p);g.lineTo(S,p);g.stroke();if(i<8){g.fillText(String.fromCharCode(65+i),p+6,16);g.fillText(String(i+1),6,p+18)}}
 if(st.mode==='Battle Royale'&&st.zone){g.beginPath();g.arc(X(st.zone.x),Z(st.zone.z),st.zone.r*k,0,Math.PI*2);g.fillStyle='#9bcaff18';g.fill();g.strokeStyle='#9bcaff';g.lineWidth=3;g.setLineDash([10,6]);g.stroke();g.setLineDash([])}
 g.fillStyle='#b8c6bd';for(const w of st.walls||[])g.fillRect(X(w.x)-2.5,Z(w.z)-2.5,5,5);
 for(const q of st.loot||[]){if(!q.pos)continue;const x=X(q.pos.x),y=Z(q.pos.z);g.beginPath();g.moveTo(x,y-6);g.lineTo(x+6,y);g.lineTo(x,y+6);g.lineTo(x-6,y);g.closePath();g.fillStyle='#ffd45e';g.fill()}
 if(st.mode==='Capture Territory')for(const t of st.territories||[]){const c=t.owner===st.p.team?'#4ab8ff':t.owner==null||t.owner===2?'#e2d6a3':'#ff6b55';g.beginPath();g.arc(X(t.pos.x),Z(t.pos.z),12,0,Math.PI*2);g.fillStyle=c+'66';g.fill();g.strokeStyle=c;g.lineWidth=3;g.stroke();g.fillStyle='#fff';g.font='bold 16px Arial';g.fillText(t.id,X(t.pos.x)-5,Z(t.pos.z)+5)}
 for(const b of st.bots||[]){if(!b.alive||!b.pos)continue;g.beginPath();g.arc(X(b.pos.x),Z(b.pos.z),6,0,Math.PI*2);g.fillStyle=b.team===st.p.team?'#70d8ff':'#ff6b55';g.fill();g.strokeStyle='#0b1119';g.lineWidth=2;g.stroke()}
 if(st.p?.alive&&st.p.pos){const x=X(st.p.pos.x),y=Z(st.p.pos.z),fx=Math.sin(st.yaw||0),fz=Math.cos(st.yaw||0);g.beginPath();g.moveTo(x+fx*22,y+fz*22);g.lineTo(x+fz*9-fx*6,y-fx*9-fz*6);g.lineTo(x-fz*9-fx*6,y+fx*9-fz*6);g.closePath();g.fillStyle='#fff';g.fill();g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fill();g.strokeStyle='#0b1119';g.lineWidth=2;g.stroke()}
 for(const m of st.merchants||[]){if(!m?.pos)continue;const x=X(m.pos.x),y=Z(m.pos.z);g.fillStyle='#f5c34d';g.strokeStyle='#18252b';g.lineWidth=3;g.beginPath();g.moveTo(x,y-10);g.lineTo(x+10,y);g.lineTo(x,y+10);g.lineTo(x-10,y);g.closePath();g.fill();g.stroke();g.fillStyle='#17212a';g.font='bold 11px Arial';g.fillText('SHOP',x+12,y-10)}
 g.fillStyle='#f2d65e';g.font='bold 18px Arial';g.fillText('N',S-26,30);
}
function scheduleMap(){clearInterval(mapTimer);const ov=$('vsMapOverlay');if(ov?.classList.contains('open')){drawMap();mapTimer=setInterval(drawMap,500)}}
ready(()=>{const ov=$('vsMapOverlay');if(!ov)return;new MutationObserver(scheduleMap).observe(ov,{attributes:true,attributeFilter:['class']});scheduleMap()});

function spaceOut(){
 if($('hud')?.hidden)return;
 const els=CONTROLS.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length>0);
 for(const e of els){offsets.delete(e);e.style.translate=''}
 const anchor=e=>ANCHORS.some(s=>e.matches(s)),GAP=10;
 for(let pass=0;pass<10;pass++){let moved=false;
  for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
   const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect();
   const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left)+GAP,oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+GAP;
   if(ox<=0||oy<=0)continue;
   const mover=anchor(els[j])?els[i]:els[j],ref=mover===els[j]?a:b,mr=mover===els[j]?b:a;
   if(anchor(mover))continue;
   const o=offsets.get(mover)||{x:0,y:0},mc=(mr.left+mr.right)/2,rc=(ref.left+ref.right)/2,mcy=(mr.top+mr.bottom)/2,rcy=(ref.top+ref.bottom)/2;
   if(ox<oy)o.x+=(mc>=rc?ox:-ox);else o.y+=(mcy>=rcy?oy:-oy);
   offsets.set(mover,o);mover.style.translate=o.x+'px '+o.y+'px';moved=true;
  }if(!moved)break;
 }
}
const scheduleSpace=()=>{clearTimeout(spaceTimer);spaceTimer=setTimeout(spaceOut,120)};
ready(()=>{window.addEventListener('resize',scheduleSpace);const h=$('hud');if(h)new MutationObserver(scheduleSpace).observe(h,{attributes:true,attributeFilter:['hidden']});setTimeout(scheduleSpace,700)});
ready(()=>{
 const h=$('hud');if(h&&!$('vsAllBtn')){const b=document.createElement('button');b.id='vsAllBtn';b.type='button';b.textContent='ALL';b.setAttribute('aria-label','Open full tactical map');b.onclick=()=>$('radar')?.click();h.append(b)}
 const mf=document.querySelector('#vsMapOverlay .mapFrame');
 if(mf&&!mf.querySelector('.vsLegend')){const L=document.createElement('div');L.className='vsLegend';L.innerHTML=[['#fff','You'],['#70d8ff','Teammates'],['#ff6b55','Enemies'],['#ffd45e','Supplies'],['#b8c6bd','Cover'],['#9bcaff','Safe zone'],['#f5c34d','Field shop']].map(([c,n])=>'<span><i style="background:'+c+'"></i>'+n+'</span>').join('');mf.append(L)}
});
})();