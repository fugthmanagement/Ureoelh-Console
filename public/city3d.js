import {createHeartbeatWatchdog,makeSafeCheckpoint,createRecoveryStore} from './city-watchdog-core.js?v=325';
import {createFrameHealth,orphanedSimulation,createWorldTimers} from './city-frame-health.js?v=325';
import * as T from './vendor/three.module.js';
import {inExpansion,inWorld,heightAt,shoreAt,MAP_BOUNDS} from './city-county-terrain-core.js?v=325';
import {createCountyTerrain} from './city-county-terrain.js?v=325';
import {createCityPanels} from './city-question-ui.js?v=325';
import {chooseShot,transitionShot,segmentClear} from './city-cinematic-core.js?v=325';
import {installVisualBudget,createFrameProfiler} from './city-render-performance.js?v=325';
import {performanceGovernor,shouldShowAvatar} from './city-resilience-core.js?v=325';
import {chunkVisualState,exteriorVisualLimits,facadeVisualTier,headingCos} from './city-lod-core.js?v=325';
import {installDistantHouses} from './city-distant-houses.js?v=325';
import {createCalendar,advanceClock,migrateCalendarState} from './city-calendar.js?v=325';
import {createCitySlots} from './city-save.js?v=325';
import {startScreen} from './game-start.js?v=6';
import {makeH7,walkH7,tickH7,styleH7,poseH7,H7_HAIR_STYLES,h7Stride} from './city-h7.js?v=325';
await window.MaverickLoading?.beforeWorld?.();
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.random()*a.length|0];
const MOBILE_RENDER=matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
const ONLINE_PAGE=new URLSearchParams(location.search).get('online')==='1',KEY=ONLINE_PAGE?'ureoelh-citybreakout3d-online':'ureoelh-citybreakout3d',renderer=new T.WebGLRenderer({antialias:!MOBILE_RENDER,powerPreference:"high-performance"});renderer.debug.checkShaderErrors=new URLSearchParams(location.search).has('shader-debug');renderer.setPixelRatio(Math.min(devicePixelRatio,MOBILE_RENDER?.85:1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.5,900);scene.background=new T.Color('#07101f');scene.fog=new T.Fog('#07101f',75,260);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const hemi=new T.HemisphereLight('#83cfff','#101827',1.45),sun=new T.DirectionalLight('#9bbcff',.72);sun.position.set(60,80,20);scene.add(hemi,sun,sun.target);
// A single shadow-free room fill keeps interiors readable without lighting every prop.
const roomFill=new T.PointLight('#fff0d5',0,11,2);roomFill.name='Interior ambient fill';scene.add(roomFill);
const unit=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,10,8),M=new Map();
const paletteTag=c=>({'#07101f':'night-structure','#182435':'asphalt','#526174':'concrete','#8795a8':'concrete-light','#26384e':'steel-blue','#153a58':'glass-cool','#39e8ff':'neon-cyan','#397bff':'neon-blue','#ff3fae':'neon-magenta','#a56bff':'neon-violet','#ffc66b':'warm-amber','#4dffd2':'neon-mint','#ff5b72':'warning','#246b67':'foliage'}[String(c).toLowerCase()]||'source-color');const mat=(c,glow)=>{const k=c+(glow||'');if(!M.has(k)){const m=glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.8});m.userData={cityPaletteTag:paletteTag(c),citySourceColor:c};M.set(k,m)}return M.get(k)};
const box=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
function sign(text,color,x,y,z,w,ry=0){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#0b0d18';g.fillRect(0,0,512,96);g.font='800 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor=color;g.shadowBlur=18;g.strokeStyle=color;g.lineWidth=5;g.strokeRect(6,6,500,84);g.fillStyle=color;g.fillText(text,256,50);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w*.19),new T.MeshBasicMaterial({map:t,fog:false}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m}
/* ---------- expanded Maverick: original city, north and west boroughs, coastline ---------- */
const STEP=44,HALF=166,NORTH=742,WEST=650,EAST=418,solids=[],CH=44,chunks=new Map();
const WATER_Y=-.72,BEACH_END=252;
// Exterior deep water continues past mapped mainland shores. Legacy rooms east
// of the city keep their own coordinate space; vehicles sink and swimmers float.
const openSea=(x,z)=>Number.isFinite(x+z)&&x<=500&&!inWorld(x,z)&&x>=MAP_BOUNDS.minX-800&&z>=MAP_BOUNDS.minZ-800&&z<=MAP_BOUNDS.maxZ+800;

export const landHeight=(x,z)=>{if(inExpansion(x,z))return heightAt(x,z);if(openSea(x,z))return -8;if(z<=HALF)return 0;const d=z-HALF,near=Math.min(Math.abs(x+396),Math.abs(x-352)),blend=clamp((88-near)/30,0,1),shore=d<23?-d*.025:-.575-(d-23)*.155;return Math.max(-8,(-d*.092)*(1-blend)+shore*blend)};
export const isOutside=(x,z)=>inWorld(x,z);
export const waterDepth=(x,z)=>(isOutside(x,z)||openSea(x,z))?Math.max(0,WATER_Y-landHeight(x,z)):0;
export const isWater=(x,z)=>waterDepth(x,z)>.12;
export const shorePoint=(x,z)=>inExpansion(x,z)||openSea(x,z)?shoreAt(x,z)||{x:clamp(x,-WEST+3,EAST-3),z:clamp(z,-NORTH+3,HALF+3)}:{x:clamp(x,-WEST+3,EAST-3),z:Math.min(z,HALF+3)};
// Procedural material maps are generated once, not a large external texture dependency.
function groundTexture(type){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let seed=333;const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const dark=type==='road';g.fillStyle=dark?'#77787a':type==='water'?'#66848a':'#c9c2a8';g.fillRect(0,0,128,128);
 const im=g.getImageData(0,0,128,128);for(let i=0;i<im.data.length;i+=4){const v=(r()-.5)*(dark?17:23);for(let j=0;j<3;j++)im.data[i+j]+=v}g.putImageData(im,0,0);
 if(type==='water'){g.strokeStyle='#e0f4f6aa';g.lineWidth=1;for(let i=0;i<11;i++){g.beginPath();const x=r()*128,y=r()*128;g.moveTo(x,y);for(let k=0;k<35;k++)g.lineTo(x+k,y+Math.sin(k*.19)*3);g.stroke()}}
 if(type==='road'){g.strokeStyle='#37383b44';for(let i=0;i<8;i++){g.beginPath();const x=r()*128,y=r()*128;g.moveTo(x,y);g.lineTo(x+5+r()*10,y+8);g.lineTo(x+8+r()*14,y+13);g.stroke()}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t}
const ROAD_MAP=groundTexture('road'),SAND_MAP=groundTexture('sand'),WATER_MAP=groundTexture('water');
function surface(name,map,color,w,d,x,z,y,repeat,extras={}){const tex=map.clone();tex.needsUpdate=true;tex.repeat.set(w/repeat,d/repeat);const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({color,map:tex,roughness:.95,...extras}));m.name=name;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);return m}

const chunk=(x,z)=>{const k=Math.round(x/CH)+','+Math.round(z/CH);let c=chunks.get(k);if(!c){c=new T.Group();c.cx=Math.round(x/CH)*CH;c.cz=Math.round(z/CH)*CH;chunks.set(k,c);scene.add(c)}return c};
const width=EAST+WEST,depth=NORTH+HALF,middleX=(EAST-WEST)/2,middleZ=(HALF-NORTH)/2;
const oceanWidth=MAP_BOUNDS.maxX-MAP_BOUNDS.minX+1800,oceanX=(MAP_BOUNDS.minX+MAP_BOUNDS.maxX)/2,oceanDepth=MAP_BOUNDS.maxZ-MAP_BOUNDS.minZ+1800,oceanZ=(MAP_BOUNDS.maxZ+MAP_BOUNDS.minZ)/2;
const seabed=surface('Deep coastal seabed',SAND_MAP,'#6f897e',oceanWidth,oceanDepth,oceanX,oceanZ,-8.04,14);
const sea=surface('Ocean surface',WATER_MAP,'#377f94',oceanWidth,oceanDepth,oceanX,oceanZ,WATER_Y,25,{roughness:.38,metalness:.18,transparent:true,opacity:.78,depthWrite:true,side:T.DoubleSide});
const land=box(scene,'#667479',middleX,-1.3,middleZ,width+16,2,depth);land.position.y=-1.32;
const asphalt=surface('Textured asphalt street network',ROAD_MAP,'#555e67',width+16,depth,middleX,middleZ,0,23);asphalt.receiveShadow=true;
// Sloped sand/seabed: no invisible vertical wall when entering or leaving water.
const coast=new T.PlaneGeometry(width+16,BEACH_END-HALF,Math.ceil(width/8),36);const cp=coast.attributes.position;
for(let i=0;i<cp.count;i++){const x=middleX+cp.getX(i),z=HALF+(BEACH_END-HALF)/2-cp.getY(i);cp.setZ(i,landHeight(x,z))}cp.needsUpdate=true;coast.computeVertexNormals();
const sandMap=SAND_MAP.clone();sandMap.needsUpdate=true;sandMap.repeat.set((width+16)/12,(BEACH_END-HALF)/12);
const shoreMesh=new T.Mesh(coast,new T.MeshStandardMaterial({color:'#f7c17f',map:sandMap,roughness:.9,side:T.DoubleSide}));shoreMesh.name='Continuous sloped sandy coast';shoreMesh.rotation.x=-Math.PI/2;shoreMesh.position.set(middleX,-.014,(BEACH_END+HALF)/2);scene.add(shoreMesh);
const foamGeo=new T.PlaneGeometry(width+16,1.25,Math.ceil(width/4),1),fp=foamGeo.attributes.position;for(let i=0;i<fp.count;i++){const x=middleX+fp.getX(i);let z=HALF;while(z<BEACH_END&&landHeight(x,z)>WATER_Y)z+=.25;fp.setY(i,fp.getY(i)-(z-HALF))}fp.needsUpdate=true;const foam=new T.Mesh(foamGeo,new T.MeshBasicMaterial({color:'#d4f5e9',transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}));foam.rotation.x=-Math.PI/2;foam.position.set(middleX,WATER_Y+.025,HALF);scene.add(foam);

