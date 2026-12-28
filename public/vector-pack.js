// Model packs (vehicles, turrets) with an on/off switch back to the original hand-made art, plus sentry skins.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map(),get=(k)=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
export const usePack=()=>get('vsModels')!=='art';
const load=u=>{if(!cache.has(u))cache.set(u,loader.loadAsync('./assets/models/'+u+'.glb').then(g=>g.scene).catch(e=>{cache.delete(u);throw e}));return cache.get(u)};
/* hide the hand-made parts of `host` (except what keep() picks) and stand a pack model in their place */
export function dress(host,url,{len,height,max,yaw=0,y=0,tint,keep,hide}={}){if(!usePack())return;load(url).then(src=>{const m=src.clone(true);m.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),inner=new T.Group(),g=new T.Group();m.position.x-=c.x;m.position.y-=b.min.y;m.position.z-=c.z;inner.add(m);g.add(inner);
 inner.scale.setScalar(len?len/Math.max(s.x,s.z):Math.min(height/Math.max(.001,s.y),max?max/Math.max(s.x,s.z):1e9));if(len&&s.x>s.z)inner.rotation.y=Math.PI/2;g.rotation.y=yaw;g.position.y=y;
 g.traverse(o=>{if(!o.isMesh)return;const mats=[].concat(o.material).map(mat=>{const n=mat.clone();n.side=T.DoubleSide;if(n.metalness>.3)n.metalness=.3;if(tint){n.map=null;n.color=new T.Color(tint);n.emissive=new T.Color(0);n.metalness=.55;n.roughness=.4}return n});o.material=Array.isArray(o.material)?mats:mats[0]});
 for(const child of host.children)if(child!==hide&&!keep?.(child))child.visible=false;if(hide)hide.visible=false;host.add(g)}).catch(()=>{})}
export const SENTRIES=[['gun-cannon','Gun Cannon',1,0],['gatelng-gun','Gatling',3,600],['rail-gun','Rail Gun',5,900],['missile','Missile',8,1400],['plasma','Plasma',11,1800],['flamethrower','Flamethrower',14,2200],['lighting','Lightning',17,2600],['emp','EMP',20,3000],['shield','Shield',24,3500],['hive','Hive',30,5000]];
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
 for(const[id,name,level,cost]of SENTRIES){const l={key:'sentry:'+id,level,cost},open=isOpen(l),on=sentrySkin()===id;b(on?`✓ ${name}`:open?name:`🔒 ${name} · Lv ${level} or $${cost}`,()=>{if(!buy(l)){h('Not enough cash yet.');return}set('vsSentry',id);panel()},on)}
 document.body.append(o)}
export function bind(c,s){career=c;save=s;window.VSPack={lockFor,isOpen,buy,panel};const lobby=document.getElementById('lobby');if(!lobby||document.getElementById('vsPackOpen'))return;const e=document.createElement('button');e.type='button';e.id='vsPackOpen';e.textContent='🛠 SENTRY · MODELS';e.style.cssText='position:absolute;left:40%;top:44px;z-index:25;padding:8px 14px;border-radius:18px;border:2px solid #ffd34d;background:#16252fee;color:#fff;font:800 12px system-ui';e.onclick=panel;lobby.append(e)}
