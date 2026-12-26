// Feel: hands-up wheel page, ragdoll hits, stagger, aim assist, things you hold are visible.
import * as T from './vendor/three.module.js';
import {G,say} from './city3d.js?v=11';
const GUN=()=>['Pistol','Uzi'].includes(G.s?.weapon);
/* ---------- umbrella in your hand ---------- */
const brolly=new T.Group(),rod=new T.Mesh(new T.CylinderGeometry(.03,.03,1.3,6),new T.MeshStandardMaterial({color:'#222'}));rod.position.y=-.4;const top=new T.Mesh(new T.ConeGeometry(.55,.3,8),new T.MeshStandardMaterial({color:'#2b4a8a'}));top.position.y=-1.05;top.rotation.x=Math.PI;brolly.add(rod,top);brolly.position.set(0,-.7,.1);G.hero.arms[1].add(brolly);
/* ---------- weapon wheel page 2: actions ---------- */
const next=document.createElement('button');next.textContent='NEXT ▶ Actions';next.style.cssText='position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:17;min-width:170px;min-height:46px;border-radius:23px;border:2px solid #ffc93c;background:#111;color:#fff;font-weight:800';next.hidden=true;document.body.append(next);
const page=document.createElement('div');page.hidden=true;page.style.cssText='position:fixed;inset:0;z-index:18;background:#000c;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center';document.body.append(page);
const wheel=()=>[...document.body.children].find(e=>e.style.zIndex==='16');
next.onclick=()=>{const w=wheel();if(w)w.hidden=true;page.replaceChildren();const acts=[[G.handsUp?'🙌 Put hands down':'🙌 Hands up',()=>{G.handsUp=!G.handsUp;if(G.handsUp)say(G.wanted?'Hands up. Do not move — they are walking up.':'Hands up.',3)}],['👋 Wave',()=>{G.wave=2}],['📋 City records',()=>G.records?.()],['◀ Back to weapons',()=>{if(w)w.hidden=false}]];
 for(const [label,run] of acts){const b=document.createElement('button');b.textContent=label;b.style.cssText='width:230px;min-height:58px;border-radius:14px;border:2px solid #fff6;background:#161a22;color:#fff;font:800 17px system-ui';b.onclick=()=>{page.hidden=true;run()};page.append(b)}page.hidden=false};
/* ---------- aim assist: shooting from the hip turns you to the nearest target in front ---------- */
G.assist=w=>{if(!w?.gun)return;const h=G.hero,p=h.position,f=h.rotation.y;let best=null,score=1e9;for(const n of [...(G.people||[]),...(G.police?.squad||[])]){if(n.down)continue;const dx=n.g.position.x-p.x,dz=n.g.position.z-p.z,d=Math.hypot(dx,dz)||1,c=(dx*Math.sin(f)+dz*Math.cos(f))/d;if(d<w.reach&&c>.5){const s=d*(n.angry?.4:1)*(2-c);if(s<score&&G.los(p,n.g.position)){score=s;best=n}}}if(best)h.rotation.y=Math.atan2(best.g.position.x-p.x,best.g.position.z-p.z)};
/* ---------- ragdoll: bodies get thrown, tumble, limbs flail, then settle ---------- */
const flying=new Map();
function launch(n){const g=n.g,p=G.hero.position,dx=g.position.x-p.x,dz=g.position.z-p.z,d=Math.hypot(dx,dz)||1,force=G.car?Math.min(14,5+Math.abs(G.car.v||0)*.6):GUN()?3:5;flying.set(n,{t:0,vx:dx/d*force,vz:dz/d*force,vy:G.car?6:3,spin:(Math.random()-.5)*8,limb:[0,0,0,0].map(()=>Math.random()*9+6)})}
function ragdoll(n,f,dt){const g=n.g;f.t+=dt;f.vy-=18*dt;g.position.x+=f.vx*dt;g.position.z+=f.vz*dt;g.position.y=Math.max(.3,g.position.y+f.vy*dt);const air=g.position.y>.31;if(!air){f.vx*=.86;f.vz*=.86;f.spin*=.8}
 g.rotation.x+=(-1.5-g.rotation.x)*Math.min(1,dt*7);g.rotation.y+=f.spin*dt;const loose=Math.max(0,1-f.t/1.2);[...g.arms,...(g.legs||[])].forEach((l,i)=>{l.rotation.x=Math.sin(f.t*f.limb[i%4]+i)*2*loose;l.rotation.z=(i%2?1:-1)*.5});
 if(f.t>1.4){flying.delete(n);if(n.angry!==undefined){n.tx=g.position.x;n.tz=g.position.z}}}
let hp=null,stagger=0;
G.hooks.push((dt,t)=>{if(!G.playing)return;const w=wheel();next.hidden=!w||w.hidden;const h=G.hero,held=G.car?'':G.s.weapon;
 brolly.visible=held==='Umbrella';if(brolly.visible)h.arms[1].rotation.x=-1.2;
 for(const n of [...(G.people||[]),...(G.police?.squad||[])]){if(n.down>0&&!n.wasDown&&n.g.visible){n.wasDown=true;launch(n)}else if(!(n.down>0)&&n.wasDown){n.wasDown=false;flying.delete(n);n.g.rotation.x=0;n.g.position.y=0;for(const l of [...n.g.arms,...(n.g.legs||[])])l.rotation.set(0,0,0)}}
 for(const [n,f] of flying)ragdoll(n,f,dt);
 /* you react to getting hurt */
 const now=G.s.hp??100;if(hp!==null&&now<hp-1&&!G.car)stagger=hp-now>=15?.8:.35;hp=now;
 if(stagger>0){stagger-=dt;const k=Math.max(0,stagger);h.rotation.x=-k*.55;h.rotation.z=Math.sin(t*22)*k*.25;h.arms[0].rotation.x=-k*2;if(stagger<=0)h.rotation.x=h.rotation.z=0}
 if(G.handsUp){const j=G.joy;if(G.car||(j&&Math.hypot(j.x||0,j.y||0)>.3))G.handsUp=false;else{h.arms[0].rotation.x=h.arms[1].rotation.x=-2.9;h.arms[0].rotation.z=.25;h.arms[1].rotation.z=-.25}if(!G.handsUp)h.arms[0].rotation.z=h.arms[1].rotation.z=0}
 if(G.wave>0){G.wave-=dt;h.arms[0].rotation.x=-2.7;h.arms[0].rotation.z=Math.sin(t*10)*.5;if(G.wave<=0)h.arms[0].rotation.z=0}});
