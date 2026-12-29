// One fixed control layout: every button has its own slot, so nothing can sit on top of anything else.
import {G} from './city3d.js?v=17';
const $=id=>document.getElementById(id),acts=$('acts'),act=$('act'),run=$('run'),stick=$('stick'),drive=$('drive');
const make=(id,text,parent)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=text;parent.append(b);return b};
const atk=make('atkBtn','Punch',acts),auto=make('autoBtn','Auto',acts),more=make('moreBtn','⋯',document.body);
const tray=document.createElement('div');tray.id='tray';tray.hidden=true;document.body.append(tray);
const css=document.createElement('style');css.textContent=`
#acts{grid-template-columns:repeat(3,62px)!important;grid-auto-rows:62px;gap:8px}
#acts>button{position:static!important;width:62px!important;height:62px!important;margin:0;border-radius:50%!important;font-size:12px;line-height:1.1;overflow:hidden;touch-action:none}
#sellBtn{grid-area:1/1}#diveBtn{grid-area:1/2}#cannonBtn{grid-area:1/3}
#itemsWheelBtn{grid-area:2/1}#robBtn{grid-area:2/2}#exitBtn{grid-area:2/3}
#aimBtn{grid-area:3/1}#weaponBtn,#autoBtn{grid-area:3/2}#act{grid-area:3/3}
#run{grid-area:4/2}#atkBtn{grid-area:4/3}
#atkBtn{background:#b3202ecc!important;font-size:14px!important;font-weight:800}
#weaponBtn{font-size:26px!important}
#mission{bottom:auto!important;top:148px;max-width:70vw!important;font-size:12px}
#moreBtn{position:fixed;right:62px;top:10px;width:44px;height:38px;padding:0;z-index:6}
#tray{position:fixed;right:10px;top:54px;z-index:9;display:flex;flex-direction:column;align-items:stretch;gap:6px;max-height:60vh;overflow:auto;padding:8px;background:#0b1024f5;border:1px solid #39e8ff;border-radius:14px}
#tray>button{position:static!important;transform:none!important;width:150px!important;min-height:40px;height:auto!important;margin:0;font-size:14px!important;border-radius:10px!important}
#sideRing,#sideTag{top:150px!important}
#say{top:56px!important;max-width:52vw}
#stick[hidden],#drive[hidden]{display:none!important}`;
document.head.append(css);
/* utility buttons live in one tray instead of floating over the game */
const UTIL=b=>b.id==='camBtn'||b.id==='cityViewToggle'||b.id==='rideBtn'||b.id==='mvradio-launch'||/^(📱|🎒|🎬|📻|3D city|🎨)/.test(b.textContent.trim());
function gather(){for(const b of document.querySelectorAll('body>button'))if(b!==more&&UTIL(b))tray.append(b);
 for(const id of ['aimBtn','diveBtn','sellBtn','weaponBtn']){const b=$(id);if(b&&b.parentNode!==acts)acts.append(b)}}
gather();setTimeout(gather,800);setTimeout(gather,3000);setTimeout(gather,8000);
more.onclick=()=>{tray.hidden=!tray.hidden;gather()};
tray.addEventListener('click',()=>setTimeout(()=>tray.hidden=true,0));
tray.addEventListener('pointerup',e=>{if(e.target.closest('button'))setTimeout(()=>tray.hidden=true,50)});
/* attack button: always attacks, hold to keep firing */
let held=false;const swing=()=>{if(G.playing&&$('panel').hidden&&!G.car&&!G.ride)G.attack?.()};
atk.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();held=true;swing()});
for(const n of ['pointerup','pointercancel','pointerleave'])atk.addEventListener(n,()=>held=false);
addEventListener('pointerup',()=>held=false);
auto.onclick=()=>G.ridePanel?.();
const attack0=G.attack;G.attack=()=>{G.combatUntil=performance.now()+4000;attack0?.()};
const SOCIAL=/^(Talk|Holler|Rob \/ hostage|Take hostage|Neighbor|Pet |Ride$|Taxi|Check in)/;
let lastHp=100;
G.hooks.push(()=>{const on=G.playing&&!G.cine,h=G.hero.position,car=G.car,ride=G.ride,trip=G.rideApp?.trip,riding=!!car&&trip?.c===car;
 const hp=G.s.hp??100;if(hp<lastHp)G.combatUntil=performance.now()+5000;lastHp=hp;
 const fighting=performance.now()<(G.combatUntil||0)||(G.people||[]).some(n=>n.angry&&!n.down&&n.g.position.distanceTo(h)<14);
 if(fighting&&G.action&&SOCIAL.test(G.action.label||''))G.action=null;
 if(car&&!riding)G.action={label:'Gas',run(){}};
 if(held)swing();
 atk.hidden=!on||!!car||!!ride;atk.textContent=G.combatLabel||'Punch';
 act.hidden=!on||riding||(!ride&&!G.action?.label);
 run.hidden=!on||!!ride||riding;
 stick.hidden=!!car||!!ride;drive.hidden=!car||riding;
 $('itemsWheelBtn')&&($('itemsWheelBtn').hidden=!on||!!car||!!ride);auto.hidden=!car;auto.textContent=riding?'Route / Stop':'Auto drive';
 $('exitBtn').hidden=!car;
 more.hidden=!on;if(!on)tray.hidden=true;});
