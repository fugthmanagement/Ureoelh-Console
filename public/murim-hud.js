/* Slide a thumb across the action buttons or hotbar to fire each one it touches. */
(function(){const $=id=>document.getElementById(id),box=$('actions');if(!box)return;
const zones=[box,$('hotbar')];let last=null,down=false;
const hit=e=>{const el=document.elementFromPoint(e.clientX,e.clientY),b=el&&el.closest('button[data-act]');return b&&zones.some(z=>z&&z.contains(b))?b:null};
for(const z of zones){if(!z)continue;z.addEventListener('click',e=>{if(e.isTrusted&&e.detail>0){e.stopPropagation();e.preventDefault()}},true);
z.addEventListener('pointerdown',e=>{const b=hit(e);if(!b)return;try{e.target.releasePointerCapture(e.pointerId)}catch{}down=true;last=b;b.click();navigator.vibrate?.(8)});
z.addEventListener('pointermove',e=>{if(!down)return;const b=hit(e);if(b&&b!==last){last=b;b.click();navigator.vibrate?.(8)}})}
const end=()=>{down=false;last=null};addEventListener('pointerup',end);addEventListener('pointercancel',end)})();
