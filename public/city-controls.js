// One fixed control layout: every button has its own slot, so nothing can sit on top of anything else.
import {isFirearm} from './city-weapon-catalog.js?v=325';
import {G} from './city3d.js?v=325';
const $=id=>document.getElementById(id),acts=$('acts'),act=$('act'),run=$('run'),stick=$('stick'),drive=$('drive');
const make=(id,text,parent)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=text;parent.append(b);return b};
const atk=make('atkBtn','Punch',acts),auto=make('autoBtn','Auto',acts),side=make('sideActionBtn','Pickup',acts),manualAim=make('freeAimBtn','Aim',acts),jump=make('jumpBtn','Jump',acts),pitchUp=make('planeUpBtn','Nose up',acts),pitchDown=make('planeDownBtn','Nose down',acts),more=make('moreBtn','',document.body);
[jump,pitchUp,pitchDown].forEach(b=>b.hidden=true);const flightHud=document.createElement('div');flightHud.id='planeHud';flightHud.hidden=true;flightHud.setAttribute('role','status');document.body.append(flightHud);
const tray=document.createElement('div');tray.id='tray';tray.hidden=true;document.body.append(tray);
// Original, monochrome line icons rather than emoji or text-only colored
// disks. The actual button text remains accessible and its existing input
// handlers, IDs, touch capture and context ownership are unchanged.
const glyphs={
 run:'<circle cx="15.5" cy="4.5" r="2"/><path d="m8 10 4-3 3 5 5 1M12 7l-2 7 5 2-1 5M10 14l-4 5-4 .5M15 12l-2 3"/>',
 jump:'<path d="M12 3v12m-5-7 5-5 5 5M5 20h14M8 17h8"/>',
 fist:'<path d="M6 13V8q0-2 2-2t2 2V5q2-2 4 0v3-2q2-2 4 0v3q2-2 3 0v5q0 3-3 5l-1 2H9l-1-4-4-4q-2-3 1-4l3 2M10 9v3m4-3v3m4-2v3"/>',
 foot:'<path d="m8 3 7 2-3 7 6 4 3 1v4H3v-5l4-2 1-11zM3 18h18"/>',
 aim:'<circle cx="12" cy="12" r="7"/><path d="M12 2v6m0 8v6M2 12h6m8 0h6"/><circle cx="12" cy="12" r="1"/>',
 interaction:'<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v2-1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v4a5 5 0 0 1-5 5h-3a5 5 0 0 1-4-2l-5-6q-1-2 1-3 1-1 4 3z"/>',
 cover:'<path d="M4 21V3h5v18M13 18v-5l4-3 4 3M12 21h10M17 14v4"/><circle cx="17" cy="6" r="2"/>',
 exit:'<path d="M11 4H5v16h6m5-12 4 4-4 4m4-4H9"/>',
 route:'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7"/>',
 brake:'<circle cx="12" cy="12" r="7"/><path d="M5 4a11 11 0 0 0 0 16M19 4a11 11 0 0 1 0 16M9 12h6"/>',
 pedal:'<path d="M9 4h6l3 16H6zM10 8h4m-5 4h6m-7 4h8"/>',
 up:'<path d="m5 15 7-7 7 7M5 9l7-7 7 7"/>',
 down:'<path d="m5 9 7 7 7-7M5 15l7 7 7-7"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
 pickup:'<path d="m4 9 8-4 8 4v10l-8 4-8-4zM4 9l8 4 8-4m-8 4v10"/>',
 siren:'<path d="M6 17V9a6 6 0 0 1 12 0v8m-14 0h16v4H4zM2 5l2 2m16 0 2-2M12 1v2"/>',
 money:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M15 9h-5a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H9m3-10v2m0 8v2"/>',
 menu:'<path d="M5 6h14M5 12h14M5 18h14"/>'
};
const mask=name=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>')+'")';
const glyph=(selector,name)=>selector+'{--city-glyph:'+mask(name)+'}';
const css=document.createElement('style');css.textContent=`
body{--city-ctl:clamp(44px,min(13vw,14.5vh),58px);--city-gap:7px;--city-control-surface:rgba(15,21,26,.58);--city-control-edge:rgba(255,255,255,.38)}
#acts{grid-template-columns:repeat(3,var(--city-ctl))!important;grid-template-rows:repeat(4,var(--city-ctl));gap:var(--city-gap);--ctl:var(--city-ctl);pointer-events:none;z-index:5;bottom:max(14px,env(safe-area-inset-bottom));right:max(14px,env(safe-area-inset-right))}
#acts>button,#drive>button{position:static!important;width:var(--city-ctl)!important;height:var(--city-ctl)!important;pointer-events:auto;margin:0;border-radius:50%!important;border:1px solid var(--city-control-edge)!important;background:var(--city-control-surface)!important;box-shadow:0 2px 5px #0005,inset 0 1px #ffffff12;color:#f5f7f9;font:650 9.5px/1.05 system-ui!important;text-shadow:0 1px 2px #000;padding:4px!important;display:flex;flex-direction:column;gap:2px;align-items:center;justify-content:center;text-align:center;overflow:hidden;overflow-wrap:anywhere;touch-action:none;-webkit-tap-highlight-color:transparent}
#acts>button::before,#drive>button::before,#weaponBtn::before,#menuBtn::before{content:"";width:clamp(18px,calc(var(--city-ctl)*.38),24px);height:clamp(18px,calc(var(--city-ctl)*.38),24px);flex-shrink:0;background:currentColor;mask:var(--city-glyph) center/contain no-repeat;-webkit-mask:var(--city-glyph) center/contain no-repeat;pointer-events:none}
#acts>button:active,#drive>button:active{background:#52636eeb!important;border-color:#d6e4e5!important;box-shadow:inset 0 1px 4px #08141a99}
#acts>button:focus-visible,#drive>button:focus-visible{outline:2px solid #e0ebf0;outline-offset:2px}
#sellBtn{grid-area:4/1}#cannonBtn{grid-area:1/2}
#itemsWheelBtn{grid-area:2/1}#robBtn{grid-area:2/1}#exitBtn{grid-area:2/3}
#aimBtn{display:none!important}#autoBtn{grid-area:1/3}#act{grid-area:3/3}
#jumpBtn{grid-area:3/1}#planeUpBtn{grid-area:2/1}#planeDownBtn{grid-area:2/2}#sideActionBtn{grid-area:1/1}#freeAimBtn{grid-area:3/2}#run{grid-area:4/2}#atkBtn{grid-area:4/3}
#acts>#atkBtn{border:1.5px solid #e7edf5b5!important;background:#25313ac9!important}
#acts>#act{background:#243c41d9!important;border-color:#b1e1d2a0!important}
#acts>#cityCoverBtn{grid-area:2/2!important}
#acts>#citySirenBtn{grid-area:2/2!important}
#acts[data-mode=vehicle] #act,#acts[data-mode=aircraft] #act,#acts[data-mode=boat] #act{grid-area:4/3}
#acts[data-mode=vehicle] #exitBtn,#acts[data-mode=aircraft] #exitBtn,#acts[data-mode=boat] #exitBtn{grid-area:3/3}
#acts[data-mode=vehicle] #autoBtn{grid-area:3/2}#acts[data-mode=vehicle] #sideActionBtn{grid-area:3/1}
#acts[data-mode=aircraft] #planeUpBtn{grid-area:3/1}#acts[data-mode=aircraft] #planeDownBtn{grid-area:3/2}
#acts[data-mode=passenger] #exitBtn{grid-area:3/3}#acts[data-mode=passenger] #autoBtn{grid-area:3/2}
#menuBtn,#moreBtn,#weaponBtn{display:grid!important;place-items:center!important;background:#172129c9!important;border:1px solid #e6ecf059!important;border-radius:13px!important;color:#f2f6f8!important;box-shadow:0 2px 6px #0005;touch-action:manipulation}
#menuBtn{right:max(14px,env(safe-area-inset-right))!important;top:max(10px,env(safe-area-inset-top))!important;width:43px;height:39px;padding:0;font-size:0!important}
#moreBtn{position:fixed;right:65px;top:max(10px,env(safe-area-inset-top));width:43px;height:39px;padding:0;z-index:6}
#moreBtn svg{width:22px;height:22px;pointer-events:none}
#weaponBtn{position:fixed!important;right:14px!important;top:58px!important;width:52px!important;height:52px!important;z-index:6!important;font-size:0!important}
#weaponBtn::before{width:27px;height:27px}
#hud{right:78px!important;top:58px!important;font:650 11px/1.35 system-ui!important;font-variant-numeric:tabular-nums;letter-spacing:.03px;color:#f5f8fa;text-shadow:0 1px 3px #000,0 0 2px #000}
#hud .clock{font:750 17px/1.1 system-ui!important;letter-spacing:.3px}#hud .money{font:750 13px/1.5 system-ui!important;color:#b7efce!important}
#hud .hp,#hud .armor{height:5px!important;width:108px!important;border:0!important;border-radius:4px;overflow:hidden;margin:3px 0 2px auto;background:#1118!important}
#hud .hp i{background:#d87e79!important}#hud .armor i{background:#8fc2e6!important}
#mission{top:auto!important;bottom:12px!important;width:max-content;max-width:min(440px,calc(100vw - 6 * var(--city-ctl) - 42px))!important;font-size:12px;line-height:1.3;white-space:normal!important;text-align:center;z-index:4}
#mission:empty{display:none}
@media(orientation:portrait){#mission{bottom:auto!important;top:172px!important;max-width:min(84vw,370px)!important}#radar{width:108px!important;height:108px!important}#hud .money{font-size:11px!important}}
#tray{position:fixed;right:14px;top:58px;z-index:9;display:flex;flex-direction:column;align-items:stretch;gap:5px;max-height:60vh;overflow:auto;padding:8px;background:#142029f5;border:1px solid #a8b7c15c;border-radius:13px;box-shadow:0 6px 16px #0007}
#tray>button{position:static!important;transform:none!important;width:150px!important;min-height:40px;height:auto!important;margin:0;font-size:14px!important;border-radius:10px!important;background:#25333d;border-color:#b0bcc333}
#sideRing{top:150px!important}
#policeHud{position:fixed;right:12px;top:148px;z-index:5;display:flex;flex-direction:row-reverse;align-items:center;gap:6px;pointer-events:none;font:800 11px system-ui;color:#fff;text-shadow:0 1px 3px #000}
#say{top:56px!important;max-width:38vw;pointer-events:none}
@media(max-width:560px) and (orientation:portrait){#say{top:205px!important;width:min(300px,76vw);max-width:76vw}}
#stick[hidden],#drive[hidden],#acts>button[hidden],#tray[hidden],#weaponBtn[hidden],#menuBtn[hidden],#moreBtn[hidden]{display:none!important}
#stick{touch-action:none;overscroll-behavior:none;width:clamp(92px,29vw,120px);height:clamp(92px,29vw,120px);left:14px;bottom:17px;border:1px solid #ffffff56;background:#1b25293b;box-shadow:inset 0 0 0 7px #ffffff0b,0 2px 6px #0003}
#stick i{width:38px;height:38px;left:calc(50% - 19px);top:calc(50% - 19px);background:#dce5e2ba;border:1px solid #fff9;box-shadow:0 2px 5px #0005;pointer-events:none}
#drive{gap:9px;left:14px;bottom:17px}#drive>button{font-size:0!important}
#acts>#run.run-held{background:#2d5543d9!important;border-color:#c5eedab8!important;box-shadow:inset 0 0 0 2px #a7e4bf35}
#planeHud{position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#142333ed;border:1px solid #9be9ff;border-radius:8px;padding:7px 10px;text-align:center;font-weight:800;font-size:12px;color:#e5faff;z-index:4;pointer-events:none;max-width:38vw}#planeHud[hidden]{display:none!important}@media(orientation:portrait){#planeHud{top:178px;max-width:85vw}}
`+[
 ['#run','run'],['#jumpBtn','jump'],['#atkBtn,#weaponBtn','fist'],['#atkBtn[data-action=ground]','foot'],['#atkBtn[data-action=aim],#weaponBtn[data-action=aim],#freeAimBtn,#cannonBtn','aim'],
 ['#act,#robBtn','interaction'],['#cityCoverBtn','cover'],['#exitBtn','exit'],['#autoBtn','route'],
 ['#acts:not([data-mode=foot]):not([data-mode=passenger]) #run','brake'],['#acts:not([data-mode=foot]):not([data-mode=passenger]) #act','pedal'],
 ['#planeUpBtn','up'],['#planeDownBtn','down'],['#sideActionBtn','pickup'],['#citySirenBtn','siren'],['#sellBtn','money'],
 ['#drive>[data-k=a]','left'],['#drive>[data-k=d]','right'],['#menuBtn','menu']
].map(([selector,name])=>glyph(selector,name)).join('\n');
document.head.append(css);
/* utility buttons live in one tray instead of floating over the game */
// A true inventory-shaped tray control; music can only be launched in the phone app.
const ICONS={bag:'<path d="M9 5V3h6v2M6 8V7q0-2 2-2h8q2 0 2 2v1M5 8h14v13H5zM8 14h8v5H8zM5 11H3v7h2m14-7h2v7h-2"/>',pocket:'<path d="M4 4h16v13l-8 4-8-4zM4 8h16M9 11h6"/>',duffel:'<path d="M3 9h18v10H3zM8 9V6h8v3M6 9v10m12-10v10"/>'};
let iconMode=null;function syncTrayIcon(){const mode=G.s.bag==='backpack'?'bag':G.s.bag==='duffel'?'duffel':'pocket';if(mode!==iconMode){iconMode=mode;const name=mode==='bag'?'Backpack':mode==='duffel'?'Duffel':'Pockets';more.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[mode]+'</svg>';more.setAttribute('aria-label',name+' & quick controls');more.title=name+' & quick controls';}more.setAttribute('aria-expanded',String(!tray.hidden));}
more.setAttribute('aria-controls','tray');tray.setAttribute('role','group');tray.setAttribute('aria-label','Inventory and quick controls');
const legacyMusic=b=>b.id==='mvradio-launch'||b.id==='radioBtn'||/^📻/.test(b.textContent.trim())||/^(radio|music|audio)(?:\s|$)/i.test(b.textContent.trim());
const UTIL=b=>b.id==='diveBtn'||b.id==='camBtn'||b.id==='cityViewToggle'||b.id==='cityVehicleMirror'||b.id==='rideBtn'||/^(📱|🎒|🎬|3D city|🎨)/.test(b.textContent.trim());
function gather(){const weapon=$('weaponBtn');if(weapon&&weapon.parentNode!==document.body)document.body.append(weapon);for(const id of ['itemsWheelBtn']){const item=$(id);if(item&&item.parentNode!==tray)tray.append(item);}for(const b of document.querySelectorAll('body>button,#tray>button')){if(legacyMusic(b)){b.remove();continue}if(b!==more&&UTIL(b)&&b.parentNode!==tray)tray.append(b)}
 for(const id of ['sellBtn']){const b=$(id);if(b&&b.parentNode!==acts)acts.append(b)}syncTrayIcon()}
