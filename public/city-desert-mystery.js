// Original fictional roadside character. His theories are opinions, never
// evidence or factual claims about the real world. Public news is read-only.
import * as T from './vendor/three.module.js';
import {STORY_RELEASE_DATE} from './city-calendar.js?v=320';
const SITE=Object.freeze({x:-562,z:-880,county:'ashen',name:'Weather Listener’s roadside camp'}),KEY='desert-mystery',near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function installDesertMystery({G,solids,person,walk,move,say,panel,save}){
 let actor=null,art=null,journalMesh=null,lastSave=null,scan=0,journalTick=0;const cube=new T.BoxGeometry(1,1,1),mats=new Map(),ground=(x,z)=>G.landHeight?.(x,z)||0;
 const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.88}));return mats.get(c)};
 const state=()=>{const s=G.s.desertMystery??={visits:0,lastTalk:null,topics:{}};s.topics??={};s.entries=Array.isArray(s.entries)?s.entries.slice(-12):[];return s};
 function buildArt(){
  if(art)return art;const root=new T.Group();root.name=SITE.name;const b=(c,x,z,y,w,h,d)=>{const q=new T.Mesh(cube,mat(c));q.position.set(SITE.x+x,ground(SITE.x+x,SITE.z+z)+y,SITE.z+z);q.scale.set(w,h,d);root.add(q);return q};
  const ox=-2.9,oz=-1.4;b('#665d4a',ox,oz,.37,1.45,.74,.78);b('#a6a094',ox,oz,.78,1.50,.11,.81);
  b('#5b6a6d',ox-.30,oz,.98,.42,.29,.26);b('#b6c3ba',ox-.49,oz+.06,1.03,.04,.16,.12);b('#394749',ox-.25,oz-.075,1.24,.024,.40,.024);
  journalMesh=b('#d9d0ad',ox+.45,oz,.88,.38,.08,.31);journalMesh.name='Weather Listener’s physical field notebook';journalMesh.rotation.y=.12;G.cityFixtures?.registerObject?.({id:KEY+':notebook',type:'container',mesh:journalMesh,passive:true,actions:{inspect:{label:'Read roadside journal',duration:.2,run:a=>{if((a?.g||a)!==G.hero)return false;return readJournal()}}}});for(let i=0;i<3;i++)b('#544e43',ox+.45,oz-.09+i*.06,.93,.26,.015,.012);
  b('#a7936a',ox+.90,oz+1.65,.25,.48,.50,.50);b('#6b624f',ox+.90,oz+1.65,.55,.58,.11,.58);
  // Small field notebook and radio occupy a physical table, not a fake
  // hidden wall. The nearest road and all adjacent paths stay traversable.
  solids.push({x:SITE.x+ox,z:SITE.z+oz,w:.75,d:.41});art=root;return root;
 }
 function clear(){if(!actor)return;G.population?.release(actor.g);actor.g.removeFromParent();const i=G.people?.indexOf(actor);if(i>=0)G.people.splice(i,1);actor=null}
 function add(){
  if(actor||!G.people||!G.population||G.isWater?.(SITE.x,SITE.z)||G.blocked?.(SITE.x,SITE.z,.45))return;
  const previous=G.s.populationBindings?.[KEY];if(Number.isInteger(previous)&&G.population.memory(previous).deceased)return;
  const g=person('#8c7550',{pants:'#575e55',shoe:'#3e3834',hairColor:'#b0aca2',hairStyle:'Short curls'});g.name='Weather Listener · fictional resident';g.position.set(SITE.x,ground(SITE.x,SITE.z),SITE.z);g.rotation.y=1.6;
  const n={g,generic:true,squat:true,hp:100,speed:1,goal:'Watch the desert weather',activityOverride:KEY,wait:0};
  const stable=Number.isInteger(previous)?previous:398;const options={key:KEY,role:'civilian',preferredId:stable,strictPreferred:Number.isInteger(previous)};
  if(!G.population.bind(n,options)){g.removeFromParent();return}
  // A fixed resident key reserves this real identity for this camp in saves.
  n.alias='The Weather Listener';n.record=G.population.records[n.rid];G.people.push(n);actor=n;save();
 }
 function live(){return actor&&actor.g?.parent===G.scene&&actor.g.visible&&!actor.dead&&!actor.down&&!actor.angry&&!actor.emergencyCase&&!G.population?.memory?.(actor.rid)?.deceased}
 function accessible(){return live()&&!G.car&&!G.ride&&!G.doorBusy&&near(G.hero.position,actor.g.position)<2.65&&Math.abs(G.hero.position.y-actor.g.position.y)<1.6&&G.los?.(G.hero.position,actor.g.position)!==false}
 function mark(topic){const s=state();s.topics[topic]=(s.topics[topic]||0)+1;s.lastTalk=Number(G.s.clock)||0;s.lastDate=G.calendar?.now?.().dateKey||STORY_RELEASE_DATE;G.population?.remember?.(actor.rid,'weather-listener-'+topic,1);save();return s}
 function options(){return [
  ['What do you think is happening?',()=>open('theory')],...(G.onlineMode?[]:[['How do you know my release date?',()=>open('release')]]),
  ['What did you actually witness?',()=>open('witness')],['What has been reported on the radio?',()=>open('news')],['Read the notebook',()=>open('notebook')]]}
 function journalAccessible(){return !!(journalMesh?.parent&&art?.parent&&!G.car&&!G.ride&&!G.doorBusy&&near(G.hero.position,journalMesh.position)<1.8&&Math.abs(G.hero.position.y-journalMesh.position.y)<1.6)}
 function collectJournal(){
  if(!live())return;const s=state(),now=Number(G.s.clock)||0;if(Number.isFinite(s.lastJournalAt)&&now-s.lastJournalAt<40)return;
  const known=new Set(s.entries.map(q=>q.key)),seen=(G.residentFacts?.get?.(actor.rid,'incident')||[]).filter(q=>q.witnesses?.includes(actor.rid)&&!known.has('w:'+q.key)).at(0),publicItem=(G.news?.recent?.()||[]).find(q=>(q.bulletinId||q.sourceRef)&&q.text&&!known.has('n:'+(q.bulletinId||q.sourceRef)));
  let entry;
  if(seen)entry={key:'w:'+seen.key,kind:'Witnessed fact',at:Number(seen.at)||now,text:String(G.residentFacts.render(actor.rid,seen)).slice(0,420)};
  else if(publicItem)entry={key:'n:'+String(publicItem.bulletinId||publicItem.sourceRef).slice(0,120),kind:'Public report · not personally witnessed',at:Number(publicItem.gameClock)||now,text:String(publicItem.text).slice(0,420)};
  if(!entry)return;s.entries.push(entry);s.entries=s.entries.slice(-12);s.lastJournalAt=now;save()
 }
 function sketch(){
  // Deliberately a rough, original game-character drawing, not a photo or a
  // real identity. The redaction has no relation to real police procedure.
  const c=document.createElement('canvas');c.width=160;c.height=122;c.setAttribute('aria-label','Redacted fictional H7 character sketch');
  const a=c.getContext('2d'),profile=G.hero?.h7?.profile||{},skin=/^#[0-9a-f]{6}$/i.test(profile.skin||'')?profile.skin:'#8d5a3b';a.fillStyle='#c7b59a';a.fillRect(0,0,160,122);a.strokeStyle='#847764';a.lineWidth=1;a.strokeRect(5,5,150,112);
  a.fillStyle='#4f5550';a.beginPath();a.ellipse(80,117,43,25,0,0,Math.PI*2);a.fill();a.fillStyle=skin;a.beginPath();a.ellipse(80,56,24,34,0,0,Math.PI*2);a.fill();a.fillRect(70,80,20,18);
  a.strokeStyle='#332b28';a.beginPath();a.ellipse(80,56,24,34,0,0,Math.PI*2);a.stroke();a.fillStyle='#2d2c2a';a.beginPath();a.ellipse(80,35,24,15,0,0,Math.PI*2);a.fill();
  if(/dread|loc/i.test(profile.hairStyle||G.s.hairStyle||'')){for(let i=0;i<8;i++){a.lineWidth=4;a.beginPath();a.moveTo(58+i*6,27);a.quadraticCurveTo(55+i*7,40,58+i*6,54+(i%3)*4);a.stroke()}}
  a.fillStyle='#141414';a.fillRect(52,47,56,14);a.fillStyle='#2d2624';a.font='bold 10px monospace';a.fillText('SKETCH / REDACTED',19,109);return c
 }
 function readJournal(){
  if(!journalAccessible()&&!accessible())return say('Move closer to the roadside journal.'),false;
  const s=state();s.discovered=true;s.lastJournalRead=Number(G.s.clock)||0;collectJournal();save();
  if(!panel('Found field journal','Weather Listener · Field notes. Some lines are underlined, others scratched out.',[['Back to conversation',()=>open()]]))return false;
  const p=document.getElementById('panel'),paper=document.createElement('section');paper.dataset.desertJournal='true';
  paper.style.cssText='background:radial-gradient(ellipse at 96% 5%,#78332f66 0 4%,#78332f20 5% 7%,transparent 10%),radial-gradient(ellipse at 4% 85%,#88352c55 0 3%,transparent 7%),radial-gradient(circle at 93% 7%,#b78c6340 0 9%,transparent 14%),radial-gradient(circle at 7% 71%,#93825c30 0 7%,transparent 13%),repeating-linear-gradient(transparent 0 23px,#9f8e673b 23px 24px),#e6d9bb;color:#302d27;border:1px solid #9b875f;padding:12px 14px;border-radius:3px;box-shadow:inset 4px 0 #b8a78844;font:italic 16px/1.5 "Segoe Print","Bradley Hand","Comic Sans MS",cursive,Georgia,serif;overflow-wrap:anywhere';
  const write=(label,text)=>{const row=document.createElement('div');row.style.cssText='margin:0 0 12px';const tag=document.createElement('strong');tag.style.cssText='display:block;font:700 11px/1.4 system-ui;color:#4c5b47;letter-spacing:.05em;text-transform:uppercase';tag.textContent=label;row.append(tag,document.createTextNode(text));paper.append(row)};
  if(!G.onlineMode){const c=sketch();c.style.cssText='float:right;width:116px;height:auto;margin:0 0 9px 10px;transform:rotate(2deg);border:1px solid #8f7e60';paper.append(c);write('Circled date · '+STORY_RELEASE_DATE,'April 27, 2018. He walked out. I underlined the date THREE times. Might mean nothing. Might mean everything. Keep watching.')}
  write('Unconfirmed personal theory','Radio quiet. Strange clouds. Turned the dial again. Same voices. Same stories. Why do the dates keep lining up? Could just be weather. Could just be me.');
  for(const e of s.entries)write(e.kind+' · '+(G.calendar?.at?.(e.at)?.dateKey||STORY_RELEASE_DATE),e.text);
  if(!s.entries.length)write('New entries','Blank pages. No witnesses yet. Leave room for what comes next.');
  p.insertBefore(paper,p.querySelector('button'));return true
 }
 function open(topic='hello'){
  if(topic==='notebook')return readJournal();
  if(!accessible())return say('Move closer to the Weather Listener.');const s=mark(topic);
  let line;
  if(topic==='hello'){s.visits++;line=s.visits===1?'Name’s '+actor.name+'. Folks call me the Weather Listener. I keep notes when the desert gets quiet. Some things are facts; some are just my guesses.':'Back again? Last time you asked about '+(Object.keys(s.topics).filter(k=>k!=='hello').at(-1)||'the desert')+'. I remember.';save()}
  else if(topic==='release')line='April 27, 2018. The day you walked out. I wrote it down before the rest of this nonsense started. Maybe it means nothing. But I keep seeing that date when I close my eyes.';
  else if(topic==='theory')line='Sometimes the radio goes quiet right before a storm moves across Ashen. My theory is the county has a sense of humor. That’s a story I tell myself, not something I can prove.';
  else if(topic==='witness'){const f=G.residentFacts?.get?.(actor.rid,'incident')?.find(q=>q.witnesses?.includes(actor.rid));line=f?'This is what I actually witnessed: '+G.residentFacts.render(actor.rid,f):'Nothing I can verify with my own eyes today. I’m not calling a rumor evidence.'}
  else if(topic==='news'){const item=G.news?.recent?.()?.[0];line=item?.text?'The public radio reported: “'+String(item.text).slice(0,320)+'”'+(item.where?' · '+item.where:'')+'. That’s what was reported, not something I personally witnessed.':'The radio hasn’t aired any confirmed local story I can repeat yet. I won’t make one up.';if(item?.bulletinId||item?.sourceRef){s.lastNews={sourceRef:String(item.bulletinId||item.sourceRef).slice(0,96),gameClock:Number(item.gameClock)||0};save()}}
  else line='Field notes · '+(G.calendar?.now?.().dateKey||STORY_RELEASE_DATE)+'\nVisits: '+s.visits+'\nTheories are guesses. Witnessed incidents and aired news are listed separately in conversation.';
  panel(actor.alias+' · '+actor.name,line,options())
 }
 G.hooks.push((dt,t)=>{if(!G.playing)return;const p=(G.car?.g||G.ride?.g||G.hero).position;
  if(lastSave!==G.s){clear();art?.removeFromParent();lastSave=G.s;scan=0}
  if((scan-=dt)<=0){scan=.55;const distance=near(p,SITE);if(distance<70&&!G.airport?.tripActive&&!G.ferry?.tripActive){const model=buildArt();if(!model.parent)G.scene.add(model);if(!G.interiorContext?.(p))add()}else if(distance>90){art?.removeFromParent();if(actor&&!actor.emergencyCase&&!actor.down&&!actor.angry)clear()}}
  if(!actor)return;
  if((journalTick-=dt)<=0){journalTick=2;collectJournal()}
  if(journalAccessible()&&!G.cinematicActive?.()){G.action={label:'Read roadside journal',run:readJournal};return}
  if(live()&&near(p,SITE)<72){const g=actor.g;walk(g,false,t);if(accessible()&&!G.cinematicActive?.())G.action={label:'Talk to the Weather Listener',run:()=>open()}}
 });
 G.desertMystery={site:SITE,get actor(){return actor},isActor:n=>n===actor,open,readJournal,get journal(){return journalMesh},get visits(){return state().visits}};
}
