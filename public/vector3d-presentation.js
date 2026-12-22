/* Vector Strike tactical HUD / lobby presentation pass.
 * Keeps the existing combat engine and its data model; this file is presentation + input glue.
 */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const style=document.createElement('style');
style.textContent=`
:root{--vs-gold:#e8c84e;--vs-panel:#111923eF;--vs-line:#d9e0dc66;--vs-blue:#69bce9}
#lobby{display:block!important;overflow:auto!important;padding:clamp(14px,3vw,42px)!important;background:linear-gradient(90deg,#0b1119ed 0%,#101923a8 42%,#0b1119df 100%)!important}
#lobby:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 52% 42%,#9bb1bd22,transparent 48%),linear-gradient(0deg,#05090dcc,transparent 45%)}
#lobby .brand{position:absolute;left:4%;top:5%;z-index:2;align-self:auto;max-width:36vw}
#lobby .brand h1{font-size:clamp(36px,6vw,82px);letter-spacing:-.07em;text-shadow:0 4px 22px #000}
#lobby .brand p{letter-spacing:.3em;color:#cbd4d6;font-weight:800}
#preview{position:absolute!important;left:23%;top:8%;width:35%;height:78%!important;z-index:1}
#lobby .settings{position:absolute;right:3%;top:12%;width:min(36vw,480px);max-width:none;max-height:72%;overflow:auto;z-index:3;padding:14px;background:linear-gradient(135deg,#202a33eF,#101820f2);border:1px solid var(--vs-line);box-shadow:0 18px 50px #0009;gap:8px}
#lobby .settings>label{background:#ffffff0b;padding:9px 10px;border-left:2px solid #c4a83c;font-size:12px}
#lobby .settings select{max-width:62%;background:#202b35;border-color:#7e8b91;border-radius:2px}
#lobby .settings details{background:#ffffff0a;padding:8px}
#lobby .settings #deploy{min-height:54px;letter-spacing:.12em;font-size:17px;border:0;border-radius:2px;box-shadow:0 4px 16px #0008}
#lobby .settings #loadoutOpen{background:#35414a;border:1px solid #b5c1c6;border-radius:2px}
#modeCards{position:absolute;left:3%;right:3%;bottom:14px;z-index:4;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
#modeCards button{min-height:58px!important;text-align:left;padding:10px 14px!important;border:1px solid #d9e0dc55!important;border-left:4px solid #8d9aa1!important;background:linear-gradient(110deg,#17222deF,#26333be8)!important;color:#f3f5f2!important;border-radius:2px!important;font-size:clamp(10px,1.2vw,14px)!important;letter-spacing:.06em}
#modeCards button.selected{border-left-color:var(--vs-gold)!important;background:linear-gradient(110deg,#d7bd4a,#a98b2d)!important;color:#111923!important}
#loadoutPanel{background:#080d14f5!important;backdrop-filter:blur(12px)}
#loadoutPanel .panel{width:min(94vw,980px);padding:clamp(14px,2vw,26px);background:linear-gradient(135deg,#1b2733f5,#0d141df5);border:1px solid #aeb9c166;border-radius:2px;box-shadow:0 24px 90px #000c}
#loadoutPanel .panel header{font-size:clamp(20px,3vw,32px);letter-spacing:.08em;color:#f2d65e;border-bottom:1px solid #ffffff24;padding-bottom:12px}
#presetTabs{margin:14px 0;gap:6px}
#presetTabs button{flex:1;min-height:42px;background:#283541;border:1px solid #ffffff38;border-radius:2px}
#presetTabs button.selected{background:#d8bc43!important;color:#101820!important}
.presetGrid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}
.presetGrid label{background:linear-gradient(135deg,#33414e,#202c36)!important;border:1px solid #ffffff22;border-left:3px solid #bba23d;font-size:11px!important;letter-spacing:.06em}
.presetGrid select{background:#101923;border-radius:2px}
#presetApply{width:100%;min-height:50px;margin-top:12px;border-radius:2px;letter-spacing:.1em}
#hud{font-family:Arial,sans-serif}
#stick{left:clamp(18px,4vw,64px)!important;bottom:clamp(22px,5vh,56px)!important;width:clamp(104px,15vw,138px)!important;height:clamp(104px,15vw,138px)!important;border:2px solid #ffffff70!important;background:radial-gradient(circle,#d5dce01c 35%,#10182066 72%)!important;box-shadow:inset 0 0 0 8px #ffffff0a,0 5px 18px #0007!important}
#stick i{width:44px!important;height:44px!important;left:calc(50% - 22px)!important;top:calc(50% - 22px)!important;background:radial-gradient(circle at 35% 25%,#f5f6ef,#9ca9aa)!important;border:1px solid #fff!important}
#actions{right:clamp(14px,3vw,42px)!important;bottom:clamp(16px,3vh,36px)!important;display:grid!important;grid-template-columns:repeat(2,58px)!important;gap:10px!important}
#actions button{width:56px!important;height:56px!important;background:radial-gradient(circle at 35% 20%,#68737aee,#111a22ee)!important;border:1px solid #ffffffa0!important;box-shadow:0 4px 12px #0008!important;border-radius:50%!important}
#actions button svg{width:25px!important;height:25px!important}
#actions #fire{grid-column:2;grid-row:1;width:78px!important;height:78px!important;margin-left:-8px;background:radial-gradient(circle at 35% 25%,#aeb7b5,#303a3c)!important;border:2px solid #fff!important}
#actions #fire svg{width:39px!important;height:39px!important}
#actions [data-act=use],#actions [data-act=heal]{display:none!important}
#hip{left:clamp(145px,22vw,230px)!important;bottom:clamp(30px,5vh,64px)!important;width:56px!important;height:56px!important;opacity:.92}
#posture{position:absolute;right:clamp(104px,14vw,170px);bottom:clamp(28px,5vh,60px);width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 35% 20%,#68737aee,#111a22ee);border:1px solid #ffffffa0;box-shadow:0 4px 12px #0008;font-size:9px;color:#fff;z-index:3}
#radar{width:clamp(116px,16vw,168px)!important;height:clamp(116px,16vw,168px)!important;right:16px!important;top:14px!important;border:2px solid #dce5e1!important;border-radius:50%!important;box-shadow:0 0 0 4px #1018209c,0 6px 20px #0009!important;background:#111a22!important;cursor:pointer;pointer-events:auto}
#stats{left:14px!important;top:12px!important;min-width:130px!important}
#pause{right:clamp(145px,20vw,220px)!important;top:16px!important;border-radius:50%;width:42px;height:42px;padding:0}
#weaponDock{width:min(34vw,340px)!important;bottom:8px!important}
#weaponDock button{min-height:34px!important}
#squadToggle{position:absolute;left:14px;top:122px;pointer-events:auto}
#squad{z-index:8}
#vsMapOverlay{position:fixed;inset:0;z-index:50;background:#050a10f2;display:none;align-items:center;justify-content:center;padding:4vw;touch-action:pan-y}
#vsMapOverlay.open{display:flex}
#vsMapOverlay .mapFrame{width:min(92vw,900px);max-height:92vh;background:#17232d;border:1px solid #c3d0d0;box-shadow:0 20px 80px #000;padding:14px;display:flex;flex-direction:column;gap:10px}
#vsMapOverlay header{display:flex;justify-content:space-between;align-items:center;color:#f1d45b;letter-spacing:.12em;font-weight:900}
#vsMapOverlay canvas{width:100%;height:auto;max-height:76vh;object-fit:contain;background:#283b38;border:1px solid #fff5;image-rendering:auto}
#vsMapOverlay button{border-radius:2px;background:#35434d}
#radar{cursor:zoom-in}
@media(max-width:700px){
 #lobby .brand{left:4%;top:3%;max-width:50vw}
 #preview{left:5%;top:18%;width:45%;height:54%!important}
 #lobby .settings{right:3%;top:16%;width:47%;max-height:64%;padding:8px}
 #modeCards{grid-template-columns:repeat(2,minmax(0,1fr));bottom:8px;gap:5px}
 #modeCards button{min-height:42px!important;padding:7px!important}
 #lobby{padding:8px!important}
 #actions{grid-template-columns:repeat(2,50px)!important;gap:7px!important;right:10px!important;bottom:12px!important}
 #actions button{width:48px!important;height:48px!important}
 #actions #fire{width:66px!important;height:66px!important}
 #posture{right:112px;bottom:24px;width:50px;height:50px}
 #hip{left:125px;bottom:28px;width:48px;height:48px}
 #weaponDock{width:46vw!important}
 #radar{width:108px!important;height:108px!important}
}
@media(max-height:460px){#lobby .settings{max-height:59%;top:10%}#preview{height:60%!important}#actions{bottom:8px!important}#stick{bottom:8px!important}}
`;
document.head.append(style);
const hud=$('#hud'), radar=$('#radar'), mapOverlay=document.createElement('section');
mapOverlay.id='vsMapOverlay';mapOverlay.innerHTML='<div class="mapFrame"><header><span>TACTICAL MAP · '+($('#map')?.value||'BATTLEFIELD')+'</span><button type="button" id="vsMapClose">CLOSE ✕</button></header><canvas width="560" height="560"></canvas><small style="color:#d7e0dc">Tap the map icon again or close to return to combat.</small></div>';
document.body.append(mapOverlay);
const mapCanvas=mapOverlay.querySelector('canvas'),mapCtx=mapCanvas.getContext('2d');
function drawMap(){if(!radar)return;mapCtx.clearRect(0,0,560,560);mapCtx.fillStyle='#243a35';mapCtx.fillRect(0,0,560,560);mapCtx.imageSmoothingEnabled=true;mapCtx.drawImage(radar,0,0,560,560);mapCtx.strokeStyle='#ffffff28';mapCtx.lineWidth=1;for(let i=1;i<8;i++){mapCtx.beginPath();mapCtx.moveTo(i*70,0);mapCtx.lineTo(i*70,560);mapCtx.moveTo(0,i*70);mapCtx.lineTo(560,i*70);mapCtx.stroke()}mapOverlay.querySelector('header span').textContent='TACTICAL MAP · '+($('#map')?.value||'BATTLEFIELD').toUpperCase()}
function toggleMap(){drawMap();mapOverlay.classList.toggle('open')}
radar?.addEventListener('click',e=>{e.stopPropagation();toggleMap()});
$('#vsMapClose').onclick=()=>mapOverlay.classList.remove('open');
mapOverlay.addEventListener('click',e=>{if(e.target===mapOverlay)mapOverlay.classList.remove('open')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')mapOverlay.classList.remove('open')});
const modes=$('#modeCards');
if(modes){modes.querySelectorAll('button').forEach(b=>{const label=b.textContent.trim();b.innerHTML='<span style="display:block;font-size:9px;opacity:.72;margin-bottom:4px">GAME MODE</span><strong>'+label+'</strong>'});}
const deploy=$('#deploy');if(deploy){deploy.textContent='▶  PLAY NOW';deploy.setAttribute('aria-label','Play selected operation');}
const loadoutOpen=$('#loadoutOpen');if(loadoutOpen)loadoutOpen.textContent='▣  LOADOUT / OPERATOR';
const posture=$('#posture');
let stanceHold=null;
if(posture){posture.textContent='CROUCH';posture.addEventListener('pointerdown',()=>{stanceHold=setTimeout(()=>{posture.dataset.hold='1';posture.textContent='PRONE'},520)});posture.addEventListener('pointerup',()=>clearTimeout(stanceHold));posture.addEventListener('pointercancel',()=>clearTimeout(stanceHold));posture.addEventListener('click',()=>{if(posture.dataset.hold==='1'){posture.dataset.hold='';return}const next=posture.textContent==='CROUCH'?'STAND':posture.textContent==='STAND'?'CROUCH':'STAND';posture.textContent=next;const target=document.querySelector('[data-act="crouch"]');if(target)target.click()})}
const oldPosture=$('#posture');
if(oldPosture){oldPosture.title='Tap to crouch / stand. Hold to go prone.'}
const squad=$('#squad');
if(squad){const dog=squad.querySelector('#dog');if(dog){dog.textContent='K9 SUPPORT';dog.style.fontWeight='900'}}
const oldFire=$('#fire');if(oldFire){oldFire.setAttribute('aria-label','Fire weapon');oldFire.title='Hold to fire';}
const hip=$('#hip');if(hip){hip.title='Hip fire';hip.querySelector('span').textContent='HIP';}
const actUse=$('#actions [data-act="use"]');if(actUse)actUse.setAttribute('aria-label','Interact / use');
const originalPointerMove=$('#stick')?.onpointermove;
if($('#stick'))$('#stick').addEventListener('pointermove',e=>{const r=$('#stick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,mag=Math.hypot(dx,dy);if(mag>35&&dy/mag<-.88&&Math.abs(dx/mag)<.48){/* sprint is enabled by the game engine's joystick-forward threshold */}},true);
const lobbyObserver=new MutationObserver(()=>{if(!$('#lobby').hidden){mapOverlay.classList.remove('open')}});
if($('#lobby'))lobbyObserver.observe($('#lobby'),{attributes:true,attributeFilter:['hidden']});
})();
