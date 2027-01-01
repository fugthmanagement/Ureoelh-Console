/* Vector Strike lobby (v2): loadout screen. Draws its own UI and drives the existing engine controls,
 * career presets and arena perks, so everything chosen here is what the match uses. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const OPS=['Woodland','Desert','Urban','Football player','Basketball player','Cheerleader','Anime girl','Agent in a suit'],OPC=['#536447','#a08c69','#52616a','#b5352c','#e07a22','#c4418a','#7a5cd0','#15181d'],OPN=i=>(OPS[i]||OPS[0])+(i<3?' Ops':'');
const MODES=['Frontline','Search & Destroy','Capture Territory','Zombie Survival'];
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
 const {career,save,W,X,PW,guns,gearOptions,refresh}=window.VS, lobby=$('lobby');
 const difficulty=$('botDifficulty');if(difficulty){try{const saved=localStorage.getItem('vector-bot-difficulty');if([...difficulty.options].some(o=>o.value===saved))difficulty.value=saved}catch{}difficulty.addEventListener('change',()=>{try{localStorage.setItem('vector-bot-difficulty',difficulty.value)}catch{}draw()})}
 career.variants??={};career.finishes??={};
 const root=document.createElement('div');root.id='vsx';lobby.append(root);
 const q=()=>career.presets[career.activePreset];
 const msgCopy=s=>{const el=document.createElement('div');el.className='vsxToast';el.textContent=s;root.append(el);setTimeout(()=>el.remove(),1200)};
 const streaks=()=>{const s=q();return Array.isArray(s.streaks)&&s.streaks.length===3?s.streaks.slice():['uav','heli',s.ability||'dog']};
 const sentryName=()=>window.VSPack?.SENTRIES.find(r=>r[0]===window.VSPack.sentrySkin())?.[1]||'Gun Cannon';
 const fire=(el,v)=>{if(v!==undefined)el.value=String(v);el.dispatchEvent(new Event('change'))};
 const perk=s=>{const l=X.PERKS[s],id=X.loadout().find(i=>l.some(p=>p[0]===i));return l.find(p=>p[0]===id)||l[0]};
 const art={};
 function gunArt(i,design=career.variants[i],finish=career.finishes[i]){ // side view built from the weapon's own model parts
  const key=i+':'+design+':'+finish;if(art[key])return art[key];
  const parts=guns.build(W[i],i,design,finish).parts,c=document.createElement('canvas');c.width=360;c.height=140;const g=c.getContext('2d');
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [,,y,z,,h,d] of parts){x0=Math.min(x0,z-d/2);x1=Math.max(x1,z+d/2);y0=Math.min(y0,-y-h/2);y1=Math.max(y1,-y+h/2)}
  const k=Math.min(340/(x1-x0),120/(y1-y0)),ox=180-(x0+x1)/2*k,oy=70-(y0+y1)/2*k;
  for(const [name,,y,z,,h,d,col] of parts){const x=ox+(z-d/2)*k,t=oy+(-y-h/2)*k,w=d*k,hh=Math.max(5,h*k);
   g.fillStyle=col;g.strokeStyle='#d7dfdc';g.lineWidth=2;g.beginPath();g.roundRect(x,t,w,hh,name==='barrel'?2:6);g.fill();g.stroke();
   g.fillStyle='#ffffff30';g.fillRect(x+3,t+2,Math.max(0,w-6),3)}
  return art[key]=c.toDataURL();
 }
 let section='mp';
 function draw(){
  const s=q(),a=PW(s.primary)||W[0],b=PW(s.secondary)||W[0],mode=$('mode').value,br=mode==='Battle Royale',selected=selectedWeaponSlot==='secondary'?s.secondary:s.primary,selectedGun=PW(selected)||W[selected],up=career.upgrades[selected]||0;
  const gear=career.gear[selected]||{},has=re=>Object.keys(gear).find(k=>gear[k]&&re.test(k));
  const att=[['OPTIC',has(/optic/i)],['MAGAZINE',has(/magazine/i)],['LASER',has(/laser/i)]];
  const panelScroll=root.querySelector('.vsxPanel')?.scrollTop||0;
  root.innerHTML=`
  <header class="vsxHead"><a href="./" class="vsxBack" aria-label="Return to library">◀</a><div><small>UREOELH / OPERATIONS</small><h1>VECTOR <em>STRIKE</em></h1></div><span class="vsxTip">${br?'BATTLE ROYALE':mode==='Zombie Survival'?'ZOMBIE SURVIVAL':'MULTIPLAYER'}</span></header>
  <nav class="vsxMenu">
   ${[['mp','MULTIPLAYER',!br&&mode!=='Zombie Survival'],['br','BATTLE ROYALE',br],['zombie','ZOMBIE SURVIVAL',mode==='Zombie Survival'],['custom','GUNSMITH',false],['inv','INVENTORY',false],['setup','MATCH SETUP',false],['controls','CONTROLS',false],['account','ACCOUNT',false]].map(([k,n,on])=>`<button type="button" data-a="menu" data-v="${k}" class="${on?'on':''}">${n}</button>`).join('')}
  </nav>
  <div class="vsxPlay">
   <div class="vsxBrief"><small>QUICK DEPLOY</small><strong>${mode}</strong><span>${$('map').value} · ${$('size').value} per team · ${$('botDifficulty')?.selectedOptions[0]?.textContent.split(' · ')[0]||'Regular'} bots</span></div>
   <div class="vsxModes">${br?'':MODES.map(m=>`<button type="button" data-a="mode" data-v="${m}" class="${m===mode?'on':''}">${m==='Capture Territory'?'CAPTURE':m.toUpperCase()}</button>`).join('')}<button type="button" data-a="maps" class="vsxMapPick">MAP · ${$('map').value.toUpperCase()} ▾</button></div>
   <button type="button" class="vsxGo" data-a="play">PLAY NOW<small>${mode} · ${$('map').value}</small></button>${window.VS.resumeCampInfo?.()?`<button type="button" class="vsxGo" data-a="resume-camp" style="background:#254c3c;color:#d5f5e8;margin-top:4px;padding:8px 14px;font-size:17px">RESUME CAMP ${window.VS.resumeCampInfo().round}<small>Gray Mountain · saved squad orders</small></button>`:''}
  </div>
  <div class="vsxStage" aria-hidden="true"></div>
  <aside class="vsxPanel">
   <div class="vsxTitle"><div><small>ACTIVE LOADOUT</small><b>${s.name||'DEFAULT'}</b></div><span>${OPS[s.skin]||OPS[0]}<br>LV ${career.level||1} · $ ${career.cash||0}</span></div>
   <div class="vsxGuns">
    ${[['primary',a,s.primary],['secondary',b,s.secondary]].map(([k,w,i])=>`<button type="button" class="vsxCard gun ${selectedWeaponSlot===k?'selected':''}" data-a="focus" data-v="${k}" aria-pressed="${selectedWeaponSlot===k}"><em>◆ ${w.name}</em><img data-gun="${i}:${career.variants?.[i]||''}" src="${gunArt(i)}" alt="${w.name}"><span>${k.toUpperCase()}<u data-a="armory" aria-label="Change ${k} weapon">CHANGE ▶</u></span></button>`).join('')}
   </div>
   <div class="vsxSelectedWeapon"><b>ACTIVE WEAPON · ${selectedWeaponSlot.toUpperCase()}</b><strong>${selectedGun.name}</strong>${stats(selectedGun,selected)}<small>Damage ${Math.round(selectedGun.damage)} · Range ${Math.round(selectedGun.range)} · Magazine ${window.VS.capacity?.(selected)||selectedGun.mag} · Upgrade ${up}/5</small><button type="button" data-a="custom">EDIT IN GUNSMITH ▶</button></div>
   <div class="vsxRow">
    <button type="button" class="vsxCard op" data-a="pick" data-v="skin"><em>◆ ${OPN(s.skin)}</em><i style="--c:${OPC[s.skin]||OPC[0]}"></i></button>
    ${att.map(([n,v])=>`<button type="button" class="vsxCard att${v?' on':''}" data-a="custom"><em>◆ ${n}</em><strong>${v?v.replace(/ (magazine|optic|sight)$/i,''):'EMPTY'}</strong></button>`).join('')}
   </div>
   <div class="vsxEquip"><button type="button" data-a="pick" data-v="lethal"><small>LETHAL</small><b>${$('lethalType').selectedOptions[0]?.textContent}</b></button><button type="button" data-a="pick" data-v="tactical"><small>TACTICAL</small><b>${$('tacticalType').selectedOptions[0]?.textContent}</b></button></div><div class="vsxMeleePick"><button type="button" data-a="pick" data-v="melee">◆ MELEE STYLE · ${$('meleeStyle').selectedOptions[0]?.textContent||'Gun butt'} ▾</button></div>
   <div class="vsxMeleePick"><button type="button" data-a="pick" data-v="aircounter">◆ AIR COUNTER · ${X.AIR_COUNTERS?.[s.airCounter??'pulse']?.label||'NONE'} ▾</button></div>
   <div class="vsxBlocks">
    <section><h4>SCORESTREAKS</h4><div>${streaks().map((k,n)=>`<button type="button" data-a="pick" data-v="streak${n}" title="Tap to change">${ICON[k]||ICON.perk}<small>${k==='sentry'?sentryName():X.STREAKS[k].name} ${X.STREAKS[k].cost}</small></button>`).join('')}</div></section>
    <section><h4>PERKS</h4><div>${[1,2,3].map(n=>`<button type="button" class="p${n}" data-a="pick" data-v="perk${n}">${ICON.perk}<small>${perk(n)[1]}</small></button>`).join('')}</div></section>
   </div>
   <div class="vsxSlots">${career.presets.map((_,i)=>`<button type="button" data-a="slot" data-v="${i}" class="${i===career.activePreset?'on':''}">${i+1}</button>`).join('')}</div>
   <div class="vsxName"><b>LOADOUT ${career.activePreset+1}</b>
    <button type="button" data-a="rename" aria-label="Rename loadout">✎</button><button type="button" data-a="copy" aria-label="Copy loadout">⧉</button><button type="button" data-a="paste" aria-label="Paste copied loadout">▣</button><button type="button" class="hint" data-a="suggest" aria-label="Suggest matching build">💡</button></div>
  </aside>`;
  root.querySelector('.vsxPanel').scrollTop=panelScroll;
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
  if(k==='skin')sheet('OPERATOR',OPS.map((n,i)=>opt(k,i,s.skin===i,n,i<3?'Uniform (looks only)':'Character skin (looks only)')).join(''));
  else if(k==='map'){const opts=[...$('map').options];sheet('SELECT BATTLEFIELD',opts.map(o=>opt('map',o.value,o.value===$('map').value,o.text,'Map layout')).join(''))}
  else if(k==='lethal'||k==='tactical'){const el=$(k+'Type');sheet('SELECT '+k.toUpperCase()+' EQUIPMENT',[...el.options].map(o=>opt(k,o.value,o.value===el.value,o.text,'Equip for next operation')).join(''))}
  else if(k==='aircounter')sheet('AIR COUNTER · OPTIONAL SUPPORT',opt(k,'none',s.airCounter==='none','None','No air counter item')+Object.entries(X.AIR_COUNTERS||{}).map(([id,item])=>opt(k,id,(s.airCounter??'pulse')===id,item.label,(career.level||1)<item.level?'LOCKED · LEVEL '+item.level:'UNLOCKED · 3 charges per life')).join(''));
  else if(k==='melee'){const opts=[...$('meleeStyle').options];sheet('MELEE / CLOSE QUARTERS',opts.map(o=>opt('melee',o.value,o.value===$('meleeStyle').value,o.text,'Combat animation and damage profile')).join(''))}
  else if(k.startsWith('streak')){const n=+k.slice(6),cur=streaks();sheet('SCORESTREAK '+(n+1),Object.entries(X.STREAKS).map(([id,v])=>opt(k,id,cur[n]===id,v.name,v.cost+' points'+(id==='sentry'?' · Choose model':'')+(cur.includes(id)&&cur[n]!==id?' · swaps slot':''))).join(''))}
  else{const n=+k.slice(4);sheet('PERK SLOT '+n,X.PERKS[n].map(([id,name,desc])=>opt(k,id,perk(n)[0]===id,name,desc)).join(''))}
 }
 function pickSentry(n){
  const pack=window.VSPack;if(!pack)return msgCopy('Sentry models are loading');
  sheet('SELECT SENTRY PLATFORM',pack.SENTRIES.map(([id,name,level,cost])=>{
   const lock={key:'sentry:'+id,level,cost},unlocked=pack.isOpen(lock),selected=pack.sentrySkin()===id,st=pack.SENTRY_STATS[id];
   return `<button type="button" data-a="sentry-model" data-v="${id}" data-slot="${n}" class="${selected?'on':''}"><img data-sentry="${id}" alt="${name} model" style="width:94px;height:52px;object-fit:contain"><b>${name}</b><small>${unlocked?'Unlocked · Select':'Locked · Lv '+level+' or unlock for $'+cost}</small><small>${st.role} · ${st.damage} DMG · ${st.range} RANGE · ${st.hp} HP · ${st.ammo} CAP</small></button>`
  }).join(''));
  $('vsxSheet').querySelectorAll('[data-sentry]').forEach(img=>pack.sentryPicture(img.dataset.sentry).then(src=>{if(img.isConnected)img.src=src}).catch(()=>{}));
 }
 function equipStreak(n,v){const active=q(),choices=streaks(),at=choices.indexOf(v);if(at>=0)choices[at]=choices[n];choices[n]=v;active.streaks=choices;active.ability=choices.includes('flame')&&!choices.includes('dog')?'flame':'dog';save()}
 /* ---- armory: class tabs -> designs -> edit ---- */
 const CLASS=['Sidearm','Assault','LMG','Sniper','SMG','Shotgun'];
 let selectedWeaponSlot=window.VS.getLobbyWeaponSlot?.()||'primary',slot=selectedWeaponSlot,cls=q()[selectedWeaponSlot],loadoutClipboard=null;
 function focusSlot(k){selectedWeaponSlot=slot=k==='secondary'?'secondary':'primary';window.VS.focusLobbyWeapon?.(selectedWeaponSlot)}
 const stats=(w,id)=>{const actual=id===undefined?null:window.VS.weaponBars?.(id);const items=Array.isArray(actual)?actual.map(([k,v])=>[({Power:'DMG',Tempo:'RATE',Reach:'RANGE',Capacity:'MAG',Control:'CTRL',Agility:'MOVE',Reload:'RELOAD'})[k]||k.toUpperCase(),Number(v)/100]):[['DMG',w.damage/150],['RATE',.08/w.rate],['RANGE',w.range/210],['MAG',w.mag/110]];return `<span class="vsxStats">${items.map(([n,v])=>`<i>${n}<b style="--v:${Math.min(100,Math.max(4,Math.round(v*100)||4))}%"></b></i>`).join('')}</span>`}
 function armory(k){focusSlot(k);cls=q()[k];showArmory()}
 function showArmory(){
  const cur=q()[slot];
  sheet((slot==='primary'?'PRIMARY':'SECONDARY')+' · CHOOSE WEAPON',
   `<nav class="vsxTabs">${CLASS.map((n,i)=>`<button type="button" data-a="cls" data-v="${i}" class="${i===cls?'on':''}">${n}</button>`).join('')}</nav>`+
   guns.DESIGNS[cls].map(([id,name],index)=>{const lock=window.VSPack?.lockFor(cls,index,id),shut=!!lock&&!on0(cur,cls,id)&&!window.VSPack.isOpen(lock);const w=guns.build(W[cls],cls,id,career.finishes[cls]),on=cur===cls&&PW(cls).design===id;
    return `<div class="vsxGun${on?' on':''}"><img data-gun="${cls}:${id||''}" src="${gunArt(cls,id)}" alt=""><b>${name}</b>${stats(w)}<span class="vsxBtns"><button type="button" data-a="equip" data-v="${id}">${shut?'🔒 Lv '+lock.level+' or $'+lock.cost:on?'✓ EQUIPPED':'SELECT'}</button><button type="button" data-a="edit" data-v="${id}">EDIT ✎</button></span></div>`}).join(''));
  $('vsxSheet').classList.add('armory');
 }
 function on0(cur,c,id){return cur===c&&PW(c).design===id}
 function equipDesign(id){const index=guns.DESIGNS[cls].findIndex(d=>d[0]===id),lock=window.VSPack?.lockFor(cls,index,id);if(lock&&!on0(q()[slot],cls,id)&&!window.VSPack.buy(lock))return;career.variants[cls]=id;const s=q();if(slot==='primary')fire($('weapon'),cls);else{s.secondary=cls;save();refresh()}save()}
 function editor(){
  const w=PW(cls),gear=career.gear[cls]??={},owned=(career.owned??={})[cls]??={};
  sheet('EDIT · '+w.name,
   `<div class="vsxBig"><img data-gun="${cls}:${career.variants?.[cls]||''}" src="${gunArt(cls)}" alt="${w.name}">${stats(w,cls)}<small>Damage ${Math.round(w.damage)} · Range ${Math.round(w.range)} · Mag ${window.VS.capacity?.(cls)||w.mag} · Cash $${career.cash}</small></div>`+
   `<p><b>FINISH</b></p>`+Object.entries(guns.FINISHES).map(([id,[n,c]])=>`<button type="button" data-a="finish" data-v="${id}" class="${(career.finishes[cls]||'stock')===id?'on':''}"><i class="vsxSwatch" style="background:${c||'linear-gradient(90deg,#333,#795038)'}"></i>${n}</button>`).join('')+
   `<p><b>ATTACHMENTS</b></p>`+gearOptions.map(([n,cost,description])=>`<button type="button" data-a="gear" data-v="${n}" class="${gear[n]?'on':''}"><b>${n}</b><small>${gear[n]?'Equipped · tap to remove':cost===0?'Free':owned[n]?'Owned':'$'+cost}</small>${description?`<small class="vsGearDescription">${description}</small>`:''}</button>`).join('')+
   `<button type="button" class="vsxBackBtn" data-a="back">◀ BACK TO WEAPONS</button>`);
  $('vsxSheet').classList.add('armory');
 }
 function toggleGear(name){
  const gear=career.gear[cls]??={},owned=(career.owned??={})[cls]??={},cost=gearOptions.find(g=>g[0]===name)[1];
  if(gear[name]){owned[name]=true;delete gear[name]}
  else if(owned[name]||career.cash>=cost){if(!owned[name])career.cash-=cost;owned[name]=true;const group=window.VS.gearGroup?.(name)||['magazine','optic','grip','stock'].find(t=>name.toLowerCase().includes(t));if(group)for(const k of Object.keys(gear))if((window.VS.gearGroup?.(k)||['magazine','optic','grip','stock'].find(t=>k.toLowerCase().includes(t)))===group)delete gear[k];gear[name]=true}
  refresh();save();
 }
 function customize(){focusSlot(selectedWeaponSlot);cls=q()[selectedWeaponSlot];editor()}
 function onClick(e){
  const t=e.target.closest('[data-a]');if(!t)return;
  const a=t.dataset.a,v=t.dataset.v,s=q();
  if(a==='close'){close();focusSlot(selectedWeaponSlot);draw();return}
  if(a==='play'){close();$('deploy').click();return}
  if(a==='resume-camp'){close();window.VS.resumeCamp?.();return}
  if(a==='focus'){focusSlot(v);draw();return}
  if(a==='armory'){const k=t.closest('[data-v="secondary"]')?'secondary':'primary';focusSlot(k);draw();return armory(k)}
  if(a==='custom'){e.stopPropagation();focusSlot(selectedWeaponSlot);cls=s[selectedWeaponSlot];editor();return}
  if(a==='cls'){cls=+v;showArmory();return}
  if(a==='equip'){equipDesign(v);if(career.variants[cls]!==v)return;showArmory();draw();return}
  if(a==='edit'){equipDesign(v);if(career.variants[cls]!==v)return;draw();editor();return}
  if(a==='back'){showArmory();draw();return}
  if(a==='finish'){career.finishes[cls]=v;refresh();save();draw();editor();return}
  if(a==='gear'){toggleGear(v);draw();editor();return}
  if(a==='menu'){
   if(v==='custom')return customize();
   if(v==='setup'){close();lobby.classList.add('vsx-setup');return}
   if(v==='inv'){window.VSRewards?.openInventory();return}
   if(v==='controls'){$('settingsOpen').click();return}
   if(v==='account'){const a=$('vsCloudOpen');if(a)a.click();else msgCopy('Account is still loading');return}
   document.querySelector(`[data-mode="${v==='br'?'Battle Royale':v==='zombie'?'Zombie Survival':'Frontline'}"]`).click();
  }
  if(a==='mode')document.querySelector(`[data-mode="${v.replace('&','\\&')}"]`)?.click();
  if(a==='slot'){career.activePreset=+v;const n=q();$('weapon').value=n.primary;$('skin').selectedIndex=n.skin;fire($('skin'));focusSlot(selectedWeaponSlot);save()}
  if(a==='maps')return pick('map');
  if(a==='pick'){if(v==='primary'||v==='secondary'){focusSlot(v);draw();return armory(v)}return pick(v)}
  if(a==='sentry-model'){if(!window.VSPack?.selectSentry(v)){msgCopy('Not enough cash to unlock this model');return}equipStreak(+t.dataset.slot,'sentry');close();draw();return}
  if(a==='set'){const k=t.dataset.k;
   if(k==='primary')fire($('weapon'),+v);
   else if(k==='map')fire($('map'),v);
   else if(k==='aircounter'){const item=X.AIR_COUNTERS?.[v];if(v!=='none'&&(!item||(career.level||1)<item.level)){msgCopy('COUNTER LOCKED · LEVEL '+(item?.level||1));return}s.airCounter=v;save()}
   else if(k==='melee')fire($('meleeStyle'),v);
   else if(k==='lethal'||k==='tactical'){fire($(k+'Type'),v);try{localStorage.setItem('vector-'+k+'Type',v)}catch{}}
   else if(k==='skin'){$('skin').selectedIndex=+v;fire($('skin'))}
   else if(k==='secondary'){s.secondary=+v;save()}
   else if(k.startsWith('streak')){const n=+k.slice(6);if(v==='sentry')return pickSentry(n);equipStreak(n,v)}
   else{const n=+k.slice(4);X.setLoadout([1,2,3].map(i=>i===n?v:perk(i)[0]))}
   close()}
  if(a==='rename'){const n=window.prompt('Loadout name',s.name||'DEFAULT');if(n!==null){s.name=n.trim().slice(0,18).replace(/[<>&"]/g,'')||undefined;save()}}
  if(a==='copy'){loadoutClipboard=JSON.parse(JSON.stringify(s));loadoutClipboard.streaks=[...streaks()];const to=(career.activePreset+1)%career.presets.length;career.presets[to]=JSON.parse(JSON.stringify(loadoutClipboard));career.presets[to].streaks=[...(loadoutClipboard.streaks||streaks())];save();draw();msgCopy('COPIED TO LOADOUT '+(to+1));return}
  if(a==='paste'){if(!loadoutClipboard)return;career.presets[career.activePreset]=JSON.parse(JSON.stringify(loadoutClipboard));career.presets[career.activePreset].streaks=[...(loadoutClipboard.streaks||[])];save();draw();msgCopy('LOADOUT PASTED');return}
  if(a==='suggest'){const [perks,streak]=SYN[WID[s.primary]];X.setLoadout(perks.slice());s.ability=streak;s.streaks=['uav','heli',streak];save()}
  draw();
 }
 root.addEventListener('click',onClick);
 const x=document.createElement('button');x.type='button';x.id='vsxSetupClose';x.textContent='✕ CLOSE';x.onclick=()=>{close();draw()};lobby.append(x);
 for(const id of ['weapon','skin','mode','map','size','lethalType','tacticalType','meleeStyle'])$(id)?.addEventListener('change',draw);
 const fit=()=>{const w=innerWidth,h=innerHeight;lobby.style.setProperty('--k',Math.min(w/1280,h/590,1.6).toFixed(3))};
 addEventListener('resize',fit);fit();
 new MutationObserver(()=>{if(!lobby.hidden){fit();focusSlot(selectedWeaponSlot);draw()}else close()}).observe(lobby,{attributes:true,attributeFilter:['hidden']});
 draw();
});
})();
