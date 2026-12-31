// Story-world supernatural recovery and uncertain public accounts are distinct.
// Observers see an unresponsive resident, never a verified medical death.
const point=p=>({x:p.x,y:Number(p.y)||0,z:p.z});
const valid=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const time=t=>Math.max(0,Number(t)||0);
export function recoveryStore(s){return s.apparentDeath??={seq:0,active:null,episodes:[]}}
export function beginEpisode(s,{position,witnessIds=[],at=0}){
 if(s.active)return null;if(!valid(position))return null;
 const witnesses=[...new Set(witnessIds.filter(id=>Number.isInteger(id)))].slice(0,6);
 const eventId='recovery-'+(++s.seq),publicStatus=witnesses.length?'unconfirmed-apparent-death':'not-reported';
 const episode={eventId,position:point(position),at:time(at),witnessIds:witnesses,publicStatus,identityStatus:'unverified',verifiedDeath:false,recovered:false};
 s.active=eventId;s.episodes.push(episode);s.episodes=s.episodes.slice(-32);return episode
}
export function finishEpisode(s,at=0){
 const ep=s.episodes.find(e=>e.eventId===s.active);s.active=null;if(!ep||ep.recovered)return null;
 ep.recovered=true;ep.recoveredAt=time(at);return ep
}
// Public events contain only what witnesses could see, not the private medical
// ending, identity, cause, location of treatment, or hidden player identity.
export function publicEpisode(ep){if(!ep?.witnessIds?.length)return null;return {eventId:ep.eventId,position:{...ep.position},actorId:'player',witnessIds:[...ep.witnessIds],publicStatus:ep.publicStatus,identityStatus:'unverified',verifiedDeath:false}}
