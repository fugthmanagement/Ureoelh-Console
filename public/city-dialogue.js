// Resident conversation is an on-demand view of actual save-local identity,
// observed event facts, completed tasks, relationships and authored Buzz posts.
import {G,panel,say,save} from './city3d.js?v=323';
import './city-voice.js?v=323';
import {affiliationChoice} from './city-affiliations-core.js?v=323';
import {get,render,knownIds,factTitle} from './city-resident-facts.js?v=323';
import {isSAEClerk,saeAnswer,dayAt,roleOf,memoryIntro,MEMORY_LIMITS} from './city-resident-facts-core.js?v=323';
const now=()=>Number(G.s.clock)||0,record=id=>G.population?.records?.[id],memory=n=>G.population.memory(n.rid),name=id=>record(id)?.name||'a resident';
const personaOf=n=>n?.clerk?'employee':n?.persona||(/engineer|tech|math|repair/i.test(n?.job||'')?'geek':'resident');
const phoneReady=()=>G.devices?.canUsePhone?.()??!!G.s.phone;
function face(n){if(n?.g?.position){n.g.rotation.y=Math.atan2(G.hero.position.x-n.g.position.x,G.hero.position.z-n.g.position.z);n.wait=Math.max(n.wait||0,4)}}
function ready(n){return !!(!G.car&&!G.ride&&n?.g?.parent&&n.g.visible&&!n.down&&!n.dead&&!n.emergencyCase&&!n.vehicle&&!n.calling&&Number.isInteger(n.rid)&&record(n.rid)&&G.population.active.get(n.rid)===n.g&&n.g.position.distanceTo(G.hero.position)<5.5)}
function log(n,topic,text,fact=null){
 const id=n?.rid??n?.id;if(id==null)return text;
 const event={actorId:id,actorName:n.name||String(id),topic,text,persona:personaOf(n),factKey:fact?.key||null};
 G.events?.emit('dialogue',event);return text
}
function spokenPanel(n,title,text,choices,speech=text){const shown=panel(title,text,choices);if(shown!==false){const root=document.getElementById('panel'),body=root?.querySelector('p');G.voice?.speak({actorId:n?.rid??n?.id??n?.name,text:speech,channel:'dialogue',replace:true,repeat:true,guard:()=>!!(root&&!root.hidden&&body?.isConnected&&body.textContent===text)})}return shown}
function touch(n,topic,fact=null){
 const m=memory(n),before=Math.max(0,Number(m.playerChats)||0),last=m.lastPlayerChatAt;
 if(!before){m.playerMetAt=now();G.s.rep=(G.s.rep||0)+1}
 m.playerChats=Math.min(100000,before+1);m.lastPlayerChatAt=now();m.lastPlayerTopic=topic;if(fact)m.lastDiscussedFact=fact.key;
 if(!Number.isFinite(last)||now()-last>=18)G.population.remember(n.rid,'player-conversation',2);face(n)
}
function greeting(n){
 const m=memory(n),light=G.lighter?.line(n);if(light)return light;
 if(m.trust<-15&&(m.events||[]).some(e=>e.kind==='hurt-by-player'))return 'I remember what happened between us. Keep it brief.';
 return m.playerChats>0?'Hey, good to see you again. What’s on your mind?':'Hey. What’s on your mind?'
}
function dayAnswer(n){
 const facts=get(n.rid,'today'),f=facts.find(x=>['work','shopping','meeting','conversation','rain','lighter'].includes(x.kind))||facts[0];
 if(f)return {text:render(n.rid,f),fact:f};
 const task=G.residentAI?.getTask(n.rid),job=n.record?.job||record(n.rid).job;
 if(task&&['travel','performing','planned','blocked'].includes(task.phase)){
  const b=task.target?.businessId&&G.businessDirectory?.byId?.get(task.target.businessId),where=b?.name?' at '+b.name:'';
  if(task.kind==='work')return {text:task.phase==='performing'?'I am at work right now'+where+'.':'I am getting to my shift'+where+'. I have not finished it yet.'};
  if(task.kind==='errands')return {text:'I have errands to take care of'+where+'. Not done with them yet.'};
  if(task.kind==='home')return {text:'I am trying to get home.'};
  if(task.kind==='social')return {text:'I am considering meeting up with somebody.'};
 }
 return {text:job==='unemployed'||job==='retired'?'I am taking the day as it comes. Nothing particular to report yet.':`I work as a ${job}. No particular completed thing to report today.`}
}
function peopleAnswer(n){
 const m=memory(n),r=record(n.rid),rels=Object.entries(m.relations||{}).filter(([id,v])=>record(Number(id))&&((v.talks||0)+(v.conflicts||0)+(v.games||0)>0)).sort((a,b)=>(b[1].lastAt||0)-(a[1].lastAt||0));
 const household=G.population.records.filter(q=>q.id!==r.id&&q.household===r.household).slice(0,3).map(q=>q.name),out=[`I’m ${r.name}. I live in ${r.district}. ${r.job==='unemployed'?'I am between jobs.':r.job==='retired'?'I am retired.':r.job==='student'?'I am a student.':'I work as a '+r.job+'.'}`];
 if(rels.length){const [id,v]=rels[0],other=name(Number(id));out.push((v.talks||0)>0?`I know ${other}; we have talked ${v.talks} time${v.talks===1?'':'s'}.`:(v.conflicts||0)>0?`I have had a disagreement with ${other}.`:`I have played a game with ${other}.`)}
 if(household.length)out.push('My household includes '+household.join(', ')+'.');
 return {text:out.join(' '),links:[...new Set([...rels.slice(0,4).map(([id])=>Number(id)),...G.population.records.filter(q=>q.household===r.household&&q.id!==r.id).map(q=>q.id)])].slice(0,5)}
}
function postAnswer(n){
 const p=G.social?.profile?.(n.rid)?.posts?.[0];
 return p?{text:`I posted this from ${p.place||'Maverick City'}: “${p.caption}”`,post:p}:{text:'I have not put anything up on Buzz recently.'}
}
function relationshipAnswer(n){const m=memory(n),recent=m.crewMissions?.last,injury=get(n.rid,'incident').find(f=>f.kind==='injury'&&f.detail.source==='player'&&roleOf(f,n.rid)==='victim');
 if(injury)return {text:render(n.rid,injury),fact:injury};
 if(recent)return {text:recent.outcome==='completed'?"We finished the "+recent.target+" crew scenario together. I remember how you followed through.":"We agreed on "+recent.target+", but our scenario ended before completion. I remember that."};
 if(m.playerChats>0)return {text:`We have talked ${m.playerChats} time${m.playerChats===1?'':'s'}. I remember our conversations.`};
 return {text:'I do not remember us having a conversation before.'}
}
export function answer(n,topic='day',factKey=null){
 if(!n||!Number.isInteger(n.rid)||!record(n.rid))return {text:'I do not have a real record to share.'};
 if(factKey){const f=get(n.rid).find(x=>x.key===factKey)||get(n.rid,'legal').find(x=>x.key===factKey)||G.residentFacts?.memory(n.rid,factKey);return f?{text:render(n.rid,f),fact:f}:{text:'I do not have that event in my recent memory.'}}
 if(topic==='rumor'){const f=get(n.rid,'memories').find(x=>x.kind==='mistaken'),story=G.news?.mistakenFor(n.rid);return f?{text:render(n.rid,f),fact:f}:story?{text:story.kind==='mistaken-apparent'?'That is my name, but I am alive. They mixed up the names. Nobody verified that report.':'That is my name, but they mixed it up. I only remember witnessing a collision. I was not an involved driver, and the report did not verify identity.'}:{text:'I do not know about a radio story naming me.'}}
 if(topic==='memories'||topic==='news'){const f=get(n.rid,topic)[0];return f?{text:render(n.rid,f),fact:f}:{text:topic==='news'?'I have not listened to a local news report about an event recently.':'Nothing significant comes to mind that I personally remember.'}}
 if(topic==='day')return dayAnswer(n);if(topic==='people')return peopleAnswer(n);if(topic==='posts')return postAnswer(n);if(topic==='relationship')return relationshipAnswer(n);
 if(topic==='legal'){const f=get(n.rid,'legal')[0];return f?{text:render(n.rid,f),fact:f}:{text:'I do not have a citation or court event on my record to tell you about.'}}
 if(topic==='witness'){const f=get(n.rid,'incident').find(f=>roleOf(f,n.rid)==='witness');return f?{text:render(n.rid,f),fact:f}:{text:'I did not witness a particular incident I can tell you about. I do not want to repeat a rumour.'}}
 if(topic==='incident'){const f=get(n.rid,'incident')[0]||get(n.rid,'legal')[0]||get(n.rid,'memories').find(x=>roleOf(x,n.rid)==='witness'||x.kind==='collision'||x.kind==='injury');if(f)return {text:render(n.rid,f),fact:f};const post=G.social?.profile?.(n.rid)?.posts?.find(p=>['conflict','traffic','police','pursuit','emergency'].includes(p.kind));return post?{text:`I posted this when it happened around ${post.place}: “${post.caption}”`,post}:{text:'Nothing happened that I personally saw or was involved in. I would rather not make up a story.'}}
 return {text:'I am here if you want to talk.'}
}
function openProfile(id){if(!phoneReady())return say('Get a working smartphone to open Buzz.');if(G.hustle?.openBuzzProfile)return G.hustle.openBuzzProfile(id);G.hustle?.social?.('people')}
function linkedChoices(ids,n){return [...new Set(ids||[])].filter(id=>record(id)&&id!==n.rid).slice(0,4).map(id=>[`View ${name(id)} on Buzz`,()=>openProfile(id)])}
function ask(n,topic='day',key=null){
 if(!ready(n))return say('Move closer to speak to this resident.');
 const m=memory(n),before=m.lastDiscussedFact,at=now(),recent=Number.isFinite(m.lastMemoryTalkAt)&&at-m.lastMemoryTalkAt<MEMORY_LIMITS.conversationCooldown;if(topic==='rumor')G.residentFacts?.noticeMistaken?.(n.rid);let out=answer(n,topic,key);
 if(!key&&recent&&out.fact?.key===before&&['incident','memories','news'].includes(topic)){const f=get(n.rid,topic).find(q=>q.key!==before);if(f)out=answer(n,topic,f.key)}
 touch(n,topic,out.fact);let intro='';if(out.fact){m.memoryTalkCount=(Math.max(0,Number(m.memoryTalkCount)||0)+1)%100000;m.lastMemoryTalkAt=at;if(before===out.fact.key)intro=memoryIntro(out.fact,n.rid,m.memoryTalkCount)}const text=log(n,topic,intro+out.text,out.fact),choices=[];
 if(out.fact){const f=out.fact,known=new Set(knownIds(n.rid));if(f.kind!=='news')choices.push(...linkedChoices(f.participants.filter(x=>x.id!==n.rid&&(roleOf(f,n.rid)!=='witness'||known.has(x.id))).map(x=>x.id),n));const post=G.social?.state?.posts?.find(p=>p.key===f.key&&(p.author===n.rid||known.has(p.author)));if(post)choices.push(['See the actual Buzz post by '+name(post.author),()=>openProfile(post.author)]);for(const linked of G.residentFacts?.related(n.rid,f)||[])choices.push(['Related memory: '+factTitle(linked),()=>ask(n,'memories',linked.key)])}
 if(out.links)choices.push(...linkedChoices(out.links,n));
 if(out.post)choices.push(['Open their Buzz profile',()=>openProfile(n.rid)]);
 const topicFacts=topic==='news'||topic==='memories'?get(n.rid,topic):topic==='incident'||topic==='witness'?get(n.rid,'incident'):topic==='legal'?get(n.rid,'legal'):get(n.rid,'today');
 if(['incident','witness','legal','day','memories','news'].includes(topic))for(const f of topicFacts.filter(f=>f.key!==out.fact?.key&&(topic!=='witness'||roleOf(f,n.rid)==='witness')).slice(0,4))choices.push([`Tell me about: ${factTitle(f)} · Day ${f.day}`,()=>ask(n,topic,f.key)]);
 choices.push(['Back to conversation',()=>openResident(n)]);spokenPanel(n,n.name,text,choices);save();return out
}
function number(n){
 if(!ready(n))return say('Move closer to ask for their number.');if(!phoneReady())return say('Get a working smartphone to save resident contacts.');const list=G.s.contacts??=[],links=G.s.contactResidentIds??={};
 if(links[n.name]===n.rid||list.includes(n.name)&&links[n.name]==null){links[n.name]=n.rid;G.contactsBook?.remember({id:n.rid,name:n.name,...G.contactsBook.place(),channel:'number'});save();return say('You already have '+n.name+' in contacts.')}
 if(!list.includes(n.name))list.push(n.name);links[n.name]=n.rid;G.contactsBook?.remember({id:n.rid,name:n.name,...G.contactsBook.place(),channel:'number'});G.population.remember(n.rid,'shared-contact',3);save();say(n.name+' saved in your phone'+(G.dialer?.numberFor?.(n.rid)?' · '+G.dialer.numberFor(n.rid):'.'))
}
function circleTalk(n){if(!ready(n))return say('Move closer to talk.');const a=G.affiliations;if(!a)return;const m=memory(n),choice=affiliationChoice(G.s,n.rid,{talks:m.playerChats||0,trust:m.trust||0}),crew=a.crews.find(c=>c.id===choice.crew),mine=a.crews.find(c=>c.id===choice.current);if(!crew)return ask(n,'people');if(!choice.eligible)return panel(n.name,'We barely know each other. Let’s talk a little more first.',[['Talk about the day',()=>ask(n,'day')]]);a.reveal(n.rid);const opts=[];if(!mine)opts.push(['Choose '+crew.name+' as your fictional affiliation',()=>{if(!ready(n)||a.of('player'))return;if(!affiliationChoice(G.s,n.rid,{talks:m.playerChats||0,trust:m.trust||0}).eligible)return;a.assign('player',crew.id);a.remember('player',n.rid,'cooperation');say('Your affiliation: '+crew.name);save();}]);else if(mine.id===crew.id)opts.push(['Leave this circle',()=>{if(!ready(n)||a.of('player')!==crew.id)return;a.assign('player',null);a.remember('player',n.rid,'deescalation');say('You chose to remain independent.');save()}]);opts.push(['Keep talking',()=>openResident(n)]);panel(n.name+' · '+crew.name,mine?mine.id===crew.id?'We’re in the same circle. Your choices are still your own.':'You are with '+mine.name+'. We don’t have to agree to talk.':'That is the circle I know. You can stay independent or choose this fictional affiliation. No favor or initiation is required.',opts)}
function openResident(n){
 if(!ready(n))return say('Move closer to talk.');
 face(n);
 const choices=[['How’s your day?',()=>ask(n,'day')],['What happened?',()=>ask(n,'incident')],['What did you witness?',()=>ask(n,'witness')],['Anything you remember from before?',()=>ask(n,'memories')],['Hear anything on the news?',()=>ask(n,'news')],...(G.news?.mistakenFor(n.rid)||get(n.rid,'memories').some(f=>f.kind==='mistaken')?[['Ask about the radio rumor naming them',()=>ask(n,'rumor')]]:[]),['Any tickets or court dates?',()=>ask(n,'legal')],['Tell me about yourself / who you know',()=>ask(n,'people')],['Have we met before?',()=>ask(n,'relationship')],['Any recent Buzz posts?',()=>ask(n,'posts')],['Get their number',()=>number(n)],['Open / follow their Buzz account',()=>openProfile(n.rid)],...(G.affiliations?.of(n.rid)?[['Talk about their circle',()=>circleTalk(n)]]:[]),...(G.lighter?.choices(n)||[]),...(G.homeLife?.talkChoices(n)||[]),...(G.side?.partnerTalkChoices?.(n)||[]),...(G.onlineEncounters?.talkChoices?.(n)||[]),...(G.marketplace?.talkChoices(n)||[]),...(G.callouts?.talkChoices(n)||[])];
 spokenPanel(n,n.name,greeting(n),choices)
}
// S.A.E. is a clerk-only running joke, with persistent per-employee ask count.
const saeQuestion='What does S.A.E. actually stand for?';
export function line(topic,actor={}){
 if(topic==='sae.ask')return saeQuestion;
 if(topic==='sae.explain'){const joke=saeAnswer(G.s,actor);return joke?log(actor,topic,joke.text):'Ask the salesperson at S.A.E. Electronics.'}
 if(Number.isInteger(actor.rid)&&record(actor.rid))return topic==='ambient'?greeting(actor):answer(actor,'day').text;
 return 'Hey. What’s on your mind?'
}
export function exchange(topic,asker,responder){if(topic==='sae.explain'&&!isSAEClerk(responder))return 'Ask the salesperson at the S.A.E. counter.';const q=saeQuestion,a=line(topic,responder);G.events?.emit('dialogue.exchange',{actorId:String(asker?.id??'player'),actorName:asker?.name||'Player',topic,question:q,response:a,responderId:String(responder?.id??'unknown'),responderName:responder?.name||'Resident'});return (asker?.name||'You')+': “'+q+'”\n'+(responder?.name||'Salesperson')+': “'+a+'”'}
function saeChoices(clerk,opts={}){if(!isSAEClerk(clerk))return [];const askClerk=()=>{const text=exchange('sae.explain',{id:'player',name:'You'},clerk),choices=[['Ask for another explanation',askClerk]];const back=typeof opts==='function'?opts:opts.reopen;if(back)choices.push(['Back to electronics shop',back]);else if(G.devices?.openShop)choices.push(['Back to electronics shop',()=>G.devices.openShop({title:'S.A.E. Electronics',clerk})]);spokenPanel(clerk,clerk.name||'S.A.E. salesperson',text,choices,text.split('\n').at(-1).replace(/^.*?:\s*“|”$/g,''));save()};return [['Ask what S.A.E. stands for',askClerk]]}
export const topics=['day','incident','witness','legal','people','relationship','posts','memories','news','rumor','sae.explain'];
G.dialogue={line,exchange,answer,ask,openResident,saeChoices,persona:personaOf,topics};
