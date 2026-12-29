// GTA-style full screen map: pauses the game, drag to pan, pinch or +/- to zoom, tap to set or remove waypoints.
import {G,PLACES,say,save} from './city3d.js?v=19';
const HALF=166,ICON={prison:'🚓',phone:'📱',clothes:'👕',store:'🏪',dice:'🎲',cards:'🃏',court:'⚖️',home:'🏠',guns:'🔫',hospital:'🏥',chop:'🔧',diner:'🍔'};
const css=document.createElement('style');css.textContent=`#bigmap{position:fixed;inset:0;z-index:60;background:#0b1a26;touch-action:none;font:700 13px system-ui;color:#fff}#bigmap[hidden]{display:none}#bigmap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#bigmap .side{position:absolute;right:0;top:0;bottom:0;width:min(230px,38vw);background:#000b;overflow:auto;padding:8px;touch-action:pan-y}#bigmap .side button{display:block;width:100%;text-align:left;background:transparent;border:0;border-bottom:1px solid #fff2;border-radius:0;padding:10px 6px;color:#fff;font:700 12px system-ui}
#bigmap .side h4{margin:10px 4px 4px;color:#ffc93c;font:900 11px system-ui;letter-spacing:2px}#bigmap .top{position:absolute;left:12px;top:10px;font:italic 900 24px Georgia;text-shadow:2px 2px #000;pointer-events:none}#bigmap .bar{position:absolute;left:10px;bottom:10px;display:flex;gap:8px}#bigmap .bar button{min-width:46px;height:42px;background:#000c;border:1px solid #fff5}`;css.textContent+=`#bigmap.embedded{position:relative;inset:auto;width:100%;height:100%;min-height:0;z-index:auto}#bigmap.embedded .side{width:min(160px,36%);padding:5px}#bigmap.embedded .bar{max-width:60%;flex-wrap:wrap;gap:4px;left:5px;bottom:5px}#bigmap.embedded .bar button{min-width:35px;height:35px;font:700 10px system-ui;padding:3px}#bigmap.embedded .top{font-size:14px;left:6px;top:5px}#bigmap.embedded .side button{font-size:10px;padding:7px 3px}`;document.head.append(css);
const root=document.createElement('div');root.id='bigmap';root.hidden=true;root.innerHTML='<canvas></canvas><div class="top">Maverick City</div><div class="bar"><button data-a="in">＋</button><button data-a="out">－</button><button data-a="me">◎</button><button data-a="clear">Clear waypoints</button><button data-a="close">✕ Resume</button></div><div class="side"></div>';document.body.append(root);
const cv=root.querySelector('canvas'),g=cv.getContext('2d'),side=root.querySelector('.side');
let cx=0,cz=0,zoom=1.6,wasPlaying=false,W=0,H=0,embedded=false;
const me=()=>(G.ride?G.ride.g:G.car?G.car.g:G.hero).position,sx=x=>(x-cx)*zoom+(W-side.offsetWidth)/2,sz=z=>(z-cz)*zoom+H/2;
const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(sx(x),sz(z),w*zoom,d*zoom)};
function text(t,x,y,size=11,col='#fff'){g.font=`800 ${size}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#000c';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)}
function draw(){if(root.hidden||!root.isConnected)return;G.nav?.refresh?.();W=cv.width=Math.max(1,root.clientWidth);H=cv.height=Math.max(1,root.clientHeight);g.fillStyle='#14455f';g.fillRect(0,0,W,H);
 const b=G.bounds||{minX:-HALF,maxX:HALF,minZ:-HALF,maxZ:HALF};rect(b.minX-10,b.minZ-10,b.maxX-b.minX+20,b.maxZ-b.minZ+20,'#bec5a5');rect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ,'#b5b5a0');
 const net=G.traffic?.net?.();if(net?.edges?.length){g.strokeStyle='#3a4651';g.lineWidth=Math.max(3,13*zoom);g.lineCap='square';g.beginPath();for(const [a,b] of net.edges){g.moveTo(sx(a.x),sz(a.z));g.lineTo(sx(b.x),sz(b.z))}g.stroke();g.strokeStyle='#ddd9aa';g.lineWidth=Math.max(1,.6*zoom);g.setLineDash([5,5]);g.stroke();g.setLineDash([])}
 else{for(let x=b.minX+12;x<=b.maxX;x+=44)rect(x-5,b.minZ,10,b.maxZ-b.minZ,'#404b56');for(let z=b.minZ+12;z<=b.maxZ;z+=44)rect(b.minX,z-5,b.maxX-b.minX,10,'#404b56')}
 for(const bld of G.buildings||[])rect(bld.x-bld.w/2,bld.z-bld.d/2,bld.w,bld.d,'#757e80');
 if(G.zone){g.fillStyle='#f44a4240';g.strokeStyle='#f44a42';g.lineWidth=2;g.beginPath();g.arc(sx(G.zone.x),sz(G.zone.z),G.zone.r*zoom,0,7);g.fill();g.stroke()}
 for(const [n,x,z] of G.districtLabels||[])text(n,sx(x),sz(z),Math.max(12,9*zoom),'#ffe9a8');
 const path=G.nav?.path||[];if(path.length){g.strokeStyle='#c04bff';g.lineWidth=5;g.lineJoin='round';g.beginPath();path.forEach(([x,z],i)=>i?g.lineTo(sx(x),sz(z)):g.moveTo(sx(x),sz(z)));g.stroke()}
 for(const [k,p] of Object.entries(PLACES)){const x=sx(p.door.x),y=sz(p.door.z);g.fillStyle='#000b';g.beginPath();g.arc(x,y,13,0,7);g.fill();g.strokeStyle=p.c;g.lineWidth=3;g.stroke();text(ICON[k]||'•',x,y,14);if(zoom>1.4)text(p.name,x,y+22,10)}
 for(const m of [...(G.blips||[]),...(G.side?.blips()||[])]){g.fillStyle=m.c;g.fillRect(sx(m.x)-6,sz(m.z)-6,12,12);if(m.t)text(m.t,sx(m.x),sz(m.z)-14,10)}
 const t=G.objective;const goal=t?.at&&PLACES[t.at]?PLACES[t.at].door:t?.x!==undefined?t:null;if(goal)text('★',sx(goal.x),sz(goal.z),30,'#ffd23b');
 (G.nav?.list||[]).forEach((w,i)=>{text('📍',sx(w.x),sz(w.z)-8,22);text(String(i+1),sx(w.x),sz(w.z)+8,11)});
 const p=me(),a=G.hero.rotation.y;g.save();g.translate(sx(p.x),sz(p.z));g.rotate(-a+Math.PI);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-13);g.lineTo(9,10);g.lineTo(0,5);g.lineTo(-9,10);g.closePath();g.fill();g.stroke();g.restore()}
function list(){side.replaceChildren();const head=t=>{const h=document.createElement('h4');h.textContent=t;side.append(h)},add=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;side.append(b)},look=(x,z)=>{cx=x;cz=z;zoom=Math.max(zoom,2.2);draw()};
 const t=G.objective;head('MISSION');add('★ '+(t?.text||'Free roam'),()=>{const p=t?.at?PLACES[t.at]?.door:t;if(p?.x!==undefined)look(p.x,p.z)});
 if((G.nav?.list||[]).length){head('WAYPOINTS');G.nav.list.forEach((w,i)=>add(`📍 ${i+1} · ${Math.round(Math.hypot(w.x-me().x,w.z-me().z))}m (tap to remove)`,()=>{G.nav.list.splice(i,1);G.s.way=G.nav.list[0]||null;save();list();draw()}))}
 head('PLACES');for(const [k,p] of Object.entries(PLACES))if(k!=='prison')add(`${ICON[k]||'•'} ${p.name}`,()=>{look(p.door.x,p.door.z);G.nav.set(p.door.x,p.door.z,p.name);list();draw()})}
export function openMap(){if(G.cine)return;if(G.openPause)return G.openPause('map');wasPlaying=G.playing;G.playing=false;root.hidden=false;center()}
function center(){const p=me();cx=p.x<500?p.x:0;cz=p.x<500?p.z:0;zoom=Math.max(.55,Math.min(1.6,root.clientWidth/300));list();draw()}
G.mountMap=host=>{embedded=true;root.classList.add('embedded');host.append(root);root.hidden=false;root.querySelector('[data-a=close]').textContent='Resume';center();requestAnimationFrame(draw)};
G.unmountMap=()=>{if(embedded){root.hidden=true;document.body.append(root);root.classList.remove('embedded');embedded=false}};
function close(){if(embedded)return G.closePause?.();root.hidden=true;G.playing=wasPlaying;save()}
root.querySelector('.bar').onclick=e=>{const a=e.target.dataset.a;if(a==='in')zoom=Math.min(6,zoom*1.35);else if(a==='out')zoom=Math.max(.8,zoom/1.35);else if(a==='me'){cx=me().x;cz=me().z}else if(a==='clear'){G.nav.clear();list()}else if(a==='close')return close();draw()};
const pts=new Map();let moved=0,gap=0;
cv.onpointerdown=e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId);if(pts.size===1)moved=0;else{const [a,b]=[...pts.values()];gap=Math.hypot(a.x-b.x,a.y-b.y);moved=99}};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(pts.size>1){const [a,b]=[...pts.values()],n=Math.hypot(a.x-b.x,a.y-b.y);zoom=Math.max(.8,Math.min(6,zoom*n/(gap||n)));gap=n}else{cx-=dx/zoom;cz-=dy/zoom}draw()};
cv.onpointerup=cv.onpointercancel=e=>{const was=pts.size;pts.delete(e.pointerId);if(was===1&&moved<10){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left-(W-side.offsetWidth)/2)/zoom+cx,z=(e.clientY-r.top-H/2)/zoom+cz;G.nav.set(x,z,'Waypoint');G.upgrade?.sfx('cash');list();draw();setTimeout(draw,120)}};
document.getElementById('radar').onclick=()=>{if(G.playing)openMap()};

addEventListener('resize',draw);addEventListener('keydown',e=>{if(e.key==='m'&&G.playing)openMap();else if(!embedded&&(e.key==='Escape'||e.key==='m')&&!root.hidden)close()});
setTimeout(()=>{document.getElementById('radar').style.pointerEvents='auto'},0);
G.openMap=openMap;
