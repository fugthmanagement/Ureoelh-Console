/* Stable local-metre plans for occupied City tower floors, independent of THREE.
   Hallways form one connected graph; units have their own room partitions/doors.
   Seed only depends on lot id, floor index and dimensions (never session RNG). */
(function(root){'use strict';
const HEIGHT=3.25,THICK=.18,round=n=>Math.round(n*1000)/1000,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=s=>{let a=hash(s);return()=>{a+=0x6d2b79f5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const rect=(x0,z0,x1,z1)=>[x0,z0,x1,z1].map(round),mid=(a,b)=>(a+b)/2;
const center=b=>({x:mid(b[0],b[2]),z:mid(b[1],b[3])});
const floorCount=b=>clamp(Math.floor(Number(b.h??b.size?.[2]??0)/HEIGHT),1,32);
const tower=b=>!!b&&floorCount(b)>1;
const palette=[['#d5d0c3','#6b7b82','#a28a73','#657968'],['#b8c0c5','#526477','#8a8275','#6e6163'],['#e0d4bf','#7b6f60','#a7845f','#54777b'],['#c6d0cf','#657f89','#8b9a92','#a08270'],['#d6d9d0','#7b756a','#9a8877','#758a9c']];
function plan(b,floor=0,options={}){const w=Number(b.w??b.size?.[0]??12),d=Number(b.d??b.size?.[1]??12),hw=w/2,hd=d/2,f=Math.max(0,Math.floor(floor)),seed=hash(`${b.id}:city-floor-v2:${f}`),r=rng(seed),residential=b.kind==='apartment'||b.kind==='house'||b.type==='apartment'||b.type==='hotel'||b.businessType==='hotel';
 const halls=[],units=[],walls=[],doors=[],fixtures=[],roomAreas=[],furnishing=palette[Math.floor(r()*palette.length)],unitKind=b.businessType==='hotel'||b.type==='hotel'?'suite':residential?'apartment':'office';
 const wall=(x0,z0,x1,z1,kind='partition')=>{if(Math.hypot(x1-x0,z1-z0)<.035)return;walls.push({a:{x:round(x0),z:round(z0)},b:{x:round(x1),z:round(z1)},kind})};
 const doorWall=(axis,at,lo,hi,door,kind='partition')=>{const half=door.width/2,coord=axis==='x'?door.x:door.z;if(axis==='x'){wall(lo,at,coord-half,at,kind);wall(coord+half,at,hi,at,kind)}else{wall(at,lo,at,coord-half,kind);wall(at,coord+half,at,hi,kind)}};
 const hallDepth=Math.min(d*.39,Math.max(2.05,2.3+r()*.60)),front=hd-hallDepth;
 const hallX=clamp((r()-.5)*w*.23,-hw+3,hw-3),stemW=Math.min(w*.32,2.05+r()*.45),left=hallX-stemW/2,right=hallX+stemW/2;
 halls.push({id:'elevator-lobby',bounds:rect(-hw,front,hw,hd)});
 // Spacious floors have a cross hall and a rear return hall, creating bends
 // and side entries rather than a repeated single straight row of rooms.
 const stem=d>=9.25&&w>=10.5&&front+hd>=5.8,backCorridor=stem&&d>=15&&w>=15&&r()>.30;
 const back=backCorridor?-hd+2.05:-hd;
 if(stem){halls.push({id:'central-concourse',bounds:rect(left,back,right,front)});if(backCorridor)halls.push({id:'rear-gallery',bounds:rect(-hw,-hd,hw,back)})}
 const addUnit=(bounds,face)=>{const i=units.length,x0=bounds[0],z0=bounds[1],x1=bounds[2],z1=bounds[3],uw=x1-x0,ud=z1-z0;if(uw<1.8||ud<1.8)return;
  const id=`${b.id}:floor:${f}:unit:${i}`,number=(f+1)*100+i+1,col=palette[Math.floor(r()*palette.length)],doorW=round(Math.min(1.55,(face==='front'||face==='back'?uw:ud)*.6)),cx=mid(x0,x1),cz=mid(z0,z1),side=face==='left'||face==='right',door={id:id+':entry',unitId:id,kind:'entry',x:side?(face==='right'?x1:x0):cx,z:side?cz:(face==='front'?z1:z0),width:doorW,axis:side?'z':'x',normal:face==='front'?{x:0,z:1}:face==='back'?{x:0,z:-1}:face==='right'?{x:1,z:0}:{x:-1,z:0}};
  const entry={x:round(door.x+door.normal.x*.65),z:round(door.z+door.normal.z*.65)},destination={x:round(door.x-door.normal.x*.90),z:round(door.z-door.normal.z*.90)};
  const unit={id,number,floor:f,bounds,entry,destination,door,layoutSeed:hash(`${seed}:${i}`),palette:col,kind:unitKind,rooms:[],bedrooms:0,baths:0};units.push(unit);doors.push(door);
  // Every unit owns its four boundary segments; shared partitions are merged
  // later so two neighbouring apartments never draw the same planar surfaces.
  const sideWall=(faceHere,axis,at,lo,hi)=>faceHere===face?doorWall(axis,at,lo,hi,door,'suite-wall'):(axis==='x'?wall(lo,at,hi,at,'suite-wall'):wall(at,lo,at,hi,'suite-wall'));
  sideWall('back','x',z0,x0,x1);sideWall('front','x',z1,x0,x1);sideWall('left','z',x0,z0,z1);sideWall('right','z',x1,z0,z1);
  const room=(name,use,box)=>{const a={id:`${id}:${name}`,use,bounds:box,unitId:id,palette:col};unit.rooms.push(a);roomAreas.push(a);return a};
  const fixture=(type,x,z,fw,fd,angle=0)=>{if(fw<.35||fd<.35)return;fixtures.push({type,x:round(x),z:round(z),w:round(fw),d:round(fd),angle,unitId:id,palette:col})};
  // Work in canonical coordinates: front door faces +v. Rotate/mirror the
  // private layout for left/right/rear entrances. No door opens into furniture.
  const U=side?ud:uw,V=side?uw:ud;const map=(u,v)=>face==='front'?{x:cx+u,z:cz+v}:face==='back'?{x:cx-u,z:cz-v}:face==='right'?{x:cx+v,z:cz-u}:{x:cx-v,z:cz+u};
  const boundsFor=(u0,v0,u1,v1)=>{const a=map(u0,v0),b=map(u1,v1);return rect(Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z))};
  const wf=(u0,v0,u1,v1)=>{const a=map(u0,v0),b=map(u1,v1);wall(a.x,a.z,b.x,b.z)};
  const rf=(n,t,u0,v0,u1,v1)=>room(n,t,boundsFor(u0,v0,u1,v1));
  const fx=(type,u,v,fw,fd,rot=0)=>{const p=map(u,v);fixture(type,p.x,p.z,side?fd:fw,side?fw:fd,(side?Math.PI/2:0)+rot)};
  const hu=U/2,hv=V/2;const divided=V>=5.4&&U>=4.0;
  if(divided){const split=round(-hv+V*(.48+r()*.09)),bathW=Math.max(1.70,Math.min(2.15,U*.36)),divider=hu-bathW;
   const gap=(lo,hi,at,key)=>{const dw=Math.min(1.55,(hi-lo)*.91),m=mid(lo,hi),p=map(m,at),a=map(lo,at),normal=face==='front'?{x:0,z:1}:face==='back'?{x:0,z:-1}:face==='right'?{x:1,z:0}:{x:-1,z:0};wf(lo,at,m-dw/2,at);wf(m+dw/2,at,hi,at);doors.push({id:id+':'+key,unitId:id,kind:'room',x:round(p.x),z:round(p.z),width:round(dw),axis:side?'z':'x',normal})};
   wf(divider,-hv,divider,split);gap(-hu,divider,split,'bedroom');gap(divider,hu,split,'bathroom');
   rf('private',residential?'bedroom':'meeting',-hu,-hv,divider,split);rf('washroom','bathroom',divider,-hv,hu,split);rf('front',residential?'living':'office',-hu,split,hu,hv);unit.bedrooms=residential?1:0;unit.baths=1;
   // Furniture against walls, center aisles and all door approaches stay open.
   const bedroomW=divider+hu,backD=split+hv;
   fx(residential?'bed':'meetingTable',-hu+Math.min(.90,bedroomW*.26),-hv+Math.min(.95,backD*.26),Math.min(1.2,bedroomW*.38),Math.min(1.65,backD*.44));
   if(bathW>=1.5&&backD>=2.2)fx('bath',hu-.46,-hv+.62,.58,.91);
   const liveD=hv-split;const furnitureD=Math.min(1.45,Math.max(.45,liveD-1.75),liveD*.36),liveCenter=hv-furnitureD/2-.25;fx(residential?'sofa':'desk',-hu+.48,liveCenter,.64,furnitureD);
   fx(residential?'kitchen':'storage',hu-.44,liveCenter,.60,furnitureD);
  }else{rf('studio',residential?'studio':'office',-hu,-hv,hu,hv);unit.bedrooms=residential?1:0;unit.baths=0;
   if(U>=2.65&&V>=2.6){fx(unitKind==='suite'?'bed':residential?'sofa':'desk',-hu+.48,-hv+.85,unitKind==='suite'?.88:.58,Math.min(unitKind==='suite'?1.65:1.4,V*.45));if(U>=3.6)fx(residential?'kitchen':'storage',hu-.39,-hv+.65,.58,Math.min(1.3,V*.43))}
  }
  unit.label=residential?(unit.baths?`${unit.bedrooms} bed / ${unit.baths} bath`:'Studio'):unitKind==='suite'?'Guest suite':'Office suite';
 };
 if(stem){const sides=[[-hw,left,'right'],[right,hw,'left']];for(const [a,b,face] of sides){const zMin=back,zMax=front,depth=zMax-zMin;if(depth>=9.5&&b-a>=3.0){const split=round(zMin+depth*(.47+r()*.08));addUnit(rect(a,split,b,zMax),'front');addUnit(rect(a,zMin,b,split),backCorridor?'back':face)}else addUnit(rect(a,zMin,b,zMax),'front')}}
 else{const count=w>=21?3:2;let a=-hw;for(let i=0;i<count;i++){const end=i===count-1?hw:round(-hw+(i+1)*w/count+(r()-.5)*Math.min(1.15,w*.07));addUnit(rect(a,-hd,end,front),'front');a=end}}
 // Deduplicate collinear edges and remove outer boundaries (rendered once by the shell).
 // If two adjacent units share a wall, union the segments, preserving explicit gaps.
 const byLine=new Map();for(const v of walls){const horiz=Math.abs(v.a.z-v.b.z)<.005,at=round(horiz?v.a.z:v.a.x),lo=Math.min(horiz?v.a.x:v.a.z,horiz?v.b.x:v.b.z),hi=Math.max(horiz?v.a.x:v.a.z,horiz?v.b.x:v.b.z);if(horiz&&Math.abs(Math.abs(at)-hd)<.006||!horiz&&Math.abs(Math.abs(at)-hw)<.006)continue;const key=(horiz?'x':'z')+':'+at;if(!byLine.has(key))byLine.set(key,{horiz,at,segments:[]});byLine.get(key).segments.push([lo,hi])}
 const unified=[];for(const line of byLine.values()){const {horiz,at}=line,segments=line.segments.sort((a,b)=>a[0]-b[0]),merged=[];for(const s of segments){const last=merged.at(-1);if(last&&s[0]<=last[1]+.01)last[1]=Math.max(last[1],s[1]);else merged.push([...s])}let rest=merged;for(const q of doors){if(q.axis!==(horiz?'x':'z')||Math.abs((horiz?q.z:q.x)-at)>.01)continue;const c=horiz?q.x:q.z,g0=c-q.width/2,g1=c+q.width/2;rest=rest.flatMap(([a,b])=>g1<=a||g0>=b?[[a,b]]:[[a,Math.min(b,g0)],[Math.max(a,g1),b]].filter(s=>s[1]-s[0]>.025))}for(const [lo,hi] of rest){const a=horiz?{x:round(lo),z:at}:{x:at,z:round(lo)},b=horiz?{x:round(hi),z:at}:{x:at,z:round(hi)};unified.push({a,b,kind:'partition'})}}
 const elevator=options.elevator||{x:round(-hw*.63),z:round(hd-.85)};
 return{v:2,id:b.id,floor:f,y:f*HEIGHT,seed,width:w,depth:d,height:3.1,palette:furnishing,halls,units,walls:unified,doors,rooms:roomAreas,fixtures,elevator:{x:round(elevator.x),z:round(elevator.z)},corridorZ:round(mid(front,hd))};
}
function obstacleList(p){return [...p.walls.map(q=>({x:mid(q.a.x,q.b.x),z:mid(q.a.z,q.b.z),w:Math.max(THICK,Math.abs(q.b.x-q.a.x))/2,d:Math.max(THICK,Math.abs(q.b.z-q.a.z))/2})),...p.fixtures.map(o=>({x:o.x,z:o.z,w:o.w/2,d:o.d/2}))]}
// Bounded deterministic grid search for apartment residents and validation, including
// actual collision-sized walls and furniture; open door apertures are navigable.
function route(bounds,solids,start,end,radius=.38,step=.35){const [x0,z0,x1,z1]=bounds,cols=Math.ceil((x1-x0)/step),rows=Math.ceil((z1-z0)/step);if(cols*rows>100000||cols<1||rows<1)return[];const blocked=(x,z)=>x<x0+radius||z<z0+radius||x>x1-radius||z>z1-radius||solids.some(o=>Math.abs(x-o.x)<o.w+radius&&Math.abs(z-o.z)<o.d+radius);const point=i=>({x:x0+(i%cols+.5)*step,z:z0+(Math.floor(i/cols)+.5)*step});const nearest=a=>{if(!Number.isFinite(a?.x+a?.z))return-1;const gx=clamp(Math.floor((a.x-x0)/step),0,cols-1),gz=clamp(Math.floor((a.z-z0)/step),0,rows-1);let best=-1,dist=Infinity;for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){const x=gx+dx,z=gz+dz;if(x<0||z<0||x>=cols||z>=rows)continue;const i=z*cols+x,p=point(i),d=Math.hypot(p.x-a.x,p.z-a.z);if(d<dist&&!blocked(p.x,p.z)){best=i;dist=d}}return best};const begin=nearest(start),finish=nearest(end);if(begin<0||finish<0)return[];
 const count=cols*rows,seen=new Uint8Array(count),parent=new Int32Array(count);parent.fill(-1);const queue=new Int32Array(count);let head=0,tail=1;queue[0]=begin;seen[begin]=1;while(head<tail){const i=queue[head++];if(i===finish)break;const x=i%cols,z=Math.floor(i/cols);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz;if(a<0||a>=cols||b<0||b>=rows)continue;const j=b*cols+a;if(seen[j])continue;seen[j]=1;const p=point(j);if(blocked(p.x,p.z))continue;parent[j]=i;queue[tail++]=j}}if(!seen[finish]||finish!==begin&&parent[finish]<0)return[];
 const path=[];for(let i=finish;i>=0;i=parent[i]){path.push(point(i));if(i===begin)break}path.reverse();if(!blocked(end.x,end.z))path.push({x:end.x,z:end.z});return path.map(q=>({x:round(q.x),z:round(q.z)}));}
const api={HEIGHT,THICK,hash,rng,tower,floorCount,plan,obstacleList,route,center};root.CityFloorPlan=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
