import * as T from './vendor/three.module.js';
import {TOWNS,TOWN_LOTS,townAt,townLotAt} from './city-county-towns-core.js?v=314';
// One compact batch per lot; existing exterior chunk budgets park distant towns.
// Genuine registered interiors, door permissions, renters and retail all use
// the exact same systems as original city businesses.
export function createCountyTowns({G,buildings,solids,person,walk,move}){
 const cube=new T.BoxGeometry(1,1,1),material=new T.MeshStandardMaterial({color:'#ffffff',roughness:.87}),obj=new T.Object3D(),color=new T.Color(),lots=[];
 const batch=(g,rows,name)=>{const mesh=new T.InstancedMesh(cube,material,rows.length);mesh.name=name;for(const [i,[c,x,y,z,w,h,d]] of rows.entries()){obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(c))}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);return mesh};
 const sign=(g,caption,x,y,z,w,town)=>{const c=document.createElement('canvas');c.width=384;c.height=72;const ctx=c.getContext('2d');ctx.fillStyle=town.county==='ashen'?'#64472d':'#305948';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#efd6a8';ctx.lineWidth=2;ctx.strokeRect(3,3,c.width-6,c.height-6);ctx.fillStyle='#fff4d9';ctx.font='bold 27px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(caption.toUpperCase(),192,36,368);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w*.1875),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);m.name=caption;g.add(m)};
 for(const raw of TOWN_LOTS){const b={...raw,door:{...raw.door},parts:[]},town=TOWNS.find(t=>t.id===b.townId),g=new T.Group(),pavement=new T.Group(),{x,z,w,d,h,businessType:kind}=b,front=z+d/2,r=[];
  g.name=b.name+' · County facade';pavement.name=b.name+' · Accessible entry plaza';const chunk=G.chunkAt(x,z);chunk.add(g,pavement);
  // Keep all decorative entry plazas/tarmac outside the interior facade; the
  // ground and parking strip remain after the actual door opens.
  const padRows=[['#9e9886',x,.045,z,w+.5,.09,d+.7],['#beb6a1',x,.075,front+1,w+.5,.14,2.0]];
  if(b.countyService){padRows.push(['#6b7776',x,.06,front+3.6,w+.5,.12,5.2]);for(const dx of [-w*.35,0,w*.35])padRows.push(['#dad4bd',x+dx,.13,front+3.6,.09,.018,4.7]);}
  if(kind==='repair'){padRows.push(['#766f64',x,.055,front+2.3,w,.11,2.0]);for(const s of [-1,1])padRows.push(['#d2c195',x+s*(w/2-1.2),.118,front+2.25,.07,.016,1.8]);}
  batch(pavement,padRows,'County paved approach');
  r.push([b.color,x,h/2,z,w,h,d],['#5d655b',x,h+.14,z,w+.38,.28,d+.38],['#e0c6a4',x,.2,front+.035,w,.40,.07]);
  if(b.countyService){const fire=b.countyService==='emergency';r.push([fire?'#a83f35':'#3b5268',x,3.25,front+.32,w+.2,.5,.62]);for(const dx of [-w*.27,w*.27]){r.push([fire?'#56636a':'#50717a',x+dx,1.7,front+.07,fire?5.6:w*.32,fire?3.05:1.75,.12]);if(fire)for(let i=0;i<5;i++)r.push(['#8b9698',x+dx,.6+i*.49,front+.13,5.6,.04,.045]);}r.push([fire?'#f0d5bc':'#d7dfd8',x,3.8,front+.38,.65,.65,.12]);}
  else if(b.kind==='apartment'){
   for(let floor=0;floor<3;floor++)for(const dx of [-w*.34,-w*.12,w*.12,w*.34]){if(floor===0&&Math.abs(dx)<w*.2)continue;const yy=1.6+floor*3.25;r.push(['#52717c',x+dx,yy,front+.055,2.0,1.62,.08],['#e9d7b9',x+dx,yy-.86,front+.13,2.25,.12,.25]);if(floor>0)r.push(['#7b817a',x+dx,yy-.46,front+.64,2.35,.63,.12]);}
   for(const side of [-1,1])for(let f=1;f<3;f++)r.push(['#627f85',x+side*(w/2+.05),1.4+f*3.25,z,.08,1.5,d*.63]);
   r.push(['#6a766a',x,2.5,front+.72,3.7,.23,1.55]);
  }else if(kind==='repair'){
   for(const dx of [-w*.29,w*.29]){r.push(['#515956',x+dx,1.82,front+.05,4.4,3.25,.1],['#d7d5c7',x+dx,3.45,front+.12,4.65,.16,.18]);for(let j=0;j<6;j++)r.push(['#757f78',x+dx,.38+j*.50,front+.12,4.32,.045,.05]);}
  }else{for(const dx of [-w*.28,w*.28])r.push(['#50717a',x+dx,1.66,front+.055,w*.35,1.95,.08],['#e9d7b9',x+dx,2.76,front+.12,w*.37,.13,.22]);r.push([town.color,x,3.0,front+.46,w+.1,.20,1.0]);}
  r.push(['#374e52',x,1.17,front+.065,1.85,2.34,.10],['#d8c292',x+.62,1.11,front+.13,.08,.09,.08]);
  batch(g,r,'County architecture');sign(g,b.name.replace(town.name+' ',''),x,b.kind==='apartment'?2.86:Math.min(h-.5,3.72),front+.18,b.kind==='apartment'?6.0:w*.69,town);
  b.parts=[g];buildings.push(b);lots.push(b);solids.push({x,z,w:w/2,d:d/2});
 }
 // Resident districts use existing goal-based walk-in service interactions;
 // physical shops and rentals do not require additional resident actors at boot.
 for(const town of TOWNS){const g=new T.Group();g.name=town.name+' town sign';G.chunkAt(town.x+8,town.z+7).add(g);batch(g,[['#7b6c54',town.x+8,1.15,town.z+7,.14,2.3,.14]],'Town sign post');sign(g,town.name,town.x+8,1.9,town.z+7,4.3,town);solids.push({x:town.x+8,z:town.z+7,w:.075,d:.075});G.landmarks?.push({name:town.name,kind:'town',x:town.x,z:town.z});}
 const upperHero=()=>{const id=G.habitatFloors?.active?.buildingId||G.habitatFloors?.ridingBuildingId;return !!(id&&lots.some(b=>b.id===id)&&(G.hero.position.y>1.2||G.habitatFloors?.lifting))};
 const walkers=[],paths=[[-51,-11,-7.3],[-12,-54,-7.3],[12,53,-7.3],[-52,-12,-51.3],[14,52,-51.3]],colors=['#b6a486','#6f8867','#9a7061','#8198a4','#d2c4ad'];let timer=0;
 function clear(n){if(n.emergencyCase||n.down||n.angry)return;G.population?.release(n.g);n.g.removeFromParent();const i=G.people.indexOf(n);if(i>=0)G.people.splice(i,1);walkers.splice(walkers.indexOf(n),1)}
 function add(t,i){if(!G.people||!G.population||walkers.length>=paths.length||walkers.some(n=>n.town===t.id&&n.localIndex===i))return;const [a,b,dz]=paths[i],x=t.x+a,z=t.z+dz;if(G.blocked(x,z,.35)||G.isWater(x,z))return;const g=person(colors[i],{pants:'#455359'});g.position.set(x,G.landHeight(x,z),z);const n={g,town:t.id,localIndex:i,generic:true,squat:true,hp:80,goal:'Town sidewalk walk',speed:1.1,activityOverride:'county-walk',reverse:false,wait:i*.35};const key=t.id+'-walker-'+i,existing=G.s.populationBindings?.[key];if(!G.population.bind(n,{role:'civilian',key,...(Number.isInteger(existing)?{preferredId:existing,strictPreferred:true}:{})})){g.removeFromParent();return}G.people.push(n);walkers.push(n)}
 G.hooks.push((dt,t)=>{if(!G.playing)return;const p=(G.car?.g||G.ride?.g||G.hero).position,town=townAt(p.x,p.z,38),indoors=!!G.interiorContext?.(p),near=town&&!G.airport?.tripActive&&!G.ferry?.tripActive;
  if((timer-=dt)<=0){timer=.75;for(const n of [...walkers])if(!near||n.town!==town.id)clear(n);if(near&&!indoors)for(let i=0;i<paths.length;i++)add(town,i)}
  for(const n of walkers){const local=near&&n.town===town.id&&!indoors;n.g.visible=!!local;if(!local||n.emergencyCase||n.down||n.angry||n.dead)continue;const [a,b,dz]=paths[n.localIndex],q=n.g.position,dx=town.x+(n.reverse?a:b)-q.x,d=town.z+dz-q.z,dist=Math.hypot(dx,d);if((n.wait-=dt)>0||dist<.3){if(dist<.3&&n.wait<=0){n.reverse=!n.reverse;n.wait=1.5+n.localIndex*.25}walk(n.g,false,t);continue}const k=Math.min(dist,1.1*dt)/dist;move(q,dx*k,d*k,.34);n.g.rotation.y=Math.atan2(dx,d);walk(n.g,true,t);}
  if(!near||indoors||G.car||G.ride||G.action)return;const n=walkers.find(n=>n.g.visible&&!n.down&&!n.angry&&n.g.position.distanceTo(p)<2.1);if(n)G.action={label:'Talk to local resident',run:()=>G.talk?.(n)};
 });
 G.countyTowns={towns:TOWNS,lots,townAt,lotAt:townLotAt,upperHero,walkers,get visibleLots(){return lots.filter(b=>b.parts[0]?.parent?.parent&&b.parts[0].parent.visible&&b.parts[0].visible).length}};
 return G.countyTowns;
}
