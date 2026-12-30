// Single on-demand render of the real styled H7 art, sharing its geometry and
// materials. No second WebGL context or continuous scene, no avatar reparenting.
import * as T from './vendor/three.module.js';
const W=300,H=420;
const own=(o,top=false)=>{
 if(!top&&(!o.visible||o.layers.mask===2))return null;
 let n;
 if(o.isMesh){n=new T.Mesh(o.geometry,o.material);if(o.morphTargetInfluences&&n.morphTargetInfluences)n.morphTargetInfluences.splice(0,n.morphTargetInfluences.length,...o.morphTargetInfluences);n.castShadow=false;n.receiveShadow=false}
 else if(o.isGroup||o.isObject3D&&!o.isSprite&&!o.isLight&&!o.isCamera)n=new T.Group();else return null;
 if(!top){n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale)}else n.scale.copy(o.scale);
 for(const c of o.children){const child=own(c);if(child)n.add(child)}return n;
};
export function installFittingPreview(G){
 const scene=new T.Scene();scene.background=new T.Color('#263343');const hemi=new T.HemisphereLight('#fff7e8','#728096',2.2),key=new T.DirectionalLight('#fff1da',2.1),fill=new T.DirectionalLight('#afcfff',.9);key.position.set(-2.2,4,4);fill.position.set(2.4,2.8,-1.8);scene.add(hemi,key,fill);
 const ground=new T.Mesh(new T.CircleGeometry(2,24),new T.MeshStandardMaterial({color:'#334454',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.035;scene.add(ground);
 const camera=new T.PerspectiveCamera(33,W/H,.05,20),pixels=new Uint8Array(W*H*4);let target=null;
 function render(canvas,angle=0){
  const renderer=G.renderer,art=own(G.hero,true);if(!renderer||!art)return false;
  if(!target){target=new T.WebGLRenderTarget(W,H,{depthBuffer:true,stencilBuffer:false});target.texture.colorSpace=T.SRGBColorSpace}
  scene.add(art);camera.position.set(Math.sin(angle)*4.3,1.43,Math.cos(angle)*4.3);camera.lookAt(0,1.12,0);
  const saved=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),test=renderer.getScissorTest(),xr=renderer.xr.enabled,shadows=renderer.shadowMap.enabled,auto=renderer.shadowMap.autoUpdate;
  try{
   renderer.xr.enabled=false;renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.setViewport(0,0,W,H);renderer.setScissorTest(false);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,W,H,pixels);
   const ctx=canvas.getContext('2d'),im=ctx.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(pixels.subarray((H-y-1)*W*4,(H-y)*W*4),y*W*4);ctx.putImageData(im,0,0);return true;
  }catch(e){console.warn('Fitting view unavailable',e.message);return false}
  finally{renderer.setRenderTarget(saved,face,level);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(test);renderer.xr.enabled=xr;renderer.shadowMap.enabled=shadows;renderer.shadowMap.autoUpdate=auto;scene.remove(art)}
 }
 function attach(panel,description){
  if(!panel||panel.hidden)return false;const box=document.createElement('div'),canvas=document.createElement('canvas'),buttons=document.createElement('div'),label=document.createElement('small');box.className='city-outfit-preview';box.style.cssText='display:grid;grid-template-columns:minmax(118px,1fr) minmax(100px,.9fr);gap:10px;align-items:center;background:#162330;border:1px solid #54677c;border-radius:10px;padding:8px;';canvas.width=W;canvas.height=H;canvas.style.cssText='width:100%;max-height:230px;object-fit:contain;border-radius:7px;';canvas.setAttribute('aria-label','Actual outfit preview');buttons.style.cssText='display:grid;gap:5px';label.style.cssText='font:700 11px system-ui;color:#afbfce';label.textContent=description||'Actual character. No purchase yet.';buttons.append(label);
  for(const [name,angle] of [['Front',0],['Side',Math.PI/2],['Back',Math.PI]]){const b=document.createElement('button');b.type='button';b.textContent=name+' view';b.onclick=()=>{if(render(canvas,angle)){canvas.dataset.angle=name.toLowerCase();for(const x of buttons.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b))}};buttons.append(b)}
  box.append(canvas,buttons);panel.insertBefore(box,[...panel.children].find(c=>c.tagName==='BUTTON')||null);if(render(canvas)){canvas.dataset.angle='front';buttons.querySelector('button').setAttribute('aria-pressed','true')}else{canvas.hidden=true;label.textContent='Preview is applied to your real character. Inspect it in a mirror.'}return true
 }
 return {attach,render}
}
