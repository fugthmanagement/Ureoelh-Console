(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='vector-hud-layout-v1';
const ITEMS=[
 ['#stick','Movement stick'],['#hip','Hip-fire button'],['#posture','Stance button'],
 ['#actions','Action buttons'],['#weaponDock','Weapon dock'],['#equipControls','Equipment buttons'],
 ['#streakDock','Scorestreak dock'],['#radar','Minimap'],['#feed','Kill feed'],
 ['#pause','Pause button'],['#vsAllBtn','Tactical map button'],['#topBar','Match information bar']
];
const uid=()=> 'VS-HUD-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,7).toUpperCase();
let layout={version:1,id:uid(),globalScale:1,items:{}},selected=ITEMS[0][0],editor=null,active=false,drag=null,restoreSettingsHidden=true,restoreOverlayHidden=true;
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.version===1){layout={...layout,...x,items:x.items||{}}}}catch{}}
function item(sel){return layout.items[sel]||{x:0,y:0,scale:1}}
function apply(){for(const[sel]of ITEMS){const el=document.querySelector(sel);if(!el)continue;const d=item(sel);el.style.translate=(d.x||0)+'px '+(d.y||0)+'px';el.style.scale=String(Math.max(.55,Math.min(1.8,(layout.globalScale||1)*(d.scale||1))));}const status=$('hudLayoutStatus');if(status)status.textContent='HUD UID: '+layout.id+' · '+Object.keys(layout.items).length+' customized controls';}
function save(){layout.id=layout.id||uid();layout.updatedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(layout));}catch(e){const s=$('hudLayoutStatus');if(s)s.textContent='Could not save HUD layout on this device.';return}apply();window.VSCloud?.saveLayout?.(layout);const s=$('hudLayoutStatus');if(s)s.textContent='Saved HUD UID: '+layout.id;}
function setScale(v){layout.globalScale=Number(v)||1;apply();const out=$('hudScaleValue');if(out)out.textContent=Math.round(layout.globalScale*100)+'%';}
function selectedElement(){return document.querySelector(selected)}
function mark(){document.querySelectorAll('.vs-hud-edit-target').forEach(e=>e.classList.remove('vs-hud-edit-target'));const el=selectedElement();if(el)el.classList.add('vs-hud-edit-target');const d=item(selected),range=$('vsHudItemScale'),out=$('vsHudItemScaleValue');if(range)range.value=d.scale||1;if(out)out.textContent=Math.round((d.scale||1)*100)+'%';}
function close(){active=false;document.body.classList.remove('vs-hud-edit');if($('controlSettings'))$('controlSettings').hidden=restoreSettingsHidden;if($('overlay'))$('overlay').hidden=restoreOverlayHidden;document.querySelectorAll('.vs-hud-edit-target').forEach(e=>e.classList.remove('vs-hud-edit-target'));for(const[sel]of ITEMS){const el=document.querySelector(sel);if(el){el.removeEventListener('pointerdown',down,true);el.removeEventListener('pointermove',move,true);el.removeEventListener('pointerup',up,true);el.removeEventListener('pointercancel',up,true)}}editor?.remove();editor=null;window.dispatchEvent(new Event('resize'))}
function down(e){if(!active)return;const el=e.currentTarget,sel=ITEMS.find(x=>document.querySelector(x[0])===el)?.[0];if(!sel)return;selected=sel;mark();e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();drag={sel,id:e.pointerId,x:e.clientX,y:e.clientY,base:item(sel)};try{el.setPointerCapture(e.pointerId)}catch{}}
function move(e){if(!active||!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopPropagation();const dx=e.clientX-drag.x,dy=e.clientY-drag.y;layout.items[drag.sel]={...drag.base,x:Math.round(drag.base.x+dx),y:Math.round(drag.base.y+dy)};apply()}
function up(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopPropagation();drag=null}
function open(){if(active)return;if(window.VS?.uiState?.().stage!=='match'){const status=$('hudLayoutStatus');if(status)status.textContent='Start a match, then open Settings from Pause to edit HUD controls.';return}restoreSettingsHidden=$('controlSettings')?.hidden??true;restoreOverlayHidden=$('overlay')?.hidden??true;if($('controlSettings'))$('controlSettings').hidden=true;if($('overlay'))$('overlay').hidden=true;active=true;document.body.classList.add('vs-hud-edit');editor=document.createElement('section');editor.id='vsHudEditor';editor.setAttribute('role','dialog');editor.setAttribute('aria-label','Edit HUD layout');editor.innerHTML=`
 <div class="vsHudEditorCard">
  <header><b>HUD LAYOUT EDITOR</b><button type="button" data-close>✕</button></header>
  <p>Tap a control to select it, then drag it anywhere. Use the size slider to reshape it. Save to keep this layout and its UID.</p>
  <label>CONTROL <select id="vsHudControl">${ITEMS.map(([s,n])=>'<option value="'+s+'">'+n+'</option>').join('')}</select></label>
  <label>SELECTED CONTROL SIZE <input id="vsHudItemScale" type="range" min=".55" max="1.8" step=".05"><output id="vsHudItemScaleValue">100%</output></label>
  <div class="vsHudEditorActions"><button type="button" data-save>SAVE LAYOUT</button><button type="button" data-copy>COPY UID</button><button type="button" data-reset>RESET</button></div>
  <small id="vsHudUid">UID: ${layout.id}</small>
 </div>`;
 document.body.append(editor);
 editor.addEventListener('click',e=>{const a=e.target.closest('[data-close],[data-save],[data-copy],[data-reset]');if(!a)return;if(a.hasAttribute('data-close'))close();if(a.hasAttribute('data-save')){save();$('vsHudUid').textContent='SAVED · '+layout.id}if(a.hasAttribute('data-copy')){const v=layout.id;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(v).then(()=>{$('vsHudUid').textContent='COPIED · '+v}).catch(()=>{$('vsHudUid').textContent=v});else $('vsHudUid').textContent=v}if(a.hasAttribute('data-reset')){layout.items={};layout.globalScale=1;layout.id=uid();localStorage.removeItem(KEY);setScale(1);mark();$('vsHudUid').textContent='DEFAULT LAYOUT · '+layout.id}});
 const select=$('vsHudControl');select.value=selected;select.onchange=()=>{selected=select.value;mark()};
 $('vsHudItemScale').oninput=()=>{layout.items[selected]={...item(selected),scale:Number($('vsHudItemScale').value)};apply();$('vsHudItemScaleValue').textContent=Math.round(Number($('vsHudItemScale').value)*100)+'%'};
 for(const[sel]of ITEMS){const el=document.querySelector(sel);if(el){el.addEventListener('pointerdown',down,true);el.addEventListener('pointermove',move,true);el.addEventListener('pointerup',up,true);el.addEventListener('pointercancel',up,true)}}
 mark();
}
const css=document.createElement('style');css.textContent=`#controlSettings{z-index:1400!important}#vsHudEditor{position:fixed;inset:0;z-index:1600;pointer-events:none;font:700 12px system-ui;color:#fff}#vsHudEditor .vsHudEditorCard{position:absolute;left:50%;top:12px;transform:translateX(-50%);width:min(520px,94vw);padding:12px;background:#101c27f5;border:1px solid #d9bf60;box-shadow:0 12px 42px #000b;pointer-events:auto;touch-action:pan-y}#vsHudEditor header{display:flex;justify-content:space-between;align-items:center;color:#f4d66b;font-size:15px}#vsHudEditor p{color:#d0d9dc;line-height:1.45;margin:8px 0}#vsHudEditor label{display:grid;grid-template-columns:1fr;gap:5px;margin:9px 0;color:#dce5e6}#vsHudEditor select,#vsHudEditor input{width:100%;accent-color:#e6c62f}#vsHudEditor button{padding:8px 12px;background:#263c49;color:#fff;border:1px solid #8c9ba1;border-radius:3px}#vsHudEditor .vsHudEditorActions{display:flex;gap:6px;flex-wrap:wrap}#vsHudEditor [data-save]{background:#c4a83c;color:#151a1d}#vsHudEditor small{display:block;margin-top:8px;color:#f4d66b;overflow-wrap:anywhere}.vs-hud-edit-target{outline:2px dashed #ffd34d!important;outline-offset:4px!important;filter:drop-shadow(0 0 6px #ffd34d99)!important}body.vs-hud-edit #hud{pointer-events:auto!important}body.vs-hud-edit #hud button,body.vs-hud-edit #hud canvas,body.vs-hud-edit #hud>div{touch-action:none!important}`;document.head.append(css);
read();apply();setTimeout(apply,700);const hudRoot=$('hud');if(hudRoot)new MutationObserver(apply).observe(hudRoot,{attributes:true,attributeFilter:['hidden']});
const slider=$('pref-hudScale');if(slider){slider.value=layout.globalScale||1;slider.oninput=()=>setScale(slider.value)}
const btn=$('hudLayoutOpen');if(btn)btn.onclick=open;
const settings=$('controlSettings');if(settings){const p=document.createElement('small');p.id='hudScaleValue';p.textContent=Math.round((layout.globalScale||1)*100)+'%';$('pref-hudScale')?.parentElement?.append(p)}
window.VSHudLayout={get:()=>layout,apply,save,load(x){if(x?.version===1){layout={...layout,...x,items:x.items||{}};apply()}},open};
})();