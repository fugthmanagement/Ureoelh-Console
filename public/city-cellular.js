// Original fictional cellular sites, visually fenced, with a bounded placement
// job and radial visibility. Never queries actual networks/device location.
import * as T from './vendor/three.module.js';
import {G,solids,save} from './city3d.js?v=323';
import {REGIONS,candidateSites,roadDistance,sampleCell,coarseCaseObservation} from './city-cellular-core.js?v=323';
import {AIRFIELDS} from './city-county-terrain-core.js?v=323';
const towers=[],jobs=REGIONS.map(r=>({candidates:candidateSites(r),i:0})),valid=p=>p&&Number.isFinite(p.x+p.z),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cube=new T.BoxGeometry(1,1,1),steel=new T.MeshStandardMaterial({color:'#81909b',roughness:.8}),cable=new T.MeshStandardMaterial({color:'#242c32'}),concrete=new T.MeshStandardMaterial({color:'#8b8b80'}),dish=new T.MeshStandardMaterial({color:'#d0d5cf'}),beacon=new T.MeshBasicMaterial({color:'#ff1728'}),darkBeacon=new T.MeshBasicMaterial({color:'#603039'});
function mesh(g,mat,x,y,z,w,h,d,rot=0){const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=rot;g.add(m);return m}
function beam(g,a,b,mat=steel,w=.09){const av=new T.Vector3(...a),bv=new T.Vector3(...b),d=bv.clone().sub(av),m=new T.Mesh(cube,mat);m.position.copy(av.addScaledVector(d,.5));m.scale.set(w,d.length(),w);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(m);return m}
function suitable(p){if(!G.roadNetwork?.edges?.length||!G.isOutside(p.x,p.z)||G.isWater(p.x,p.z)||p.x>490||p.z>230&&p.zone!=='Lantern Key')return null;
 if(roadDistance(p,G.roadNetwork.edges)<17||roadDistance(p,G.roadNetwork.edges)>110||AIRFIELDS.some(f=>p.x>f.pad.minX-15&&p.x<f.pad.maxX+15&&p.z>f.pad.minZ-15&&p.z<f.pad.maxZ+15)||towers.some(t=>dist(t,p)<160))return null;
 if((G.buildings||[]).some(b=>Math.abs(p.x-b.x)<(b.w||10)/2+11&&Math.abs(p.z-b.z)<(b.d||10)/2+11))return null;
 const y=G.landHeight(p.x,p.z);if(!Number.isFinite(y)||G.blocked(p.x,p.z,7,y))return null;
 for(const [x,z] of [[-7,-7],[7,-7],[-7,7],[7,7]]){if(G.isWater(p.x+x,p.z+z)||!G.isOutside(p.x+x,p.z+z)||Math.abs(G.landHeight(p.x+x,p.z+z)-y)>.85)return null}return y
}
function make(p,y){const group=new T.Group();group.name='Fictional fenced cellular site · '+p.zone;group.position.set(p.x,y,p.z);group.userData.cellSite=p.id;group.visible=false;
 mesh(group,concrete,0,.11,0,13,.22,13);mesh(group,concrete,4,.8,3,2.7,1.6,2.2);mesh(group,steel,4,1.7,3,2.9,.15,2.4);
 const h=24;for(const x of [-1,1])for(const z of [-1,1])beam(group,[x*2,.25,z*2],[x*.28,h,z*.28],steel,.14);
 for(let n=0;n<8;n++){const t=n*3,b=(1-n/8)*1.72+.28,b2=(1-(n+1)/8)*1.72+.28;for(const sign of [-1,1]){beam(group,[-b,t,sign*b],[b2,t+3,sign*b2]);beam(group,[sign*b,t,-b],[sign*b2,t+3,b2])}}
 for(const n of [21,23]){for(let i=0;i<3;i++){const a=i*2*Math.PI/3;mesh(group,dish,Math.sin(a)*.75,n,Math.cos(a)*.75,.32,1.5,.20,a)}}
 const lamp=mesh(group,beacon,0,h+.6,0,.42,.42,.42);
 // Visible cables connect the cabinet to the tower within the sealed lot.
 beam(group,[3.3,.25,2.7],[0.8,.25,2.7],cable,.07);beam(group,[.8,.25,2.7],[.8,.25,.6],cable,.07);beam(group,[.8,.25,.6],[.28,1.8,.28],cable,.065);
 // Fenced lot, solid footprint. No roadway or building overlaps.
 for(const s of [-1,1]){for(const i of [-6,-3,0,3,6]){mesh(group,steel,i,.95,s*6,.07,1.9,.07);mesh(group,steel,s*6,.95,i,.07,1.9,.07)}for(const high of [.36,.91,1.46]){mesh(group,steel,0,high,s*6,12,.035,.035);mesh(group,steel,s*6,high,0,.035,.035,12)}}
 G.scene.add(group);solids.push({x:p.x,z:p.z,w:6.1,d:6.1});towers.push({...p,y,group,lamp});return towers.at(-1)
}
let q=0,recalc=0,cell={bars:0,cell:null,zone:null},elapsed=0,owner=null;
function advance(){if(q>=jobs.length||!G.roadNetwork?.edges?.length)return false;const job=jobs[q],p=job.candidates[job.i++];if(!p){q++;return true}const y=suitable(p);if(y!==null){make(p,y);q++}return true}
function position(){const p=(G.car?.g||G.ride?.g||G.hero).position;if(p.x>500&&valid(G.s.lastOutside))return G.s.lastOutside;return p}
function networkCell(){return cell}
G.cellular={get towers(){return towers.map(({group,lamp,...t})=>({...t}))},get ready(){return q>=jobs.length},networkCell,sample:p=>sampleCell(p,towers),roadDistance:p=>roadDistance(p,G.roadNetwork?.edges)};
G.hooks.push(dt=>{
 if(!G.playing)return;elapsed+=dt;const p=position();if(owner!==G.s){owner=G.s;cell={bars:0,cell:null,zone:null};recalc=0}
 // Never block world startup with all sites. One deterministic candidate per frame.
 advance();if((recalc-=dt)>0)return;recalc=.35;const next=sampleCell(p,towers,cell.cell),previous=cell.cell;cell=next;
 for(const t of towers){t.group.visible=dist(t,p)<260;t.lamp.material=Math.floor(elapsed*2)%3===0?beacon:darkBeacon}
 if(previous!==next.cell)G.events?.emit?.('fictional-cell-handoff',{from:previous,to:next.cell,zone:next.zone,bars:next.bars});
 // Only an already identified, evidenced pending fictional case may gain a
 // coarse zone label. This does not change wanted, dispatch, GPS or live pursuit.
 const net=G.devices?.service?.network?.();if(net?.online&&net.cell){const rec=coarseCaseObservation(G.s.card?.dispatch?.lawCases,next,G.s.clock);if(rec){G.events?.emit?.('law-case-cell-observation',rec);save()}}
});
