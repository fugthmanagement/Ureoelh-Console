/* Model categories opt into specific, reusable actions. No fabricated features
 * for decorative assets; exact tags are categorized before any GLB is loaded. */
const patterns=[
 ['hydrant',/(?:^|\/)(?:fire-)?hydrant(?:-|$)/],
 ['seat',/(?:^|\/)(?:bench|chair|armchair|couch|sofa)(?:-|$)/],
 ['bed',/(?:^|\/)(?:bed)(?:-|$)/],
 ['sink',/(?:^|\/)(?:sink(?:-|$)|kitchen-d-)/],
 ['light',/(?:^|\/)(?:street-light|light)(?:-|$)/],
 ['bin',/(?:^|\/)(?:trash|dumpster|bin)(?:-|$)/],
 ['vending',/(?:^|\/)vending(?:-|$)/],
 ['fridge',/(?:^|\/)fridge(?:-|$)/],
 ['door',/(?:^|\/)(?:frame-door|door)(?:-|$)/],
 ['stop-sign',/(?:^|\/)(?:stop-sign|stop)(?:-|$)/],
 ['traffic-light',/(?:^|\/)(?:traffic-light)(?:-|$)/]
];
export function propType(tag){return patterns.find(([,re])=>re.test(String(tag||'').toLowerCase()))?.[0]||null}
export function createOccupancy(){
 let user=null,action=null,remaining=0,cooldown=0,uses=0,payload;
 return {
  get user(){return user},get action(){return action},get remaining(){return remaining},get cooldown(){return cooldown},get uses(){return uses},
  reserve(actor,id,duration,data){if(user!==null||cooldown>0||actor==null||!id||!Number.isFinite(duration)||duration<0)return false;user=actor;action=id;remaining=Math.max(.05,duration);payload=data;return true},
  tick(dt){cooldown=Math.max(0,cooldown-dt);if(user===null)return null;remaining-=dt;if(remaining>1e-6)return null;const result={actor:user,action,payload};user=null;action=null;payload=undefined;remaining=0;cooldown=.65;uses++;return result},
  cancel(actor){if(actor!==user||user===null)return false;user=null;action=null;payload=undefined;remaining=0;cooldown=.25;return true}
 };
}
export const DEFAULT_ACTIONS=Object.freeze({
 hydrant:{spray:{label:'Turn on water briefly',duration:3,kind:'water',role:'human'},sniff:{label:'Sniff / mark hydrant',duration:1.7,kind:'sniff',role:'dog'},service:{label:'Fire service water supply',duration:.85,kind:'water',role:'service'}},
 seat:{sit:{label:'Sit for a moment',duration:4.5,kind:'sit',role:'human'}},
 bed:{rest:{label:'Rest on bed',duration:4.8,kind:'rest',role:'human'}},
 sink:{wash:{label:'Wash hands',duration:2.2,kind:'wash',role:'human'}},
 light:{inspect:{label:'Inspect light',duration:.20,kind:'inspect',role:'human'}},
 bin:{discard:{label:'Put item in bin',duration:1,kind:'discard',role:'human'}},
 fridge:{inspect:{label:'Inspect refrigerator',duration:.20,kind:'inspect',role:'human'}},
 'food-counter':{meal:{label:'Eat a meal',duration:3.4,kind:'meal',role:'human'}},
 vending:{drink:{label:'Get water · $3',duration:1.4,kind:'drink',role:'human'}},
 door:{inspect:{label:'Inspect door',duration:.15,kind:'inspect',role:'human'}},
 'stop-sign':{observe:{label:'Observe stop sign',duration:.15,kind:'inspect',role:'human'}},
 'traffic-light':{observe:{label:'Observe signal',duration:.15,kind:'inspect',role:'human'}}
});

// Shared game-only purchase effect for player or persistent resident memory.
// Charge only on completion, never on reservation, cancellation or movement.
export function foodPurchase(state,{price,clock,kind,fixtureId,actorId,openingCash=0,taskId=null,businessId=null}={}){
 if(!state||!Number.isSafeInteger(price)||price<1||!['meal','drink'].includes(kind)||!fixtureId)return null;
 const funds=Number.isFinite(state.cash)?state.cash:openingCash;if(!Number.isFinite(funds)||funds<price)return null;
 const now=Number(clock)||0,prior=kind==='meal'?state.lastMeal:state.lastDrink;
 if(actorId!=='player'&&prior&&now-prior.at<15)return null;
 state.cash=funds-price;state.foodSeq=Math.max(0,Math.floor(Number(state.foodSeq)||0))+1;
 const r={id:'food:'+String(actorId)+':'+state.foodSeq,fixtureId:String(fixtureId),kind,price,at:now,taskId,businessId};
 if(kind==='meal'){state.lastMeal=r;state.meals=(Number(state.meals)||0)+1;state.hunger=0}
 else{state.lastDrink=r;state.drinks=(Number(state.drinks)||0)+1;state.thirst=0}
 if(actorId==='player')state.hp=Math.min(100,(state.hp??100)+(kind==='meal'?35:6));
 return r
}
