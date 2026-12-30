import assert from 'node:assert/strict';
import {POP} from '../public/city-population.js';
import {socialPlace,LIMITS,account,publicPhotos,socialState,addPhoto,addPost,sharePhoto,deletePhoto,trim,generateCaption,generateComments,reactLike,follow,comment,eventKind,authorPhotos,recentAuthors,distinctRecentCaption} from '../public/city-social-core.js';
assert.equal(new Set(POP.map(r=>account(r).handle)).size,400);
const a=account(POP[5]);assert.equal(a.id,5);assert.equal(a.name,POP[5].name);
const s={clock:30},img='data:image/jpeg;base64,'+'A'.repeat(20_000);
assert.equal(addPhoto(s,{img:'https://fake.example/x.jpg'}),null);
const photo=addPhoto(s,{img,place:'Downtown',at:30,owner:'player'});assert.ok(photo);
let post=sharePhoto(s,photo.id,'Actual scene.',[{author:1,text:'Nice.'}]);assert.ok(post);assert.equal(post.author,'player');assert.equal(post.photo,photo.id);assert.equal(sharePhoto(s,photo.id,'duplicate'),null);assert.equal(reactLike(s,post.id),true);assert.equal(reactLike(s,post.id),false);assert.equal(comment(s,post.id,'A local comment'),true);assert.equal(comment(s,post.id,'A local comment'),false);
assert.equal(follow(s,5),true);assert.equal(follow(s,5),false);
const held=addPhoto(s,{img,subjectId:8,attitude:'object'});assert.equal(sharePhoto(s,held.id,'Private'),null);
const denied=addPhoto(s,{img,attitude:'avoid'});assert.equal(sharePhoto(s,denied.id,'Private'),null);
const pose=addPhoto(s,{img,subjectId:8,attitude:'pose'});assert.ok(sharePhoto(s,pose.id,'Posed'));
const distinct=new Set();for(let i=0;i<8;i++)distinct.add(generateCaption('conflict',{key:'event-'+i,place:'Projects',prior:[...distinct]}));assert.ok(distinct.size>=6);
const c=generateComments('traffic',5,[1,2,3,1,5],'key');assert.equal(c.length,3);assert.equal(new Set(c.map(x=>x.text)).size,3);
for(let i=0;i<60;i++)addPost(s,{author:5,kind:'traffic',key:'k'+i,place:'Westwood',at:i,caption:'Actual event '+i,comments:c});
assert.equal(addPost(s,{author:5,key:'k59',caption:'duplicate'}),null);assert.equal(s.citySocial.posts.length,LIMITS.posts);
for(let i=0;i<30;i++)addPhoto(s,{img,owner:'player',at:i});assert.ok(s.citySocial.photos.reduce((n,p)=>n+p.img.length,0)<=LIMITS.mediaBytes);assert.ok(s.citySocial.photos.length<=LIMITS.photos);assert.equal(JSON.parse(JSON.stringify(s)).citySocial.posts.length,LIMITS.posts);
assert.ok(deletePhoto(s,s.citySocial.photos[0].id));assert.ok(eventKind('pursuit'));assert.ok(!eventKind('photo'));
assert.equal(socialState({}).posts.length,0);console.log('PASS stable accounts, varied event captions/comments, save-bound posts, photo sharing consent, duplicate guards, gallery quota and social actions');

const repeat={clock:1},used=[];for(let i=0;i<12;i++){const caption=distinctRecentCaption(repeat,'walk','Downtown','walk-'+i);if(!caption)continue;assert.ok(!used.includes(caption));used.push(caption);addPost(repeat,{key:'walk-'+i,author:i,kind:'walk',place:'Downtown',caption})}
assert.equal(used.length,8);assert.equal(distinctRecentCaption(repeat,'walk','Downtown','other'),null);assert.equal(recentAuthors(repeat).length,8);assert.ok(authorPhotos(s,'player').length>0);
const sharedSave={clock:3},one=addPhoto(sharedSave,{img,place:'Downtown'});assert.ok(sharePhoto(sharedSave,one.id,'One share'));sharedSave.citySocial.posts=[];sharedSave.citySocial.seen=[];assert.equal(sharePhoto(sharedSave,one.id,'Cannot publish twice'),null);assert.equal(authorPhotos(sharedSave,'player')[0].shared,true);
const none=generateComments('traffic',5,[1,2,3],'key',['Be careful on the roads.','Hope nobody got hurt.','Take your time out there.','That route gets busy.','Stay safe driving.','Roads can be unpredictable.']);assert.equal(none.length,0);
console.log('PASS bounded distinct observed captions, no repeated comment filler, read projections and one-time photo share after feed eviction');

assert.equal(socialPlace({x:-1180,z:405},{island:{name:'Lantern Key',landBounds:{minX:-1290,maxX:-1070,minZ:335,maxZ:475}},county:{id:'verdant',name:'Verdant County'}}),'Lantern Key');
assert.equal(socialPlace({x:-955,z:-22},{county:{id:'verdant',name:'Verdant County'},points:[{name:'Verdant Airfield',x:-955,z:-37}],districts:{Downtown:[0,0]}}),'Verdant Airfield');
assert.equal(socialPlace({x:0,z:-1450},{county:{id:'ashen',name:'Ashen County'},points:[]}), 'Ashen County');
assert.equal(socialPlace({x:0,z:1},{county:{id:'maverick',name:'Maverick County'},districts:{Downtown:[0,0]}}),'Downtown'); console.log('PASS social post location matches actual fictional county or island');