const windows=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,128);for(let y=6;y<120;y+=14)for(let x=6;x<60;x+=14)if(Math.random()<.55){g.fillStyle=pick(['#ffc66b','#ffe2a6','#39e8ff','#a8f4ff']);g.fillRect(x,y,7,8)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
export const buildings=[];const towers=[];function building(x,z,w,d,h){const c=chunk(x,z),color=pick(['#26384e','#344a66','#38516f','#3d5368','#34445e','#493d68','#24506a']),m=new T.Mesh(unit,new T.MeshStandardMaterial({color,emissive:'#ffffff',emissiveMap:windows,emissiveIntensity:.5,roughness:.85}));m.position.set(x,h/2,z);m.scale.set(w,h,d);c.add(m);towers.push(m);const cap=box(c,'#182435',x,h+.3,z,w+.6,.6,d+.6),base=box(c,'#101a2a',x,1.6,z,w+.15,3.2,d+.15);const id='building-'+buildings.length,door={x,z:z+d/2+1.15};buildings.push({parts:[m,cap,base],id,x,z,w,d,h,color,door,kind:h>24?'apartment':w>=12?'store':'house'});solids.push({x:x-w/2+.45,z,w:.45,d:d/2},{x:x+w/2-.45,z,w:.45,d:d/2},{x,z:z-d/2+.45,w:w/2,d:.45},{x:x-w/4-.6,z:z+d/2-.25,w:w/4-.6,d:.25},{x:x+w/4+.6,z:z+d/2-.25,w:w/4-.6,d:.25})}
function wall(c,col,x,z,w,d,h=5){box(c,col,x,h/2,z,w,h,d);solids.push({x,z,w:w/2,d:d/2})}
const roofs=[];
// a shop you can walk into: three walls, a doorway, a counter, and a roof that hides while you are inside
function shop(p,x,z){const c=chunk(x,z),before=new Set(c.children),col=pick(['#26384e','#344a66','#493d68','#24506a']);box(c,'#526174',x,.2,z-4,22,.1,16);wall(c,col,x,z-12,22,.6);wall(c,col,x-11,z-4,.6,16);wall(c,col,x+11,z-4,.6,16);wall(c,col,x-7,z+4,8,.6);wall(c,col,x+7,z+4,8,.6);
 wall(c,'#5b3d2a',x,z-8,9,1.4,1.3);box(c,p.c,x,1.36,z-8,9.2,.1,1.5,1);for(const s of [-8,8])wall(c,'#6b5342',x+s,z-7,2,6,2.2);
 const roof=box(c,'#101a2a',x,5.2,z-4,22.6,.4,16.6);roofs.push({roof,x,z:z-4});p.door={x,z:z+5.5};p.shellParts=c.children.filter(o=>!before.has(o))}
// The flagship uses almost the entire original 32m commercial lot, with
// sidewalk clearance around its physical and visual footprint.
function saeShowroomShell(p,x,z){const c=chunk(x,z),before=new Set(c.children),width=30,depth=26,centerZ=z-1,front=centerZ+depth/2,back=centerZ-depth/2,col='#4d728d';
 box(c,'#b8c9cf',x,.18,centerZ,width,.12,depth);wall(c,col,x,back,width,.35,5.6);wall(c,col,x-width/2,centerZ,.35,depth,5.6);wall(c,col,x+width/2,centerZ,.35,depth,5.6);
 for(const side of [-1,1]){const span=(width-2.8)/2,px=x+side*(1.4+span/2);wall(c,'#395763',px,front,span,.35,5.6);box(c,'#8fb9c7',px,2.5,front+.23,span-.55,3.2,.07);for(let j=0;j<3;j++)box(c,'#e6eff2',px+(j-1)*span/3,2.5,front+.3,.14,3.3,.12)}
 box(c,'#293949',x,4.7,front,width+.15,1.6,.45);box(c,p.c,x,5.5,front+.34,width+.15,.12,.18,1);
 box(c,'#38516c',x,5.75,centerZ,width+.35,.28,depth+.35);p.footprint={x,z:centerZ,width,depth,height:5.9};p.door={x,z:front+1.5};p.shellParts=c.children.filter(o=>!before.has(o));
}
export const PLACES={prison:{x:-88,z:88,name:'COUNTY LOCKUP',c:'#ff6b6b'},phone:{x:-44,z:44,name:'S.A.E. ELECTRONICS',c:'#45e6ff'},clothes:{x:0,z:44,name:'THREADS',c:'#ff5fd2'},store:{x:44,z:0,name:'CORNER STORE',c:'#7dff9b'},dice:{x:-44,z:0,name:'DICE ALLEY',c:'#ffe14d'},cards:{x:0,z:-44,name:'CARD ROOM',c:'#c49bff'},diner:{x:44,z:-44,name:'BURGER STOP',c:'#ffb13d'},court:{x:44,z:44,name:'COMMUNITY COURT',c:'#ff9a4d'},home:{x:88,z:-88,name:'YOUR APARTMENT',c:'#ffffff'},guns:{x:88,z:44,name:'AMMO & SUPPLY',c:'#ff8a3d'},hospital:{x:-44,z:-88,name:'GENERAL HOSPITAL',c:'#ff4d6d'},chop:{x:-88,z:-88,name:'CHOP SHOP',c:'#b6ff4d'}};
const blockKind={};for(const [k,p] of Object.entries(PLACES))blockKind[p.x+','+p.z]=k;
function palm(c,x,z){const g=new T.Group();g.position.set(x,0,z);g.userData.cityProp='city/tree';g.userData.propSize=[3,6,3];c.add(g);box(g,'#7a5a3a',0,3,0,.45,6,.45);for(let i=0;i<6;i++){const l=box(g,'#2f7d3f',Math.cos(i*1.05)*1.3,6,Math.sin(i*1.05)*1.3,2.8,.12,.7);l.rotation.y=-i*1.05;l.rotation.z=-.25}solids.push({x,z,w:.3,d:.3})}
for(let bx=-3;bx<=3;bx++)for(let bz=-3;bz<=3;bz++){const x=bx*STEP,z=bz*STEP,kind=blockKind[x+','+z],c=chunk(x,z),park=!kind&&(Math.abs(bx)+Math.abs(bz))%5===3;box(c,park?'#246b67':'#526174',x,.05,z,32,.1,32);
 if(kind){const p=PLACES[kind],oldParts=new Set(c.children);
  if(kind==='court'){p.door={x,z:z+12}}
  else if(kind==='prison'){building(x,z-4,22,16,9);p.door={x,z:z+7}}
  else if(kind==='chop'){box(c,'#182435',x,.15,z,24,.1,24);wall(c,'#246b67',x,z-12,24,.6);wall(c,'#6c7a52',x-12,z,.6,24);p.door={x,z}}
  else if(kind==='phone')saeShowroomShell(p,x,z);
  else{shop(p,x,z);if(kind==='home')building(x,z+9,22,6,22)}
  p.shellParts??=c.children.filter(o=>!oldParts.has(o));const s=sign(p.name,p.c,x,kind==='court'?5.6:6.2,kind==='court'?z-9:kind==='chop'?z-11.6:kind==='phone'?p.footprint.z+p.footprint.depth/2+.5:z+4.4,kind==='phone'?18:14);c.add(s);p.signMesh=s}
 else if(park){if(x!==44||z!==88)for(let i=0;i<7;i++)palm(c,x+rnd(-13,13),z+rnd(-13,13))}
 else{for(const [dx,dz] of [[-7.5,-7.5],[7.5,-7.5],[-7.5,7.5],[7.5,7.5]]){const seed=((Math.imul(bx*2+79,73856093)^Math.imul(bz*2+97,19349663)^Math.imul(Math.round((dx+dz*3)*2)+97,83492791))>>>0)/4294967296;const h=Math.abs(bx)<2&&Math.abs(bz)<2?12+seed*22:5+seed*8;building(x+dx,z+dz,12,12,h)}palm(c,x-15,z+rnd(-8,8));palm(c,x+15,z+rnd(-8,8))}}
const onApproach=v=>Math.abs(v-(Math.round((v-22)/44)*44+22))>8;
for(let i=-15;i<=9;i++){const at=i*STEP+22;for(let t=-NORTH+4;t<=HALF-4;t+=8)if(onApproach(t))box(chunk(at,t),'#c3bd94',at,.018,t,.16,.02,3.4)}for(let i=-13;i<=3;i++){const at=i*STEP+22;for(let t=-WEST+4;t<=EAST;t+=8)if(onApproach(t))box(chunk(t,at),'#c3bd94',t,.018,at,3.4,.02,.16)}

for(let i=0;i<36;i++){const e=i%3,t=rnd(-NORTH+20,HALF-20),x=e===0?EAST+5:e===1?-WEST-4:rnd(-WEST+20,EAST-20),z=e===2?-NORTH-4:t;if(!inExpansion(x,z))palm(chunk(x,z),x,z)}
// only draw the blocks near the camera and in front of it
// Exterior LOD has three material tiers plus a parked state. Hidden chunks
// leave the render scene entirely (collision/registry remain in world data).
const fwd=new T.Vector3(),chunkFrustum=new T.Frustum(),chunkMatrix=new T.Matrix4(),chunkSphere=new T.Sphere(new T.Vector3(),48);
let cullCounts={visible:0,total:0,parked:0,prewarmed:0},exteriorBudget={mode:'outdoor',draw:155,prewarm:155,near:20,mid:65};
let cullLast=null,streamMotion=null,cullScanCount=0,cullCost=0,cullMaxCost=0;
function cull(){const began=performance.now(),lodFocus=G.cinematicFocus?.()||(G.car?.g||G.ride?.g||G.hero).position,now=began,context=interiorContext(lodFocus),limits=G.renderBudget?.limits||{outdoor:155,near:20,mid:65,decor:28},pressure=Math.max(G.renderBudget?.pressure||0,(G.renderBudget?.ratio??1)<.7?2:0),visual=exteriorVisualLimits(limits,pressure),outdoorLimit=Math.min(G.renderBudget?.ratio<=.75?165:205,limits.outdoor+48);
 const exitDistance=context?.exit?Math.hypot(lodFocus.x-context.exit.x,lodFocus.z-context.exit.z):Infinity,nearExit=!!context&&!context.roof&&!context.elevator&&exitDistance<=5;
 const indoors=!!context&&!context.roof,mode=!indoors?'outdoor':context.glassView?'window':nearExit?'exit':'sealed',drawLimit=mode==='outdoor'?outdoorLimit+visual.drawMargin:mode==='window'?Math.min(120,limits.outdoor):mode==='exit'&&context.open?Math.min(90,limits.outdoor):0,prewarmLimit=mode==='outdoor'?drawLimit+visual.warmMargin:mode==='window'?Math.min(95,limits.outdoor):mode==='exit'?Math.min(72,limits.outdoor):0;
 if(!streamMotion||now-streamMotion.time>=110||Math.hypot(lodFocus.x-streamMotion.x,lodFocus.z-streamMotion.z)>18){const last=streamMotion,dt=Math.max(.11,(now-(last?.time??now))/1000),dx=lodFocus.x-(last?.x??lodFocus.x),dz=lodFocus.z-(last?.z??lodFocus.z),d=Math.hypot(dx,dz),v=d>80?0:Math.min(32,d/dt),oldV=last?.v||{x:0,z:0};streamMotion={x:lodFocus.x,z:lodFocus.z,time:now,v:d>.15&&v?{x:dx/d*v,z:dz/d*v}:dt>.5?{x:0,z:0}:{x:oldV.x*.55,z:oldV.z*.55}}}
 const velocity=streamMotion.v,heading=Math.hypot(velocity.x,velocity.z)>1?velocity:{x:0,z:0};
 exteriorBudget={mode,draw:drawLimit,prewarm:prewarmLimit,near:visual.near,mid:visual.mid,decor:visual.decor,holdMs:visual.holdMs,extraChunks:visual.extraChunks,focus:{x:lodFocus.x,y:lodFocus.y,z:lodFocus.z},velocity:{...velocity}};
 G.countyTerrain?.update(lodFocus,{sealed:mode==='sealed',radius:mode==='exit'?72:Math.max(185,outdoorLimit+20),scenerySealed:mode!=='outdoor',pressure,quality:G.s.settings?.quality||'High',heading,velocity});
 const moved=cullLast?Math.hypot(lodFocus.x-cullLast.x,lodFocus.z-cullLast.z):Infinity,scan=!cullLast||cullLast.mode!==mode||cullLast.draw!==drawLimit||cullLast.total!==chunks.size||moved>=7||now-cullLast.time>220;
 if(scan){camera.updateMatrixWorld();camera.getWorldDirection(fwd);chunkFrustum.setFromProjectionMatrix(chunkMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));let visible=0,prewarmed=0,parked=0;const rows=[],extras=[];
 for(const c of chunks.values()){const origin=mode==='outdoor'?lodFocus:camera.position,dx=c.cx-origin.x,dz=c.cz-origin.z,d=Math.hypot(dx,dz);chunkSphere.center.set(c.cx,18,c.cz);const view=mode==='outdoor'||d<40||chunkFrustum.intersectsSphere(chunkSphere),cos=headingCos(dx,dz,mode==='outdoor'?heading:fwd),q=chunkVisualState({distance:d,view,cos,draw:drawLimit,prewarm:prewarmLimit,mode,attached:c.parent===scene,lastWanted:c.userData.cityLastWarm??-Infinity,now,detachMargin:visual.detachMargin,holdMs:visual.holdMs});if(q.wanted)c.userData.cityLastWarm=now;const row={c,d,cos,...q};rows.push(row);if(!q.show&&(q.wanted||q.retained))extras.push(row)}
 extras.sort((a,b)=>Number(b.wanted)-Number(a.wanted)||(a.d-Math.max(0,a.cos)*18)-(b.d-Math.max(0,b.cos)*18));const keepExtra=new Set(extras.slice(0,mode==='outdoor'?visual.extraChunks:extras.length).map(q=>q.c));
 for(const {c,show} of rows){const keep=show||keepExtra.has(c);c.visible=show;c.userData.cityPrewarm=keep&&!show&&mode==='outdoor';
  if(G.playing){if(keep&&!c.parent)scene.add(c);else if(!keep&&c.parent===scene)c.removeFromParent()}else if(!c.parent)scene.add(c);
  if(!show){if(keep)prewarmed++;else parked++;continue}visible++;
  const origin=mode==='outdoor'?lodFocus:camera.position;for(const prop of c.children){const lod=prop.userData.cityFacadeLOD;if(lod){const pd=Math.hypot(prop.position.x-origin.x,prop.position.z-origin.z),tier=facadeVisualTier(pd,visual.near,visual.mid,prop.userData.cityLodTier);if(prop.material!==lod[tier])prop.material=lod[tier];prop.userData.cityLodTier=tier;continue}
   if(!prop.userData.cityMesh||prop.userData.cityLodManaged)continue;const pos=prop.position,pd=Math.hypot(pos.x-origin.x,pos.z-origin.z),isBuilding=/^(city-kit|houses)\//.test(prop.userData.cityMesh);prop.visible=pd<=(isBuilding?drawLimit:visual.decor);if(prop.userData.cityLod){const lod=prop.userData.cityLod;lod.near.visible=pd<=lod.distance;lod.far.visible=pd>lod.distance}}}
 G.distantHouses?.update({camera,focus:lodFocus,heading:heading,mode,draw:drawLimit+40,pressure});
 cullCounts={visible,total:chunks.size,parked:G.playing?parked:0,prewarmed};cullLast={mode,draw:drawLimit,total:chunks.size,x:lodFocus.x,z:lodFocus.z,time:now};cullScanCount++;
 }
 const h=(G.car?.g||G.ride?.g||G.hero).position;let activeRoom=null;if(h.x>500){activeRoom=rooms.find(r=>Math.abs(h.x-r.x)<r.w+2&&Math.abs(h.z-r.z)<r.d+2)||null}for(const room of rooms){if(room.physical)continue;const dx=room.x-h.x,dz=room.z-h.z;room.g.visible=room===activeRoom&&Math.hypot(dx,dz)<100}for(const r of roofs)r.roof.visible=!r.roof.userData.cityMeshReplaced&&!r.roof.userData.liveRoomHidden&&!(Math.abs(h.x-r.x)<11&&Math.abs(h.z-r.z)<8);
 cullCost=performance.now()-began;cullMaxCost=Math.max(cullMaxCost,cullCost);}
const beacon=new T.Mesh(new T.CylinderGeometry(1.6,1.6,40,12,1,true),new T.MeshBasicMaterial({color:'#ff5b72',transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}));scene.add(beacon);
/* ---------- people ---------- */
export function person(shirt,opts){const g=makeH7(shirt,opts);scene.add(g);return g}
export function walk(g,moving,t){walkH7(g,moving,t)}
const hero=person('#39e8ff',{hero:true,skin:'#8d5a3b',pants:'#1d2233',hairColor:'#14100e',shoe:'#f4f1ea'});
export const rooms=[];export{solids};
// A bounded spatial index keeps route searches and 220 residents from scanning all city geometry per step.
const CELL=22,cellKey=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
let solidCount=-1,footCount=-1,roofCount=-1,wallIndex=new Map(),footIndex=new Map();
function addToIndex(index,o){if(!Number.isFinite(o.x+o.z+o.w+o.d))return;for(let i=Math.floor((o.x-o.w)/CELL);i<=Math.floor((o.x+o.w)/CELL);i++)for(let j=Math.floor((o.z-o.d)/CELL);j<=Math.floor((o.z+o.d)/CELL);j++){const k=i+','+j;if(!index.has(k))index.set(k,[]);index.get(k).push(o)}}
function indexGeometry(){if(solidCount!==solids.length){solidCount=solids.length;wallIndex=new Map();for(const o of solids)addToIndex(wallIndex,o)}if(footCount!==buildings.length||roofCount!==roofs.length){footCount=buildings.length;roofCount=roofs.length;footIndex=new Map();for(const b of buildings)addToIndex(footIndex,{x:b.x,z:b.z,w:(b.groundW||b.w)/2,d:b.d/2});for(const b of roofs)addToIndex(footIndex,{x:b.x,z:b.z,w:11,d:8})}}
function obstructs(index,x,z,r){for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)for(const o of index.get(i+','+j)||[]){if(Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r)return true}return false}
export function blocked(x,z,r=.5,y=0){if(x>500)return !rooms.some(m=>Math.abs(x-m.x)<m.w-r&&Math.abs(z-m.z)<m.d-r&&!m.solids.some(o=>Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r));if(!isOutside(x,z))return !openSea(x,z);
 // Elevated outdoor ground is not an apartment upper floor. The old floor
 // controller intentionally rejects y>1.45 outside its active building.
 if(inExpansion(x,z)){const lot=G.resort?.lotAt(x,z,1.2)||G.countyTowns?.lotAt(x,z,1.2);if(lot){const active=G.habitatFloors?.active,upper=active?.buildingId===lot.id||G.habitatFloors?.ridingBuildingId===lot.id;if(upper){const f=G.habitatFloors?.collision(x,z,r,y);if(f!==null&&f!==undefined)return f}if(y<1.45){const f=G.habitatFloors?.collision(x,z,r,y);if(f!==null&&f!==undefined)return f;const room=G.habitat?.collision(x,z,r);if(room!==null&&room!==undefined)return room}}const authored=G.cityLandmarks?.collision(x,z,r,y);if(authored!==null&&authored!==undefined)return authored;indexGeometry();return !!G.countyTerrain?.featureBlocked(x,z,r)||obstructs(footIndex,x,z,r)||obstructs(wallIndex,x,z,r)}
 const floor=G.habitatFloors?.collision(x,z,r,y);if(floor!==null&&floor!==undefined)return floor;const landmark=G.cityLandmarks?.collision(x,z,r,y);if(landmark!==null&&landmark!==undefined)return landmark;const habitat=G.habitat?.collision(x,z,r);if(habitat!==null&&habitat!==undefined)return habitat;indexGeometry();return obstructs(footIndex,x,z,r)||obstructs(wallIndex,x,z,r)}
// Sweep in small steps; a saved position inside a wall is recovered to nearest valid space.
export function move(o,dx,dz,r=.5){if(!Number.isFinite(dx)||!Number.isFinite(dz))return;const wasExpansion=inExpansion(o.x,o.z),n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.33));if(blocked(o.x,o.z,r,o.y||0)){let found=false;for(let d=.5;d<=12&&!found;d+=.5)for(let a=0;a<16;a++){const x=o.x+Math.cos(a*Math.PI/8)*d,z=o.z+Math.sin(a*Math.PI/8)*d;if(!blocked(x,z,r,o.y||0)){o.x=x;o.z=z;found=true;break}}if(!found)return}for(let i=0;i<n;i++){if(!blocked(o.x+dx/n,o.z,r,o.y||0)&&!G.homeRentals?.blocksHeroStep(o,o.x+dx/n,o.z,r)&&!G.groundRail?.blocksStep(o,o.x+dx/n,o.z,r))o.x+=dx/n;if(!blocked(o.x,o.z+dz/n,r,o.y||0)&&!G.homeRentals?.blocksHeroStep(o,o.x,o.z+dz/n,r)&&!G.groundRail?.blocksStep(o,o.x,o.z+dz/n,r))o.z+=dz/n}if((wasExpansion||inExpansion(o.x,o.z))&&!isWater(o.x,o.z)&&!(o===G.hero.position&&G.countyUpperHero?.()))o.y=landHeight(o.x,o.z)}
/* ---------- state, controls ---------- */
const fresh=()=>({hp:100,weapon:'Fists',ammo:0,ammoByWeapon:{},attachments:{},owned:['Fists'],firstPerson:false,cash:12,phone:false,electronics:[],fit:'Release fit',umbrella:false,contacts:[],rep:0,heat:0,jobs:0,licks:0,chapter:1,hairStyle:'Loose dreads',clock:0,x:-88,z:97,savedAt:0});
export const G={mobileRendering:MOBILE_RENDER,onlineMode:ONLINE_PAGE,joy:null,keys:null,car:null,wanted:0,s:fresh(),hero,scene,camera,renderer,hemi,sun,towers,playing:false,firstPerson:false,aiming:false,recoil:0,hooks:[],action:null,objective:{text:'Get to your apartment',at:'home'}};
G.calendar=createCalendar(()=>G.s.clock);
let cinemaOverlay=null;const cinemaFocus=new T.Vector3();let cinemaShot=null;
function currentCinematic(){return G.cinematicQuestion?.active?'panel':G.cine?(G.talkCinematic?.active?'talkBox':'cityLiveCinematic'):G.storySceneActive?'cityStoryScene':G.chapterOneCinematic?.active?'ksBox':null}
G.cinematicInputLocked=()=>!!currentCinematic();G.cinematicActive=G.cinematicInputLocked;
G.cinematicFocus=()=>{if(!G.cinematicActive())return null;const actor=G.cinematicQuestion?.active?G.cinematicQuestion.speaker:G.cine?.focusHero===false?G.arrestScene?.actor:G.cine?G.hero:G.storySceneActive?G.storyCinematic?.speaker:G.chapterOneCinematic?.speaker||G.hero;return actor?.getWorldPosition(cinemaFocus)||G.hero.position};
function resetCinematicInput(){G.resetMovement?.();G.resetLookInput?.();G.resetVehicleInput?.();G.resetCombatInput?.();G.aiming=false;G.clearNPCSelection?.();G.action=null;G.sideAction=null}
G.syncCinematic=()=>{const id=currentCinematic();if(id===cinemaOverlay)return;resetCinematicInput();cinemaOverlay=id;cinemaShot=null;document.body.classList.toggle('city-cinematic-locked',!!id);if(id)document.body.dataset.cinematicOverlay=id;else delete document.body.dataset.cinematicOverlay;
 if(id){document.getElementById('tray')?.setAttribute('hidden','');G.hero.visible=true}
};
function skipCinematic(next=false){if(G.cinematicQuestion?.active){if(!next)G.cinematicQuestion.cancel();return}if(G.cine){if(G.talkCinematic?.active){next?G.talkCinematic.next():G.endTalk?.()}else G.endCine?.();return}
 if(G.storySceneActive){next?G.storyCinematic?.next?.():G.storyCinematic?.skip?.();return}
 if(G.chapterOneCinematic?.active){next?G.chapterOne?.next?.():G.chapterOne?.skip?.()}}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','click','dblclick','wheel','contextmenu'])addEventListener(type,e=>{const id=currentCinematic();if(!id||e.target?.closest?.('#'+id))return;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}, {capture:true,passive:false});
