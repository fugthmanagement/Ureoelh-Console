// Local fictional resale only: finite NPC budget, real inventory escrow, no network.
import {phoneModel,canUsePhone,inventoryCapacity,PHONE_MODELS} from './city-device-core.js?v=321';
const GOODS=Object.freeze({'Paperback':8,'Notebook':4,'Tool kit':25,'Flashlight':10,'Local art print':12,'Secondhand watch':19,'Used tool kit':15,'Vintage camera':28,'Hair care kit':12});
export const BETA_OS=['Orbit OS','Mosaic OS'];
export const residentBrand=(id,memory)=>{const phone=memory?.retailDevices?.items?.find(i=>Object.hasOwn(PHONE_MODELS,i.id));return phone?PHONE_MODELS[phone.id].brand:['NOVEX','VIREO','AURA'][((Math.imul(id+1,2654435761)>>>0)%3)]};
export const marketState=s=>s.cityMarket??={v:1,invite:null,installed:false,seq:0,listings:[],budgets:{}};
export const compatible=s=>BETA_OS.includes(phoneModel(s)?.os);
export function canInvite(s,r,m){const q=marketState(s);return !!(canUsePhone(s)&&compatible(s)&&!q.invite&&r?.role==='civilian'&&Number.isInteger(r.id)&&r.id>=0&&!m?.deceased&&m?.trust>0&&m?.encounters>0&&residentBrand(r.id,m)===phoneModel(s)?.brand)}
export function invite(s,r,m){if(!canInvite(s,r,m))return false;marketState(s).invite={id:r.id,brand:residentBrand(r.id,m),at:s.clock||0};return true}
export function install(s){const q=marketState(s);if(!q.invite||!compatible(s)||!canUsePhone(s))return false;q.installed=true;return true}
export const available=s=>!!(marketState(s).installed&&compatible(s)&&canUsePhone(s));
export const resalePrice=i=>i?.type==='item'&&!i.locked&&!i.unverified&&Object.hasOwn(GOODS,i.name)&&Number.isFinite(i.price)&&i.price>0?Math.max(1,Math.floor(Math.min(i.price,GOODS[i.name])*.65)):0;
const pending=q=>q.listings.filter(l=>l.status==='listed'||l.status==='sold');
export function list(s,index,now){const q=marketState(s),item=s.items?.[index],price=resalePrice(item);if(!available(s)||!price||pending(q).length>=4||!Number.isFinite(now))return false;
 q.listings=q.listings.filter(l=>l.status==='listed'||l.status==='sold').concat(q.listings.filter(l=>l.status==='claimed'||l.status==='canceled').slice(-12));
 s.items.splice(index,1);q.listings.push({id:++q.seq,item:{name:item.name,type:'item',price:item.price,hp:0,c:item.c||'#e0b06e'},price,name:item.name,status:'listed',ready:now+25});return true}
export function sell(s,id,buyer,m,now){const q=marketState(s),l=q.listings.find(x=>x.id===id);if(!l||l.status!=='listed'||!l.item||!buyer||buyer.role!=='civilian'||!Number.isInteger(buyer.id)||buyer.id<0||m?.deceased||!(m?.trust>0)||!Number.isFinite(now)||now<l.ready)return false;
 if(residentBrand(buyer.id,m)!==q.invite?.brand)return false;
 const budget=Math.max(0,Math.min(100,Math.floor(buyer.cash||0)));if(!Object.hasOwn(q.budgets,buyer.id)){if(Object.keys(q.budgets).length>=64)return false;q.budgets[buyer.id]=budget}
 if(q.budgets[buyer.id]<l.price)return false;q.budgets[buyer.id]-=l.price;l.status='sold';l.buyer=buyer.id;l.soldAt=now;const received=m.loopLocalItems??=[];received.push({...l.item,marketId:l.id});if(received.length>20)received.shift();l.item=null;return true}
export function claim(s,id){const l=marketState(s).listings.find(x=>x.id===id);if(!available(s)||l?.status!=='sold')return false;l.status='claimed';s.cash=(Number(s.cash)||0)+l.price;return true}
export function cancel(s,id){const l=marketState(s).listings.find(x=>x.id===id);if(!available(s)||l?.status!=='listed'||!l.item||s.items.length>=inventoryCapacity(s))return false;s.items.push(l.item);l.item=null;l.status='canceled';return true}
