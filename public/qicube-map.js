// Flat map of the whole island: live positions, who controls what, and faction information.
const hyp=Math.hypot,X0=-60,X1=335,Z0=-125,Z1=125,COL={you:'#b06cff',sect:'#ffd34d',village:'#4fd08a',bandit:'#ff9a3c',mainland:'#ff4b5c'};
export function init(Q,W){
 const {hero,folk}=Q,S=()=>W.S,kind=s=>s.side==='mainland'?'mainland':s.side==='bandit'?'bandit':s.sect?'sect':'village',NAME={you:'You',sect:'Ancient sects',village:'Villages',bandit:'Bandits',mainland:'Mainland powers'};
 const wrap=document.createElement('div');wrap.style.cssText='position:fixed;inset:0;z-index:35;background:#05080fee;display:none;padding:8px;color:#fff;font:12px system-ui;overflow:auto';const bar=document.createElement('div'),cv=document.createElement('canvas'),info=document.createElement('div');cv.width=(X1-X0)*3;cv.height=(Z1-Z0)*3;cv.style.cssText='width:100%;max-height:66vh;object-fit:contain;display:block;margin:auto';info.style.cssText='white-space:pre-line;padding:6px';
 const close=document.createElement('button');close.textContent='✕ Close map';close.style.cssText='min-height:40px';close.onclick=()=>wrap.style.display='none';bar.append(close);wrap.append(bar,cv,info);document.body.append(wrap);
 const open=document.createElement('button');open.textContent='🧭 Map';open.style.cssText='position:fixed;left:240px;bottom:26px;z-index:4;min-height:46px';open.hidden=true;document.body.append(open);open.onclick=()=>{wrap.style.display='block';sel=null;draw()};
 const px=x=>(x-X0)*3,pz=z=>(z-Z0)*3;let sel=null;
 const seats=()=>{const st=S(),people=id=>W.membersOf(id),out=Object.entries(st.sites).filter(([,s])=>s.status==='active').map(([id,s])=>({x:s.x,z:s.z,name:s.name,who:kind(s),list:people(id),s}));
  const mine=st.recs.filter(r=>r.side==='player'&&W.live(r));out.push({x:-3,z:13,name:'Ash Village (your seat)',who:'you',list:[...mine.filter(r=>!r.branch),...folk]});(Q.state.lore?.branches||[]).forEach((b,i)=>out.push({x:b.x,z:b.z,name:`Your branch ${i+1}`,who:'you',list:mine.filter(r=>r.branch===b.id)}));
  for(const o of out)o.power=Math.round(o.list.reduce((t,r)=>t+Q.power(r.rank)**2*100,0)+(o.who==='you'?(Q.undead||[]).length*200:0));return out}
 function draw(){const c=cv.getContext('2d'),all=seats(),total={};c.fillStyle='#0b1b33';c.fillRect(0,0,cv.width,cv.height);
  /* heat: each patch belongs to whoever presses hardest on it */
  for(let x=X0;x<X1;x+=5)for(let z=Z0;z<Z1;z+=5){const f={};for(const o of all){const d=hyp(o.x-x,o.z-z);if(d<80)f[o.who]=(f[o.who]||0)+Math.sqrt(o.power+200)/(8+d)}const [best]=Object.entries(f).sort((a,b)=>b[1]-a[1]);
   c.fillStyle='#1d3324';c.fillRect(px(x),pz(z),15,15);if(best&&best[1]>.5){c.globalAlpha=Math.min(.55,best[1]*.14);c.fillStyle=COL[best[0]];c.fillRect(px(x),pz(z),15,15);c.globalAlpha=1;total[best[0]]=(total[best[0]]||0)+1}}
  c.strokeStyle='#c8b48a';c.lineWidth=6;c.beginPath();for(let x=50;x<=330;x+=4)c[x===50?'moveTo':'lineTo'](px(x),pz(x<125?Q.roadZ(x):0));c.stroke();
  for(const o of all){const R=o.s?W.faction?.radius(o.s):26;if(!R)continue;c.strokeStyle=COL[o.who];c.lineWidth=2;c.setLineDash([7,5]);c.beginPath();c.arc(px(o.x),pz(o.z),R*3,0,7);c.stroke();c.setLineDash([])}
  c.fillStyle='#fff';for(const r of S().recs)if(W.live(r)&&!r.away){c.fillStyle=COL[r.side==='player'?'you':r.side==='mainland'?'mainland':r.side==='bandit'?'bandit':r.clan&&S().sites[r.site]?.sect?'sect':'village'];c.fillRect(px(r.x)-2,pz(r.z)-2,4,4)}
  c.fillStyle=COL.you;for(const u of Q.undead||[])if(!u.dom)c.fillRect(px(u.pos.x)-3,pz(u.pos.z)-3,6,6);
  c.font='bold 13px system-ui';c.textAlign='center';for(const o of all){const X=px(o.x),Y=pz(o.z);c.fillStyle=COL[o.who];c.strokeStyle=o.s?.alert>1?'#fff':'#000';c.lineWidth=3;c.beginPath();c.arc(X,Y,o.s?.sect?13:9,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.fillText((o.s?.alert>1?'⚔ ':'')+o.name,X,Y-16)}
  c.fillStyle='#fff';c.strokeStyle='#000';c.beginPath();c.arc(px(hero.pos.x),pz(hero.pos.z),7,0,7);c.fill();c.stroke();c.fillText('YOU',px(hero.pos.x),pz(hero.pos.z)+22);
  const sum=Object.values(total).reduce((a,b)=>a+b,0)||1,head=Object.entries(total).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${NAME[k]} ${Math.round(n/sum*100)}%`).join('  ·  ');
  info.textContent=sel?`${sel.name}\n${NAME[sel.who]} · ${sel.list.length} people · ${sel.power.toLocaleString()} power\nStrongest: ${[...sel.list].sort((a,b)=>b.rank-a.rank).slice(0,6).map(r=>`${r.name} (${Q.rankName(r.rank)})`).join(', ')||'none'}${sel.s?`\nMorale ${Math.round(sel.s.morale)} · ${sel.s.alert>1?'FIGHTING':'calm'} · wood ${sel.s.wood||0} · huts ${sel.s.huts||1} (room for ${(sel.s.huts||1)*10}) · territory ${Math.round(W.faction?.radius(sel.s)||0)}m`:''}`:`Control: ${head}\nTap a place for its faction information.`;
  cv.seats=all}
 cv.onclick=e=>{const b=cv.getBoundingClientRect(),k=Math.min(b.width/cv.width,b.height/cv.height),x=(e.clientX-b.left-(b.width-cv.width*k)/2)/k/3+X0,z=(e.clientY-b.top-(b.height-cv.height*k)/2)/k/3+Z0;sel=cv.seats.map(o=>[hyp(o.x-x,o.z-z),o]).sort((a,b)=>a[0]-b[0]).find(([d])=>d<18)?.[1]||null;draw()};
 let t=0;Q.EX.tick.push(dt=>{open.hidden=false;if(wrap.style.display!=='none'&&(t-=dt)<=0){t=1;draw()}})}
