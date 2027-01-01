// Compact, validated, fictional avatar-only presence. Not a game authority.
import {ISLAND,MAP_BOUNDS,AIRFIELDS,countyAt} from './city-county-terrain-core.js?v=323';
import {DOCKS} from './city-ferry-core.js?v=323';
import {TOWNS} from './city-county-towns-core.js?v=323';
import {RESORT} from './city-resort-core.js?v=323';
export const ONLINE_PROFILE_KEY='ureoelh-city-online-avatar-v1';
export const BIRTHPLACES=Object.freeze(['maverick','verdant','ashen','lantern']);
export const BIRTHPLACE_NAMES=Object.freeze({maverick:'Maverick City',verdant:'Verdant County · countryside',ashen:'Ashen County · desert',lantern:'Lantern Key · island'});
export const ONLINE_WORLD_BOUNDS=Object.freeze({minX:MAP_BOUNDS.minX-800,maxX:500,minZ:MAP_BOUNDS.minZ-800,maxZ:MAP_BOUNDS.maxZ+800,minY:-10,maxY:160});
export const ORIGINS=Object.freeze(['local','boat','flight']),AFFILIATIONS=Object.freeze(['none','lantern','foundry','maple']);
export const ONLINE_LIMIT=12,ONLINE_STALE=25000;
export const PALETTES=Object.freeze({skin:['#8d5a3b','#b47b58','#643d2a','#d6a17a','#e4b99a'],hair:['#171417','#40332c','#674936','#25262a'],shirt:['#2d7992','#5d8370','#a05d4b','#d4c6ae','#4e537c','#353c47'],pants:['#25384a','#64645c','#2b2d33','#88765d'],shoe:['#e6e3d8','#272b34','#675747'],face:['Face A','Face B','Face C','Face D','Face E','Face F'],style:['Loose dreads','Tied-back dreads','Middle-part dreads','Half-up dreads']});
export const RELATIVES=Object.freeze([{name:'City aunt archetype',skin:1,hair:1,style:2,face:1},{name:'City uncle archetype',skin:0,hair:0,style:1,face:3},{name:'Waterfront cousin archetype',skin:3,hair:2,style:0,face:5},{name:'Garden elder archetype',skin:2,hair:3,style:3,face:0}]);
const idx=(v,arr,d=0)=>Number.isInteger(v)&&v>=0&&v<arr.length?v:d;
export function nickname(value){return String(value??'').replace(/[^A-Za-z0-9 _-]/g,'').trim().replace(/ +/g,' ').slice(0,16)||'City Guest'}
export function inheritAvatar(a=0,b=1){a=idx(a,RELATIVES);b=idx(b,RELATIVES,1);const p=RELATIVES[a],q=RELATIVES[b];return {skin:Math.round((p.skin+q.skin)/2),hair:p.hair,style:q.style,face:(p.face*2+q.face+a+b*3)%PALETTES.face.length,shirt:(a+b+2)%PALETTES.shirt.length,pants:1,shoe:0}}
export function avatar(value={}){const defaults=inheritAvatar(),a={};for(const k of Object.keys(PALETTES))a[k]=idx(value?.[k],PALETTES[k],defaults[k]);return a}
export function normalizeProfile(v={}){const a=idx(v.relativeA,RELATIVES),b=idx(v.relativeB,RELATIVES,1);return {name:nickname(v.name),relativeA:a,relativeB:b,birthplace:BIRTHPLACES.includes(v.birthplace)?v.birthplace:'maverick',origin:ORIGINS.includes(v.origin)?v.origin:'local',affiliation:AFFILIATIONS.includes(v.affiliation)?v.affiliation:'none',avatar:avatar({...inheritAvatar(a,b),...(v.avatar||{})})}}
export function roomCode(v){const code=String(v??'').trim().toUpperCase();return /^[A-HJ-KM-NP-Z2-9]{7}$/.test(code)?code:null}
export const angle=(v)=>Math.atan2(Math.sin(v),Math.cos(v));
// Geography is derived from actual coordinates, never from birthplace or a
// region a remote client claims. The offshore rectangle belongs to Lantern Key.
export function onlineRegionAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<ONLINE_WORLD_BOUNDS.minX||x>ONLINE_WORLD_BOUNDS.maxX||z<ONLINE_WORLD_BOUNDS.minZ||z>ONLINE_WORLD_BOUNDS.maxZ)return null;
 if(z>252&&x>=ISLAND.minX&&x<=ISLAND.maxX&&z<=ISLAND.maxZ)return 'lantern';
 const county=countyAt(x,z);return BIRTHPLACES.includes(county?.id)?county.id:'water';
}
export function compactState(v,limits=ONLINE_WORLD_BOUNDS){if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isFinite(v.y)||!Number.isFinite(v.yaw))return null;if(v.x<limits.minX||v.x>limits.maxX||v.z<limits.minZ||v.z>limits.maxZ||v.y<(limits.minY??-10)||v.y>(limits.maxY??160))return null;const q=n=>Math.round(n*100)/100,x=q(v.x),z=q(v.z),region=onlineRegionAt(x,z);if(!region)return null;return {x,z,y:q(v.y),yaw:q(angle(v.yaw)),region,move:['idle','walk','run','swim','ride'].includes(v.move)?v.move:'idle',visible:v.visible!==false,avatar:avatar(v.avatar)}}
export function onlineLevel(value){return Number.isInteger(value)&&value>=1&&value<=999?value:1}
export function peerState(v,now,limits){if(!v||!Number.isFinite(v.t)||!Number.isFinite(now)||v.t<now-ONLINE_STALE||v.t>now+5000||!Number.isInteger(v.seq)||v.seq<0||v.seq>0x7fffffff)return null;const state=compactState(v,limits);if(!state)return null;return {...state,name:nickname(v.name),level:onlineLevel(v.level),t:v.t,seq:v.seq}}
export function blendPeer(a,b,dt){const f=1-Math.exp(-Math.min(.15,Math.max(0,dt))*12),mix=(x,y)=>x+(y-x)*f;return {x:mix(a.x,b.x),z:mix(a.z,b.z),y:mix(a.y,b.y),yaw:angle(a.yaw+angle(b.yaw-a.yaw)*f)}}

