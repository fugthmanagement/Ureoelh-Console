/* Vector Strike tactical HUD / lobby presentation pass.
 * Keeps the existing combat engine and its data model; this file is presentation + input glue.
 */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const style=document.createElement('style');
style.textContent=`
:root{--vs-gold:#e8c84e;--vs-panel:#111923eF;--vs-line:#d9e0dc66;--vs-blue:#69bce9}
#lobby:not([hidden]){display:block!important;overflow:auto!important;padding:clamp(14px,3vw,42px)!important;background:linear-gradient(90deg,#0b1119ed 0%,#101923a8 42%,#0b1119df 100%)!important}
#lobby[hidden]{display:none!important}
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
@media(max-width:700px){#lobby .settings{padding:8px}}
@media(max-height:460px){#lobby .settings{max-height:59%;top:10%}}
`;
document.head.append(style);
const hud=$('#hud'), radar=$('#radar');

const modes=$('#modeCards');
if(modes){modes.querySelectorAll('button').forEach(b=>{const label=b.textContent.trim();b.innerHTML='<span style="display:block;font-size:9px;opacity:.72;margin-bottom:4px">GAME MODE</span><strong>'+label+'</strong>'});}
const deploy=$('#deploy');if(deploy){deploy.textContent='▶  PLAY NOW';deploy.setAttribute('aria-label','Play selected operation');}
const loadoutOpen=$('#loadoutOpen');if(loadoutOpen)loadoutOpen.textContent='▣  LOADOUT / OPERATOR';
const posture=$('#posture');
if(posture)posture.title='Tap to cycle crouch, prone and standing.';
const squad=$('#squad');
if(squad){const dog=squad.querySelector('#dog');if(dog){dog.textContent='K9 SUPPORT';dog.style.fontWeight='900'}}
const oldFire=$('#fire');if(oldFire){oldFire.setAttribute('aria-label','Fire weapon');oldFire.title='Hold to fire';}
const hip=$('#hip');if(hip){hip.title='Hip fire';hip.querySelector('span').textContent='HIP';}
const actUse=$('#actions [data-act="use"]');if(actUse)actUse.setAttribute('aria-label','Interact / use');

})();
