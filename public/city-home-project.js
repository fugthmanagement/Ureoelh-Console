// Original fictional South Florida courtyard apartment. Four floors, tan
// stucco, modest repeating balconies, covered side bays, worn public lobby.
// No copied building plans, names, unit numbers, or real-world security details.
import * as T from './vendor/three.module.js';
const geo=new T.BoxGeometry(1,1,1),mats=new Map();
const mat=(c,flat=false)=>{const k=c+'|'+flat;if(!mats.has(k))mats.set(k,flat?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.91}));return mats.get(k)};
const box=(g,c,x,y,z,w,h,d,flat=false)=>{const o=new T.Mesh(geo,mat(c,flat));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o};
const TAN='#bca584',TRIM='#805745',RAIL='#5b514a',WINDOW='#556b71',CONCRETE='#a29a8b';
export const PROJECT={width:25,depth:21,height:13.15,groundWidth:16,front:10.5,lobbyWall:5.55,unitWall:3.20,unitCenter:-3.65,unitD:6.85,hallDoorWidth:2.4};
function instances(group,specs,flat=false){const buckets=new Map(),tmp=new T.Object3D();for(const a of specs){const arr=buckets.get(a[0])||[];arr.push(a.slice(1));buckets.set(a[0],arr)}for(const [color,arr] of buckets){const m=new T.InstancedMesh(geo,mat(color,flat),arr.length);for(let i=0;i<arr.length;i++){const [x,y,z,w,h,d,rot]=arr[i];tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,0,rot||0);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix)}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();group.add(m)}}
function facadeTier(detail,upperOnly){const g=new T.Group(),pieces=[],add=(...a)=>pieces.push(a),front=PROJECT.front;
 add(TAN,0,8.16,0,25,9.8,21);add(TRIM,0,13.18,0,25.35,.28,21.32);add('#96775e',0,12.91,0,25.10,.18,21.10);
 add(CONCRETE,0,3.22,0,25.3,.25,21.25);
 if(!upperOnly){add('#af9a7e',0,1.65,0,16,3.15,21);add('#5f6d6b',0,1.27,front+.075,2.5,2.40,.12)}
 for(const side of [-1,1]){
  for(const z of [-9.8,-.4,9.75])add('#b0a28e',side*12.05,1.56,z,.65,3.12,.65);
  add('#8b8379',side*10.25,.055,0,4.25,.10,20.65);
  for(const z of [-.5,7]){add('#c6c2a5',side*10.25,.115,z,3.45,.025,.08);for(const sx of [-1,1])add('#c6c2a5',side*10.25+sx*1.68,.115,z-2.45,.065,.025,4.85)}
 }
 if(detail>0){
  for(let floor=1;floor<=3;floor++){const y=floor*3.25;for(const z of [-front,front])for(let i=0;i<6;i++){const x=-10.1+i*4.04;
   add('#d0bb9c',x,y+1.68,z+Math.sign(z)*.045,2.48,2.13,.10);add(WINDOW,x,y+1.68,z+Math.sign(z)*.111,2.20,1.86,.08);add('#c8c1ad',x,y+1.68,z+Math.sign(z)*.16,.065,1.88,.055);
   if(z>0){add('#b2a38e',x,y+.08,z+.65,3.0,.23,1.35);add(RAIL,x,y+.94,z+1.24,3.0,.085,.085);add(RAIL,x,y+.34,z+1.24,3.0,.07,.07);
    for(const sx of [-1,1]){add(RAIL,x+sx*1.46,y+.65,z+.63,.075,.69,.075);add(RAIL,x+sx*1.46,y+.94,z+.67,.075,.085,1.18)}
    if(detail>1){for(let k=1;k<8;k++)add(RAIL,x-1.5+k*.375,y+.65,z+1.24,.055,.60,.055);
     // Varied closed blinds and light weather streaks make the facade feel
     // inhabited and older without modeling any real unit.
     if((floor+i*3)%4===1)add('#a4a69c',x-.55,y+1.69,z+.164,.99,1.73,.026);
     if((floor*3+i)%5===2)add('#8a968a',x+.62,y+1.89,z+.163,.95,1.29,.028);
     add('#9d917e',x+1.20,y-.04,z+.064,.38,.105,.018);
     if((i+floor)%4===0){add('#a16f58',x-1.03,y+.28,z+.89,.40,.29,.40);add('#687d4c',x-1.03,y+.53,z+.89,.48,.32,.42)}
    }
   }
  }
  for(const side of [-1,1])for(let i=0;i<4;i++){const z=-7.8+i*5.2;add('#cebaa0',side*12.53,y+1.74,z,.09,1.6,2.08);add(WINDOW,side*12.59,y+1.74,z,.07,1.35,1.82);add('#bdb8a6',side*12.64,y+1.74,z,.06,1.4,.06)}
  add('#b29a7b',0,y+.16,front+.045,25,.11,.09);
  }
 }
 if(!upperOnly&&detail>0){for(const x of [-6,6]){add('#7d8f8e',x,1.75,front+.09,2.6,1.3,.08);add('#bdb49f',x,1.75,front+.13,.09,1.3,.10)}}
 if(detail>0){for(const side of [-1,1]){const x=side*13.95,z=11.6;add('#74654b',x,2.28,z,.33,4.45,.33);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;const leaf=new T.Mesh(geo,mat('#526b45'));leaf.position.set(x+Math.cos(a)*.72,4.40,z+Math.sin(a)*.72);leaf.scale.set(2.0,.13,.37);leaf.rotation.y=-a;leaf.rotation.z=-.19;g.add(leaf)}}}
 instances(g,pieces,detail===0);g.name=detail===2?'Detailed tan stucco apartments':detail===1?'Apartment mid LOD':'Apartment silhouette';return g
}
export function createProjectFacade(x,z,upperOnly=false){const root=new T.Group(),lod=new T.LOD();root.name='Cedar Court · four-story apartment project';root.position.set(x,0,z);lod.addLevel(facadeTier(2,upperOnly),0);lod.addLevel(facadeTier(1,upperOnly),24);lod.addLevel(facadeTier(0,upperOnly),70);root.add(lod);root.userData.projectFacade=true;return root}
export const parkingColliders=(x,z)=>[-1,1].flatMap(sign=>[-9.8,-.4,9.75].map(dz=>({x:x+sign*12.05,z:z+dz,w:.325,d:.325})));
export const parkingBays=(x,z)=>[-1,1].flatMap(sign=>[-2.95,4.55].map(dz=>({x:x+sign*10.25,z:z+dz,w:3.45,d:4.85,covered:true})));
const sign=(g,text,x,y,z,w=2)=>{const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#756e60';ctx.fillRect(0,0,256,64);ctx.fillStyle='#efeadc';ctx.font='bold 25px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,32,245);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const q=new T.Mesh(new T.PlaneGeometry(w,w*.25),new T.MeshBasicMaterial({map:tex}));q.position.set(x,y,z);g.add(q);return q};
function wornFloor(g,z,d){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const q=canvas.getContext('2d');q.fillStyle='#aca697';q.fillRect(0,0,256,256);for(let a=0;a<8;a++)for(let b=0;b<8;b++){q.fillStyle=['#aca697','#99978b','#b0a99a','#a49c91'][(a*13+b*7)%4];q.fillRect(a*32+1,b*32+1,30,30);q.fillStyle='#87817455';for(let i=0;i<3;i++)q.fillRect(a*32+4+(i*7+a)%17,b*32+8+(i*13+b)%15,6,1)}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,2);const floor=box(g,'#b8b2a5',0,.075,z,15.96,.14,d);floor.material=new T.MeshStandardMaterial({map:tex,color:'#ffffff',roughness:.95});floor.name='Worn tile lobby floor'}
export function prepareHomeProject(e,b,p,G,say){
 const m=e.room,old=e.old,x=b.x,z=b.z,front=z+PROJECT.front,unit=m.g,root=new T.Group(),wall='#b8b1a1',base='#817a6e';root.name='Project apartment · lobby, mail room and home';root.position.set(x,0,z);
 m.legacy={...old};m.g=root;m.x=x;m.z=z;m.w=PROJECT.groundWidth/2;m.d=PROJECT.depth/2;m.y=0;m.ceilingHeight=3.10;m.front=front;m.doorWidth=2.5;m.entry={x,z:front+1.0};m.open=false;m.scaleX=1;m.scaleZ=PROJECT.unitD/old.d;
 unit.position.set(0,0,PROJECT.unitCenter);unit.scale.set(1,1,m.scaleZ);root.add(unit);unit.visible=true;unit.name='Family apartment · original home furniture';
 m.unitTransform={x,z:z+PROJECT.unitCenter,sx:1,sz:m.scaleZ};const convert=q=>{q.x=x+(q.x-old.x);q.z=z+PROJECT.unitCenter+(q.z-old.z)*m.scaleZ;return q};
 m.solids=m.solids.map(q=>{convert(q);q.d*=m.scaleZ;return q});m.spots.forEach(convert);for(const d of m.familyDoors||[]){convert(d);if(d.axis==='z')d.w*=m.scaleZ}
 // Replace the virtual room's original front boundary with the actual unit
 // doorway; keep all furnishings, wardrobe, bed and reflection meshes.
 for(const child of [...unit.children])if(child.isMesh&&Math.abs(child.position.z-old.d)<.30)unit.remove(child);
 const solid=(c,px,pz,w,d,h=3.10,y=h/2)=>{box(root,c,px,y,pz,w,h,d);m.solids.push({x:x+px,z:z+pz,w:w/2,d:d/2})};
 const spot=(px,pz,label,run)=>m.spots.push({x:x+px,z:z+pz,label,run});
 const hall=PROJECT.lobbyWall,unitWall=PROJECT.unitWall;
 wornFloor(root,(unitWall+PROJECT.front)/2,PROJECT.front-unitWall);
 // Ground walls, independent from parking and upper facade.
 for(const s of [-1,1])solid(wall,s*7.96,(unitWall+PROJECT.front)/2,.20,PROJECT.front-unitWall);
 for(const s of [-1,1])solid(TAN,s*4.63,PROJECT.front,6.75,.24);box(root,TAN,0,2.77,PROJECT.front,2.5,.66,.24);
 // Mail area is first on the left. Metal mailboxes are fictional props.
 const mail=new T.Group();mail.name='Mail room · worn common area';root.add(mail);box(mail,'#7c817c',-5.9,1.52,8.2,3.2,1.8,.30);
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){const px=-7.23+i*.51,py=.86+j*.41;box(mail,'#9a9d90',px,py,8.39,.46,.35,.09);box(mail,'#686c65',px+.08,py+.04,8.45,.16,.035,.025)}
 m.solids.push({x:x-5.9,z:z+8.2,w:1.6,d:.15});box(mail,base,-6.4,.52,9.22,2.0,.22,.55);m.solids.push({x:x-6.4,z:z+9.22,w:1,d:.275});sign(mail,'MAIL ROOM',-5.9,2.62,8.42,2.3);
 spot(-4.60,9.20,'Check mailbox',()=>G.cityMail?.open?.()||say('Mailbox checked. No new letters.'));
 // Window wall has an actual round cutout, with low wall beneath it.
 const cx=-4.1,cy=1.69,r=.81;solid(wall,-6.455,hall,3.09,.22);solid(wall,-2.245,hall,2.09,.22);solid(wall,4.60,hall,6.80,.22);
 const left=cx-r,right=cx+r;
 const lower=cy-r,upper=cy+r;box(root,wall,cx,lower/2,hall,2*r,lower,.22);box(root,wall,cx,(upper+3.1)/2,hall,2*r,3.1-upper,.22);
 for(let k=0;k<16;k++){const a=lower+2*r*k/16,b0=lower+2*r*(k+1)/16,mid=(a+b0)/2,w=Math.sqrt(Math.max(0,r*r-(mid-cy)**2));for(const side of [-1,1]){const span=r-w;if(span>.005)box(root,wall,cx+side*(w+span/2),mid,hall,span,b0-a+.008,.22)}}
 m.solids.push({x:x+cx,z:z+hall,w:r,d:.11});const ring=new T.Mesh(new T.RingGeometry(r-.045,r+.045,32),new T.MeshStandardMaterial({color:'#a39780',side:T.DoubleSide,roughness:.9}));ring.position.set(cx,cy,hall+.125);root.add(ring);const ring2=ring.clone();ring2.position.z=hall-.125;root.add(ring2);ring.name='Round opening into the public hallway';
 // Bare opening without door leaf. A fluorescent light flickers softly.
 box(root,wall,0,2.82,hall,2.4,.56,.22);for(const s of [-1,1])box(root,base,s*1.21,1.25,hall,.10,2.50,.26);box(root,base,0,2.51,hall,2.56,.10,.29);
 const housing=box(root,'#767a72',0,2.88,hall+.29,1.24,.12,.22),tube=box(root,'#f0e7cb',0,2.81,hall+.29,1.08,.046,.13,true);tube.name='Flickering hallway fluorescent';const light=new T.PointLight('#f1e4bd',13,7,1.6);light.position.set(0,2.74,hall+.35);root.add(light);
 // Family unit door is distinct from the permanently open hallway arch.
 for(const s of [-1,1])solid(wall,s*4.62,unitWall,6.76,.23);box(root,wall,0,2.80,unitWall,2.48,.60,.24);
 const unitHinge=new T.Group();unitHinge.position.set(-1.20,0,unitWall+.06);root.add(unitHinge);box(unitHinge,'#81705d',1.20,1.19,0,2.40,2.38,.11);box(unitHinge,'#b0a189',2.19,1.04,.10,.11,.11,.08);sign(root,'OUR APARTMENT',0,2.76,unitWall+.15,2.4);
 m.homeUnit={wallZ:z+unitWall,open:false,hold:0,angle:0,hinge:unitHinge,entry:{x,z:z+unitWall+.85},inside:{x,z:z+unitWall-.90},openDoor(actor=G.hero){const q=actor?.g||actor;if(!q?.position||Math.hypot(q.position.x-x,q.position.z-(z+unitWall))>3.1)return false;this.open=true;this.hold=3.5;G.poseH7?.(q,'push-right',.75,.30);return true},blocks(px,pz,r){return !this.open&&Math.abs(px-x)<1.20+r&&Math.abs(pz-this.wallZ)<.13+r}};
 spot(0,unitWall+.85,'Open apartment door',()=>m.homeUnit.openDoor());spot(0,unitWall-.85,'Open apartment door',()=>m.homeUnit.openDoor());
 box(root,'#bcb8ac',0,3.145,0,16.1,.13,PROJECT.depth+.15);
 const hinge=new T.Group();hinge.position.set(-1.25,0,PROJECT.front+.07);root.add(hinge);box(hinge,'#5f6d6b',1.25,1.18,0,2.50,2.36,.12);box(hinge,'#c5b4a0',2.24,1.08,.11,.10,.10,.08);m.hinge=hinge;
 for(const s of [-1,1]){box(root,'#7f786a',s*7.80,.18,(unitWall+PROJECT.front)/2,.08,.16,PROJECT.front-unitWall);for(let i=0;i<3;i++)box(root,'#a39b8d',s*7.84,.70+i*.65,6.9+i*.29,.026,.17,.83)}
 const lobbyLight=new T.PointLight('#f3e3c0',24,13,1.7);lobbyLight.position.set(0,2.88,8.25);root.add(lobbyLight);box(root,'#dfd8c5',0,2.98,8.25,2,.07,.30,true);m.elevatorAnchor={x:x+5.7,z:z+9.20};
 e.parts=b.parts;e.height=b.h;e.parent=b.parts[0]?.parent||G.scene;e.upper=createProjectFacade(x,z,true);e.ready=true;e.place=p;e.building=b;
 m.homeTick=(dt,t)=>{const d=m.homeUnit,h=G.hero.position,near=Math.hypot(h.x-x,h.z-d.wallZ)<1.35;if(d.open){if(near)d.hold=Math.max(.4,d.hold);else d.hold-=dt;if(d.hold<=0)d.open=false}d.angle+=((d.open?1.45:0)-d.angle)*Math.min(1,dt*10);d.hinge.rotation.y=d.angle;
 for(const d of m.familyDoors||[]){const close=Math.hypot(h.x-d.x,h.z-d.z)<1.25;if(!d.open&&close&&(G.keys?.w||G.keys?.s||G.keys?.a||G.keys?.d||Math.hypot(G.joy?.x||0,G.joy?.y||0)>.22))d.openDoor(G.hero);if(d.open){if(close)d.hold=Math.max(.45,d.hold);else d.hold-=dt;if(d.hold<=0)d.open=false}d.angle+=((d.open?1.35:0)-d.angle)*Math.min(1,dt*10);d.hinge.rotation.y=d.angle}
 const flick=(Math.floor(t*9)%23===4||Math.floor(t*9)%23===5);light.intensity=flick?4:13;tube.visible=!flick};
 G.homeApartment={buildingId:b.id,contains(actor=G.hero){const q=actor.position||actor;return !!m.g.parent&&Math.abs(q.x-x)<7.94&&q.z>z-PROJECT.depth/2+.10&&q.z<z+unitWall-.12&&(q.y||0)<1.45},point(a,b0){return{x:x+a,z:z+PROJECT.unitCenter+b0*m.scaleZ}},entry:()=>({...m.homeUnit.entry}),lobby:()=>({x,z:front-1.55}),openUnit:()=>m.homeUnit.openDoor(),parking:parkingBays(x,z),rooms:m.familyRooms,privateDoors:m.familyDoors,room:m};
 return m
}
