// Visual-only coarse county geometry. No additional colliders, AI or actors.
import * as T from './vendor/three.module.js';
import {horizonHeight,biomeAt,BIOME_COLORS,features} from './city-county-terrain-core.js?v=321';
const colors=new Map(Object.entries(BIOME_COLORS).map(([k,v])=>[k,new T.Color(v)]));
const groundMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),plane=new T.PlaneGeometry(1,1);
let treeMat=null;
function billboardMaterial(){if(treeMat)return treeMat;const c=document.createElement('canvas');c.width=96;c.height=128;const g=c.getContext('2d');g.fillStyle='#76583b';g.beginPath();g.moveTo(43,127);g.lineTo(47,46);g.lineTo(51,46);g.lineTo(56,127);g.closePath();g.fill();
 // An original soft-edged evergreen / broadleaf silhouette drawn in a shared texture.
 for(let n=0;n<19;n++){const a=n*2.39996,r=(n%4)*5,x=48+Math.cos(a)*r*1.55,y=42+Math.sin(a)*r+((n%5)-2)*4;g.fillStyle=['#345a38','#426a40','#557b46','#4b7142'][n%4];g.beginPath();g.ellipse(x,y,19+(n%3)*3,22+(n%5)*2,a*.12,0,Math.PI*2);g.fill()}
 g.fillStyle='#537544';g.beginPath();g.ellipse(45,20,14,20,-.2,0,Math.PI*2);g.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;treeMat=new T.MeshBasicMaterial({map:t,alphaTest:.42,side:T.DoubleSide});
 treeMat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
 mvPosition.xy += transformed.xy * vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
 gl_Position = projectionMatrix * mvPosition;`)};treeMat.customProgramCacheKey=()=> 'county-camera-facing-cards-1';return treeMat}
export function treeCards(list,{approximate=false}={}){const trees=list.filter(q=>q.type==='tree'||q.type==='cactus'&&q.county==='verdant');if(!trees.length)return null;const mesh=new T.InstancedMesh(plane,billboardMaterial(),trees.length),obj=new T.Object3D();mesh.name='Horizon camera-facing tree cards';mesh.userData.cityVisualOnly=true;mesh.userData.countyTreeCards=true;for(const [i,f] of trees.entries()){const h=6.2*f.scale;obj.position.set(f.x,f.y+h*.5,f.z);obj.scale.set(4.5*f.scale,h,1);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=5;return mesh}
export function makeHorizonTile(tile){const group=new T.Group();group.name='County horizon '+tile.id;group.userData.countyFarTile=tile.id;group.userData.cityVisualOnly=true;const nx=Math.max(2,Math.ceil((tile.maxX-tile.minX)/16)),nz=Math.max(2,Math.ceil((tile.maxZ-tile.minZ)/16)),pos=[],rgb=[],idx=[],color=new T.Color();
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=tile.minX+(tile.maxX-tile.minX)*i/nx,z=tile.minZ+(tile.maxZ-tile.minZ)*j/nz,h=horizonHeight(x,z),b=biomeAt(x-.00001,z-.00001,true);pos.push(x,h-.12,z);color.copy(colors.get(b)||colors.get('grassland')).multiplyScalar(.85+.12*Math.sin(x*.037+z*.051));rgb.push(color.r,color.g,color.b)}
 for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const a=z*(nx+1)+x,b=a+1,c=a+nx+1,d=c+1;idx.push(a,c,b,b,c,d)}
 // Downward skirts conceal the high/low sample boundary without altering physics.
 const edge=(a,b)=>{const k=pos.length/3;for(const n of [a,b]){pos.push(pos[n*3],pos[n*3+1]-7,pos[n*3+2]);rgb.push(rgb[n*3],rgb[n*3+1],rgb[n*3+2])}idx.push(a,k,b,b,k,k+1)};
 for(let i=0;i<nx;i++){edge(i,i+1);const a=nz*(nx+1)+i;edge(a,a+1)}for(let j=0;j<nz;j++){edge(j*(nx+1),(j+1)*(nx+1));edge(j*(nx+1)+nx,(j+1)*(nx+1)+nx)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.countyOwned=true;const terrain=new T.Mesh(geo,groundMat);terrain.name='Coarse terrain silhouette';group.add(terrain);const cards=treeCards(features(tile,true).map(q=>({...q,county:tile.county})),{approximate:true});if(cards)group.add(cards);return group}
