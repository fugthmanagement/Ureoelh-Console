import * as T from './vendor/three.module.js';
import {DEALERS,DEALER_SLOTS,DEALER_MAX_OWNED,dealerPoint,dealerMarket,availableStock,dealerQuote,canCommitDealerSale,commitDealerSale,marketDay,stockKey} from './city-dealership-core.js?v=323';
const cube=new T.BoxGeometry(1,1,1),baseMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.84});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),alive=c=>!!c?.g?.parent&&!c.dead&&!c.sunk&&!c.sinking;
export function installDealerships(G,{cars,spawnCar,solids,say,panel,save}){
 const sites=new Map(),displays=new Map();let owner=G.s,timer=0;
 const ground=(x,z)=>G.landHeight(x,z),point=(site,x,z)=>{const p=dealerPoint(site,x,z);return {...p,y:ground(p.x,p.z)}};
 function buildSite(site){const g=new T.Group();g.name=site.name+' showroom and inventory lot';g.userData.dealership=site.id;g.position.set(site.x,ground(site.x,site.z),site.z);g.rotation.y=site.yaw;const rows=[];
  const add=(c,x,y,z,w,h,d)=>rows.push({c,x,y,z,w,h,d}),wall=(c,x,y,z,w,h,d)=>{add(c,x,y,z,w,h,d);const p=dealerPoint(site,x,z),swap=Math.abs(Math.sin(site.yaw))>.5;solids.push({x:p.x,z:p.z,w:(swap?d:w)/2,d:(swap?w:d)/2})};
  add(site.county==='ashen'?'#737169':'#596366',0,.05,0,38,.10,42);add('#959a90',0,.065,18,14,.13,7);add('#d0cbbb',0,.125,11,3,.025,.28);for(const [x,z] of DEALER_SLOTS){for(const side of [-1,1])add('#dfd8bd',x+side*2.5,.13,z,.13,.026,6);add('#dfd8bd',x,.13,z-3,5,.026,.13)}
  // Actual walls and counter, open forecourt and marked display spaces.
  add('#b8b6a8',0,.112,-14,23,.12,10);wall('#829196',0,1.85,-19,23,3.7,.26);for(const side of [-1,1]){wall('#829196',side*11.5,1.85,-14,.26,3.7,10);wall('#60777d',side*7.7,.55,-9,7.5,1.1,.24);add('#60777d',side*7.7,3.26,-9,7.5,.88,.24);add('#60777d',side*7.7,2.08,-9,.16,2.1,.25);for(const j of [-1,1])add('#60777d',side*7.7+j*3.65,2.08,-9,.19,2.1,.25);
   const p=dealerPoint(site,side*7.7,-9),swap=Math.abs(Math.sin(site.yaw))>.5;solids.push({x:p.x,z:p.z,w:(swap?.24:7.5)/2,d:(swap?7.5:.24)/2});
   const glass=new T.Mesh(cube,new T.MeshStandardMaterial({color:'#abc4c8',opacity:.22,transparent:true,roughness:.28,depthWrite:false}));glass.name='Showroom display window';glass.position.set(side*7.7,2.08,-9);glass.scale.set(7.2,2.05,.07);g.add(glass)}
  add('#405d64',0,3.83,-14,23.7,.26,10.7);add('#b2b2a0',0,3.6,-8.7,7.5,.19,.85);wall('#465b61',0,.58,-16,8,1.16,1.3);add('#b8b8a9',0,1.21,-16,8.3,.12,1.6);add('#48616a',-2.8,1.52,-16,.65,.46,.35);add('#89afb1',-2.8,1.54,-15.8,.58,.36,.045);
  for(const side of [-1,1]){const x=side*8.4;wall('#4c6970',x,.44,-12.65,3.05,.88,1.12);add('#b1b9ae',x,1.02,-13.15,3.05,.50,.25);add('#a6b7b0',x,.93,-12.65,2.90,.16,.94);wall('#a7a89a',x,.38,-10.8,1.26,.76,.65);add('#d4d5c9',x,.83,-10.8,1.36,.13,.73);for(let j=0;j<3;j++)add('#5d7c81',x-.35+j*.35,.92,-10.8,.25,.04,.30)}
  add('#556d72',0,.15,-12,4.45,.06,4.0);add('#c5d0c7',2.8,1.52,-16,.67,.41,.34);add('#8eaeaf',2.8,1.55,-15.8,.61,.30,.05);
  for(const x of [-17,17]){wall('#687478',x,.5,-13,.24,1.0,15);for(let z=-19;z<=-5;z+=4)add('#cad0c8',x,1.05,z,.13,1.5,.13)}
  for(const x of [-17,17]){wall('#596e73',x,1.7,15,.18,3.4,.18);add('#f0dfab',x,3.43,15,.6,.15,.50)}
  const inst=new T.InstancedMesh(cube,baseMat,rows.length),o=new T.Object3D(),col=new T.Color();inst.name='Dealership lot, glass-front office, marked inventory spaces';
  for(const [i,r] of rows.entries()){o.position.set(r.x,r.y,r.z);o.scale.set(r.w,r.h,r.d);o.updateMatrix();inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,col.set(r.c))}inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;inst.computeBoundingSphere();g.add(inst);
  const cv=document.createElement('canvas');cv.width=512;cv.height=90;const ctx=cv.getContext('2d');ctx.fillStyle=site.id==='skyline-motors'?'#233244':'#2e4e50';ctx.fillRect(0,0,512,90);ctx.fillStyle='#ebdfc2';ctx.font='bold 32px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(site.name.toUpperCase(),256,45,490);const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;const label=new T.Mesh(new T.PlaneGeometry(19,2.7),new T.MeshBasicMaterial({map,side:T.DoubleSide}));label.name='Dealership signage';label.position.set(0,4.85,-8.88);g.add(label);
  const data={site,g,office:point(site,0,-12),access:site.access,spaces:DEALER_SLOTS.map(([x,z])=>point(site,x,z))};sites.set(site.id,data);return data;
 }
 for(const s of DEALERS)buildSite(s);
 function tag(c,quote){const cv=document.createElement('canvas');cv.width=256;cv.height=84;const ctx=cv.getContext('2d'),map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;const material=new T.SpriteMaterial({map,transparent:true,depthTest:true,depthWrite:false}),sprite=new T.Sprite(material);sprite.name='Inventory price placard';sprite.position.y=2.35;sprite.scale.set(3.6,1.18,1);c.g.add(sprite);c.dealerTag={cv,ctx,map,material,sprite,price:null};paintTag(c,quote)}
 function paintTag(c,q){const t=c.dealerTag;if(!t||!q||t.price===q.price)return;t.price=q.price;t.ctx.clearRect(0,0,256,84);t.ctx.fillStyle='#14262fe8';t.ctx.fillRect(0,0,256,84);t.ctx.strokeStyle='#bcd2bf';t.ctx.lineWidth=2;t.ctx.strokeRect(2,2,252,80);t.ctx.fillStyle='#fff7dd';t.ctx.font='bold 22px system-ui';t.ctx.textAlign='center';t.ctx.fillText(q.name,128,29,244);t.ctx.fillStyle='#a8e9ac';t.ctx.font='bold 25px system-ui';t.ctx.fillText('$'+q.price.toLocaleString('en-US'),128,65);t.map.needsUpdate=true}
 function removeTag(c){const t=c.dealerTag;if(!t)return;t.sprite.removeFromParent();t.map.dispose();t.material.dispose();delete c.dealerTag}
 function despawn(key,c){removeTag(c);if(c.dealerStock){c.g.removeFromParent();const i=cars.indexOf(c);if(i>=0)cars.splice(i,1)}displays.delete(key)}
 function clearDisplays(){for(const [k,c] of [...displays])despawn(k,c)}
 function clearBay(p){return !cars.some(c=>alive(c)&&c.g.visible!==false&&gap(c.g.position,p)<4.7)&&!G.blocked(p.x,p.z,.75,p.y)}
 function mount(site,stock){const q=dealerQuote(G.s,site.site.id,stock.slot);if(!q||displays.has(q.id))return displays.get(q?.id);const p=site.spaces[stock.slot];if(!clearBay(p))return null;
  const c=spawnCar(q.kind,q.color,p.x,p.z);c.g.position.set(p.x,p.y,p.z);c.g.rotation.y=site.site.yaw;c.parked=true;c.trafficRetained=true;c.hp=q.condition;c.modelAsset=q.asset;c.displayName=q.name;c.dealerColor=q.color;c.dealerStock={site:site.site.id,key:q.id,slot:q.slot};tag(c,q);displays.set(q.id,c);return c;
 }
 const here=()=>G.hero.position,nearOffice=(site,max=6)=>!G.car&&!G.ride&&gap(here(),site.office)<max;
 function local(site){return !G.car&&!G.ride&&gap(here(),site.site)<25}
 function available(site,stockId){const row=dealerMarket(G.s,site.site.id),q=row?.stock.find(q=>q.soldDay===null&&stockKey(site.site.id,q)===stockId);return q||null}
 function list(id){const site=sites.get(id);if(!site||!local(site))return say('Visit the dealership forecourt first.');const stock=availableStock(G.s,id);G.businessDirectory?.visit(id);
  panel(site.site.name,site.site.district+' · '+stock.length+'/'+DEALER_SLOTS.length+' vehicles in stock. Delivery cycle '+site.site.deliveryDays+' game day(s). Prices reflect condition, stock, demand and the city transport market. Registration is included.',[...stock.map(s=>{const q=dealerQuote(G.s,id,s.slot);return [q.name+' · '+q.category+' · $'+q.price.toLocaleString('en-US'),()=>view(id,q.id)]}),['Close',()=>{}]]);
 }
 function view(id,key){const site=sites.get(id),stock=site&&available(site,key),q=stock&&dealerQuote(G.s,id,stock.slot);if(!site||!local(site)||!q)return say('That vehicle is not in available inventory.');const c=displays.get(key)||mount(site,stock);if(!alive(c))return say('The inventory bay is blocked. Come back when it is clear.');
  panel(q.name,q.category+' · '+q.condition+'% condition · $'+q.price.toLocaleString('en-US')+' game dollars · '+site.site.name+'\n'+q.available+' available across the lot · '+q.modelCount+' of this model · demand '+q.demand+'% · registration included.',[['Buy vehicle · $'+q.price.toLocaleString('en-US'),()=>purchase(site,q)],['Back to showroom',()=>list(id)],['Close',()=>{}]]);
 }
 function purchase(site,quote){if(!local(site)||!G.gamePayments||!available(site,quote.id))return say('Visit the dealership and choose available stock.');if((G.s.garage?.length||0)>=DEALER_MAX_OWNED)return say('Your vehicle collection is full.');
  const state=G.s;G.gamePayments.choose(quote.price,quote.name+' · '+site.site.name,receipt=>{
   if(G.s!==state||!local(site)||!available(site,quote.id)||receipt?.amount!==quote.price||receipt.status!=='paid')return false;
   const c=displays.get(quote.id);if(!alive(c)||c.dealerStock?.key!==quote.id||c.reg!=null||c.hp<10||!G.registerPurchasedVehicle)return false;
   const now=dealerQuote(state,quote.dealer,quote.slot);if(!now||now.id!==quote.id||!canCommitDealerSale(state,quote,receipt)||(state.garage?.length||0)>=DEALER_MAX_OWNED)return false;
   if(!G.registerPurchasedVehicle(c,{model:quote.model,name:quote.name,asset:quote.asset,color:quote.color,price:quote.price,receiptId:receipt.id,dealer:quote.dealer}))return false;
   if(!commitDealerSale(state,quote,receipt))return false;
   delete c.dealerStock;removeTag(c);displays.delete(quote.id);G.events?.emit?.('business-sale',{businessId:quote.dealer,sector:'transport',amount:quote.price,actorId:'player',vehicleId:c.trafficId,model:quote.model});save();say(quote.name+' purchased and registered. Your car is still in the display space.',5);return true;
  });
 }
 function openVehicle(c){const v=c?.dealerStock;if(!v)return false;view(v.site,v.key);return true}
 function tick(dt){if(!G.playing)return;if(owner!==G.s){clearDisplays();owner=G.s;timer=0}const focus=(G.car?.g||G.ride?.g||G.hero).position;
  for(const site of sites.values()){const near=gap(focus,site.site)<108;if(near&&!site.g.parent)G.scene.add(site.g);else if(!near&&site.g.parent)site.g.removeFromParent()}
  if((timer-=dt)<=0){timer=.45;for(const [key,c] of [...displays]){const meta=c.dealerStock,site=meta&&sites.get(meta.site),stock=site&&available(site,key);if(!site||!stock||gap(focus,site.site)>74){despawn(key,c);continue}if(!alive(c)||c.hp<10){stock.soldDay=marketDay(G.s.clock);despawn(key,c);save();continue}if(Math.floor(c.hp)<stock.condition){stock.condition=Math.floor(c.hp);save()}paintTag(c,dealerQuote(G.s,site.site.id,stock.slot))}
   const localSites=[...sites.values()].filter(site=>gap(focus,site.site)<68).sort((a,b)=>gap(focus,a.site)-gap(focus,b.site)).slice(0,1);for(const site of localSites)for(const stock of availableStock(G.s,site.site.id))mount(site,stock);
  }
  if(!G.car&&!G.ride&&!G.doorBusy){const office=[...sites.values()].find(s=>nearOffice(s,4.1));if(office)G.action={label:'Browse dealership inventory',run:()=>list(office.site.id)}}
 }
 G.dealerships={sites,displays,open:list,openVehicle,tick,quote:(id,slot)=>dealerQuote(G.s,id,slot),available:id=>availableStock(G.s,id),get activeCount(){return displays.size}};
 G.hooks.push(tick);return G.dealerships;
}