for(const type of ['keydown','keyup'])addEventListener(type,e=>{if(!G.cinematicInputLocked())return;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();if(type==='keydown'&&!e.repeat){if(G.cinematicQuestion?.active){G.cinematicQuestion.key(e);return}if(e.key==='Escape')skipCinematic();else if(e.key==='Enter'||e.key===' ')skipCinematic(true)}},true);

const citySlots=createCitySlots(localStorage,KEY),recoveryStore=createRecoveryStore({storage:localStorage,session:sessionStorage,key:KEY});let lastRecoveryCheckpoint=null;G.saveSlots=citySlots;G.buildings=buildings;G.roofs=roofs;G.chunkAt=chunk;G.bounds={minX:-WEST,maxX:EAST,minZ:-NORTH,maxZ:HALF};G.mapBounds={...MAP_BOUNDS};G.countyTerrain=createCountyTerrain(scene);G.distantHouses=installDistantHouses(G);G.countyUpperHero=()=>{const f=G.habitatFloors?.active,id=f?.buildingId||G.habitatFloors?.ridingBuildingId;return !!id&&inExpansion(hero.position.x,hero.position.z)&&(hero.position.y>1.2||G.habitatFloors?.lifting)};G.isOutside=G.isOutdoor=isOutside;G.isWater=isWater;G.waterDepth=waterDepth;G.landHeight=landHeight;G.shorePoint=shorePoint;G.waterSurface=WATER_Y;G.swimBounds={...G.bounds,maxZ:BEACH_END};G.places=PLACES;G.hero.userData.isPlayer=true;G.makeH7=makeH7;G.styleH7=styleH7;G.H7HairStyles=H7_HAIR_STYLES;G.setH7Hair=style=>{if(!H7_HAIR_STYLES.includes(style))return false;G.s.hairStyle=style;styleH7(hero,style);return true};G.poseH7=(actor,pose,strength=1,duration=.24)=>poseH7(actor,pose,t,strength,duration);
export function save(){if(G.switchingWorld)return false;if(!G.started&&!G.playing){try{localStorage.setItem(KEY+':settings',JSON.stringify(G.s.settings||{}))}catch{}return}const at=(G.car||G.ride)?.g.position||G.aircraft?.safeSavePosition?.()||G.airport?.safeSavePosition?.()||G.ferry?.safeSavePosition?.()||G.boats?.safeSavePosition?.()||G.cityFixtures?.safeSavePosition?.()||hero.position;G.s.x=at.x;G.s.z=at.z;G.s.homeProjectVersion=1;G.habitatFloors?.capture(G.s,at);if(at.x<500&&!G.cityLandmarks?.inside&&!G.habitat?.inside&&!G.habitatFloors?.active)G.s.lastOutside={x:at.x,z:at.z};G.s.objective={...G.objective};if(G.captureLawState)G.s.law=G.captureLawState();G.captureCardinalCrew?.();G.s.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(G.s));if(G.s.settings)localStorage.setItem(KEY+':settings',JSON.stringify(G.s.settings))}catch{}}
G.captureCheckpoint=label=>{save();return citySlots.checkpoint(G.s,label)};
G.clearCheckpoint=()=>citySlots.clearCheckpoint();
function reloadWorld(){G.switchingWorld=true;try{sessionStorage.setItem(KEY+':resume','1')}catch{}location.reload()}
function restore(snapshot){if(!snapshot||!citySlots.restore(snapshot)){say('Unable to restore this save.');return false}reloadWorld();return true}
G.restoreCheckpoint=()=>restore(citySlots.restoreCheckpoint());
G.loadSaveSlot=n=>restore(citySlots.load(n));
G.writeSaveSlot=n=>{save();return citySlots.save(n,G.s,G.objective?.text||'Free roam')};
let sayT=0;export function say(t,s=4){$('say').textContent=t;$('say').hidden=false;sayT=s}
const cityPanels=createCityPanels($('panel'),{reset:()=>G.resetMovement?.(),save,sync:()=>G.syncCinematic?.(),resolveSpeaker:speaker=>{const q=G.ride?.g||G.car?.g||(typeof speaker==='function'?speaker():speaker)||G.hero;return q?.g||q},view:(dt,actor)=>{
 const vehicle=G.ride?.g||G.car?.g;if(vehicle){G.cinematicShot?.(dt,'question-car',vehicle,{heading:vehicle.rotation.y+Math.PI*.72,range:6.4,height:3.0,lookHeight:.75});return}
 const g=actor||G.hero;G.cinematicShot?.(dt,'question-'+g.uuid,g,{heading:g.rotation.y+.48,range:3.7,height:2.25,lookHeight:1.52})
}});
G.cinematicQuestion=cityPanels.state;
export function panel(title,text,choices){return cityPanels.panel(title,text,choices)}
export function question(title,text,choices,options={}){return cityPanels.question(title,text,choices,options)}
G.question=question;

let yaw=0,run=false,runPointer=null;const runTouches=new Set();const heroMotion={vx:0,vz:0,speed:0,phase:0,lastX:null,lastZ:null,lastY:null,idle:0,jumpV:0,jumpOffset:0,groundY:0,airborne:false,sprintBlend:0,turnRate:0,heading:null,lastHeading:null,travel:0,simTime:0};G.heroMotion=heroMotion;const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));function clearHeroMotion(){if(heroMotion.airborne&&Math.abs(hero.position.y-(heroMotion.groundY+heroMotion.jumpOffset))<.6)hero.position.y=heroMotion.groundY;Object.assign(heroMotion,{vx:0,vz:0,speed:0,lastX:null,lastZ:null,lastY:null,idle:0,jumpV:0,jumpOffset:0,airborne:false,sprintBlend:0,turnRate:0,heading:null,lastHeading:null});if(hero.h7){hero.h7.moving=false;hero.h7.gaitBlend=0}}const joy={x:0,y:0},keys={};G.joy=joy;G.keys=keys;G.blocked=blocked;let stickId=null,stickTouch=null,look=null;
const stick=$('stick'),knob=stick.firstElementChild,drag=e=>{const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.42),y=(e.clientY-r.top-r.height/2)/(r.height*.42);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;knob.style.transform=`translate(${x*40}px,${y*40}px)`};
function resetStick(){const id=stickId;stickId=stickTouch=null;if(id!==null&&stick.hasPointerCapture(id))try{stick.releasePointerCapture(id)}catch{}joy.x=joy.y=0;knob.style.transform=''}
function clearRun(){run=false;runPointer=null;runTouches.clear()}
G.resetMovement=()=>{resetStick();clearRun();G.aircraft?.reset?.();for(const k of Object.keys(keys))keys[k]=0;clearHeroMotion();G.resetLookInput?.();G.resetVehicleInput?.()};
const footInputAllowed=()=>!stick.hidden&&!G.aircraft?.active&&!G.car&&!G.ride&&!G.boats?.active&&!G.paused&&!G.pauseOverlayOpen&&!G.onlinePanelOpen&&!G.cinematicInputLocked()&&!G.wheelOpen&&!G.phoneOpen&&!G.heroDown&&G.playing;
stick.onpointerdown=e=>{if(!footInputAllowed()||stickId!==null)return;e.preventDefault();stickId=e.pointerId;drag(e);try{stick.setPointerCapture(e.pointerId)}catch{}};
stick.onpointermove=e=>{if(e.pointerId===stickId)drag(e)};
stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===stickId&&stickTouch===null)resetStick()};
stick.onlostpointercapture=e=>{if(e.pointerId===stickId&&stickTouch===null)resetStick()};
 // Independent finger identity for Android WebView/browser touch fallback. A second finger on Run never owns the stick.
