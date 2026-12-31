// Local fictional voice identity and single priority queue. No audio capture,
// network requests, voice cloning or references to real-world people.
const clamp=(v,lo,hi,fallback=lo)=>Math.max(lo,Math.min(hi,Number.isFinite(Number(v))?Number(v):fallback));
export const VOICE_PRIORITIES=Object.freeze({ambient:0,'vehicle-radio':1,radio:2,dialogue:3,phone:3,story:4});
export function voiceActorKey(actor){if(Number.isInteger(actor)&&actor>=0)return 'resident:'+actor;const a=String(actor??'unknown').trim().toLowerCase().slice(0,80);if(/^\d+$/.test(a))return 'resident:'+Number(a);if(/^resident[-:]\d+$/.test(a))return 'resident:'+Number(a.replace(/^resident[-:]/,''));return a||'unknown'}
export function voiceHash(value){let h=2166136261;for(const c of String(value)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function voiceProfile(actor){const id=voiceActorKey(actor),seed=voiceHash('maverick-voice-v1|'+id),b=(seed>>>10)%17,c=(seed>>>20)%13;
 // Profiles are stable and not inferred from race, heritage or protected traits.
 return {id,seed,pitch:Math.round((.80+b*.025)*100)/100,rate:Math.round((.90+c*.017)*100)/100,lang:'en-US'};}
export function localVoices(voices){return (voices||[]).filter(v=>v?.localService===true&&/^en(?:-|_|$)/i.test(v.lang||'')).slice().sort((a,b)=>String(a.voiceURI||a.name).localeCompare(String(b.voiceURI||b.name))||String(a.lang).localeCompare(String(b.lang)))}
export function chooseLocalVoice(profile,voices){const list=localVoices(voices);return list.length?list[profile.seed%list.length]:null}
export function voiceVolume(settings){if(settings?.voiceEnabled!==true)return 0;return clamp(settings.master??100,0,100)/100*clamp(settings.dialogue??90,0,100)/100}
const clean=text=>String(text??'').replace(/[\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,600);
const later=fn=>Promise.resolve().then(fn);
const notify=(row,status)=>{if(typeof row?.onDone==='function')later(()=>{try{row.onDone(status)}catch{}})};
export function createVoiceDirector({backend,settings,canPlay=()=>true,now=()=>Date.now(),setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let active=null,sequence=0,timer=null,queue=[],last=new Map(),started=0,completed=0,unavailable=0,stopped=0;
 const alive=row=>{try{return canPlay()&&voiceVolume(settings())>0&&(!row.guard||row.guard())&&now()<row.expires}catch{return false}};
 function prune(){const current=now();for(const [k,t] of last)if(current-t>2500)last.delete(k);for(let i=queue.length-1;i>=0;i--)if(!alive(queue[i])){const row=queue.splice(i,1)[0];notify(row,'stopped')}}
 function arm(){if(timer!==null||(!active&&!queue.length))return;timer=setTimer(()=>{timer=null;tick();arm()},200)}
 function cancelActive(status){const row=active;if(!row)return;active=null;try{row.cancel?.()}catch{}stopped++;notify(row,status)}
 function finish(row,status='completed'){if(active!==row)return;
  if((status==='unavailable'||status==='error')&&typeof row.fallback==='function'&&!row.fallbackTried&&alive(row)){
   row.fallbackTried=true;try{row.cancel?.()}catch{}try{const stop=row.fallback(row,result=>finish(row,result));if(typeof stop==='function'){row.cancel=stop;return}}catch{}
  }
  active=null;if(status==='completed')completed++;if(status==='unavailable'||status==='error')unavailable++;notify(row,status);pump();
 }
 function pump(){prune();if(active||!queue.length){arm();return}queue.sort((a,b)=>b.priority-a.priority||a.seq-b.seq);const row=queue.shift();active=row;row.volume=voiceVolume(settings());row.deadline=now()+Math.max(5000,Math.min(50000,row.text.length*150+5000));started++;
  try{let stop;if(row.forceFallback&&typeof row.fallback==='function'){row.fallbackTried=true;stop=row.fallback(row,status=>finish(row,status))}else stop=backend.start(row,status=>finish(row,status));if(typeof stop==='function')row.cancel=stop;else finish(row,'unavailable')}catch{finish(row,'error')}arm();
 }
 function stop(channel=null,status='stopped'){for(let i=queue.length-1;i>=0;i--)if(channel===null||queue[i].channel===channel){const row=queue.splice(i,1)[0];notify(row,status)}if(active&&(channel===null||active.channel===channel))cancelActive(status);pump()}
 function tick(){if(!canPlay()||!voiceVolume(settings())){stop();return}if(active&&!alive(active))cancelActive('stopped');else if(active&&now()>active.deadline){cancelActive('timeout')}prune();pump()}
 function speak(spec={}){const text=clean(spec.text),channel=Object.hasOwn(VOICE_PRIORITIES,spec.channel)?spec.channel:'dialogue',priority=clamp(spec.priority??VOICE_PRIORITIES[channel],0,4),profile=voiceProfile(spec.actorId),seq=++sequence,expires=now()+clamp(spec.ttlMs??(channel==='story'?50000:channel==='radio'?12000:channel==='vehicle-radio'?15000:30000),1000,60000),row={seq,id:'voice-'+seq,profile,actorId:profile.id,text,channel,priority,guard:spec.guard,onDone:spec.onDone,fallback:spec.fallback,forceFallback:spec.forceFallback===true,expires,volume:voiceVolume(settings())};
  if(!text||!alive(row)){notify(row,'disabled');return false}prune();const key=channel+'|'+row.actorId+'|'+text;
  if(!spec.repeat&&(last.has(key)||active?.key===key||queue.some(q=>q.key===key))){notify(row,'dropped');return false}row.key=key;last.set(key,now());while(last.size>48)last.delete(last.keys().next().value);
  if(spec.replace){for(let i=queue.length-1;i>=0;i--)if(queue[i].channel===channel)notify(queue.splice(i,1)[0],'interrupted');if(active?.channel===channel)cancelActive('interrupted')}
  if(active&&priority>active.priority)cancelActive('interrupted');
  queue.push(row);queue.sort((a,b)=>b.priority-a.priority||a.seq-b.seq);while(queue.length>6)notify(queue.pop(),'dropped');
  const accepted=queue.includes(row);pump();return accepted;
 }
 return {speak,stop,tick,get available(){try{return !!backend.available()}catch{return false}},get active(){return active?{id:active.id,actorId:active.actorId,text:active.text,channel:active.channel,profile:{...active.profile}}:null},
  get stats(){return {active:active?.channel||null,actorId:active?.actorId??null,queued:queue.length,started,completed,unavailable,stopped}}}
}
