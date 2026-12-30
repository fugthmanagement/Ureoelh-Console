// Shared low-poly carried rain gear. No per-frame geometry/material allocation.
import * as T from './vendor/three.module.js';
const shaftGeo=new T.CylinderGeometry(.023,.023,1,6),clothGeo=new T.ConeGeometry(1,1,10),handleGeo=new T.TorusGeometry(.065,.021,4,8,Math.PI),metal=new T.MeshStandardMaterial({color:'#676b72',roughness:.6}),handleMat=new T.MeshStandardMaterial({color:'#252b34',roughness:.9}),matCache=new Map(),p=new T.Vector3();
const clothMat=c=>{if(!matCache.has(c))matCache.set(c,new T.MeshStandardMaterial({color:c,roughness:.84,side:T.DoubleSide}));return matCache.get(c)};
export const approachOpen=(current,want,dt)=>Math.max(0,Math.min(1,current+(want?1:-1)*Math.max(0,dt)/(want?.38:.28)));
export function createUmbrella(color='#45e6ff'){
 const g=new T.Group(),shaft=new T.Mesh(shaftGeo,metal),cloth=new T.Mesh(clothGeo,clothMat(color)),handle=new T.Mesh(handleGeo,handleMat);
 g.name='Carried rain umbrella';shaft.name='Umbrella shaft';cloth.name='Folding canopy';handle.name='Umbrella handle';handle.rotation.z=Math.PI;handle.position.y=-.065;g.add(shaft,cloth,handle);g.userData.umbrella={shaft,cloth,handle,progress:0,color};g.visible=false;
 sampleUmbrella(g,0,color);return g;
}
export function sampleUmbrella(g,progress,color){
 const d=g.userData.umbrella;if(!d)return;const x=Math.max(0,Math.min(1,progress)),u=x*x*(3-2*x),length=.73+.42*u,height=.53-.25*u,radius=.075+.70*u;
 d.progress=x;if(color&&color!==d.color){d.color=color;d.cloth.material=clothMat(color)}
 d.shaft.scale.y=length;d.shaft.position.y=length*.5;d.cloth.position.y=length-height*.38;d.cloth.scale.set(radius,height,radius);g.rotation.set(0,0,Math.PI*(1-u));
 g.userData.umbrellaOpen=x>.99;g.userData.umbrellaFolded=x<.01;
}
export function carryUmbrella(g,actor,{owned=false,open=false,blocked=false,stow=false,dt=.016,color}={}){
 if(!g?.userData.umbrella)return;const d=g.userData.umbrella;
 if(!owned||blocked){g.visible=false;sampleUmbrella(g,0,color);return}
 const progress=approachOpen(d.progress,open&&!stow,dt);sampleUmbrella(g,progress,color);g.visible=true;
 const a=actor.h7?.arms?.[1],grip=a?.grip;
 if(stow){g.visible=progress<.08;g.position.set(.37,1.13,-.15);g.rotation.set(-.2,0,Math.PI+.23);return}
 if(a&&progress>.001){
  // Blend the walking pose into a lifted grip, rather than overriding seat,
  // combat or fixture animation. The prop always stays on that actual grip.
  const k=progress*progress*(3-2*progress);a.g.rotation.x+=(-1.20-a.g.rotation.x)*k;a.elbow.rotation.x+=(-.80-a.elbow.rotation.x)*k;a.wrist.rotation.x+=(-.10-a.wrist.rotation.x)*k;
 }
 if(grip){grip.getWorldPosition(p);actor.worldToLocal(p);g.position.copy(p)}
 else g.position.set(.37,.95+.52*progress,.12+.28*progress);
}