stick.addEventListener('touchstart',e=>{if(!footInputAllowed()||stickTouch!==null)return;const q=e.changedTouches[0];if(!q)return;e.preventDefault();stickTouch=q.identifier;drag(q)},{passive:false});
addEventListener('touchmove',e=>{if(stickTouch===null)return;const q=Array.from(e.touches).find(q=>q.identifier===stickTouch);if(q)drag(q)},{passive:true});
for(const event of ['touchend','touchcancel'])addEventListener(event,e=>{if(stickTouch!==null&&Array.from(e.changedTouches).some(q=>q.identifier===stickTouch))resetStick()},{passive:true});
addEventListener('blur',()=>G.resetMovement());document.addEventListener('visibilitychange',()=>{if(document.hidden)G.resetMovement()});
// one finger on the world looks around (up/down too), two fingers zoom
let pitch=.25,zoom=9.2,pinch=0,looked=0;G.setCameraLook=(y,p)=>{if(Number.isFinite(y))yaw=y;if(Number.isFinite(p))pitch=clamp(p,-.55,1.35);G.cameraYaw=yaw;G.cameraPitch=pitch;looked=2.5};const touches=new Map(),cv=renderer.domElement,gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
G.resetLookInput=()=>{touches.clear();pinch=0};
cv.onpointerdown=e=>{if(!G.playing||G.pauseOverlayOpen||G.onlinePanelOpen||G.cinematicInputLocked()||G.wheelOpen||G.phoneOpen||!$('panel').hidden)return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,t:performance.now(),moved:false});if(touches.size===2){for(const p of touches.values())p.moved=true;pinch=gap()}};
addEventListener('pointermove',e=>{const p=touches.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(Math.hypot(p.x-p.startX,p.y-p.startY)>10)p.moved=true;if(!p.moved&&touches.size===1)return;looked=2.5;const sens=G.s.settings?.lookSensitivity??1,aimSens=G.aiming?(G.s.settings?.aimSensitivity??1):1;if(touches.size>1){const g=gap();zoom=clamp(zoom-(g-pinch)*.06,4,34);pinch=g}else{yaw-=dx*.008*sens*aimSens;pitch=clamp(pitch+dy*.006*sens*aimSens*(G.s.settings?.invertY?-1:1),-.55,1.35)}});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{const p=touches.get(e.pointerId);touches.delete(e.pointerId);if(n==='pointerup'&&p&&!p.moved&&performance.now()-p.t<450&&G.playing&&!G.cine&&$('panel').hidden&&!G.car&&!G.ride&&!G.aircraft?.active)G.selectAt?.(e.clientX,e.clientY)});
addEventListener('wheel',e=>{if(G.pauseOverlayOpen||G.onlinePanelOpen||G.cinematicInputLocked()||G.phoneOpen||G.wheelOpen||!$('panel').hidden)return;zoom=clamp(zoom+e.deltaY*.02,4,34)},{passive:true});
addEventListener('keydown',e=>{if(!G.playing||G.pauseOverlayOpen||G.onlinePanelOpen||G.cinematicInputLocked()||G.wheelOpen||G.phoneOpen||G.minigameActive||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')){G.resetMovement?.();return}keys[e.key.toLowerCase()]=1;if(e.code==='Space'&&!e.repeat&&!G.car&&!G.ride&&!G.aircraft?.active){e.preventDefault();G.jump?.()}if(e.key==='e'&&!$('act').hidden)$('act').click()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
const runButton=$('run');
const runAllowed=()=>footInputAllowed()&&!runButton.hidden&&!G.doorBusy&&!G.fixtureBusy&&!G.swim&&!G.carjack?.active&&!G.range?.active&&!G.minigameActive&&$('panel').hidden;
runButton.addEventListener('pointerdown',e=>{if(!runAllowed()||runPointer!==null)return;e.preventDefault();runPointer=e.pointerId;run=true;try{runButton.setPointerCapture(e.pointerId)}catch{}});
const releaseRun=e=>{if(e.pointerId===runPointer){runPointer=null;run=runTouches.size>0}};
for(const event of ['pointerup','pointercancel','lostpointercapture'])runButton.addEventListener(event,releaseRun);
for(const event of ['pointerup','pointercancel'])addEventListener(event,releaseRun);
runButton.addEventListener('touchstart',e=>{if(!runAllowed())return;e.preventDefault();for(const q of e.changedTouches)runTouches.add(q.identifier);run=runTouches.size>0||runPointer!==null},{passive:false});
for(const event of ['touchend','touchcancel'])addEventListener(event,e=>{let changed=false;for(const q of e.changedTouches)changed=runTouches.delete(q.identifier)||changed;if(changed&&!runTouches.size){run=false;runPointer=null}},{passive:true});
G.isRunning=()=>run||runTouches.size>0||!!keys.shift;
G.jump=()=>{if(!G.playing||G.paused||G.pauseOverlayOpen||G.onlinePanelOpen||G.cinematicInputLocked()||G.heroDown||G.car||G.ride||G.aircraft?.active||G.boats?.active||G.ferry?.tripActive||G.airport?.tripActive||G.doorBusy||G.fixtureBusy||G.wheelOpen||G.phoneOpen||G.carjack?.active||G.minigameActive||!$('panel').hidden||G.swim||isWater(hero.position.x,hero.position.z)||heroMotion.airborne)return false;heroMotion.airborne=true;heroMotion.groundY=hero.position.y;heroMotion.jumpV=4.45;heroMotion.jumpOffset=0;return true};
$('act').onclick=()=>{if(G.playing&&!G.pauseOverlayOpen&&!G.onlinePanelOpen&&!G.cinematicInputLocked()&&!G.wheelOpen&&!G.phoneOpen&&!$('act').hidden&&$('panel').hidden){if(G.ride)G.leaveRide?.();else if(G.action)G.action.run()}};
G.startNewGame=()=>{if(ONLINE_PAGE){G.cityOnline?.open();return false}const s=fresh();if(!citySlots.startNew(s))return false;if(G.started)reloadWorld();else begin(s);return true};
const screen=startScreen({id:ONLINE_PAGE?'citybreakout-online':'citybreakout',key:KEY,localOnly:ONLINE_PAGE,kicker:'UREOELH ORIGINAL · OPEN CITY',title:'MAVERICK CITY',blurb:'Mael Elijah Lawrence is free. Twelve dollars, an old phone, and a whole city between him and his next move.',onNew:()=>G.startNewGame(),onContinue:d=>{if(ONLINE_PAGE){G.cityOnline?.open();return false}if(!d)return false;begin({...fresh(),...d});return true},citySlots,onLoad:n=>G.loadSaveSlot(n),onRetry:()=>G.restoreCheckpoint(),onSettings:()=>G.openPause?.('options')});
$('menuBtn').onclick=()=>{if(G.cinematicInputLocked())return;save();screen.sync();G.playing=false;screen.show()};
try{if(!ONLINE_PAGE&&sessionStorage.getItem(KEY+':resume')){sessionStorage.removeItem(KEY+':resume');setTimeout(()=>document.querySelector('#gs [data-a=cont]')?.click(),0)}}catch{}
function begin(s){migrateCalendarState(s);const first=!s.savedAt||s.freshStartPending===true;delete s.freshStartPending;G.freshGame=first;try{s.settings={...s.settings,...JSON.parse(localStorage.getItem(KEY+':settings')||'{}')}}catch{}G.s=s;lastRecoveryCheckpoint=null;if(typeof s.recoveryEpoch!=='string'||!s.recoveryEpoch||s.recoveryEpoch.length>80)s.recoveryEpoch=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);G.population?.syncArrivals?.();G.setH7Hair(H7_HAIR_STYLES.includes(s.hairStyle)?s.hairStyle:H7_HAIR_STYLES[0]);G.restoreLawState?.(s.law);G.applyCitySettings?.();G.started=true;G.firstPerson=!!s.firstPerson;G.objective=s.objective?.text?{...s.objective}:{text:'Get to your apartment',at:'home'};let px=Number.isFinite(s.x)?s.x:-88,pz=Number.isFinite(s.z)?s.z:97;if(px>500&&!rooms.some(r=>Math.abs(px-r.x)<r.w&&Math.abs(pz-r.z)<r.d)){px=s.lastOutside?.x??PLACES.home.door.x;pz=s.lastOutside?.z??PLACES.home.door.z+2}G.playing=true;const relocated=G.cityLandmarks?.restore(s);hero.position.set(relocated?.x??px,relocated?.y??(inExpansion(px,pz)?(isWater(px,pz)?WATER_Y:landHeight(px,pz)):0),relocated?.z??pz);G.habitatFloors?.restore(s);G.resetMovement?.();G.paused=false;G.cityAudio?.setScene?.('game');G.events?.emit?.('world:loaded',{fresh:first});if(first){save();G.cutscene(['Mael Elijah Lawrence. Four years behind the gate, released April 27, 2018.','Twelve dollars. One old phone. A city that kept moving without you.','Find your way home, Mael. This is your next chapter.'],PLACES.prison.door.x,PLACES.prison.door.z)}say(s.chapter>1?'Welcome back.':'You are free. Follow the red marker home, or take your time.',6)}
G.startOnlineWorld=({x=22,z=22,look={},hairStyle='Loose dreads'}={})=>{if(!ONLINE_PAGE)return false;const old=citySlots.autosave(),s={...fresh(),...(old||{cash:100,phone:true}),savedAt:Date.now(),chapter:5,mission:5,storyLive:-1,storySelected:-1,ks:{step:'done'},x,z,hairStyle,fit:'Online avatar',look,objective:{text:'ONLINE · Free roam'}};delete s.habitatFloor;delete s.jobInterior;delete s.interiorSession;s.randomFavors=false;if(Array.isArray(s.side)){s.side=s.side.filter(h=>h.status!=='new');if(!s.side.some(h=>h.id===s.sideTrack))s.sideTrack=null}s.lastOutside={x,z};G.started=false;begin(s);G.freshGame=false;G.s.settings??={};G.s.settings.mods={};if(old?.settings?.pauseOnFocus==null)G.s.settings.pauseOnFocus=false;document.getElementById('gs').hidden=true;save();return true};
/* ---------- radar ---------- */
const rad=$('radar').getContext('2d');const radarBase=document.createElement('canvas');let radarHash='',radarAt=0;
const radarScale=.5;
function rebuildRadar(){const key=buildings.length+':'+(G.roadNetwork?.edges?.length||G.roadNetwork?.xs?.length||0);if(key===radarHash)return;radarHash=key;const b=G.mapBounds||G.bounds;radarBase.width=Math.ceil((b.maxX-b.minX+24)*radarScale);radarBase.height=Math.ceil(((b.maxZ||252)-b.minZ+24)*radarScale);const c=radarBase.getContext('2d');c.scale(radarScale,radarScale);c.translate(-b.minX+12,-b.minZ+12);c.fillStyle='#163744';c.fillRect(b.minX-12,b.minZ-12,b.maxX-b.minX+24,(b.maxZ||252)+12-b.minZ);c.fillStyle='#354d43';c.fillRect(-WEST,-NORTH,EAST+WEST,NORTH+HALF);c.fillStyle='#c4a477';c.fillRect(-WEST,HALF,EAST+WEST,12);const image=G.countyTerrain?.mapImage?.();if(image){c.imageSmoothingEnabled=false;c.drawImage(image.canvas,image.x,image.z,image.w,image.d)}const net=G.traffic?.net?.();if(net?.edges){c.strokeStyle='#879295';c.lineWidth=11;c.beginPath();for(const [a,b] of net.edges){c.moveTo(a.x,a.z);c.lineTo(b.x,b.z)}c.stroke()}else{c.fillStyle='#505964';for(const x of G.roadNetwork?.xs||[])c.fillRect(x-6,-NORTH,12,NORTH+HALF);for(const z of G.roadNetwork?.zs||[])c.fillRect(-WEST,z-6,EAST+WEST,12)}c.fillStyle='#849092';for(const b of buildings)c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);for(const p of G.countyTerrain?.facilities||[])c.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d)}
function radar(){const now=performance.now();if(now-radarAt<65)return;radarAt=now;rebuildRadar();const viewYaw=G.firstPerson?yaw+Math.PI:yaw,h=(G.car?.g||G.ride?.g||hero).position,k=.75,pt=(x,z,col,r,edge=false)=>{if(!Number.isFinite(x+z))return;let dx=(x-h.x)*k,dz=(z-h.z)*k,u=dx*Math.cos(viewYaw)-dz*Math.sin(viewYaw),v=dx*Math.sin(viewYaw)+dz*Math.cos(viewYaw);const l=Math.hypot(u,v);if(l>54){if(!edge&&r<4)return;u*=54/l;v*=54/l}rad.fillStyle=col;rad.beginPath();rad.arc(60+u,60+v,r,0,Math.PI*2);rad.fill()};
 rad.clearRect(0,0,120,120);rad.save();rad.beginPath();rad.arc(60,60,58,0,7);rad.clip();const indoor=G.habitatFloors?.active||interiorContext(h)?.floor;if(indoor?.plan&&!indoor.plan.authored){const p=indoor.plan,b=indoor.e.b,s=Math.min(94/p.width,94/p.depth),gx=x=>60+(x)*s,gz=z=>60+(z)*s;rad.fillStyle='#182732';rad.fillRect(0,0,120,120);rad.fillStyle='#546b76';rad.fillRect(gx(-p.width/2),gz(-p.depth/2),p.width*s,p.depth*s);
 for(const hall of p.halls){const [a,c,d,f]=hall.bounds;rad.fillStyle='#b6b8a8';rad.fillRect(gx(a),gz(c),(d-a)*s,(f-c)*s)}for(const u of p.units){const[a,c,d,f]=u.bounds;rad.fillStyle='#81968e';rad.fillRect(gx(a)+1,gz(c)+1,Math.max(1,(d-a)*s-2),Math.max(1,(f-c)*s-2));rad.fillStyle='#243b42';rad.font='8px system-ui';rad.textAlign='center';rad.fillText(u.number,gx((a+d)/2),gz((c+f)/2)+3)}rad.strokeStyle='#26383e';rad.lineWidth=1.65;rad.strokeRect(gx(-p.width/2),gz(-p.depth/2),p.width*s,p.depth*s);for(const q of p.walls){rad.beginPath();rad.moveTo(gx(q.a.x),gz(q.a.z));rad.lineTo(gx(q.b.x),gz(q.b.z));rad.stroke()}for(const q of p.doors){if(q.kind!=='entry')continue;rad.fillStyle='#ddbd72';rad.beginPath();rad.arc(gx(q.x),gz(q.z),1.6,0,7);rad.fill()}rad.fillStyle='#d5efd7';rad.fillRect(gx(p.elevator.x)-3,gz(p.elevator.z)-3,6,6);rad.save();rad.translate(gx(h.x-b.x),gz(h.z-b.z));rad.rotate(-hero.rotation.y+Math.PI);rad.beginPath();rad.moveTo(0,-5);rad.lineTo(3,4);rad.lineTo(-3,4);rad.closePath();rad.fillStyle='#fff';rad.fill();rad.restore();rad.restore();rad.textAlign='center';rad.font='bold 10px system-ui';rad.fillStyle='#f0ead9';rad.fillText('F'+(indoor.floor+1),60,11);return}rad.fillStyle='#163744';rad.fillRect(0,0,120,120);rad.save();rad.translate(60,60);rad.rotate(viewYaw);rad.translate(-h.x*k,-h.z*k);rad.drawImage(radarBase,(-WEST-12)*k,(-NORTH-12)*k,radarBase.width*k,radarBase.height*k);if(G.factions?.overlay!==false){for(const q of G.factions?.territories?.()||[]){if(!q.color&&!q.contested)continue;const [x,z,x2,z2]=q.bounds;if(h.x<x-85||h.x>x2+85||h.z<z-85||h.z>z2+85)continue;rad.fillStyle=(q.color||'#f5d88b')+'45';rad.fillRect(x*k,z*k,(x2-x)*k,(z2-z)*k);rad.strokeStyle=q.color||'#f5d88b';rad.lineWidth=1;if(q.contested)rad.setLineDash([3,2]);rad.strokeRect(x*k,z*k,(x2-x)*k,(z2-z)*k);rad.setLineDash([])}}const route=G.nav?.path||[];if(route.length>1){rad.beginPath();route.forEach(([x,z],i)=>i?rad.lineTo(x*k,z*k):rad.moveTo(x*k,z*k));rad.strokeStyle='#bf78ff';rad.lineWidth=3;rad.lineJoin='round';rad.stroke()}const search=G.callouts?.marker();if(search){rad.fillStyle='#f1c26b30';rad.strokeStyle='#f1c26b';rad.lineWidth=1.5;rad.beginPath();rad.arc(search.x*k,search.z*k,search.radius*k,0,7);rad.fill();rad.stroke()}if(G.zone&&Number.isFinite(G.zone.x+G.zone.z+G.zone.r)){const z=G.zone;rad.fillStyle='#ff2a3c33';rad.strokeStyle='#ff596b';rad.lineWidth=1.25;rad.beginPath();rad.arc(z.x*k,z.z*k,z.r*k,0,7);rad.fill();rad.stroke()}rad.restore();
 for(const p of Object.values(PLACES))if(p.door)pt(p.door.x,p.door.z,p.c,2.5);for(const b of G.businessDirectory?.locations||[]){if(b.placeId||((b.x-h.x)**2+(b.z-h.z)**2)>66**2)continue;pt(b.x,b.z,b.color,b.ownership==='independent'?1.7:3)}for(const m of G.blips||[])pt(m.x,m.z,m.c,2.8);const goal=G.nav?.target;if(goal)pt(goal.x,goal.z,'#ffd35c',4,true);const available=G.nav?.missionTarget;if(available?.available)pt(available.x,available.z,available.color||'#ffd35c',3.6,false);for(const w of G.nav?.list||[])pt(w.x,w.z,'#bf78ff',3.5,true);
 rad.save();rad.translate(60,60);rad.rotate(Math.PI-((G.car?.g||G.ride?.g||hero).rotation.y-viewYaw));rad.fillStyle='#fff';rad.strokeStyle='#172129';rad.lineWidth=1.5;rad.beginPath();rad.moveTo(0,-7);rad.lineTo(5,5);rad.lineTo(0,2);rad.lineTo(-5,5);rad.closePath();rad.fill();rad.stroke();rad.restore();rad.restore();rad.fillStyle='#e7f3e8';rad.font='bold 10px system-ui';rad.textAlign='center';rad.fillText('N',60+50*Math.sin(viewYaw),60-50*Math.cos(viewYaw)+3)}
