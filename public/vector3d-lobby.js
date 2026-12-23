/* Vector Strike lobby (v2): loadout screen. Draws its own UI and drives the existing engine controls,
 * career presets and arena perks, so everything chosen here is what the match uses. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const OPS=['Woodland','Desert','Urban'];
const MODES=['Frontline','Search & Destroy','Capture Territory'];
const WID=['sidearm','assault','lmg','sniper','smg','shotgun'];
const SYN={sidearm:[['lightweight','steady','quickheal'],'dog'],assault:[['sleight','stopping','quickheal'],'dog'],lmg:[['bandolier','hardhat','juggernaut'],'flame'],
 sniper:[['hardline','marksman','overclock'],'dog'],smg:[['lightweight','ninja','overclock'],'flame'],shotgun:[['sleight','stopping','vengeance'],'flame']};
const svg=d=>`<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const ICON={dog:svg('<path d="M8 18l6-9 5 8h10l5-8 6 9-5 16-11 8-11-8z"/><path d="M19 26h.1M29 26h.1M21 34h6"/>'),
 flame:svg('<path d="M25 5c3 10 13 13 13 25a14 14 0 01-28 0c0-7 4-10 6-15 2 4 3 5 5 6 2-5 0-10 4-16z"/>'),
 uav:svg('<path d="M24 6l4 15 16 8v4l-16-4-2 9 6 4v3l-8-2-8 2v-3l6-4-2-9-16 4v-4l16-8z"/>'),
 heli:svg('<path d="M6 10h36M24 10v8M12 27c0-6 6-9 12-9 9 0 14 6 14 13H18zM12 27H5v-7M18 31l-3 8M32 31l3 8M10 39h30"/>'),
 perk:svg('<path d="M24 4l17 7v12c0 11-7 17-17 21C14 40 7 34 7 23V11z"/><path d="M16 24l6 6 11-12"/>')};
const ready=cb=>window.VS&&window.VS.W?cb():setTimeout(()=>ready(cb),60);
ready(()=>{
 const {career,save,W,X}=window.VS, lobby=$('lobby');
 const root=document.createElement('div');root.id='vsx';lobby.append(root);
 const q=()=>career.presets[career.activePreset];
 const streaks=()=>{const s=q();return Array.isArray(s.streaks)&&s.streaks.length===3?s.streaks.slice():['uav','heli',s.ability||'dog']};
 const fire=(el,v)=>{if(v!==undefined)el.value=String(v);el.dispatchEvent(new Event('change'))};
 const perk=s=>{const l=X.PERKS[s],id=X.loadout().find(i=>l.some(p=>p[0]===i));return l.find(p=>p[0]===id)||l[0]};
 const art={};
 function gunArt(i){ // side view built from the weapon's own model parts
  if(art[i])return art[i];
  const parts=W[i].parts,c=document.createElement('canvas');c.width=360;c.height=140;const g=c.getContext('2d');
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [,,y,z,,h,d] of parts){x0=Math.min(x0,z-d/2);x1=Math.max(x1,z+d/2);y0=Math.min(y0,-y-h/2);y1=Math.max(y1,-y+h/2)}
  const k=Math.min(340/(x1-x0),120/(y1-y0)),ox=180-(x0+x1)/2*k,oy=70-(y0+y1)/2*k;
  for(const [name,,y,z,,h,d,col] of parts){const x=ox+(z-d/2)*k,t=oy+(-y-h/2)*k,w=d*k,hh=Math.max(5,h*k);
   g.fillStyle=col;g.strokeStyle='#d7dfdc';g.lineWidth=2;g.beginPath();g.roundRect(x,t,w,hh,name==='barrel'?2:6);g.fill();g.stroke();
   g.fillStyle='#ffffff30';g.fillRect(x+3,t+2,Math.max(0,w-6),3)}
  return art[i]=c.toDataURL();
 }
 let section='mp';
 function draw(){
  const s=q(),a=W[s.primary]||W[0],b=W[s.secondary]||W[0],mode=$('mode').value,br=mode==='Battle Royale',up=career.upgrades[s.primary]||0;
  const gear=career.gear[s.primary]||{},has=re=>Object.keys(gear).find(k=>gear[k]&&re.test(k));
  const att=[['OPTIC',has(/optic/i)],['MAGAZINE',has(/magazine/i)],['LASER',has(/laser/i)]];
  root.innerHTML=`
  <header class="vsxHead"><a href="./" class="vsxBack" aria-label="Return to library">◀</a><h1>LOADOUT - ${br?'BATTLE ROYALE':'MULTIPLAYER'}</h1><span class="vsxTip">Tap any card to change it</span></header>
  <nav class="vsxMenu">
   ${[['mp','MULTIPLAYER',!br],['br','BATTLE ROYALE',br],['custom','CUSTOMIZATION',false],['inv','INVENTORY',false],['setup','MATCH SETUP',false]].map(([k,n,on])=>`<button type="button" data-a="menu" data-v="${k}" class="${on?'on':''}">${n}</button>`).join('')}
  </nav>
  <div class="vsxPlay">
   <div class="vsxModes">${br?`<span>${$('map').value.toUpperCase()}</span>`:MODES.map(m=>`<button type="button" data-a="mode" data-v="${m}" class="${m===mode?'on':''}">${m==='Capture Territory'?'CAPTURE':m.toUpperCase()}</button>`).join('')}</div>
   <button type="button" class="vsxGo" data-a="play">PLAY NOW<small>${mode} · ${$('map').value}</small></button>
  </div>
  <aside class="vsxPanel">
   <div class="vsxTitle"><b>${s.name||'DEFAULT'}</b><span>${OPS[s.skin]||OPS[0]}</span></div>
   <div class="vsxGuns">
    ${[['primary',a,s.primary],['secondary',b,s.secondary]].map(([k,w,i])=>`<button type="button" class="vsxCard gun" data-a="pick" data-v="${k}"><em>◆ ${w.name}</em><img src="${gunArt(i)}" alt="${w.name}"><span>${k==='primary'?'●'.repeat(Math.min(5,up+1))+'○'.repeat(Math.max(0,4-up)):k.toUpperCase()}<u data-a="custom">GUNSMITH ▶</u></span></button>`).join('')}
   </div>
   <div class="vsxRow">
    <button type="button" class="vsxCard op" data-a="pick" data-v="skin"><em>◆ ${OPS[s.skin]||OPS[0]} Ops</em><i style="--c:${['#536447','#a08c69','#52616a'][s.skin]||'#536447'}"></i></button>
    ${att.map(([n,v])=>`<button type="button" class="vsxCard att${v?' on':''}" data-a="custom"><em>◆ ${n}</em><strong>${v?v.replace(/ (magazine|optic|sight)$/i,''):'EMPTY'}</strong></button>`).join('')}
   </div>
   <div class="vsxBlocks">
    <section><h4>SCORESTREAKS</h4><div>${streaks().map((k,n)=>`<button type="button" data-a="pick" data-v="streak${n}" title="Tap to change">${ICON[k]||ICON.perk}<small>${X.STREAKS[k].name} ${X.STREAKS[k].cost}</small></button>`).join('')}</div></section>
    <section><h4>PERKS</h4><div>${[1,2,3].map(n=>`<button type="button" class="p${n}" data-a="pick" data-v="perk${n}">${ICON.perk}<small>${perk(n)[1]}</small></button>`).join('')}</div></section>
   </div>
   <div class="vsxSlots">${career.presets.map((_,i)=>`<button type="button" data-a="slot" data-v="${i}" class="${i===career.activePreset?'on':''}">${i+1}</button>`).join('')}</div>
   <div class="vsxName"><b>LOADOUT ${career.activePreset+1}</b>
    <button type="button" data-a="rename" aria-label="Rename loadout">✎</button><button type="button" data-a="copy" aria-label="Copy to next loadout">⧉</button><button type="button" class="hint" data-a="suggest" aria-label="Suggest matching build">💡</button></div>
  </aside>`;
 }
 /* ---- sheets (pickers, inventory) ---- */
 function sheet(title,html){
  close();const d=document.createElement('div');d.id='vsxSheet';
  d.innerHTML=`<div><header>${title}<button type="button" data-a="close">✕</button></header><div class="list">${html}</div></div>`;
  lobby.append(d);d.addEventListener('click',onClick);
 }
 function close(){$('vsxSheet')?.remove();lobby.classList.remove('vsx-setup')}
 const opt=(k,v,on,name,desc,img)=>`<button type="button" data-a="set" data-k="${k}" data-v="${v}" class="${on?'on':''}">${img?`<img src="${img}" alt="">`:''}<b>${name}</b><small>${desc||''}</small></button>`;
 function pick(k){
  const s=q();
  if(k==='primary'||k==='secondary')sheet(k.toUpperCase()+' WEAPON',W.map((w,i)=>opt(k,i,s[k]===i,w.name,`Damage ${w.damage} · Range ${w.range} · Mag ${w.mag}`,gunArt(i))).join(''));
  else if(k==='skin')sheet('OPERATOR',OPS.map((n,i)=>opt(k,i,s.skin===i,n,'Uniform (looks only)')).join(''));
  else if(k.startsWith('streak')){const n=+k.slice(6),cur=streaks();sheet('SCORESTREAK '+(n+1),Object.entries(X.STREAKS).map(([id,v])=>opt(k,id,cur[n]===id,v.name,v.cost+' points'+(cur.includes(id)&&cur[n]!==id?' · swaps slot':''))).join(''))}
  else{const n=+k.slice(4);sheet('PERK SLOT '+n,X.PERKS[n].map(([id,name,desc])=>opt(k,id,perk(n)[0]===id,name,desc)).join(''))}
 }
 function customize(){close();lobby.classList.add('vsx-setup');const d=$('gear')?.closest('details');if(d){d.open=true;setTimeout(()=>d.scrollIntoView({block:'nearest'}),30)}}
 function onClick(e){
  const t=e.target.closest('[data-a]');if(!t)return;
  const a=t.dataset.a,v=t.dataset.v,s=q();
  if(a==='close'){close();return}
  if(a==='play'){close();$('deploy').click();return}
  if(a==='custom'){e.stopPropagation();customize();return}
  if(a==='menu'){
   if(v==='custom')return customize();
   if(v==='setup'){close();lobby.classList.add('vsx-setup');return}
   if(v==='inv'){const h=(career.history||[]).slice(0,8).map(m=>`<p>${m.outcome} · ${m.mode} · ${m.k}/${m.d}/${m.a}</p>`).join('')||'<p>No matches played yet.</p>';
    return sheet('INVENTORY',`<p><b>Level ${career.level}</b> · XP ${career.xp} · Cash $${career.cash}</p>${h}`)}
   document.querySelector(`[data-mode="${v==='br'?'Battle Royale':'Frontline'}"]`).click();
  }
  if(a==='mode')document.querySelector(`[data-mode="${v.replace('&','\\&')}"]`)?.click();
  if(a==='slot'){career.activePreset=+v;const n=q();$('weapon').value=n.primary;$('skin').selectedIndex=n.skin;fire($('skin'));save()}
  if(a==='pick')return pick(v);
  if(a==='set'){const k=t.dataset.k;
   if(k==='primary')fire($('weapon'),+v);
   else if(k==='skin'){$('skin').selectedIndex=+v;fire($('skin'))}
   else if(k==='secondary'){s.secondary=+v;save()}
   else if(k.startsWith('streak')){const n=+k.slice(6),q=streaks(),at=q.indexOf(v);if(at>=0)q[at]=q[n];q[n]=v;s.streaks=q;s.ability=q.includes('flame')&&!q.includes('dog')?'flame':'dog';save()}
   else{const n=+k.slice(4);X.setLoadout([1,2,3].map(i=>i===n?v:perk(i)[0]))}
   close()}
  if(a==='rename'){const n=window.prompt('Loadout name',s.name||'DEFAULT');if(n!==null){s.name=n.trim().slice(0,18).replace(/[<>&"]/g,'')||undefined;save()}}
  if(a==='copy'){const to=(career.activePreset+1)%career.presets.length;career.presets[to]={...s};save()
   t.textContent='✓ '+(to+1);setTimeout(draw,700);return}
  if(a==='suggest'){const [perks,streak]=SYN[WID[s.primary]];X.setLoadout(perks.slice());s.ability=streak;s.streaks=['uav','heli',streak];save()}
  draw();
 }
 root.addEventListener('click',onClick);
 const x=document.createElement('button');x.type='button';x.id='vsxSetupClose';x.textContent='✕ CLOSE';x.onclick=()=>{close();draw()};lobby.append(x);
 for(const id of ['weapon','skin','mode','map','size'])$(id)?.addEventListener('change',draw);
 const fit=()=>{const w=innerWidth,h=innerHeight;lobby.style.setProperty('--k',Math.min(w/1280,h/590,1.6).toFixed(3))};
 addEventListener('resize',fit);fit();
 new MutationObserver(()=>{if(!lobby.hidden){fit();draw()}else close()}).observe(lobby,{attributes:true,attributeFilter:['hidden']});
 draw();
});
})();
