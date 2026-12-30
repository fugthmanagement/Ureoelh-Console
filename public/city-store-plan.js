/* Deterministic fictional store zoning. The geometry represents game rooms
 * and ordinary staff spaces, not real-world access/security arrangements. */
(function(root){'use strict';
const RETAIL=new Set(['grocery','market','clothing','electronics','guns','pharmacy','hardware','bookstore','gallery','pawn','salon','bank','cafe','restaurant','beach','hotel','clinic','repair','gym','office','pet']);
const STAFF={grocery:'Stock and cold storage',market:'Stockroom',clothing:'Stock and fitting supplies',electronics:'Product stock and workbench',guns:'Equipment inventory room',pharmacy:'Supplies room',hardware:'Stockroom',bookstore:'Book stock',gallery:'Art supplies',pawn:'Inventory room',salon:'Staff supplies',bank:'Staff office',cafe:'Staff pantry',restaurant:'Staff pantry',beach:'Staff supplies',hotel:'Staff linen room',clinic:'Staff supplies',repair:'Parts stock',gym:'Equipment storage',office:'Staff office',pet:'Pet shop supplies'};
const PALETTE={grocery:['#547c6c','#c5bfae','#65848a'],market:['#6c8776','#c4b9a1','#7e9e80'],clothing:['#70576c','#d4c6b6','#a88984'],electronics:['#52697c','#c6d6dd','#71929e'],guns:['#5b6867','#c5c2ac','#7b8580'],bank:['#766b56','#d8d2bf','#8b8b78'],clinic:['#6b9294','#d2dcd6','#92aaab'],pharmacy:['#699498','#c7dacf','#729ea4'],cafe:['#90684c','#d3bda7','#8f9c82'],restaurant:['#846c50','#d7c7ae','#a39c81']};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0},round=x=>Math.round(x*1000)/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function plan({id,kind,seed,w,d,width,depth,rearAllowed=false,named=false}={}){
 if(!RETAIL.has(kind)||![w,d,width,depth].every(x=>Number.isFinite(x)&&x>0)||width<9||depth<8.7)return null;
 const h=hash(id+':'+seed+':'+kind+':store-v1'),scaleX=width/(2*w),scaleZ=depth/(2*d),staffDepth=named?Math.min(2.15,depth*.25):clamp(depth*(.29+(h%7)*.009),3.0,Math.min(5.0,depth*.37)),split=round(-d+staffDepth/scaleZ);
 if(split>=-d*.15)return null;
 const namedRange=named&&kind==='guns',staffRight=namedRange?round(w*.36):w,left=namedRange||(h>>>8)%2===0,doorX=round((left?-1:1)*w*(named?(kind==='clothing'||kind==='grocery'?.1625:.32):.46+((h>>>10)%5)*.025)),doorWidth=round(clamp(width*.20,1.70,2.25)/scaleX),rearX=round(doorX*.72);
 const rear=rearAllowed&&!named&&!['bank','guns'].includes(kind)?{id:id+':service',x:rearX,z:-d,width:doorWidth}:null;
 const palette=PALETTE[kind]||['#697983','#c2c8c2','#849697'];
 return {v:1,id,seed:h,kind,front:{bounds:[-w,split,w,d],title:'Sales floor'},staff:{bounds:[-w,-d,staffRight,split],title:STAFF[kind]},split,scaleX,scaleZ,door:{id:id+':staff',x:doorX,z:split,width:doorWidth},rear,palette};
}
const api={RETAIL,STAFF,plan,hash};root.CityStorePlan=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
