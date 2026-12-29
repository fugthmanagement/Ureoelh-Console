/* CITY BREAKOUT — original Ureoelh open-city simulation. 800x450 logical canvas. */
// Phase 1 vertical slice: release-to-home chapter, open exploration, starter economy and weather-reactive residents.
(()=>{const U=window.Ureoelh,old=U.enginesFor,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),TAU=Math.PI*2;
const cityEntry={id:'citybreakout',title:'Maverick City',genre:'Action',color:'#45e6ff',description:'Explore a living open city, work, meet residents, ride, run businesses and shape your own story.',controls:'Move with the joystick or arrows. Tap Action near people, vehicles and stores. Open the map to plan your route.',art:'target'};const existingCity=U.catalog.find(g=>g.id===cityEntry.id);if(existingCity)Object.assign(existingCity,cityEntry);else U.catalog.push(cityEntry);
function make(ctx,api){
const W=800,H=450,world={w:2600,h:1900},saveKey='ureoelh-citybreakout-save-v1';
let s;try{s=JSON.parse(localStorage.getItem(saveKey)||'null')}catch{s=null}
if(!s||s.version!==1)s={version:1,x:310,y:1510,cash:12,phone:false,clothes:'Release fit',contacts:[],rep:0,heat:0,mission:'home',home:false,visited:[],played:0,choice:'',day:0};
const player={x:s.x,y:s.y},camera={x:0,y:0};let clock=0,notice='You are free. Find your way home.',noticeT=6,dialog=null,dialogIndex=0,weather='clear',rainLevel=0,lightning=0,walk=0,actionCooldown=0,missionDone=false,mini=null,flash=0;
const buildings=[],shops=[],npcs=[],cars=[],particles=[];
const streets=[{x:0,y:0,w:world.w,h:world.h}];
const blocksX=[180,690,1200,1710,2220],blocksY=[160,620,1080,1540];
for(let ix=0;ix<blocksX.length;ix++)for(let iy=0;iy<blocksY.length;iy++){let x=blocksX[ix],y=blocksY[iy],w=300+(ix%2)*55,h=270+(iy%2)*40;buildings.push({x,y,w,h,hue:(ix*47+iy*29)%360,neon:(ix+iy)%3===0});}
buildings[3].prison=true;
const places=[
{name:'RETAIL / PHONE SHOP',kind:'phone',x:830,y:510,icon:'▣',desc:'Phones, cases and prepaid service'},
{name:'THREADS / CLOTHING',kind:'clothes',x:1420,y:520,icon:'✦',desc:'Fresh clothes and a new look'},
{name:'CORNER STORE',kind:'store',x:2050,y:1000,icon:'▤',desc:'Snacks and everyday essentials'},
{name:'DICE TABLE',kind:'dice',x:560,y:950,icon:'⚄',desc:'A neighborhood dice game'},
{name:'CARD TABLE',kind:'cards',x:1130,y:1300,icon:'♠',desc:'Play a quick card game'},
{name:'COMMUNITY COURT',kind:'court',x:1830,y:1510,icon:'◎',desc:'Meet locals and pick up work'},
{name:'YOUR APARTMENT',kind:'home',x:2420,y:470,icon:'⌂',desc:'Your first place in the city'}
];
places.forEach(p=>shops.push(p));
const names=['Maya','DeAndre','Tasha','Jules','Rico','Nia','Malik','Cam','Zoe','Andre','Lex','Imani','Dre','Sasha','Jay'];
const outfits=['#ffad72','#76d9ff','#d58bff','#f5d46a','#74d6a0','#ff7d9d'];
for(let i=0;i<30;i++){let x=240+(i*317)%2200,y=240+(i*191)%1500;npcs.push({id:i,name:names[i%names.length],x,y,homeX:x,homeY:y,phase:i*1.7,speed:15+(i%4)*5,umbrella:i%3===0,hasPhone:i%4!==0,met:s.contacts.some(n=>n.id===i),color:outfits[i%outfits.length],mood:['Chill','In a rush','Friendly','Watchful'][i%4],talked:0});}
for(let i=0;i<22;i++)cars.push({x:80+(i*223)%2450,y:300+(i*337)%1450,a:i%2?0:Math.PI/2,color:['#24364b','#742e65','#c48b3a','#238b8b'][i%4],speed:20+(i%5)*8});
const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},txt=(v,x,y,c='#fff',size=14,align='left')=>{ctx.fillStyle=c;ctx.font='700 '+size+'px system-ui';ctx.textAlign=align;ctx.fillText(v,x,y)},line=(x,y,a,b,c,w=1)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,y===b?b:b);ctx.stroke()},circle=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()};
function save(){s.x=player.x;s.y=player.y;s.played=clock;try{localStorage.setItem(saveKey,JSON.stringify(s))}catch{}}
function say(v,t=4){notice=v;noticeT=t}
function screen(o){return {x:o.x-camera.x,y:o.y-camera.y}}
function near(){let all=[...shops.map(o=>({...o,type:'place'})),...npcs.map(o=>({...o,type:'person'}))];return all.map(o=>({...o,d:dist(o,player)})).filter(o=>o.d<78).sort((a,b)=>a.d-b.d)[0]}
function open(o){dialog=o;dialogIndex=0;mini=null}
function choices(){if(!dialog)return[];if(dialog.type==='person'){let n=npcs.find(x=>x.id===dialog.id);return [n?.met?'Catch up':'Introduce yourself','Ask about work','Invite to your contacts','Walk away']}
if(dialog.kind==='phone')return [s.phone?'Phone already purchased':'Buy basic smartphone — $65','Buy prepaid minutes — $8','Leave'];
if(dialog.kind==='clothes')return ['Buy streetwear outfit — $25','Buy premium fit — $60','Keep current look','Leave'];
if(dialog.kind==='store')return ['Buy snack — $3','Buy water — $2',s.umbrella?'Umbrella owned':'Buy umbrella — $12','Leave'];
if(dialog.kind==='dice')return ['Play dice — $5 entry','Leave'];
if(dialog.kind==='cards')return ['Play cards — $5 entry','Leave'];
if(dialog.kind==='court')return ['Pick up a day job — earn $18','Ask around for a risky opportunity','Leave'];
if(dialog.kind==='home')return ['Go inside / save game','Check messages','Leave'];
return ['Continue'];}
function select(i){if(!dialog)return;let o=dialog,n=o.type==='person'?npcs.find(x=>x.id===o.id):null;let opts=choices(),v=opts[i];if(!v)return;
if(o.type==='person'){
if(i===0){n.met=true;if(!s.contacts.some(x=>x.id===n.id)){s.contacts.push({id:n.id,name:n.name});say(n.name+': Good to meet you.');}else say(n.name+': Good seeing you again.');}
if(i===1){say(n.name+': I might know somebody. Check the community court.');s.rep++;}
if(i===2){if(!s.phone)say('Your old phone cannot save new contacts. Get a smartphone at the phone shop first.');else if(!s.contacts.some(x=>x.id===n.id)){s.contacts.push({id:n.id,name:n.name});n.met=true;say(n.name+' saved in your contacts.');}else say('You already have '+n.name+' saved.');}
if(i===3){dialog=null;return;}
}else if(o.kind==='phone'){
if(i===0){if(s.phone)say('You already have a phone.');else if(s.cash>=65){s.cash-=65;s.phone=true;say('New phone purchased. Contacts and messages are now available.');}else say('Not enough cash. Play games or find work first.');}
if(i===1){if(s.cash>=8){s.cash-=8;say('Prepaid minutes added.');}else say('You need $8 for prepaid minutes.');}
if(i===2){dialog=null;return;}
}else if(o.kind==='clothes'){let cost=i===0?25:i===1?60:0;if(i<2){if(s.cash>=cost){s.cash-=cost;s.clothes=i===0?'Streetwear':'Premium fit';say('Fresh fit equipped: '+s.clothes);}else say('Not enough cash for that outfit.');}else if(i===3){dialog=null;return;}else say('You kept your current release fit.');}
else if(o.kind==='store'){let cost=i===0?3:2;if(i===2){dialog=null;return;}if(s.cash>=cost){s.cash-=cost;say(i===0?'Snack purchased.':'Water purchased.');}else say('Not enough cash.');}
else if(o.kind==='dice'||o.kind==='cards'){if(i===1){dialog=null;return;}if(s.cash<5){say('You need $5 to sit in.');}else{ s.cash-=5;mini={kind:o.kind,step:0,roll:Math.floor(Math.random()*6)+1,win:Math.random()>.48};dialog=null;say(o.kind==='dice'?'Dice game: tap Action to roll.':'Card game: tap Action to reveal.');}}
else if(o.kind==='court'){if(i===0){s.cash+=18;s.rep++;say('You worked a short shift and earned $18.');}else if(i===1){s.heat+=Math.random()>.5?1:0;s.rep+=2;let win=Math.random()>.4;if(win){s.cash+=Math.floor(25+Math.random()*36);say('You and your new contact pulled off a fictional off-screen score. +cash, but people noticed.');}else{say('The opportunity fell apart. No payout; your reputation took a hit.');s.rep=Math.max(0,s.rep-1);}}else{dialog=null;return;}}
else if(o.kind==='home'){if(i===0){s.home=true;s.mission='complete';save();say('You made it home. First chapter complete — your choices shape what happens next.');missionDone=true;}else if(i===1){say(s.phone?'No new messages.':'Your old phone only has emergency service. Get a new phone at the phone shop.');}else{dialog=null;return;}}
if(dialog&&o.kind!=='home'&&o.kind!=='court'&&o.kind!=='dice'&&o.kind!=='cards'&&o.kind!=='store')dialog=null;
if(o.kind==='home'&&i===2)dialog=null;if(o.kind==='court'&&i===2)dialog=null;if((o.kind==='dice'||o.kind==='cards')&&i===1)dialog=null;
save();}
function interact(){if(mini){if(mini.step===0){mini.step=1;if(mini.win){let gain=mini.kind==='dice'?14:16;s.cash+=gain;s.rep++;say('You won $'+gain+'. Nice read.');}else say('You lost the $5 entry. Try again later.');}else mini=null;save();return;}
if(dialog){select(dialogIndex);return;}let o=near();if(o){if(o.type==='person'){open({type:'person',id:o.id,name:o.name});}else open(o);return;}say('Explore the blocks. The apartment is marked on your map.');}
function weatherAt(t){if(t<300)return 'clear';if(t<480)return 'rain';if(t<660)return 'clearing';return 'clear';}
function update(dt){clock+=dt;actionCooldown=Math.max(0,actionCooldown-dt);noticeT-=dt;flash=Math.max(0,flash-dt);weather=weatherAt(clock);if(weather==='rain')rainLevel=Math.min(1,rainLevel+dt*.16);else rainLevel=Math.max(0,rainLevel-dt*.09);lightning=Math.max(0,lightning-dt);
const k=api.keys,dx=(k.right?1:0)-(k.left?1:0),dy=(k.down?1:0)-(k.up?1:0),len=Math.hypot(dx,dy)||1;if(!dialog&&!mini){let speed=145;if(k.up||k.down||k.left||k.right){let nx=cl(player.x+dx/len*speed*dt,35,world.w-35),ny=cl(player.y+dy/len*speed*dt,35,world.h-35);const blocked=(x,y)=>buildings.some(b=>x>b.x-13&&x<b.x+b.w+13&&y>b.y-13&&y<b.y+b.h+13);if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;walk+=dt*10;}}
for(const n of npcs){n.talked=Math.max(0,n.talked-dt);let tx=n.homeX+Math.sin(clock*.24+n.phase)*30,ty=n.homeY+Math.cos(clock*.2+n.phase)*25;n.x+=(tx-n.x)*dt*.35;n.y+=(ty-n.y)*dt*.35;}
for(const c of cars){c.x+=Math.cos(c.a)*c.speed*dt;c.y+=Math.sin(c.a)*c.speed*dt;if(c.x<20||c.x>world.w-20)c.a=Math.PI-c.a;if(c.y<20||c.y>world.h-20)c.a=-c.a;}
if(weather==='rain'&&Math.random()<dt*90){particles.push({x:Math.random()*W,y:-8,v:320+Math.random()*180});}for(const p of particles){p.y+=p.v*dt;}while(particles.length>220)particles.shift();for(let i=particles.length-1;i>=0;i--)if(particles[i].y>H+10)particles.splice(i,1);
camera.x=cl(player.x-W/2,0,world.w-W);camera.y=cl(player.y-H/2,0,world.h-H);
if(clock>300&&Math.floor(clock)%43===0&&Math.random()<dt*.08)lightning=.18;
if(weather==='rain'&&Math.random()<dt*.01)flash=.1;
if(!missionDone&&dist(player,{x:2420,y:470})<70)say('Your apartment is right here. Tap Action to head inside.',2);
if(clock%8<dt)save();
if(mini&&mini.step===1&&actionCooldown<=0){actionCooldown=.3;mini=null;}
api.message('');}
function drawRoads(){box(0,0,W,H,'#101521');for(let x=-camera.x%510;x<W;x+=510){box(x,0,116,H,'#1c2432');box(x+5,0,2,H,'#3b4355');box(x+109,0,2,H,'#3b4355');for(let y=0;y<H;y+=55)box(x+57,y,3,25,'#d6b35a77');}
for(let y=-camera.y%460;y<H;y+=460){box(0,y,W,92,'#1c2432');box(0,y+4,W,2,'#3b4355');box(0,y+86,W,2,'#3b4355');for(let x=0;x<W;x+=62)box(x,y+44,27,3,'#d6b35a77');}
}
function drawBuilding(b){let x=b.x-camera.x,y=b.y-camera.y;if(x+b.w<0||y+b.h<0||x>W||y>H)return;box(x+7,y+10,b.w,b.h,'#05070c99');let hue=b.hue;box(x,y,b.w,b.h,'hsl('+hue+' 20% 17%)');box(x,y,b.w,9,'hsl('+hue+' 65% 53%)');for(let xx=x+18;xx<x+b.w-12;xx+=36)for(let yy=y+25;yy<y+b.h-10;yy+=42){box(xx,yy,17,21,clock%600<300?'#39d7ff55':'#ff4fc955');box(xx+4,yy+4,9,13,'#b7f6ff55');}if(b.neon){ctx.shadowBlur=14;ctx.shadowColor='#ff4fe0';box(x+10,y+b.h-18,b.w-20,3,'#ff4fe0');ctx.shadowBlur=0;}if(b.prison){box(x+18,y+b.h-34,b.w-36,22,'#0a101a');txt('COUNTY RELEASE CENTER',x+b.w/2,y+b.h-19,'#f6c66a',10,'center');box(x+b.w/2-35,y+b.h-9,70,9,'#aeb7c6');}}
function drawNPC(n){let p=screen(n);if(p.x<-30||p.y<-30||p.x>W+30||p.y>H+30)return;let raining=weather==='rain'||weather==='clearing';circle(p.x,p.y+8,9,'#0008');box(p.x-5,p.y-1,10,14,n.color);circle(p.x,p.y-8,6,'#c98d6c');box(p.x-5,p.y+10,4,7,'#1b2433');box(p.x+1,p.y+10,4,7,'#1b2433');
if(raining&&n.umbrella){ctx.strokeStyle='#bceaff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y-16,15,Math.PI,TAU);ctx.stroke();box(p.x-1,p.y-17,2,18,'#c6e9ff');}
else if(raining){box(p.x-5,p.y-24,10,3,'#e5c8a4');box(p.x-9,p.y-21,3,9,'#e5c8a4');}
if(n.met){circle(p.x,p.y-27,3,'#7cffb0');}}
function drawPlayer(){let x=player.x-camera.x,y=player.y-camera.y;circle(x,y+10,11,'#0009');box(x-6,y-2,12,18,'#e7e8ef');circle(x,y-10,7,'#c98e70');box(x-7,y+2,14,5,'#45e6ff');if(walk%2<1){box(x-5,y+14,4,8,'#253448');box(x+2,y+14,4,8,'#253448');}if(weather==='rain'&&s.umbrella){ctx.strokeStyle='#d7eaff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-22,15,Math.PI,TAU);ctx.stroke();box(x-1,y-22,2,16,'#d7eaff');}else if(weather==='rain'){box(x-5,y-25,10,3,'#e5c8a4');box(x+5,y-23,3,9,'#e5c8a4');}else if((clock%720)<420){box(x-7,y-24,12,3,'#e5c8a4');box(x+5,y-23,3,8,'#e5c8a4');}}
function drawPlaces(){for(const o of shops){let p=screen(o);if(p.x<-50||p.y<-50||p.x>W+50||p.y>H+50)continue;ctx.shadowBlur=13;ctx.shadowColor=o.kind==='home'?'#ffcd63':'#42e9ff';circle(p.x,p.y,13,o.kind==='home'?'#f3c65a':'#39dff1');ctx.shadowBlur=0;txt(o.icon,p.x,p.y+5,'#07131d',16,'center');txt(o.name,p.x,p.y-19,'#d8f8ff',9,'center');}}
function drawMinimap(){box(W-148,12,136,108,'#07111cdd');ctx.strokeStyle='#4a6079';ctx.strokeRect(W-148,12,136,108);let px=W-148+(player.x/world.w)*136,py=12+(player.y/world.h)*108;for(const o of shops){let x=W-148+(o.x/world.w)*136,y=12+(o.y/world.h)*108;circle(x,y,o.kind==='home'?3:2,o.kind==='home'?'#ffcf5d':'#45e6ff');}circle(px,py,4,'#fff');txt('CITY MAP',W-140,132,'#b6d9eb',9);}
function drawHUD(){box(10,10,260,82,'#07111ddd');txt('CITY BREAKOUT',22,31,'#49e8ff',14);txt('$'+s.cash,22,55,'#8bffbd',19);txt(s.phone?'PHONE  •  CONNECTED':'OLD PHONE  •  LIMITED',95,54,'#d2e3f1',10);txt('CONTACTS '+s.contacts.length+'  •  REP '+s.rep,22,77,'#d2e3f1',10);drawMinimap();let objective=s.home?'Chapter 1 complete':'GET HOME  •  Explore freely';box(10,H-52,Math.min(420,objective.length*8+28),38,'#07111ddd');txt(objective,22,H-28,'#ffe18a',12);if(!s.home){let h=screen({x:2420,y:470});txt('⌂',h.x,h.y,'#ffd36b',23,'center');}
let n=near();if(n&&!dialog&&!mini){box(280,H-53,240,35,'#07111ddd');txt('ACTION  •  '+(n.name||'NEIGHBOR'),400,H-31,'#fff',11,'center');}
if(noticeT>0){box(180,12,440,38,'#101a2be8');txt(notice,400,36,'#fff',11,'center');}
if(weather==='rain'||weather==='clearing'){box(280,58,140,24,'#07111dcc');txt('RAIN  •  '+(weather==='clearing'?'EASING':'FALLING'),350,75,'#bceaff',10,'center');}
}
function drawDialog(){if(!dialog&&!mini)return;box(120,75,560,300,'#07101bf2');ctx.strokeStyle='#49e8ff';ctx.lineWidth=2;ctx.strokeRect(120,75,560,300);if(mini){txt(mini.kind==='dice'?'NEIGHBORHOOD DICE':'NEIGHBORHOOD CARDS',145,112,'#49e8ff',19);txt(mini.step===0?'Ready? Tap Action to play your round.':'Round resolved.',145,155,'#fff',14);txt('Entry $5  •  Chance game, fictional currency only',145,190,'#bdc8d8',12);txt('Tap ACTION to reveal the result.',145,245,'#ffe18a',13);txt('Tap the canvas to continue walking.',145,320,'#9aabc1',11);return;}
txt(dialog.type==='person'?dialog.name.toUpperCase():dialog.name||dialog.kind.toUpperCase(),145,112,'#49e8ff',19);txt(dialog.type==='person'?'A local resident. Get to know the neighborhood.':(dialog.desc||'What would you like to do?'),145,139,'#bdc8d8',12);let opts=choices();opts.forEach((v,i)=>{box(145,160+i*43,510,35,i===dialogIndex?'#25465a':'#121e30');txt((i===dialogIndex?'›  ':'   ')+v,160,183+i*43,i===dialogIndex?'#fff':'#c6d2e2',12);});txt('ARROWS + ACTION  •  TAP A CHOICE',145,348,'#8ea9c0',10);}
function drawWeather(){if(weather==='rain'||weather==='clearing'){ctx.strokeStyle='#a6d9ff99';ctx.lineWidth=1;for(const p of particles){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-5,p.y+13);ctx.stroke();}box(0,0,W,H,'#102b4930');}let phase=(clock%720)/720;if(phase>.58||phase<.12)box(0,0,W,H,'#080d1b66');if(lightning>0)box(0,0,W,H,'#d8eeff88');}
function draw(){drawRoads();buildings.forEach(drawBuilding);drawPlaces();cars.forEach(c=>{let p=screen(c);if(p.x>-30&&p.x<W+30&&p.y>-20&&p.y<H+20){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(c.a);box(-15,-7,30,14,c.color);box(-5,-5,10,10,'#9bd8e7');ctx.restore();}});npcs.forEach(drawNPC);drawPlayer();drawWeather();drawHUD();drawDialog();}
return {press(k){if(k==='action'){interact();return;}if(dialog){if(k==='up')dialogIndex=(dialogIndex+choices().length-1)%choices().length;if(k==='down')dialogIndex=(dialogIndex+1)%choices().length;}},click(x,y){if(dialog){if(y>=160&&y<160+choices().length*43){select(cl(Math.floor((y-160)/43),0,choices().length-1));}else if(y>340)dialog=null;return;}if(mini){mini=null;return;}let o=near();if(o){if(o.type==='person')open({type:'person',id:o.id,name:o.name});else open(o);return;}let wx=x+camera.x,wy=y+camera.y;let p=shops.map(o=>({...o,d:dist(o,{x:wx,y:wy})})).sort((a,b)=>a.d-b.d)[0];if(p&&p.d<130){open(p);return;}},update,draw};}
U.enginesFor=(ctx,api)=>({...old(ctx,api),citybreakout:()=>make(ctx,api)});
})();