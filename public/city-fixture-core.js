/* Object affordances share one occupancy/needs contract for players and NPCs. */
export const RESTROOM_ACTIONS=Object.freeze({
 number1:Object.freeze({label:'Number one · pee',duration:2.5,need:'bladder'}),
 number2:Object.freeze({label:'Number two · poop',duration:4.0,need:'bowel'})
});
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback,clamp=n=>Math.max(0,Math.min(1,n));
export function updateNeeds(state,clock,initial={bladder:.24,bowel:.15}){
 const now=finite(clock);let n=state.bathroomNeeds;
 if(!n||!Number.isFinite(n.clock))n=state.bathroomNeeds={...initial,clock:now};
 const elapsed=Math.max(0,Math.min(1800,now-n.clock));
 n.bladder=clamp(finite(n.bladder,initial.bladder)+elapsed/440);n.bowel=clamp(finite(n.bowel,initial.bowel)+elapsed/770);n.clock=now;
 return n;
}
export function chooseNeed(n,threshold=.72){
 if(!n)return null;return n.bowel>=threshold&&n.bowel>=n.bladder?'number2':n.bladder>=threshold?'number1':null;
}
export function createToiletState(){
 const s={user:null,action:null,remaining:0,cooldown:0,uses:0};
 return {
  status:s,
  canUse(actor,action){return actor!=null&&Object.hasOwn(RESTROOM_ACTIONS,action)&&s.user===null&&s.cooldown<=0},
  reserve(actor,action){if(!this.canUse(actor,action))return false;s.user=actor;s.action=action;s.remaining=RESTROOM_ACTIONS[action].duration;return true},
  tick(dt){s.cooldown=Math.max(0,s.cooldown-dt);if(s.user==null)return null;s.remaining-=dt;if(s.remaining>1e-5)return null;const result={actor:s.user,action:s.action,need:RESTROOM_ACTIONS[s.action].need};s.user=null;s.action=null;s.remaining=0;s.cooldown=.65;s.uses++;return result},
  cancel(actor){if(s.user!==actor)return false;s.user=null;s.action=null;s.remaining=0;s.cooldown=.25;return true}
 };
}
export function finishNeed(n,action){const data=RESTROOM_ACTIONS[action];if(!n||!data)return false;n[data.need]=.04;if(action==='number2')n.bladder=Math.min(finite(n.bladder),.08);return true}
