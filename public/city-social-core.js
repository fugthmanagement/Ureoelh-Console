import {sceneSnapshot} from './console-cinematic-core.js?v=323';
// A bounded per-save fictional social feed. Only event/observation producers
// may create NPC posts; profile names/handles derive from persistent resident IDs.
export const LIMITS=Object.freeze({posts:36,photos:10,photoBytes:26000,mediaBytes:145000,comments:5,seen:120,follows:100,clips:8,clipFrames:14,clipActors:4});
const text=(s,n)=>(typeof s==='string'?s.trim():'').slice(0,n);
export const actorId=x=>x==='player'||Number.isInteger(x)&&x>=0&&x<424;
export const hash=s=>{let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0};
export function account(record){if(record==='player')return {id:'player',name:'You',handle:'@mael.city',initials:'ME',color:'#7357c8'};if(!record||!Number.isInteger(record.id)||!record.name)return null;const slug=record.name.toLowerCase().normalize('NFKD').replace(/[^a-z\d]+/g,'.').replace(/^\.|\.$/g,'');return{id:record.id,name:record.name,handle:'@'+slug+'.'+record.id,initials:record.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase(),color:`hsl(${hash(record.id)%360},55%,43%)`}}
export const publicPhotos=r=>!!(r?.role==='civilian'&&r.traits?.social>.70&&r.traits?.caution<.55);
const validImage=s=>typeof s==='string'&&s.length<=LIMITS.photoBytes&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const validPhoto=p=>p&&typeof p.id==='string'&&validImage(p.img)&&actorId(p.owner??'player');
export function socialState(save){let s=save.citySocial;if(!s||s.v!==1||!Array.isArray(s.posts)||!Array.isArray(s.photos)){s=save.citySocial={v:1,seq:0,posts:[],photos:[],seen:[],follows:[],likes:[],audience:[],clips:[]}}
 s.seq=Math.max(0,Number(s.seq)||0);for(const k of ['seen','follows','likes','audience','clips'])if(!Array.isArray(s[k]))s[k]=[];
 return s
}
export function trim(save){const s=socialState(save);s.photos=s.photos.filter(validPhoto).slice(0,LIMITS.photos);while(s.photos.reduce((n,p)=>n+p.img.length,0)>LIMITS.mediaBytes)s.photos.pop();
 s.clips=s.clips.filter(c=>c&&typeof c.id==='string'&&actorId(c.author)&&Array.isArray(c.frames)&&c.origin&&Number.isFinite(c.origin.x+c.origin.z)).slice(0,LIMITS.clips);for(const c of s.clips){c.scene=sceneSnapshot(c.scene);c.frames=c.frames.filter(f=>f&&Number.isFinite(f.t)&&Array.isArray(f.actors)).slice(0,LIMITS.clipFrames).map(f=>({t:Math.max(0,Math.min(12,f.t)),witness:clipPoint(f.witness),actors:f.actors.map(clipActor).filter(Boolean).slice(0,LIMITS.clipActors)})).filter(f=>f.witness&&f.actors.length)}
 const clips=new Set(s.clips.map(c=>c.id));const ids=new Set(s.photos.map(p=>p.id));s.posts=s.posts.filter(p=>p&&actorId(p.author)&&typeof p.id==='string').slice(0,LIMITS.posts);
 // Photos can age out; retain the event/post caption rather than a broken image.
 for(const p of s.posts){if(p.author==='player'&&p.key?.startsWith('player-photo:')){const photo=s.photos.find(x=>'player-photo:'+x.id===p.key);if(photo)photo.shared=true}if(p.photo&&!ids.has(p.photo)){p.photo=null;p.mediaExpired=true}if(p.clip&&!clips.has(p.clip)){p.clip=null;p.clipExpired=true}p.comments=Array.isArray(p.comments)?p.comments.filter(c=>actorId(c?.author)&&typeof c.text==='string').slice(0,LIMITS.comments):[]}
 s.seen=s.seen.filter(x=>typeof x==='string').slice(-LIMITS.seen);s.follows=[...new Set(s.follows.filter(x=>actorId(x)&&x!=='player'))].slice(-LIMITS.follows);s.likes=[...new Set(s.likes.filter(x=>s.posts.some(p=>p.id===x)))];s.audience=[...new Set(s.audience.filter(x=>actorId(x)&&x!=='player'))].slice(-LIMITS.follows);return s
}
export function addPhoto(save,{img,place,at,owner='player',subjectId=null,attitude=null,source='Camera'}={}){
 if(!validImage(img)||!actorId(owner))return null;const s=socialState(save),p={id:'photo-'+(++s.seq),img,place:text(place,80),at:Number(at)||0,owner,subjectId:actorId(subjectId)?subjectId:null,attitude:text(attitude,20),source:text(source,32)};s.photos.unshift(p);trim(save);return p
}
export function deletePhoto(save,id){const s=socialState(save),n=s.photos.length;s.photos=s.photos.filter(p=>p.id!==id);for(const p of s.posts)if(p.photo===id){p.photo=null;p.mediaExpired=true}return n!==s.photos.length}
export function addPost(save,{key,author,kind,place,at,caption,photo=null,clip=null,comments=[],participants=[]}={}){
 const s=socialState(save),k=text(key,140);if(!k||s.seen.includes(k)||!actorId(author)||!text(caption,220))return null;
 const post={id:'post-'+(++s.seq),key:k,author,kind:text(kind,28)||'update',place:text(place,80),at:Number(at)||0,caption:text(caption,220),photo:s.photos.some(p=>p.id===photo)?photo:null,clip:s.clips.some(c=>c.id===clip)?clip:null,likes:new Set(comments.filter(c=>actorId(c.author)&&c.author!==author&&hash(k+':'+c.author)%4!==0).map(c=>c.author)).size,comments:[...new Map(comments.filter(c=>actorId(c.author)&&c.author!==author&&text(c.text,120)).map(c=>[c.author,{author:c.author,text:text(c.text,120)}])).values()].slice(0,LIMITS.comments),participants:[...new Set(participants.filter(actorId))].slice(0,4)};
 s.seen.push(k);s.posts.unshift(post);trim(save);return post
}
export function sharePhoto(save,id,caption,comments=[]){
 const s=socialState(save),p=s.photos.find(p=>p.id===id&&p.owner==='player');if(!p||p.shared||p.attitude&&p.attitude!=='pose'||p.subjectId!==null&&p.attitude!=='pose')return null;
 const post=addPost(save,{key:'player-photo:'+id,author:'player',kind:'photo',place:p.place,at:save.clock,caption:text(caption,220)||'Out in '+(p.place||'Maverick City')+'.',photo:id,comments});if(post)p.shared=true;return post
}
export function reactLike(save,id){const s=socialState(save);if(!s.posts.some(p=>p.id===id))return false;const i=s.likes.indexOf(id);if(i>=0){s.likes.splice(i,1);return false}s.likes.push(id);return true}
export function follow(save,id){const s=socialState(save);if(!actorId(id)||id==='player')return false;const i=s.follows.indexOf(id);if(i>=0){s.follows.splice(i,1);return false}s.follows.push(id);trim(save);return true}
export function comment(save,id,body){const p=socialState(save).posts.find(p=>p.id===id),value=text(body,120);if(!p||!value||p.comments.some(c=>c.author==='player'&&c.text===value))return false;p.comments.push({author:'player',text:value});if(p.comments.length>LIMITS.comments)p.comments.splice(0,p.comments.length-LIMITS.comments);return true}
const templates={
 walk:['Taking the long way through {p}.','Little walk around {p}. Nothing quite like this city.','Out in {p} for a minute.','Fresh air and familiar faces in {p}.','Just passing through {p}.','Walking the block in {p} today.','One step at a time out here in {p}.','A moment to breathe in {p}.'],
 work:['Heading to work in {p}.','Clocking in around {p}.','On the way to the shift. {p} is moving already.','Work day over in {p}, let’s get into it.','Same hustle, another shift in {p}.','Work stop in {p}; keeping it moving.'],
 errands:['Running errands around {p}.','One little stop turned into a walk through {p}.','Out getting a few things in {p}.','A shopping run in {p}.','Couple things to pick up here in {p}.','Stopped for supplies in {p}.'],
 shopping:['Just made a purchase in {p}.','Picked up a few things in {p}.','Back from the counter in {p}, finally.','Shopping done in {p}.','Got what I came for in {p}.'],
 social:['Caught up with people around {p}.','Good conversation in {p}.','A little time with familiar faces in {p}.','Nice seeing people out here in {p}.','Ended up chatting for a minute in {p}.','Some company goes a long way in {p}.'],
 rain:['Got caught in the rain in {p}.','Rain came down out of nowhere around {p}.','Wet sidewalks in {p} right now.','The rain reached me before shelter did in {p}.','Weather switched on me in {p}.','Hope this rain lets up around {p}.'],
 conflict:['People got into a fight near {p}. Give them space.','Saw an argument escalate around {p}.','Things got tense out here in {p}.','A scuffle broke out nearby in {p}.','That confrontation in {p} was loud. Stay safe.','Trouble on the block near {p}; keeping my distance.'],
 traffic:['Traffic incident near {p}; be patient out here.','Saw traffic get backed up around {p}.','Something happened on the road in {p}.','A road incident around {p}. Hope everyone is okay.','Busy junction by {p} right now.','Cars got into a situation around {p}.'],
 police:['Police response underway near {p}.','Officers responded to something around {p}.','Saw a police unit arrive in {p}.','Something is happening around {p}; responders are here.','Police activity on the street near {p}.','Units are handling a call in {p}.'],
 pursuit:['Saw a police response moving along the streets near {p}.','Police are following up a moving situation in {p}.','Things are moving fast around {p}; giving responders room.','Police activity continued near {p}, stay clear.'],
 emergency:['Emergency responders came out near {p}.','A call brought responders into {p}. Hope all are safe.','Making room for an emergency response around {p}.','Something happened nearby in {p}; let responders work.'],
 scenery:['Caught a view of {p} today.','A little piece of {p} worth saving.','There is a beautiful view around {p}.','Stopped to take a picture in {p}.','This corner of {p} always has something to see.','Taking in the scenery around {p}.'],
 activity:['Something fun is happening around {p}.','Spontaneous gathering near {p}.','Local people are enjoying the day in {p}.','Caught a little neighborhood activity in {p}.','A lively moment near {p}.'],
 meetup:['Met up with someone in {p}.','Good catching up around {p}.','Spent time with a friend in {p}.','A familiar face and a good conversation in {p}.']
};
const comments={
 conflict:['Hope everybody is okay.','Not worth all that.','Stay safe out there.','Give people some space.','Glad you kept back.','Hope it settles down.'],
 traffic:['Be careful on the roads.','Hope nobody got hurt.','Take your time out there.','That route gets busy.','Stay safe driving.','Roads can be unpredictable.'],
 police:['Stay safe.','Give responders room to work.','Hope everyone is okay.','Thanks for the heads-up.','Keep an eye on your surroundings.','Hope it gets resolved.'],
 pursuit:['Please stay clear.','Give them room.','Hope everyone gets home safe.','Stay alert out there.','I hope this settles.'],
 emergency:['Hope they get the help they need.','Give the crew space.','Sending good thoughts.','Hope everyone makes it home.','Glad someone responded.'],
 rain:['Bring that umbrella next time!','Hope it clears up soon.','Stay dry.','Rain changes the whole mood.','Get somewhere warm.'],
 default:['Love this.','Hope your day goes well.','That’s the city for you.','Take care out there.','Looking good!','Enjoy the moment.','Good to see an update.','Keep it moving.','Stay up.','Nice one.','See you around.']
};
function variant(list,key,last=[],strict=false){const start=hash(key)%list.length;for(let i=0;i<list.length;i++){const v=list[(start+i)%list.length];if(!last.includes(v))return v}return strict?null:list[start]}
export function generateCaption(kind,{key,place,prior=[],strict=false}={}){const list=templates[kind]||templates.walk,expanded=list.map(v=>v.replaceAll('{p}',text(place,60)||'Maverick City'));return variant(expanded,key+':caption',prior,strict)}
export function generateComments(kind,author,ids,key,prior=[]){const pool=comments[kind]||comments.default,used=prior.slice(-12),out=[];for(const id of [...new Set(ids.filter(actorId))]){if(id===author||out.length>=3)continue;const value=variant(pool,key+':'+id,used,true);if(!value)continue;used.push(value);out.push({author:id,text:value})}return out}
export const eventKind=k=>['conflict','traffic','police','pursuit','emergency','activity'].includes(k);

