// One three-page wheel: equipment, backpack and the fictional city economy.
import {G,say,save} from './city3d.js?v=310';
import {BANKS,COMPANIES,wallet,totals,openAccount,transfer,trade,marketEvent} from './city-economy.js?v=310';
const btn=document.createElement('button');btn.id='itemsWheelBtn';btn.textContent='Backpack / Wallet';document.getElementById('acts').append(btn);
const wheel=document.createElement('div');wheel.id='cityUnifiedWheel';wheel.hidden=true;wheel.style.cssText='position:fixed;inset:0;z-index:54;background:#050915c9;display:grid;place-items:center';document.body.append(wheel);
const style=document.createElement('style');style.textContent=`
#cityUnifiedWheel{background:radial-gradient(ellipse at center,#07101ad9,#000e)!important}
#cityUnifiedWheel .wheel-shell{width:min(740px,95vw);height:min(690px,94dvh);display:flex;flex-direction:column;gap:8px;background:linear-gradient(145deg,#18202a,#0e1118);color:#f1f3f5;border:1px solid #60717e;border-radius:18px;padding:10px 14px;box-shadow:0 16px 50px #000;overflow:hidden}
#cityUnifiedWheel .wheel-header,#cityUnifiedWheel .wheel-tabs{display:flex;align-items:center;gap:6px;justify-content:space-between}
#cityUnifiedWheel .wheel-header strong{font:900 italic 18px Georgia;color:#f1e2b9;letter-spacing:1.2px}
#cityUnifiedWheel .wheel-tabs button{flex:1;min-width:0;padding:7px 3px;font-size:12px;border-radius:5px;border:1px solid #4b5966;background:#1d2832}
#cityUnifiedWheel button{touch-action:manipulation;min-height:34px;background:#17222c;border-color:#596876}
#cityUnifiedWheel .wheel-body{min-height:0;flex:1;overflow:auto;touch-action:pan-y;display:flex;flex-direction:column;gap:8px}
#cityUnifiedWheel .wheel-card{background:#d7e3ec0c;border:1px solid #61708066;border-radius:8px;padding:10px;display:grid;gap:6px}
#cityUnifiedWheel .wheel-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#cityUnifiedWheel .wheel-grid button{font-size:12px;padding:7px 4px}
#cityUnifiedWheel [aria-selected=true]{background:#354950;border-color:#ebd59c;color:#fff6cf;box-shadow:inset 0 -3px 0 #ddbc72}
#cityUnifiedWheel button:disabled{opacity:.46}
#cityUnifiedWheel .gear-layout{flex:1;display:flex;min-height:0;gap:12px;align-items:center;justify-content:center}
#cityUnifiedWheel .gear-note{max-width:190px;font-size:12px;line-height:1.4;color:#acbbc6}
#cityUnifiedWheel .gear-note strong{color:#f1e2b9;font-size:19px}
#cityUnifiedWheel .wheel-ring{width:min(440px,100%,72dvh);aspect-ratio:1;position:relative;flex:none;isolation:isolate;border-radius:50%;border:2px solid #73838c;box-shadow:inset 0 0 0 4px #0b121b,0 10px 35px #020609;background:repeating-conic-gradient(from -20deg,#27343e 0deg 38deg,#090f17 38deg 40deg);overflow:hidden}
#cityUnifiedWheel .wheel-ring:before{content:'';position:absolute;inset:34%;border-radius:50%;background:#0b131d;border:1px solid #87949f}
#cityUnifiedWheel .wheel-slot{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:19%;height:19%;min-height:0;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:3px;font-size:clamp(9px,2.5vw,12px);line-height:1.05;text-align:center;color:#e8ecf1;background:#26343ae8;border:1px solid #667780}
#cityUnifiedWheel .wheel-slot svg{height:24%;min-height:15px;width:68%;fill:currentColor;stroke:#a9bac7;stroke-width:.75}
#cityUnifiedWheel .wheel-slot small{font-size:9px;color:#c1c7c9}
#cityUnifiedWheel .wheel-slot[aria-pressed=true]{color:#ffdc82;border:2px solid #ffd27b;background:#343f42;box-shadow:0 0 10px #ffd27b66}
#cityUnifiedWheel .wheel-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:31%;height:31%;border:1px solid #d0c49b;background:radial-gradient(circle,#263742,#0b121b);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-align:center;font-size:clamp(9px,2.7vw,12px);pointer-events:none;color:#ffe2a0}
#cityUnifiedWheel .wheel-center svg{width:68%;height:28%;fill:currentColor}
#cityUnifiedWheel .wheel-center small{color:#c1cbd0;font-size:10px}
@media(max-width:570px) and (orientation:portrait){#cityUnifiedWheel .gear-layout{flex-direction:column-reverse;justify-content:center}#cityUnifiedWheel .gear-note{text-align:center;max-width:none}.wheel-ring{width:min(390px,100%,57dvh)!important}}
@media(max-height:460px) and (orientation:landscape){#cityUnifiedWheel .wheel-shell{height:94dvh}#cityUnifiedWheel .wheel-ring{width:min(260px,68dvh);margin:0}#cityUnifiedWheel .gear-note{max-width:220px}}
`;document.head.append(style);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const button=(p,label,fn,disabled=false)=>{const b=el('button','',label);b.type='button';b.disabled=disabled;b.onclick=fn;p.append(b);return b};
let page='weapons';
const saveRefresh=(ok,label)=>{if(!ok){say(label||'Transaction unavailable. Check your balance.');return}save();render()};
const close=()=>{wheel.hidden=true;wheel.replaceChildren();G.wheelOpen=false};
wheel.addEventListener('click',e=>{if(e.target===wheel)close()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!wheel.hidden){e.stopImmediatePropagation();close()}},true);
const icons={Fists:'M3 13 9 9 13 10 15 6 19 8 22 13 19 20H8Z',Bat:'M4 20 19 4 22 5 21 8 7 22Z',Knife:'M12 2 16 7 15 14 18 15 17 17 14 16 10 22 7 19 11 14 9 12 12 10Z',Pistol:'M3 5h21v5H13l-1 4h-3l1 8H4V11H3Z',Revolver:'M2 6h22v4h-9l-3 4-1 8H5L4 12H2Z',Uzi:'M2 6h21v6h-8v10h-4v-8H7v4H3V11H2Z',SMG:'M1 7h6V5h13l6 2v4H15l-2 9H9V12H6l-3 3H1Z',Shotgun:'M0 10h8l4-4h15v4H15l-4 4H6v6H0Z',Carbine:'M0 5l5 3h4V6h11v2h7v4H18l-1 6-5 2-2-8H7l-2 5H1Z',Umbrella:'M1 12C5 3 10 0 13 0s10 3 13 12H14v8q1 3 3 0l2 1q-3 5-7 0v-9Z'};
function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 28 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[name]||icons.Fists);svg.append(path);return svg}
function weapons(body){
 const owned=G.s.owned||['Fists'],ring=el('div','wheel-ring'),current=G.s.weapon||'Fists',center=el('div','wheel-center'),ammo=G.s.ammoByWeapon?.[current]??G.s.ammo??0,layout=el('div','gear-layout'),note=el('div','gear-note');
 center.append(icon(current),el('b','',current),el('small','',['Fists','Bat','Knife','Umbrella'].includes(current)?'EQUIPPED':ammo+' rounds'));ring.append(center);
 note.append(el('strong','',current),el('p','','Game permit · '+(G.carryPermit?.status().active?'Active':'Not issued · separate from purchases.')),el('p','',G.car?'Leave the driver seat to change gear.':'Select a slot from your personal equipment.'),el('p','',G.ride?'Passenger seat · firearms available.':'Locked equipment is available at Ammo & Supply.'));layout.append(note,ring);body.append(layout);
 Object.keys(icons).forEach((name,i)=>{const has=owned.includes(name)||(name==='Umbrella'&&G.s.umbrella),ammo=G.s.ammoByWeapon?.[name]??(name===G.s.weapon?G.s.ammo:0)??0,angle=i*Math.PI*2/Object.keys(icons).length-Math.PI/2,b=button(ring,'',()=>{G.s.weapon=name;G.s.ammo=ammo;save();close()},!has||!!G.car||!!G.range?.active);
 b.className='wheel-slot';b.style.setProperty('--x',50+39*Math.cos(angle)+'%');b.style.setProperty('--y',50+39*Math.sin(angle)+'%');b.setAttribute('aria-pressed',String(name===current));b.setAttribute('aria-label',name+(has?'':' locked'));b.append(icon(name),el('b','',name),el('small','',!has?'Locked':!['Fists','Bat','Knife','Umbrella'].includes(name)?String(ammo):name===current?'Equipped':''))});
}
function use(body,label,fn){button(body,label,()=>{close();fn()})}
function backpack(body){const s=G.s,grid=el('div','wheel-grid');body.append(el('div','','Personal items and services'),grid);
 G.devices?.normalize?.();use(grid,s.phone?'📱 Smartphone':'📟 Old phone',()=>G.devices?.openPhone?.());
 if(s.umbrella||s.owned?.includes('Umbrella'))use(grid,s.weapon==='Umbrella'?'☂️ Put umbrella away':'☂️ Equip umbrella',()=>{if(G.car||G.ride)return say('Leave the vehicle first.');G.s.weapon=s.weapon==='Umbrella'?'Fists':'Umbrella';save()});
 use(grid,'🪪 Game equipment permit',()=>G.carryPermit?.open());use(grid,'🧾 Game equipment receipts',()=>G.carryPermit?.receipts());use(grid,'🧾 Citations',()=>G.hustle?.citations?.());use(grid,'📋 Contracts',()=>G.contracts?.open?.());if(s.phone)use(grid,'📦 Stash',()=>G.hustle?.stash?.());
 use(grid,G.handsUp?'Lower hands':'Raise hands',()=>{G.handsUp=!G.handsUp});use(grid,'Wave',()=>G.wave=2);
 const items=el('div','wheel-card'),pockets=s.items||[];items.append(el('b','','Physical inventory · '+pockets.length+'/'+(G.devices?.capacity?.()||4)+' slots'),el('span','','Wallet · Cash $'+Math.max(0,Math.floor(s.cash||0))));const counts=new Map();for(const it of pockets){const a=counts.get(it.name)||{item:it,n:0};a.n++;counts.set(it.name,a)}for(const [name,{item,n}] of counts){items.append(el('div','',name+' × '+n+(item.type==='electronics'?' · '+(G.devices?.deviceInfo?.(item)||'Owned'):'')));if(item.id==='power-bank')button(items,'Recharge smartphone (up to 25%)',()=>{G.devices?.charge?.();render()});if(item.id==='headphones'||item.id==='earbuds'){const equipped=G.devices?.headset?.()===item.id;button(items,equipped?'Remove '+name:'Equip '+name,()=>{G.devices?.equip?.(equipped?null:item.id);render()})}if(item.type==='game-perk')button(items,'Use '+name,()=>{close();G.gameBuffs?.use?.(item)});if(item.type==='food')button(items,'Eat '+name,()=>{const i=s.items.indexOf(item);if(i>=0){s.items.splice(i,1);s.hp=Math.min(100,(s.hp??100)+(Number(item.hp)||10));save();render();say('Ate '+name)}})}if(!counts.size)items.append(el('small','','No loose items. Shop for food and supplies.'));body.append(items);
 const stuff=el('div','wheel-card');stuff.append(el('b','','Your belongings'),el('span','',G.wardrobe?.label||s.fit||'Release fit'),el('span','',s.bag==='backpack'?'Backpack owned · '+(G.wardrobe?.packCount||0)+'/3 outfits':s.bag==='duffel'?'Duffel owned · '+(G.wardrobe?.packCount||0)+'/6 outfits':'No backpack purchased'));use(stuff,'👕 Wardrobe · Full outfit',()=>G.wardrobe?.closet());use(stuff,'🚗 / 🎒 Saved outfits',()=>G.wardrobe?.openStorage());if(G.car||G.ride)use(stuff,'🔌 Vehicle charging',()=>G.devices?.vehicleCharging?.());body.append(stuff)
}
function cash(body){const s=G.s,e=wallet(s),t=totals(s);const top=el('div','wheel-card');top.append(el('b','','Cash on hand: $'+t.cash),el('span','','Total bank funds available: $'+t.bank+' · Investments (not cash): $'+t.portfolio),el('small','','Fictional city money only. No real accounts or investments.'));body.append(top);
 for(const k of BANKS){const card=el('div','wheel-card'),opened=Object.hasOwn(e.accounts,k);body.append(card);card.append(el('b','',k+(e.active===k?' · Active':'')));
 if(!opened){button(card,'Open account',()=>saveRefresh(openAccount(s,k)));continue}card.append(el('div','','Balance $'+e.accounts[k]));if(k!==e.active)button(card,'Make active',()=>saveRefresh(openAccount(s,k)));
 const grid=el('div','wheel-grid');card.append(grid);
 for(const [kind,label,max] of [['deposit','Deposit',t.cash],['withdraw','Withdraw',e.accounts[k]]]){for(const amount of [...new Set([Math.min(20,max),max])])button(grid,label+(amount===max?' all':' $'+amount),()=>saveRefresh(transfer(s,kind,k,amount)),amount<=0)}
 }
 const market=el('div','wheel-card');market.append(el('b','','Cardinal City Exchange'),el('small','','Whole fictional shares bought from the active city bank. Prices react to simulated business events.'));body.append(market);
 for(const c of COMPANIES){const row=el('div','wheel-card');row.append(el('b','',c.name+' · '+c.id),el('div','','$'+e.prices[c.id]+' / share · Owned '+e.positions[c.id]+' · Value $'+e.positions[c.id]*e.prices[c.id]));const grid=el('div','wheel-grid');row.append(grid);button(grid,'Buy 1 share',()=>saveRefresh(trade(s,'buy',c.id,1)),e.accounts[e.active]<e.prices[c.id]);button(grid,'Sell 1 share',()=>saveRefresh(trade(s,'sell',c.id,1)),e.positions[c.id]<1);market.append(row)}
 const news=el('div','wheel-card');news.append(el('b','','Recent city business activity'));for(const n of e.news.slice(0,4))news.append(el('span','',n.name+': '+n.kind+' · $'+n.from+' → $'+n.to));if(!e.news.length)news.append(el('span','','No business activity recorded yet.'));body.append(news)
}
function render(){const y=wheel.querySelector('.wheel-body')?.scrollTop||0;wheel.replaceChildren();const shell=el('div','wheel-shell'),head=el('div','wheel-header'),tabs=el('div','wheel-tabs'),body=el('div','wheel-body');head.append(el('strong','','PERSONAL GEAR'));button(head,'Close',close);for(const [id,name] of [['weapons','01 · EQUIPMENT'],['backpack','02 · POCKETS'],['cash','03 · WALLET']]){const tab=button(tabs,name,()=>{page=id;render();wheel.querySelector('.wheel-body').scrollTop=0});tab.setAttribute('aria-selected',String(page===id));tab.setAttribute('aria-label',id==='weapons'?'Weapons':id==='backpack'?'Inventory':'Cash & bank')}shell.append(head,tabs,body);wheel.append(shell);({weapons,backpack,cash}[page]||weapons)(body);body.scrollTop=y}
function open(next='weapons'){if(!G.playing)return;page=next;G.resetMovement?.();G.wheelOpen=true;render();wheel.hidden=false}
G.openWheel=()=>open('weapons');G.inventory={open:()=>open('backpack'),close};btn.onclick=()=>open('backpack');G.wallet={open:()=>open('cash'),totals:()=>totals(G.s),openAccount:k=>openAccount(G.s,k),transfer:(kind,k,n)=>transfer(G.s,kind,k,n),trade:(kind,id,n)=>trade(G.s,kind,id,n),marketEvent:e=>marketEvent(G.s,e)};
G.bank=()=>open('cash');
let bound=false,lastSave=null;G.hooks.push(()=>{if(!G.playing){if(!wheel.hidden)close();return}if(lastSave!==G.s){wallet(G.s);lastSave=G.s}if(!bound&&G.events?.on){bound=true;for(const [name,kind,sector] of [['shopping','shopping','retail'],['business-sale','business-sale',null],['business-open','business-open',null],['business-disruption','business-disruption',null],['property-income','property-income','property'],['trafficIncident','traffic-disruption','transport']])G.events.on(name,d=>{if(!G.playing)return;const changed=marketEvent(G.s,{kind,sector:d.sector||sector,amount:d.amount||d.items?.length||1,clock:G.s.clock});if(changed)save()})}});
