/* Ureoelh local achievements. No network, no save mutation, no anti-cheat claims.
 * A platform-local collection follows the game across local save slots. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.UreoelhAchievements=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const KEY='ureoelh-achievements-v1',VERSION=1;
const A=(id,title,description,metric,target=1)=>({id,title,description,metric,target});
const tier=(metric,values,names,verb)=>values.map((v,i)=>A(metric+'-'+v,names[i]||verb+' '+v,verb+' '+v+'.',metric,v));
const scored=()=>[A('three-runs','Back for more','Earn a positive score in 3 different runs.','scoredRuns',3),A('ten-runs','Regular player','Earn a positive score in 10 different runs.','scoredRuns',10)];
const score=(values,names)=>tier('score',values,names,'Reach a run score of');
const progress=(metric,values,names,verb)=>tier(metric,values,names,verb);
const arcade=(values,names,metric,levels,levelNames,verb)=>[...score(values,names),...progress(metric,levels,levelNames,verb),...scored()];
const puzzle=(values,names,verb)=>arcade(values,names,'levels',[1,3,5],['First clear','Three in a row','Five-stage collection'],verb);
const sports=(goal,high,margin)=>[
 ...tier('matches',[1,5,20],['Full time','Season regular','On the roster'],'Finish competitive matches:'),
 ...tier('wins',[1,5,10],['First victory','Winning form','Ten victories'],'Win competitive matches:'),
 A('first-score','On the scoreboard','Finish a match having scored at least '+goal+'.','score',goal),
 A('big-score','Attacking rhythm','Finish a match with a score of '+high+' or more.','score',high),
 A('clear-win','Convincing result','Win a match by at least '+margin+'.','margin',margin),
 A('championship','Champion','Win a completed cup or championship bracket.','cups',1)
];
const catalog={
 circuit:arcade([20,100,300,600,1000],['First pass','Five-car run','Night driver','Traffic master','Neon legend'],'passed',[10,25,50],['Open road','Overtake expert','Fifty passed'],'Overtake vehicles in one run:'),
 snake:arcade([10,60,160,500,1000],['First fruit','Growing trail','Emerald cleared','Maze runner','Neon serpent'],'levels',[1,3,5],['Garden clear','Three biomes','Viper veteran'],'Complete stages in one run:'),
 rpg:arcade([25,100,300,600,1200],['First experience','Rising adventurer','Dungeon explorer','Deep halls','Ashen veteran'],'level',[2,5,10],['Level two','Level five','Deep expedition'],'Reach character level'),
 rush:arcade([100,300,500,800,1200],['Order up','Lunch service','Busy kitchen','Dinner service','Head chef'],'serves',[1,5,10],['First plate','Five plates','Ten plates'],'Serve orders correctly in one shift:'),
 blocks:arcade([10,100,250,400,500],['First brick','Ten bricks','Half the wall','Final stretch','Prism cleared'],'levels',[1,2,3],['Wall cleared','Twice through','Three-wall regular'],'Clear complete walls on this device:'),
 match:arcade([30,150,500,1000,2500],['First match','Gem collector','Crystal novice','Cascade player','Crystal expert'],'levels',[1,3,5],['Stage advanced','Three stage advances','Five stage advances'],'Complete score stages in one puzzle:'),
 farm:[...score([10,100,500,1000,5000],['First sale','Growing business','Market day','Four figures','Retail magnate']),...progress('served',[10,25,100],['Ten customers','Neighborhood business','Customer regulars'],'Complete customer sales:'),A('staff','First colleague','Hire at least one active worker.','workers',1),A('second-shop','New storefront','Own at least two open shops.','shops',2)],
 marbles:puzzle([5,50,150,300,600],['First marble moved','Sorting hands','Color organizer','Tube expert','Marble collection'],'Complete sorting levels:'),
 bus:puzzle([10,50,120,300,600],['First passenger','Five aboard','Busy stop','Parade planner','Bus marshal'],'Complete passenger levels:'),
 parking:puzzle([10,50,120,300,600],['First exit','Five-car clearing','Parking pro','Clear lanes','Lot specialist'],'Clear parking levels:'),
 color:puzzle([10,50,120,300,600],['First petal','Color bloom','Full palette','Garden artist','Flower collection'],'Complete flower levels:'),
 words:puzzle([10,30,100,250,500],['First letter','Three letters','Word finder','Phrase solver','Secret reader'],'Decode complete phrases:'),
 screws:puzzle([5,30,75,200,500],['First bolt','Toolbox','Bolt organizer','Workshop hand','Bolt garden'],'Complete bolt levels:'),
 pixels:puzzle([5,50,150,350,750],['First tile','Ten pixels','Picture finder','Gallery wall','Pixel artist'],'Complete artworks in one run:'),
 territory:puzzle([10,50,100,250,500],['First region','Border builder','Pocket ruler','Kingdom planner','Strategy veteran'],'Complete territory boards:'),
 cards:puzzle([10,30,100,250,500],['First card','Matched hand','Color expert','Card table regular','Color Clash collection'],'Win and clear card hands in one run:'),
 crew:puzzle([15,60,120,300,600],['First repair','Maintenance hand','Ship engineer','Ready for launch','Star crew veteran'],'Complete all-repair levels:'),
 grandprix:[...score([100,360,720,1080,1680],['On the circuit','Lap progress','Two-lap distance','Finish distance','Race rating']),A('finish','Race finisher','Complete all three laps.','resultRank',1),A('podium','Podium finish','Finish in the top three.','resultRank',4),A('winner','Race winner','Finish first.','resultRank',6),...scored()],
 necromancer:[...score([20,100,300,600,1200],['First experience','Realm explorer','Rising traveler','Experienced wanderer','Hollow Crown veteran']),...progress('level',[2,5,10],['Level two','Level five','Level ten'],'Reach character level'),A('companion','First companion','Raise or recruit a companion in the game.','party',1),A('dungeon','Dungeon explored','Clear a recorded dungeon.','cleared',1)],
 soccer:sports(1,3,2),hoops:sports(2,10,4),football:sports(7,21,7),tennis:sports(1,2,2),
 fps:[
  A('first-match','Debrief','Finish a real bot match.','matches'),A('five-matches','Field experience','Finish 5 matches.','matches',5),A('twenty-matches','Season veteran','Finish 20 matches.','matches',20),
  A('first-win','Mission victory','Win a real bot match.','wins'),A('five-wins','Consistent results','Win 5 bot matches.','wins',5),A('ten-wins','Veteran results','Win 10 bot matches.','wins',10),
  A('modes','Versatile operator','Complete matches in 3 different game modes.','modes',3),A('maps','Map rotation','Complete matches on 3 different maps.','maps',3),
  A('objective','Team objective','Win Capture Territory or Search & Destroy.','objectiveWin'),A('survivor','Last squad standing','Win Battle Royale or the authored Zombie Survival campaign.','survivalWin')
 ],
 qicube:[
  ...tier('step',[1,4,12,24],['First breakthrough','New realm','Cultivator','Path to nature'],'Reach cultivation sub-level'),
  ...tier('mission',[1,3,5],['First objective','Journey onward','Quest traveler'],'Reach authored mission step'),
  A('lesson','Student of Qi','Receive at least one recorded lesson.','lesson'),A('builder','Rebuild the village','Record a completed village construction.','built'),A('silver','Silver reserve','Hold at least 100 game silver.','silver',100)
 ],
 murim:[
  ...tier('step',[1,4,12,24],['First breakthrough','Second rate','Master path','Ascendant cultivator'],'Reach cultivation sub-level'),
  A('vessel','New beginning','Successfully inhabit a living vessel.','vessel'),A('sect','Find your school','Join or establish a sect.','sect'),A('followers','Trusted companions','Recruit 3 living followers.','followers',3),
  A('learning','New technique','Learn at least 6 techniques.','learned',6),A('gatherer','Gather supplies','Hold at least 10 herbs or wood combined.','resources',10),A('silver','Silver reserve','Hold at least 100 game silver.','silver',100)
 ],
 citybreakout:[
  A('opening','The Keys Still Fit','Finish the opening chapter with Tay and Mama.','mission',1),
  A('apology','Mean it','Choose the apology when Tay asks what you will say.','apology'),
  A('groceries','Help Mama','Choose to help put away the groceries.','groceries'),
  A('first-crate','Honest day’s work','Complete one paid story delivery.','deliveries'),
  A('three-crates','Finish the shift','Complete 3 paid story deliveries.','deliveries',3),
  A('earned-rent','First wages','Earn at least $150 in real story wages.','storyEarned',150),
  A('partial','A little at a time','Make a recorded partial rent payment.','partialRent'),
  A('rent','Friday covered','Actually pay Mama’s full recorded rent balance.','rentPaid'),
  A('wages-rent','Paid by wages','Pay the entire recorded rent balance from wage sources, with no unknown, questionable or mod cash.','wageRent'),
  A('chapter-three','Keep showing up','Complete at least three main chapters.','mission',3),
  A('story-complete','Your story','Complete all five main chapters.','mission',5),
  A('day-job','Clock in','Complete an actual Community Court day job.','jobs'),
  A('discovery-one','Hidden in plain sight','Inspect your first actual city Easter egg.','discoveries',1),
  A('journal-first','Small favor','Complete a side/contact journal job.','journal'),
  A('journal-five','Neighborhood helper','Complete five journal jobs.','journal',5),
  A('campaign-first','Chapter expansion','Complete an additional campaign mission.','campaign'),
  A('campaign-five','City connections','Complete five additional campaign missions.','campaign',5),
  A('contacts','Phone book','Collect three saved contacts.','contacts',3),
  A('discovery-three','Maverick mementos','Inspect all three original city Easter eggs.','discoveries',3),
  A('smartphone','Stay connected','Obtain a smartphone in your actual save.','phone'),
  A('bag','Pack for the day','Equip a backpack or duffel.','bag'),
  A('registered-car','On the register','Register your own vehicle.','garage'),
  A('outfit','Ready for tomorrow','Save an outfit in your bag or registered vehicle.','outfits'),
  A('home-unit','Our apartment','Physically enter Mama’s family apartment.','home'),
  A('first-venue','First visit','Physically enter a named city landmark.','venues'),
  A('five-venues','City explorer','Visit five distinct named city landmarks.','venues',5),
  A('saved-pin','My own destination','Save a map waypoint.','pins'),
  A('ride-arrived','Ride complete','Finish an actual taxi or passenger ride to its destination.','rideArrivals'),
  A('rooftop','Above the city','Reach a building rooftop via the actual floor system.','roof'),
  A('first-mod','Sandbox unlocked','Use your first recorded game mod. This is a sandbox action, not a cheat accusation.','modUse'),
  {id:'beta-31',title:'Reserved beta slot 31',description:'Future achievement; not unlockable in this build.',reserved:true},
  {id:'beta-32',title:'Reserved beta slot 32',description:'Future achievement; not unlockable in this build.',reserved:true},
  {id:'beta-33',title:'Reserved beta slot 33',description:'Future achievement; not unlockable in this build.',reserved:true}
 ]
};
Object.values(catalog).forEach(a=>a.forEach(Object.freeze));Object.values(catalog).forEach(Object.freeze);Object.freeze(catalog);
const empty=()=>({version:VERSION,games:{}});let fallback=empty();
function load(){try{const x=JSON.parse(root.localStorage?.getItem(KEY)||'null');if(x?.version===VERSION&&x.games&&typeof x.games==='object')return x}catch{}return JSON.parse(JSON.stringify(fallback))}
function write(data){fallback=data;try{root.localStorage?.setItem(KEY,JSON.stringify(data))}catch{}}
const finite=n=>Number.isFinite(Number(n))?Math.min(1e12,Math.max(0,Number(n))):0;
function state(data,game){const d=data.games[game]??={metrics:{},unlocked:{},seen:{},unique:{}};d.metrics??={};d.unlocked??={};d.seen??={};d.unique??={};return d}
let toastTimer=null;function announce(game,items){if(!items.length)return;try{root.dispatchEvent?.(new CustomEvent('ureoelh-achievements',{detail:{game,unlocked:items.map(a=>a.id)}}));if(root.document?.body&&!root.document.body.classList.contains('launcher')){const d=root.document,old=d.getElementById('ureoelh-achievement-toast');old?.remove();clearTimeout(toastTimer);const toast=d.createElement('div');toast.id='ureoelh-achievement-toast';toast.setAttribute('role','status');toast.style.cssText='position:fixed;right:12px;top:12px;z-index:99;pointer-events:none;background:#172a36f5;border:1px solid #dbc17d;color:white;border-radius:8px;padding:9px 12px;box-shadow:0 6px 18px #0007;max-width:min(290px,70vw);font:700 13px system-ui';const title=d.createElement('small');title.style.cssText='display:block;color:#f0d58c;font:800 10px system-ui;letter-spacing:.1em';title.textContent='ACHIEVEMENT UNLOCKED';toast.append(title,d.createTextNode(items.length===1?items[0].title:items[0].title+' + '+(items.length-1)+' more'));d.body.append(toast);toastTimer=setTimeout(()=>toast.remove(),3500)}}catch{}}
function record(game,change){if(!catalog[game])return[];const data=load(),d=state(data,game),modified=change(d);if(!modified)return[];const unlock=[];for(const a of catalog[game])if(!a.reserved&&!d.unlocked[a.id]&&finite(d.metrics[a.metric])>=a.target){d.unlocked[a.id]=Date.now();unlock.push(a)}write(data);announce(game,unlock);return unlock}
function observe(game,metrics){return record(game,d=>{let changed=false;const known=new Set(catalog[game].filter(a=>!a.reserved).map(a=>a.metric));for(const [k,v] of Object.entries(metrics||{})){if(!known.has(k))continue;const n=finite(v);if(n>finite(d.metrics[k])){d.metrics[k]=n;changed=true}}return changed})}
function increment(game,metric,amount=1,key){return record(game,d=>{if(!catalog[game].some(a=>a.metric===metric)||finite(amount)<=0||typeof key!=='string'||!key)return false;const seen=d.seen[metric]??=[];if(seen.includes(key))return false;seen.push(key);if(seen.length>512)seen.splice(0,seen.length-512);d.metrics[metric]=finite(d.metrics[metric])+finite(amount);return true})}
function distinct(game,metric,value){if(typeof value!=='string'||!value)return[];return record(game,d=>{if(!catalog[game].some(a=>a.metric===metric))return false;const all=d.unique[metric]??=[];if(all.includes(value)||all.length>=512)return false;all.push(value);d.metrics[metric]=Math.max(finite(d.metrics[metric]),all.length);return true})}
function report(game){const d=state(load(),game);return(catalog[game]||[]).map(a=>({...a,progress:a.reserved?0:Math.min(a.target,finite(d.metrics[a.metric])),unlocked:!a.reserved&&!!d.unlocked[a.id],unlockedAt:d.unlocked[a.id]||null}))}
function summary(game){const list=report(game);return{unlocked:list.filter(a=>a.unlocked).length,total:list.filter(a=>!a.reserved).length,reserved:list.filter(a=>a.reserved).length}}
function gameScore(game,n,run){return record(game,d=>{let changed=false;const value=finite(n);if(value>finite(d.metrics.score)){d.metrics.score=value;changed=true}if(value>0&&typeof run==='string'&&run&&catalog[game].some(a=>a.metric==='scoredRuns')){const seen=d.seen.scoredRuns??=[];if(!seen.includes(run)){seen.push(run);if(seen.length>512)seen.shift();d.metrics.scoredRuns=finite(d.metrics.scoredRuns)+1;changed=true}}return changed})}
return Object.freeze({KEY,catalog,observe,increment,distinct,report,summary,gameScore});
});
