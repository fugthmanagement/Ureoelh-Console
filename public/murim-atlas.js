/* World atlas: what exists, and what can be visited today. Positions are schematic. */
(function(root){
 'use strict';
 const PLACES=[
  {id:'starme',name:'Starme',kind:'Largest continent',x:235,y:105,rx:95,ry:70,state:'partly',note:'The mainland of kingdoms, sects and clans.'},
  {id:'peninsula',name:'Southern Peninsula',kind:'Peninsula of Starme',x:215,y:200,rx:20,ry:45,state:'open',note:'Cities and villages. Reached at Absolute Master.'},
  {id:'great',name:'Survivor Island',kind:'Great offshore island',x:130,y:250,rx:34,ry:26,state:'open',note:'Where you begin, with five villages.'},
  {id:'isle1',name:'West Isle',kind:'Small island',x:66,y:232,rx:12,ry:10,state:'open',note:'Face-Eating monsters.'},
  {id:'isle2',name:'South-East Isle',kind:'Small island',x:178,y:292,rx:12,ry:10,state:'open',note:'Face-Eating monsters.'},
  {id:'isle3',name:'Ember Isle',kind:'Small island',x:78,y:298,rx:12,ry:10,state:'charted',note:'Where monsters evolve through heat. Not yet playable.'},
  ...[[50,50],[130,30],[345,40],[345,180],[300,285],[40,140]].map(([x,y],i)=>({id:'c'+(i+2),name:'Unnamed continent '+(i+2),kind:'Continent',x,y,rx:28,ry:20,state:'charted',note:'Awaiting its name, cultures and coastline.'}))
 ];
 const COLOR={open:'#8bd450',partly:'#e8c84a',charted:'#5b6b82'},LABEL={open:'playable',partly:'peninsula playable, interior not yet',charted:'not yet playable'};
 function render(c){
  const cv=document.createElement('canvas');cv.width=390;cv.height=330;cv.style.width='100%';c.append(cv);
  const g=cv.getContext('2d');g.fillStyle='#10283c';g.fillRect(0,0,390,330);g.font='11px system-ui';g.textAlign='center';
  for(const p of PLACES){g.fillStyle=COLOR[p.state];g.beginPath();g.ellipse(p.x,p.y,p.rx,p.ry,0,0,7);g.fill();g.fillStyle='#fff';g.fillText(p.name.replace('Unnamed continent ','Continent '),p.x,p.y+4)}
  for(const p of PLACES){const e=document.createElement('p');e.textContent=p.name+' · '+p.kind+' · '+LABEL[p.state]+'. '+p.note;c.append(e)}
 }
 function local(c,s,{tell,save}){
  const cv=document.createElement('canvas'),g=cv.getContext('2d'),controls=document.createElement('div'),select=document.createElement('select'),search=document.createElement('input'),list=document.createElement('div');let view=s.x>300?'peninsula':'island';
  controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center';select.style.flex='1';search.placeholder='Search a settlement or camp';search.style.width='100%';list.style.cssText='display:flex;gap:5px;flex-wrap:wrap;max-height:190px;overflow:auto;margin-top:5px';
  for(const [value,name] of [['island','Survivor Island'],['peninsula','Southern Peninsula'],['all','Whole playable world']])select.add(new Option(name,value));select.value=view;controls.append(select);
  const clear=document.createElement('button');clear.textContent='Clear route';clear.onclick=()=>{delete s.waypoint;save();paint()};controls.append(clear);c.append(controls,cv,search,list);cv.width=780;cv.height=460;cv.style.cssText='width:100%;background:#18374d;border:1px solid #ffffff44;border-radius:9px;touch-action:manipulation';
  const bounds={island:[-230,215,-205,205],peninsula:[315,610,-12,260],all:[-230,610,-210,260]};const points=()=>{const h=s.civilization||{},base=(root.MurimVillageFlags?.init(s).flags||[]).map(f=>({...f,type:'village'})),sett=[...(h.cities||[]),...(h.villages||[])].map(p=>({...p,type:p.kind})),camps=(s.conquest?.camps||[]).filter(p=>!p.burned).map(p=>({...p,type:'camp'})),res=(root.MurimCivilization?.captives(s)||[]).map(p=>({...p,name:'Rescue '+p.name,type:'rescue'}));return [...base,...sett,...camps,...res]};
  const xy=()=>{const [x0,x1,z0,z1]=bounds[view],k=Math.min((cv.width-18)/(x1-x0),(cv.height-18)/(z1-z0)),ox=(cv.width-(x1-x0)*k)/2,oz=(cv.height-(z1-z0)*k)/2;return {k,x:x=>ox+(x-x0)*k,z:z=>oz+(z-z0)*k,world:(px,pz)=>({x:x0+(px-ox)/k,z:z0+(pz-oz)/k}),has:p=>p.x>=x0&&p.x<=x1&&p.z>=z0&&p.z<=z1}};
  function pin(p){s.waypoint={x:Math.round(p.x),z:Math.round(p.z),name:p.name||'Waypoint'};save();tell((p.name||'Waypoint')+' · '+Math.round(Math.hypot(s.x-p.x,s.z-p.z))+' m');paint()}
  function paint(){const m=xy(),{x,z,k}=m;g.fillStyle='#18374d';g.fillRect(0,0,cv.width,cv.height);
   g.fillStyle='#567954';g.beginPath();g.arc(x(0),z(0),174*k,0,Math.PI*2);g.fill();for(const i of root.MurimLand?.ISLES||[]){g.beginPath();g.arc(x(i.x),z(i.z),i.r*k,0,Math.PI*2);g.fill()}g.fillStyle='#617c50';g.fillRect(x(322),z(-8),276*k,256*k);
   for(let i=0;i<(s.war?.owner||[]).length;i++){const own=s.war.owner[i];if(own<0)continue;const px=-180+(i%18)*20,pz=-180+Math.floor(i/18)*20;if(Math.hypot(px+10,pz+10)>174||!m.has({x:px,z:pz}))continue;g.globalAlpha=.20+.42*(s.war.power[i]||0)/100;g.fillStyle=root.MurimWar?.COLORS[own]||'#b7d995';g.fillRect(x(px),z(pz),20*k-1,20*k-1);g.globalAlpha=1}
   const ps=points().filter(m.has),normal=ps.filter(p=>p.type==='city'||p.type==='village');
   g.strokeStyle='#d5c29155';g.lineWidth=1.3;for(const p of normal){const near=normal.filter(q=>q!==p&&(p.x<300)===(q.x<300)).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];if(near){g.beginPath();g.moveTo(x(p.x),z(p.z));g.lineTo(x(near.x),z(near.z));g.stroke()}}
   for(const p of ps){const px=x(p.x),pz=z(p.z),r=p.type==='city'?6:p.type==='rescue'?7:4;g.fillStyle=p.type==='rescue'?'#ff649a':p.type==='camp'?'#ffad71':p.type==='city'?'#ffe4a1':p.ownerFactionId?'#7debd8':'#ddd4b4';g.strokeStyle='#142725';g.lineWidth=1.5;g.beginPath();g.arc(px,pz,r,0,Math.PI*2);g.fill();g.stroke();if(p.type==='city'||p.type==='rescue'||view!=='all'){g.font=(p.type==='city'?'bold 12':'10')+'px system-ui';g.textAlign='center';g.strokeStyle='#12271f';g.lineWidth=2.8;g.strokeText(p.name,px,pz-8);g.fillStyle='#fff6d6';g.fillText(p.name,px,pz-8)}}
   for(const f of s.npcs.filter(n=>s.followers.includes(n.id)&&root.MurimCore.living(n)&&m.has(n))){g.fillStyle='#6be6ff';g.fillRect(x(f.x)-2,z(f.z)-2,4,4)}
   if(s.waypoint&&m.has(s.waypoint)){g.strokeStyle='#ff8d6e';g.setLineDash([5,4]);g.lineWidth=2;g.beginPath();g.moveTo(x(s.x),z(s.z));g.lineTo(x(s.waypoint.x),z(s.waypoint.z));g.stroke();g.setLineDash([]);g.fillStyle='#ff896e';g.fillRect(x(s.waypoint.x)-3,z(s.waypoint.z)-12,10,8)}
   if(m.has(s)){g.fillStyle='#ffee65';g.strokeStyle='#111';g.lineWidth=2;g.beginPath();g.arc(x(s.x),z(s.z),6,0,Math.PI*2);g.fill();g.stroke()}
   g.fillStyle='#e4f3e2';g.font='bold 12px system-ui';g.textAlign='left';g.fillText('N ↑  ·  '+(view==='all'?'Whole known region':view==='island'?'Survivor Island':'Southern Peninsula'),12,18)
  }
  function refresh(){list.replaceChildren();const q=search.value.trim().toLowerCase(),show=points().filter(p=>q?p.name.toLowerCase().includes(q):xy().has(p)).sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z));for(const p of show){const b=document.createElement('button');b.textContent=(p.type==='rescue'?'Rescue · ':p.type==='city'?'City · ':'')+p.name;b.onclick=()=>{if(!xy().has(p)){view=p.x>300?'peninsula':'island';select.value=view}pin(p);refresh()};list.append(b)}}
  cv.onclick=e=>{const r=cv.getBoundingClientRect(),m=xy(),p=m.world((e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height);const nearest=points().filter(m.has).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];pin(nearest&&Math.hypot(nearest.x-p.x,nearest.z-p.z)<12?nearest:p)};
  select.onchange=()=>{view=select.value;paint();refresh()};search.oninput=refresh;paint();refresh();const timer=setInterval(()=>{if(!cv.isConnected||document.getElementById('panel')?.hidden){clearInterval(timer);return}paint()},750)
 }
 root.MurimAtlas={PLACES,render,local};
})(typeof window!=='undefined'?window:globalThis);
