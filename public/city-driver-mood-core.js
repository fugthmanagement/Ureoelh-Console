// Fictional resident temperament only. Mood affects the existing arcade pace;
// the ordinary road, signal, contact, witness and collision rules still apply.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function driverMood(state,now){const m=state?.roadMood;if(!m||!Number.isFinite(now)||now>=m.until)return 'normal';return m.level>=3?'express':'normal'}
export function noteDriverFrustration(state,now,impact,seed=0){if(!state||!Number.isFinite(now)||!Number.isFinite(impact)||impact<=0)return null;const old=state.roadMood||{},prior=now<old.until?clamp(Number(old.level)||0,0,5):0,temperament=1+(Math.abs(Number(seed)||0)%5)*.12,level=clamp(prior+clamp(impact,0,3)*temperament,0,5);return state.roadMood={level,until:now+7+Math.abs(Number(seed)||0)%5,last:now}}
