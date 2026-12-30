// A small, fictional companion reaction state machine, not a training or combat model.
export const idleDefense=()=>({target:null,remaining:0,cooldown:0,guard:0,contactCooldown:0,contacts:0});
export function observeDefense(s,event,{ownerId,observed=false}={}){
 if(!observed||s.target!==null||s.cooldown>0||event?.targetId!==ownerId||event.actorId===null||event.actorId===undefined||event.actorId===ownerId||!['player','npc'].includes(event.source)||!['core','edge'].includes(event.region)||!(event.damage>0))return false;
 s.target=event.actorId;s.remaining=5;s.guard=.45;s.contactCooldown=0;s.contacts=0;return true;
}
export function stopDefense(s){s.target=null;s.remaining=0;s.guard=0;s.contactCooldown=0;s.cooldown=4;return 'idle'}
export function advanceDefense(s,dt,{present=false,nearOwner=false,clear=false,contact=false}={}){
 dt=Math.max(0,Number(dt)||0);s.cooldown=Math.max(0,s.cooldown-dt);
 if(s.target===null)return 'idle';
 s.remaining-=dt;s.guard-=dt;s.contactCooldown-=dt;
 if(!present||!nearOwner||!clear||s.remaining<=0||s.contacts>=2)return stopDefense(s);
 if(s.guard>0)return 'guard';
 if(!contact)return 'approach';
 if(s.contactCooldown>0)return 'guard';
 s.contacts++;s.contactCooldown=1.25;return 'contact';
}
