/* Persistent NPC-to-player and NPC-to-NPC memory, contextual dialogue and relationship reconciliation. */
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),C=()=>root.MurimCore;
 const LINES={
  island:[
   'The shoreline changes with the tide. Watch the boats; they bring news before the messengers do.',
   'The five settlements are villages, not cities. Each banner marks a village council and its people.',
   'The forest paths are safer in daylight. At night, even familiar ground can hide a predator.',
   'The outer isles are not empty. Scouts report strange beasts and old shrines beyond the reefs.',
   'I have walked this coast since childhood. The old watchtower marks the safest path inland.',
   'A storm can erase footprints, but it cannot hide smoke from a village that has been attacked.',
   'The island has quiet places where a cultivator can listen to the wind and recover.',
   'If you want to know who rules a shore, ask the ferryman who collects its tolls.'
  ],
  faction:[
   'A banner is only cloth. A faction is the people who keep faith with it when the fighting turns bad.',
   'Your orders travel farther when your disciples trust the reason behind them.',
   'A village remembers who defended its gates and who only arrived to collect tribute.',
   'Mainland houses are watching the island. They measure our strength by how well we protect one another.',
   'A faction without a storehouse will starve before its enemies need to draw a sword.',
   'A good commander knows which disciples should guard, gather, scout, or rest.',
   'The strongest banner is the one that still has people standing beneath it after a defeat.',
   'Do not confuse a captured camp with a loyal village. Occupation takes time and care.'
  ],
  cultivation:[
   'Cultivation is not only power. Breath, discipline, and a steady mind keep the meridians from tearing.',
   'A breakthrough changes the way people read your aura. Some will bow; others will test you.',
   'A martial root shapes the path, but a good teacher can still change a disciple’s future.',
   'Do not mistake a high realm for mastery. Timing and technique decide many fights.',
   'The meridians respond to patience. Forcing a breakthrough can cost more than waiting.',
   'Some roots favor a weapon, others a movement art. Your path should fit your nature.',
   'A teacher can open a door, but only the disciple can walk through it.',
   'When your Qi is exhausted, technique and positioning matter more than raw strength.'
  ],
  reputation:[
   'People compare what you promise with what they see you do. A single gift cannot erase a broken oath.',
   'I remember the help you gave. I also remember the fear you caused. Both shape my judgment.',
   'Reputation travels through families and factions. A stranger may know your deeds before meeting you.',
   'Trust grows from repeated choices. Force can win obedience, but it cannot make loyalty sincere.',
   'A person may join your faction and still disagree with you. Watch their actions over time.',
   'I have seen generous leaders lose trust because they never kept their promises.',
   'If you want my loyalty, show me how you treat people who cannot reward you.',
   'A reputation earned in one village can follow you to every other settlement.'
  ],
  danger:[
   'Keep an eye on the road. Raiders often test a village before committing their strongest fighters.',
   'If a companion falls, protect the body. The living remember who returned for them.',
   'A hostile aura nearby can turn a quiet meeting into a challenge. Do not ignore the warning signs.',
   'The safest route is not always the shortest. Broken walls and steep ground can trap a pursuer.',
   'A wounded fighter is not helpless. Give them room to recover before asking them to prove themselves.',
   'Bandits watch the roads between villages. Travel with someone who knows the terrain.',
   'A broken banner invites challengers. A guarded banner tells them the village is awake.',
   'Some dangers wear a friendly face. Listen to what people say about one another.'
  ],
  family:[
   'My relatives speak of the old peninsula wars. Their stories change, but the names never do.',
   'People are not isolated. A decision against one person can reach their siblings, teacher, and village.',
   'If you protect someone close to me, I will hear of it. If you harm them, I will hear of that too.',
   'A family may disagree with its leader. Do not assume one person speaks for every relative.',
   'My teacher taught me to keep a record of every promise. Memory is a kind of inheritance.',
   'A sibling may choose a different sect, but that does not mean the family bond is gone.',
   'The people I trust are the ones who stood beside me when our village had nothing.',
   'If you make an enemy of my family, do not expect me to forget it after one apology.'
  ],
  trade:[
   'Merchants remember fair prices. They also warn one another about people who take goods without paying.',
   'Silver keeps a settlement running, but food, timber, and medicine decide whether it survives a siege.',
   'Bring resources to the village storehouse instead of stripping every nearby grove.',
   'The market changes when boats arrive. Ask again after the next convoy.',
   'A convoy can bring rare manuals, medicine, or trouble. Check the harbor after a few days.',
   'Timber is valuable when a village needs roofs, boats, fences, and new banners.',
   'Herbs lose value when they spoil. Store them properly or turn them into medicine.',
   'Silver is useful, but a faction that cannot feed its people is already in debt.'
  ]
 };
 const TOPICS=[['island','Ask about the island'],['faction','Ask about factions'],['cultivation','Ask about cultivation'],['reputation','Ask what they think of you'],['danger','Ask about nearby danger'],['family','Ask about family and allies'],['trade','Ask about trade']];
 function init(s){s.npcRelations=s.npcRelations||{};for(const n of s.npcs||[]){n.memory=Array.isArray(n.memory)?n.memory:[];n.socialMemory=Array.isArray(n.socialMemory)?n.socialMemory:[]}const society=root.MurimSociety;if(society&&typeof society.join==='function'&&!society.__dialogueJoinWrapped){const original=society.join;society.join=function(state,n,force){const ok=original.call(this,state,n,force);if(ok){relation(state,n,force?0:10,force?'Was forced into a faction':'Voluntarily joined a faction');const floor=force?45:60;if((n.relationship||0)<floor){n.relationship=floor;n.relation=floor}n.hostile=false;if(n.genesis)n.genesis.threat=0}return ok};society.__dialogueJoinWrapped=true}return s.npcRelations}
 function remember(n,event,details=''){if(!n)return;n.memory=n.memory||[];n.memory.unshift({day:0,event:String(event).slice(0,100),details:String(details).slice(0,160)});n.memory=n.memory.slice(0,24)}
 function relation(s,n,delta,reason){const before=clamp(Number(n.relationship)||0,0,100),after=clamp(before+delta,0,100);n.relationship=after;n.relation=after;n.reputation=clamp((Number(n.reputation)||50)+delta*.6,0,100);s.reputation=clamp((Number(s.reputation)||0)+delta*.12,0,100);if(n.school!=null){s.factionRelations=s.factionRelations||{};s.factionRelations[n.school]=clamp((Number(s.factionRelations[n.school])||0)+delta*.25,0,100)}remember(n,reason,'relationship '+before+' → '+after);return after-before}
 function context(s,n,topic){
  const school=root.MurimLife?.schools?.[n.school],faction=n.factionName||n.memberOf||school?.name||'an independent school';
  const rep=Number(n.relationship??n.relation??0),trust=rep>=70?'trusting':rep>=35?'cautious':'wary';
  const profession=n.profession||'traveler',goal=n.genesis?.goal||'wandering',hostile=!!n.hostile;
  let pool=(LINES[topic]||LINES.island).slice();
  if(topic==='faction'&&n.kind==='local')pool.push('Our village council is not the same as the mainland court. We choose our own banner.');
  if(topic==='trade'&&/Merchant|Herbalist/.test(profession))pool.push('I trade for a living. Pay fairly and I will remember you as a reliable customer.');
  if(topic==='danger'&&hostile)pool.push('You are the danger I am watching. Give me a reason not to draw my weapon.');
  if(topic==='reputation'&&trust==='trusting')pool.push('You have earned some of my trust. Keep your word and it will deepen.');
  if(topic==='reputation'&&trust==='wary')pool.push('I have not forgotten our past. Your next actions matter more than another speech.');
  if(topic==='family'&&n.genesis?.relatives?.length)pool.push('My family is close. I will remember how you treat '+n.genesis.relatives.length+' of my relatives.');
  const seed=(s.day||1)*31+(n.id||0)*17+(n.talkCount||0)*13;return {pool,faction,profession,goal,rep,trust,seed};
 }
 function ask(s,n,topic='island'){
  if(!n||!C()?.living(n))return{ok:false,text:'There is no living person to speak with.'};
  init(s);const q=context(s,n,topic),line=q.pool[Math.abs(q.seed)%q.pool.length];n.talkCount=(n.talkCount||0)+1;
  const memory=n.memory[0];const follow=q.rep>=55?' I remember that you have treated me well.':q.rep<15?' I am still wary of you.':' I am still deciding what to make of you.';
  const text=line+' I am '+q.profession.toLowerCase()+' of '+q.faction+'. My current concern is '+q.goal.toLowerCase()+'.'+(topic==='reputation'?follow:'');
  n.dialogue=text;remember(n,'Talked about '+topic,text);return{ok:true,text,relationship:q.rep,trust:q.trust};
 }
 function act(s,n,kind,amount=0){
  if(!n||!C()?.living(n))return{ok:false,reason:'This person cannot respond'};
  if(kind==='gift'){if(!Number.isFinite(amount)||amount<1||s.silver<amount)return{ok:false,reason:'Not enough silver'};s.silver-=amount;relation(s,n,Math.min(14,2+amount*.45),'Received a silver gift');n.dialogue=amount>=20?'This is generous. I will remember this kindness.':'Thank you. I will remember the gesture.';return{ok:true,message:n.dialogue}}
  if(kind==='rescue'){relation(s,n,14,'Was rescued by the player');n.dialogue='You came back for me. I will remember that.';return{ok:true,message:n.dialogue}}
  if(kind==='teach'){relation(s,n,6,'Received cultivation teachings');n.dialogue='I will reflect on what you taught me.';return{ok:true,message:n.dialogue}}
  return{ok:false,reason:'Unknown relationship action'};
 }
 function tick(s,dt){
  if(!s||s.soul)return;init(s);s.dialogueClock=(s.dialogueClock||0)+dt;if(s.dialogueClock<5)return;s.dialogueClock=0;
  for(const id of s.followers||[]){const f=s.npcs.find(x=>x.id===id);if(f){if((f.relationship||0)<45)f.relationship=45;if((f.relation||0)<f.relationship)f.relation=f.relationship;f.hostile=false}}
  const living=s.npcs.filter(n=>C()?.living(n)&&n.arrived);
  for(let i=0;i<living.length;i++)for(let j=i+1;j<living.length;j++){
   const a=living[i],b=living[j];if(Math.hypot(a.x-b.x,a.z-b.z)>7)continue;
   const key=[a.id,b.id].sort((x,y)=>x-y).join(':');if(s.npcRelations[key])continue;
   const same=(a.factionId&&a.factionId===b.factionId)||(a.school===b.school),event=same?'Recognized a fellow faction member':'Met another island resident';
   s.npcRelations[key]={a:a.id,b:b.id,day:s.day||1,relation:same?12:0,lastEvent:event};
   a.socialMemory.unshift({other:b.id,event,day:s.day||1});b.socialMemory.unshift({other:a.id,event,day:s.day||1});
   a.socialMemory=a.socialMemory.slice(0,16);b.socialMemory=b.socialMemory.slice(0,16);
  }
 }
 function render(c,env){
  const {s,n,tell,save,redraw}=env,el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
  c.append(el('b','CONVERSATION · PERSONAL MEMORY'));
  c.append(el('p','Their answers reflect their role, faction, current goal, relationships and remembered events.'));
  for(const [topic,label] of TOPICS){const b=el('button',label);b.onclick=()=>{const r=ask(s,n,topic);tell(r.text||r.reason);save();redraw()};c.append(b)}
  const m=n.memory||[];if(m.length){c.append(el('small','REMEMBERED EVENTS'));for(const x of m.slice(0,5))c.append(el('p','• '+x.event+(x.details?' — '+x.details:'')))}
  const social=n.socialMemory||[];if(social.length){c.append(el('small','PEOPLE THEY REMEMBER'));for(const x of social.slice(0,4)){const other=s.npcs.find(v=>v.id===x.other);c.append(el('p',(other?.name||'Unknown person')+' · '+x.event))}}
 }
 root.MurimDialogue={init,remember,relation,ask,act,tick,render,topics:TOPICS};
})(window);
