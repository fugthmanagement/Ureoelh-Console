// Vector Strike tactical AI: squad roles, shared intel, cover scoring and grid path-finding.
// vector3d.js passes a context object; nothing here touches the renderer.
export const ROLES=['assault','defender','flanker','support','recon','survivalist'];
const RANGE={assault:10,defender:24,flanker:14,support:20,recon:42,survivalist:28};
const ROLE_LOADOUTS={assault:[1,4,5],defender:[2,1,0],flanker:[4,5,1],support:[2,1,4],recon:[3,1,0],survivalist:[5,4,0]};
export function arcadeLoadout(role,rank=1,life=0,slot=0,count=6){
  const favorites=ROLE_LOADOUTS[role]||ROLE_LOADOUTS.assault;
  // Give each NPC a distinct, rotating game class; higher ranked characters have a wider pool.
  const pool=(rank>=3?[...favorites,...[0,1,2,3,4,5].filter(x=>!favorites.includes(x))]:rank>=2?favorites:favorites.slice(0,2)).filter(x=>x<count);
  const classes=pool.length?pool:[0],index=Math.abs((life|0)+Math.floor((slot|0)/ROLES.length))%classes.length;
  const primary=classes[index],secondary=[0,4,5].find(id=>id!==primary&&id<count)??primary;
  return {primary,secondary,rank};
}
const CELL=.5,SIZE=128,INFLATE=.57,NODE_LIMIT=5000;
const SENSE_CELL=32,MAX_INTEL=24;
export const DIFFICULTIES=Object.freeze({
  recruit:{skill:.70,react:1.37,aim:.76,awareness:.82},
  regular:{skill:1,react:1,aim:1,awareness:1},
  veteran:{skill:1.20,react:.76,aim:1.14,awareness:1.12}
});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const distSq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

