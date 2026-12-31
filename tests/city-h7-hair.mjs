import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/city-h7.js',import.meta.url),'utf8'),specifier=source.match(/from ['"](\.\/city-h7-hair\.js[^'"]*)['"]/)[1];
const {hairGeometry}=await import(new URL(specifier,new URL('../public/city-h7.js',import.meta.url)));
import {makeH7,styleH7,H7_HAIR_STYLES} from '../public/city-h7.js';
for(const hero of [true,false])for(const style of H7_HAIR_STYLES){
 const mesh=hairGeometry(style,hero),p=mesh.attributes.position,m=mesh.morphAttributes.position,locks=mesh.userData.locks;
 assert.equal(hairGeometry(style,hero),mesh);assert.equal(locks.length,hero?48:30);assert.ok(p.count<2700);
 const capVertices=17*7;let deepest=Infinity,minFront=Infinity,maxVert=-Infinity;
 // Exclude the intentionally scalp-contacting hidden cap. Check every lock
 // vertex rather than just the lock centerline across minimum/maximum morph.
 for(let i=0;i<p.count-capVertices;i++)for(const weight of [[0,0,0],[1,0,0],[.5,.5,0],[.5,0,.5],[1,1,0],[1,0,1],[1,1,1]]){
 const x=p.getX(i)+m.reduce((n,a,j)=>n+weight[j]*a.getX(i),0),y=p.getY(i)+m.reduce((n,a,j)=>n+weight[j]*a.getY(i),0),z=p.getZ(i)+m.reduce((n,a,j)=>n+weight[j]*a.getZ(i),0);
 assert.ok(Number.isFinite(x+y+z));assert.ok(!(Math.abs(x)<.188&&Math.abs(z)<.188&&y<.209),'deep scalp intersection '+style);
 if(Math.abs(x)<.212&&z>.17){minFront=Math.min(minFront,y);assert.ok(y>=.145,'eye line intersection '+style)}
 deepest=Math.min(deepest,y);maxVert=Math.max(maxVert,y);
 }
 assert.ok(maxVert>.26&&maxVert<.44);assert.ok(deepest>-.10,style+' excessively long');
 const g=makeH7('#354245',{hero,skin:'#8d5a3b',hairColor:'#59371f',hairStyle:style});assert.equal(g.h7.hair.group.children.length,1);assert.equal(g.h7.hair.mesh.geometry,mesh);assert.equal(g.h7.profile.hairColor,'#59371f');assert.equal(g.h7.profile.hairStyle,style);
 styleH7(g,'Half-up dreads');assert.equal(g.userData.h7HairStyle,'Half-up dreads');assert.equal(g.h7.hair.group.children.length,1);assert.equal(g.h7.hair.mesh.geometry,hairGeometry('Half-up dreads',hero));assert.equal(g.h7.profile.hairColor,'#59371f');
 console.log(hero?'player':'NPC',style,locks.length,p.count,'front y',minFront.toFixed(3),'lowest',deepest.toFixed(3));
}
console.log('PASS each saved hair style, one cached mesh, scalp/eye clearance across tip animation, color preserved');