// Shared finite read projections; skin changes never copy the source state.
export function authorPhotos(save,id){if(!actorId(id))return [];return socialState(save).photos.filter(p=>p.owner===id)}
export function recentAuthors(save,limit=10){return [...new Set(socialState(save).posts.map(p=>p.author).filter(actorId))].slice(0,Math.max(0,Math.min(20,Number(limit)||0)))}
export function distinctRecentCaption(save,kind,place,key){const history=socialState(save).posts.filter(p=>p.kind===kind&&p.place===place).map(p=>p.caption);return generateCaption(kind,{key,place,prior:history,strict:true})}

// Fictional world location metadata only. Keep postings anchored to the actual
// nearby landmark or county rather than labeling offshore travel as downtown.
export function socialPlace(p,{county=null,island=null,points=[],districts={}}={}){
 if(!p||!Number.isFinite(p.x+p.z))return 'Maverick City';
 if(p.x>500)return 'Indoor location';
 const near=(rows,r)=>rows.filter(q=>Number.isFinite(q.x+q.z)&&typeof q.name==='string').map(q=>({name:q.name,d:Math.hypot(p.x-q.x,p.z-q.z)})).filter(q=>q.d<=r).sort((a,b)=>a.d-b.d)[0]?.name;
 if(island&&p.x>=island.landBounds.minX&&p.x<=island.landBounds.maxX&&p.z>=island.landBounds.minZ&&p.z<=island.landBounds.maxZ)return island.name;
 if(island&&Number.isFinite(island.x+island.z)&&Math.hypot(p.x-island.x,p.z-island.z)<133&&p.z>252)return island.name+' waters';
 if(county&&county.id!=='maverick')return near(points,100)||county.name;
 return near(Object.entries(districts).map(([name,xy])=>({name,x:xy[0],z:xy[1]})),350)|| (county?.name||'Maverick City');
}

