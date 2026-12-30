// Shared reusable dialogue bank for Maverick City. Persona/topic selection avoids immediate repeats.
import {G} from './city3d.js?v=303';
const BANK={
 ambient:[
  {id:'amb-01',personas:['resident','employee','geek'],text:'City changed since you were last around. Keep your eyes open.'},
  {id:'amb-02',personas:['resident','customer'],text:'You hear the court has day work if you need a little cash?'},
  {id:'amb-03',personas:['geek','employee'],text:'Everybody wants the newest phone. Nobody wants to read the manual.'},
  {id:'amb-04',personas:['resident'],text:'Weather is turning later. Grab an umbrella before you get caught out.'},
  {id:'amb-05',personas:['resident','customer'],text:'Keep your head down. People remember how you move around here.'},
  {id:'amb-06',personas:['geek'],text:'I was explaining a perfectly normal circuit diagram. They called it nerd stuff.'},
  {id:'amb-07',personas:['employee'],text:'Long shift, short lunch. You know how it goes.'},
  {id:'amb-08',personas:['resident','customer'],text:'You looking for something, or just taking in the neighborhood?'}
 ],
 followup:[
  {id:'follow-01',personas:['resident','customer'],text:'Stay up out here. This city has a long memory.'},
  {id:'follow-02',personas:['geek'],text:'If it has a circuit board, I can probably fix it. Probably.'},
  {id:'follow-03',personas:['employee'],text:'Come back when you need something. I will be around.'}
 ],
 'sae.ask':[
  {id:'sae-q1',personas:['resident','customer','geek','employee'],text:'Hold on. What does S.A.E. actually stand for?'},
  {id:'sae-q2',personas:['resident','customer','geek'],text:'Why is the electronics shop called S.A.E.? Is that an acronym or an attitude?'},
  {id:'sae-q3',personas:['employee','geek'],text:'I have worked here a minute and still want to know who approved that name.'}
 ],
 'sae.explain':[
  {id:'sae-a1',personas:['geek','employee'],text:'Smart Ass Electronic. The founder was a mathematician who tried to prove every circuit had a personality. His equation apparently ended with an attitude problem.'},
  {id:'sae-a2',personas:['geek'],text:'Smart Ass Electronic. The founder used to explain voltage with imaginary numbers, then tell customers the device was smarter than they were. Classic mathematician behavior.'},
  {id:'sae-a3',personas:['geek','employee'],text:'Smart Ass Electronic. He said S.A.E. was the sum of Smart design, Applied electronics, and an Excess of attitude. Nobody has checked his math.'},
  {id:'sae-a4',personas:['employee'],text:'It means Smart Ass Electronic. The founder was a math guy. He said the name was mathematically inevitable. We stopped asking follow-up questions.'},
  {id:'sae-a5',personas:['resident','customer'],text:'Smart Ass Electronic. I asked the technician once and got a ten-minute lecture about resistance. I just wanted a charger.'},
  {id:'sae-a6',personas:['resident'],text:'Smart Ass Electronic. Honestly, I think the founder just liked messing with people.'},
  {id:'sae-a7',personas:['geek'],text:'Smart Ass Electronic. The founder claimed the initials formed a stable acronym under Boolean reduction. That is not how naming works, but he had a whiteboard.'},
  {id:'sae-a8',personas:['employee','customer'],text:'Smart Ass Electronic. We sell phones and fix electronics. The name is a warning label, basically.'}
 ]
};
const personaOf=a=>{if(a?.persona)return a.persona;const j=String(a?.job||'').toLowerCase();return /engineer|tech|math|program|scient|repair/.test(j)?'geek':/clerk|employee|service|sales/.test(j)?'employee':'resident'};
const seen=(a,t)=>{a.dialogueHistory??={};return a.dialogueHistory[t]??=[]};
function record(topic,a,item){const id=String(a?.id??a?.rid??a?.name??'unknown'),event={actorId:id,actorName:a?.name||id,topic,lineId:item.id,text:item.text,persona:personaOf(a)};G.events?.emit('dialogue',event);const tools=globalThis.Genesis?.tools;if(tools){try{const w=tools.init(G.genesisState||(G.genesisState={}));tools.run('entity.ensure',w,{id,name:event.actorName,traits:{persona:event.persona}});tools.run('memory.record',w,{id,event:{type:'dialogue',topic,lineId:item.id,text:item.text}})}catch{}}return item.text}
export function line(topic,actor={}){const pool=BANK[topic]||BANK.ambient,p=personaOf(actor),h=seen(actor,topic);let a=pool.filter(x=>x.personas.includes(p)&&!h.includes(x.id));if(!a.length){h.length=0;a=pool.filter(x=>x.personas.includes(p))}const item=a[Math.floor(Math.random()*a.length)]||pool[0];h.push(item.id);if(h.length>12)h.shift();return record(topic,actor,item)}
export function exchange(topic,asker,responder){const q=line('sae.ask',asker),a=line(topic,responder);G.events?.emit('dialogue.exchange',{actorId:String(asker?.id??asker?.name??'player'),actorName:asker?.name||'Player',topic,question:q,response:a,responderId:String(responder?.id??responder?.name??'unknown'),responderName:responder?.name||'Resident'});return(asker?.name||'You')+': “'+q+'”\n'+(responder?.name||'Resident')+': “'+a+'”'}
export const topics=Object.keys(BANK);G.dialogue={line,exchange,persona:personaOf,topics};
