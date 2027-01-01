// Frame-load pressure is separate from player state and simulation rate.
// Hysteresis prevents a brief asset decode or intentionally capped UI from
// permanently stripping artwork.
export const QUALITY_TIERS=Object.freeze([
 {outdoor:155,near:20,mid:65,decor:28,actor:24,props:80,sources:24,loads:2,facades:24,vehicleSkins:34},
 {outdoor:130,near:18,mid:55,decor:24,actor:20,props:54,sources:20,loads:1,facades:18,vehicleSkins:24},
 {outdoor:108,near:15,mid:43,decor:19,actor:16,props:32,sources:16,loads:1,facades:12,vehicleSkins:15},
 {outdoor:90,near:12,mid:34,decor:14,actor:12,props:18,sources:12,loads:1,facades:8,vehicleSkins:9}
]);
export function performanceGovernor(){
 let level=0,poor=0,good=0,average=0;
 return {sample(ms,{active=true,cap=60}={}){if(!active||!Number.isFinite(ms)||ms<=0){poor=good=0;return level}
 const target=1000/Math.max(15,Math.min(60,cap));average=average?average*.87+Math.min(250,ms)*.13:Math.min(250,ms);
 if(average>target*1.45){poor+=ms>target*4?3:1;good=0}else if(average<target*1.12){good++;poor=Math.max(0,poor-1)}else{good=Math.max(0,good-1);poor=Math.max(0,poor-1)}
 if(poor>=6&&level<QUALITY_TIERS.length-1){level++;poor=good=0}
 else if(good>=120&&level>0){level--;poor=good=0}
 return level},
 reset(){level=poor=good=average=0},get level(){return level},get average(){return average},get limits(){return QUALITY_TIERS[level]}}
}
export function shouldShowAvatar({playing,firstPerson,interiorEye,transit,medical,switching,cinematic}={}){
 if(!playing||switching)return false;
 return !firstPerson&&!interiorEye&&!transit&&!medical||!!cinematic&&!transit&&!medical;
}
