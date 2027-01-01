// Model packs (vehicles, turrets) with an on/off switch back to the original hand-made art, plus sentry skins.
import * as T from './vendor/three.module.js';
import {loadWeaponAsset} from './vector-glb-weapons.js?v=326';
import {buildWeapon} from './vector-guns.js?v=326';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map(),get=(k)=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
export const usePack=()=>get('vsModels')!=='art';
const load=u=>{if(!cache.has(u))cache.set(u,loader.loadAsync('./assets/models/'+u+'.glb').then(g=>g.scene).catch(e=>{cache.delete(u);throw e}));return cache.get(u)};
/* hide the hand-made parts of `host` (except what keep() picks) and stand a pack model in their place */
export function dress(host,url,{len,height,max,yaw=0,y=0,tint,keep,hide}={}){if(!usePack())return;load(url).then(src=>{const m=src.clone(true);m.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),inner=new T.Group(),g=new T.Group();let muzzlePoint=null;m.traverse(o=>{if(muzzlePoint||!o.isMesh||!/(muzzle|barrel|cannon|launcher|nozzle|weapon.?tube)/i.test(o.name))return;const mb=new T.Box3().setFromObject(o),mc=mb.getCenter(new T.Vector3());muzzlePoint=new T.Vector3(s.x>s.z?mb.max.x:mc.x,mc.y,s.x>s.z?mc.z:mb.min.z)});if(muzzlePoint){muzzlePoint.x-=c.x;muzzlePoint.y-=b.min.y;muzzlePoint.z-=c.z}m.position.x-=c.x;m.position.y-=b.min.y;m.position.z-=c.z;inner.add(m);g.add(inner);
 inner.scale.setScalar(len?len/Math.max(s.x,s.z):Math.min(height/Math.max(.001,s.y),max?max/Math.max(s.x,s.z):1e9));if(len&&s.x>s.z)inner.rotation.y=Math.PI/2;g.rotation.y=yaw;g.position.y=y;
 const muzzle=new T.Object3D();muzzle.name='packMuzzleAnchor';muzzle.position.copy(muzzlePoint||new T.Vector3(s.x>s.z?s.x*.5:0,s.y*.56,s.x>s.z?0:-s.z*.5));inner.add(muzzle);host.userData.packMuzzleAnchor=muzzle;host.userData.packModelGroup=g;
 g.traverse(o=>{if(!o.isMesh)return;const mats=[].concat(o.material).map(mat=>{const n=mat.clone();n.side=T.DoubleSide;if(n.metalness>.3)n.metalness=.3;if(tint){n.map=null;n.color=new T.Color(tint);n.emissive=new T.Color(0);n.metalness=.55;n.roughness=.4}return n});o.material=Array.isArray(o.material)?mats:mats[0]});
 for(const child of host.children)if(child!==hide&&!keep?.(child))child.visible=false;if(hide)hide.visible=false;host.add(g)}).catch(()=>{})}
