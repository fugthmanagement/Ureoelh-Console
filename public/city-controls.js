// One fixed control layout: every button has its own slot, so nothing can sit on top of anything else.
import {isFirearm} from './city-weapon-catalog.js?v=319';
import {G} from './city3d.js?v=319';
const $=id=>document.getElementById(id),acts=$('acts'),act=$('act'),run=$('run'),stick=$('stick'),drive=$('drive');
const make=(id,text,parent)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=text;parent.append(b);return b};
const atk=make('atkBtn','Punch',acts),auto=make('autoBtn','Auto',acts),side=make('sideActionBtn','Pickup',acts),manualAim=make('freeAimBtn','Aim',acts),more=make('moreBtn','',document.body);
const tray=document.createElement('div');tray.id='tray';tray.hidden=true;document.body.append(tray);
const css=document.createElement('style');css.textContent=`
#acts{grid-template-columns:repeat(3,var(--ctl))!important;grid-auto-rows:var(--ctl);gap:6px;--ctl:clamp(42px,13vw,62px);pointer-events:none;z-index:5}
#acts>button{position:static!important;width:var(--ctl)!important;height:var(--ctl)!important;pointer-events:auto;margin:0;border-radius:50%!important;font-size:12px;line-height:1.1;overflow:hidden;touch-action:none}
#sellBtn{grid-area:4/1}#cannonBtn{grid-area:1/2}
#itemsWheelBtn{grid-area:2/1}#robBtn{grid-area:2/2}#exitBtn{grid-area:2/3}
#aimBtn,#acts>#robBtn{display:none!important} #weaponBtn{position:fixed!important;right:12px!important;top:54px!important;width:58px!important;height:58px!important;z-index:6!important;touch-action:manipulation}#autoBtn{grid-area:1/3}#act{grid-area:3/3}
#sideActionBtn{grid-area:1/1}#freeAimBtn{grid-area:3/2;background:#143140e8;border-color:#9cc3cc}#run{grid-area:4/2}#atkBtn{grid-area:4/3}
#atkBtn{background:#b3202ecc!important;font-size:14px!important;font-weight:800}
#weaponBtn{font-size:26px!important}#hud{right:80px!important} #act,#sideActionBtn{font-size:10px!important;overflow-wrap:anywhere}
#mission{top:auto!important;bottom:10px!important;width:max-content;max-width:min(440px,calc(100vw - 300px))!important;font-size:12px;line-height:1.3;white-space:normal!important;text-align:center;z-index:4}
#mission:empty{display:none}
@media(orientation:portrait){#mission{bottom:calc(150px + env(safe-area-inset-bottom))!important;max-width:calc(100vw - 100px)!important}}
#moreBtn{position:fixed;right:62px;top:10px;width:44px;height:38px;padding:0;z-index:6;display:grid;place-items:center}#moreBtn svg{width:23px;height:23px;pointer-events:none}#moreBtn[hidden]{display:none!important}
#tray{position:fixed;right:10px;top:54px;z-index:9;display:flex;flex-direction:column;align-items:stretch;gap:6px;max-height:60vh;overflow:auto;padding:8px;background:#0b1024f5;border:1px solid #39e8ff;border-radius:14px}
#tray>button{position:static!important;transform:none!important;width:150px!important;min-height:40px;height:auto!important;margin:0;font-size:14px!important;border-radius:10px!important}
#sideRing{top:150px!important}
#policeHud{position:fixed;right:12px;top:148px;z-index:5;display:flex;flex-direction:row-reverse;align-items:center;gap:6px;pointer-events:none;font:800 11px system-ui;color:#fff;text-shadow:0 1px 3px #000}
#say{top:56px!important;max-width:38vw;pointer-events:none}
@media(max-width:560px) and (orientation:portrait){#say{top:205px!important;width:min(300px,76vw);max-width:76vw}}
#stick[hidden],#drive[hidden],#acts>button[hidden],#tray[hidden]{display:none!important}
#stick{width:clamp(84px,29vw,120px);height:clamp(84px,29vw,120px);left:10px;bottom:14px} #stick i{left:calc(50% - 20px);top:calc(50% - 20px)}
#drive{gap:6px;left:10px}#drive button{width:clamp(42px,13vw,70px);height:clamp(42px,13vw,70px)}`;
document.head.append(css);
/* utility buttons live in one tray instead of floating over the game */
// A true inventory-shaped tray control; music can only be launched in the phone app.
const ICONS={bag:'<path d="M9 5V3h6v2M6 8V7q0-2 2-2h8q2 0 2 2v1M5 8h14v13H5zM8 14h8v5H8zM5 11H3v7h2m14-7h2v7h-2"/>',pocket:'<path d="M4 4h16v13l-8 4-8-4zM4 8h16M9 11h6"/>',duffel:'<path d="M3 9h18v10H3zM8 9V6h8v3M6 9v10m12-10v10"/>'};
let iconMode=null;function syncTrayIcon(){const mode=G.s.bag==='backpack'?'bag':G.s.bag==='duffel'?'duffel':'pocket';if(mode!==iconMode){iconMode=mode;const name=mode==='bag'?'Backpack':mode==='duffel'?'Duffel':'Pockets';more.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[mode]+'</svg>';more.setAttribute('aria-label',name+' & quick controls');more.title=name+' & quick controls';}more.setAttribute('aria-expanded',String(!tray.hidden));}
more.setAttribute('aria-controls','tray');tray.setAttribute('role','group');tray.setAttribute('aria-label','Inventory and quick controls');
const legacyMusic=b=>b.id==='mvradio-launch'||b.id==='radioBtn'||/^📻/.test(b.textContent.trim())||/^(radio|music|audio)(?:\s|$)/i.test(b.textContent.trim());
const UTIL=b=>b.id==='diveBtn'||b.id==='camBtn'||b.id==='cityViewToggle'||b.id==='cityVehicleMirror'||b.id==='rideBtn'||/^(📱|🎒|🎬|3D city|🎨)/.test(b.textContent.trim());
function gather(){const weapon=$('weaponBtn');if(weapon&&weapon.parentNode!==document.body)document.body.append(weapon);for(const id of ['itemsWheelBtn','robBtn']){const item=$(id);if(item&&item.parentNode!==tray)tray.append(item);}for(const b of document.querySelectorAll('body>button,#tray>button')){if(legacyMusic(b)){b.remove();continue}if(b!==more&&UTIL(b)&&b.parentNode!==tray)tray.append(b)}
 for(const id of ['sellBtn']){const b=$(id);if(b&&b.parentNode!==acts)acts.append(b)}syncTrayIcon()}
