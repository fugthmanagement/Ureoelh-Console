// Room visibility boundary. Occupants are persistent residents, never anonymous room spawns.
import * as T from './vendor/three.module.js';
import {G,rooms} from './city3d.js?v=313';
const shell=new T.Mesh(new T.BoxGeometry(100,45,100),new T.MeshBasicMaterial({color:'#10131d',side:T.BackSide,fog:false}));shell.visible=false;G.scene.add(shell);
let room=null;
const residents=()=> (G.people||[]).filter(n=>room&&n.g?.position&&Math.abs(n.g.position.x-room.x)<room.w&&Math.abs(n.g.position.z-room.z)<room.d);
G.hooks.push(()=>{if(!G.playing)return;const h=G.hero.position;const next=h.x>500?rooms.find(r=>Math.abs(h.x-r.x)<r.w&&Math.abs(h.z-r.z)<r.d):null;if(next!==room){room=next;shell.visible=!!room;if(room)shell.position.set(room.x,15,room.z)}});
G.indoor={get room(){return room},get locals(){return residents().filter(n=>!n.cop)},get cops(){return residents().filter(n=>n.cop)},get hostage(){return null}};
