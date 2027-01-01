import assert from 'node:assert/strict';
import {poolCodes,reserveRoom,advanceRoom,roomUpdate,roomScore,botTeams,BOT_STEP} from '../public/vector-mp-core.js';
import {createVectorMatchmaker} from '../public/vector-mp.js';
const opts={mode:'Frontline',map:'Mid-City',size:5,bots:true},no={...opts,bots:false},t=1735700000000;
assert.notDeepEqual(poolCodes(opts),poolCodes(no));assert.notDeepEqual(poolCodes(opts),poolCodes({...opts,map:'Downtown'}));
let room=reserveRoom(null,no,'one','one',t,'a');assert.equal(room.phase,'waiting');
room=roomUpdate(room,'one',t+1000,{allowBots:true,vote:true});assert.equal(room.phase,'live');assert.equal(room.botTarget,9);assert.deepEqual(botTeams(room,t+1000),[4,5]);assert.equal(roomScore(room,'one',t+1001,0),undefined);
let r=reserveRoom(null,opts,'p1','one',t,'b');r=reserveRoom(r,opts,'p2','two',t+1,'b');r=reserveRoom(r,opts,'p3','three',t+2,'b');
assert.deepEqual(Object.values(r.members).map(m=>m.team),[0,1,0]);
r=roomUpdate(r,'p1',t+3,{vote:true});assert.equal(r.phase,'waiting');assert.ok(r.nextBot<=t+60003);
r=roomUpdate(r,'p2',t+4,{vote:true});assert.equal(r.phase,'live');assert.deepEqual(botTeams(r,t+4),[3,4]);
r=roomScore(r,'p1',r.startAt+1,0);assert.deepEqual(r.score,[1,0]);
let solo=reserveRoom(null,opts,'p1','one',t,'c');
for(let i=10000;i<=BOT_STEP;i+=10000)solo=roomUpdate(solo,'p1',t+i);
assert.equal(solo.phase,'waiting');assert.equal(solo.botTarget,1);
let tree={},listeners=new Set(),seq=0,clock=t,seen=[],hits=[];
function read(path){if(path==='.info/connected')return true;if(path==='.info/serverTimeOffset')return 0;let a=tree;for(const k of path.split('/')){if(!a||!Object.hasOwn(a,k))return null;a=a[k]}return structuredClone(a??null)}
function notify(){for(const l of [...listeners])queueMicrotask(()=>{if(!listeners.has(l))return;const raw=read(l.path);if(l.child){for(const [k,v] of Object.entries(raw||{}))if(!l.seen.has(k)){l.seen.add(k);l.fn({val:()=>v,ref:{path:l.path+'/'+k}})}}else l.fn({val:()=>raw})})}
function put(path,v){const ks=path.split('/'),key=ks.pop();let a=tree;for(const k of ks)a=a[k]??={};if(v===null)delete a[key];else a[key]=structuredClone(v);notify()}
const api={db:{},ref:(_,path)=>({path}),get:async r=>({val:()=>read(r.path)}),runTransaction:async(r,fn)=>{const v=fn(read(r.path));if(v===undefined)return{committed:false};put(r.path,v);return {committed:true,snapshot:{val:()=>read(r.path)}}},set:async(r,v)=>put(r.path,v),remove:async r=>put(r.path,null),push:async(r,v)=>put(r.path+'/'+(++seq),v),onDisconnect:()=>({remove:async()=>{}}),onValue:(r,fn)=>{const l={path:r.path,fn};listeners.add(l);fn({val:()=>read(r.path)});return()=>listeners.delete(l)},onChildAdded:(r,fn)=>{const l={path:r.path,fn,child:true,seen:new Set()};listeners.add(l);return()=>listeners.delete(l)}};
const make=id=>{let entered=0,started=0,finished=0,lastPeers={},lastRoom;let adapter={enter:()=>entered++,begin:()=>started++,finish:()=>finished++,roster:r=>lastRoom=r,state:()=>({x:id==='p1'?1:2,y:0,z:3,yaw:0,alive:true,hp:100}),remotes:v=>{lastPeers=v},hit:h=>hits.push({id,h}),leave:()=>{}};const m=createVectorMatchmaker({connect:async()=>({api,uid:id}),adapter,nowLocal:()=>clock,sendInterval:5,heartbeatInterval:30,onStatus:s=>seen.push([id,s.state])});return {m,get entered(){return entered},get started(){return started},get finished(){return finished},get peers(){return lastPeers},get room(){return lastRoom}}};
const a=make('p1'),b=make('p2');const wait=()=>new Promise(r=>setTimeout(r,40));
try{
 assert.equal(await a.m.join(no,'One'),true);assert.equal(await b.m.join(no,'Two'),true);await wait();
 assert.equal(a.m.code,b.m.code);assert.equal(a.m.room.count,2);assert.equal(a.entered,1);assert.equal(b.entered,1);assert.equal(a.m.warmup,true);assert.equal(a.m.pushHit('p2',80),false);
 a.m.tick(.1);b.m.tick(.1);assert.equal(a.peers.p2.x,2);assert.equal(b.peers.p1.x,1);
 await a.m.change({allowBots:true,vote:true});await wait();assert.equal(a.m.room.phase,'live');assert.equal(a.m.warmup,true);clock+=3000;await wait();assert.equal(a.started,1);assert.equal(b.started,1);assert.equal(a.m.active,true);assert.equal(a.m.room.botTarget,8);
 assert.equal(a.m.pushHit('p2',45),true);await wait();assert.equal(hits.at(-1).id,'p2');assert.equal(hits.at(-1).h.n,45);
 await b.m.score(0);await wait();assert.deepEqual(a.m.room.score,[1,0]);
 console.log('PASS: public rendezvous, compatibility, capacity by teams, staggered bots, majority vote, two clients, warmup hit rejection, shared live score');
}finally{await a.m.leave();await b.m.leave()}
