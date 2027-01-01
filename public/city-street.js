// Police traffic stops, named districts, and life around the projects.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,person,panel,say,save} from './city3d.js?v=323';
const S=()=>G.s,HALF=166;
/* ---------- districts ---------- */
const D=[
 {name:'MAPLE HEIGHTS',hit:(x,z)=>x<-220&&z<-22,note:'Tree-lined residential blocks.'},
 {name:'FOUNDRY QUARTER',hit:(x,z)=>x<-220&&z>=-22,note:'Workshops, shops and street traffic.'},
 {name:'WESTWOOD',hit:(x,z)=>x<-154,note:'Neighborhood stores and homes.'},
 {name:'THE PROJECTS',hit:(x,z)=>x>HALF&&z<-10,note:'Police take their time out here.',heat:-.5},
 {name:'THE SUBURBS',hit:(x,z)=>x>HALF&&z>=-10,note:'Neighbors call the police fast.',heat:.5},
 {name:'THE YARDS',hit:(x,z)=>x<-44&&z<-44,note:'Garages, warehouses, no questions.',heat:-.5},
 {name:'DOWNTOWN',hit:(x,z)=>Math.abs(x)<=66&&Math.abs(z)<=66,note:'Cameras everywhere.',heat:.5},
 {name:'THE STRIP',hit:(x,z)=>x>66,note:'Shops and traffic.',heat:0},
 {name:'WESTGATE',hit:()=>true,note:'County is around the corner.',heat:0}];
const where=(x,z)=>G.worldDistrictAt?.(x,z)||D.find(d=>d.hit(x,z));
const tag=document.createElement('div');tag.style.cssText='position:fixed;left:12px;top:182px;font:italic 900 18px Georgia;color:#fff;text-shadow:0 2px 6px #000;pointer-events:none;transition:opacity .6s;opacity:0';document.body.append(tag);
let here=null,show=0;

G.hooks.push(dt=>{const h=(G.car?.g||G.ride?.g||G.hero).position;show-=dt;tag.style.opacity=show>0?1:0;if(h.x>500)return;const d=where(h.x,h.z);if(d!==here){here=d;tag.textContent=d.name;show=4;if(G.playing)say(d.name+': '+d.note,3)}});
G.districtLabels=[['DOWNTOWN',0,-20],['THE YARDS',-120,-120],['THE STRIP',120,20],['WESTGATE',-110,70],...(G.neighborhoods||[]).map(n=>[n.name.toUpperCase(),n.x,n.z])];
/* ---------- the projects: stairs, dumpsters, parked trouble, neighbors on the steps ---------- */
const bx=(c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshStandardMaterial({color:c,roughness:.8}));m.position.set(x,y,z);G.scene.add(m)};
const talk=['Heard you just got home.','Your mama kept your room.','Watch them boys by the fence.','Police rolled through twice today.','You still owe me from before.'];
const sitters=[[HALF+66,-86],[HALF+68,-86.6],[HALF+104,-84],[HALF+40,-85]].map(([x,z])=>{const g=person(['#8a1f2d','#2d6cc0','#3a3f4d','#b8862b'][Math.random()*4|0]);g.position.set(x,-.45,z);g.legs[0].rotation.x=g.legs[1].rotation.x=-1.35;return g});
G.hooks.push(()=>{if(G.car)return;const h=G.hero.position;for(const g of sitters)if(Math.hypot(g.position.x-h.x,g.position.z-h.z)<2.6){G.action={label:'Neighbor',run:()=>say('Neighbor: '+talk[Math.random()*talk.length|0])};break}});
/* mission board inside the apartment */
let pinned=false;G.hooks.push(()=>{if(pinned)return;const m=rooms.find(r=>r.id==='home'&&r.spots);if(!m)return;pinned=true;const b=new T.Mesh(new T.BoxGeometry(.15,1.6,2.2),new T.MeshStandardMaterial({color:'#b98c4a'}));b.position.set(-7.8,2,2);m.g.add(b);m.spots.push({x:m.x-6.6,z:(m.z||0)+2,label:'Mission board',run:()=>G.missionMenu?.()})});
