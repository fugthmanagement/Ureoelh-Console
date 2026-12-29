// Shared menu for every play.html game: a START menu (continue / new / load) and an IN-GAME pause menu.
// It drives the engine's original buttons, so each game's save and restart logic is unchanged.
(()=>{const $=id=>document.getElementById(id),panel=$('panel');if(!panel)return;
const sheet=panel.querySelector('.sheet'),title=$('title'),id=new URLSearchParams(location.search).get('game');
const css=document.createElement('style');css.textContent=`#panel .sheet>*:not(h1):not(#um){display:none!important}#um{display:grid;gap:10px}#um button,#um a,#um label.f{min-height:50px;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center}#um .p{background:linear-gradient(110deg,var(--accent,#ff91bf),#d6c5ff);color:#111b2c;border:0;font-weight:800;font-size:17px}#um small{color:#bdcce0;text-align:center}body.um-open #worldControls,body.um-open #fpsControls,body.um-open #stick,body.um-open #fire,body.um-open #drive,body.um-open #menu,body.um-open .offline-status,body.um-open #viewMode{display:none!important}#panel{z-index:30}`;document.head.append(css);
const um=document.createElement('div');um.id='um';sheet.append(um);
let started=false,view='main';
const hasSave=(manual=false)=>!!window.UreoelhGameSession?.hasSave(manual);
function btn(text,fn,cls){const b=document.createElement('button');b.type='button';b.textContent=text;if(cls)b.className=cls;b.onclick=fn;um.append(b);return b}
function note(t){const s=document.createElement('small');s.textContent=t;um.append(s)}
function play(){started=true;$('resume').click()}
function loadGame(manual=false){if(!hasSave(manual))return;if(window.UreoelhGameSession.load(manual))play();else draw('Could not load that save. Start a new game.')}
function newGame(){$('restart').click();if($('note').textContent==='New game ready')play()}
function go(v){view=v;draw()}
function move(el){if(el)um.append(el)}
const kept=['shop','face','color','sensitivity','audioToggle','full','gameAccountOpen','gameAccountStatus','export','import'];
const home={};for(const k of kept){const el=$(k);if(el)home[k]=el.closest('label')||el}
function draw(msg){for(const el of Object.values(home))if(um.contains(el)){sheet.append(el)}um.replaceChildren();
 if(view==='settings'){note('Settings');for(const k of ['audioToggle','full','face','color','sensitivity','gameAccountOpen','gameAccountStatus','export','import']){const el=home[k];if(el&&!el.hidden)move(el)}
  const c=document.createElement('a');c.href='vector-music/arcade-credits.html';c.target='_blank';c.textContent='Soundtrack credits';um.append(c);btn('← Back',()=>go('main'),'p');return}
 if(view==='upgrades'){note('Upgrades');move(home.shop);btn('← Back',()=>go('main'),'p');return}
 if(!started){note('Start menu');if(hasSave()){btn('▶ Continue',()=>loadGame(false),'p');btn('✚ New game',newGame);btn('📂 Load save',()=>loadGame(true))}else btn('▶ New game',play,'p')}
 else{note('Paused');btn('▶ Resume',play,'p');btn('💾 Save game',()=>{$('save').click();draw($('feedback').textContent)});if(hasSave())btn('📂 Load save',()=>loadGame(true));if($('shop').children.length)btn('🛠 Upgrades',()=>go('upgrades'));btn('🏠 Main menu',()=>{window.UreoelhGameSession?.autosave();started=false;draw()})}
 btn('⚙ Settings',()=>go('settings'));btn('Exit to library',()=>{location.href='./'});if(msg)note(msg)}
function sync(){const open=!panel.hidden;document.body.classList.toggle('um-open',open);if(open){view='main';draw()}}
let lastUid=window.UreoelhGameSession?.uid||'guest';addEventListener('ureoelh-auth-state',e=>{const next=e.detail?.uid||'guest';if(next===lastUid)return;lastUid=next;started=false;view='main';queueMicrotask(draw)});addEventListener('ureoelh-local-save-ready',()=>{if(!panel.hidden)draw()});new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});sync();
// autosave: when the app is left
const auto=()=>{if(started)window.UreoelhGameSession?.autosave()};addEventListener('pagehide',auto);document.addEventListener('visibilitychange',()=>{if(document.hidden)auto()});
// never leave a silent black/white screen: show what broke
addEventListener('error',e=>{if(!e.message)return;const h=$('hint');if(h){h.textContent='Game error: '+e.message;h.hidden=false;h.style.display='block'}});
})();