/* ---------- loop ---------- */
let h7Scan=0,nearH7=[];const h7Point=new T.Vector3();
let last=performance.now(),t=0,saveT=0,lastHud='',lastMission='';const cam=new T.Vector3();
// Indoor cameras use the same solid room/door envelope as movement, a short
// shoulder distance and a true vertical ceiling. Do not let smoothing jump
// through a wall on a floor change or let a scripted camera escape the building.
function interiorContext(at){
 if(G.car||G.ride||!G.playing)return null;
 const upper=G.habitatFloors?.cameraRoom?.();if(upper&&Math.abs(at.x-upper.x)<upper.w+.2&&Math.abs(at.z-upper.z)<upper.d+.2&&Math.abs((at.y||0)-upper.y)<upper.ceilingHeight)return upper;
 const m=rooms.find(q=>q.physical&&q.g?.parent&&q.g.visible&&Math.abs(at.x-q.x)<q.w-.05&&Math.abs(at.z-q.z)<q.d-.05&&(at.y??0)<1.45);
 if(!m)return null;const e=G.habitatFloors?.registered?.get(m.id)||[...(G.habitatFloors?.registered?.values?.()||[])].find(e=>e.m===m);
 const rear=G.cityStoreRooms?.rearDoor?.(m),front={x:m.entry?.x??m.x,z:m.entry?.z??m.z+m.d,open:!!m.open},exit=rear&&Math.hypot(at.x-rear.x,at.z-rear.z)<Math.hypot(at.x-front.x,at.z-front.z)?rear:front;
 return{glassView:!!m.glassView,x:m.x,z:m.z,w:m.w,d:m.d,y:m.y||0,ceilingHeight:m.ceilingHeight||3.1,open:!!exit.open,exit:{x:exit.x,z:exit.z},solids:m.solids||[],doors:[...(e?.ground?.doors||[]),...(G.cityStoreRooms?.doorsFor?.(m)||[]),...(m.homeUnit?[{x:m.x,z:m.homeUnit.wallZ,w:2.4,axis:'x',open:m.homeUnit.open}]:[]),...(m.familyDoors||[])],floor:e?.ground};
}
const indoorBlocked=(r,x,z,pad=.16)=>Math.abs(x-r.x)>r.w-pad||Math.abs(z-r.z)>r.d-pad||r.solids?.some(o=>Math.abs(x-o.x)<o.w+pad&&Math.abs(z-o.z)<o.d+pad)||r.doors?.some(d=>G.habitatFloors?.doorBlocks?.(d,x,z,pad));
// One camera owner during a scene; gameplay follow/aim/first-person never runs
// before this pass. Every sightline and interpolated move is collision checked.
G.cinematicShot=(dt,key,actor,{heading=0,range=3.5,height=2.25,lookHeight=1.45,worldPoint=null}={})=>{
 const at=worldPoint||actor?.getWorldPosition(new T.Vector3())||hero.getWorldPosition(new T.Vector3()),room=interiorContext(at),look=new T.Vector3(at.x,at.y+lookHeight,at.z),lo=room&&!room.roof?room.y+.25:WATER_Y+.35,hi=room&&!room.roof?room.y+room.ceilingHeight-.25:Infinity;
 look.y=clamp(look.y,lo,hi);
 // A camera has volume, not just an eye point. Leave enough clearance for its
 // near-plane corners and clip the whole boom against the indoor envelope,
 // persistent building collision and actual terrain slope before moving it.
 const pad=.28,blockedPoint=p=>{if(p.y<lo||p.y>hi)return true;if(room&&!room.roof)return !!indoorBlocked(room,p.x,p.z,pad);if(inExpansion(p.x,p.z)&&p.y<landHeight(p.x,p.z)+.32)return true;return blocked(p.x,p.z,pad,at.y)};
 const prior=cinemaShot,changed=!prior||prior.key!==key||prior.focus.distanceTo(at)>12;
 const bearing=changed?heading:prior.bearing+Math.atan2(Math.sin(heading-prior.bearing),Math.cos(heading-prior.bearing))*(1-Math.exp(-dt*5));
 let chosen=chooseShot({x:look.x,y:look.y,z:look.z},{heading:bearing,range,height:at.y+height,previousHeading:changed?bearing:prior.heading,blocked:blockedPoint,low:lo,high:hi});
 // If a face is near a counter/closed doorway, use a slightly tighter-volume
 // camera as a last resort. The near plane is only .08 during cinema.
 if(!chosen){const compact=p=>{if(p.y<lo||p.y>hi)return true;if(room&&!room.roof)return !!indoorBlocked(room,p.x,p.z,.10);return blocked(p.x,p.z,.10,at.y)||inExpansion(p.x,p.z)&&p.y<landHeight(p.x,p.z)+.2};chosen=chooseShot({x:look.x,y:look.y,z:look.z},{heading:bearing,range:Math.min(range,1.25),height:at.y+height,previousHeading:changed?bearing:prior.heading,blocked:compact,low:lo,high:hi});if(!chosen){
   // An actor may be posed partly inside furniture (e.g. a hospital bed).
   // Never leave a previous shot trapped in that object: find a nearby safe eye.
   let safe=null;const baseY=clamp(at.y+1.68,lo,hi);for(const radius of [0,.28,.56,.9,1.3,1.9,2.6,3.4,4.5]){for(let i=0;i<16;i++){const a=bearing+i*Math.PI/8,p=new T.Vector3(at.x+Math.sin(a)*radius,baseY,at.z+Math.cos(a)*radius);if(!compact(p)){safe=p;break}}if(safe)break}if(safe){camera.position.copy(safe);if(safe.distanceTo(look)>.25)camera.lookAt(look);else camera.lookAt(safe.x+Math.sin(bearing+Math.PI)*4,safe.y,safe.z+Math.cos(bearing+Math.PI)*4)}cinemaShot=null;return !!safe}
  camera.position.set(chosen.position.x,chosen.position.y,chosen.position.z);camera.lookAt(look);cinemaShot={key,focus:at.clone(),look:look.clone(),heading:chosen.heading,bearing};return true}
 const desired=new T.Vector3(chosen.position.x,chosen.position.y,chosen.position.z);
 // Follow actor translation, then smooth the relative boom. Contract quickly when
 // an obstruction appears, extend gradually after passing it. This avoids a
 // chase camera racing backward and forward every time a vehicle passes a wall.
 let position=desired;
 if(!changed){const carried=camera.position.clone().add(at.clone().sub(prior.focus)),oldRange=carried.distanceTo(look),newRange=desired.distanceTo(look),valid=q=>!blockedPoint(q)&&segmentClear(look,q,blockedPoint,.12,.02);
  if(valid(carried)){const smooth=transitionShot(carried,desired,newRange<oldRange?dt*3:dt*.72,blockedPoint);position=valid(smooth)?smooth:desired}
  else if(valid(camera.position)){const smooth=transitionShot(camera.position,desired,dt*3,blockedPoint);position=valid(smooth)?smooth:desired}
 }
 camera.position.copy(position);
 camera.lookAt(look);cinemaShot={key,focus:at.clone(),look:look.clone(),heading:chosen.heading,bearing};G.hero.visible=true;return true;
};
function genericShot(dt){const c=G.cine;if(!c)return;
 c.t+=dt;if(c.view?.(dt,c)){if(c.t>=c.dur)G.endCine?.();return}const actor=c.focusHero?hero:G.arrestScene?.actor,worldPoint=actor?null:new T.Vector3(c.x,0,c.z),f=actor?.rotation?.y||0;
 G.cinematicShot(dt,c.focusHero?'generic-hero':'generic-arrest',actor,{heading:f+.72+c.t*.10,range:Math.max(2.65,5.5-c.t*.24),height:Math.max(2.1,3.2-c.t*.11),lookHeight:1.45,worldPoint});
 if(c.t>=c.dur)G.endCine?.()
}
let interiorEye=false,avatarRecoveries=0;
function indoorFollow(r,at,dt,lookYaw,lookPitch,distance){
 const eye=at.y+1.72,vertical=clamp(lookPitch,-.40,.54),lo=r.y+.26,hi=r.y+r.ceilingHeight-.23;
 if(G.firstPerson&&!G.heroDown&&!G.ragdoll?.bodies?.has(hero)&&!G.firstPersonView){camera.position.set(at.x,clamp(eye,lo,hi),at.z);const v=clamp(lookPitch,-1.10,1.10);camera.lookAt(at.x+Math.sin(lookYaw)*15,eye+Math.sin(v)*15,at.z+Math.cos(lookYaw)*15);return;}
 const fx=Math.sin(lookYaw),fz=Math.cos(lookYaw),max=r.elevator?.60:Math.min(4.9,Math.max(1.05,distance*.72)),base=2.12;
 let bx=fx,bz=fz;const clearance=(x,z)=>{for(let v=.12;v<=max;v+=.12)if(indoorBlocked(r,at.x+x*v,at.z+z*v,.20))return Math.max(.10,v-.18);return max};let d=clearance(fx,fz);
 // Near a wall, try a shoulder angle before shrinking the camera into the body.
 if(d<1.75&&!r.elevator){for(const offset of [.55,-.55,1.0,-1.0,1.45,-1.45]){const x=Math.sin(lookYaw+offset),z=Math.cos(lookYaw+offset),candidate=clearance(x,z);if(candidate>d+.2){d=candidate;bx=x;bz=z}if(d>=2.5)break}}
 cam.set(clamp(at.x+bx*d,r.x-r.w+.22,r.x+r.w-.22),clamp(at.y+base+Math.sin(vertical)*d*.55,lo,hi),clamp(at.z+bz*d,r.z-r.d+.22,r.z+r.d-.22));
 // A freely interpolated camera may cross an orthogonal wall even though both
 // endpoints are safe. Test the whole short segment, then snap if obstructed.
 let canLerp=camera.position.y>lo&&camera.position.y<hi&&camera.position.distanceTo(cam)<3.5&&!indoorBlocked(r,camera.position.x,camera.position.z,.18);
 if(canLerp){for(let k=.2;k<=1;k+=.2)if(indoorBlocked(r,camera.position.x+(cam.x-camera.position.x)*k,camera.position.z+(cam.z-camera.position.z)*k,.18)){canLerp=false;break}}
 if(canLerp)camera.position.lerp(cam,1-Math.exp(-dt*17));else camera.position.copy(cam);
 if(d<.45){camera.position.set(at.x,clamp(eye,lo,hi),at.z);camera.lookAt(at.x-fx*9,eye+Math.sin(vertical)*6,at.z-fz*9);if(!G.cine){hero.visible=false;interiorEye=true;}}
 else camera.lookAt(at.x,at.y+1.15,at.z);
}
const cameraRay=new T.Vector3();
function sealCamera(r,at){if(!r)return;const lo=r.y+.21,hi=r.y+r.ceilingHeight-.20,prev=camera.position.clone();camera.getWorldDirection(cameraRay);
 const y=r.y>1.45&&prev.y<r.y-.5&&prev.y>.3&&prev.y<3.9?prev.y+r.y:prev.y;camera.position.set(clamp(prev.x,r.x-r.w+.20,r.x+r.w-.20),clamp(y,lo,hi),clamp(prev.z,r.z-r.d+.20,r.z+r.d-.20));
 if(indoorBlocked(r,camera.position.x,camera.position.z,.12)){const ey=clamp(at.y+1.75,lo,hi);camera.position.set(at.x,ey,at.z)}
 if(camera.position.distanceToSquared(prev)>.00001)camera.lookAt(camera.position.clone().add(cameraRay));
}
G.interiorContext=interiorContext;
const finiteCash=()=>Math.max(0,Math.round(Number(G.s.cash)||0)).toString().padStart(6,'0');
// Account for slower devices without allowing large physics leaps after backgrounding.
// Movement and vehicle routing already use swept steps and can handle a 100 ms tick.
const frameHealth=createFrameHealth({report:(info,error)=>{console.error('Maverick City world fault',info,error);window.UreoelhGameErrors?.record({stage:info.stage,message:info.name+': '+info.message,error});window.dispatchEvent(new CustomEvent('city:frame-error',{detail:info}))}});G.frameHealth=frameHealth;const worldTimers=createWorldTimers();G.deferWorld=(ms,fn)=>worldTimers.defer(G.s,ms,fn);G.cancelWorld=id=>worldTimers.cancel(id);
let orphanSince=null;
function recoverOrphan(now){
 const visible=id=>{const e=$(id);return !!e&&!e.hidden&&e.style.display!=='none'};
 if(document.hidden||!orphanedSimulation(G,visible)){orphanSince=null;return}
 if(orphanSince===null){orphanSince=now;return}if(now-orphanSince<700)return;
 orphanSince=null;G.paused=false;G.playing=true;G.resetMovement?.();G.cityAudio?.setScene?.('game');frameHealth.recoveredOrphan();console.warn('Maverick City recovered an orphaned pause; no pause owner was active.')
}
function executeFrame(now){recoverOrphan(now);const offlinePaused=!G.onlineMode&&G.paused&&!G.minigameActive&&(!G.playing||$('mvpause')?.hidden===false||$('bigmap')?.hidden===false),elapsed=offlinePaused?0:Math.max(0,(now-last)/1000),dt=Math.min(.1,elapsed),clockDt=elapsed<=1?elapsed:dt;last=now;t+=dt;

G.syncCinematic();const canWalk=G.playing&&!G.aircraft?.active&&!G.pauseOverlayOpen&&!G.onlinePanelOpen&&!G.cinematicInputLocked()&&!G.minigameActive&&!G.paused&&!G.heroDown&&!G.ragdoll?.bodies?.has(hero)&&$('panel').hidden&&!G.car&&!G.ride&&!G.ferry?.tripActive&&!G.boats?.active&&!G.doorBusy&&!G.fixtureBusy&&!G.wheelOpen&&!G.phoneOpen&&!G.carjack?.active;
 heroMotion.controlled=canWalk; if(!canWalk){clearHeroMotion();clearRun()}
 if(G.playing&&!offlinePaused&&!G.cine&&!G.minigameActive){const x=joy.x+(keys.d?1:0)-(keys.a?1:0),y=joy.y+(keys.s?1:0)-(keys.w?1:0),len=Math.hypot(x,y),cover=canWalk?G.coverInput?.({x,y,len,hero,yaw}):null,moving=canWalk&&(Number.isFinite(cover?.amount)?cover.amount>.02:len>.15);
  if(canWalk){
   const h=hero.position,q=heroMotion,fp=!!G.firstPerson,sign=fp?-1:1,boost=clamp(Number(G.gameBuffs?.speedScale?.())||1,.35,3),injuryValue=Number(G.injury?.moveScale?.(hero)??1),injury=clamp(Number.isFinite(injuryValue)?injuryValue:1,.12,1);
   if(q.lastX!==null&&(Math.hypot(h.x-q.lastX,h.z-q.lastZ)>2.5||Math.abs(h.y-q.lastY)>1.4))clearHeroMotion();
   const water=isWater(h.x,h.z),crouched=!!hero.userData.coverCrouch||Number(cover?.speedScale)<.65,sprint=G.isRunning()&&!water&&!crouched,sensitivity=clamp(Number(G.s.settings?.moveSensitivity)||1,.5,1.8),cap=(water?2.7:sprint?6.8:2.9)*sensitivity*(G.s.settings?.mods?.superSpeed?1.8:1)*boost*injury*clamp(Number(cover?.speedScale)||1,.1,1.5),amount=moving?Math.min(1,Number.isFinite(cover?.amount)?Math.max(0,cover.amount):Math.max(.14,(len-.12)/.88)):0;
   const dx=Number.isFinite(cover?.dx)?clamp(cover.dx,-1,1):len>.15?sign*(x*Math.cos(yaw)+y*Math.sin(yaw))/len:0,dz=Number.isFinite(cover?.dz)?clamp(cover.dz,-1,1):len>.15?sign*(y*Math.cos(yaw)-x*Math.sin(yaw))/len:0;
   // Foot movement follows a smoothly changing heading and brakes into sharp reversals.
   // Aiming, first-person and cover approach can still strafe independently.
   const motionDt=Math.min(.18,elapsed),freeHeading=!fp&&!G.aiming&&!cover&&!water;
   let tx=dx*cap*amount,tz=dz*cap*amount;
   if(freeHeading&&moving){const want=Math.atan2(dx,dz);if(q.heading===null||q.speed<.15)q.heading=want;let turn=angleDiff(want,q.heading);const rate=sprint?5.2:8.5;q.heading+=clamp(turn,-motionDt*rate,motionDt*rate);const turnBrake=.34+.66*Math.max(0,Math.cos(turn));tx=Math.sin(q.heading)*cap*amount*turnBrake;tz=Math.cos(q.heading)*cap*amount*turnBrake;}else if(moving)q.heading=Math.atan2(dx,dz);
   const reversing=moving&&q.speed>.5&&(q.vx*dx+q.vz*dz)<0,accel=q.airborne?2.4:moving?(reversing?9.5:sprint?5.2:6.8):9.0,alpha=1-Math.exp(-motionDt*accel);q.vx+=(tx-q.vx)*alpha;q.vz+=(tz-q.vz)*alpha;if(!moving&&Math.hypot(q.vx,q.vz)<.06){q.vx=q.vz=0;q.heading=null}
   const ox=h.x,oz=h.z;if(q.airborne)h.y=q.groundY;if(motionDt>0&&Math.hypot(q.vx,q.vz)>.001)move(h,q.vx*motionDt,q.vz*motionDt);if(inExpansion(h.x,h.z)&&!isWater(h.x,h.z)&&!G.countyUpperHero?.())h.y=landHeight(h.x,h.z);if(q.airborne){q.groundY=h.y;q.jumpV-=12.4*motionDt;q.jumpOffset=Math.max(0,q.jumpOffset+q.jumpV*motionDt);if(q.jumpOffset<=0&&q.jumpV<=0){q.airborne=false;q.jumpV=0}if(isWater(h.x,h.z)){q.airborne=false;q.jumpV=q.jumpOffset=0}h.y=q.groundY+q.jumpOffset;}
   const distance=Math.hypot(h.x-ox,h.z-oz),actual=motionDt>0?distance/motionDt:0;q.speed+=(actual-q.speed)*(1-Math.exp(-motionDt*12));if(actual<.04&&!moving&&q.speed<.09)q.speed=0;
   if(motionDt>0){if(Math.abs(h.x-ox)<.0001)q.vx=0;if(Math.abs(h.z-oz)<.0001)q.vz=0}
   const gaze=fp?yaw:yaw+Math.PI,looking=angleDiff(gaze,hero.rotation.y),turnTarget=moving?(fp||G.aiming?gaze:freeHeading?q.heading:Math.atan2(dx,dz)):G.aiming?gaze:fp&&Math.abs(looking)>1.05?gaze-Math.sign(looking)*.72:null;
   let turnStep=0;if(turnTarget!==null){const diff=angleDiff(turnTarget,hero.rotation.y);turnStep=clamp(diff*(1-Math.exp(-motionDt*(moving?10:4.5))),-motionDt*8.2,motionDt*8.2);hero.rotation.y+=turnStep}
   q.turnRate+=(turnStep/Math.max(.016,motionDt)-q.turnRate)*(1-Math.exp(-motionDt*9));
   q.sprintBlend+=((sprint?clamp((q.speed-2.6)/2.5,0,1):0)-q.sprintBlend)*(1-Math.exp(-motionDt*9));
   q.lastX=h.x;q.lastZ=h.z;q.lastY=h.y;q.travel+=distance;q.simTime+=motionDt;if(!q.airborne)q.phase+=distance*Math.PI*2/h7Stride(q.sprintBlend);q.idle=q.speed<.12?q.idle+motionDt:0;
   walkH7(hero,q.speed>.09,t,9,{speed:q.speed,phase:q.phase,dt:motionDt,sprint:sprint&&!water,sprintBlend:q.sprintBlend,turnRate:q.turnRate,airborne:q.airborne,jumpV:q.jumpV});
  }else if(!G.cinematicInputLocked()&&!G.car&&!G.ride&&!G.heroDown&&!G.ragdoll?.bodies?.has(hero)&&!G.doorBusy&&!G.fixtureBusy)walk(hero,false,t);
  G.cameraYaw=yaw;G.cameraPitch=pitch;G.s.clock=advanceClock(G.s.clock,clockDt,G.s.settings?.mods?.fastClock);G.action=null;worldTimers.tick(G.s,dt,(fn,id)=>frameHealth.hook(fn,'timer-'+id,[],now));for(let i=0;i<G.hooks.length;i++)frameHealth.hook(G.hooks[i],i,[dt,t],now);
  const side=G.side?.blips?.()[0],main=G.objective.at&&PLACES[G.objective.at],goal=side||main?.door||(Number.isFinite(G.objective.x)&&Number.isFinite(G.objective.z)?G.objective:null);beacon.visible=false;
  if((saveT+=dt)>8){saveT=0;save()}if((sayT-=dt)<0)$('say').hidden=true;
  $('act').textContent=G.aircraft?.active?'Throttle':G.ride?'Exit ride':G.action?.label?(G.action.label+(G.action.detail?' · '+G.action.detail:'')):'Action';
  const date=G.calendar.now();const hudHTML=`<div class="clock">${date.time}</div><div class="calendar" style="font:700 10px system-ui">${date.weekday} ${date.dateKey}</div><div class="money">Cash $${finiteCash()} · Bank $${Math.max(0,Math.floor(Number(G.wallet?.totals?.().bank??G.s.bank)||0))}</div><div class="hp"><i style="width:${Math.max(0,Math.min(100,G.s.hp??100))}%"></i></div>${Number(G.s.armor)>0?`<div class="armor" aria-label="Armor"><i style="width:${Math.max(0,Math.min(100,Number(G.s.armor)))}%"></i></div>`:''}<div>${G.s.weapon||'Fists'}${G.weaponCatalog?.profile(G.s.weapon)?' · '+(G.s.ammoByWeapon?.[G.s.weapon]??G.s.ammo??0):''}</div>`;if(hudHTML!==lastHud){lastHud=hudHTML;$('hud').innerHTML=hudHTML}const navGoal=G.nav?.target,tracked=G.nav?.missionTarget,displayGoal=navGoal?.way?navGoal:side||(!tracked?.available?goal:null),missionLabel=navGoal?.way?navGoal.name:side?G.sideHud||'SIDE · '+(side.t||'Active task'):tracked&&!tracked.available?G.objective.text:'',missionText=missionLabel+(missionLabel&&displayGoal&&hero.position.x<500?' · '+Math.round(Math.hypot(displayGoal.x-((G.car||G.ride)?.g.position||hero.position).x,displayGoal.z-((G.car||G.ride)?.g.position||hero.position).z))+'m':'');if(missionText!==lastMission){lastMission=missionText;$('mission').textContent=missionText}}
 G.syncCinematic();G.weaponScope?.update();interiorEye=false;
 const at=G.car?G.car.g.position:(G.ride?G.ride.g.position:hero.position),interior=interiorContext(at);
 if(G.cinematicActive()){
  if(camera.near!==.08){camera.near=.08;camera.updateProjectionMatrix()}
  if(G.cinematicQuestion?.active)G.cinematicQuestion.view(dt);else if(G.cine)genericShot(dt);else if(G.storySceneActive)G.storyCinematic?.view?.(dt);else G.chapterOneCinematic?.view?.(dt);
 }else{
  looked-=dt;if((G.car||G.ride)&&looked<=0){const want=(G.car||G.ride).g.rotation.y+(G.firstPerson?0:Math.PI);yaw+=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw))*Math.min(1,dt*3)}G.cameraYaw=yaw;const near=G.firstPersonView?.active?.()?.045:interior?.elevator ? .06 : interior ? .09 : .5;if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}if(G.aircraft?.cameraView?.(dt)){}else if(G.airport?.cameraView?.(dt)){}else if(G.firstPersonView?.camera(dt,at,yaw,pitch,interior)){}else if(interior&&!interior.roof)indoorFollow(interior,at,dt,yaw,pitch,zoom);else if(G.firstPerson&&!G.firstPersonView&&!G.car&&!G.ride&&!G.heroDown){const eye=G.swim?Math.max(WATER_Y+.12,at.y+(G.swim==='moving'?.9:1.62)):at.y+1.62;cam.set(at.x,eye,at.z);camera.position.lerp(cam,1-Math.exp(-dt*16));camera.lookAt(at.x+Math.sin(yaw)*24,eye+Math.sin(pitch)*24,at.z+Math.cos(yaw)*24)}else{const riding=!!(G.car||G.ride),footFollow=!riding&&!G.swim&&!G.heroDown;let d=Math.max(4,zoom+(riding?4:footFollow?-1.7:0));const flat=Math.cos(pitch);for(let scan=1.1;scan<=d;scan+=.45){if(blocked(at.x+Math.sin(yaw)*scan*flat,at.z+Math.cos(yaw)*scan*flat,.6,at.y)){d=Math.max(1.1,scan-.55);break}}cam.set(at.x+Math.sin(yaw)*d*flat,Math.max(WATER_Y+.5,at.y+2.4+Math.sin(pitch)*d),at.z+Math.cos(yaw)*d*flat);if(camera.position.distanceTo(cam)>45||blocked(camera.position.x,camera.position.z,.4,at.y))camera.position.copy(cam);else camera.position.lerp(cam,1-Math.exp(-dt*9));camera.lookAt(at.x,(G.swim?WATER_Y+.3:at.y+(footFollow?1.70:2.4))+Math.max(0,-pitch)*18,at.z)}
  if(G.playing&&!G.minigameActive&&!G.airport?.tripActive&&!G.aircraft?.active){G.view?.(dt,at,yaw,pitch);G.h7Mirror?.view?.(dt)}
  if(G.minigameView)G.minigameView(dt,t);else if(interior&&!interior.roof&&!G.airport?.tripActive&&!G.aircraft?.active)sealCamera(interior,at);
  if(inExpansion(camera.position.x,camera.position.z)&&!G.swim&&!interior)camera.position.y=Math.max(camera.position.y,landHeight(camera.position.x,camera.position.z)+.35);
  radar();
 }
 cull();
 // The same H7 details animate during regular play, physics, vehicle rides and live scenes.
 if(!offlinePaused&&(h7Scan-=dt)<=0){h7Scan=.3;const at=(G.car?.g||G.ride?.g||G.hero).position;nearH7=[];const candidates=new Set((G.people||[]).map(n=>n.g));for(const o of scene.children)if(o.h7)candidates.add(o);for(const o of candidates){if(!o?.h7||o===hero||!o.visible||!o.parent)continue;const p=o.getWorldPosition(h7Point);const near=Math.hypot(p.x-at.x,p.z-at.z)<Math.max(32,G.renderBudget?.limits?.actor||24)&&Math.abs(p.y-at.y)<8;if(near)nearH7.push(o);else for(const d of o.h7.detail)d.visible=false}}
 const held=!G.car&&!G.ride&&!G.swim&&!G.heroDown&&!G.cinematicActive()&&G.s.weapon!=='Fists'?G.s.weapon:'';
 if(!offlinePaused){tickH7(hero,t,dt,{hero:true,held,strike:Math.max(0,(G.h7StrikeUntil||0)-t),shot:G.recoil||0,seated:!!(G.car||G.ride),look:canWalk&&!G.swim&&!G.range?.active?{yaw:angleDiff((G.firstPerson?yaw:yaw+Math.PI),hero.rotation.y),pitch:G.firstPerson?pitch:Math.min(.38,Math.max(-.32,-pitch*.35))}:null,motion:canWalk?heroMotion:null,aiming:!!G.aiming});for(const g of nearH7)tickH7(g,t,dt,{seated:g.parent?.isGroup&&g.parent!==scene&&g.legs.every(l=>l.rotation.x<-.9)});
 G.h7Time=t;G.firstPersonView?.update(dt,t)}
 // Third-person body visibility can be lost on a tight indoor camera fallback.
 // Treat intentional hiding as frame-local state; never reparent or revive actors.
 const showAvatar=shouldShowAvatar({playing:G.playing,firstPerson:G.firstPersonView?.active?.()&&!G.cinematicActive(),interiorEye,transit:!!G.aircraft?.active||!!G.metroRideActive?.()||!!G.airport?.tripActive,medical:!!G.emergencyServices?.playerWaiting&&G.hero.visible===false,switching:G.switchingWorld,cinematic:G.cinematicActive()});
 if(showAvatar&&hero.parent&&hero.visible===false){hero.visible=true;avatarRecoveries++}
 if(!offlinePaused){sea.material.map.offset.set(t*.009,t*.004);foam.material.opacity=.13+Math.sin(t*1.2)*.035}draw()}