export const SENTRIES=[['gun-cannon','Gun Cannon',1,0],['gatelng-gun','Gatling',3,600],['rail-gun','Rail Gun',5,900],['missile','Missile',8,1400],['plasma','Plasma',11,1800],['flamethrower','Flamethrower',14,2200],['lighting','Lightning',17,2600],['emp','EMP',20,3000],['shield','Shield',24,3500],['hive','Hive',30,5000]];
export const SENTRY_STATS={
 'gun-cannon':{damage:15,rate:.22,range:64,hp:300,ammo:180,role:'Balanced cannon'},
 'gatelng-gun':{damage:7,rate:.075,range:50,hp:280,ammo:480,role:'Rapid-fire Gatling'},
 'rail-gun':{damage:86,rate:1.15,range:90,hp:250,ammo:38,pierce:2,role:'Long-range piercing rail'},
 missile:{damage:48,rate:1.15,range:70,hp:360,ammo:34,splash:5,role:'Explosive area damage'},
 plasma:{damage:24,rate:.32,range:58,hp:320,ammo:150,splash:2.4,role:'Plasma burst'},
 flamethrower:{damage:6,rate:.075,range:14,hp:420,ammo:520,burn:2.4,splash:2.2,role:'Close-range burn'},
 lighting:{damage:19,rate:.48,range:46,hp:310,ammo:125,chain:3,role:'Chain lightning'},
 emp:{damage:10,rate:.58,range:42,hp:340,ammo:105,splash:3.2,stun:1.8,role:'EMP disruption'},
 shield:{damage:9,rate:.34,range:40,hp:680,ammo:160,armor:5,role:'Armored support platform'},
 hive:{damage:12,rate:.27,range:62,hp:440,ammo:300,chain:5,role:'Multi-target drone hive'}
};
export const sentrySkin=()=>SENTRIES.some(s=>s[0]===get('vsSentry'))?get('vsSentry'):'gun-cannon';
/* weapon designs: the first in each class opens with the class, later ones need more levels or cash */
const CLASS_LV=[1,1,6,8,1,3];
export const lockFor=(cls,index,id)=>({key:'gun:'+cls+':'+id,level:CLASS_LV[cls]+index*3,cost:index||CLASS_LV[cls]>1?300+index*400+CLASS_LV[cls]*50:0});
let career=null,save=()=>{};
export const isOpen=l=>!career||(career.level||1)>=l.level||!!career.unlocked?.[l.key];
export function buy(l){if(isOpen(l))return true;if((career.cash||0)<l.cost)return false;career.cash-=l.cost;(career.unlocked??={})[l.key]=true;save();return true}
function panel(){document.getElementById('vsPack')?.remove();const o=document.createElement('div');o.id='vsPack';o.style.cssText='position:fixed;inset:0;z-index:110;background:#05090dee;color:#fff;overflow:auto;padding:12px;font:700 13px system-ui';
 const b=(t,f,on)=>{const e=document.createElement('button');e.type='button';e.textContent=t;e.style.cssText=`margin:4px;padding:12px;border-radius:8px;border:2px solid ${on?'#ffd34d':'#56707f'};background:#16252f;color:#fff;font:700 13px system-ui;min-width:150px`;e.onclick=f;o.append(e);return e},h=t=>{const e=document.createElement('p');e.textContent=t;o.append(e)};
 b('✕ CLOSE',()=>o.remove());b(usePack()?'3D MODEL PACKS: ON':'3D MODEL PACKS: OFF (original art)',()=>{set('vsModels',usePack()?'art':'pack');location.reload()},usePack());
 h(`SENTRY GUN · Level ${career?.level||1} · $${career?.cash||0}`);
 for(const[id,name,level,cost]of SENTRIES){const l={key:'sentry:'+id,level,cost},open=isOpen(l),on=sentrySkin()===id;b(on?`✓ ${name}`:open?name:`🔒 ${name} · Lv ${level} or $${cost}`,()=>{if(!buy(l)){h('Not enough cash yet.');return}set('vsSentry',id);panel()},on);if(usePack()){const tile=o.lastChild,i=new Image();i.style.cssText='display:block;width:140px;height:70px;pointer-events:none';tile.prepend(i);sentryPicture(id).then(u=>i.src=u).catch(()=>{})}}
 document.body.append(o)}
export function bind(c,s){career=c;save=s;window.VSPack={lockFor,isOpen,buy,panel,SENTRIES,SENTRY_STATS,sentrySkin,sentryPicture,selectSentry(id){const row=SENTRIES.find(x=>x[0]===id);if(!row)return false;if(!buy({key:'sentry:'+id,level:row[2],cost:row[3]}))return false;set('vsSentry',id);return true}}}

