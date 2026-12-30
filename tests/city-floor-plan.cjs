const assert=require('node:assert/strict'),P=require('../public/city-floor-plan.js');
let layouts=0,rooms=0,doors=0,complex=0;const seen=new Set();
for(const [w,d] of [[12,12],[12.6,12.6],[15,14],[20,20],[22,6],[10,10],[22,16],[25,21],[30,20]])for(let i=0;i<30;i++){
 const b={id:'test'+i,kind:'apartment',w,d,h:26},p=P.plan(b,i%8),again=P.plan({...b},i%8),O=P.obstacleList(p);assert.deepEqual(again,p);layouts++;if(p.halls.length>1)complex++;
 const planKey=JSON.stringify([p.walls,p.units.map(u=>u.bounds)]);seen.add(planKey);assert.ok(p.units.length>=2);
 for(const [i,u] of p.units.entries()){
  assert.ok(u.bounds[0]<u.bounds[2]&&u.bounds[1]<u.bounds[3]);assert.ok(u.bounds[0]>=-w/2-.01&&u.bounds[2]<=w/2+.01&&u.bounds[1]>=-d/2-.01&&u.bounds[3]<=d/2+.01);
  for(const v of p.units.slice(i+1))assert.ok(u.bounds[0]>=v.bounds[2]||u.bounds[2]<=v.bounds[0]||u.bounds[1]>=v.bounds[3]||u.bounds[3]<=v.bounds[1]);
  assert.ok(P.route([-w/2,-d/2,w/2,d/2],O,p.elevator,u.destination,.5,.20).length,`No entry route ${w}x${d} ${b.id} ${u.id}`);
  for(const room of u.rooms){rooms++;assert.ok(P.route([-w/2,-d/2,w/2,d/2],O,p.elevator,P.center(room.bounds),.5,.20).length,`Room blocked: ${room.id} ${w}x${d}`)}
 }
 for(const q of p.doors){doors++;assert.ok(!O.filter(o=>P.obstacleList(p).length&&o.w<=.1||o.d<=.1).some(o=>Math.abs(q.x-o.x)<o.w+.45&&Math.abs(q.z-o.z)<o.d+.45),`Door gap ${q.id}`)}
}
assert.ok(seen.size>230&&complex>180);assert.ok(P.tower({kind:'store',h:14}));assert.ok(P.tower({kind:'apartment',h:6.8}));assert.equal(P.floorCount({h:150}),32);assert.equal(P.tower({kind:'house',h:4}),false);
console.log(`City floor planner: ${layouts} deterministic layouts, ${rooms} accessible rooms, ${doors} door gaps, ${complex} multi-corridor plans, ${seen.size} distinct layouts.`);
