// Original Maverick City loading presentation. Slides are captured from the
// actual local game; rotation and visual timer never pretend to be byte progress.
(()=>{
 const BASE='city-load/original/',MIN=10000,SLOW=13000,HARD=24000,SLIDE=2900;
 const library={
  story:[
   ['downtown','DOWNTOWN','Explore the city at your own pace. Manual map pins stay yours.'],
   ['home-facade','OUR APARTMENT','Mama’s home is beyond the public lobby and private apartment door.'],
   ['home-lobby','THE LOBBY','Take the actual corridor to the apartment; the lobby is not your family room.'],
   ['family-room','A CALL TO TAY','Your decisions and the money you actually bring home matter.'],
   ['county-desk','COUNTY RELEASE','The opening chapter starts with your belongings and a call to Tay.'],
   ['community-court','COMMUNITY COURT','Carry real crates or parcels to earn wages for the family rent.'],
   ['coast','THE SOUTH COAST','Look around the shoreline, but keep track of the water and safe exits.'],
   ['verdant-hills','VERDANT COUNTY','A wider world awaits beyond the city grid. Follow actual roads between towns.'],
   ['reedmere-wetlands','REEDMERE WETLANDS','Watch wildlife from a distance and explore the marsh carefully.'],
   ['ashen-pass','ASHEN COUNTY','Desert ridges and steep roads give the city a very different horizon.']
  ],
  online:[
   ['eastside-avenue','EASTSIDE AVENUE','A local game-world preview. Online availability depends on the connection.'],
   ['airport-terminal','GATEWAY TERMINAL','The fictional airport connects the world. Room connection status is shown below.'],
   ['airport-apron','GATEWAY AIRFIELD','Scheduled aircraft and arrivals are simulated in the local city world.'],
   ['downtown-dusk','MAVERICK AFTER DARK','A night-time city view. Playing online does not change the local story save.'],
   ['lake-aster','LAKE ASTER','Explore the wider county in a supported world. An online connection is not yet guaranteed.']
  ]
 };
 const initialMode=new URLSearchParams(location.search).get('online')==='1'?'online':'story';
 const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch{return f}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 function shuffle(a){const q=a.slice();for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]]}return q}
 function nextSlide(mode){const options=library[mode],ids=options.map(s=>s[0]),key='maverick-loading-rotation-v2:'+mode,data=get(key,{});let queue=Array.isArray(data.queue)?[...new Set(data.queue.filter(v=>ids.includes(v)))]:[];
  if(!queue.length){queue=shuffle(ids);if(queue.length>1&&queue[0]===data.last)queue.push(queue.shift())}
  const id=queue.shift();put(key,{queue,last:id});return options.find(q=>q[0]===id)}
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),level=(v,f)=>Number.isFinite(Number(v))?clamp(Number(v)/100,0,1):f;
 function musicLevel(){const settings=get(initialMode==='online'?'ureoelh-citybreakout3d-online:settings':'ureoelh-citybreakout3d:settings',get('ureoelh-citybreakout3d:settings',{}));if(settings.musicEnabled===false||get('maverick-loading-muted',false))return 0;return .22*level(settings.master??100,1)*level(settings.music??70,.7)}
 let current=null,coreReady=false,windowLoaded=document.readyState==='complete';
 function open(mode='story',options={}){
  mode=mode==='online'?'online':'story';if(current&&!current.closed){if(current.mode===mode){if(options.status)current.setStatus(options.status);return current}current.close({force:true})}
  const gate=document.createElement('section');gate.id='loading';gate.setAttribute('role','status');gate.setAttribute('aria-label','Loading Maverick City');gate.dataset.loadingMode=mode;
  gate.innerHTML=`<style>
  #loading{position:fixed;inset:0;z-index:1000;isolation:isolate;display:block;overflow:hidden;background:#101e28;color:#f5f4e9;touch-action:manipulation;font-family:system-ui}
  #loading[hidden]{display:none!important}#loading .shot{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;opacity:0;transition:opacity .7s ease;pointer-events:none}
  #loading .shot.active{opacity:1}#loading .shade{position:absolute;inset:0;background:linear-gradient(90deg,#070d15df 0%,#0b1426aa 30%,#070a131c 70%),linear-gradient(0deg,#081019f2 0%,transparent 42%);pointer-events:none}
  #loading .frame{position:absolute;inset:12px;border:1px solid #d9e2d745;pointer-events:none}
  #loading .mode{position:absolute;left:clamp(20px,5vw,72px);top:clamp(20px,5vh,58px);font:800 clamp(11px,1.6vw,15px)/1 system-ui;color:#e9ceb1;letter-spacing:.18em}
  #loading .brand{position:absolute;left:clamp(20px,5vw,72px);top:27%;max-width:66vw}
  #loading .mark{font:950 clamp(44px,9.4vw,120px)/.81 Impact,'Arial Black',system-ui,sans-serif;letter-spacing:-.035em;text-shadow:0 5px 12px #000b;color:#fff8e9}
  #loading .brand small{display:block;margin-top:21px;font:800 clamp(10px,1.4vw,16px)/1.2 system-ui;letter-spacing:.16em;color:#d6cebb}
  #loading .location{position:absolute;left:clamp(20px,5vw,72px);right:clamp(20px,5vw,72px);bottom:calc(78px + env(safe-area-inset-bottom));font:800 clamp(11px,1.6vw,15px)/1.2 system-ui;letter-spacing:.13em;color:#f8dc9f;text-shadow:0 2px 5px #000}
  #loading .hint{position:absolute;left:clamp(20px,5vw,72px);right:clamp(20px,5vw,72px);bottom:calc(44px + env(safe-area-inset-bottom));max-width:74vw;font:650 clamp(12px,1.55vw,16px)/1.35 system-ui;color:#e7edf0;text-shadow:0 2px 5px #000;margin:0}
  #loading .footer{position:absolute;left:clamp(20px,5vw,72px);right:clamp(20px,5vw,72px);bottom:calc(15px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;align-items:center;gap:12px}
  #loading .state{font:750 clamp(11px,1.4vw,14px)/1.2 system-ui;color:#fff;letter-spacing:.04em}
  #loading .pulse{height:3px;width:min(190px,28vw);overflow:hidden;background:#9baab755;flex:0 0 auto}#loading .pulse i{display:block;width:33%;height:100%;background:#e6cf8c;animation:mvlpulse 1.2s ease-in-out infinite alternate}
  #loading[data-ready=true] .pulse i{width:100%;animation:none;background:#c7df9c}@keyframes mvlpulse{from{transform:translateX(-10%)}to{transform:translateX(210%)}}
  #loading .sound{position:absolute;right:clamp(20px,5vw,72px);top:clamp(16px,4vh,52px);background:#101b26d9;border:1px solid #aeb9c09a;border-radius:8px;color:white;padding:9px 12px;min-height:38px;font:750 12px system-ui}
  #loading .recovery[hidden]{display:none!important}#loading .recovery{position:absolute;right:clamp(20px,5vw,72px);bottom:calc(112px + env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;max-width:80%}#loading .recovery button{min-height:44px;background:#172b3b;border:1px solid #b4c9d4;color:#fff;border-radius:8px;padding:8px 12px;font:750 12px system-ui}
  @media(max-width:600px) and (orientation:portrait){#loading .brand{top:30%;max-width:88vw}#loading .mark{font-size:clamp(48px,16vw,95px)}#loading .shade{background:linear-gradient(0deg,#081019f2 0%,#0b1426aa 40%,#070a1322 80%)}#loading .hint{max-width:90vw;bottom:calc(52px + env(safe-area-inset-bottom))}#loading .location{bottom:calc(102px + env(safe-area-inset-bottom))}#loading .state{max-width:59vw}#loading .pulse{width:22vw}}
  @media(max-height:450px){#loading .brand{top:24%}#loading .brand small{margin-top:12px}#loading .mark{font-size:clamp(36px,10vh,68px)}#loading .hint{bottom:calc(40px + env(safe-area-inset-bottom))}#loading .location{bottom:calc(68px + env(safe-area-inset-bottom))}#loading .sound{min-height:33px;padding:6px 9px}#loading .recovery{bottom:calc(90px + env(safe-area-inset-bottom))}}
  @media(prefers-reduced-motion:reduce){#loading .shot{transition:none}#loading .pulse i{animation:none}}
  </style><img class="shot" alt=""><img class="shot" alt=""><div class="shade"></div><div class="frame"></div><div class="mode"></div><div class="brand"><div class="mark">MAVERICK<br>CITY</div><small>UREOELH · ORIGINAL WORLD</small></div><button type="button" class="sound" aria-pressed="false">Sound: tap to start</button><div class="location"></div><p class="hint"></p><div class="recovery" hidden><button type="button" data-a="continue">Continue anyway</button><button type="button" data-a="retry">Retry</button></div><div class="footer"><span class="state" aria-live="polite"></span><div class="pulse" aria-hidden="true"><i></i></div></div>`;
  document.body.append(gate);const shots=[...gate.querySelectorAll('.shot')],locationEl=gate.querySelector('.location'),hint=gate.querySelector('.hint'),status=gate.querySelector('.state'),sound=gate.querySelector('.sound'),recovery=gate.querySelector('.recovery');
  gate.querySelector('.mode').textContent=mode==='online'?'ONLINE · WORLD PREVIEW':'STORY · WORLD PREVIEW';
  let closed=false,ready=false,stage=options.status||(mode==='online'?'Preparing the local world…':'Building the city…'),shown=-1,turn=0,slideTimer=null,minTimer=null,slowTimer=null,hardTimer=null,audio=null,startedAt=performance.now(),firstVisibleAt=null,displayed=[];
  function elapsed(){return performance.now()-startedAt}
  function previewElapsed(){return firstVisibleAt===null?0:performance.now()-firstVisibleAt}
  function setStatus(text){if(closed)return;stage=String(text||'Preparing the world…');update()}
  function update(){if(closed)return;status.textContent=ready?(previewElapsed()<MIN?'World ready · preview '+Math.ceil((MIN-previewElapsed())/1000)+'s':'World ready'):stage;gate.dataset.ready=String(ready);if(ready&&previewElapsed()>=MIN)close({force:true})}
  function showNext(){if(closed)return;const item=nextSlide(mode),seq=++turn;const node=shots[(shown+1)%2],other=shown<0?null:shots[shown];
   node.onload=()=>{if(closed||turn!==seq)return;node.classList.add('active');other?.classList.remove('active');shown=shots.indexOf(node);firstVisibleAt??=performance.now();displayed.push(item[0]);window.MaverickLoading?.history?.push({mode,id:item[0]});gate.dataset.slide=item[0];gate.dataset.seen=String(displayed.length);locationEl.textContent=item[1];hint.textContent=item[2];node.onload=null;node.onerror=null};
   node.onerror=()=>{if(closed||turn!==seq)return;locationEl.textContent='MAVERICK CITY';hint.textContent='Preparing original world preview…';node.onload=null;node.onerror=null};node.src=BASE+item[0]+'.jpg';
  }
  function setSoundLabel(){const on=!!audio&&!audio.paused&&audio.volume>0;sound.textContent=on?'Sound on · mute':musicLevel()>0?'Sound off · tap to start':'Sound off';sound.setAttribute('aria-pressed',String(on))}
  function stopAudio(){if(audio){audio.pause();audio.currentTime=0;audio.removeAttribute('src');audio.load();audio=null}setSoundLabel()}
  async function startAudio(userGesture=false){if(closed)return;if(userGesture)put('maverick-loading-muted',false);const volume=musicLevel();if(!volume){setSoundLabel();return}
   if(!audio){audio=new Audio(BASE+'loading-ambience.ogg');audio.loop=true;audio.preload='auto'}audio.volume=volume;try{await audio.play();if(closed){stopAudio();return}}catch{}setSoundLabel()
  }
  sound.onclick=()=>{if(audio&&!audio.paused){put('maverick-loading-muted',true);stopAudio()}else void startAudio(true)};
  function close({force=false}={}){if(closed)return false;if(!force&&previewElapsed()<MIN){ready=true;update();return false}closed=true;clearInterval(slideTimer);clearInterval(minTimer);clearTimeout(slowTimer);clearTimeout(hardTimer);stopAudio();gate.remove();if(current===api)current=null;return true}
  function markReady(text){if(closed)return;ready=true;if(text)stage=text;recovery.hidden=true;update()}
  gate.querySelector('[data-a=continue]').onclick=()=>{options.onCancel?.();close({force:true})};
  gate.querySelector('[data-a=retry]').onclick=()=>{close({force:true});if(options.onRetry)options.onRetry();else if(!options.manual)location.reload()};
  showNext();slideTimer=setInterval(showNext,SLIDE);minTimer=setInterval(update,200);slowTimer=setTimeout(()=>{if(closed)return;if(!options.manual&&coreReady){markReady();return}if(!ready){recovery.hidden=false;setStatus(options.manual?'Connection still pending · you may return or keep waiting.':'Core startup is still pending · continue or retry.')}},SLOW);
  hardTimer=setTimeout(()=>{if(!closed)close({force:true})},HARD);
  const api={mode,get closed(){return closed},get readyState(){return ready},get elapsed(){return elapsed()},get displayed(){return displayed.slice()},setStatus,ready:markReady,close};current=api;update();void startAudio(false);return api
 }
 const history=[];
 window.MaverickLoading={show:open,get active(){return current},library,history,beforeWorld:()=>new Promise(resolve=>{const since=performance.now();const timer=setInterval(()=>{if((current?.displayed?.length>=3)||performance.now()-since>=6500||!current){clearInterval(timer);resolve()}},100)})};
 const boot=open(initialMode);
 const check=()=>{if(boot.closed)return;if(coreReady&&windowLoaded)boot.ready();else if(coreReady)boot.setStatus('Core world ready · optional assets loading…');else boot.setStatus('Building the city…')};
 addEventListener('city:ready',()=>{coreReady=true;check()},{once:true});addEventListener('load',()=>{windowLoaded=true;check()},{once:true});
 addEventListener('pagehide',()=>current?.close({force:true}));
})();
