// Original world-scoped sound and gesture rules. No relation to personal radio.
export const ACTIVITY_STYLES=Object.freeze({street:{bpm:94,gestures:['head-bop','two-step','shoulder-roll']},house:{bpm:118,gestures:['hands-up','two-step','clap']},beach:{bpm:102,gestures:['shoulder-roll','head-bop','two-step']}});
export const ACTIVITY_LIMIT=24,ACTOR_LIMIT=12;
export const finitePosition=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y||0)-(b.y||0),a.z-b.z);
export function activityGain(listener,p,range){if(!finitePosition(listener)||!finitePosition(p))return 0;const r=clamp(Number(range)||22,5,45),d=distance(listener,p);return d>=r?0:(1-clamp((d-2)/Math.max(1,r-2),0,1))**1.8}
export function vehicleMusicChoice(id,clock,explicit){
 if(explicit?.enabled===false)return null;if(explicit?.enabled===true)return ACTIVITY_STYLES[explicit.style]?explicit.style:'street';
 const n=hash(id+':'+Math.floor((Number(clock)||0)/45)),mix=n%100;
 return mix<27?Object.keys(ACTIVITY_STYLES)[(n>>>12)%3]:null
}
export function gestureKind(style,id,seated=false){const list=ACTIVITY_STYLES[style]?.gestures||ACTIVITY_STYLES.street.gestures;return seated?'head-bop':list[hash(id)%list.length]}
export function gestureFrame(style,kind,elapsed,offset=0){
 const phase=(elapsed*(ACTIVITY_STYLES[style]?.bpm||94)/60+offset)*Math.PI*2,s=Math.sin(phase),c=Math.cos(phase),half=Math.sin(phase*.5),pulse=(1+c)/2;
 const frame={headX:.11*s,headY:.07*half,headZ:.056*c,arms:[{x:0,z:0,elbow:0},{x:0,z:0,elbow:0}],legs:[0,0]};
 if(kind==='two-step'){frame.headZ=.12*half;frame.arms=[{x:.22*half,z:-.12,elbow:-.27-.12*s},{x:-.22*half,z:.12,elbow:-.27+.12*s}];frame.legs=[.13*pulse,.13*(1-pulse)]}
 if(kind==='shoulder-roll'){frame.headZ=.09*half;frame.arms=[{x:-.25-.16*s,z:-.16-.09*c,elbow:-.43},{x:-.25+.16*s,z:.16-.09*c,elbow:-.43}];frame.legs=[.08*pulse,.08*pulse]}
 if(kind==='hands-up'){frame.arms=[{x:-1.0-.3*half,z:-.35,elbow:-.9+.2*s},{x:-1+.3*half,z:.35,elbow:-.9-.2*s}];frame.headX=.16*s;frame.legs=[.10*pulse,.10*pulse]}
 if(kind==='clap'){frame.arms=[{x:-.75,z:-.4+.22*pulse,elbow:-1.0-.14*s},{x:-.75,z:.4-.22*pulse,elbow:-1.0-.14*s}];frame.legs=[.08*pulse,.08*pulse]}
 return frame
}
// No preload. At most one live source + short fading previous source, with
// three original local buffers loaded only upon opt-in and nearby playback.
export function createActivityAudio({context,bus,settings,gameActive,headphones=()=>false}){
 const buffers=new Map(),pending=new Map(),failed=new Set();let current=null,requests=0,starts=0;
 function allowed(){const s=settings()||{};return gameActive()&&context()?.state==='running'&&s.worldMusicEnabled===true&&Number(s.worldMusicVolume??65)>0&&Number(s.master??100)>0}
 function prepare(style){if(!ACTIVITY_STYLES[style]||failed.has(style)||buffers.has(style)||pending.has(style))return;const c=context();if(!c)return;requests++;const q=fetch('./audio/maverick-world/'+style+'.mp3').then(r=>{if(!r.ok)throw Error('world music unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(a=>buffers.set(style,a)).catch(()=>failed.add(style)).finally(()=>pending.delete(style));pending.set(style,q)}
 function stop(immediate=false){const old=current;if(!old)return;current=null;const c=context();try{if(immediate||!c){old.source.stop()}else{old.gain.gain.setTargetAtTime(0,c.currentTime,.025);old.source.stop(c.currentTime+.12)}}catch{}}
 function update(cue){if(!allowed()||!cue||cue.gain<=.001){stop(!allowed());return}
  const c=context(),s=settings()||{},level=.2*clamp((Number(s.worldMusicVolume??65)||0)/100,0,1)*cue.gain*(headphones()?.2:1),style=cue.style;
  if(current?.id!==cue.id||current?.style!==style){const b=buffers.get(style);if(!b){prepare(style);stop();return}stop();const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=b;source.loop=true;filter.type='lowpass';filter.frequency.value=cue.muffled?770:2600;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(bus());source.onended=()=>{try{source.disconnect();filter.disconnect();gain.disconnect()}catch{}};source.start(0,(Number(cue.offset)||0)%Math.max(.1,b.duration||1));current={id:cue.id,style,source,filter,gain,target:level};starts++}
  current.target=level;current.gain.gain.setTargetAtTime(level,c.currentTime,.075);current.filter.frequency.setTargetAtTime(cue.muffled?770:2600,c.currentTime,.09);
 }
 return {update,stop,stats:()=>({id:current?.id||null,style:current?.style||null,gain:current?.target||0,decoded:buffers.size,requests,starts,failed:[...failed]})}
}
