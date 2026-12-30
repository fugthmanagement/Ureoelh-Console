/* Computer controls shared by every game: number pad and arrow/WASD translation, plus the "I play on" setting. */
(()=>{'use strict';
const KEY='ureoelh-input';
const read=()=>{try{return localStorage.getItem(KEY)||'auto'}catch{return 'auto'}};
let typed=false;
const isPC=()=>{const m=read();return m==='pc'||(m==='auto'&&(typed||matchMedia('(hover:hover) and (pointer:fine)').matches))};
const apply=()=>document.documentElement.classList.toggle('pc-input',isPC());
window.UreoelhInput={get mode(){return read()},isPC,set(m){try{localStorage.setItem(KEY,m)}catch{}apply()}};
apply();
const page=location.pathname.split('/').pop();
const usesWASD=/^(vector3d|murim)\.html$/.test(page),usesArrows=page==='sports.html';
const UP=usesWASD?'w':'ArrowUp',LEFT=usesWASD?'a':'ArrowLeft',DOWN=usesWASD?'s':'ArrowDown',RIGHT=usesWASD?'d':'ArrowRight';
const PAD={Numpad8:UP,Numpad4:LEFT,Numpad5:DOWN,Numpad2:DOWN,Numpad6:RIGHT,Numpad0:' ',NumpadEnter:' ',Numpad7:'q',Numpad9:'e',Numpad1:'r',Numpad3:'g',NumpadAdd:'f'};
const SWAP=usesWASD?{ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'}:usesArrows?{w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight'}:{};
const translate=e=>{
 if(!e.isTrusted||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input,select,textarea'))return;
 if(!typed&&e.type==='keydown'){typed=true;apply()}
 const key=PAD[e.code]||SWAP[e.key];if(!key)return;
 e.preventDefault();e.stopImmediatePropagation();
 (e.target||window).dispatchEvent(new KeyboardEvent(e.type,{key,code:e.code,repeat:e.repeat,bubbles:true,cancelable:true}));
};
window.addEventListener('keydown',translate,true);window.addEventListener('keyup',translate,true);
/* console home: let the player pick a device */
document.addEventListener('DOMContentLoaded',()=>{const nav=document.getElementById('nav');if(!nav||document.getElementById('inputMode'))return;
 const label=document.createElement('label');label.style.cssText='display:inline-flex;gap:6px;align-items:center;padding:6px;font-size:12px';
 label.innerHTML='I play on <select id="inputMode"><option value="auto">Auto detect</option><option value="touch">Phone / touch</option><option value="pc">Computer</option></select>';
 nav.append(label);const sel=label.querySelector('select');sel.value=read();sel.onchange=()=>window.UreoelhInput.set(sel.value);
});
})();
