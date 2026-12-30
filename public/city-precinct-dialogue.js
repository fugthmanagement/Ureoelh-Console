// Pure fictional conversation history. Verbal choices are not automatic crimes;
// they influence a saved local relationship and the later Tay conversation.
const OPTIONS=Object.freeze({
 cooperate:{delta:1,line:'Officer: Thanks. That makes this easier.',tay:'That desk was alright. I kept it calm.',reply:'Good. Get through today and keep looking forward.'},
 decline:{delta:0,line:'Officer: Understood. You are free to go.',tay:'I got my stuff and left the desk. No extra talk.',reply:'Fair enough. You got somewhere to be.'},
 rude:{delta:-1,line:'Officer: We can stop this conversation. Your paperwork is still complete.',tay:'I got irritated at the desk. We had words.',reply:'Four years is enough. Don’t let a bad conversation own your day.'}
});
export function recordPrecinctChoice(s,{context,choice,actorId=null,once=false}={}){
 const option=OPTIONS[choice];if(!option||!['county-release','station-reception'].includes(context))return null;
 const history=s.precinctHistory??=[];if(once){const prior=history.find(x=>x.context===context);if(prior)return null}
 const key=actorId!=null?'resident-'+actorId:context,relations=s.precinctRelations??={};
 const id=(s.precinctSeq=Math.max(0,Number(s.precinctSeq)||0)+1),at=Number(s.clock)||0;
 const row={id,context,choice,actorId,at,change:option.delta,trust:relations[key]=Math.max(-10,Math.min(10,(Number(relations[key])||0)+option.delta)),outcome:choice==='rude'?'verbal-disagreement':choice==='decline'?'respectful-departure':'cooperative-contact'};
 history.push(row);if(history.length>20)history.shift();
 if(choice==='rude'){const events=s.precinctIncidents??=[];events.push({id,context,kind:'verbal-disagreement',at,resolution:'conversation-ended'});if(events.length>12)events.shift()}
 if(context==='county-release')s.countyPrecinctChoice=choice;
 else if((s.contacts||[]).includes('Tay'))s.tayPrecinctFollowup={id,choice,createdAt:at,dueAt:at+20};
 return {...row,line:option.line}
}
export const tayCountyLines=s=>{const o=OPTIONS[s.countyPrecinctChoice];return o?[[ 'Mael',o.tay],['Tay',o.reply]]:[]};
export function tayPending(s){const p=s.tayPrecinctFollowup;return p&&Number(s.clock)>=p.dueAt&&OPTIONS[p.choice]?{id:'tay-precinct-'+p.id,from:'Tay',subject:'Checking in',text:'You told me about the station. '+OPTIONS[p.choice].reply}:null}