gather();setTimeout(gather,800);setTimeout(gather,3000);setTimeout(gather,8000);
more.onclick=()=>{tray.hidden=!tray.hidden;gather()};
tray.addEventListener('click',()=>setTimeout(()=>tray.hidden=true,0));
tray.addEventListener('pointerup',e=>{if(e.target.closest('button'))setTimeout(()=>tray.hidden=true,50)});
/* attack button: always attacks, hold to keep firing */
let held=null,styleTimer=null,styleHeld=false,styleOpened=false;const clearStyle=()=>{clearTimeout(styleTimer);styleTimer=null;styleHeld=styleOpened=false};const fireAllowed=()=>!G.aircraft?.active&&!G.airport?.tripActive&&!G.ferry?.tripActive&&!G.boats?.active&&!G.cinematicInputLocked?.()&&!G.carjack?.active&&!G.car&&(!G.ride||G.range?.active||isFirearm(G.s.weapon));const swing=()=>{if(G.playing&&!G.wheelOpen&&!G.phoneOpen&&$('panel').hidden&&fireAllowed()&&!G.heroDown)G.attack?.()};
atk.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(atk.hidden||held!==null)return;try{atk.setPointerCapture?.(e.pointerId)}catch{}held=e.pointerId;clearStyle();if((!G.s.weapon||G.s.weapon==='Fists')&&G.unarmedStyle&&G.combatLabel!=='Stomp'){styleHeld=true;styleTimer=setTimeout(()=>{if(held===e.pointerId&&styleHeld&&fireAllowed()&&G.playing&&!G.wheelOpen&&!G.phoneOpen&&$('panel').hidden){styleOpened=true;held=null;G.unarmedStyle.menu()}},450)}else swing()});
// Non-primary touch clicks need explicit dispatch; prevent duplicate native clicks.
acts.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&![atk,run,pitchUp,pitchDown].includes(b)&&!(b===act&&(G.car||G.boats?.active||G.aircraft?.active))&&!b.hidden&&e.pointerType==='touch'&&!e.isPrimary){e.preventDefault();b.click()}});
function releaseAttack(e){if(e.pointerId===held){const short=styleHeld&&!styleOpened&&e.type==='pointerup';held=null;if(short)swing();clearStyle()}}
for(const n of ['pointerup','pointercancel','lostpointercapture'])atk.addEventListener(n,releaseAttack);
addEventListener('pointerup',releaseAttack);addEventListener('blur',()=>{held=null;clearStyle()});
jump.onclick=()=>G.jump?.();
const flightHold=(el,key)=>{let pointer=null;el.addEventListener('pointerdown',e=>{if(!G.aircraft?.active||el.hidden)return;if(pointer!==null&&G.aircraft.inputs[key])return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;G.aircraft.inputs[key]=true;try{el.setPointerCapture(pointer)}catch{}});const clear=e=>{if(pointer===e.pointerId){pointer=null;G.aircraft?.inputs&&(G.aircraft.inputs[key]=false)}};for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,clear);addEventListener('pointerup',clear);addEventListener('blur',()=>{pointer=null;if(G.aircraft?.inputs)G.aircraft.inputs[key]=false})};
flightHold(act,'throttle');flightHold(run,'brake');flightHold(pitchUp,'pitchUp');flightHold(pitchDown,'pitchDown');const exit=$('exitBtn'),originalExit=exit.onclick;exit.onclick=()=>G.aircraft?.active?G.aircraft.leave():originalExit?.();
manualAim.onclick=()=>G.toggleManualAim?.();auto.onclick=()=>G.ridePanel?.();side.onclick=()=>{if(!side.hidden&&$('panel').hidden)G.sideAction?.run?.()};
G.resetCombatInput=()=>{held=null;clearStyle();tray.hidden=true};
const attack0=G.attack;G.attack=()=>{if(G.cinematicInputLocked?.()||G.boats?.active||G.aircraft?.active)return;G.combatUntil=performance.now()+4000;attack0?.()};
function label(el,text){if(el.textContent!==text)el.textContent=text}
function mode(el,name){if(el.dataset.mode!==name)el.dataset.mode=name}
function iconAction(el,name){if(el&&el.dataset.action!==name)el.dataset.action=name}
$('menuBtn')?.setAttribute('aria-label','Pause menu');
const SOCIAL=/^(Talk|Holler|Rob \/ hostage|Take hostage|Neighbor|Pet |Ride$|Taxi|Check in)/;
let lastHp=100;
G.hooks.push(()=>{const on=G.playing&&!G.paused&&!G.pauseOverlayOpen&&!G.onlinePanelOpen&&!G.minigameActive&&$('panel').hidden&&!G.airport?.tripActive&&!G.ferry?.tripActive&&!G.boats?.active&&!G.cinematicInputLocked?.()&&!G.wheelOpen&&!G.phoneOpen&&!G.heroDown&&!G.carjack?.active,h=G.hero.position,car=G.car,ride=G.ride,trip=G.rideApp?.trip,riding=!!ride||!!car&&trip?.c===car;
 const leftHand=stick.style.right&&stick.style.right!=='auto';if(drive.style.left!==(leftHand?'auto':'14px')){drive.style.left=leftHand?'auto':'14px';drive.style.right=leftHand?'14px':'auto'}
 const pilot=G.aircraft?.active;mode(acts,pilot?'aircraft':G.boats?.active?'boat':riding?'passenger':car?'vehicle':'foot');const runLit=on&&!car&&!ride&&!pilot&&G.isRunning?.();run.classList.toggle('run-held',!!runLit);if(run.getAttribute('aria-pressed')!==String(!!runLit))run.setAttribute('aria-pressed',String(!!runLit));flightHud.hidden=!pilot||!G.playing||G.paused||G.pauseOverlayOpen||G.onlinePanelOpen||G.cinematicInputLocked?.();pitchUp.hidden=pitchDown.hidden=true;jump.hidden=true;
 if(pilot){held=null;clearStyle();const allowed=on&&!G.heroDown;G.action=null;G.sideAction=null;stick.hidden=true;drive.hidden=!allowed;act.hidden=run.hidden=pitchUp.hidden=pitchDown.hidden=!allowed;act.textContent='Throttle';run.textContent='Brake';$('exitBtn').hidden=!allowed;$('exitBtn').textContent='Land / exit';atk.hidden=manualAim.hidden=auto.hidden=side.hidden=more.hidden=true;tray.hidden=true;for(const id of ['itemsWheelBtn','sellBtn','diveBtn','cannonBtn','weaponBtn','robBtn','aimBtn','citySirenBtn','cityCoverBtn'])if($(id))$(id).hidden=true;const q=pilot.state;flightHud.textContent=(q.airborne?'AIRBORNE':'GROUND')+' · '+Math.round(q.speed*3.6)+' km/h · '+Math.max(0,Math.round(q.y-(G.landHeight?.(q.x,q.z)||0)))+' m'+(!q.airborne?' · Hold Nose up to lift off':'');if(!allowed)G.aircraft.reset();return}
 if(G.boats?.active){G.action={label:'Throttle',run(){}};const onBoat=G.playing&&!G.paused&&!G.pauseOverlayOpen&&!G.onlinePanelOpen&&$('panel').hidden&&!G.cinematicInputLocked?.()&&!G.phoneOpen&&!G.wheelOpen&&!G.heroDown;act.hidden=!onBoat;run.hidden=!onBoat;act.textContent='Throttle';run.textContent='Brake / reverse';drive.hidden=!onBoat;stick.hidden=true;atk.hidden=manualAim.hidden=auto.hidden=side.hidden=more.hidden=true;tray.hidden=true;$('exitBtn').hidden=!onBoat;$('exitBtn').textContent='Dock / exit';for(const id of ['itemsWheelBtn','sellBtn','diveBtn','cannonBtn','weaponBtn','robBtn','aimBtn','cityCoverBtn'])if($(id))$(id).hidden=true;return}label(run,car?'Brake':'Run');const hp=G.s.hp??100;if(hp<lastHp)G.combatUntil=performance.now()+5000;lastHp=hp;
 const fighting=performance.now()<(G.combatUntil||0)||(G.people||[]).some(n=>n.angry&&!n.down&&n.g.position.distanceTo(h)<14);
 // Social context is deliberately hidden during a fight, not during peaceful street play.
 if((fighting&&G.action&&SOCIAL.test(G.action.label||''))||ride)G.action=null;
 side.hidden=!on||!G.sideAction||!(car||ride);label(side,G.sideAction?.label||'Pickup');
 const urgentPolice=G.policeAction&&(G.wanted>0||G.held||G.court?.cases.some(c=>c.actorId==='player'&&c.status==='warrant'));
 if(!car&&!ride)G.action=G.aircraftAction||G.storyAction||G.seasonAction||G.journalAction||G.campaignAction||G.contractAction||G.pickupAction||G.airportAction||G.ferryAction||G.boatAction||G.sideAction||(urgentPolice?G.policeAction:null)||G.jobBoardAction||G.fixtureAction||G.floorAction||G.habitatAction||G.namedRoomAction||G.personalRoomAction||G.basketballAction||G.worldObjectAction||G.namedDoorAction||G.personalDoorAction||G.action||G.policeAction;
 if(car&&!riding)G.action={label:'Gas',run(){}};
 if(!on||!fireAllowed()||!$('panel').hidden){held=null;clearStyle()}else if(held!==null&&!styleHeld)swing();
 atk.hidden=!on||!fireAllowed();label(atk,G.ride||G.range?.active?'Shoot':G.combatLabel||'Punch');iconAction(atk,G.combatLabel==='Stomp'?'ground':isFirearm(G.s.weapon)?'aim':'hand');const wbtn=$('weaponBtn'),weapon=G.s.weapon||'Fists';iconAction(wbtn,isFirearm(weapon)?'aim':'hand');if(wbtn&&wbtn.getAttribute('aria-label')!=='Weapon wheel: '+weapon)wbtn.setAttribute('aria-label','Weapon wheel: '+weapon);
 manualAim.hidden=!on||!!car||!!G.range?.active||!isFirearm(G.s.weapon);label(manualAim,G.weaponCatalog?.profile(G.s.weapon)?.scope?(G.weaponScope?.active?'Unscope':'Scope'):G.manualAimActive?.()?'Free aim':'Aim');
 act.hidden=!on||riding||!G.action?.label;
 const foot=on&&!car&&!ride&&!G.range?.active&&!G.swim&&!G.doorBusy&&!G.fixtureBusy;run.hidden=!on||riding||(!car&&!foot);jump.hidden=!foot;
 stick.hidden=!on||!!car||!!ride;drive.hidden=!on||!car||riding;
 $('itemsWheelBtn')&&($('itemsWheelBtn').hidden=!on||!!car||!!ride);auto.hidden=!on||!(car||ride)||!!ride?.ks;label(auto,riding?'Route / Stop':'Auto drive');
 for(const id of ['sellBtn','diveBtn','cannonBtn','citySirenBtn']){const b=$(id);if(b&&(!on||riding))b.hidden=true;}
 if($('weaponBtn'))$('weaponBtn').hidden=!on||!!car||!!G.range?.active;if($('robBtn')&&(!on||riding||G.car||G.ride||G.aircraft?.active||fighting&&!G.streetEncounter?.active))$('robBtn').hidden=true;if($('aimBtn'))$('aimBtn').hidden=true;
 $('exitBtn').hidden=!on||!(car||ride)||!!ride?.ks;label($('exitBtn'),ride?'Exit ride':'Get out');
 more.hidden=!on;if(!on)tray.hidden=true;syncTrayIcon();});
