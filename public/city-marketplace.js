import {G,say,save} from './city3d.js?v=317';
import * as M from './city-marketplace-core.js?v=317';
import {phoneModel} from './city-device-core.js?v=317';
const S=()=>G.s,record=n=>G.population?.records?.[n?.rid],memory=n=>G.population?.memory(n.rid);
const near=(n,d=5.5)=>Number.isInteger(n?.rid)&&G.population?.active.get(n.rid)===n.g&&n.g?.parent&&n.g.visible&&!n.dead&&!n.down&&!n.vehicle&&!n.calling&&!n.emergencyCase&&n.g.position.distanceTo(G.hero.position)<d;
const create=(tag,text,css='')=>{const e=document.createElement(tag);e.textContent=text;e.style.cssText=css;return e};
const card=(body,text)=>{const e=create('section',text,'display:grid;gap:8px;padding:13px;border-radius:14px;background:#101e25;color:#e4ece7;border:1px solid #78c2aa44;flex:0 0 auto;white-space:pre-line');body.append(e);return e};
function button(body,text,fn){const e=create('button',text,'padding:11px;background:#226758;color:#fff;border:1px solid #9de0c055;border-radius:10px;text-align:left;font:650 13px system-ui');e.onclick=fn;body.append(e)}
function open(){
 const body=G.hustle?.openAppFrame?.('Loop Local • Beta');if(!body)return;const s=S(),q=M.marketState(s),model=phoneModel(s);
 const banner=card(body,'LOOP / LOCAL\nNeighborhood resale · private beta');banner.style.background='linear-gradient(145deg,#24574c,#15242b)';banner.append(create('small','Fictional game objects and game cash only. No external accounts or services.'));
 if(!M.compatible(s)){card(body,'Not available on '+(model?.os||'this handset')+'. Beta runs on Orbit OS and Mosaic OS.');return}
 if(!q.invite){card(body,'Invitation required. Get to know a local resident with a compatible handset. Their conversation can offer an invitation.');return}
 const resident=G.population?.records?.[q.invite.id];card(body,'Invitation from '+(resident?.name||'Your contact')+' · '+q.invite.brand);
 if(!q.installed){button(body,'Install beta on this phone',()=>{if(M.install(s)){save();open()}});return}
 card(body,'Your carried resale items · up to four open listings');
 let count=0;for(const [i,item] of (s.items||[]).entries()){const price=M.resalePrice(item);if(!price)continue;count++;const c=card(body,item.name+' · game $'+price);button(c,'List item',()=>{if(s!==S())return;if(s.items[i]!==item)return open();if(M.list(s,i,s.clock)){save();open()}else say('Listing unavailable. Check your open listings.')})}
 if(!count)card(body,'No eligible items in your bag. Ordinary books, tools, art and household goods purchased at local shops can be resold. Phones and sealed or unverified quest items are not eligible.');
 for(const l of q.listings.slice().reverse()){const c=card(body,(l.name||l.item?.name||'Resale item')+' · game $'+l.price+'\n'+({listed:'Listed · waiting for a nearby interested contact',sold:'Sold · balance ready to claim',claimed:'Payment claimed',canceled:'Canceled · item returned'}[l.status]||l.status));
 if(l.status==='listed')button(c,'Cancel and return item',()=>{if(s!==S())return;if(M.cancel(s,l.id)){save();open()}else say('Free a space in your bag first.')});
 if(l.status==='sold'){c.append(create('small','Buyer: '+(G.population.records[l.buyer]?.name||'Local resident')));button(c,'Claim game $'+l.price,()=>{if(s===S()&&M.claim(s,l.id)){save();open()}})}
 }
}
function talkChoices(n){if(!near(n)||G.car||G.ride||!M.canInvite(S(),record(n),memory(n)))return [];return [['Ask about Loop Local beta',()=>{if(!near(n)||G.car||G.ride||!M.invite(S(),record(n),memory(n)))return say('Invitation is no longer available.');G.contactsBook?.remember({id:n.rid,name:n.name,source:'app',place:'Loop Local invitation',channel:'account'});save();say(n.name+' shared a Loop Local beta invitation. Open it on your phone.',4)}]]}
let next=0;function tick(dt){if(!G.playing||(next-=dt)>0)return;next=3;const s=S(),q=s.cityMarket;if(!q?.installed||!q.listings.some(l=>l.status==='listed'&&s.clock>=l.ready))return;for(const l of q.listings){if(l.status!=='listed'||s.clock<l.ready)continue;const n=(G.people||[]).find(n=>near(n,18)&&record(n)?.role==='civilian'&&memory(n)?.trust>0&&M.residentBrand(n.rid,memory(n))===q.invite.brand&&(q.budgets[n.rid]??Math.min(record(n).cash,100))>=l.price);if(n&&M.sell(s,l.id,record(n),memory(n),s.clock)){say('Loop Local: sold '+l.name+'. Claim your game cash in the beta app.',3);save();break}}}
G.marketplace={open,talkChoices,tick,residentBrand:id=>M.residentBrand(id,G.population?.memory(id)),state:()=>M.marketState(S())};
G.phoneApps??=[];G.phoneApps.push(['∞','Loop Local Beta','#226758',open]);G.hooks.push(tick);
