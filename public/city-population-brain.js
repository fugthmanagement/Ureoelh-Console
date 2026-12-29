import {plan} from './goap.js?v=1';
// Four shared subsystems: perception -> persistent memory -> GOAP / bounded learning -> action intent.
export function sense(actor,{hour=12,wet=false,near=false}={}){return {hour,wet,near,down:!!actor.down,angry:!!actor.angry,calling:!!actor.calling};}
export function recall(registry,actor){return registry.memory(actor.rid);}
export function choose(actor,identity,perception,memory,random=Math.random){
 if(perception.down)return {kind:'recover',engine:'GOAP'};
 if(perception.calling)return {kind:'report',engine:'GOAP'};
 if(perception.angry)return {kind:'respond',engine:'GOAP'};
 const h=perception.hour,shift=identity.shiftStart,end=identity.shiftEnd,onShift=shift<end?h>=shift&&h<end:h>=shift||h<end;
 const goal=identity.role==='police'&&onShift?'patrol':onShift?'work':h<6||h>=23?'home':perception.wet?'shelter':h<10?'errands':'social';
 const actions=['patrol','work','home','shelter','errands','social'].map(kind=>({name:kind,pre:{ready:true},eff:{at:kind},cost:1}));
 const planned=plan({ready:true,at:null},{at:goal},actions)?.[0]?.name||goal;
 // Occasional learning chooses only among harmless routine alternatives; daily and safety goals stay GOAP.
 if((planned==='social'||planned==='errands')&&random()<.12){const q=memory.q||={};const a=q.social||0,b=q.errands||0;return {kind:random()<.15?(random()<.5?'social':'errands'):(a>=b?'social':'errands'),engine:'Q-learning'};}
 return {kind:planned,engine:'GOAP'};
}
export function reward(memory,kind,value){const q=memory.q||={};q[kind]=(q[kind]||0)+.18*(Math.max(-1,Math.min(1,value))-(q[kind]||0));}
export function intent(actor,record,ctx,registry){const perception=sense(actor,ctx),memory=recall(registry,actor),decision=choose(actor,record,perception,memory);return {...decision,memory,perception};}
