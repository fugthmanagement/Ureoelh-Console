// One renderer for the game's standard popups and cinematic narrative questions.
// The same real #panel element and branch callbacks are retained for all callers.
const CSS=`
#panel.city-normal-panel:not(.h7-grooming):not(.city-car-grooming):not(:has([data-sae-showroom])):not(:has([data-old-phone])){
 width:min(480px,94vw);max-height:83dvh;background:linear-gradient(145deg,#17242ff7,#0e1722fc);border:1px solid #71899b;border-radius:13px;box-shadow:0 18px 45px #000a;padding:14px;gap:8px;color:#e9f0f5;scrollbar-width:thin;scrollbar-color:#69808d transparent;overscroll-behavior:contain
}
#panel.city-normal-panel:not(.h7-grooming):not(.city-car-grooming):not(:has([data-sae-showroom])):not(:has([data-old-phone])) h3{font:800 clamp(18px,3vw,23px)/1.15 system-ui;color:#f3e8c9;letter-spacing:.01em;margin-bottom:3px}
#panel.city-normal-panel:not(.h7-grooming):not(.city-car-grooming):not(:has([data-sae-showroom])):not(:has([data-old-phone])) p{font:600 13px/1.45 system-ui;color:#c4d3df;white-space:pre-line}
#panel.city-normal-panel:not(.h7-grooming):not(.city-car-grooming):not(:has([data-sae-showroom])):not(:has([data-old-phone])) button{background:#243645;color:#f1f5f8;border:1px solid #657f91;border-radius:8px;min-height:42px;padding:10px 12px;flex-shrink:0;text-align:left;font:650 13px/1.25 system-ui}
#panel.city-normal-panel button:active,#panel.city-normal-panel button:focus-visible{background:#354b5e;border-color:#e8c984;outline:2px solid #e8c984;outline-offset:1px}
#panel.city-normal-panel button[data-panel-close]{color:#bac8d3;background:#141f2b}
body.city-cinematic-locked[data-cinematic-overlay='panel']{touch-action:pan-y!important}
#panel.city-cinematic-question{
 position:fixed!important;inset:0!important;left:0!important;bottom:0!important;transform:none!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;
 display:flex;align-items:flex-end;justify-content:center;overflow:hidden;border:0!important;border-radius:0!important;box-shadow:none!important;padding:0!important;gap:0!important;z-index:76!important;
 background:linear-gradient(to bottom,#050608 0 9%,#070a1000 9% 43%,#080d1688 54%,#080d16ea 80%,#080d16 100%)!important;color:white;touch-action:manipulation;overscroll-behavior:contain;
}
#panel.city-cinematic-question[hidden]{display:none!important}
#panel.city-cinematic-question .cq-tag{position:absolute;top:calc(7px + env(safe-area-inset-top));left:calc(15px + env(safe-area-inset-left));font:800 10px/1.25 system-ui;color:#f2d89d;letter-spacing:.13em;text-transform:uppercase;text-shadow:0 1px 5px #000;pointer-events:none}
#panel.city-cinematic-question .cq-sheet{width:min(850px,95vw);max-height:76dvh;padding:13px clamp(12px,2vw,24px) max(14px,env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#8796a1 transparent;border-top:1px solid #b69d67;background:linear-gradient(120deg,#0a121adf,#111d29ee);box-shadow:0 -10px 32px #0006;border-radius:11px 11px 0 0}
#panel.city-cinematic-question .cq-kicker{margin:0 0 5px;color:#e9c97d;font:800 10px/1.1 system-ui;text-transform:uppercase;letter-spacing:.16em}
#panel.city-cinematic-question h3{margin:0 0 8px;font:800 clamp(20px,3.1vw,31px)/1.14 Georgia,serif;color:#f8f2e1;text-wrap:balance;letter-spacing:.01em;text-shadow:0 1px 2px #000}
#panel.city-cinematic-question p{margin:0 0 12px;color:#d5e0e8;font:600 clamp(12px,1.85vw,15px)/1.4 system-ui;white-space:pre-line}
#panel.city-cinematic-question .cq-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:8px}
#panel.city-cinematic-question .cq-options button{position:relative;text-align:left;min-width:0;min-height:51px;flex-shrink:0;white-space:normal;padding:10px 12px 10px 44px;line-height:1.25;color:#f1f5f7;background:#273946;border:1px solid #758a98;border-radius:8px;font:700 clamp(13px,1.8vw,15px)/1.25 system-ui;touch-action:manipulation;box-shadow:0 2px 5px #0004}
#panel.city-cinematic-question .cq-options button::before{content:attr(data-choice-index);position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#f2d89d;font:800 12px/1 system-ui;border:1px solid #b69d67;border-radius:6px;width:22px;height:22px;display:grid;place-items:center}
#panel.city-cinematic-question .cq-options button:hover,#panel.city-cinematic-question .cq-options button:focus-visible{background:#354b59;border-color:#f2d89d;outline:2px solid #f2d89d;outline-offset:1px}
#panel.city-cinematic-question .cq-options button:active{background:#8c7749;color:#fff}
#panel.city-cinematic-question .cq-options button[data-panel-close]{background:#192630;color:#c4d2dc}
#panel.city-cinematic-question .cq-hint{margin-top:8px;font:600 10px/1.25 system-ui;color:#aabac5;letter-spacing:.04em}
@media(max-width:620px) and (orientation:portrait){#panel.city-cinematic-question .cq-sheet{width:100%;max-height:72dvh}#panel.city-cinematic-question .cq-options{grid-template-columns:1fr}}
@media(max-height:440px){#panel.city-cinematic-question .cq-sheet{max-height:79dvh;padding-top:10px}#panel.city-cinematic-question .cq-options{gap:5px}#panel.city-cinematic-question h3{margin-bottom:5px;font-size:clamp(19px,3vw,26px)}#panel.city-cinematic-question p{margin-bottom:8px}#panel.city-cinematic-question .cq-options button{min-height:44px;padding-top:8px;padding-bottom:8px}.cq-hint{margin-top:5px!important}}
/* Dialogue and question scenes share the same typography and accent treatment. */
#ksBox,#talkBox{background:linear-gradient(125deg,#0b141de8,#172733f5)!important;border:1px solid #657f91!important;border-top:2px solid #c3aa73!important;border-radius:10px!important;color:#f4efe3!important;box-shadow:0 10px 30px #0008}
#ksBox b,#cityStoryScene .who{color:#f0d18c!important}
#ksBox button,#talkBox button,#cityStoryScene button{min-height:42px;background:#263b47!important;border:1px solid #8a9ca7!important;color:#f7f5ee!important;border-radius:8px!important;font-weight:750!important;touch-action:manipulation}
#cityStoryScene .shot{background:linear-gradient(120deg,#0a121ac0,#111d29dc);border-top:1px solid #b69d67;border-radius:10px 10px 0 0;text-shadow:0 1px 3px #000}
#missionComplete .mission-result-card{width:min(520px,93vw);padding:22px 25px;border:1px solid #c3aa73;border-radius:13px;background:linear-gradient(145deg,#14222f,#0a121cf5);box-shadow:0 18px 52px #000b;text-align:left}
#missionComplete .mission-result-card strong{display:block;color:#f0d18c;font:800 12px/1.25 system-ui!important;letter-spacing:.18em}
#missionComplete .mission-result-card h3{font:800 clamp(24px,5vw,36px)/1.13 Georgia,serif;color:#fff7e7;margin:10px 0}
#missionComplete .mission-result-card p{color:#d3e0e9;font:650 14px/1.45 system-ui;margin:8px 0}
#missionComplete .mission-result-card button{margin-top:12px;min-height:44px;width:100%;background:#e6ca8b;color:#13202c;border:1px solid #e6ca8b;border-radius:8px;font-weight:800}
`;