gather();setTimeout(gather,800);setTimeout(gather,3000);setTimeout(gather,8000);
more.onclick=()=>{tray.hidden=!tray.hidden;gather()};
tray.addEventListener('click',()=>setTimeout(()=>tray.hidden=true,0));
tray.addEventListener('pointerup',e=>{if(e.target.closest('button'))setTimeout(()=>tray.hidden=true,50)});
/* attack button: always attacks, hold to keep firing */
let held=null;const fireAllowed=()=>!G.airport?.tripActive&&!G.ferry?.tripActive&&!G.boats?.active&&!G.cinematicInputLocked?.()&&!G.carjack?.active&&!G.car&&(!G.ride||G.range?.active||isFirearm(G.s.weapon));const swing=()=>{if(G.playing&&!G.wheelOpen&&!G.phoneOpen&&$('panel').hidden&&fireAllowed()&&!G.heroDown)G.attack?.()};
atk.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(atk.hidden||held!==null)return;try{atk.setPointerCapture?.(e.pointerId)}catch{}held=e.pointerId;swing()});
// Non-primary touch clicks need explicit dispatch; prevent duplicate native clicks.
acts.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&b!==atk&&!b.hidden&&e.pointerType==='touch'&&!e.isPrimary){e.preventDefault();b.click()}});
for(const n of ['pointerup','pointercancel','lostpointercapture'])atk.addEventListener(n,e=>{if(e.pointerId===held)held=null});
addEventListener('pointerup',e=>{if(e.pointerId===held)held=null});addEventListener('blur',()=>held=null);
manualAim.onclick=()=>G.toggleManualAim?.();auto.onclick=()=>G.ridePanel?.();side.onclick=()=>{if(!side.hidden&&$('panel').hidden)G.sideAction?.run?.()};
G.resetCombatInput=()=>{held=null;tray.hidden=true};
const attack0=G.attack;G.attack=()=>{if(G.cinematicInputLocked?.()||G.boats?.active)return;G.combatUntil=performance.now()+4000;attack0?.()};
const SOCIAL=/^(Talk|Holler|Rob \/ hostage|Take hostage|Neighbor|Pet |Ride$|Taxi|Check in)/;
let lastHp=100;
G.hooks.push(()=>{const on=G.playing&&!G.airport?.tripActive&&!G.ferry?.tripActive&&!G.boats?.active&&!G.cinematicInputLocked?.()&&!G.wheelOpen&&!G.phoneOpen&&!G.heroDown&&!G.carjack?.active,h=G.hero.position,car=G.car,ride=G.ride,trip=G.rideApp?.trip,riding=!!ride||!!car&&trip?.c===car;
 if(G.boats?.active){G.action={label:'Throttle',run(){}};const onBoat=G.playing&&!G.cinematicInputLocked?.()&&!G.phoneOpen&&!G.wheelOpen;act.hidden=!onBoat;run.hidden=!onBoat;act.textContent='Throttle';run.textContent='Brake / reverse';drive.hidden=!onBoat;stick.hidden=true;atk.hidden=manualAim.hidden=auto.hidden=side.hidden=more.hidden=true;tray.hidden=true;$('exitBtn').hidden=!onBoat;$('exitBtn').textContent='Dock / exit';for(const id of ['itemsWheelBtn','sellBtn','diveBtn','cannonBtn','weaponBtn','robBtn','aimBtn'])if($(id))$(id).hidden=true;return}if(run.textContent==='Brake / reverse')run.textContent=car?'Brake':'Run';const hp=G.s.hp??100;if(hp<lastHp)G.combatUntil=performance.now()+5000;lastHp=hp;
 const fighting=performance.now()<(G.combatUntil||0)||(G.people||[]).some(n=>n.angry&&!n.down&&n.g.position.distanceTo(h)<14);
 // Social context is deliberately hidden during a fight, not during peaceful street play.
 if((fighting&&G.action&&SOCIAL.test(G.action.label||''))||ride)G.action=null;
 side.hidden=!on||!G.sideAction||!(car||ride);side.textContent=G.sideAction?.label||'Pickup';
 const urgentPolice=G.policeAction&&(G.wanted>0||G.held||G.court?.cases.some(c=>c.actorId==='player'&&c.status==='warrant'));
 if(!car&&!ride)G.action=G.storyAction||G.seasonAction||G.journalAction||G.campaignAction||G.contractAction||G.pickupAction||G.airportAction||G.ferryAction||G.boatAction||G.sideAction||(urgentPolice?G.policeAction:null)||G.jobBoardAction||G.fixtureAction||G.floorAction||G.habitatAction||G.namedRoomAction||G.personalRoomAction||G.worldObjectAction||G.namedDoorAction||G.personalDoorAction||G.action||G.policeAction;
 if(car&&!riding)G.action={label:'Gas',run(){}};
 if(!on||!fireAllowed()||!$('panel').hidden)held=null;else if(held!==null)swing();
 atk.hidden=!on||!fireAllowed();atk.textContent=G.ride||G.range?.active?'Shoot':G.combatLabel||'Punch';
 manualAim.hidden=!on||!!car||!!G.range?.active||!isFirearm(G.s.weapon);manualAim.textContent=G.weaponCatalog?.profile(G.s.weapon)?.scope?(G.weaponScope?.active?'Unscope':'Scope'):G.manualAimActive?.()?'Free aim':'Aim';
 act.hidden=!on||riding||!G.action?.label;
 run.hidden=!on||!car||riding;
 stick.hidden=!on||!!car||!!ride;drive.hidden=!on||!car||riding;
 $('itemsWheelBtn')&&($('itemsWheelBtn').hidden=!on||!!car||!!ride);auto.hidden=!on||!(car||ride)||!!ride?.ks;auto.textContent=riding?'Route / Stop':'Auto drive';
 for(const id of ['sellBtn','diveBtn','cannonBtn']){const b=$(id);if(b&&(!on||riding))b.hidden=true;}
 if($('weaponBtn'))$('weaponBtn').hidden=!on||!!car||!!G.range?.active;if($('robBtn')&&(!on||riding||fighting||G.selectedTarget))$('robBtn').hidden=true;if($('aimBtn'))$('aimBtn').hidden=true;
 $('exitBtn').hidden=!on||!(car||ride)||!!ride?.ks;$('exitBtn').textContent=ride?'Exit ride':'Get out';
 more.hidden=!on;if(!on)tray.hidden=true;syncTrayIcon();});
