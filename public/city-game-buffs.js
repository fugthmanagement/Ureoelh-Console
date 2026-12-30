// Local game-only buff controller. Simulation time pauses with gameplay.
import {G,say,save} from './city3d.js?v=312';
import {PERKS,perkEffects,buyPerk,activatePerk,stepPerks,cancelPerk} from './city-game-buff-core.js?v=312';
const s=()=>G.s,capacity=()=>G.devices?.capacity?.()||({none:4,backpack:14,duffel:30})[s().bag||'none'];
let lastSave=null,lastLabel='';
const badge=document.createElement('div');badge.id='cityPerkBadge';badge.hidden=true;badge.style.cssText='position:fixed;left:50%;top:48px;transform:translateX(-50%);z-index:4;padding:5px 12px;border-radius:12px;background:#1b2639e8;border:1px solid #bbde93;color:#eaffcf;font:700 11px system-ui;pointer-events:none';document.body.append(badge);
function buy(id){const r=buyPerk(s(),id,capacity());if(r.ok){save();say(PERKS[id].name+' added to your bag.')}else say(r.reason==='full'?'Inventory full.':r.reason==='cash'?'Not enough game cash.':'Item unavailable.');return r}
function use(item){if(G.heroDown||G.car||G.ride){say('Use this on foot when ready.');return{ok:false,reason:'busy'}}const r=activatePerk(s(),item);if(r.ok){save();say(r.perk.name+' · '+r.perk.duration+' seconds of game effect.')}else say(r.reason==='cooldown'?'An effect or recovery is still active.':'Item is no longer carried.');return r}
G.hooks.push(dt=>{if(lastSave!==s()){lastSave=s();lastLabel=''}if(G.playing&&!G.paused){if(G.heroDown&&cancelPerk(s()))save();if(stepPerks(s(),dt)==='ended'){say('Perk ended. Recovering.',2);save()}}const e=perkEffects(s()),label=e.active?e.active+' · '+Math.ceil(e.remaining)+'s':e.recovery>0?'Recovery · '+Math.ceil(e.recovery)+'s':'';badge.hidden=!G.playing||!label||G.phoneOpen||G.wheelOpen;if(label!==lastLabel){badge.textContent=label;lastLabel=label}});
G.gameBuffs={perks:PERKS,buy,use,get state(){return perkEffects(s())},damageScale:()=>perkEffects(s()).damage,speedScale:()=>perkEffects(s()).speed};
