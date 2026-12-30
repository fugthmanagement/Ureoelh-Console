// Compact, validated, fictional avatar-only presence. Not a game authority.
export const ONLINE_PROFILE_KEY='ureoelh-city-online-avatar-v1';
export const ORIGINS=Object.freeze(['local','boat','flight']),AFFILIATIONS=Object.freeze(['none','lantern','foundry','maple']);
export const ONLINE_LIMIT=12,ONLINE_STALE=25000;
export const PALETTES=Object.freeze({skin:['#8d5a3b','#b47b58','#643d2a','#d6a17a','#e4b99a'],hair:['#171417','#40332c','#674936','#25262a'],shirt:['#2d7992','#5d8370','#a05d4b','#d4c6ae','#4e537c','#353c47'],pants:['#25384a','#64645c','#2b2d33','#88765d'],shoe:['#e6e3d8','#272b34','#675747'],face:['Face A','Face B','Face C','Face D','Face E','Face F'],style:['Loose dreads','Tied-back dreads','Middle-part dreads','Half-up dreads']});
export const RELATIVES=Object.freeze([{name:'City aunt archetype',skin:1,hair:1,style:2,face:1},{name:'City uncle archetype',skin:0,hair:0,style:1,face:3},{name:'Waterfront cousin archetype',skin:3,hair:2,style:0,face:5},{name:'Garden elder archetype',skin:2,hair:3,style:3,face:0}]);
const idx=(v,arr,d=0)=>Number.isInteger(v)&&v>=0&&v<arr.length?v:d;
export function nickname(value){return String(value??'').replace(/[^A-Za-z0-9 _-]/g,'').trim().replace(/ +/g,' ').slice(0,16)||'City Guest'}
export function inheritAvatar(a=0,b=1){a=idx(a,RELATIVES);b=idx(b,RELATIVES,1);const p=RELATIVES[a],q=RELATIVES[b];return {skin:Math.round((p.skin+q.skin)/2),hair:p.hair,style:q.style,face:(p.face*2+q.face+a+b*3)%PALETTES.face.length,shirt:(a+b+2)%PALETTES.shirt.length,pants:1,shoe:0}}
export function avatar(value={}){const defaults=inheritAvatar(),a={};for(const k of Object.keys(PALETTES))a[k]=idx(value?.[k],PALETTES[k],defaults[k]);return a}
export function normalizeProfile(v={}){const a=idx(v.relativeA,RELATIVES),b=idx(v.relativeB,RELATIVES,1);return {name:nickname(v.name),relativeA:a,relativeB:b,origin:ORIGINS.includes(v.origin)?v.origin:'local',affiliation:AFFILIATIONS.includes(v.affiliation)?v.affiliation:'none',avatar:avatar({...inheritAvatar(a,b),...(v.avatar||{})})}}
export function roomCode(v){const code=String(v??'').trim().toUpperCase();return /^[A-HJ-KM-NP-Z2-9]{7}$/.test(code)?code:null}
export const angle=(v)=>Math.atan2(Math.sin(v),Math.cos(v));
export function compactState(v,limits={minX:-660,maxX:440,minZ:-600,maxZ:166}){if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isFinite(v.y)||!Number.isFinite(v.yaw))return null;if(v.x<limits.minX||v.x>limits.maxX||v.z<limits.minZ||v.z>limits.maxZ+50||v.y<-4||v.y>24)return null;const q=n=>Math.round(n*100)/100;return {x:q(v.x),z:q(v.z),y:q(v.y),yaw:q(angle(v.yaw)),move:['idle','walk','run','swim','ride'].includes(v.move)?v.move:'idle',visible:v.visible!==false,avatar:avatar(v.avatar)}}
export function peerState(v,now,limits){if(!v||!Number.isFinite(v.t)||!Number.isFinite(now)||v.t<now-ONLINE_STALE||v.t>now+5000||!Number.isInteger(v.seq)||v.seq<0||v.seq>0x7fffffff)return null;const state=compactState(v,limits);if(!state)return null;return {...state,name:nickname(v.name),t:v.t,seq:v.seq}}
export function blendPeer(a,b,dt){const f=1-Math.exp(-Math.min(.15,Math.max(0,dt))*12),mix=(x,y)=>x+(y-x)*f;return {x:mix(a.x,b.x),z:mix(a.z,b.z),y:mix(a.y,b.y),yaw:angle(a.yaw+angle(b.yaw-a.yaw)*f)}}

// Fictional character backstories select existing safe public arrival regions.
// Presence does not publish backstory or affiliation to other players.
export function arrivalPoint(origin,airport=null,pier=null){if(origin==='boat')return{x:pier?.x??-396,z:(pier?.z??170)-6};if(origin==='flight')return{x:airport?.x??220,z:(airport?.z??-566)+4};return{x:22,z:22}}
