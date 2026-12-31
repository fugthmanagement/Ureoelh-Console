// Animal art uses real bundled GLBs and their actual named clips. Static dog
// meshes gain an inexpensive visual gait in the GPU; a jointed primitive rig
// is the offline/loading fallback. No physics or injury anatomy in this art.
import * as T from './vendor/three.module.js';
import {clone} from './vendor/SkeletonUtils.js';
import * as MK from './model-kit.js?v=4';
const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,8,5),mats=new Map(),temp=new T.Vector3();
function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.9}));return mats.get(c)}
const mesh=(parent,geo,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m};
function lizardArt(def){
 const group=new T.Group(),s=def.size,legs=[],wings=[],tail=new T.Group();
 mesh(group,sphere,def.color,0,s*.11,0,s*.105,s*.08,s*.21);
 mesh(group,sphere,'#b09a69',0,s*.13,s*.2,s*.08,s*.07,s*.13);
 for(const sign of [-1,1])mesh(group,sphere,'#101510',sign*s*.054,s*.17,s*.24,s*.018,s*.018,s*.018);
 const shade='#776749';for(let i=0;i<4;i++){const sign=i%2?1:-1,leg=new T.Group();leg.position.set(sign*s*.070,s*.09,(i<2?1:-1)*s*.11);group.add(leg);mesh(leg,box,shade,sign*s*.08,-s*.015,0,s*.17,s*.026,s*.035);mesh(leg,box,shade,sign*s*.155,-s*.038,s*.035,s*.035,s*.025,s*.1);legs.push(leg)}
 tail.position.set(0,s*.08,-s*.15);group.add(tail);mesh(tail,sphere,def.color,0,0,-s*.18,s*.05,s*.05,s*.21);
 return {group,legs,wings,tail}
}
function fallback(def){
 if(def.model==='procedural/lizard')return lizardArt(def);

 const group=new T.Group(),size=def.size||.5,height=def.axis==='height'?size:size*(def.water?.32:def.model?.endsWith('/snake')?.15:.52),length=def.axis==='height'?size*1.25:size,legs=[],wings=[];
 mesh(group,sphere,def.color,0,height*.53,0,Math.max(.018,length*.18),height*.31,length*.47);
 mesh(group,sphere,def.color,0,height*.73,length*.36,length*.16,height*.22,length*.16);
 if(!def.water&&!def.flight&&!def.model?.endsWith('/snake')&&!def.model?.endsWith('/worm'))for(let i=0;i<4;i++){const leg=new T.Group();leg.position.set((i%2?1:-1)*length*.12,height*.43,(i<2?1:-1)*length*.26);group.add(leg);mesh(leg,box,def.color,0,-height*.20,0,length*.075,height*.42,length*.08);legs.push(leg)}
 if(def.flight)for(const sign of [-1,1]){const w=new T.Group();w.position.set(sign*length*.12,height*.65,0);group.add(w);mesh(w,sphere,'#d5e3ec',sign*length*.20,0,0,length*.26,height*.06,length*.18);wings.push(w)}
 const tail=new T.Group();tail.position.set(0,height*.53,-length*.34);group.add(tail);mesh(tail,box,def.color,0,0,-length*.17,length*.05,height*.07,length*.33);return{group,legs,tail,wings};
}
function staticDogGait(root,uniforms){
 // The verified guardian mesh is ground-aligned in local units. Alternate
 // visual lower-body zones with a soft blend so the whole mesh doesn't slide.
 for(const node of root.children)node.traverse(o=>{if(!o.isMesh)return;const materials=Array.isArray(o.material)?o.material:[o.material],copies=materials.map(old=>{const m=old.clone();m.onBeforeCompile=shader=>{shader.uniforms.cityAnimalPhase=uniforms.phase;shader.uniforms.cityAnimalMove=uniforms.move;shader.vertexShader='uniform float cityAnimalPhase; uniform float cityAnimalMove;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float legZone=1.0-smoothstep(0.19,0.48,position.y);
 float offset=(position.x<0.0?3.14159:0.0)+(position.z<0.03?3.14159:0.0);
 float swing=sin(cityAnimalPhase+offset)*cityAnimalMove;
 transformed.z+=swing*0.13*legZone;
 transformed.y+=max(0.0,cos(cityAnimalPhase+offset))*0.065*legZone*cityAnimalMove;
 transformed.y+=sin(cityAnimalPhase*2.0)*0.014*cityAnimalMove*(1.0-legZone);
 `)};m.customProgramCacheKey=()=> 'city-guardian-gait-v1';return m});o.material=Array.isArray(o.material)?copies:copies[0]})
}
function staticBodyGait(root,uniforms,size){
 const axis=size.z>=size.x?'z':'x',other=axis==='z'?'x':'z',span=Math.max(.001,size[axis]);
 root.traverse(o=>{if(!o.isMesh)return;const list=Array.isArray(o.material)?o.material:[o.material],copies=list.map(old=>{const m=old.clone();m.onBeforeCompile=shader=>{shader.uniforms.cityAnimalPhase=uniforms.phase;shader.uniforms.cityAnimalMove=uniforms.move;shader.vertexShader='uniform float cityAnimalPhase; uniform float cityAnimalMove;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n transformed.${other}+=sin(cityAnimalPhase+position.${axis}*${(8/span).toFixed(5)})*${(span*.055).toFixed(6)}*cityAnimalMove;`)};m.customProgramCacheKey=()=> 'city-small-animal-gait-'+axis+'-'+span.toFixed(4);return m});o.material=Array.isArray(o.material)?copies:copies[0]})
}
const normalized=n=>String(n||'').split('|').at(-1).split('_').at(-1).toLowerCase();
export function mountAnimalArt(g,def){
 const f=fallback(def);g.add(f.group);const uniforms={phase:{value:0},move:{value:0}};let actual=null,mixer=null,clips={},playing=null,lastClip='',show=true,phase=0,speed=0,bones=[],dogStatic=false,bodyStatic=false,disposed=false;
 let prev={x:g.position.x,z:g.position.z};const skin={id:def.model,wrap:f.group,dispose(){disposed=true;mixer?.stopAllAction();if(actual&&(dogStatic||bodyStatic))actual.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.customProgramCacheKey?.().startsWith('city-'))m.dispose()});actual?.removeFromParent();f.group.removeFromParent()},visible(on){show=!!on;if(actual)actual.visible=show;f.group.visible=!actual||!show},get gait(){return {phase,speed,animated:!!mixer||dogStatic||bodyStatic,loaded:!!actual}},update(dt){
  dt=Math.max(0,Math.min(.15,dt));const d=Math.hypot(g.position.x-prev.x,g.position.z-prev.z);prev={x:g.position.x,z:g.position.z};speed+=(Math.min(6,d<4?d/Math.max(.01,dt):0)-speed)*Math.min(1,dt*12);phase+=dt*(3+speed*4.6);
  const moving=Math.min(1,speed/.45);uniforms.phase.value=phase;uniforms.move.value=moving;
  f.group.position.y=Math.sin(phase*2)*.018*(def.size||.5)*moving;for(let i=0;i<f.legs.length;i++)f.legs[i].rotation.x=Math.sin(phase+(i%2===0?0:Math.PI)+(i<2?0:Math.PI))*.58*moving;f.tail.rotation.y=Math.sin(phase)*.18*(.2+moving);for(let i=0;i<f.wings.length;i++)f.wings[i].rotation.z=Math.sin(phase*4)*.52*(i?1:-1);
  if(actual){actual.visible=show&&MK.on();f.group.visible=!actual.visible;
   if(dogStatic)actual.position.y=Math.sin(phase*2)*.011*moving;
   if(mixer){const requested=String(g.userData.anim||'').toLowerCase(),moveClip=def.water?(speed>.9?'fast':'normal'):def.flight?'flying':speed>2.3?'run':speed>.07?'walk':'idle';
    const name=clips[requested]?requested:clips[moveClip]?moveClip:def.flight&&clips.flying?'flying':speed>.07&&def.model.endsWith('/frog')&&clips.jump?'jump':'idle',next=clips[name];
    if(next&&name!==lastClip){const a=mixer.clipAction(next).reset();a.play();if(playing)playing.crossFadeTo(a,.16,false);playing=a;lastClip=name}
    mixer.update(dt);
    if(!clips.walk&&!clips.run&&moving>0)for(const [i,b] of bones.entries())b.node.rotation.x=b.base+Math.sin(phase+(i===0||i===3?0:Math.PI))*.26*moving;
   }
   if(!mixer&&!dogStatic){actual.rotation.y=Math.sin(phase)*.10*moving;actual.position.y=Math.sin(phase*2)*.012*def.size*moving}
  }
 }};g.userData.skin=skin;
 if(def.model.startsWith('procedural/'))return skin;
 MK.load(def.model).then(asset=>{if(!asset||!g.parent||disposed)return;const root=clone(asset.scene);root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=def.size/Math.max(.0001,def.axis==='height'?size.y:Math.max(size.x,size.z));
  const hold=new T.Group(),wrap=new T.Group();root.position.set(-center.x,-bounds.min.y,-center.z);hold.add(root);wrap.add(hold);wrap.scale.setScalar(scale);g.add(wrap);actual=wrap;skin.wrap=wrap;root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true}if(o.isBone&&/^(FrontLeg|BackLeg)\./.test(o.name))bones.push({node:o,base:o.rotation.x})});
  if(asset.animations?.length){mixer=new T.AnimationMixer(root);for(const a of asset.animations){const k=normalized(a.name);if(!clips[k])clips[k]=a}}
  else if(def.model.includes('guardian-dog')){dogStatic=true;staticDogGait(root,uniforms)}else{bodyStatic=true;staticBodyGait(root,uniforms,size)}
  skin.visible(show)
 }).catch(()=>{});return skin;
}
