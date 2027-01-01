// Separate explicit smartphone radio and locally bundled CC0 game sound effects.
import {G,say,save} from './city3d.js?v=324';
import './city-devices.js?v=324';
import {installVehicleRadio} from './city-vehicle-radio.js?v=324';
import {installWorldActivity} from './city-world-activity.js?v=324';
import {createActivityAudio} from './city-world-activity-core.js?v=324';
import {chooseSound,fixtureSound,groundSurface} from './city-audio-events.js?v=324';
import {createWorldSfx,worldSoundPlan,distanceGain,spatialPan} from './city-sfx.js?v=324';
const BASE='./audio/maverick-city/',CACHE='maverick-city-radio-v1',clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sceneMode='menu',tracks=[],index=0,unlocked=false,musicRequested=false,ctx=null,master=null,sfxGain=null,loading=false,lastMaster=-1,lastSfx=-1;
const audio=new Audio();audio.preload='none';audio.loop=false;audio.volume=.7;
const settings=()=>G.s.settings||{};
const musicLevel=()=>clamp((Number(settings().master??100)/100)*(Number(settings().music??70)/100),0,1);
const scaled=(value,fallback)=>clamp((Number.isFinite(Number(value))?Number(value):fallback)/100,0,1);
const sfxLevel=()=>settings().sfxEnabled===false?0:scaled(settings().sfx,85);
const listener=()=> (G.car?.g||G.ride?.g||G.hero)?.position;
const activeGame=()=>!!(G.playing&&sceneMode==='game'&&!G.paused&&!document.hidden);
const worldSfx=createWorldSfx({context:()=>ctx,bus:()=>sfxGain,settings,gameActive:activeGame,listener});
G.worldActivity=installWorldActivity(G);
const activityAudio=createActivityAudio({context:()=>ctx,bus:()=>master,settings,gameActive:()=>activeGame()&&!G.cine&&!G.heroDown,headphones:()=>!!(G.devices?.headset?.())});
function volumes(){const m=scaled(settings().master,100),mu=scaled(settings().music,70),sx=sfxLevel();audio.volume=clamp(m*mu*(G.voice?.active?.channel&&G.voice.active.channel!=='vehicle-radio'?.18:1),0,1);if(ctx&&Math.abs(m-lastMaster)>.002){master.gain.setTargetAtTime(m,ctx.currentTime,.04);lastMaster=m}if(ctx&&Math.abs(sx-lastSfx)>.002){sfxGain.gain.setTargetAtTime(sx,ctx.currentTime,.04);lastSfx=sx}}
function audioContext(){if(ctx)return ctx;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();master=ctx.createGain();sfxGain=ctx.createGain();const limiter=ctx.createDynamicsCompressor?.();if(limiter){limiter.threshold.value=-14;limiter.ratio.value=5;sfxGain.connect(limiter);limiter.connect(master)}else sfxGain.connect(master);master.connect(ctx.destination);volumes();return ctx}
async function unlock(){unlocked=true;const c=audioContext();if(c&&c.state!=='running'&&c.state!=='closed')await c.resume().catch(()=>{});if(c?.state==='running')worldSfx.unlock();}
async function load(){if(loading||tracks.length)return;loading=true;try{const r=await fetch(BASE+'playlist.json',{cache:'no-cache'});if(!r.ok)throw Error('playlist unavailable');const data=await r.json();tracks=Array.isArray(data.tracks)?data.tracks:[];const saved=JSON.parse(localStorage.getItem('maverick-city-radio-state')||'{}');index=clamp(Number(saved.index)||0,0,Math.max(0,tracks.length-1));if(tracks.length){loadTrack(index,false);const t=Number(saved.time)||0;if(t>0)audio.addEventListener('loadedmetadata',()=>{audio.currentTime=Math.min(t,Math.max(0,(audio.duration||0)-.1))},{once:true})}renderList()}catch(e){console.warn('Maverick City Radio:',e)}finally{loading=false}}
function persist(){if(!tracks.length&&!audio.src)return;try{localStorage.setItem('maverick-city-radio-state',JSON.stringify({index,time:audio.currentTime||0,volume:audio.volume}))}catch{}}
function loadTrack(i,autoplay=true){if(!tracks.length)return;index=(i+tracks.length)%tracks.length;const t=tracks[index];audio.src=BASE+t.file;audio.load();title.textContent=t.title;artist.textContent=t.artist+' · '+t.mood;renderList();persist();if(autoplay&&musicRequested&&allowed())tryPlay()}
function next(){loadTrack(index+1,musicRequested)}function prev(){if(audio.currentTime>3){audio.currentTime=0;return}loadTrack(index-1,musicRequested)}
audio.addEventListener('loadedmetadata',()=>{seek.max=Math.max(1,Math.floor(audio.duration||1));seek.value=0;timeLabel.textContent='0:00 / '+fmt(audio.duration)});audio.addEventListener('timeupdate',()=>{seek.max=Math.max(1,Math.floor(audio.duration||1));seek.value=Math.floor(audio.currentTime||0);timeLabel.textContent=fmt(audio.currentTime)+' / '+fmt(audio.duration);if(Math.floor(audio.currentTime/5)>lastPersist){lastPersist=Math.floor(audio.currentTime/5);persist()}});
const css=document.createElement('style');css.textContent=`
#mvradio{position:fixed;z-index:90;inset:0;background:#030914eF;display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui;color:#edf6ff}#mvradio[hidden]{display:none!important}
#mvradio .shell{width:min(650px,100%);max-height:88vh;overflow:hidden;display:grid;grid-template-rows:auto auto 1fr auto;background:linear-gradient(150deg,#0d1b31,#121125);border:1px solid #39e8ff88;border-radius:18px;box-shadow:0 18px 60px #000c}
#mvradio header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #ffffff20}#mvradio h2{font-size:18px;margin:0;color:#39e8ff}#mvradio small{color:#9fb5d0}
#mvradio .now{padding:16px;background:linear-gradient(100deg,#102b43,#231c3a)}#mvradio .now strong{display:block;font-size:20px}#mvradio .now span{color:#b8c8dd;font-size:12px}#mvrseek{display:block;width:100%;margin:12px 0 2px;accent-color:#39e8ff}#mvrtime{display:block;color:#9fb5d0;font-size:11px;text-align:right}
#mvradio .controls{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#mvradio button,#mvradio a{background:#142c49;color:#f1f7ff;border:1px solid #39e8ff55;border-radius:10px;padding:9px 12px;font-weight:750;text-decoration:none;cursor:pointer}
#mvradio .list{overflow:auto;padding:8px 12px;display:grid;gap:5px}#mvradio .track{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:8px;padding:8px;border-radius:9px;background:#ffffff08}#mvradio .track.active{background:#123a50;border:1px solid #39e8ff77}#mvradio .track button{min-width:0;text-align:left;background:transparent;border:0;padding:4px}#mvradio .track small{display:block;color:#9db1c8;font-weight:500}#mvradio .track a{font-size:11px;padding:7px}#mvradio footer{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:12px 14px;border-top:1px solid #ffffff20}#mvradio .close{background:#512b43;border-color:#ff5fd277}
@media(max-width:520px){#mvradio .shell{max-height:94vh}#mvradio .track{grid-template-columns:28px 1fr auto;gap:4px}#mvradio .track a{padding:6px;font-size:10px}#mvradio .now strong{font-size:17px}}
`;document.head.append(css);
const root=document.createElement('section');root.id='mvradio';root.hidden=true;root.innerHTML=`<div class="shell"><header><div><h2>MAVERICK CITY RADIO</h2><small>Smartphone media app · headphones required</small></div><button class="close" id="mvrclose">✕</button></header><div class="now"><strong id="mvrtitle">Loading soundtrack…</strong><div id="mvrdevice"></div><button id="mvrequip">Equip carried headphones</button><span id="mvrartist">HoliznaCC0 · CC0 1.0</span><input id="mvrseek" type="range" min="0" max="1" step="1" value="0"><small id="mvrtime">0:00 / 0:00</small><div class="controls"><button id="mvrprev">◀◀</button><button id="mvrplay">▶ Play</button><button id="mvrnext">▶▶</button><button id="mvrshuffle">Shuffle: Off</button><a id="mvrdownload" download>⬇ Download track</a></div></div><div class="list" id="mvrlist"></div><footer><button id="mvroffline">↓ Save all 20 offline</button><small id="mvrstatus">Streaming from the bundled soundtrack.</small></footer></div>`;document.body.append(root);
const title=root.querySelector('#mvrtitle'),artist=root.querySelector('#mvrartist'),playBtn=root.querySelector('#mvrplay'),list=root.querySelector('#mvrlist'),download=root.querySelector('#mvrdownload'),status=root.querySelector('#mvrstatus'),seek=root.querySelector('#mvrseek'),timeLabel=root.querySelector('#mvrtime');let shuffle=false,lastPersist=0,ownerSave=null;const fmt=n=>{if(!Number.isFinite(n))return'0:00';const v=Math.floor(n);return Math.floor(v/60)+':'+String(v%60).padStart(2,'0')};
seek.oninput=()=>{audio.currentTime=Number(seek.value);timeLabel.textContent=fmt(audio.currentTime)+' / '+fmt(audio.duration)};audio.addEventListener('play',()=>{playBtn.textContent='Ⅱ Pause';playBtn.setAttribute('aria-label','Pause music')});audio.addEventListener('pause',()=>{playBtn.textContent='▶ Play';playBtn.setAttribute('aria-label','Play music')});
function renderList(){if(!list||!tracks.length)return;list.replaceChildren();tracks.forEach((t,i)=>{const row=document.createElement('div');row.className='track'+(i===index?' active':'');const num=document.createElement('small');num.textContent=String(i+1).padStart(2,'0');const b=document.createElement('button');b.innerHTML='';const strong=document.createElement('strong');strong.textContent=t.title;const sub=document.createElement('small');sub.textContent=t.mood+' · '+t.artist;b.append(strong,sub);b.onclick=()=>{loadTrack(i,musicRequested)};const a=document.createElement('a');a.href=BASE+t.file;a.download=t.file;a.textContent='↓';a.setAttribute('aria-label','Download '+t.title);row.append(num,b,a);list.append(row)});if(tracks[index]){download.href=BASE+tracks[index].file;download.download=tracks[index].file}}
const allowed=()=>!!G.playing&&!!G.devices?.canPlayMusic?.();
const gadget=root.querySelector('#mvrdevice'),equipBtn=root.querySelector('#mvrequip');
function syncDevice(){const headset=G.devices?.headset?.(),have=G.devices?.carried?.('headphones')||G.devices?.carried?.('earbuds');gadget.textContent='Battery '+Math.floor(G.devices?.battery?.()||0)+'%'+(G.devices?.isCharging?.()?' ⚡ charging':'')+' · '+(headset?'Headphones worn':have?'Equip headphones or earbuds':'Buy headphones or earbuds at S.A.E.');equipBtn.hidden=!!headset||!have;playBtn.disabled=!allowed();}
equipBtn.onclick=()=>{const item=G.devices?.carried?.('headphones')||G.devices?.carried?.('earbuds');if(item)G.devices.equip(item.id);syncDevice()};
function tryPlay(){if(G.vehicleRadio?.selected?.()||!allowed()||!musicRequested||!tracks.length||sceneMode!=='game')return false;if(!audio.src)loadTrack(index,false);audio.play().catch(()=>{musicRequested=false;playBtn.textContent='▶ Play';if(!root.hidden)say('Audio could not start. Tap Play again.',2)});return true}
function stop(){musicRequested=false;audio.pause();if(typeof playBtn!=='undefined')playBtn.textContent='▶ Play';persist()}
function resetForSave(){if(ownerSave===G.s)return;ownerSave=G.s;worldSfx.stopAll();activityAudio.stop(true);G.worldActivity.clearActors();G.vehicleRadio?.stop?.({resume:false});stop();if(!root.hidden){root.hidden=true;G.phoneOpen=false}}
function openFromPhone(){if(!G.phoneOpen||!document.getElementById('citySmartphone')||!G.devices?.canUsePhone?.()||!G.playing)return say('Open a charged smartphone to use the Music app.');G.hustle?.close?.();resetForSave();root.hidden=false;G.phoneOpen=true;G.resetMovement?.();syncDevice();load();unlock().catch(()=>{});volumes()}
function close(){root.hidden=true;G.phoneOpen=false;if(!allowed())stop();else persist()}
root.querySelector('#mvrclose').onclick=close;root.querySelector('#mvrprev').onclick=prev;root.querySelector('#mvrnext').onclick=next;
playBtn.onclick=()=>{if(root.hidden||!G.phoneOpen||!allowed())return syncDevice();if(musicRequested&&!audio.paused){stop();return}G.vehicleRadio?.stop?.({resume:false});musicRequested=true;playBtn.textContent='Ⅱ Stop';unlock().catch(()=>{});if(!tracks.length){load().then(()=>{if(musicRequested)tryPlay()});return}tryPlay()};
G.phoneApps??=[];G.phoneApps.push(['🎵','Music','#1d8d62',openFromPhone]);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden)close()});
root.querySelector('#mvrshuffle').onclick=e=>{shuffle=!shuffle;e.currentTarget.textContent='Shuffle: '+(shuffle?'On':'Off')};
root.querySelector('#mvroffline').onclick=async()=>{if(root.hidden||!G.devices?.canUsePhone?.())return;await load();const btn=root.querySelector('#mvroffline');btn.disabled=true;try{const cache=await caches.open(CACHE);let done=0;for(const t of tracks){const url=BASE+t.file;let response=await cache.match(url);if(!response){response=await fetch(url);if(!response.ok)throw Error('Could not cache '+t.title);await cache.put(url,response)}done++;status.textContent='Saved '+done+' / '+tracks.length+' tracks offline'}status.textContent='All 20 tracks are saved for offline play.'}catch(e){status.textContent='Offline save failed: '+e.message}finally{btn.disabled=false}};
audio.addEventListener('ended',()=>{if(!musicRequested||!allowed()){stop();return}if(shuffle&&tracks.length>1){let n=index;while(n===index)n=Math.floor(Math.random()*tracks.length);loadTrack(n,true)}else next()});
audio.addEventListener('play',()=>{if(tracks[index]){title.textContent=tracks[index].title;artist.textContent=tracks[index].artist+' · '+tracks[index].mood}});
G.cityAudio={open:openFromPhone,close,stop,resetForSave,isActive:()=>!audio.paused&&musicRequested,setScene(mode){resetForSave();sceneMode=mode;if(mode!=='game'){G.vehicleRadio?.stop?.({resume:false});worldSfx.stopAll();activityAudio.stop(true);G.worldActivity.clearActors();audio.pause();persist()}else if(musicRequested)tryPlay()},pause:stop,worldSfx,activityAudio,sfx(kind='ui',weapon='',position=null){
 if((kind==='gun'||kind==='shot')&&position&&!G.range?.active)G.traffic?.noteDanger?.(position);
 if(!activeGame()||!unlocked||!sfxLevel()||!Number(settings().master??100))return false;
 const cue=chooseSound(G,kind,weapon,position),p=cue.position,pan=p?spatialPan(G,listener(),p):0;
 return worldSfx.oneShot(cue.file,{...cue,pan,tag:kind});
},applyVolumes(){volumes();worldSfx.pruneMuted();if(!sfxLevel()||!Number(settings().master??100))worldSfx.stopAll();if(settings().worldMusicEnabled!==true||!Number(settings().worldMusicVolume??65)||!Number(settings().master??100))activityAudio.stop(true)},getCurrent:()=>tracks[index]||null};
// Android/iOS can suspend or interrupt a previously unlocked AudioContext
// when the webview loses focus. A later genuine user gesture may resume it.
const resumeContext=()=>{if(!unlocked||ctx?.state==='suspended'||ctx?.state==='interrupted')unlock().catch(()=>{})};
document.addEventListener('pointerdown',resumeContext,{capture:true,passive:true});
addEventListener('keydown',resumeContext,{capture:true});
let uiTick=0;G.hooks.push(dt=>{resetForSave();if((uiTick-=dt)<=0){uiTick=.35;if(musicRequested&&!allowed())stop();if(!root.hidden&&(!G.playing||!G.devices?.canUsePhone?.()))close();if(!root.hidden)syncDevice()}volumes()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){G.vehicleRadio?.stop?.({resume:false});worldSfx.stopAll();activityAudio.stop(true);G.worldActivity.clearActors();audio.pause();persist()}else{if(unlocked)resumeContext();if(musicRequested)tryPlay()}});
// Keep the soundtrack cold until the player explicitly enters the phone app.

