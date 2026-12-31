// One runtime speech owner for actual fictional NPC lines. Use only explicitly
// local installed voices; captions remain the source of truth if unavailable.
import {G} from './city3d.js?v=317';
import {chooseLocalVoice,createVoiceDirector,voiceProfile,localVoices,voiceVolume} from './city-voice-core.js?v=317';
const engine=()=>globalThis.speechSynthesis,Speech=()=>globalThis.SpeechSynthesisUtterance,bridge=()=>globalThis.UreoelhCityVoice,pending=new Map();
globalThis.__ureoelhCityVoiceResult=(id,status)=>{const done=pending.get(id);if(!done)return;pending.delete(id);done(['completed','unavailable','error','stopped'].includes(status)?status:'error')};
const backend={
 available(){try{return !!(Speech()&&localVoices(engine()?.getVoices?.()).length||bridge()?.speak)}catch{return !!bridge()?.speak}},
 start(row,done){
  const s=engine(),U=Speech(),voice=chooseLocalVoice(row.profile,s?.getVoices?.()||[]);
  if(s&&U&&voice){let u;try{u=new U(row.text);u.voice=voice;u.lang=voice.lang;u.pitch=row.profile.pitch;u.rate=row.profile.rate;u.volume=row.volume;u.onend=()=>done('completed');u.onerror=()=>done('error');s.speak(u);return ()=>{u.onend=u.onerror=null;s.cancel()}}catch{}}
  const n=bridge();if(n?.speak){pending.set(row.id,done);try{n.speak(row.id,row.text,row.profile.seed,row.profile.pitch,row.profile.rate,row.volume);return ()=>{pending.delete(row.id);try{n.stop(row.id)}catch{}}}catch{pending.delete(row.id)}}
  return false
 }
};
const director=createVoiceDirector({backend,settings:()=>G.s?.settings||{},canPlay:()=>G.playing&&!G.paused&&!document.hidden&&!G.switchingWorld});
G.voice={speak:director.speak,stop:director.stop,tick:director.tick,profile:voiceProfile,get available(){return director.available},get enabled(){return voiceVolume(G.s?.settings)>0},get active(){return director.active},get stats(){return director.stats}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)director.stop()});addEventListener('pagehide',()=>director.stop());
let owner=G.s;G.hooks.push(()=>{if(G.s!==owner){owner=G.s;director.stop()}});
