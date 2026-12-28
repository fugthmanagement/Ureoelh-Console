// Ureoelh Dev dashboard: asset library (categorised, searchable, 3D preview), packs, and live Genesis / Cardinal system views.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const $=id=>document.getElementById(id),loader=new GLTFLoader(),PAGE=90;
let data={models:[],packs:[]},shown=[],page=1,sel=null;
const url=f=>new URL('./'+f,location.href).href;
/* ---------- tabs ---------- */
for(const b of document.querySelectorAll('#tabs button'))b.onclick=()=>show(b.dataset.tab);
function show(t){for(const b of document.querySelectorAll('#tabs button'))b.classList.toggle('on',b.dataset.tab===t);for(const s of document.querySelectorAll('main>section'))s.hidden=s.id!==t;location.hash=t}
/* ---------- thumbnails: one shared renderer, one model at a time ---------- */
const thumbR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});thumbR.setSize(200,150);
const light=s=>{s.add(new T.HemisphereLight('#ffffff','#3a4258',2.2));const d=new T.DirectionalLight('#ffffff',2);d.position.set(3,6,4);s.add(d)};
function frame(root,cam,ang=.7){const b=new T.Box3().setFromObject(root),c=b.getCenter(new T.Vector3()),r=Math.max(.001,b.getSize(new T.Vector3()).length()/2),d=r/Math.sin(cam.fov*Math.PI/360)*1.05;cam.near=d/100;cam.far=d*20;cam.updateProjectionMatrix();cam.position.set(c.x+Math.sin(ang)*d*.8,c.y+d*.35,c.z+Math.cos(ang)*d*.8);cam.lookAt(c);return c}
const thumbs=new Map(),queue=[];let busy=false;
async function pump(){if(busy)return;busy=true;while(queue.length){const [m,img]=queue.shift();if(!thumbs.has(m.id)){try{const g=await loader.loadAsync(url(m.file)),s=new T.Scene();light(s);s.add(g.scene);const cam=new T.PerspectiveCamera(35,4/3);frame(g.scene,cam);thumbR.render(s,cam);thumbs.set(m.id,thumbR.domElement.toDataURL('image/png'));g.scene.traverse(o=>{o.geometry?.dispose();for(const mt of [].concat(o.material||[])){for(const k in mt)if(mt[k]?.isTexture)mt[k].dispose();mt.dispose()}})}catch(e){thumbs.set(m.id,'')}}
 if(thumbs.get(m.id))img.innerHTML=`<img alt="" src="${thumbs.get(m.id)}">`;else img.textContent='no preview';await new Promise(r=>setTimeout(r,8))}busy=false}
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);queue.push([e.target._m,e.target]);pump()}},{rootMargin:'300px'});
/* ---------- library ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function fill(id,label,vals){const s=$(id);s.innerHTML=`<option value="">${label}</option>`+vals.map(([v,n])=>`<option value="${esc(v)}">${esc(v)} (${n})</option>`).join('')}
const count=(a,f)=>[...a.reduce((m,x)=>m.set(f(x),(m.get(f(x))||0)+1),new Map())].sort((x,y)=>y[1]-x[1]);
function filter(){const q=$('q').value.toLowerCase().trim().split(/\s+/).filter(Boolean),p=$('pack').value,c=$('cat').value,st=$('style').value,w=$('wired').value;
 shown=data.models.filter(m=>(!p||m.pack===p)&&(!c||m.category===c)&&(!st||m.style===st)&&(!w||(w==='y')===!!m.games?.length)&&q.every(t=>(m.id+' '+m.pack+' '+m.category+' '+m.style+' '+m.tags.join(' ')+' '+(m.games||[]).join(' ')).toLowerCase().includes(t)));page=1;draw()}
function draw(){const g=$('grid');if(page===1)g.replaceChildren();const from=(page-1)*PAGE;for(const m of shown.slice(from,from+PAGE)){const d=document.createElement('div');d.className='card'+(sel===m?' sel':'');d.innerHTML=`<div class="th">…</div><b>${esc(m.id.split('/').pop())}</b><small>${esc(m.pack)}<br>${esc(m.category)}${m.games?.length?` · <span class="w">● ${m.games.length} game${m.games.length>1?'s':''}</span>`:''}</small>`;d.onclick=()=>open(m,d);const th=d.firstChild;th._m=m;if(thumbs.has(m.id)&&thumbs.get(m.id))th.innerHTML=`<img alt="" src="${thumbs.get(m.id)}">`;else io.observe(th);g.append(d)}
 $('more').hidden=from+PAGE>=shown.length;$('count').textContent=`${shown.length} of ${data.models.length} models`}
$('more').onclick=()=>{page++;draw()};for(const id of ['pack','cat','style','wired'])$(id).onchange=filter;$('q').oninput=filter;
/* ---------- detail: orbit preview ---------- */
const vr=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true});let vs,vc,vroot,mixer,vtarget,ang=.7,pitch=.3,dist=1,drag=null;const clock=new T.Clock();
vr.setAnimationLoop(()=>{if(!vroot||$('detail').hidden)return;const dt=clock.getDelta();mixer?.update(dt);if(!drag)ang+=dt*.5;vc.position.set(vtarget.x+Math.sin(ang)*Math.cos(pitch)*dist,vtarget.y+Math.sin(pitch)*dist,vtarget.z+Math.cos(ang)*Math.cos(pitch)*dist);vc.lookAt(vtarget);vr.render(vs,vc)});
$('view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('view').setPointerCapture(e.pointerId)};$('view').onpointermove=e=>{if(!drag)return;ang-=(e.clientX-drag[0])*.01;pitch=Math.max(-1.2,Math.min(1.4,pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY]};$('view').onpointerup=$('view').onpointercancel=()=>drag=null;$('view').onwheel=e=>{e.preventDefault();dist*=e.deltaY>0?1.1:.9};
async function open(m,card){sel=m;document.querySelectorAll('.card.sel').forEach(c=>c.classList.remove('sel'));card?.classList.add('sel');const d=$('detail');d.hidden=false;
 $('dname').textContent=m.id;$('dmeta').innerHTML=[`Pack: <b>${esc(m.pack)}</b>`,`Category: ${esc(m.category)} · Style: ${esc(m.style)} · Format: ${esc(m.format)}${m.tris?' · '+m.tris+' tris':''}`,`File: ${esc(m.file)}`].join('<br>');
 $('dtags').innerHTML=m.tags.map(t=>`<span>${esc(t)}</span>`).join('');$('dgames').textContent=m.games?.length?'Wired to: '+m.games.join(', '):'Not used by any game yet.';$('open').href=url(m.file);$('clips').replaceChildren();
 try{const g=await loader.loadAsync(url(m.file));if(sel!==m)return;if(vroot)vs.remove(vroot);vs=new T.Scene();light(vs);vroot=g.scene;vs.add(vroot);vc=new T.PerspectiveCamera(40,420/320);vtarget=frame(vroot,vc);dist=vc.position.distanceTo(vtarget);pitch=.3;mixer=null;
  if(g.animations.length){mixer=new T.AnimationMixer(vroot);const play=a=>{mixer.stopAllAction();mixer.clipAction(a).play()};play(g.animations[0]);for(const a of g.animations){const b=document.createElement('button');b.textContent=a.name||'clip';b.onclick=()=>play(a);$('clips').append(b)}}}catch(e){$('dname').textContent=m.id+' (could not load)'}}
$('close').onclick=()=>{$('detail').hidden=true;sel=null};
const copy=(t,b)=>navigator.clipboard?.writeText(t).then(()=>{const o=b.textContent;b.textContent='Copied';setTimeout(()=>b.textContent=o,900)});
$('cid').onclick=e=>sel&&copy(sel.id,e.target);$('cpath').onclick=e=>sel&&copy(sel.file,e.target);$('ccode').onclick=e=>sel&&copy(`const gltf = await ModelKit.load('${sel.id}'); // ${sel.pack}`,e.target);
/* ---------- packs ---------- */
function packs(){$('packrows').innerHTML=data.packs.map(p=>`<tr class="pk" data-n="${esc(p.name)}"><td><b>${esc(p.name)}</b></td><td>${data.models.filter(m=>m.packId===p.id).length}</td><td>${esc(p.style)}</td><td>${esc(p.author)}</td><td>${esc(p.license)}</td><td>${esc(p.formats)}</td><td>${p.raw?esc(p.raw):'—'}</td><td>${esc(p.notes||'')}</td></tr>`).join('');
 for(const r of document.querySelectorAll('tr.pk'))r.onclick=()=>{$('pack').value=r.dataset.n;filter();show('library')}}
/* ---------- Genesis + Cardinal live feed (games publish on this channel; see ureoelh-systems.js) ---------- */
const feed={genesis:new Map(),log:[],counts:{}};let bc;try{bc=new BroadcastChannel('ureoelh-systems')}catch{}
bc&&(bc.onmessage=({data:d})=>{if(d.type==='genesis')feed.genesis.set(d.game,{at:Date.now(),actors:d.actors,stats:d.stats});else if(d.type==='cardinal'){feed.log.unshift(d);feed.log.length=Math.min(feed.log.length,300);feed.counts[d.event]=(feed.counts[d.event]||0)+1}else if(d.type==='ping')bc.postMessage({type:'hello'});render()});
const card=(a,b)=>`<div><b>${b}</b>${esc(a)}</div>`;
function render(){const games=[...feed.genesis.entries()],now=Date.now();
 $('gstat').innerHTML=games.length?games.map(([g,v])=>card(g+(now-v.at>5000?' (stale)':''),v.actors.length+' actors')).join('')+card('Alive',games.reduce((s,[,v])=>s+v.actors.filter(a=>a.alive).length,0))+card('Dead',games.reduce((s,[,v])=>s+v.actors.filter(a=>!a.alive).length,0)):card('Waiting for a game running Genesis…','—');
 $('glist').textContent=games.map(([g,v])=>`# ${g}\n`+v.actors.map(a=>`${a.alive?'●':'✕'} ${a.id.padEnd(18)} ${String(a.kind).padEnd(10)} hp ${String(Math.round(a.hp)).padStart(4)}/${Math.round(a.max)}  brain:${a.brain||'-'}  goal:${a.goal||'-'}`).join('\n')).join('\n\n')||'No actors yet. Open a game in another tab.';
 $('cstat').innerHTML=Object.entries(feed.counts).map(([k,v])=>card(k,v)).join('')||card('Waiting for events…','—');$('clog').textContent=feed.log.map(e=>`${new Date(e.t).toLocaleTimeString()}  [${e.game}] ${e.event}  ${JSON.stringify(e.data||{})}`).join('\n')||'No events yet.'}
setInterval(render,1000);bc?.postMessage({type:'ping'});
/* ---------- boot ---------- */
fetch('assets/models/index.json').then(r=>r.json()).then(d=>{data=d;data.models.forEach(m=>m.tags=m.tags||[]);fill('pack','All packs',count(data.models,m=>m.pack));fill('cat','All categories',count(data.models,m=>m.category));fill('style','All styles',count(data.models,m=>m.style));
 $('stat').textContent=`${data.models.length} models · ${data.packs.length} packs · ${data.models.filter(m=>m.games?.length).length} wired to games`;packs();filter();if(location.hash.slice(1))show(location.hash.slice(1))}).catch(e=>{$('count').textContent='Could not load assets/models/index.json: '+e});
