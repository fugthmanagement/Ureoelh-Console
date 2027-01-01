// Fictional game interaction policy only. No real-world crime/injury model.
export const unarmedStyles=Object.freeze(['Punch','Slap','Backhand']);
export const normalizeUnarmed=s=>unarmedStyles.includes(s)?s:'Punch';
export function gameFatal(hp,ctx={}){return hp===0&&(ctx.action==='shoot'||ctx.fatal===true)}
export function settleEncounter(save,memory,{id,confirmed=false,eligible=false,used=false}={}){
 if(!confirmed||!eligible||used||memory?.deceased||memory?.lastStreetSettlement===id||id==null||!save||!memory)return 0;
 const amount=Math.min(20,Math.max(0,Math.floor(Number(memory.cash)||0)));
 memory.lastStreetSettlement=id;if(!amount)return 0;
 memory.cash-=amount;save.cash=(Number(save.cash)||0)+amount;return amount
}
