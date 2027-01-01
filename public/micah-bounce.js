import * as T from './vendor/three.module.js';

const $=id=>document.getElementById(id),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),shapes=[['●','Circle','circle'],['■','Square','square'],['▲','Triangle','triangle'],['★','Star','star'],['♥','Heart','heart'],['◆','Diamond','diamond'],['⬭','Oval','oval'],['▬','Rectangle','rectangle']];
const letters=alphabet.map(v=>({kind:'abc',sign:v,word:v,clip:'letter-'+v.toLowerCase()+'.mp3'}));
const numbers=Array.from({length:100},(_,i)=>({kind:'count',sign:String(i+1),word:String(i+1),clip:'number-'+(i+1)+'.mp3'}));
const shapeTags=shapes.map(([sign,word,file])=>({kind:'shapes',sign,word,clip:'word-'+file+'.mp3'}));
const mixed=[];for(let i=0;i<100;i++){if(i<letters.length)mixed.push(letters[i]);mixed.push(numbers[i]);if(i<shapeTags.length)mixed.push(shapeTags[i])}
const decks={abc:letters,count:numbers,shapes:shapeTags,mixed},palette=['#ffb96f','#b4dfff','#f6a8c8','#b4df9b','#cbb9ff','#ffe48b','#a8e1d5','#e8b199'];
const PAGE=8,BOUND=16,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let opts={sound:true,calm:false};try{opts={...opts,...JSON.parse(localStorage.getItem('micah-bounce-prefs-v1')||'{}')}}catch{}
let parentPrefs={volume:35,voice:true,sound:true};try{parentPrefs={...parentPrefs,...JSON.parse(localStorage.getItem('ureoelh-kids-settings')||'{}')}}catch{}
const parentVolume=clamp(Number.isFinite(+parentPrefs.volume)?+parentPrefs.volume/100:.35,0,1);
const parentSpeech=parentPrefs.voice!==false&&parentVolume>0,parentEffects=parentPrefs.sound!==false&&parentVolume>0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced)opts.calm=true;
let mode='abc',page=0,tags=[],last=null,lastClip=null,soundPlayed=0,scene,camera,renderer,world,player,playerVisual,playerShadow,actors=[],fallback=false,raf=0,prev=0,target=null,motion=new Set(),pointerStart=null,clock=0;
const voice=new Audio();voice.preload='auto';voice.volume=Math.min(.42,parentVolume*1.2);let ac=null;
function persist(){try{localStorage.setItem('micah-bounce-prefs-v1',JSON.stringify(opts))}catch{}}
function buttons(){const available=parentSpeech||parentEffects,on=available&&opts.sound;$('sound').textContent=on?'🔊':'🔇';$('sound').disabled=!available;$('sound').setAttribute('aria-label',!available?'Sound disabled by parent settings':on?'Sound on':'Sound off');$('sound').setAttribute('aria-pressed',String(on));$('calm').setAttribute('aria-pressed',String(opts.calm));}
buttons();$('sound').onclick=()=>{opts.sound=!opts.sound;if(!opts.sound)voice.pause();persist();buttons()};$('calm').onclick=()=>{opts.calm=!opts.calm;persist();buttons()};
function boing(){if(!opts.sound||!parentEffects)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});const now=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(185,now);o.frequency.exponentialRampToValueAtTime(82,now+.12);g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(Math.max(.0001,.032*parentVolume),now+.016);g.gain.exponentialRampToValueAtTime(.0001,now+.15);o.connect(g).connect(ac.destination);o.start();o.stop(now+.16)}catch{}}
function pronounce(tag){if(!tag)return;lastClip='kid-audio/'+tag.clip;if(!opts.sound||!parentSpeech)return;voice.pause();voice.src=lastClip;voice.currentTime=0;voice.play().then(()=>{soundPlayed++}).catch(()=>{});}
voice.addEventListener('error',()=>{/* Missing optional speech is silent; never request external services. */});
function greet(tag,actor=null){last=tag;$('heardSign').textContent=tag.sign;$('heardWord').textContent=tag.kind==='abc'?'Letter '+tag.word:tag.kind==='count'?'Number '+tag.word:tag.word;$('heard').hidden=false;if(actor){actor.jump=.38;actor.shyUntil=clock+1.1;actor.target=null}boing();pronounce(tag)}
$('repeat').onclick=()=>pronounce(last);
function pageCount(){return Math.ceil(decks[mode].length/PAGE)}
function showPage(){const all=decks[mode];page=(page+pageCount())%pageCount();tags=all.slice(page*PAGE,(page+1)*PAGE);$('pageLabel').textContent=mode==='abc'?'Letters '+tags[0].sign+' – '+tags.at(-1).sign:mode==='count'?'Numbers '+tags[0].sign+' – '+tags.at(-1).sign:mode==='shapes'?'Shape friends':'Mixed friends · '+(page+1)+' / '+pageCount();$('prev').disabled=pageCount()<2;$('next').disabled=pageCount()<2;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));if(fallback)fallbackDraw();else if(world)spawn();}
function chooseMode(k){if(!decks[k])return;mode=k;page=0;last=null;$('heard').hidden=true;voice.pause();showPage()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>chooseMode(b.dataset.mode));$('prev').onclick=()=>{page--;showPage()};$('next').onclick=()=>{page++;showPage()};
const rng=(()=>{let seed=16573;return()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296})();
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const sphere=new T.SphereGeometry(1,22,14),detailSphere=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(1,1,1),cone=new T.ConeGeometry(1,1,14),cylinder=new T.CylinderGeometry(1,1,1,14),disc=new T.CircleGeometry(1,24),smileGeo=new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-.16,0,0),V(0,-.13,.03),V(.16,0,0)),10,.027,5,false);
const mats=new Map(),material=c=>{if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)};
const add=(g,geo,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(geo,typeof c==='string'?material(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
function worldDecor(){
 const ground=add(world,new T.PlaneGeometry(80,80),'#b8df92',0,-.035,0,1,1,1);ground.rotation.x=-Math.PI/2;
 const playMat=material('#d5edac');const rug=add(world,new T.CircleGeometry(11,64),playMat,0,-.018,0,1,1,1);rug.rotation.x=-Math.PI/2;rug.scale.set(1.07,1,1);
 // Soft play paths with pastel stepping stones, not city streets.
 const path=add(world,cube,'#f0dfb6',0,-.012,-.4,2.25,.025,26);path.rotation.y=.07;
 for(let i=0;i<10;i++){const s=add(world,detailSphere,['#f0bb8e','#e9d8a5','#f5cae2','#a7d9e0'][i%4],(i-4.5)*2.3,.025,-8,1.00,.065,.58);s.rotation.y=i*.52}
 const dummy=new T.Object3D();
 function batch(geo,col,items){if(!items.length)return;const mesh=new T.InstancedMesh(geo,material(col),items.length);for(let i=0;i<items.length;i++){const [x,y,z,sx,sy,sz,ry=0]=items[i];dummy.position.set(x,y,z);dummy.rotation.set(0,ry,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();world.add(mesh)}
 const trunks=[],crowns=[],buds=[],stems=[],flowers=[[],[],[],[]],hills=[];
 for(let i=0;i<16;i++){const a=i*Math.PI/8,r=18.5+rng()*2,x=Math.cos(a)*r,z=Math.sin(a)*r,h=2.1+rng()*1.7;trunks.push([x,h*.45,z,.24,h*.90,.24]);crowns.push([x,h,z,1.1+rng()*.4,1.1,1.0]);buds.push([x+.7,h-.2,z+.4,.64,.68,.68]);}
 for(let i=0;i<68;i++){const a=rng()*6.283,r=10+rng()*6.2,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.16+rng()*.23;stems.push([x,h*.5,z,.035,h,.035]);flowers[i%4].push([x,h+.07,z,.14,.10,.14]);buds.push([x,h+.15,z,.06,.06,.06])}
 for(let i=0;i<13;i++){const a=i*2.4,r=26+rng()*7;hills.push([Math.cos(a)*r,0,Math.sin(a)*r,4+rng()*3,2+rng()*2,4+rng()*4]);}
 batch(cylinder,'#a98763',trunks);batch(sphere,'#7ec58b',crowns);batch(detailSphere,'#a7d796',buds);batch(cylinder,'#78a85e',stems);for(let i=0;i<4;i++)batch(detailSphere,['#ffc0d4','#ffe377','#b4d8ff','#e4adff'][i],flowers[i]);batch(sphere,'#a6d7a5',hills);
 // Original rainbow gateway, over the far flowerbed.
 const rows=['#f2a8b8','#ffd09b','#fff19c','#b8e4a6','#afd9ee','#c8bbf1'];for(let i=0;i<rows.length;i++)add(world,new T.TorusGeometry(2.5-i*.20,.12,7,30,Math.PI),rows[i],0,.55,-14,1,1,1);
 for(const x of [-2.4,2.4])for(let i=0;i<3;i++)add(world,detailSphere,'#fffdf1',x+i*.22,.54+i%2*.12,-14, .49,.3,.38);
 // Low toy blocks and round garden cushions, tucked at the edge.
 for(let i=0;i<6;i++){const a=i*1.05+.37,x=Math.cos(a)*14,z=Math.sin(a)*14;const m=add(world,detailSphere,['#eeb2cd','#f5cf83','#b1cdf3'][i%3],x,.3,z,.8,.34,.8);m.rotation.y=i;}
}
let blobMaterial=null;function shadow(g,scale=.84){if(!blobMaterial){const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),r=c.createRadialGradient(32,32,5,32,32,32);r.addColorStop(0,'rgba(45,87,52,.35)');r.addColorStop(.7,'rgba(45,87,52,.12)');r.addColorStop(1,'rgba(45,87,52,0)');c.fillStyle=r;c.fillRect(0,0,64,64);blobMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false})}const s=add(g,new T.PlaneGeometry(2,2),blobMaterial,0,.018,0,scale,scale,1);s.rotation.x=-Math.PI/2;return s}
function friendArt(g,col,index,small=false){const body=new T.Group();g.add(body);const size=small?.78:1;body.scale.setScalar(size);
 add(body,sphere,col,0,.77,0,.72,.68,.64);
 add(body,detailSphere,'#fff4da',0,.64,.53,.42,.33,.15);
 for(const sign of [-1,1]){add(body,detailSphere,col,sign*.32,.17,.12,.27,.17,.32);
  add(body,detailSphere,'#fffdf2',sign*.22,.98,.55,.145,.17,.115);
  add(body,detailSphere,'#2e443e',sign*.22,.99,.644,.074,.085,.046);
  add(body,detailSphere,'#ffffff',sign*.22-.022,1.028,.683,.025,.026,.01);
  add(body,detailSphere,'#f4a0ac',sign*.39,.80,.51,.115,.07,.08);
  if(index%3===0){const ear=add(body,sphere,col,sign*.33,1.40,0,.16,.40,.18);ear.rotation.z=sign*-.18;const pink=add(body,detailSphere,'#f9d2c5',sign*.33,1.45,.105,.08,.26,.08);pink.rotation.z=sign*-.18}
  else if(index%3===1){add(body,sphere,col,sign*.45,1.25,0,.23,.24,.25);add(body,detailSphere,'#f8d5bb',sign*.47,1.27,.17,.13,.14,.09)}
  else{add(body,detailSphere,'#e9eec4',sign*.35,1.38,-.02,.16,.15,.16)}
 }
 add(body,smileGeo,'#38524a',0,.81,.625,1,1,1);
 return body
}
function labelTexture(tag,color){const cv=document.createElement('canvas');cv.width=256;cv.height=192;const g=cv.getContext('2d');g.clearRect(0,0,256,192);g.fillStyle='#fffdf0';g.strokeStyle=color;g.lineWidth=12;g.beginPath();g.roundRect(12,12,232,152,45);g.fill();g.stroke();g.fillStyle=color;g.beginPath();g.moveTo(112,158);g.lineTo(128,184);g.lineTo(144,158);g.closePath();g.fill();g.fillStyle='#254a45';g.textAlign='center';g.textBaseline='middle';g.font='900 '+(tag.sign.length>2?93:tag.sign.length>1?115:140)+'px system-ui,Arial,sans-serif';g.fillText(tag.sign,128,94);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex}
function spawn(){for(const a of actors){a.root.removeFromParent();a.label.material.map.dispose();a.label.material.dispose();a.shadow.geometry.dispose()}actors=[];
 // Broad initial staging grid keeps all labels clear and makes shy friends
 // easy to reach. They wander independently after a short idle.
 const slots=[[-5,-3.7],[-2,-4.2],[1.8,-4.6],[5.1,-3.4],[-5.3,1.2],[-1.9,.8],[1.8,.7],[5.1,1.3]];
 for(let i=0;i<tags.length;i++){const tag=tags[i],color=palette[i%palette.length],r=new T.Group();r.name='bounce-friend-'+tag.kind+'-'+tag.sign;r.position.set(slots[i][0]+player.position.x,0,slots[i][1]+player.position.z-2);r.position.x=clamp(r.position.x,-BOUND,BOUND);r.position.z=clamp(r.position.z,-BOUND,BOUND);world.add(r);const shade=shadow(r),body=friendArt(r,color,i),label=new T.Sprite(new T.SpriteMaterial({map:labelTexture(tag,color),transparent:true,depthTest:false,depthWrite:false}));label.scale.set(tag.kind==='count'&&tag.sign.length>2?2.12:1.86,1.39,1);label.position.y=2.16;label.renderOrder=90;r.add(label);
  const a={root:r,body,label,shadow:shade,tag,i,phase:rng()*6.28,shy:i%3===2,shyUntil:0,fleeEvents:0,jump:0,target:null,wait:2+rng()*2,velocity:V()};label.userData.friend=a;body.userData.friend=a;actors.push(a)}
}
function fallbackDraw(){const wrap=document.createElement('div');wrap.className='fallback-friends';for(let i=0;i<tags.length;i++){const t=tags[i],b=document.createElement('button');b.style.setProperty('--tag-color',palette[i]);b.setAttribute('aria-label',t.kind==='abc'?'Letter '+t.word:t.kind==='count'?'Number '+t.word:t.word);b.textContent=t.sign;const cap=document.createElement('small');cap.textContent=t.kind==='abc'?'Letter':t.kind==='count'?'Number':t.word;b.append(cap);b.onclick=()=>greet(t);wrap.append(b)}$('garden').replaceChildren(wrap)}
function enableFallback(){fallback=true;document.body.classList.add('fallback');$('loading').hidden=true;showPage();}
const ray=new T.Raycaster(),coords=new T.Vector2(),floor=new T.Plane(V(0,1,0),0);
function worldTap(event){if(!renderer||!camera)return;const r=renderer.domElement.getBoundingClientRect();coords.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);ray.setFromCamera(coords,camera);
 const labelHit=ray.intersectObjects(actors.map(a=>a.label),false)[0];if(labelHit){greet(labelHit.object.userData.friend.tag,labelHit.object.userData.friend);return}
 const bodyHit=ray.intersectObjects(actors.map(a=>a.body),true)[0];if(bodyHit){let o=bodyHit.object;while(o&&!o.userData.friend)o=o.parent;if(o){greet(o.userData.friend.tag,o.userData.friend);return}}
 const hit=ray.ray.intersectPlane(floor,V());if(hit){target=V(clamp(hit.x,-BOUND,BOUND),0,clamp(hit.z,-BOUND,BOUND));$('hint').style.opacity='.0'}
}
function init(){
 try{if(new URLSearchParams(location.search).has('fallback'))throw Error('Fallback requested');renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});}catch{enableFallback();return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor('#c5eced');$('garden').append(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color('#c9eaf3');scene.fog=new T.FogExp2('#c9eaf3',.013);scene.add(new T.HemisphereLight('#fffaf0','#afcba7',1.80));const sun=new T.DirectionalLight('#fff1d4',1.38);sun.position.set(-7,16,9);scene.add(sun);world=new T.Group();scene.add(world);worldDecor();
 player=new T.Group();player.name='Little explorer';player.position.set(0,0,3.1);world.add(player);playerShadow=shadow(player,.72);playerVisual=friendArt(player,'#f7d36b',1,true);
 const star=new T.Mesh(new T.SphereGeometry(.16,8,6),material('#ffbf43'));star.position.set(0,.60,-.53);playerVisual.add(star);
 camera=new T.PerspectiveCamera(50,1,.1,100);camera.position.set(0,10,14);resize();showPage();$('loading').hidden=true;
 renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,id:e.pointerId};renderer.domElement.setPointerCapture?.(e.pointerId)});
 renderer.domElement.addEventListener('pointerup',e=>{if(pointerStart&&pointerStart.id===e.pointerId&&Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)<24)worldTap(e);pointerStart=null});
 renderer.domElement.addEventListener('pointercancel',()=>pointerStart=null);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);renderer.domElement.remove();enableFallback()},{once:true});
 window.addEventListener('resize',resize);window.addEventListener('orientationchange',resize);raf=requestAnimationFrame(frame)
}
function resize(){if(!renderer||!camera)return;const w=$('garden').clientWidth,h=$('garden').clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.fov=w<h?60:51;camera.updateProjectionMatrix()}
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},keys={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
function setMove(dir,on){if(on){motion.add(dir);target=null}else motion.delete(dir);document.querySelector('[data-dir="'+dir+'"]')?.classList.toggle('pressed',on)}
for(const b of document.querySelectorAll('[data-dir]')){const d=b.dataset.dir;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);setMove(d,true)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>setMove(d,false))}
window.addEventListener('keydown',e=>{if(keys[e.key]){e.preventDefault();setMove(keys[e.key],true)}});window.addEventListener('keyup',e=>{if(keys[e.key])setMove(keys[e.key],false)});window.addEventListener('blur',()=>{motion.clear();document.querySelectorAll('.move .pressed').forEach(b=>b.classList.remove('pressed'))});
function frame(ms){if(fallback)return;const dt=Math.min(.05,(ms-prev||16)/1000);prev=ms;clock+=dt;const step=V();for(const k of motion){const [x,z]=directions[k];step.x+=x;step.z+=z}
 if(step.lengthSq()>0)step.normalize();else if(target){step.copy(target).sub(player.position);step.y=0;if(step.length()<.12){target=null;step.set(0,0,0)}else step.normalize()}
 const moving=step.lengthSq()>.01;player.position.addScaledVector(step,dt*(opts.calm?1.8:2.65));player.position.x=clamp(player.position.x,-BOUND,BOUND);player.position.z=clamp(player.position.z,-BOUND,BOUND);
 playerVisual.position.y=moving&&!opts.calm?Math.abs(Math.sin(clock*9))*.12:0;
 const portrait=camera.aspect<.88,desired=V(player.position.x,portrait?19:10.7,player.position.z+(portrait?26:13.1));camera.position.lerp(desired,1-Math.exp(-dt*(opts.calm?2.6:4.4)));camera.lookAt(player.position.x,portrait?1.0:1.85,player.position.z-2.4);const angleFor=r=>Math.atan2(camera.position.x-r.position.x,camera.position.z-r.position.z);playerVisual.rotation.y=angleFor(player);
 for(const a of actors){const r=a.root,delta=r.position.clone().sub(player.position);delta.y=0;const near=delta.length()<2.65;
  if(!opts.calm&&a.shy&&near&&clock>a.shyUntil){delta.normalize();a.target=r.position.clone().addScaledVector(delta,2.4);a.target.x=clamp(a.target.x,-BOUND,BOUND);a.target.z=clamp(a.target.z,-BOUND,BOUND);a.shyUntil=clock+2.6;a.fleeEvents++}
  a.wait-=dt;if(!a.target&&a.wait<=0){const turn=rng()*6.28,dist=1.6+rng()*2.1;a.target=V(clamp(r.position.x+Math.cos(turn)*dist,-BOUND,BOUND),0,clamp(r.position.z+Math.sin(turn)*dist,-BOUND,BOUND));a.wait=2+rng()*4}
  const wants=V();if(a.target){wants.copy(a.target).sub(r.position);wants.y=0;if(wants.length()<.22){a.target=null;wants.set(0,0,0)}else wants.normalize()}
  for(const b of actors){if(a===b)continue;const dx=r.position.x-b.root.position.x,dz=r.position.z-b.root.position.z,d2=dx*dx+dz*dz;if(d2<1.65&&d2>.001){wants.x+=dx*.28;wants.z+=dz*.28}}
  if(wants.lengthSq()>1)wants.normalize();a.velocity.lerp(wants,1-Math.exp(-dt*3));r.position.addScaledVector(a.velocity,dt*(opts.calm ? .28 : a.shy&&near ? .85 : .52));r.position.x=clamp(r.position.x,-BOUND,BOUND);r.position.z=clamp(r.position.z,-BOUND,BOUND);
  a.jump=Math.max(0,a.jump-dt*.70);const bounce=opts.calm ? .025*Math.sin(clock*2+a.phase):Math.abs(Math.sin(clock*(a.velocity.length()>.18?4.5:2.8)+a.phase))*.15;const extra=opts.calm?a.jump*.18:a.jump*.50;a.body.position.y=bounce+extra;a.body.rotation.y=angleFor(r);const stretch=opts.calm?0:Math.sin(clock*5+a.phase)*.025;a.body.scale.set(1+stretch,1-stretch,1+stretch);a.label.position.y=2.19+bounce+extra*.30;
  a.shadow.scale.setScalar(1-Math.min(.12,bounce*.45));}
 renderer.render(scene,camera);raf=requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)voice.pause()});window.addEventListener('pagehide',()=>voice.pause());
if(new URLSearchParams(location.search).has('debug'))window.__micahBounce={state:()=>({mode,page,pages:pageCount(),tags:tags.map(t=>t.sign),fallback,player:player?.position.toArray(),labels:actors.map(a=>({sign:a.tag.sign,billboard:a.label.isSprite,depthTest:a.label.material.depthTest,shy:a.shy,fled:a.fleeEvents})),last:last?.sign,lastClip,soundPlayed,calm:opts.calm,sound:opts.sound,parentSpeech,parentEffects,voiceVolume:voice.volume}),screenFor:sign=>{const a=actors.find(x=>x.tag.sign===String(sign));if(!a||!camera)return null;const q=a.label.getWorldPosition(V()).project(camera),r=renderer.domElement.getBoundingClientRect();return{x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}},get renderer(){return renderer}};
init();
if('serviceWorker' in navigator&&!new URLSearchParams(location.search).has('debug'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
