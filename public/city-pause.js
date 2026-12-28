// Maverick City pause menu: GTA-style shell with persistent, working settings.
import {G,save,say,panel,PLACES} from './city3d.js?v=14';
const $=id=>document.getElementById(id),KEY='maverick-city-settings';
const defaults={lookSensitivity:1,aimSensitivity:1,aimAssist:true,autoAim:true,targeting:'Assisted',cameraShake:true,hud:true,quality:'High',shadows:true,effects:true,frameRate:'Auto',master:100,music:70,sfx:85,dialogue:90,pauseOnFocus:true,language:'English',subtitles:true,subtitleSize:100,subtitleBackground:false,helpTextSize:100,colorBlind:'Off',invertY:false,controlScheme:'Touch'};
const settings=()=>G.s.settings??=( {...defaults,...(G.s.settings||{})} );
const css=document.createElement('style');css.textContent=`
#mvpause{position:fixed;inset:0;z-index:50;display:grid;grid-template-columns:minmax(190px,27%) 1fr;background:rgba(178,197,153,.96);color:#111;font-family:Arial,sans-serif}
#mvpause[hidden]{display:none!important}#mvpause .left{padding:22px 18px;display:flex;flex-direction:column;min-width:0;background:linear-gradient(145deg,#d0dfb4,#9db48b)}
#mvpause .brand{font:1000 clamp(25px,4vw,48px)/.88 Impact,'Arial Black',sans-serif;letter-spacing:-1.8px;color:#111;text-shadow:3px 3px #f6f6ed,-2px -2px #f6f6ed;margin:10px 0 24px}
#mvpause .brand small{display:block;font:900 12px Arial;letter-spacing:2px;margin-top:12px;text-shadow:none}
#mvpause .nav{display:grid;gap:5px;margin:auto 0}#mvpause button{font:800 17px Arial;border:0;cursor:pointer}
#mvpause .nav button{background:transparent;color:#fff;text-align:center;padding:10px;text-shadow:1px 2px 2px #526347}
#mvpause .nav button.active{background:#f8f8f2;color:#111;text-shadow:none;transform:skew(-3deg)}
#mvpause .nav .options{margin-top:16px;background:#f8f8f2;color:#111;text-shadow:none;padding:14px}
#mvpause .right{padding:22px 24px;display:flex;flex-direction:column;min-width:0;overflow:hidden}
#mvpause .tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;min-height:64px}
#mvpause .tabs button{background:#262820;color:#c7d8ad;text-transform:lowercase;padding:8px 4px;font-size:clamp(12px,1.5vw,19px)}
#mvpause .tabs button.active{background:#f8f8f2;color:#111}
#mvpause .rows{margin-top:5px;overflow:auto;min-height:0;background:#111;color:#c3d6ad;flex:1}
#mvpause .setting{min-height:57px;padding:10px 14px;display:grid;grid-template-columns:minmax(120px,1fr) minmax(130px,1fr);align-items:center;gap:12px;font-size:clamp(13px,1.6vw,19px)}
#mvpause .setting:nth-child(odd){background:#24251f}#mvpause .setting:nth-child(even){background:#080908}
#mvpause .setting label{font-weight:700}#mvpause .setting input[type=range]{width:100%;accent-color:#f4f4ef}
#mvpause .setting select,#mvpause .setting button{width:100%;background:transparent;color:#c3d6ad;border:0;font-weight:800;text-align:center;padding:8px}
#mvpause .setting select option{background:#161616;color:white}
#mvpause .setting .toggle{justify-self:end;border:1px solid #849b72;border-radius:18px;max-width:100px}
#mvpause .footer{display:flex;justify-content:space-between;align-items:center;padding-top:12px;color:#293622;font-weight:700}
#mvpause .footer button{background:#f8f8f2;padding:10px 18px;color:#111}
#mvpause .content{padding:18px;color:#d4e1c6;font-size:16px;line-height:1.55}
#mvpause .content button{display:block;width:100%;text-align:left;background:#24251f;color:#c3d6ad;padding:14px;margin:5px 0}
#mvpause .content canvas{width:100%;max-height:55vh;background:#222}
@media(max-width:650px){#mvpause{grid-template-columns:112px 1fr}#mvpause .left{padding:12px 6px}#mvpause .brand{font-size:24px;letter-spacing:-1px;margin:8px 0 15px}#mvpause .brand small{font-size:8px;letter-spacing:1px}#mvpause .nav button{font-size:13px;padding:12px 2px}#mvpause .right{padding:10px 8px}#mvpause .tabs{min-height:50px;grid-template-columns:repeat(5,minmax(0,1fr))}#mvpause .tabs button{font-size:10px;padding:5px 1px}#mvpause .setting{grid-template-columns:1fr;gap:3px;padding:8px 10px;min-height:65px;font-size:13px}#mvpause .setting input[type=range],#mvpause .setting select,#mvpause .setting button{justify-self:end;width:100%;max-width:190px}#mvpause .footer{font-size:11px}#mvpause .footer button{padding:8px}}
`;document.head.append(css);
const root=document.createElement('div');root.id='mvpause';root.hidden=true;root.innerHTML=`<aside class="left"><div class="brand">MAVERICK<br>CITY<small>THE OPEN CITY EXPERIENCE</small></div><nav class="nav"><button data-page="resume">RESUME</button><button data-page="map">MAP</button><button data-page="game">GAME</button><button data-page="briefs">BRIEFS</button><button data-page="stats">STATS</button><button class="options" data-page="options">OPTIONS</button></nav></aside><section class="right"><div class="tabs"><button data-tab="controls">CONTROLS</button><button data-tab="gameplay">GAMEPLAY</button><button data-tab="graphics">GRAPHICS</button><button data-tab="audio">AUDIO</button><button data-tab="accessibility">ACCESSIBILITY</button></div><div class="rows" id="mvrows"></div><div class="footer"><span id="mvhelp">MAVERICK CITY · PAUSED</span><button id="mvresume">RESUME</button></div></section>`;
document.body.append(root);const rows=$('mvrows');let page='options',tab='accessibility',wasPlaying=false;
const specs={
 controls:[['Control scheme','controlScheme','select',['Touch','Modern','Modern Alt','Classic']],['Movement sensitivity','moveSensitivity','range',.5,1.8,.1],['Look sensitivity','lookSensitivity','range',.2,2,.1],['Aiming sensitivity','aimSensitivity','range',.2,2,.1],['Invert look','invertY','toggle'],['Touch button layout','layout','select',['Default','Left-handed','Compact']]],
 gameplay:[['Aim assist','aimAssist','toggle'],['Auto aim','autoAim','toggle'],['Targeting mode','targeting','select',['Assisted','Lock-on','Free aim']],['Camera shake','cameraShake','toggle'],['Display HUD','hud','toggle']],
 graphics:[['Graphics quality','quality','select',['Low','Medium','High','Ultra']],['Shadows','shadows','toggle'],['Character model','character','select',['Smooth mesh','Classic']],['Visual effects','effects','toggle'],['Frame-rate preference','frameRate','select',['Auto','30 FPS','60 FPS']],['Resolution scale','resolutionScale','range',.5,1.5,.05]],
 audio:[['Master volume','master','range',0,100,1],['Music volume','music','range',0,100,1],['Sound effects','sfx','range',0,100,1],['Dialogue volume','dialogue','range',0,100,1],['Pause on focus loss','pauseOnFocus','toggle']],
 accessibility:[['Language','language','select',['English','Español','Français','Kreyòl']],['Subtitles','subtitles','toggle'],['Subtitle size','subtitleSize','range',75,175,5],['Subtitle background','subtitleBackground','toggle'],['Help text size','helpTextSize','range',75,175,5],['Color blind mode','colorBlind','select',['Off','Protanopia','Deuteranopia','Tritanopia']]]
};
function apply(){const s=settings();const sayEl=$('say');sayEl.style.fontSize=(14*(s.subtitleSize||100)/100)+'px';sayEl.style.background=s.subtitleBackground?'#000e':'#09172bf2';sayEl.hidden=!s.subtitles||sayEl.hidden;document.body.classList.toggle('mv-hide-hud',s.hud===false);$('hud').hidden=s.hud===false;$('mission').hidden=s.hud===false;$('radar').hidden=s.hud===false;
 const renderer=G.renderer;if(renderer){const scale=(s.quality==='Low' ? 0.65 : s.quality==='Medium' ? 0.85 : s.quality==='Ultra' ? 1.5 : 1)*(s.resolutionScale??1);renderer.setPixelRatio(Math.max(.5,Math.min(devicePixelRatio*scale,1.75)));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=!!s.shadows}const stick=document.getElementById('stick'),acts=document.getElementById('acts');if(s.layout==='Left-handed'){stick.style.left='auto';stick.style.right='18px';acts.style.right='auto';acts.style.left='10px'}else{stick.style.left='18px';stick.style.right='auto';acts.style.right='10px';acts.style.left='auto'}
}
function row(label,key,type,...args){const s=settings(),wrap=document.createElement('div');wrap.className='setting';const l=document.createElement('label');l.textContent=label;wrap.append(l);let input;
 if(type==='range'){input=document.createElement('input');input.type='range';[input.min,input.max,input.step]=args;input.value=s[key]??args[0];const val=document.createElement('span');val.textContent=String(input.value);input.oninput=()=>{s[key]=Number(input.value);val.textContent=key.toLowerCase().includes('volume')||key==='master'||key==='music'||key==='sfx'||key==='dialogue'||key.includes('Size')?input.value+'%':input.value;apply();save()};const group=document.createElement('div');group.append(input,val);wrap.append(group);return wrap}
 if(type==='toggle'){input=document.createElement('button');input.className='toggle';const sync=()=>input.textContent=s[key]?'ON':'OFF';sync();input.onclick=()=>{s[key]=!s[key];sync();apply();save()}}
 else{input=document.createElement('select');for(const v of args[0]){const o=document.createElement('option');o.value=v;o.textContent=v;input.append(o)}input.value=s[key]??args[0][0];input.onchange=()=>{s[key]=input.value;apply();save()}}
 wrap.append(input);return wrap}