// Bounded local mixer, evaluated at low frequency instead of on every frame.
let lastTyre=0,priorOwner=null,priorSpeed=0,lastHorn=0;
function tickWorld(){G.vehicleRadio?.tick?.(.22);if(!activeGame()||!unlocked){worldSfx.stopAll();activityAudio.stop(true);G.worldActivity.clearActors();if(!G.playing&&!audio.paused){audio.pause();persist()}return}worldSfx.update(worldSoundPlan(G));activityAudio.update(settings().worldMusicEnabled===true&&!G.vehicleRadio?.selected?.()&&!G.cityAudio.isActive()&&!G.voice?.active?G.worldActivity.audioCue():null);
 const owner=G.car||G.ride,now=performance.now(),v=Math.max(Math.abs(owner?.v||0),Math.abs(owner?.roll||0));
 if(owner&&owner===priorOwner&&priorSpeed>7&&priorSpeed-v>3&&now-lastTyre>1250){lastTyre=now;G.cityAudio.sfx('tyre','',owner.g.position)}priorOwner=owner;priorSpeed=v;
 if(now-lastHorn>7500){const p=listener(),cars=(G.cars||[]).filter(c=>c.g?.parent&&c.g.visible&&!c.dead&&c.trafficWait>4&&c.trafficWaitReason==='vehicle'&&distanceGain(p,c.g.position,48)>.12);if(cars.length){lastHorn=now;G.cityAudio.sfx('horn','',cars[0].g.position)}}
}
if(typeof setInterval==='function')setInterval(tickWorld,220);
// Only true gameplay events may make a world sound. Shared bounded cooldown
// prevents duplicated event handling across routes without using police-report cooldowns.
const seenSound=new Map(),pointOf=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:p.x,y:Number(p.y)||0,z:p.z}:null;
function allowSound(key,ms=180){const now=performance.now();if(!key)return true;if(now-(seenSound.get(key)??-1e9)<ms)return false;seenSound.set(key,now);while(seenSound.size>160)seenSound.delete(seenSound.keys().next().value);return true}
function actorPoint(id){const g=id==='player'?G.hero:G.population?.active?.get(Number(id))||(G.people||[]).find(n=>String(n.rid)===String(id))?.g;if(!g?.parent||g.visible===false)return null;return g.getWorldPosition?.(g.position.clone())||g.position}
function sound(kind,detail,position,key=null,period=180){if(!position||!allowSound(key,period))return false;return G.cityAudio.sfx(kind,detail,position)}
let registeredSfxEvents=false;G.hooks.push(()=>{if(registeredSfxEvents||!G.events?.on)return;registeredSfxEvents=true;
 G.events.on('game-audio-impact',e=>{const p=pointOf(e?.position);if(!p)return;const collision=e.kind==='vehicle-collision'||e.kind==='world-collision',key=collision?'collision:'+String(e.contactKey||e.vehicleId):e.eventId?String(e.eventId):null;sound(collision?'collision':'impact',{material:e.material,force:e.force},p,key,collision?650:100)});
 G.events.on('combat-hit',e=>{const p=pointOf(e?.position);if(!p||!(e.damage>0||e.armorAbsorbed>0))return;const material=e.region==='vehicle'?'metal':'soft';sound('impact',{material,force:e.damage},p,'hit:'+e.actorId+':'+e.targetId+':'+material,70)});
 G.events.on('fixture-use',e=>{const f=G.cityFixtures?.objects?.get(e.fixtureId),kind=fixtureSound(e,f);if(!kind)return;const p=pointOf(f?.worldPoint?.()||e.position||actorPoint(e.actorId));sound(kind,'',p,'fixture:'+e.fixtureId+':'+e.action+':'+e.phase,500)});
 G.events.on('world-explosion',e=>sound('burst','',pointOf(e.position),'burst:'+e.vehicleId,650));
 G.events.on('npc-encounter',e=>{if(!['talking','argument'].includes(e.state))return;const p=actorPoint(e.actors?.[0]);sound('conversation','',pointOf(p),'encounter:'+e.id+':'+e.state,1200)});
 G.events.on('dialogue',e=>{if(!G.voice?.enabled)sound('conversation','',pointOf(actorPoint(e.actorId)),'dialogue:'+e.actorId,750)});
 G.events.on('landmark-photo',e=>sound('camera','',pointOf(e.position),'camera:'+e.photoId,200));
 G.events.on('photo-captured',e=>sound('camera','',pointOf(e.position||listener()),'camera:player',200));
});
// Walking Foley accrues from measured displacement. It cannot run while idle,
// seated, teleporting, swimming deeply or in an unrelated menu/save.
// Contact cadence follows articulated gait phase. Displacement is a guard, not a metronome:
// no step from camera turns, jumps, a stationary animation, or a recycled actor.
let steps=new WeakMap(),stepWorld=G.s,npcScan=0,npcs=[];
function stride(g,p,dt,npc=false){
 const phase=Number(g.h7?.phase),m=steps.get(g),pos={x:p.x,y:p.y||0,z:p.z};
 if(!m){steps.set(g,{p:pos,phase,travel:0,silent:0,elapsed:1,foot:0});return}
 const d=Math.hypot(pos.x-m.p.x,pos.z-m.p.z),dy=Math.abs(pos.y-m.p.y),delta=Number.isFinite(phase)&&Number.isFinite(m.phase)?phase-m.phase:0,footCross=Number.isFinite(phase)&&Number.isFinite(m.phase)&&Math.floor((phase+.55)/Math.PI)>Math.floor((m.phase+.55)/Math.PI);
 m.p=pos;m.phase=phase;m.elapsed+=dt;
 const moving=g.h7?.moving!==false&&d>dt*.08,ground=G.landHeight?.(p.x,p.z);
 if(!moving||d>Math.max(2.1,dt*13)||dy>.65||(!npc&&(G.heroJumping||G.heroMotion?.airborne||G.aircraft?.active))||delta<-.1||delta>Math.PI*1.4){m.travel=0;m.silent+=dt;return}
 if(!G.interiorContext?.(p)&&Number.isFinite(ground)&&Math.abs(pos.y-ground)>.34){m.travel=0;return}
 m.silent=0;m.travel+=d;const sprint=npc?d/Math.max(dt,.016)>4.7:(G.heroMotion?.speed??0)>4.7&&!!G.isRunning?.();
 if(m.elapsed<(sprint?.27:.42)||m.travel<(sprint?.55:.40))return;
 if(!footCross&&Number.isFinite(phase)&&m.travel<(sprint?1.65:1.15))return;
 m.foot^=1;m.elapsed=0;m.travel=0;G.cityAudio.sfx('step',{surface:groundSurface(G,p),foot:m.foot,npc,sprint},p)
}
G.hooks.push(dt=>{if(stepWorld!==G.s){steps=new WeakMap();stepWorld=G.s;npcs=[]}const hero=G.hero,p=hero.position;
 if(!activeGame()||G.cine||G.heroDown||!(dt>0)){steps=new WeakMap();npcs=[];npcScan=0;return}
 if(!G.car&&!G.ride&&!G.boats?.active&&!G.aircraft?.active&&!G.heroMotion?.airborne&&G.swim!=='moving'&&G.swim!=='treading'&&!G.heroDown&&!G.ragdoll?.bodies?.has?.(hero))stride(hero,p,dt);else steps.delete(hero);
 if((npcScan-=dt)<=0){npcScan=.22;const q=listener()||p;npcs=(G.people||[]).filter(n=>n.g?.parent===G.scene&&n.g.visible!==false&&!n.down&&!n.dead&&!n.vehicle&&Math.hypot(n.g.position.x-q.x,n.g.position.z-q.z)<6.5&&Math.abs((n.g.position.y||0)-(q.y||0))<1.35).sort((a,b)=>Math.hypot(a.g.position.x-q.x,a.g.position.z-q.z)-Math.hypot(b.g.position.x-q.x,b.g.position.z-q.z)).slice(0,1)}
 for(const n of npcs)if(n.g?.parent===G.scene&&!n.vehicle&&!n.down&&!n.dead)stride(n.g,n.g.position,dt,true)
});

G.vehicleRadio=installVehicleRadio(G,{activeGame,unlock,phoneSuspend:()=>{audio.pause();persist()},phoneResume:()=>{if(musicRequested&&allowed()&&activeGame())tryPlay()},worldSilence:()=>activityAudio.stop(true)});
