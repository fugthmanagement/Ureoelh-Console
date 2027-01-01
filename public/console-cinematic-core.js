// Shared local event theater. Snapshots are data-only, bounded and never run game actions.
export const CINEMATIC_VERSION=1;
export const SHOT_LIMITS=Object.freeze({frames:14,actors:4,buildings:18,roads:16,vehicles:8,seconds:8});
export function modeFlags(mode){return Object.freeze({locksInput:mode==='full',hideControls:mode==='full',phoneOnly:mode==='replay'})}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),finite=(n,d=0)=>Number.isFinite(n)?n:d,round=n=>Math.round(n*10)/10;
const color=(v,d='#56717b')=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v:d;
const pt=p=>p&&Number.isFinite(p.x+p.z)&&Math.abs(p.x)<=90&&Math.abs(p.z)<=90?{x:round(p.x),y:round(clamp(finite(p.y),-40,40)),z:round(p.z)}:null;
const label=(v,n)=>typeof v==='string'?v.slice(0,n):'';
export function sceneSnapshot(raw={}){if(!raw||raw.v!==CINEMATIC_VERSION)return null;
 const buildings=(Array.isArray(raw.buildings)?raw.buildings:[]).slice(0,SHOT_LIMITS.buildings).map(b=>{const p=pt(b);return p&&{...p,w:clamp(finite(b.w,4),1,70),d:clamp(finite(b.d,4),1,70),h:clamp(finite(b.h,3),1,60),color:color(b.color)}}).filter(Boolean);
 const roads=(Array.isArray(raw.roads)?raw.roads:[]).slice(0,SHOT_LIMITS.roads).map(r=>{const a=pt(r?.a),b=pt(r?.b);return a&&b?{a,b,width:clamp(finite(r.width,8),3,18)}:null}).filter(Boolean);
 const vehicles=(Array.isArray(raw.vehicles)?raw.vehicles:[]).slice(0,SHOT_LIMITS.vehicles).map(c=>{const p=pt(c);return p&&{...p,yaw:finite(c.yaw),color:color(c.color,'#47535e'),w:clamp(finite(c.w,2),.6,4),d:clamp(finite(c.d,4),1,9)}}).filter(Boolean);
 const looks={};for(const [id,v] of Object.entries(raw.looks||{}).slice(0,SHOT_LIMITS.actors)){if(!/^(player|\d{1,3})$/.test(id)||!v)continue;looks[id]={name:label(v.name,32),shirt:color(v.shirt,'#568899'),skin:color(v.skin,'#af805c'),hair:color(v.hair,'#2d2630')}}
 return {v:CINEMATIC_VERSION,biome:['city','urban','grassland','desert','wetland','coast'].includes(raw.biome)?raw.biome:'city',night:!!raw.night,rain:!!raw.rain,buildings,roads,vehicles,looks};
}
export function sampleShot(clip,seconds){const frames=(clip?.frames||[]).slice(0,SHOT_LIMITS.frames);if(!frames.length)return null;seconds=clamp(finite(seconds),frames[0].t,frames.at(-1).t);let index=frames.findIndex(f=>f.t>=seconds);if(index<0)index=frames.length-1;const b=frames[index],a=frames[Math.max(0,index-1)],u=b.t>a.t?clamp((seconds-a.t)/(b.t-a.t),0,1):0,lerp=(x,y)=>finite(x)+(finite(y)-finite(x))*u,pair=(x,y)=>({x:lerp(x.x,y.x),y:lerp(x.y,y.y),z:lerp(x.z,y.z)});
 const actors=a.actors.slice(0,SHOT_LIMITS.actors).map(x=>{const y=b.actors.find(z=>z.id===x.id);if(!y)return x;return {...x,...pair(x,y),yaw:finite(x.yaw)+Math.atan2(Math.sin(finite(y.yaw)-finite(x.yaw)),Math.cos(finite(y.yaw)-finite(x.yaw)))*u,action:u<.5?x.action:y.action}});if(u>=.5)for(const y of b.actors)if(!actors.some(x=>x.id===y.id)&&actors.length<SHOT_LIMITS.actors)actors.push(y);
 return {seconds,index,actors,witness:pair(a.witness,b.witness)};
}
export function createPlayback(clip,{now=()=>performance.now(),draw,alive=()=>true,schedule=f=>requestAnimationFrame(f),cancel=id=>cancelAnimationFrame(id),rate=16}={}){
 let time=clip?.frames?.[0]?.t||0,playing=false,frame=0,last=0,paint=0;const end=clip?.frames?.at(-1)?.t||0,start=time;
 const show=()=>{const sample=sampleShot(clip,time);if(sample&&alive())draw?.(sample,playing);return sample};
 function stop(){playing=false;if(frame)cancel(frame);frame=0;last=0;return false}
 function tick(t){frame=0;if(!playing||!alive()){stop();return}if(last)time=Math.min(end,time+Math.min(.15,(t-last)/1000));last=t;if(!paint||t-paint>=1000/rate||time>=end){paint=t;show()}if(time>=end){stop();show();return}frame=schedule(tick)}
 return {play(){if(playing||!alive())return false;if(time>=end)time=start;playing=true;last=now();paint=0;show();frame=schedule(tick);return true},pause(){stop();show()},stop,seek(t){time=clamp(finite(t,start),start,end);return show()},get time(){return time},get playing(){return playing},get duration(){return end},draw:show}
}
