// Vector Strike tactical AI: squad roles, shared intel, cover scoring and grid path-finding.
// vector3d.js passes a context object; nothing here touches the renderer.
export const ROLES=['assault','defender','flanker','support','recon','survivalist'];
const RANGE={assault:10,defender:24,flanker:14,support:20,recon:42,survivalist:28};
const CELL=.5,SIZE=128,INFLATE=.57,NODE_LIMIT=5000;

export function createAI(c){
  const {V,rand}=c;
  const intel=[new Map(),new Map()];
  const blocked=new Uint8Array(SIZE*SIZE),cost=new Float32Array(SIZE*SIZE),from=new Int32Array(SIZE*SIZE),done=new Uint8Array(SIZE*SIZE);
  let budget=0;

  // ---- navigation ----
  function straight(a,x,z){
    const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
    if(d>24)return false;
    for(let t=.5;t<d;t+=.5)if(!c.walkable(a.x+dx*t/d,a.z+dz*t/d))return false;
    return true;
  }
  function astar(start,gx,gz){
    const ox=start.x-SIZE*CELL/2,oz=start.z-SIZE*CELL/2;
    blocked.fill(0);done.fill(0);cost.fill(1e9);
    for(const w of c.navWalls()){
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
    const stale=!b.path||Math.hypot(g.x-b.pathX,g.z-b.pathZ)>2.5||now>b.pathUntil;
    if(stale){
      if(straight(b.pos,g.x,g.z)){b.path=[];b.pathX=g.x;b.pathZ=g.z;b.pathUntil=now+.6}
      else if(budget>0){budget--;b.path=astar(b.pos,g.x,g.z);b.pathX=g.x;b.pathZ=g.z;b.pathUntil=now+rand(1.8,2.8)}
    }
    const path=b.path;
    if(path){while(path.length&&Math.hypot(path[0].x-b.pos.x,path[0].z-b.pos.z)<.45)path.shift();if(path.length)return path[0]}
    return g;
  }

  // ---- cover ----
  const eye=(p,h)=>V(p.x,c.height(p.x,p.z)+h,p.z);
  /* Scores spots behind nearby walls: hidden when crouched, can lean out to shoot, close, near the wanted range. */
  function findCover(b,threat,want){
    const te=c.eyePt(threat);
    const near=[];
    for(const w of c.walls()){const d=Math.abs(w.x-b.pos.x)+Math.abs(w.z-b.pos.z);if(d<20)near.push([d,w])}
    near.sort((a,z)=>a[0]-z[0]);
    let best=null,bestScore=-1e9;
    for(const [,w] of near.slice(0,8)){
      let ax=w.x-threat.pos.x,az=w.z-threat.pos.z;const len=Math.hypot(ax,az)||1;ax/=len;az/=len;
      const alongX=w.w>=w.d;
      for(const s of [-.7,0,.7]){
        const px=w.x+(alongX?s*w.w/2:0)+ax*((alongX?.0:w.w/2)+1),pz=w.z+(alongX?0:s*w.d/2)+az*((alongX?w.d/2:0)+1);
        if(!c.walkable(px,pz))continue;
        const spot={x:px,z:pz};
        if(c.clearLine(te,eye(spot,.9)))continue;
        let peek=null;
        for(const side of [1,-1]){const q={x:px-az*side*1.8,z:pz+ax*side*1.8};if(c.walkable(q.x,q.z)&&c.clearLine(eye(q,1.5),te)){peek=q;break}}
        const reach=Math.hypot(px-b.pos.x,pz-b.pos.z),range=Math.hypot(px-threat.pos.x,pz-threat.pos.z);
        const score=(peek?6:0)-reach*.35-Math.abs(range-want)*.08;
        if(score>bestScore){bestScore=score;best={hide:spot,peek}}
      }
    }
    return best;
  }

  // ---- squad knowledge ----
  function report(b,enemy){if(b.team<2)intel[b.team].set(enemy,{x:enemy.pos.x,z:enemy.pos.z,t:c.now()})}
  function known(b){
    if(b.team>1)return null;
    let best=null,bd=1e9;
    for(const [enemy,i] of intel[b.team]){
      if(!enemy.alive||enemy.downed||c.now()-i.t>9){intel[b.team].delete(enemy);continue}
      const d=Math.hypot(i.x-b.pos.x,i.z-b.pos.z);if(d<bd){bd=d;best=i}
    }
    return best;
  }
  const goto=(b,x,z)=>b.goal.set(x,0,z);

  function think(b,all){
    const now=c.now(),dt=Math.min(.6,Math.max(.02,now-(b.lt??now)));b.lt=now;
    b.role??=ROLES[0];b.hold=false;
    const br=c.mode()==='Battle Royale',zone=c.zone();
    if(b.downed)return;
    if(c.revive(b,all,dt))return;
    const blind=(b.blindUntil||0)>performance.now();
    if(br&&Math.hypot(b.pos.x-zone.x,b.pos.z-zone.z)>zone.r*.83){b.state='Zone';goto(b,zone.x,zone.z);b.target=null;return}
    if(b.hp<35&&b.med){b.hp=Math.min(100,b.hp+40);b.med--;b.state='Recover'}

    // threat evaluation: distance, who is shooting me, weak targets, stickiness
    let near=null,score=0,dist=Infinity;
    const reach=Math.min(c.sightSq(b)*(b.role==='recon'?1.3:1),Math.max(2500,c.range(b)**2));
    for(const a of all){
      if(blind||a===b||!a.alive||a.downed||a.team===b.team)continue;
      const d=b.pos.distanceToSquared(a.pos);if(d>=reach)continue;
      const m=Math.sqrt(d),s=40/(m+8)+(a.target===b?1.2:0)+(b.hitBy===a&&now-b.hitTime<3?1.6:0)+(a.hp<45?.5:0)+(b.target===a?.6:0);
      if(s>score&&c.canSee(b,a)){score=s;near=a;dist=d}
    }
    if(near){
      b.seen=(b.seen||0)+dt;
      const react=.22+(1.2-(b.skill||.65))*.4+Math.sqrt(dist)/150-(b.hitBy===near?.2:0);
      if(b.seen<react){b.state='Spotted';goto(b,b.pos.x,b.pos.z);return}
    }else b.seen=0;

    if(near){
      const d=Math.sqrt(dist),want=Math.min(RANGE[b.role],c.range(b)*.7);
      b.target=near;b.lastKnown={x:near.pos.x,z:near.pos.z,t:now};report(b,near);
      const hurt=b.hp<40,dry=b.ammo<=0;
      if(!b.cover||b.coverFor!==near||now>b.coverUntil){b.cover=findCover(b,near,want);b.coverFor=near;b.coverUntil=now+rand(2.5,4.5)}
      const useCover=b.cover&&(hurt||dry||b.role==='defender'||b.role==='recon'||b.role==='survivalist'||d>14);
      if(useCover){
        if(now>(b.peekUntil||0)){b.peeking=!b.peeking;b.peekUntil=now+(b.peeking?rand(1.4,2.4):rand(.5,1.1))}
        const p=b.peeking&&!hurt&&!dry&&b.cover.peek||b.cover.hide;
        goto(b,p.x,p.z);
        b.state=hurt?'Retreat':b.peeking?'Peek':'Cover';
        b.stance=b.state==='Peek'?0:1;
      }else if(hurt||dry){
        const dx=b.pos.x-near.pos.x,dz=b.pos.z-near.pos.z,l=Math.hypot(dx,dz)||1;
        goto(b,b.pos.x+dx/l*12,b.pos.z+dz/l*12);b.state='Retreat';b.stance=0;
      }else{
        // open ground: keep moving, close or open the distance to suit the role
        if(now>(b.moveUntil||0)){
          b.moveUntil=now+rand(.7,1.5);
          const dx=near.pos.x-b.pos.x,dz=near.pos.z-b.pos.z,l=Math.hypot(dx,dz)||1,push=d>want+3?7:d<want-4?-6:0;
          const side=(Math.random()<.5?-1:1)*(b.role==='flanker'?7:4);
          goto(b,b.pos.x+dx/l*push-dz/l*side,b.pos.z+dz/l*push+dx/l*side);
        }
        b.state=b.role==='assault'?'Push':b.role==='flanker'?'Flank':'Combat';
        b.stance=b.role==='recon'?1:0;
      }
      return;
    }

    b.target=null;b.stance=0;b.cover=null;
    if(b.order&&b.order.until>now){b.state=b.order.kind;const p=b.order.kind==='assist'?c.player().pos:b.order.point;goto(b,p.x,p.z);return}
    if(b.alert>0&&b.heard){report(b,{pos:b.heard,alive:true});b.lastKnown={x:b.heard.x,z:b.heard.z,t:now}}
    const tip=b.lastKnown&&now-b.lastKnown.t<8?b.lastKnown:known(b);
    if(tip){
      const dx=tip.x-b.pos.x,dz=tip.z-b.pos.z,d=Math.hypot(dx,dz)||1;
      b.face={x:tip.x,z:tip.z};
      if(d<3&&tip===b.lastKnown){b.lastKnown=null}
      else if(b.role==='flanker'&&d>14){const s=b.phase>3?1:-1;goto(b,tip.x-dz/d*s*16,tip.z+dx/d*s*16);b.state='Flank';return}
      else if(b.role==='defender'&&d<35){goto(b,b.pos.x,b.pos.z);b.state='Hold';b.hold=true;b.stance=1;return}
      else if(b.role==='recon'&&d<45){goto(b,b.pos.x,b.pos.z);b.state='Watch';b.hold=true;b.stance=1;return}
      else if(b.role==='support'){
        const mate=all.filter(a=>a!==b&&a.alive&&a.team===b.team&&a.role==='assault').sort((a,z)=>a.pos.distanceToSquared(b.pos)-z.pos.distanceToSquared(b.pos))[0];
        const p=mate?mate.pos:tip;goto(b,p.x-dx/d*3,p.z-dz/d*3);b.state='Support';return
      }else{goto(b,tip.x,tip.z);b.state='Investigate';return}
    }
    b.face=null;
    c.objective(b);
  }

  return {
    think,waypoint,
    frame(){budget=3},
    reset(){intel[0].clear();intel[1].clear()},
    assign(bots){const n=[0,0,0];for(const b of bots){const t=Math.min(2,b.team);b.role=ROLES[n[t]++%ROLES.length]}},
    /* Being shot tells a bot where the shooter is. */
    hurt(a,by){a.hitBy=by;a.hitTime=c.now();a.alert=4;a.heard=by.pos.clone();a.lastKnown={x:by.pos.x,z:by.pos.z,t:c.now()};report(a,by)},
    clear(b){b.path=null;b.cover=null;b.lastKnown=null;b.face=null;b.target=null;b.hitBy=null;b.seen=0;b.lt=undefined}
  };
}