// Fictional character backstories select existing safe public arrival regions.
// Presence does not publish backstory or affiliation to other players.
export function arrivalPoint(origin,airport=null,pier=null){if(origin==='boat')return{x:pier?.x??-396,z:(pier?.z??170)-6};if(origin==='flight')return{x:airport?.x??220,z:(airport?.z??-566)+4};return{x:22,z:22}}

const town=id=>TOWNS.find(t=>t.id===id),dock=id=>DOCKS.find(d=>d.id===id),field=id=>AIRFIELDS.find(a=>a.id===id);
export function regionalArrival({birthplace='maverick',origin='local',airport=null,pier=null}={}){
 const region=BIRTHPLACES.includes(birthplace)?birthplace:'maverick',mode=ORIGINS.includes(origin)?origin:'local',b=town('birch-crossing'),a=town('ironmesa');
 const local={maverick:{x:22,z:22,place:'Maverick neighborhood plaza'},verdant:{x:b.x+12,z:b.z+8,place:b.name+' · countryside'},ashen:{x:a.x+12,z:a.z+8,place:a.name+' · desert county'},lantern:{x:RESORT.services.x,z:RESORT.services.z,place:'Lantern Key Promenade'}}[region];
 let chosen={...local,heading:Math.PI*.75,via:null};
 if(mode==='flight'){
  const site=region==='verdant'?field('airport-verdant'):region==='lantern'?field('airport-island'):region==='ashen'?field('airstrip-ashen'):null;
  const door=site?.terminal?.door||airport||{x:220,z:-566};
  chosen={x:door.x,z:door.z+4,place:site?.name||'Maverick Gateway Airport',heading:.20,via:null};
 }
 if(mode==='boat'){
  if(region==='ashen')chosen={...local,place:a.name+' · road transfer',heading:Math.PI*.75,via:'Verdant Landing'};
  else {const site=region==='verdant'?dock('verdant-pier'):region==='lantern'?dock('lantern-pier'):dock('maverick-pier'),land=region==='maverick'&&pier?pier:site.land;
   chosen={x:land.x,z:land.z+(region==='lantern'?6:-6),place:site.name,heading:region==='lantern'?0:Math.PI,via:null};}
 }
 return {...chosen,region,mode}
}
export function safeRegionalPoint(plan,{valid,regionAt=onlineRegionAt}={}){
 if(!plan||typeof valid!=='function')return null;
 for(let r=0;r<=54;r+=2)for(let i=0;i<8;i++){const x=plan.x+Math.cos(i*Math.PI/4)*r,z=plan.z+Math.sin(i*Math.PI/4)*r;if(regionAt(x,z)===plan.region&&valid(x,z))return{x,z}}
 return null
}