let frameSweep=0,frameGeneration=0,frameRaf=0,frameTimer=null;
function scheduleFrame(delay=0){
 const generation=frameGeneration,queue=()=>{frameTimer=null;if(generation!==frameGeneration||G.switchingWorld)return;
  frameRaf=requestAnimationFrame(function cityScheduledFrame(now){if(generation!==frameGeneration)return;frameRaf=0;frame(now)});
 };if(delay>0)frameTimer=setTimeout(queue,delay);else queue()
}
function restartFrame(){
 frameGeneration++;if(frameTimer!==null){clearTimeout(frameTimer);frameTimer=null}if(frameRaf){cancelAnimationFrame(frameRaf);frameRaf=0}
 G.resetMovement?.();G.resetVehicleInput?.();last=performance.now();scheduleFrame()
}
function frame(now){frameHealth.frameStart(now);let delay=0;const begin=performance.now();frameProfiler.frame(now,G.playing&&!G.paused&&!G.phoneOpen&&!document.hidden);try{executeFrame(now);frameProfiler.sampleCPU(performance.now()-begin);frameHealth.frameComplete(now);if(++frameSweep%180===0)frameHealth.clean(G.hooks)}catch(error){delay=frameHealth.frameFailed(error,now)}finally{if(!G.switchingWorld)scheduleFrame(delay)}}
const recoveryNote=(message,stage='watchdog')=>{console.warn('Maverick City recovery:',message);window.UreoelhGameErrors?.record({stage,message})};
function stableRecoveryPoint(){
 if(!G.started||!G.playing||G.onlineMode||G.paused||G.switchingWorld||G.cinematicActive()||G.minigameActive||G.missionResultOpen||G.phoneOpen||G.wheelOpen||!$('panel').hidden||G.heroDown||G.s.hp<=0||G.ride||G.swim||G.carjack?.active||G.doorBusy||G.fixtureBusy||G.airport?.tripActive||G.ferry?.tripActive||G.boats?.active||G.metroRideActive?.()||G.emergencyServices?.playerWaiting||G.station?.inCustody||G.cityLandmarks?.inside||G.habitat?.inside||G.habitatFloors?.active||G.car?.dead||G.car?.sinking||G.car?.ks)return null;
 const p=(G.car?.g||hero).position;if(!Number.isFinite(p.x+p.y+p.z)||p.x>=500||!isOutside(p.x,p.z)||isWater(p.x,p.z)||blocked(p.x,p.z,.4,p.y)||interiorContext(p))return null;return p
}
function captureRecovery(){
 const p=stableRecoveryPoint();if(!p)return false;
 const health=frameHealth.snapshot();if(health.coreFailures||health.backoff.length||!health.complete)return false;
 G.captureCardinalCrew?.();
 const state={...G.s,x:p.x,z:p.z,lastOutside:{x:p.x,z:p.z},homeProjectVersion:1,objective:{...G.objective},law:G.captureLawState?.()??G.s.law};delete state.habitatFloor;
 const rows=[];for(const n of G.residentAI?.active||G.people||[]){const q=n.g?.position;if(rows.length>=96)break;if(!Number.isInteger(n.rid)||!q||n.dead||n.down||n.vehicle||n.activityOverride||n.g.parent!==G.scene||!n.g.visible||!Number.isFinite(q.x+q.y+q.z)||q.x>=500||!isOutside(q.x,q.z)||isWater(q.x,q.z)||blocked(q.x,q.z,.36,q.y)||G.s.population?.[n.rid]?.homeVisit)continue;rows.push({id:n.rid,x:q.x,z:q.z})}
 const snapshot=makeSafeCheckpoint({state,epoch:G.s.recoveryEpoch,residents:rows});if(!snapshot||!recoveryStore.capture(snapshot))return false;lastRecoveryCheckpoint={id:snapshot.id,at:snapshot.at,residents:snapshot.residents.length};return true
}
function boundedReload(){
 const marker=recoveryStore.prepare({epoch:G.s.recoveryEpoch,checkpointId:lastRecoveryCheckpoint?.id,autosave:citySlots.autosave()});
 if(!marker){recoveryNote('No valid local checkpoint or reload budget; leaving the current world intact.','recovery');return}
 recoveryNote('Reloading once from '+(marker.mode==='checkpoint'?'the last known-good checkpoint.':'the existing autosave.'),'recovery');window.UreoelhGameErrors?.flush();G.switchingWorld=true;G.cityAudio?.setScene?.('menu');try{location.reload()}catch(error){G.switchingWorld=false;G.cityAudio?.setScene?.('game');restartFrame();recoveryNote('Local reload could not start; current autosave retained.','recovery')}
}
const watchdog=createHeartbeatWatchdog({onCapture:captureRecovery,onSoft:restartFrame,onFallback:boundedReload,onLog:recoveryNote});
function checkWatchdog(){const h=frameHealth.snapshot();watchdog.tick({enabled:G.started&&G.playing&&!G.paused&&!G.minigameActive&&!G.switchingWorld&&!G.onlinePanelOpen&&!document.hidden,world:G.s,heartbeat:h.complete,faults:h.totalFaults,safe:()=>!h.backoff.length&&!h.coreFailures&&!!stableRecoveryPoint(),canFallback:!G.onlineMode&&recoveryStore.canReload()})}
setInterval(checkWatchdog,1000);document.addEventListener('visibilitychange',()=>{if(document.hidden)watchdog.tick({enabled:false,world:G.s});else checkWatchdog()});
G.recovery={stats:()=>({...watchdog.stats(),checkpoint:lastRecoveryCheckpoint?{...lastRecoveryCheckpoint}:null,reloadAvailable:!G.onlineMode&&recoveryStore.canReload()}),
 previous:()=>{const b=recoveryStore.previous();return b?{at:b.at}:null},
 restorePrevious:()=>{const b=recoveryStore.previous();return !!b&&restore(b.state)}
};

