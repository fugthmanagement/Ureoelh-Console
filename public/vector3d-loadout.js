/* Vector Strike loadout screen (v1).
 * Renders the right-hand loadout column in the lobby and writes into the same career presets and arena
 * perk loadout that vector3d.js uses for matches. Also adds the ALL map button and the map legend.
 * Depends on window.VS, which vector3d.js exposes after it loads. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
// Weapon ids in the same order as vector3d.js (ids array), so index i maps to W[i].
const WID=['sidearm','assault','lmg','sniper','smg','shotgun'];
const OPS=['Woodland','Desert','Urban'];
const SLOT_NAMES=['FIELD','COMBAT','SURVIVAL'];
// Suggested build per weapon. Every perk id sits in its matching slot (1, 2, 3) of the arena perk list.
const SYN={
 sidearm:{perks:['lightweight','steady','quickheal'],streak:'dog',why:'Quick handling and steady hip fire for close corners; K9 flushes flankers.'},
 assault:{perks:['sleight','stopping','quickheal'],streak:'dog',why:'Fast reloads and extra damage keep the pressure on at mid range.'},
 lmg:{perks:['bandolier','hardhat','juggernaut'],streak:'flame',why:'Long bursts eat reserve ammo, so bandolier and armor pair well; flame denies doorways.'},
 sniper:{perks:['hardline','marksman','overclock'],streak:'dog',why:'Headshot bonus rewards precise shots, and cheaper streaks keep K9 coming.'},
 smg:{perks:['lightweight','ninja','overclock'],streak:'flame',why:'Speed and stealth suit rushes and flanks; overclock feeds the streak quickly.'},
 shotgun:{perks:['sleight','stopping','vengeance'],streak:'flame',why:'Close-range damage with a comeback streak if you go down early.'}
};
const ready=cb=>window.VS?cb():setTimeout(()=>ready(cb),60);
ready(()=>{
 const {career,save,W,X}=window.VS;
 const lobby=$('lobby');
 if(!lobby)return;
 const panel=document.createElement('aside');
 panel.id='vsLoadout';
 panel.setAttribute('aria-label','Loadout');
 lobby.append(panel);

 const activeQ=()=>career.presets[career.activePreset];
 const maxOf=k=>Math.max(...W.map(w=>w[k]||1));
 const bars=w=>['damage','range','mag'].map((k,j)=>`<i class="b${j}" style="width:${Math.max(6,Math.round(100*(w[k]||0)/maxOf(k)))}%"></i>`).join('');
 const liveFor=s=>X.loadout().find(id=>X.PERKS[s].some(p=>p[0]===id))||X.PERKS[s][0][0];
 const changeSelect=(el,value)=>{el.value=String(value);el.dispatchEvent(new Event('change'))};

 function applySlot(i){
  career.activePreset=i;
  const q=activeQ();
  changeSelect($('weapon'),q.primary);
  $('skin').selectedIndex=q.skin;
  $('skin').dispatchEvent(new Event('change'));
  save();
 }
 function setPerk(slot,id){
  X.setLoadout([1,2,3].map(n=>n===slot?id:liveFor(n)));
 }
 function suggest(){
  const q=activeQ(),s=SYN[WID[q.primary]];
  if(!s)return;
  X.setLoadout(s.perks.slice());
  q.ability=s.streak;
  $('presetAbility').value=s.streak;
  save();
 }

 function draw(){
  const q=activeQ(),cur=W[q.primary]||W[0],syn=SYN[WID[q.primary]]||{perks:[],streak:'',why:''};
  const slots=career.presets.map((_,i)=>`<button type="button" class="vsSlot${i===career.activePreset?' on':''}" data-act="slot" data-v="${i}" aria-label="Loadout ${i+1}">${i+1}</button>`).join('');
  const perkRows=[1,2,3].map(s=>`<small style="color:#aeb9bd;font-size:10px;letter-spacing:.14em">SLOT ${s} · ${SLOT_NAMES[s-1]}</small><div class="vsPerkRow">${X.PERKS[s].map(([id,name,desc])=>`<button type="button" class="vsTile perk${liveFor(s)===id?' on':''}" data-act="perk" data-v="${id}" data-s="${s}" title="${desc}"><b>${name}</b><small>${desc}</small></button>`).join('')}</div>`).join('');
  panel.innerHTML=`
   <div class="vsHead"><span>LOADOUT · ${cur.name.toUpperCase()}</span><nav class="vsSlots" aria-label="Loadout slots">${slots}</nav></div>
   <section><h4>OPERATOR</h4><div class="vsRow">${OPS.map((n,i)=>`<button type="button" class="vsTile op${q.skin===i?' on':''}" data-act="skin" data-v="${i}"><b>${n}</b><small>${q.skin===i?'EQUIPPED':'UNIFORM'}</small></button>`).join('')}</div></section>
   <section><h4>PRIMARY</h4><div class="vsGrid">${W.map((w,i)=>`<button type="button" class="vsTile gun${q.primary===i?' on':''}" data-act="primary" data-v="${i}"><b>${w.name}</b><span class="bars">${bars(w)}</span></button>`).join('')}</div></section>
   <section><h4>SECONDARY</h4><div class="vsGrid">${W.map((w,i)=>`<button type="button" class="vsTile gun${q.secondary===i?' on':''}" data-act="secondary" data-v="${i}"><b>${w.name}</b></button>`).join('')}</div></section>
   <section><h4>SCORESTREAK</h4><div class="vsRow">${[['dog','K9','60 points'],['flame','FLAME','90 points']].map(([k,n,c])=>`<button type="button" class="vsTile streak${q.ability===k?' on':''}" data-act="streak" data-v="${k}"><b>${n}</b><small>${c}</small></button>`).join('')}</div></section>
   <section><h4>PERKS · ONE PER SLOT</h4>${perkRows}</section>
   <div class="vsSynergy"><p><b>SYNERGY</b> ${syn.why}</p><button type="button" id="vsSuggest">SUGGEST BUILD FOR ${cur.name.toUpperCase()}</button></div>`;
 }

 panel.addEventListener('click',e=>{
  if(e.target.closest('#vsSuggest')){suggest();draw();return}
  const t=e.target.closest('[data-act]');
  if(!t)return;
  const a=t.dataset.act,v=t.dataset.v;
  if(a==='slot')applySlot(+v);
  else if(a==='primary')changeSelect($('weapon'),+v);
  else if(a==='skin'){$('skin').selectedIndex=+v;$('skin').dispatchEvent(new Event('change'))}
  else if(a==='secondary'){activeQ().secondary=+v;$('presetSecondary').value=v;save()}
  else if(a==='streak'){activeQ().ability=v;$('presetAbility').value=v;save()}
  else if(a==='perk')setPerk(+t.dataset.s,v);
  draw();
 });

 $('weapon')?.addEventListener('change',draw);
 $('skin')?.addEventListener('change',draw);
 new MutationObserver(draw).observe($('loadoutPanel'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(draw).observe(lobby,{attributes:true,attributeFilter:['hidden']});
 draw();

 // Map: ALL button opens the full tactical map (same as tapping the radar) and the overlay gets a legend.
 const hud=$('hud');
 if(hud&&!$('vsAllBtn')){
  const b=document.createElement('button');
  b.id='vsAllBtn';b.type='button';b.textContent='ALL';
  b.setAttribute('aria-label','Open full tactical map');
  b.onclick=()=>$('radar')?.click();
  hud.append(b);
 }
 const mf=document.querySelector('#vsMapOverlay .mapFrame');
 if(mf&&!mf.querySelector('.vsLegend')){
  const L=document.createElement('div');
  L.className='vsLegend';
  L.innerHTML='<span><i style="background:#fff"></i>You</span><span><i style="background:#70d8ff"></i>Teammates</span><span><i style="background:#4ab8ff"></i>Your territory</span><span><i style="background:#ff6b55"></i>Enemy territory</span><span><i style="background:#e2d6a3"></i>Neutral</span><span><i style="background:#9bcaff"></i>Safe zone</span>';
  mf.append(L);
 }
});
})();
