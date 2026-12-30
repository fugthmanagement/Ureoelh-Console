// Entirely fictional, abstract game perks; no real substance or dose simulation.
export const PERKS=Object.freeze({
 volium:{name:'Volium',price:35,duration:32,recovery:18,damage:.72,speed:1.12,detail:'Fictional perk · temporary resilience and momentum'},
 rushleaf:{name:'Rushleaf',price:22,duration:24,recovery:14,damage:1,speed:1.28,detail:'Fictional perk · brief movement boost'},
 ironbloom:{name:'Ironbloom',price:30,duration:30,recovery:16,damage:.63,speed:.90,detail:'Fictional perk · defensive stance with slower movement'}
});
const finite=n=>Number.isFinite(Number(n))?Number(n):0;
export function normalizeBuff(save){const s=save.gamePerk??={id:null,remaining:0,recovery:0};if(!Object.hasOwn(PERKS,s.id)||!Number.isFinite(s.remaining)||s.remaining<=0){s.id=null;s.remaining=0}else s.remaining=Math.min(s.remaining,PERKS[s.id].duration);s.recovery=Math.max(0,Math.min(60,finite(s.recovery)));return s}
export function perkEffects(save){const s=normalizeBuff(save),p=s.id&&s.remaining>0?PERKS[s.id]:null;return {damage:p?.damage??1,speed:p?.speed??1,active:p?.name??null,remaining:s.remaining,recovery:s.recovery}}
export function buyPerk(save,id,capacity=4){const p=PERKS[id];if(!p)return{ok:false,reason:'unknown'};const list=save.items??=[];if(list.length>=capacity)return{ok:false,reason:'full'};if(finite(save.cash)<p.price)return{ok:false,reason:'cash'};save.cash-=p.price;list.push({type:'game-perk',id,name:p.name,price:p.price});return{ok:true}}
export function activatePerk(save,item){const p=PERKS[item?.id],s=normalizeBuff(save),list=save.items??=[],i=list.indexOf(item);if(!p||i<0||item.type!=='game-perk')return{ok:false,reason:'missing'};if(s.id||s.recovery>0)return{ok:false,reason:'cooldown'};list.splice(i,1);s.id=item.id;s.remaining=p.duration;s.recovery=0;return{ok:true,perk:p}}
export function stepPerks(save,dt){const s=normalizeBuff(save),delta=Math.max(0,Math.min(.5,finite(dt)));if(s.id){s.remaining=Math.max(0,s.remaining-delta);if(s.remaining===0){const p=PERKS[s.id];s.id=null;s.recovery=p?.recovery??0;return 'ended'}}else s.recovery=Math.max(0,s.recovery-delta);return null}
export function cancelPerk(save){const s=normalizeBuff(save);if(!s.id)return false;s.recovery=PERKS[s.id].recovery;s.remaining=0;s.id=null;return true}