/* ---------- performance: a phone cannot draw thousands of separate boxes ---------- */
const governor=performanceGovernor(),frameProfiler=createFrameProfiler(),visualBudget=installVisualBudget(G,buildings);
let profileHUD=null;G.togglePerformanceHUD=(enabled=true)=>{if(!profileHUD){profileHUD=document.createElement('pre');profileHUD.id='cityPerformanceHud';profileHUD.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);pointer-events:none;z-index:999;background:#07101ee8;color:#a9f5c0;font:11px monospace;padding:8px;line-height:1.4;border-radius:7px;margin:0;white-space:pre';document.body.append(profileHUD)}profileHUD.hidden=!enabled;return enabled};if(new URLSearchParams(location.search).has('performance'))G.togglePerformanceHUD();
let hudProfileAt=0,historyAt=0,renderPrepMs=0;const performanceHistory=[];
G.makePerformanceReport=()=>JSON.stringify({build:'36.2',viewport:[innerWidth,innerHeight],devicePixelRatio,mobile:MOBILE_RENDER,quality:G.s.settings?.quality,frameRate:G.s.settings?.frameRate,rendererRatio:ratio,pressure:governor.level,samples:performanceHistory},null,2);
let batched=false,playT=0,drawAt=performance.now(),lastRender=-Infinity,slow=0,fast=0,ratio=Math.min(devicePixelRatio,MOBILE_RENDER?1.1:1.1),qualityTarget=ratio;
renderer.setPixelRatio(ratio);
// Settings express a user-chosen upper resolution bound; adaptive rendering may only move below it.
G.setRenderQuality=value=>{const target=Math.max(.48,Math.min(MOBILE_RENDER?(G.s.settings?.quality==='Ultra'?1.5:G.s.settings?.quality==='Low'?.85:G.s.settings?.quality==='Medium'?1.05:1.25):1.75,Number(value)||1));if(Math.abs(target-qualityTarget)<.001)return;qualityTarget=target;ratio=target;slow=fast=0;renderer.setPixelRatio(ratio)};
G.renderBudget={get pressure(){return governor.level},get limits(){return governor.limits},get averageFrameMs(){return governor.average},get avatarRecoveries(){return avatarRecoveries},get ratio(){return ratio},get target(){return qualityTarget},get framePreference(){return G.s.settings?.frameRate||'Auto'},get chunks(){return {...cullCounts}},get exterior(){return {...exteriorBudget}},get streaming(){return {scans:cullScanCount,lastMs:cullCost,maxMs:cullMaxCost,staticBatchPending:batchWork?.remaining.length||0}},get draws(){return renderer.info.render.calls},get triangles(){return renderer.info.render.triangles},get profile(){const memory=renderer.info.memory,props=G.cityPropStreaming?.stats,vb=visualBudget.stats(),interiors=rooms.filter(r=>r.g?.parent===scene&&r.g.visible).length,terrain=G.countyTerrain?.stats().active||0,weights=vb.weights,categoryCost={actors:vb.fullActors*weights.actor+vb.actors,vehicles:vb.fullVehicles*weights.vehicle+vb.vehicles,facades:vb.facades*weights.facade,props:(props?.attached||0)*weights.prop,interiors:interiors*weights.interior,terrain:terrain*weights.terrain};return {...frameProfiler.read(),...vb,categoryCost,weightedCost:Object.values(categoryCost).reduce((a,b)=>a+b,0),prepMs:renderPrepMs,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:memory.geometries,textures:memory.textures,heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,interiors,detachedInteriors:rooms.filter(r=>!r.g?.parent).length,streams:{props:props?.attached||0,pending:props?.pending||0,terrain,chunks:cullCounts.visible}}}};

/* merge the parts of the city that never move into one draw call per material */
let batchWork=null;function batch(){if(!batchWork){const keep=new Set([...towers,...buildings.flatMap(b=>b.parts||[]),...Object.values(PLACES).flatMap(p=>p.shellParts||[]),...roofs.map(r=>r.roof)]),roomGroups=new Set(rooms.map(r=>r.g));
 const statics=[...chunks.values(),...scene.children.filter(c=>c.isGroup&&!roomGroups.has(c)&&!c.position.x&&!c.position.z&&c.children.length>40)];
 const f=exteriorBudget.focus||hero.position;batchWork={keep,remaining:[...new Set(statics)].sort((a,b)=>Number(!!b.parent&&b.visible)-Number(!!a.parent&&a.visible)||Math.hypot((a.cx??a.position.x)-f.x,(a.cz??a.position.z)-f.z)-Math.hypot((b.cx??b.position.x)-f.x,(b.cz??b.position.z)-f.z))};}const {keep,remaining}=batchWork,beg=performance.now();let count=0;while(remaining.length&&count++<6&&performance.now()-beg<3.0){const g=remaining.shift(),by=new Map();for(const m of g.children){if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.visible||Array.isArray(m.material)||!m.material.isMeshStandardMaterial||m.material.transparent||m.userData.cityProp||m.userData.cityMeshAwaiting||keep.has(m))continue;const k=m.geometry.uuid+m.material.uuid;(by.get(k)||by.set(k,[]).get(k)).push(m)}
  for(const list of by.values()){if(list.length<3)continue;const inst=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((m,i)=>{m.updateMatrix();inst.setMatrixAt(i,m.matrix);g.remove(m)});inst.computeBoundingSphere();g.add(inst)}}if(!remaining.length){batchWork=null;batched=true}}
