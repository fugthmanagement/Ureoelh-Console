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
 root.MurimAtlas={PLACES,render};
})(typeof window!=='undefined'?window:globalThis);