/* menu pictures taken from the real pack models */
let shot=null;const pics=new Map();
function projectedPicture(obj){obj.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),span=Math.max(size.x,size.y,size.z,.01),scale=118/span,canvas=document.createElement('canvas');canvas.width=320;canvas.height=160;const ctx=canvas.getContext('2d'),faces=[];obj.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry?.attributes?.position)return;const pos=mesh.geometry.attributes.position,index=mesh.geometry.index,triangles=Math.floor((index?index.count:pos.count)/3),step=Math.max(1,Math.ceil(triangles/1500)),mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material,color=mat?.color?.getStyle?.()||'#77858a';for(let t=0;t<triangles;t+=step){const pts=[];for(let k=0;k<3;k++){const n=index?index.getX(t*3+k):t*3+k,v=new T.Vector3().fromBufferAttribute(pos,n).applyMatrix4(mesh.matrixWorld);pts.push({x:160+(v.z-v.x)*scale*.58,y:116-(v.y-center.y)*scale-((v.x-center.x)+(v.z-center.z))*scale*.22,z:v.x+v.z})}faces.push({pts,color,depth:pts.reduce((a,p)=>a+p.z,0)/3})}});faces.sort((a,b)=>a.depth-b.depth);for(const face of faces){ctx.beginPath();ctx.moveTo(face.pts[0].x,face.pts[0].y);ctx.lineTo(face.pts[1].x,face.pts[1].y);ctx.lineTo(face.pts[2].x,face.pts[2].y);ctx.closePath();ctx.fillStyle=face.color;ctx.fill();ctx.strokeStyle='#10182055';ctx.lineWidth=.45;ctx.stroke()}return canvas.toDataURL('image/png')}
function proceduralGun(cls,variant){return fetch('./vector-models/lmg.json?v=2').then(r=>{if(!r.ok)throw Error('LMG model data unavailable');return r.json()}).then(base=>{const model=buildWeapon(base,cls,variant),root=new T.Group();for(const[n,x,y,z,w,h,d,color]of model.parts){const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,metalness:/barrel|receiver|muzzle|guard|shroud|sight|carry/.test(n)?.62:.22,roughness:.56}));part.position.set(x,y,z);part.name=n;root.add(part)}return root})}
function picture(key,make){if(!pics.has(key))pics.set(key,Promise.resolve().then(make).then(obj=>{try{if(!shot){const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(320,160);shot={r,scene:new T.Scene(),cam:new T.OrthographicCamera(-1,1,.5,-.5,.01,100)};shot.scene.add(new T.HemisphereLight('#ffffff','#445566',2.6));const l=new T.DirectionalLight('#ffffff',2.4);l.position.set(3,4,2);shot.scene.add(l)}const{r,scene,cam}=shot;scene.add(obj);obj.updateMatrixWorld(true);const b=new T.Box3().setFromObject(obj),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),half=Math.max(Math.max(s.x,s.z)/2,s.y)*1.08;cam.left=-half;cam.right=half;cam.top=half/2;cam.bottom=-half/2;cam.updateProjectionMatrix();cam.position.copy(c).add(s.z>s.x?new T.Vector3(10,1.5,0):new T.Vector3(0,1.5,10));cam.lookAt(c);r.render(scene,cam);scene.remove(obj);return r.domElement.toDataURL()}catch(e){return projectedPicture(obj)}}).catch(e=>{pics.delete(key);throw e}));return pics.get(key)}
export const gunPicture=(cls,variant)=>picture('g'+cls+':'+variant,()=>cls===2?proceduralGun(cls,variant):loadWeaponAsset(cls,variant));
export const sentryPicture=id=>picture('s'+id,()=>load('turrets/'+id).then(src=>{const m=src.clone(true);m.traverse(o=>{if(o.isMesh)o.material=new T.MeshStandardMaterial({color:'#2a2e35',metalness:.5,roughness:.4})});return m}));
function fill(){for(const img of document.querySelectorAll('img[data-gun]:not([data-done])')){const[c,v]=img.dataset.gun.split(':'),cls=+c;if(!usePack()&&cls!==2)continue;img.dataset.done=1;gunPicture(cls,v).then(u=>img.src=u).catch(()=>{})}}
new MutationObserver(fill).observe(document.body,{childList:true,subtree:true});fill();
