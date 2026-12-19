/* Faction orders: target realm for members, cultivation priority, sharing Qi and keystones. Pure logic + render(). */
(function(root){const C=root.MurimCore,MAXR=6,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function init(s){const o=s.orders=s.orders||{};if(o.targetRealm===undefined)o.targetRealm=4;o.scope=o.scope||'all';o.selected=o.selected||[];o.t=o.t||0;return o}
const need=n=>60*Math.pow(1+(n.realm||0),1.25);
const goalOf=(s,n)=>{const o=init(s);return clamp(n.targetRealm!==undefined?n.targetRealm:(o.scope==='all'||o.selected.includes(n.id))?o.targetRealm:-1,-1,MAXR)};
const members=s=>s.followers.map(id=>s.npcs.find(n=>n.id===id)).filter(n=>n&&C.living(n));
function busy(n){const g=n.genesis||{};return !!(g.target||g.windup>0||g.threat>0||n.hostile||(n.injury&&n.injury.down))}
function advance(s,n){if(n.xp>=need(n)&&n.realm<MAXR){n.xp-=need(n);n.realm++;n.stage=0;n.maxHp=(n.maxHp||100)+25;n.hp=Math.min(n.maxHp,(n.hp||0)+25);n.loyalty=Math.min(100,(n.loyalty||0)+2);C.log&&C.log(s,n.name+' broke through to '+C.realms[n.realm]);return true}return false}
function tick(s,dt){const o=init(s);o.t+=dt;if(o.t<5)return;const step=o.t;o.t=0;for(const n of members(s)){const goal=goalOf(s,n);n.cultivating=false;if(goal<0||(n.realm||0)>=goal)continue;const g=n.genesis||(n.genesis={});if(busy(n)||(g.hunger||0)>=75)continue;n.cultivating=true;g.goal='Cultivating for '+C.realms[goal];g.walk=false;g.hunger=Math.min(100,(g.hunger||0)+.25*step/5);n.xp=(n.xp||0)+(1.6+(n.willpower||0)*.05)*step/5*(n.stay?1:.8);advance(s,n)}}
function shareQi(s,n){if(C.dist(s,n)>9)return {ok:false,reason:'Stand closer'};if(s.qi<20)return {ok:false,reason:'You need at least 20 Qi'};const cost=Math.floor(s.qi*.4);s.qi-=cost;n.xp=(n.xp||0)+cost*.6;if(n.genesis)n.genesis.qi=Math.min(200,(n.genesis.qi||0)+cost*.3);n.loyalty=Math.min(100,(n.loyalty||0)+3);advance(s,n);return {ok:true,message:'Shared '+cost+' Qi with '+n.name}}
function giveStone(s,n){if(C.dist(s,n)>9)return {ok:false,reason:'Stand closer'};if((s.stones||0)<1)return {ok:false,reason:'You have no Qi stones'};s.stones--;n.xp=(n.xp||0)+25+5*(n.realm||0);if(n.genesis)n.genesis.qi=Math.min(200,(n.genesis.qi||0)+20);n.loyalty=Math.min(100,(n.loyalty||0)+2);advance(s,n);return {ok:true,message:'Gave a Qi stone to '+n.name}}
function render(c,env){const {s,tell,save,redraw}=env,o=init(s),el=(t,x,css)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(css)e.style.cssText=css;return e};
 if(!s.sect){c.append(el('p','Found a faction first. Orders apply to your members.'));return}
 c.append(el('b','CULTIVATION ORDER · target realm: '+C.realms[o.targetRealm]));
 const sl=el('input');sl.type='range';sl.min=0;sl.max=MAXR;sl.value=o.targetRealm;sl.style.width='100%';sl.oninput=()=>{o.targetRealm=+sl.value;lab.textContent='Everyone cultivates until: '+C.realms[o.targetRealm]};sl.onchange=()=>{save();redraw()};c.append(sl);
 const lab=el('div','Everyone cultivates until: '+C.realms[o.targetRealm],'font-size:12px;opacity:.8');c.append(lab);
 c.append(el('p','Members who are not fighting or hungry cultivate toward the target. Higher realms get hungry slower. Absolute Master is the highest.','font-size:12px'));
 const sc=el('button','Apply to: '+(o.scope==='all'?'All members':'Selected members only'));sc.onclick=()=>{o.scope=o.scope==='all'?'selected':'all';save();redraw()};c.append(sc);
 const list=members(s);if(!list.length)c.append(el('p','No members yet. Recruit people first.'));
 for(const n of list){const goal=goalOf(s,n),sel=o.selected.includes(n.id),row=el('div',null,'border:1px solid #fff3;border-radius:8px;padding:6px;margin:4px 0');
  row.append(el('b',n.name+' · '+C.realms[n.realm]),el('div',(n.cultivating?'Cultivating':'Idle')+' · goal '+(goal<0?'none':C.realms[goal])+' · progress '+Math.min(99,Math.round(100*(n.xp||0)/need(n)))+'% · hunger '+Math.round(n.genesis?.hunger||0),'font-size:12px;opacity:.8'));
  const sb=el('button',sel?'Selected ✓':'Select');sb.onclick=()=>{o.selected=sel?o.selected.filter(i=>i!==n.id):[...o.selected,n.id];save();redraw()};
  const tr=el('button','Own target: '+(n.targetRealm===undefined?'follow order':C.realms[n.targetRealm]));tr.onclick=()=>{n.targetRealm=n.targetRealm===undefined?0:n.targetRealm>=MAXR?undefined:n.targetRealm+1;save();redraw()};
  const q=el('button','Share Qi');q.onclick=()=>{const r=shareQi(s,n);tell(r.ok?r.message:r.reason);save();redraw()};
  const k=el('button','Give Qi stone ('+(s.stones||0)+')');k.onclick=()=>{const r=giveStone(s,n);tell(r.ok?r.message:r.reason);save();redraw()};
  row.append(sb,tr,q,k);c.append(row)}}
root.MurimOrders={init,tick,render,shareQi,giveStone,goalOf,need,members,MAXR}})(window);
