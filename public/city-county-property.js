// Original County release/property counter. The story uses these unchanged local
// pickup coordinates. Permanent decor is attached to the streamed authored room.
import * as T from './vendor/three.module.js';
export const PROPERTY_POINT=Object.freeze({x:-2,z:2.1});
export const PROPERTY_ITEM_IDS=Object.freeze(['phone','keys','wallet']);
export function authorCountyProperty(room,{mesh,fixture,placard}){
 const {g,x,z}=room,p=PROPERTY_POINT;
 const solid=(lx,lz,w,d)=>room.solids.push({x:x+lx,z:z+lz,w:w/2,d:d/2});
 const b=(c,lx,y,lz,w,h,d)=>mesh(g,c,lx,y,lz,w,h,d);
 // Service counter is physically solid, with a recessed pass-through and
 // collection trays on the public side; the 1 m approach remains clear.
 const counter=b('#3e5262',p.x,.47,p.z,3.8,.94,.83);counter.name='County property counter';
 solid(p.x,p.z,3.8,.83);b('#cad1d2',p.x,1.02,p.z,3.96,.14,.94);b('#263745',p.x,.12,p.z,3.82,.20,.85);
 // Brushed metal transaction frame and two separated translucent panes.
 const glass=new T.MeshStandardMaterial({color:'#b4dce1',transparent:true,opacity:.24,roughness:.12,metalness:.05,depthWrite:false});
 for(const dx of [-1.25,1.25]){const pane=b('#b4dce1',p.x+dx,1.79,p.z-.34,1.33,1.38,.075);pane.material=glass;pane.name='Property counter glass';}
 for(const dx of [-1.94,-.58,.58,1.94])b('#556b76',p.x+dx,1.8,p.z-.34,.085,1.50,.10);
 b('#52656b',p.x,2.53,p.z-.34,3.95,.09,.11);
 // Recessed trays retain the exact story item centers and permit pickups from +z.
 for(const dx of [-.5,0,.5]){const tray=b('#67767b',p.x+dx,1.105,p.z,.43,.035,.41);tray.name='Property return tray';for(const s of [-1,1])b('#89999d',p.x+dx+s*.205,1.14,p.z,.025,.065,.42)}
 // Behind-counter shelves, ledger, locked cabinet and realistic queue/waiting.
 fixture(room,'furniture/closet-01',-6.6,-1.3,2.2,2.55,1.02,'#74828d');
 fixture(room,'furniture/closet-01',-3.4,-2.8,2.65,2.35,.95,'#74828d');
 for(let i=0;i<5;i++)b(i%2?'#a3aeb0':'#647883',-6.7+i*.34,1.8,-.72,.27,.44,.19);
 b('#243442',-3.42,1.24,1.73,.65,.3,.25);b('#83a3a9',-3.42,1.28,1.86,.52,.19,.04);
 fixture(room,'furniture/chair-17',-5.5,.9,.95,1.1,.95);
 for(const lx of [4.2,6.3])fixture(room,'furniture/chair-17',lx,4.0,1.05,1.12,1.05,'#7c8d99');
 b('#c0c5c3',0,.10,5.2,3.5,.035,1.5);b('#c3a66c',-2,.10,3.75,3.7,.035,.08);
 placard(room,'PROPERTY RETURN',p.x,.98);placard(room,'COUNTY INTAKE',3,-4.5);
 room.propertyCounter={x:p.x,z:p.z,mesh:counter,surface:1.125,slots:PROPERTY_ITEM_IDS.slice(),clerk:{x:-3.5,z:.9}};
}
// Miniature original models are small enough to sit on the real collection tray.
export function makePropertyItem(id){
 const g=new T.Group();g.name='property-item-'+id;g.userData.propertyItem=id;
 const parts=(c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.66}));m.position.set(x,y,z);g.add(m);return m};
 if(id==='phone'){
  parts('#293743',0,.042,0,.23,.08,.37);parts('#18232d',0,.086,-.035,.196,.014,.24);parts('#8cabb4',0,.096,-.04,.164,.008,.20);parts('#aab6b8',0,.097,.13,.08,.012,.045);for(const dx of [-.068,0,.068])for(let i=0;i<2;i++)parts('#c2cdce',dx,.097,.05+i*.046,.039,.012,.028);
 }else if(id==='keys'){
  const ring=new T.Mesh(new T.TorusGeometry(.075,.012,6,14),new T.MeshStandardMaterial({color:'#c1c4be',metalness:.52,roughness:.39}));ring.rotation.x=Math.PI/2;ring.position.set(-.055,.035,-.055);g.add(ring);
  for(const [dx,r] of [[-.04,-.48],[.065,.34]]){const key=new T.Group();key.position.set(dx,.024,.13);key.rotation.y=r;g.add(key);const mm=new T.MeshStandardMaterial({color:'#d0ad54',metalness:.55,roughness:.45});for(const [x,z,w,d] of [[0,-.04,.085,.085],[0,.047,.045,.14],[.032,.075,.045,.036],[.027,.122,.043,.03]]){const m=new T.Mesh(new T.BoxGeometry(w,.024,d),mm);m.position.set(x,0,z);key.add(m)}}
 }else{
  parts('#60432e',0,.045,0,.31,.09,.35);parts('#8f6747',0,.094,0,.29,.018,.326);parts('#4a3529',0,.11,.045,.29,.022,.215);parts('#a0b29b',.04,.102,-.105,.19,.009,.10);parts('#d7c796',.092,.111,.107,.063,.012,.05);
 }
 return g
}
