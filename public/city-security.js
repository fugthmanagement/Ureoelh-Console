// Local decorative game-world street cameras. Existing law/witness and traffic
// camera systems are not modified: these props provide no evidence or actor tracking.
import * as T from './vendor/three.module.js';
import {G} from './city3d.js?v=318';
import {DISTRICT_CENTERS} from './city-population.js?v=318';
import {PROP_CAP,cameraArtTier,nearestDistrict,localCameraArt} from './city-security-core.js?v=318';
const unit=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,8);
const make=(geometry,color,name)=>{const m=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,roughness:.6}),PROP_CAP);m.name='Street security art '+name;m.count=0;m.visible=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);G.scene.add(m);return m};
const pole=make(cylinder,'#626e77','mount'),arm=make(unit,'#9cabb5','bracket'),body=make(unit,'#e1e6e8','housing'),lens=make(unit,'#273b47','front'),all=[pole,arm,body,lens],dummy=new T.Object3D();
const districtAt=(x,z)=>G.worldDistrictAt?.(x,z)?.name||nearestDistrict(x,z,DISTRICT_CENTERS);
let time=0,last=null,n=0,owner=null,district='Downtown';
function stamp(mesh,id,x,y,z,sx,sy,sz,yaw=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();mesh.setMatrixAt(id,dummy.matrix)}
function refresh(){
 const h=(G.car?.g||G.ride?.g||G.hero).position;last={x:h.x,z:h.z};district=districtAt(h.x,h.z);
 const inside=G.interiorContext?.(h);const props=inside&&!inside.roof?[]:localCameraArt(h,districtAt,(x,z)=>G.isOutside(x,z)&&!G.isWater(x,z)&&!G.blocked(x,z,.28,0),G.renderBudget?.ratio<.7?12:PROP_CAP);
 n=props.length;
 props.forEach((p,i)=>{const yaw=p.variant*Math.PI*2,cx=Math.sin(yaw),cz=Math.cos(yaw),e=.36;
  stamp(pole,i,p.x,1.88,p.z,.075,3.76,.075);
  stamp(arm,i,p.x+cx*.21,3.70,p.z+cz*.21,.12,.12,.55,yaw);
  stamp(body,i,p.x+cx*e,3.80,p.z+cz*e,.30,.28,.57,yaw);
  stamp(lens,i,p.x+cx*(e+.28),3.80,p.z+cz*(e+.28),.22,.18,.075,yaw);
 });
 for(const m of all){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(n)m.computeBoundingSphere()}
}
G.securityArt={refresh,stats:()=>({district,tier:cameraArtTier(district),visibleProps:n,maxProps:PROP_CAP,evidence:false})};
G.hooks.push(dt=>{const h=(G.car?.g||G.ride?.g||G.hero).position;if(owner!==G.s){owner=G.s;last=null;time=0}
 const inside=G.interiorContext?.(h);if(inside&&!inside.roof&&n){for(const m of all)m.visible=false;n=0;last=null}
 if((time-=dt)<=0||!last||Math.hypot(h.x-last.x,h.z-last.z)>20){time=.85;refresh()}
});