// Shared arcade character animation: smooth orientation and a visual-only gait accent.
export function turnToward(current,want,dt,rate=4){
  const delta=Math.atan2(Math.sin(want-current),Math.cos(want-current)),yaw=current+clamp(delta,-rate*dt,rate*dt);
  return {yaw,error:Math.abs(Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw)))};
}
export function advanceFacing(b,target,dt,rate=4){
  if(!target?.alive){b.aim=0;b.err=9;b.aimActor=null;return false}
  const want=Math.atan2(-(target.pos.x-b.pos.x),-(target.pos.z-b.pos.z)),turn=turnToward(b.g.rotation.y,want,dt,rate);
  b.g.rotation.y=turn.yaw;b.err=turn.error;
  if(b.aimActor!==target||turn.error>.16){b.aim=0;b.aimActor=target}
  if(turn.error<=.16)b.aim=(b.aim||0)+dt;
  return turn.error<=.16;
}
export function advanceMotion(b,dt,rand,active){
  if(!b.alive||b.downed){b.jy=b.jv=b.slideT=0;b.accentPose='idle';return}
  // Ground position remains owned by the existing collision and movement integrator.
  b.slideT=Math.max(0,(b.slideT||0)-dt);
  if((b.jy||0)>0||b.jv>0){b.jv=(b.jv||0)-11*dt;b.jy=Math.max(0,(b.jy||0)+b.jv*dt);if(b.jy<=0)b.jv=0}
  if(active&&(!b.jy&&!b.slideT)){
    b.flairT=(b.flairT??rand(2.3,4.8))-dt;
    if(b.flairT<=0){b.flairT=rand(5,8);b.flairNext=b.flairNext==='hop'?'slide':'hop';if(b.flairNext==='hop')b.jv=3.1;else b.slideT=.42}
  }else if(!active)b.slideT=0;
  b.accentPose=b.slideT>0?'slide':b.jy>0||b.jv>0?'hop':active?'run':'idle';
}
export function createAI(c){
  const {V,rand}=c;
  const intel=[new Map(),new Map()];
  const blocked=new Uint8Array(SIZE*SIZE),cost=new Float32Array(SIZE*SIZE),from=new Int32Array(SIZE*SIZE),done=new Uint8Array(SIZE*SIZE);
  let budget=0,frameActors=null,navCache=null,clock=0,reviveAt=-Infinity,bucketAt=-Infinity,bucketSize=-1;
  const buckets=new Map(),rescues=new Map(),coverClaims=new Map();
  const counters={thoughts:0,visibilityChecks:0,paths:0};
  const difficulty=()=>DIFFICULTIES[c.difficulty?.()]||DIFFICULTIES.regular;
  const cellKey=(x,z)=>Math.floor(x/SENSE_CELL)+':'+Math.floor(z/SENSE_CELL);
  function nearby(b,r,all){
    if(all!==frameActors)return all.filter(a=>a&&distSq(a.pos,b.pos)<=r*r);
    const out=[],pad=2,minX=Math.floor((b.pos.x-r-pad)/SENSE_CELL),maxX=Math.floor((b.pos.x+r+pad)/SENSE_CELL),minZ=Math.floor((b.pos.z-r-pad)/SENSE_CELL),maxZ=Math.floor((b.pos.z+r+pad)/SENSE_CELL);
    for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++)for(const a of buckets.get(x+':'+z)||[])if(a.alive&&!a.downed&&distSq(a.pos,b.pos)<=r*r)out.push(a);
    return out;
  }
  function makeRescueAssignments(all,now){
    rescues.clear();
    const player=c.player(),used=new Set();
    for(const down of all.filter(a=>a.alive&&a.downed&&!a.isZombie)){
      let best=null,bestScore=Infinity;
      for(const a of all){
        if(a===player||a===down||a.remote||a.isZombie||!a.alive||a.downed||a.team!==down.team||a.hp<25||used.has(a))continue;
        const d=dist(a.pos,down.pos);
        if(d>=26)continue;
        const priority=d+(a.role==='support'?-4:0)+(a.target?.alive?9:0)+(a.hp<45?5:0);
        if(priority<bestScore){bestScore=priority;best=a}
      }
      if(best){rescues.set(best,down);used.add(best)}
    }
    reviveAt=now;
  }
  function frame(all){
    budget=3;navCache=null;clock=c.now();frameActors=Array.isArray(all)?all:null;
    counters.thoughts=0;counters.visibilityChecks=0;counters.paths=0;
    if(frameActors){
      // Spatial membership changes on a separate clock; movement remains every frame.
      if(clock-bucketAt>=.075||clock<bucketAt||bucketSize!==all.length){buckets.clear();bucketAt=clock;bucketSize=all.length;
        for(const a of all){if(!a?.alive||a.downed)continue;const key=cellKey(a.pos.x,a.pos.z);let list=buckets.get(key);if(!list)buckets.set(key,list=[]);list.push(a)}
        for(const [wall,claim] of coverClaims)if(claim.until<=clock||!claim.bot.alive||claim.bot.downed)coverClaims.delete(wall);
      }
      if(clock-reviveAt>=.16||clock<reviveAt)makeRescueAssignments(all,clock);
    }
  }
  function shouldThink(b){
    const now=c.now();
    if((b.nextDecision??-Infinity)>now)return false;
    const d=c.player()?dist(b.pos,c.player().pos):0,fast=b.target?.alive||b.alert>0||b.reviveTarget?.downed;
    const interval=fast?.13:d<70?.21:d<180?.37:.65;
    // Stagger each decision; near actors are evaluated more often than distant ones.
    b.nextDecision=now+interval+rand(0,.035);
    return true;
  }
  function validPoint(b,x,z){
    if(c.walkable(x,z))return {x,z};
    for(const r of [1,2,4])for(let i=0;i<8;i++){
      const a=i*Math.PI/4+(b.phase||0);
      const q={x:x+Math.cos(a)*r,z:z+Math.sin(a)*r};
      if(c.walkable(q.x,q.z))return q;
    }
    return null;
  }

  // ---- navigation ----
  function straight(a,x,z){
    const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
    if(d<.01)return true;
    const n=Math.min(d,26);
    for(let t=.6;t<n;t+=.6)if(!c.walkable(a.x+dx*t/d,a.z+dz*t/d))return false;
    return c.walkable(a.x+dx*n/d,a.z+dz*n/d);
  }
  function astar(start,gx,gz){
    const ox=start.x-SIZE*CELL/2,oz=start.z-SIZE*CELL/2;
    blocked.fill(0);done.fill(0);cost.fill(1e9);
    counters.paths++;
    for(const w of (navCache??=c.navWalls())){
      const x0=Math.max(0,Math.ceil((w.x-w.w/2-INFLATE-ox)/CELL)),x1=Math.min(SIZE-1,Math.floor((w.x+w.w/2+INFLATE-ox)/CELL));
      const z0=Math.max(0,Math.ceil((w.z-w.d/2-INFLATE-oz)/CELL)),z1=Math.min(SIZE-1,Math.floor((w.z+w.d/2+INFLATE-oz)/CELL));
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)blocked[z*SIZE+x]=1;
    }
    const s=(SIZE/2)*SIZE+SIZE/2;
    const tx=Math.max(1,Math.min(SIZE-2,Math.round((gx-ox)/CELL))),tz=Math.max(1,Math.min(SIZE-2,Math.round((gz-oz)/CELL)));
    const h=i=>{const dx=Math.abs(i%SIZE-tx),dz=Math.abs((i/SIZE|0)-tz);return Math.max(dx,dz)+.414*Math.min(dx,dz)};
    const heap=[[h(s),s]];
    const push=(f,i)=>{let n=heap.length;heap.push([f,i]);while(n){const p=(n-1)>>1;if(heap[p][0]<=f)break;heap[n]=heap[p];n=p}heap[n]=[f,i]};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let n=0;for(;;){let k=n*2+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=last[0])break;heap[n]=heap[k];n=k}heap[n]=last}return top[1]};
    cost[s]=0;from[s]=-1;
    let best=s,bestH=h(s),nodes=0;
    while(heap.length&&nodes<NODE_LIMIT){
      const i=pop();if(done[i])continue;done[i]=1;nodes++;
      const hi=h(i);if(hi<bestH){bestH=hi;best=i}
      if(hi<1)break;
      const x=i%SIZE,z=i/SIZE|0;
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dz)continue;
        const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=SIZE||nz>=SIZE)continue;
        const n=nz*SIZE+nx;if(blocked[n]||done[n])continue;
        if(dx&&dz&&(blocked[z*SIZE+nx]||blocked[nz*SIZE+x]))continue;
        const g=cost[i]+(dx&&dz?1.414:1);
        if(g<cost[n]){cost[n]=g;from[n]=i;push(g+h(n)*1.15,n)}
      }
    }
    const cells=[];for(let i=best;i>=0&&i!==s;i=from[i])cells.push(i);
    cells.reverse();
    // keep only the turning points
    const out=[];let lastDir=null;
    for(let k=0;k<cells.length;k++){
      const prev=k?cells[k-1]:s,dir=cells[k]-prev;
      if(lastDir!==null&&dir!==lastDir)out.push(prev);
      lastDir=dir;
    }
    if(cells.length)out.push(cells[cells.length-1]);
    return out.map(i=>({x:ox+(i%SIZE)*CELL,z:oz+(i/SIZE|0)*CELL}));
  }
  /* Point the bot should walk toward right now to reach b.goal. */
  function waypoint(b,now){
    const g=b.goal;
    const stale=!b.path||Math.hypot(g.x-b.pathX,g.z-b.pathZ)>3.5||now>b.pathUntil;
    if(stale){
      if(straight(b.pos,g.x,g.z)){b.path=[];b.pathX=g.x;b.pathZ=g.z;b.pathUntil=now+.55}
      else if(budget>0){
        budget--;b.path=astar(b.pos,g.x,g.z);b.pathX=g.x;b.pathZ=g.z;b.pathUntil=now+(b.path.length?rand(1.8,2.8):.45);
      }else if(!b.path?.length){
        // Three nav jobs per render tick: while waiting, avoid pushing into a wall.
        const d=dist(b.pos,g)||1,dx=(g.x-b.pos.x)/d,dz=(g.z-b.pos.z)/d;
        for(const angle of [.65,-.65,1.35,-1.35]){const x=b.pos.x+(dx*Math.cos(angle)-dz*Math.sin(angle))*2,z=b.pos.z+(dx*Math.sin(angle)+dz*Math.cos(angle))*2;if(straight(b.pos,x,z))return {x,z}}
        return b.pos;
      }
    }
    const path=b.path;
    if(path){while(path.length&&Math.hypot(path[0].x-b.pos.x,path[0].z-b.pos.z)<.45)path.shift();if(path.length)return path[0]}
    return g;
  }

  // ---- cover ----
  const eye=(p,h)=>V(p.x,c.height(p.x,p.z)+h,p.z);
  /* Scores spots behind nearby walls: hidden when crouched, can lean out to shoot, close, near the wanted range. */
  function releaseCover(b,now,cooldown=true){
    const old=b.cover;
    if(old?.wall&&coverClaims.get(old.wall)?.bot===b)coverClaims.delete(old.wall);
    if(old?.wall){b.lastCoverWall=old.wall;b.lastCoverAt=now}
    b.cover=null;b.coverUntil=0;b.peeking=false;
    if(cooldown)b.coverCooldown=now+rand(4,6);
  }
  function findCover(b,threat,want,emergency=false){
    const te=c.eyePt(threat),now=c.now();
    const near=[];
    for(const w of c.walls()){const d=Math.abs(w.x-b.pos.x)+Math.abs(w.z-b.pos.z);if(d<20)near.push([d,w])}
    near.sort((a,z)=>a[0]-z[0]);
    let best=null,bestScore=-1e9;
    for(const [,w] of near.slice(0,8)){
      const claim=coverClaims.get(w);
      if(claim&&claim.bot!==b&&claim.until>now)continue;
      if(w===b.lastCoverWall&&now-(b.lastCoverAt||0)<12)continue;
      let ax=w.x-threat.pos.x,az=w.z-threat.pos.z;const len=Math.hypot(ax,az)||1;ax/=len;az/=len;
      const alongX=w.w>=w.d;
      for(const s of [-.7,0,.7]){
        const px=w.x+(alongX?s*w.w/2:0)+ax*((alongX?.0:w.w/2)+1),pz=w.z+(alongX?0:s*w.d/2)+az*((alongX?w.d/2:0)+1);
        if(!c.walkable(px,pz))continue;
        const spot={x:px,z:pz};
        if(c.clearLine(te,eye(spot,.9)))continue;
        let peek=null;
        for(const side of [1,-1]){const q={x:px-az*side*1.8,z:pz+ax*side*1.8};if(c.walkable(q.x,q.z)&&c.clearLine(eye(q,1.5),te)){peek=q;break}}
        if(!peek&&!emergency)continue; // a blind corner is not a standing position
        const reach=Math.hypot(px-b.pos.x,pz-b.pos.z),range=Math.hypot(px-threat.pos.x,pz-threat.pos.z);
        const crowd=nearby(b,18,frameActors||[]).filter(a=>a!==b&&a.alive&&a.team===b.team&&dist(a.pos,spot)<3).length;
        if(crowd&&!emergency)continue;
        const score=(peek?6:-5)-reach*.35-Math.abs(range-want)*.08-crowd*4;
        if(score>bestScore){bestScore=score;best={hide:spot,peek,wall:w}}
      }
    }
    if(best){coverClaims.set(best.wall,{bot:b,until:now+4});b.coverStarted=now}
    return best;
  }

  // ---- squad knowledge: observations rather than live enemy coordinates ----
  function prune(team,now){
    const m=intel[team];
    for(const [k,i] of m)if(now-i.t>i.ttl||(i.enemy&&(!i.enemy.alive||i.enemy.downed)))m.delete(k);
    while(m.size>MAX_INTEL)m.delete(m.keys().next().value);
  }
  function report(b,enemy,source='sight'){
    if(b.team<0||b.team>1||!enemy?.pos)return;
    const now=c.now(),m=intel[b.team],heard=source==='sound';
    const key=heard?'sound:'+cellKey(enemy.pos.x,enemy.pos.z):enemy;
    // Repeated sound updates share a grid cell instead of leaking temporary objects.
    m.delete(key);m.set(key,{x:enemy.pos.x,z:enemy.pos.z,t:now,ttl:heard?4.5:9,source,enemy:heard?null:enemy});
    prune(b.team,now);
  }
  function known(b){
    if(b.team<0||b.team>1)return null;
    const now=c.now();prune(b.team,now);let best=null,score=Infinity;
    for(const i of intel[b.team].values()){
      const d=dist(b.pos,i),age=now-i.t;
      if(d>150||b.ignoredTip===i||(b.ignoredCell===cellKey(i.x,i.z)&&now<(b.ignoredUntil||0)))continue;
      const n=d+age*5+(i.source==='sound'?12:0);
      if(n<score){score=n;best=i}
    }
    return best;
  }
  const goto=(b,x,z)=>{
    const safe=validPoint(b,x,z);b.goal.set(safe?.x??b.pos.x,0,safe?.z??b.pos.z);
  };
  function investigate(b,tip,all,now){
    const d=dist(b.pos,tip),dx=(tip.x-b.pos.x)/(d||1),dz=(tip.z-b.pos.z)/(d||1);
    b.face={x:tip.x,z:tip.z};
    const cell=cellKey(tip.x,tip.z);
    if(b.ignoredCell===cell&&now<(b.ignoredUntil||0))return false;
    if(d<3||b.searchCell===cell&&b.searchUntil>0){
      if(b.searchCell!==cell){b.searchTip=tip;b.searchCell=cell;b.searchUntil=now+rand(1.5,3);b.searchAngle=b.phase||0}
      if(now<b.searchUntil){b.state='Search';b.stance=0;b.hold=false;const a=b.searchAngle+(now-b.searchUntil)*.85;goto(b,tip.x+Math.cos(a)*3,tip.z+Math.sin(a)*3);return true}
      b.lastKnown=null;b.ignoredTip=tip;b.ignoredCell=cell;b.ignoredUntil=now+5;b.searchTip=null;b.searchCell=null;return false;
    }
    if(b.searchTip===tip&&now>b.searchUntil){b.lastKnown=null;b.ignoredTip=tip;b.searchTip=null;return false}
    b.searchTip=null;
    if(b.role==='flanker'&&d>14){
      if((b.flankUntil||0)<=now){b.flankUntil=now+5;b.flankSide=-(b.flankSide||(b.phase>3?1:-1))}
      const side=b.flankSide;goto(b,tip.x-dz*side*12,tip.z+dx*side*12);b.state='Flank';return true
    }
    if((b.role==='defender'||b.role==='recon')&&d<(b.role==='defender'?23:34)&&d>10){
      // Short watch windows, not indefinite camping on old intel.
      if(b.watchCell!==cell){b.watchCell=cell;b.watchTip=tip;b.watchUntil=now+rand(1.2,2)}
      if(now<b.watchUntil){goto(b,b.pos.x,b.pos.z);b.state=b.role==='defender'?'Hold':'Watch';b.hold=true;b.stance=1;return true}
    }
    if(b.role==='support'){
      let mate=null,best=30*30;
      for(const a of nearby(b,30,all)){const n=distSq(a.pos,b.pos);if(a!==b&&a.alive&&!a.downed&&a.team===b.team&&a.role==='assault'&&n<best){mate=a;best=n}}
      if(mate&&dist(mate.pos,tip)>4){goto(b,mate.pos.x-dx*4,mate.pos.z-dz*4);b.state='Support';return true}
    }
    goto(b,tip.x,tip.z);b.state='Investigate';return true;
  }

  function think(b,all){
    const now=c.now(),dt=Math.min(.6,Math.max(.02,now-(b.lt??now)));b.lt=now;counters.thoughts++;
    const profile=difficulty();b.skillBase??=b.skill||.65;b.skill=clamp(b.skillBase*profile.skill,.3,1.25);
    b.aiAimFactor=profile.aim;b.role??=ROLES[0];b.hold=false;
    if(b.downed||!b.alive)return;
    const br=c.mode()==='Battle Royale',zone=c.zone(),blind=(b.blindUntil||0)>performance.now();
    if(br&&zone&&dist(b.pos,zone)>zone.r*.83){b.state='Zone';goto(b,zone.x,zone.z);b.target=null;b.seen=0;b.seenTarget=null;b.stance=0;return}
    if(b.hp<35&&b.med&&(b.medAt||0)<=now){b.hp=Math.min(b.maxHp||100,b.hp+40);b.med--;b.medAt=now+4}

    // Evaluate visible targets in the existing rendered world. Only the nearest
    // credible candidates require line-of-sight tests; blind bots cannot acquire.
    let near=null,dist2=Infinity;
    const reach=Math.min(c.sightSq(b)*(b.role==='recon'?1.3:1)*profile.awareness**2,Math.max(2500,c.range(b)**2));
    if(!blind){
      const candidates=[];
      for(const a of nearby(b,Math.sqrt(reach),all)){
        if(a===b||!a.alive||a.downed||a.team===b.team)continue;
        const d=b.pos.distanceToSquared(a.pos);if(d>=reach)continue;
        const m=Math.sqrt(d),score=40/(m+8)+(a.target===b?1.2:0)+(b.hitBy===a&&now-b.hitTime<3?1.6:0)+(a.hp<45?.5:0)+(b.target===a?.85:0);
        candidates.push({a,d,score});
      }
      candidates.sort((a,z)=>z.score-a.score);
      for(const item of candidates.slice(0,8)){counters.visibilityChecks++;if(c.canSee(b,item.a)){near=item.a;dist2=item.d;break}}
    }

    // One support/nearby bot responds to each downed ally. An immediate visual
    // threat takes precedence; a different eligible teammate can assist next.
    if(all!==frameActors||now-reviveAt>=.16)makeRescueAssignments(all,now);
    const casualty=rescues.get(b);
    if(casualty?.alive&&casualty.downed&&(!near||dist2>24*24||dist(b.pos,casualty.pos)<2.35&&b.hp>60)){
      b.seen=0;b.seenTarget=null;
      if(c.revive(b,[casualty],dt))return;
    }
    b.reviveTarget=null;
    if(near){
      if(b.seenTarget!==near){b.seenTarget=near;b.seen=0;b.aim=0;b.target=null}
      b.seen=(b.seen||0)+dt;
      const react=clamp((.22+(1.2-b.skill)*.4+Math.sqrt(dist2)/150-(b.hitBy===near?.15:0))*profile.react,.13,1.5);
      if(b.seen<react){b.state='Spotted';b.face={x:near.pos.x,z:near.pos.z};goto(b,b.pos.x,b.pos.z);return}
    }else{b.seen=0;b.seenTarget=null}

    if(near){
      const d=Math.sqrt(dist2),want=Math.min(RANGE[b.role]||14,c.range(b)*.7);
      b.target=near;b.lastKnown={x:near.pos.x,z:near.pos.z,t:now};report(b,near);
      const hurt=b.hp<40,dry=b.ammo<=0||b.reloadBusy;
      const allowCover=hurt||dry||b.role==='defender'||b.role==='recon'||b.role==='survivalist';
      if(b.cover&&(now>b.coverUntil||b.coverFor!==near||!allowCover))releaseCover(b,now);
      if(!b.cover&&allowCover&&now>(b.coverCooldown||0)&&now>(b.coverProbeAt||0)){
        b.cover=findCover(b,near,want,hurt||dry);b.coverFor=near;
        b.coverProbeAt=now+rand(2,3);b.coverUntil=now+rand(2.5,3.8);b.peekUntil=0;b.peeking=false;
      }
      const useCover=b.cover&&allowCover;
      if(useCover){
        const atHide=dist(b.pos,b.cover.hide)<1.6;
        if(hurt||dry){b.peeking=false;b.peekUntil=now+.65}
        else if(b.peeking&&now>b.peekUntil){b.peeking=false;b.peekUntil=now+rand(.18,.4)}
        else if(atHide&&!b.peeking&&now>(b.peekUntil||0)){b.peeking=true;b.peekUntil=now+rand(.85,1.3)}
        const point=b.peeking&&!hurt&&!dry&&b.cover.peek||b.cover.hide;
        goto(b,point.x,point.z);
        b.state=hurt?'Retreat':dry?'Reload':b.peeking?'Peek':'Cover';
        b.stance=b.state==='Peek'?0:1;
      }else if(hurt||dry){
        const dx=b.pos.x-near.pos.x,dz=b.pos.z-near.pos.z,l=Math.hypot(dx,dz)||1;
        goto(b,b.pos.x+dx/l*7,b.pos.z+dz/l*7);b.state=hurt?'Retreat':'Reload';b.stance=0;
      }else{
        if(now>(b.moveUntil||0)){
          b.moveUntil=now+rand(.9,1.6);
          const dx=near.pos.x-b.pos.x,dz=near.pos.z-b.pos.z,l=Math.hypot(dx,dz)||1,push=d>want+3?8:d<want-4?-4:2;
          b.moveSide=-(b.moveSide||(b.phase>3?1:-1));const side=b.moveSide*(b.role==='flanker'?7:4);
          goto(b,b.pos.x+dx/l*push-dz/l*side,b.pos.z+dz/l*push+dx/l*side);
        }
        b.state=b.role==='assault'?'Push':b.role==='flanker'?'Flank':'Combat';b.stance=b.role==='recon'?1:0;
      }
      return;
    }

    b.target=null;b.stance=0;
    // Finish an already-leased peek window even when briefly obscured, then leave.
    if(b.cover&&now<b.coverUntil&&!blind&&b.cover.peek&&b.lastKnown&&now-b.lastKnown.t<4&&!b.reloadBusy&&b.hp>=40){
      b.state='Peek';b.face={x:b.lastKnown.x,z:b.lastKnown.z};goto(b,b.cover.peek.x,b.cover.peek.z);return;
    }
    if(b.cover)releaseCover(b,now);
    if(b.reserve>0&&b.ammo<=3&&!b.reloadBusy)b.wantReload=true;
    if(b.order&&b.order.until>now){b.state=b.order.kind;const point=b.order.kind==='assist'?c.player()?.pos:b.order.point;if(point)goto(b,point.x,point.z);return}
    if(blind){b.state='Disoriented';goto(b,b.pos.x,b.pos.z);return}
    if(b.alert>0&&b.heard&&b.heard!==b.lastHeard){
      b.lastHeard=b.heard;report(b,{pos:b.heard},'sound');b.lastKnown={x:b.heard.x,z:b.heard.z,t:now};
    }
    const tip=b.lastKnown&&now-b.lastKnown.t<8?b.lastKnown:known(b);
    if(tip&&investigate(b,tip,all,now))return;
    b.face=null;
    if(b.reloadBusy){b.state='Reload';return}
    if(['Retreat','Reload','Cover','Peek','Disoriented','Spotted','Search','Revive teammate','Hold','Watch','Investigate'].includes(b.state))b.state='Regroup';
    c.objective(b);
  }

  function patrol(b,radius,cx=0,cz=0){
    const now=c.now(),size=Math.max(2,radius*.58);
    if(b.patrolPoint&&Math.hypot(b.patrolPoint.x-cx,b.patrolPoint.z-cz)>radius*.93)b.patrolUntil=0;
    // Each bot rotates through a distinct permutation of nine zones, not a single midpoint.
    if(b.patrolPoint&&now<(b.patrolUntil||0)&&dist(b.pos,b.patrolPoint)>4){
      if(!b.patrolSample||now-b.patrolSample.t>3){
        if(b.patrolSample&&dist(b.pos,b.patrolSample)<1)b.patrolUntil=0;
        b.patrolSample={x:b.pos.x,z:b.pos.z,t:now};
      }
      if(now<b.patrolUntil){goto(b,b.patrolPoint.x,b.patrolPoint.z);b.state='Patrol';return true}
    }
    const phase=b.patrolIndex??Math.floor((b.phase||0)*9/6),seed=(b.aiSlot||0)+b.team*3;
    for(let k=0;k<9;k++){
      const n=(phase+k*5+seed*2)%9,x=(n%3-1)*size,z=((n/3|0)-1)*size;
      const jitter=rand(-radius*.12,radius*.12),q=validPoint(b,cx+x+jitter,cz+z-jitter*.8);
      if(!q||dist(q,b.pos)<7)continue;
      b.patrolIndex=(phase+k*5+5)%9;b.patrolPoint=q;b.patrolUntil=now+Math.max(14,dist(q,b.pos)/2.8);b.patrolSample={x:b.pos.x,z:b.pos.z,t:now};
      goto(b,q.x,q.z);b.state='Patrol';return true;
    }
    return false;
  }
  function loadout(b,count,initial=false){
    if(initial)b.loadoutLife=0;else b.loadoutLife=(b.loadoutLife||0)+1;
    const d=c.difficulty?.()||'regular',rank=clamp((d==='veteran'?3:d==='regular'?2:1)+(b.skillBase>.95?1:0),1,3);
    const chosen=arcadeLoadout(b.role,rank,b.loadoutLife,b.aiSlot,count);b.arcadeLoadout=chosen;return chosen;
  }
  return {
    think,waypoint,frame,shouldThink,patrol,loadout,
    diagnostics(){return {...counters,intel:intel.map(m=>m.size),rescuers:rescues.size,coverClaims:coverClaims.size}},
    reset(){intel[0].clear();intel[1].clear();buckets.clear();rescues.clear();coverClaims.clear();frameActors=null;navCache=null;reviveAt=-Infinity;bucketAt=-Infinity;bucketSize=-1},
    assign(bots){const n=[0,0,0];for(const b of bots){const t=Math.min(2,b.team);b.aiSlot=n[t];b.role=c.mode()==='Battle Royale'?ROLES[(n[2]++ +5)%ROLES.length]:ROLES[n[t]++%ROLES.length];b.skillBase=b.skill||.65;b.nextDecision=rand(0,.15)}},

    /* Being shot tells a bot where the shooter is. */
    hurt(a,by){if(!by?.pos||by===a||by.team===a.team)return;a.hitBy=by;a.hitTime=c.now();a.alert=4;a.heard=by.pos.clone();a.lastKnown={x:by.pos.x,z:by.pos.z,t:c.now()};a.nextDecision=0;report(a,by,'hit')},
    clear(b){b.aimActor=null;b.gameObjective=null;b.zombieTargetAt=0;b.flairT=undefined;b.flairNext=null;b.accentPose='idle';releaseCover(b,c.now(),false);b.coverCooldown=0;b.coverProbeAt=0;b.lastCoverWall=null;b.patrolPoint=null;b.patrolUntil=0;b.patrolSample=null;b.searchCell=null;b.watchCell=null;b.ignoredCell=null;b.ignoredUntil=0;b.flankUntil=0;b.path=null;b.cover=null;b.coverFor=null;b.coverUntil=0;b.lastKnown=null;b.lastHeard=null;b.heard=null;b.ignoredTip=null;b.searchTip=null;b.watchTip=null;b.reviveTarget=null;b.face=null;b.target=null;b.hitBy=null;b.seen=0;b.seenTarget=null;b.nextDecision=0;b.lt=undefined;b.alert=0;b.peeking=false;b.peekUntil=0;b.moveUntil=0;b.medAt=0;b.wantReload=false;b.aim=0;b.burstLeft=0;b.slideT=0;b.jy=b.jv=0}
  };
}