/* people and cars far from the camera are skipped for this frame only, so game logic is untouched */
const skipped=[],savedSky=new T.Color(),savedFog=new T.Color();function draw(){const now=performance.now(),preference=G.s.settings?.frameRate||'Auto',interval=G.paused&&!G.onlineMode?1000/10:G.phoneOpen?1000/15:preference==='30 FPS'?1000/30:preference==='60 FPS'?1000/60:0;
 if(interval&&now-lastRender<interval-2)return;
 const ms=now-drawAt;drawAt=lastRender=now;governor.sample(ms,{active:G.playing&&!G.phoneOpen&&!G.paused&&!document.hidden,cap:preference==='30 FPS'||preference==='Auto'&&MOBILE_RENDER?30:60});
 if(G.playing&&!batched&&(playT+=Math.min(ms,100))>2500)batch();
 // Faster reaction to sustained slow frames, and recovery when performance returns.
 // Preserve Low/Medium/High/Ultra + manual resolution scale as the ceiling.
 if(G.playing&&!G.phoneOpen&&!G.paused&&!document.hidden){const q=G.s.settings?.quality||'High',floor=Math.min(qualityTarget,q==='Low'?.65:q==='Medium'?.78:q==='Ultra'?1:.90);slow=ms>45?slow+1:Math.max(0,slow-2);fast=ms<=((preference==='30 FPS'||preference==='Auto'&&MOBILE_RENDER)?36:20)?fast+1:0;
  if(slow>=12&&ratio>floor){ratio=Math.max(floor,ratio-.08);renderer.setPixelRatio(ratio);slow=fast=0}
  else if(fast>=75&&ratio<qualityTarget){ratio=Math.min(qualityTarget,ratio+.1);renderer.setPixelRatio(ratio);slow=fast=0}}
 const cx=camera.position.x,cz=camera.position.z,interior=interiorContext(G.cinematicFocus?.()||hero.position),sealed=!!interior&&!interior.roof&&exteriorBudget.draw===0;roomFill.intensity=interior&&!interior.roof?24:0;if(roomFill.intensity){const a=G.cinematicFocus?.()||hero.position;roomFill.position.set(a.x,interior.y+Math.max(1.5,interior.ceilingHeight-.35),a.z)}for(const o of scene.children){if(!o.visible)continue;if(sealed&&[land,asphalt,seabed,sea,shoreMesh,foam].includes(o)){o.visible=false;skipped.push(o);continue}if(!o.isGroup||!(o.position.x||o.position.z)||o.children.length>40)continue;const dx=o.position.x-cx,dz=o.position.z-cz,notOccupant=sealed&&o!==hero&&(Math.abs(o.position.x-interior.x)>interior.w+.5||Math.abs(o.position.z-interior.z)>interior.d+.5||Math.abs(o.position.y-interior.y)>1.65);if(notOccupant||dx*dx+dz*dz>(o.userData.airportVisual?30625:8100)){o.visible=false;skipped.push(o)}}
 const under=G.waterMotion?.depth>.8&&camera.position.y<WATER_Y;let fogNear=0,fogFar=0;if(under){savedSky.copy(scene.background);savedFog.copy(scene.fog.color);fogNear=scene.fog.near;fogFar=scene.fog.far;scene.background.set('#1c5261');scene.fog.color.set('#1c5261');scene.fog.near=4;scene.fog.far=32}const prepStart=performance.now(),restoreVisual=visualBudget.begin({focus:exteriorBudget.focus||hero.position,pressure:governor.level,interior,cinematic:G.cinematicActive?.()}),renderStart=performance.now();renderPrepMs=renderStart-prepStart;try{renderer.render(scene,camera)}finally{frameProfiler.sampleRender(performance.now()-renderStart);restoreVisual();if(G.playing&&!G.paused&&!G.phoneOpen&&now-historyAt>=1000){historyAt=now;const p=G.renderBudget.profile;performanceHistory.push({at:Math.round(now),fps:p.fps,p95:p.p95,frameMs:p.frameMs,renderMs:p.renderMs,prepMs:p.prepMs,cpuMs:p.cpuMs,draws:p.draws,triangles:p.triangles,batched:p.batched,pressure:governor.level,ratio,rooms:p.interiors,streams:p.streams,actors:p.categoryCost.actors,vehicles:p.categoryCost.vehicles});if(performanceHistory.length>45)performanceHistory.shift()}if(profileHUD&&!profileHUD.hidden&&now-hudProfileAt>850){hudProfileAt=now;const p=G.renderBudget.profile;profileHUD.textContent=`FPS ${p.fps.toFixed(1)} · p95 ${p.p95.toFixed(1)}ms · render ${p.renderMs.toFixed(1)}ms\nDraw ${p.draws} · triangles ${p.triangles} · pressure ${governor.level} · batched ${p.batched||0}\nRooms ${p.interiors} · streams ${p.streams.props}/${p.streams.terrain} · geo ${p.geometries} / tex ${p.textures}\nHeap ${p.heapMB??'n/a'} MB · chunks ${p.streams.chunks}\nProxy actor ${p.actors} · vehicle ${p.vehicles} · facade ${p.facades} · weight ${Math.round(p.weightedCost)}`;}if(under){scene.background.copy(savedSky);scene.fog.color.copy(savedFog);scene.fog.near=fogNear;scene.fog.far=fogFar}for(const o of skipped)o.visible=true;skipped.length=0}}
/* ---------- short cutscenes ---------- */
renderer.domElement.classList.add('city-render-canvas');
const cineStyle=document.createElement('style');cineStyle.textContent=`
body.city-cinematic-locked > :not(.city-render-canvas):not(script):not(style){visibility:hidden!important;pointer-events:none!important}
body.city-cinematic-locked > :not(.city-render-canvas):not(script):not(style) *{visibility:hidden!important;pointer-events:none!important}
body.city-cinematic-locked[data-cinematic-overlay="panel"] > #panel,body.city-cinematic-locked[data-cinematic-overlay="panel"] > #panel *,body.city-cinematic-locked[data-cinematic-overlay="cityLiveCinematic"] > #cityLiveCinematic,body.city-cinematic-locked[data-cinematic-overlay="cityLiveCinematic"] > #cityLiveCinematic *,body.city-cinematic-locked[data-cinematic-overlay="ksBox"] > #ksBox,body.city-cinematic-locked[data-cinematic-overlay="ksBox"] > #ksBox *,body.city-cinematic-locked[data-cinematic-overlay="cityStoryScene"] > #cityStoryScene,body.city-cinematic-locked[data-cinematic-overlay="cityStoryScene"] > #cityStoryScene *,body.city-cinematic-locked[data-cinematic-overlay="talkBox"] > #talkBox,body.city-cinematic-locked[data-cinematic-overlay="talkBox"] > #talkBox *{visibility:visible!important;pointer-events:auto!important}
body.city-cinematic-locked .city-render-canvas{pointer-events:none!important}
#cityLiveCinematic[hidden]{display:none!important}
`;document.head.append(cineStyle);
const reel=document.createElement('div');reel.className='city-cinematic-ui';reel.id='cityLiveCinematic';reel.setAttribute('role','dialog');reel.setAttribute('aria-modal','true');reel.setAttribute('aria-label','Cinematic scene');reel.hidden=true;reel.style.cssText='position:fixed;inset:0;z-index:74;display:flex;flex-direction:column;justify-content:space-between;pointer-events:auto';reel.innerHTML='<div style="height:11%;background:#000"></div><div style="background:#000;padding:14px;text-align:center;font:italic 700 17px Georgia,serif"><span></span><br><button type="button" style="background:#17262f;color:white;border:1px solid #7791a4;border-radius:6px;padding:5px 12px;margin-top:6px"><small>Skip scene</small></button></div>';document.body.append(reel);
G.cutscene=(lines,x,z)=>{G.endCine();G.resetMovement?.();G.useHeroPhysicsModel?.();hero.visible=true;document.body.classList.add('city-live-cinematic');G.cine={t:0,dur:Math.max(3,lines.length*3.1),x,z,focusHero:true};reel.hidden=false;reel.querySelector('small').textContent='Skip scene';const cap=reel.querySelector('span');cap.textContent=lines[0]||'';G.syncCinematic();G.cine.timer=setInterval(()=>{const i=Math.floor(G.cine.t/3.1);if(lines[i])cap.textContent=lines[i]},120)};
G.endCine=()=>{if(!G.cine)return;const old=G.cine;clearInterval(old.timer);G.cine=null;reel.hidden=true;document.body.classList.remove('city-live-cinematic');G.syncCinematic();old.onEnd?.()};reel.onclick=()=>G.endCine();
hero.position.set(-88,0,97);camera.position.set(-88,9,112);scheduleFrame();
requestAnimationFrame(()=>dispatchEvent(new Event('city:ready')));
let recoveryBootTries=0;function resumeWatchdogBoot(){if(ONLINE_PAGE||G.started)return;if(!G.population||!G.cityAudio||!G.residentAI){if(++recoveryBootTries<12)setTimeout(resumeWatchdogBoot,500);return}const recovered=recoveryStore.consume(citySlots.autosave());if(!recovered)return;try{begin({...fresh(),...recovered.state});$('gs').hidden=true;recoveryNote('Local recovery boot succeeded from '+recovered.mode+'. Manual save slots unchanged.','recovery');say('World recovered from '+(recovered.mode==='checkpoint'?'the last safe checkpoint':'your autosave')+'.',3)}catch(error){window.UreoelhGameErrors?.record({stage:'recovery',message:'Recovery boot failed; manual saves are intact.',error});console.error('Recovery boot failed',error);G.playing=false;G.started=false;$('gs').hidden=false}}
if(document.readyState==='complete')setTimeout(resumeWatchdogBoot,0);else addEventListener('load',()=>setTimeout(resumeWatchdogBoot,0),{once:true});addEventListener('city:ready',()=>setTimeout(resumeWatchdogBoot,350),{once:true});
if(location.search.includes('debug'))window.__city=G;
