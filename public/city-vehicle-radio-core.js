// Fictional local stations. Existing music is the bundled CC0 catalog only.
// Original story scripts and public-world event summaries do not copy broadcasts.
export const STATIONS=Object.freeze([
{id:'off',name:'Radio off',dial:'OFF',color:'#a7adb7',icon:'○',detail:'Silence'},
{id:'city',name:'Block FM',dial:'98.3',color:'#e3b06d',icon:'♪',detail:'Street grooves',tracks:[2,9,11,14,15,16,17]},
{id:'coast',name:'Coastline',dial:'102.7',color:'#57c3c4',icon:'≈',detail:'Coastal cruising',tracks:[3,4,6,8,10,13,20]},
{id:'night',name:'After Hours',dial:'94.1',color:'#b29cfa',icon:'☾',detail:'Late-night lo-fi',tracks:[1,5,7,12,18,19]},
{id:'news',name:'What I Told You News',dial:'880 AM',color:'#e9d37b',icon:'▤',detail:'Local reporting'},
{id:'talk',name:'Outside the Lines',dial:'107.5',color:'#f08e86',icon:'☏',detail:'Calls and interviews'}]);
export const SCRIPTS=Object.freeze({
news:[
[{actor:'Nia Vale',text:'This is What I Told You News. I am Nia Vale. Our newsroom follows calls, traffic and community events across Maverick, Verdant and Ashen.'},{actor:'Nia Vale',text:'A quick reminder to our listeners: a busy road is not a race. Give the people responding to emergencies room to do their jobs.'}],
[{actor:'Nia Vale',text:'This hour we are taking a look at life beyond downtown. The county road network connects small communities to shops, workplaces and the capital.'},{actor:'Milo Reed',text:'If you live outside the city, you know the trip to town is a part of the day. I always tell people to plan for the weather and leave a little early.'}],
[{actor:'Nia Vale',text:'You are listening to What I Told You News. No confirmed new stories at this moment. We will bring you updates as reports reach our newsroom.'}],
[{actor:'Nia Vale',text:'Our community desk is open. We are interested in the little stories too. The neighbor who helped out, the shop opening, the busker who made your evening.'}],
],
talk:[
[{actor:'Damon Parks',text:'Outside the Lines. I am Damon Parks. Caller, you are on. What is the one thing the city needs more of?'},{actor:'Rae',text:'Benches. Every time I am waiting for my cousin, there is nowhere to sit.'},{actor:'Damon Parks',text:'Finally. Somebody with a plan I can understand. More benches, less speeches.'}],
[{actor:'Damon Parks',text:'We have county mechanic Felix with us. How is life in the shop?'},{actor:'Felix',text:'People bring me a truck and say it makes a noise. Then it refuses to make the noise when I drive it.'},{actor:'Damon Parks',text:'The truck is innocent until proven guilty.'}],
[{actor:'Damon Parks',text:'Next caller. You moved to the coast, right?'},{actor:'Rae',text:'Yeah. Everybody asks if I live on vacation. No. I still have to wash dishes.'},{actor:'Damon Parks',text:'A beautiful ocean view does not do the dishes. Good point.'}],
[{actor:'Damon Parks',text:'Today we are talking Sunday drives. Where are you heading?'},{actor:'Felix',text:'Anywhere the phone stops asking me if I am almost there. Windows down, take my time.'},{actor:'Damon Parks',text:'That is a proper answer. We will be back after a short break.'}],
[{actor:'Damon Parks',text:'You ever open the fridge three times and expect something new? I do that with the traffic map every morning.'},{actor:'Rae',text:'Damon, please get a hobby.'},{actor:'Damon Parks',text:'This is my hobby. Apparently it has a microphone.'}]
]});
export const NEWS_LINES=Object.freeze({
collision:'A road collision has been reported. Drivers in the affected area should allow emergency crews space.',
pedestrian:'A pedestrian incident has been reported. Details are still being verified.',
fire:'Fire crews have received a call. Officials have not released further details.',
medical:'Medical responders have received a request for assistance. No further details are confirmed.',
law:'Police are responding to an incident. The report is preliminary and no conclusions have been announced.',
custody:'Police have reported a detention following an incident. Further details are pending.',
activity:'Our community desk has received a report of street activity in the area.'
});
export const regionStation=county=>county==='ashen'?'night':county==='verdant'?'coast':'city';
export function eventStory(type,event,place,time=Date.now()){
 let kind;if(type==='traffic-incident'){if(['collision','collision-cluster'].includes(event.kind))kind='collision';else if(event.kind==='pedestrian-collision')kind='pedestrian'}
 else if(type==='emergency-call'&&event.state==='reported')kind=event.service==='Fire'?'fire':event.service==='EMS'?'medical':null;
 else if(type==='law-mission'&&event.state==='incident')kind='law';
 else if(type==='npc-police-custody'&&event.state==='detained-at-scene')kind='custody';
 else if(type==='world-activity'&&event.state==='nearby')kind='activity';
 if(!kind)return null;
 const p=event.position||event,where=String(place||'Maverick County').slice(0,80),key=kind+':'+where+':'+Math.round((p.x||0)/25)+':'+Math.round((p.z||0)/25);
 return {key,kind,where,time,actor:'Nia Vale',text:'From our '+where+' desk. '+NEWS_LINES[kind],fallback:NEWS_LINES[kind]};
}