// Compact observations, not encoded video. Coordinates are relative to the actual incident origin.
const clipPoint=p=>p&&Number.isFinite(p.x+p.z)&&Math.abs(p.x)<=64&&Math.abs(p.z)<=64?{x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10,y:Math.round(Math.max(-40,Math.min(40,Number(p.y)||0))*10)/10}:null;
function clipActor(a){const p=clipPoint(a);return p&&actorId(a.id)?{...p,id:a.id,yaw:Math.round((Number(a.yaw)||0)*100)/100,action:['standing','walking','moving','hit','down','fighting','party','responding'].includes(a.action)?a.action:'standing'}:null}
export function createClip(save,{author,kind,place,at,origin,scene}={}){if(!actorId(author)||!origin||!Number.isFinite(origin.x+origin.z))return null;const s=socialState(save),c={id:'clip-'+(++s.seq),author,kind:text(kind,28),place:text(place,80),at:Number(at)||0,origin:{x:Math.round(origin.x*10)/10,z:Math.round(origin.z*10)/10,y:Math.round((Number(origin.y)||0)*10)/10},scene:sceneSnapshot(scene),frames:[]};s.clips.unshift(c);trim(save);return c}
export function appendClipFrame(save,id,{t,witness,actors}={}){const c=socialState(save).clips.find(c=>c.id===id),w=clipPoint(witness),a=(Array.isArray(actors)?actors:[]).map(clipActor).filter(Boolean).slice(0,LIMITS.clipActors);if(!c||c.frames.length>=LIMITS.clipFrames||!Number.isFinite(t)||t<0||t>8||!w||!a.length||c.frames.length&&t<=c.frames.at(-1).t)return false;c.frames.push({t:Math.round(t*100)/100,witness:w,actors:a});return true}
export const findClip=(save,id)=>socialState(save).clips.find(c=>c.id===id)||null;
