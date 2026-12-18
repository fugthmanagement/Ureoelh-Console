/* Mobile HUD: curved thumb arc on the right, slide across buttons, always-on Interact, vertical power slider. */
(function(){const $=id=>document.getElementById(id),box=$('actions');if(!box)return;
for(const i of [0,1,2]){const s=document.querySelector('[data-act=slot'+i+']');if(s)box.append(s)}
const ring=[['attack',84,62,56],['interact',84,22,60],['slot0',142,6,48],['slot1',142,28,48],['slot2',142,50,48],['parry',142,72,48],['counter',200,0,44],['guard',200,17,44],['aura',200,34,44],['jump',200,51,44],['lock',200,68,44],['dash',200,85,44]];
const place=()=>{for(const [act,r,a,size] of ring){const b=box.querySelector('[data-act='+act+']');if(!b)continue;const rad=a*Math.PI/180;b.style.cssText='left:'+(288-r*Math.cos(rad)-size/2)+'px;top:'+(288-r*Math.sin(rad)-size/2)+'px;width:'+size+'px;height:'+size+'px'}};place();
const zones=[box];let last=null,down=false;
const hit=e=>{const el=document.elementFromPoint(e.clientX,e.clientY),b=el&&el.closest('button[data-act]');return b&&zones.some(z=>z&&z.contains(b))?b:null};
for(const z of zones){if(!z)continue;z.addEventListener('click',e=>{if(e.isTrusted&&e.detail>0){e.stopPropagation();e.preventDefault()}},true);
z.addEventListener('pointerdown',e=>{const b=hit(e);if(!b)return;try{e.target.releasePointerCapture(e.pointerId)}catch{}down=true;last=b;b.click();navigator.vibrate?.(8)});
z.addEventListener('pointermove',e=>{if(!down)return;const b=hit(e);if(b&&b!==last){last=b;b.click();navigator.vibrate?.(8)}})}
const end=()=>{down=false;last=null};addEventListener('pointerup',end);addEventListener('pointercancel',end)})();
