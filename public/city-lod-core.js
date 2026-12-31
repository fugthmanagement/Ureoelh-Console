// Pure visual streaming policy. Never used for gameplay, collisions or actor planning.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function exteriorVisualLimits(limits,pressure=0){
 const tier=clamp(Math.floor(pressure||0),0,3),near=(limits?.near||20)+[10,8,6,4][tier],mid=(limits?.mid||65)+[5,4,3,2][tier],decor=(limits?.decor||28)+[4,4,3,2][tier];
 return {near,mid,decor,drawMargin:[10,8,6,3][tier],warmMargin:[24,22,18,15][tier],detachMargin:[16,14,12,8][tier],holdMs:2400,extraChunks:[16,12,10,8][tier]};
}
export function facadeVisualTier(distance,near,mid,previous){
 if(previous==='near'&&distance<=near+2.5)return 'near';
 if(previous==='mid'&&distance>=near-2.5&&distance<=mid+3)return 'mid';
 if(previous==='far'&&distance>=mid-3)return 'far';
 return distance<=near?'near':distance<=mid?'mid':'far';
}
export function headingCos(dx,dz,heading){const d=Math.hypot(dx,dz),h=Math.hypot(heading?.x||0,heading?.z||0);return d<.1||h<.1?1:(dx*(heading?.x||0)+dz*(heading?.z||0))/(d*h)}
export function chunkVisualState({distance,view,cos,draw,prewarm,mode,attached,lastWanted,now,detachMargin,holdMs}){
 const show=draw>0&&distance<draw&&view;
 const ahead=mode==='outdoor'&&(distance<60||cos>-.35),wanted=show||prewarm>0&&distance<prewarm&&(view||ahead);
 const retained=mode==='outdoor'&&!wanted&&attached&&distance<=prewarm+detachMargin&&now-lastWanted<holdMs;
 return {show,wanted,retained};
}
// Nearest contact tiles remain authoritative and mandatory; a small directional
// bias and active tile grace prevent swapping / rebuilding at every boundary.
export function rankVisualTiles(tiles,{focus,heading,active,radius,cap=20,contact=10}){
 const mandatory=[],candidates=[];
 for(const tile of tiles){const prior=active.has(tile.id),d=tile.d;if(d<contact){mandatory.push(tile);continue}if(d>radius&&(!prior||d>radius+16))continue;
  const cos=headingCos((tile.minX+tile.maxX)/2-focus.x,(tile.minZ+tile.maxZ)/2-focus.z,heading);
  candidates.push({tile,score:d-(prior?12:0)-Math.max(0,cos)*15})}
 mandatory.sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id));candidates.sort((a,b)=>a.score-b.score||a.tile.d-b.tile.d||a.tile.id.localeCompare(b.tile.id));
 return [...mandatory,...candidates.map(x=>x.tile)].slice(0,cap);
}
