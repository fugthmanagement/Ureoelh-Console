const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class V{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){Object.assign(this,{x,y,z});return this}copy(a){return this.set(a.x,a.y,a.z)}clone(){return new V(this.x,this.y,this.z)}lerp(a,k){return this.set(this.x+(a.x-this.x)*k,this.y+(a.y-this.y)*k,this.z+(a.z-this.z)*k)}}
class Group{constructor(){this.position=new V;this.rotation=new V;this.scale=new V;this.children=[];this.userData={};this.visible=true}add(c){this.children.push(c);c.parent=this}removeFromParent(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}}traverse(f){f(this);for(const c of this.children)c.traverse(f)}}
class Mesh extends Group{constructor(geometry,material){super();this.geometry=geometry;this.material=material;this.isMesh=true}}
class Geo{setAttribute(k,a){(this.attributes??={})[k]=a}}
class Attr{constructor(a,n){this.count=a.length/n;this.data=a}setXYZ(i,x,y,z){this.data.set([x,y,z],3*i)}}
const T={Group,Mesh,Points:Mesh,BoxGeometry:Geo,CylinderGeometry:Geo,ConeGeometry:Geo,BufferGeometry:Geo,Float32BufferAttribute:Attr,MeshBasicMaterial:class{},MeshStandardMaterial:class{},PointsMaterial:class{}};
const scene=new Group(),hero=new Group();scene.add(hero);hero.position.set(0,0,0);
const place=new V(0,0,0),events=[],memory=new Map(),hydrants=new Map(),waterAt=new V(8,0,6);let blocked=false,refills=0,recovered=0;
hydrants.set('h',{type:'hydrant',worldPoint:()=>waterAt,use:g=>{assert.ok(Math.hypot(g.position.x-waterAt.x,g.position.z-waterAt.z)<=1.3);refills++;return true}});
const G={scene,hero,s:{hp:100,cash:100},playing:true,hooks:[],people:[],makeH7(){const g=new Group();g.h7={head:new Group()};g.add(g.h7.head);g.arms=[new Group(),new Group()];g.legs=[new Group(),new Group()];return g},police:{jurisdictionAt:()=>({precinct:'Test district'}),moveToward:(a,x,z,speed,dt)=>{const p=a.g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)||1;p.x+=dx/d*Math.min(d,speed*dt);p.z+=dz/d*Math.min(d,speed*dt);return true}},dispatch:{publishService:e=>events.push(e)},events:{on(){},emit(){}},population:{memory(id){if(!memory.has(id))memory.set(id,{});return memory.get(id)},remember(){},release(){}},hospital(){recovered++;G.s.hp=100},landHeight:()=>0,traffic:{nearest:p=>({a:{x:0,z:0},b:{x:0,z:48},q:{x:p.x,z:p.z}}),free:()=>true,laneRoute:(a,b)=>[{x:b.x,z:b.z}],parkedObstaclesNear:()=>[],stepVehicle:(v,q,dt,speed)=>{if(blocked)return 'blocked';const p=v.g.position,d=Math.hypot(q.x-p.x,q.z-p.z);if(d<.4)return 'arrived';const k=Math.min(d,dt*speed)/d;p.x+=(q.x-p.x)*k;p.z+=(q.z-p.z)*k;return 'moving'}},cityFixtures:{objects:hydrants},resetMovement(){},ragdoll:{bodies:new Map(),launch(){}}};
const PLACES={hospital:{door:place}},document={createElement:()=>({hidden:true,style:{}}),body:{append(){}}};
const source=fs.readFileSync(require('node:path').join(__dirname,'../public/city-emergency.js'),'utf8').replace(/^import .*$/gm,'');vm.runInNewContext(source,{T,G,PLACES,document,fitCityProp:async()=>null,walk(){},move(p,x,z){p.x+=x;p.z+=z},save(){},say(){},leave(){}});
const E=G.emergencyServices;
const beds=[{id:'serious-1',ward:'serious',x:0,y:1,z:-4},{id:'serious-2',ward:'serious',x:2,y:1,z:-4},{id:'triage-1',ward:'triage',x:-3,y:1,z:-4}];
G.hospitalWard={nearestBed:(ward,used)=>beds.find(b=>b.ward===ward&&!used.includes(b.id))?.id,worldBed:id=>beds.find(b=>b.id===id),visible:()=>true,discharge:()=>({x:0,y:0,z:2})};
G.population.records=Array.from({length:400},(_,id)=>({id}));let t=0;const tick=(sec=1)=>{for(let i=0;i<Math.round(sec*10);i++){t+=.1;E.tick(.1,t)}};
const resident=(id,x,z,severity)=>{const g=G.makeH7();g.position.set(x,0,z);scene.add(g);const n={g,rid:id,hp:severity==='minor'?25:0,down:4,damageSource:'test',dead:severity==='fatal'};G.people.push(n);return n};
tick(.2);assert.equal(E.vehicles.length,4);assert.ok(E.vehicles.every(v=>v.crew.length===2));
const n=resident(1,28,10,'critical'),m=E.reportInjury(n,{severity:'critical'}),v=()=>E.vehicles.find(x=>x.case===m);
blocked=true;tick(2);assert.equal(m.state,'travel');assert.equal(n.hp,0);assert.ok(!m.history.some(z=>z.state==='arrived'));assert.ok(v());const start=v().g.position.clone();

blocked=false;for(let i=0;i<400&&m.state!=='admitted';i++)tick(.1);
assert.equal(m.state,'admitted');assert.equal(n.hp,0);assert.equal(m.admission.ward,'serious');assert.equal(n.g.position.z,-4);assert.equal(n.g.position.y,1);assert.equal(n.emergencyCase,m.id);assert.equal(n.emergencyCarried,true);assert.equal(memory.get(1).emergencyCase,m.id);
tick(15);
assert.equal(m.state,'completed');assert.equal(m.admission.outcome,'recovered');assert.equal(n.hp,100);assert.equal(n.g.position.z,2);assert.equal(memory.get(1).emergencyCase,undefined);
const triage=resident(3,12,8,'minor');const tri=E.reportInjury(triage,{severity:'triage'});
for(let i=0;i<550&&tri.state!=='admitted';i++)tick(.1);assert.equal(tri.state,'admitted');assert.equal(tri.admission.ward,'triage');assert.equal(triage.g.position.x,-3);tick(10);assert.equal(tri.state,'completed');assert.equal(triage.hp,100);
const casualty=resident(35,18,7,'critical'),fatal=E.reportInjury(casualty,{severity:'critical'});
for(let i=0;i<550&&fatal.state!=='admitted';i++)tick(.1);assert.equal(fatal.state,'admitted');assert.equal(fatal.admission.outcome,'fatal');assert.notEqual(memory.get(35).deceased,true);
for(let i=0;i<800&&fatal.state!=='completed';i++)tick(.1);assert.equal(fatal.state,'completed');const follow=E.calls.find(c=>c.id===fatal.admission.coronerCase);assert.ok(follow);assert.equal(follow.service,'Coroner');
for(let i=0;i<1000&&follow.state!=='completed';i++)tick(.1);assert.equal(follow.state,'completed');assert.equal(memory.get(35).deceased,true);assert.equal(casualty.g.parent,null);
console.log('PASS seeded fatal admission leads to real coroner transfer before confirmed deceased');
console.log('PASS actual assigned ward bed and visible patient, treatment delay, successful discharge and triage vs serious injury allocation');