export function createCityPanels(root,{reset,save,sync,resolveSpeaker,view}={}){
 const style=document.createElement('style');style.id='city-question-ui-style';style.textContent=CSS;document.head.append(style);
 let active=null,token=0,focusIndex=-1;
 const create=(tag,text,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 const closeState=()=>{const previous=active;active=null;focusIndex=-1;token++;root.hidden=true;root.classList.remove('city-cinematic-question');root.removeAttribute('aria-modal');root.removeAttribute('role');root.removeAttribute('aria-labelledby');if(previous)sync?.();return previous};
 const start=(mode,title,text,choices,options={})=>{
  // A background popup may not erase a pending narrative answer. Callbacks
  // can intentionally replace the popup after their choice has committed.
  if(active)return false;
  reset?.();document.body.classList.remove('h7-grooming-view');root.classList.remove('h7-grooming','city-car-grooming','city-normal-panel','city-cinematic-question');root.replaceChildren();root.hidden=false;root.classList.add(mode==='question'?'city-cinematic-question':'city-normal-panel');root.scrollTop=0;root.setAttribute('role','dialog');root.setAttribute('aria-labelledby','cityPanelTitle');
  const id=++token,question=mode==='question',opts=(choices||[]).slice();let content=root,list=root;
  if(question){active={id,options,title,committed:false};focusIndex=-1;root.setAttribute('aria-modal','true');root.append(create('span',options.tag||'MAVERICK CITY · STORY','cq-tag'));content=create('section',undefined,'cq-sheet');content.append(create('div','YOUR CHOICE','cq-kicker'));root.append(content);list=create('div',undefined,'cq-options')}
  const h=create('h3',title);h.id='cityPanelTitle';content.append(h);if(text)content.append(create('p',text));if(question)content.append(list);
  if(!question||options.dismissible||!opts.length)opts.push([options.cancelLabel||'Close',options.onCancel||(()=>{}),true]);
  for(const [index,[label,fn,cancel]] of opts.entries()){
   const b=create('button',label);b.type='button';if(question)b.dataset.choiceIndex=String(index+1).padStart(2,'0');if(cancel)b.dataset.panelClose='true';
   b.onclick=()=>{if(token!==id||root.hidden||question&&active?.committed)return;if(question&&active)active.committed=true;closeState();if(typeof fn==='function')fn();save?.()};list.append(b)
  }
  if(question){content.append(create('div',options.dismissible?'Choose an answer, or close to return.':'Choose an answer to continue. Nothing is selected automatically.','cq-hint'));sync?.()}
  return true
 };
 const buttons=()=>[...root.querySelectorAll('.cq-options button:not([disabled])')];
 function key(e){if(!active)return false;const k=e.key,all=buttons();if(!all.length)return true;
  if(k==='Escape'){if(active.options.dismissible){const cancel=root.querySelector('[data-panel-close]');cancel?.click()}return true}
  if(k==='Tab'||k==='ArrowRight'||k==='ArrowDown'||k==='ArrowLeft'||k==='ArrowUp'){const back=k==='ArrowLeft'||k==='ArrowUp'||k==='Tab'&&e.shiftKey;focusIndex=(focusIndex<0?(back?all.length-1:0):(focusIndex+(back?-1:1)+all.length)%all.length);all[focusIndex]?.focus({preventScroll:false});return true}
  if((k==='Enter'||k===' ')&&focusIndex>=0&&all[focusIndex]===document.activeElement){all[focusIndex].click();return true}return true
 }
 // Outside gameplay code should not silently hide a required question.
 // The renderer itself always clears active before closing.
 if(typeof MutationObserver!=='undefined')new MutationObserver(()=>{if(active&&root.hidden)root.hidden=false}).observe(root,{attributes:true,attributeFilter:['hidden']});
 return {panel:(...args)=>start('panel',...args),question:(...args)=>start('question',...args),state:{get active(){return !!active},get title(){return active?.title||null},get speaker(){return active?resolveSpeaker?.(active.options.speaker):null},key,cancel(){if(active?.options.dismissible)root.querySelector('[data-panel-close]')?.click()},view(dt){if(active)view?.(dt,this.speaker)}}}
}
