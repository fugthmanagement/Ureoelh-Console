/* Murim missions: short goals for the forge, mines, market and commissions. Progress comes from MurimForge.init(s).stats.
   Each mission pays silver once. Stored under s.forge.missions (created on demand; old saves load unchanged). */
(function(root){
const M=[
 {id:'first-forge',name:'First Forge',desc:'Forge any weapon.',stat:'forged',n:1,pay:40},
 {id:'fine-blade',name:'Fine Blade',desc:'Forge a High or better weapon.',stat:'fine',n:1,pay:90},
 {id:'ore-hunter',name:'Ore Hunter',desc:'Mine 20 units of ore.',stat:'mined',n:20,pay:60},
 {id:'merchant',name:'Market Trader',desc:'Sell 10 units of material.',stat:'sold',n:10,pay:70},
 {id:'client',name:'Trusted Smith',desc:'Deliver 2 commissions.',stat:'delivered',n:2,pay:120},
 {id:'attune',name:'Bonded',desc:'Attune a weapon to yourself.',stat:'attuned',n:1,pay:50},
 {id:'pure',name:'Pure Class',desc:'Pass a Level 10 practical exam.',stat:'promoted',n:1,pay:300}
];
function state(s){const F=root.MurimForge;if(!F)return [];const f=F.init(s);f.stats=f.stats||{};f.missions=f.missions||{};
 return M.map(m=>{const rec=f.missions[m.id]=f.missions[m.id]||{done:false,paid:false};const prog=Math.min(m.n,f.stats[m.stat]||0);return {...m,progress:prog,done:prog>=m.n,paid:rec.paid}})}
/* call on tick or after actions: pays each completed mission exactly once */
function check(s){const F=root.MurimForge;if(!F)return [];const f=F.init(s),paid=[];for(const m of state(s)){if(m.done&&!m.paid){f.missions[m.id].paid=true;s.silver=(s.silver||0)+m.pay;F.log?0:0;paid.push(m);}}return paid}
root.MurimMissions={list:M,state,check};
})(typeof window==='undefined'?globalThis:window);
