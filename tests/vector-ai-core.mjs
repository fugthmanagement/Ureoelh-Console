import assert from 'node:assert/strict';
import {createAI,DIFFICULTIES} from '../public/vector-ai.js';
class Vec {
  constructor(x=0,y=0,z=0){this.set(x,y,z)}
  set(x,y,z){Object.assign(this,{x,y,z});return this}
  clone(){return new Vec(this.x,this.y,this.z)}
  distanceToSquared(q){return (this.x-q.x)**2+(this.y-q.y)**2+(this.z-q.z)**2}
}
const V=(...q)=>new Vec(...q);
let now=0,mode='Frontline',diff='regular',visible=true,blocked=[],player,revives=0,objectiveCalls=0;
const walkable=(x,z)=>Math.abs(x)<250&&Math.abs(z)<250&&!blocked.some(w=>Math.abs(x-w.x)<=w.w/2+.55&&Math.abs(z-w.z)<=w.d/2+.55);
const bot=(team,x,z,extra={})=>({team,pos:V(x,0,z),goal:V(x,0,z),hp:100,med:1,ammo:30,reserve:90,skill:.7,alive:true,downed:false,phase:1,...extra});
const ai=createAI({V,rand:(a,b)=>(a+b)/2,now:()=>now,difficulty:()=>diff,mode:()=>mode,zone:()=>({x:0,z:0,r:30}),player:()=>player,walls:()=>blocked,navWalls:()=>blocked,walkable,height:()=>0,clearLine:()=>true,canSee:()=>visible,eyePt:a=>a.pos.clone(),sightSq:()=>60**2,range:()=>70,objective:b=>{objectiveCalls++;b.state='Objective'},revive:(b,all)=>{revives++;b.reviveTarget=all[0];b.state='Revive teammate';return true}});
const a=bot(0,0,0),enemy=bot(1,8,0),foe2=bot(1,9,0);
player=bot(0,0,0);
let all=[a,enemy,foe2,player];
const run=(b,dt=.18)=>{now+=dt;ai.frame(all);ai.think(b,all)};
ai.assign([a,enemy,foe2]);run(a);assert.equal(a.state,'Spotted');assert.equal(a.target,null);
for(let i=0;i<8;i++)run(a);
assert.equal(a.target,enemy);assert.equal(a.state,'Push');
visible=false;run(a);assert.equal(a.target,null);assert.ok(['Investigate','Flank','Search'].includes(a.state));
const old={...a.lastKnown};enemy.pos.set(50,0,50);run(a);assert.deepEqual(a.lastKnown,old,'intel must not mirror unseen movement');
visible=true;enemy.alive=false;run(a);assert.equal(a.target,null,'switching targets requires a new recognition delay');
for(let i=0;i<8;i++)run(a);
assert.equal(a.target,foe2);
a.blindUntil=performance.now()+10000;run(a);assert.equal(a.target,null);assert.equal(a.state,'Disoriented');
a.blindUntil=0;visible=false;
for(let i=0;i<150;i++){a.alert=3;a.heard=V(i*32,0,i*32);run(a,.025)}
assert.ok(ai.diagnostics().intel[0]<=24,'sound memory bounded');
ai.clear(a);assert.equal(a.heard,null);assert.equal(a.nextDecision,0);assert.equal(a.seenTarget,null);
now+=15;ai.frame(all);ai.think(a,all);assert.equal(ai.diagnostics().intel[0],0,'old intel expires');
const down=bot(0,8,0,{downed:true}),support=bot(0,7,1,{role:'support'}),assault=bot(0,7,2,{role:'assault'});
all=[down,support,assault,player];now+=1;ai.frame(all);revives=0;ai.think(support,all);ai.think(assault,all);assert.equal(revives,1);assert.equal(support.state,'Revive teammate');
diff='recruit';now+=2;ai.frame(all);ai.think(assault,all);const easy=assault.skill;
diff='veteran';now+=2;ai.frame(all);ai.think(assault,all);assert.ok(assault.skill>easy);assert.equal(assault.aiAimFactor,DIFFICULTIES.veteran.aim);
const distant=bot(1,200,0);assert.equal(ai.shouldThink(distant),true);now+=.1;assert.equal(ai.shouldThink(distant),false);now+=.6;assert.equal(ai.shouldThink(distant),true);
const pathBot=bot(0,-4,0);pathBot.goal.set(4,0,0);blocked=[{x:0,z:0,w:1,d:4}];ai.frame([pathBot]);const point=ai.waypoint(pathBot,now);assert.ok(Math.abs(point.z)>0,'path detours around blocker');assert.ok(ai.diagnostics().paths===1);
mode='Battle Royale';const outside=bot(7,40,0);ai.assign([outside]);all=[outside,player];run(outside);assert.equal(outside.state,'Zone');assert.ok(Math.hypot(outside.goal.x,outside.goal.z)<3);
console.log('PASS Vector AI: reaction, line-of-sight, unknown movement, bounded intel, unique revive, difficulty, decision scheduler, nav detour, zone safety');
