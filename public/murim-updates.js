/* In-game update notes: reads patch.json (same origin, always fresh) and shows the latest patches in a panel. */
(function(root){
if(typeof document==='undefined')return;
let panel=null;
const el=(t,a={},...k)=>{const e=document.createElement(t);Object.assign(e,a);for(const c of k.flat())if(c!=null)e.append(c.nodeType?c:document.createTextNode(c));return e};
async function load(){const r=await fetch('patch.json',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function render(body){body.replaceChildren(el('p',{textContent:'Loading updates…'}));try{const d=await load();const notes=Array.isArray(d.notes)?d.notes:[];
 body.replaceChildren(el('div',{style:'font-size:13px;opacity:.85',textContent:'Current patch '+d.patch+(d.updated?' · '+new Date(d.updated).toLocaleString():'')}),
  el('ul',{style:'padding-left:18px;font-size:14px'},...notes.slice(0,12).map(n=>el('li',{textContent:n,style:'margin:6px 0'}))),
  notes.length>12?el('div',{style:'font-size:12px;opacity:.7',textContent:'+'+(notes.length-12)+' older notes in patch.json'}):null)}
 catch(e){body.replaceChildren(el('p',{textContent:'Could not load updates ('+e.message+'). Check your connection and try again.'}))}}
function open(){if(panel){panel.remove();panel=null;return}panel=el('div',{className:'panel',id:'updatesPanel',style:'z-index:9;max-height:80vh;overflow:auto'});const body=el('div');
 panel.append(el('h2',{textContent:'Updates',style:'font-size:22px'}),body,el('button',{textContent:'Close',onclick:()=>{panel.remove();panel=null}}));document.body.append(panel);render(body)}
function attach(){if(document.getElementById('updatesBtn'))return;const b=el('button',{id:'updatesBtn',textContent:'What’s new',onclick:open});b.style.cssText='position:fixed;right:12px;top:12px;z-index:4;font-size:12px';document.body.append(b)}
root.MurimUpdates={attach,open};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach);else attach();
})(typeof window==='undefined'?globalThis:window);
