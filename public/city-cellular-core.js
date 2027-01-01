// Fictional city network. Signal bars are game balance, not real coverage or
// triangulation. A single coarse region identifier is all case files may retain.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),valid=p=>p&&Number.isFinite(p.x+p.z);
function hash(v){let h=2166136261;for(const c of String(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export const REGIONS=Object.freeze([
 ['Maverick South',-220,85],['Maverick Central',-122,-314],['Maverick North',-205,-612],
 ['East borough',290,-280],['West borough',-540,-188],['Verdant East',-840,-145],
 ['Verdant North',-1050,-555],['Verdant West',-1430,-550],['Verdant Lakes',-1445,-110],
 ['Verdant Coast',-1250,98],['Ashen South',-430,-860],['Ashen Central',-105,-1120],
 ['Ashen East',295,-1080],['Ashen West',-1150,-1140],['Ashen North',-380,-1500],['Lantern Key',-1180,405]
]);
export function candidateSites(region){let [zone,x,z]=region,out=[];for(let i=0;i<48;i++){const h=hash(zone+':'+i),a=(h%1024)/1024*Math.PI*2,r=8+((h>>>10)%170);out.push({zone,x:Math.round(x+Math.cos(a)*r),z:Math.round(z+Math.sin(a)*r),id:'cell-'+hash(zone).toString(36)})}return out}
export function roadDistance(p,edges){let best=Infinity;for(const e of edges||[]){const a=e.a??e[0],b=e.b??e[1];if(!valid(a)||!valid(b))continue;const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;if(!len)continue;const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/len));best=Math.min(best,dist(p,{x:a.x+t*dx,z:a.z+t*dz}))}return best}
export function sampleCell(position,towers=[],priorId=null){if(!valid(position))return {bars:0,cell:null,zone:null};let best=towers.map(t=>({t,d:dist(position,t)})).sort((a,b)=>a.d-b.d)[0];const old=towers.find(t=>t.id===priorId);if(old&&best&&dist(position,old)<best.d+22)best={t:old,d:dist(position,old)};if(!best)return {bars:0,cell:null,zone:null};const d=best.d,bars=d<=90?4:d<=185?3:d<=295?2:d<=410?1:0;return {bars,cell:bars?best.t.id:null,zone:bars?best.t.zone:null}}
export function applyCoverage(network,cell){if(!network?.online||network.label==='Wi-Fi')return {...network,bars:network?.online?4:0,cell:null,zone:null};
 const bars=cell?.bars||0;if(!bars)return {online:false,label:'No signal',speed:0,delay:0,bars:0,cell:null,zone:null};return {...network,label:network.label+' · '+bars+'/4',speed:Math.max(1,Math.round(network.speed*[0,.12,.35,.67,1][bars])),delay:Math.ceil(network.delay*[0,3.5,2.1,1.4,1][bars]),bars,cell:cell.cell,zone:cell.zone}}
export function coarseCaseObservation(ledger,cell,at){if(!cell?.cell||!cell.zone||cell.bars<=0||!Number.isFinite(at)||!ledger?.files?.length)return null;
 const c=ledger.files.find(f=>f.subject==='player'&&['investigating','reviewing'].includes(f.state)&&f.evidence?.some(e=>e.known)&&!f.sceneOutcome);if(!c)return null;
 const rows=c.gameCellObservations??=[];if(rows.at(-1)?.cell===cell.cell||rows.at(-1)?.at+30>at)return null;const o={at,cell:cell.cell,zone:cell.zone,source:'fictional handset coverage · approximate service area'};rows.push(o);if(rows.length>8)rows.shift();ledger.revision=(ledger.revision||0)+1;return {caseId:c.id,...o}
}