function options(){rows.replaceChildren();for(const spec of specs[tab])rows.append(row(...spec));$('mvhelp').textContent='OPTIONS  /  '+tab.toUpperCase();root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab))}
function content(title,body,actions=[]){rows.replaceChildren();const c=document.createElement('div');c.className='content';const h=document.createElement('h2');h.textContent=title;c.append(h);const p=document.createElement('p');p.textContent=body;c.append(p);for(const [label,fn] of actions){const b=document.createElement('button');b.textContent=label;b.onclick=fn;c.append(b)}rows.append(c)}
function mapPage(){content('CITY MAP','Explore Maverick City. Your live minimap remains in the top-left corner.',[['Return to Options',()=>{page='options';options()}]]);const c=document.createElement('canvas');c.width=600;c.height=400;rows.querySelector('.content').append(c);const x=c.getContext('2d');x.fillStyle='#292b2a';x.fillRect(0,0,600,400);x.strokeStyle='#999';x.lineWidth=20;for(let i=0;i<7;i++){x.beginPath();x.moveTo(30+i*90,0);x.lineTo(30+i*90,400);x.stroke();x.beginPath();x.moveTo(0,30+i*55);x.lineTo(600,30+i*55);x.stroke()}x.fillStyle='#f5d35c';x.beginPath();x.arc(300,200,8,0,7);x.fill();x.fillStyle='#ddd';x.font='16px Arial';x.fillText('PLAYER',314,205)}
function open(p='options'){if(root.hidden)wasPlaying=G.playing;G.playing=false;save();root.hidden=false;page=p;root.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===p));root.querySelectorAll('[data-tab]').forEach(b=>b.hidden=p!=='options');if(p==='options')options();else if(p==='map')mapPage();else if(p==='game')content('GAME','Manage your current game and player equipment.',[['Resume game',close],['Save game',()=>{save();say('Game saved.') }],['Weapon inventory',()=>{const owned=G.s.owned||['Fists'];panel('WEAPON INVENTORY','Select an owned weapon.',owned.map(w=>[w,()=>{G.s.weapon=w;save();say(w+' equipped.')}]))}]]);else if(p==='briefs')content('BRIEFS',G.objective?.text||'No active mission.',[['Resume',close]]);else if(p==='stats')content('STATS',`Cash: $${G.s.cash||0} · Bank: $${G.s.bank||0} · Respect: ${G.s.rep||0} · Wanted: ${G.wanted||0}`,[['Resume',close]]);apply()}
function close(){root.hidden=true;G.playing=wasPlaying;save()}
root.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{const p=b.dataset.page;if(p==='resume')close();else open(p)}));
root.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tab;page='options';options()}));
$('mvresume').onclick=close;
$('menuBtn').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();open('options')},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&G.playing){e.preventDefault();open('options')}else if(e.key==='Escape'&&!root.hidden){e.preventDefault();close()}});
addEventListener('blur',()=>{if(settings().pauseOnFocus&&G.playing)open('options')});
apply();
