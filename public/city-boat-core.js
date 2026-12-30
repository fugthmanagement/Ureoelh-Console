// Original arcade recreational boats. Local water navigation, bounded speed,
// saveable hull state, no road-vehicle AI and no real marine procedures.
export const BOAT_DOCKS=Object.freeze([
 {id:'maverick-marina',name:'Maverick Marina',water:'coast',land:{x:-378,z:170},berth:{x:-378,z:201},yaw:0},
 {id:'verdant-marina',name:'Verdant Marina',water:'coast',land:{x:-1162,z:164},berth:{x:-1162,z:194},yaw:0},
 {id:'lantern-marina',name:'Lantern Key Marina',water:'coast',land:{x:-1162,z:349},berth:{x:-1162,z:315},yaw:Math.PI},
 {id:'aster-marina',name:'Lake Aster Marina',water:'lake',land:{x:-1130,z:-205},berth:{x:-1130,z:-224},yaw:Math.PI}
].map(Object.freeze));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const boatDock=id=>BOAT_DOCKS.find(d=>d.id===id)||null;
export function boatState(save){const s=save.boating??={v:1,vessels:{},active:null};s.vessels??={};for(const d of BOAT_DOCKS){const id='boat-'+d.id;s.vessels[id]??={id,water:d.water,dock:d.id,...d.berth,yaw:d.yaw,speed:0}}return s}
export function waterDomain(water,x,z){if(!Number.isFinite(x+z))return false;return water==='lake'?x>=-1315&&x<=-945&&z>=-478&&z<=-187:water==='coast'&&x>=-1540&&x<=410&&z>=166&&z<=515}
export function hullClear(p,yaw,water,wet,obstacles=[]){if(!p||!Number.isFinite(p.x+p.z+yaw))return false;const sin=Math.sin(yaw),cos=Math.cos(yaw);for(const dz of [-1.8,0,1.8])for(const dx of [-.85,0,.85]){const x=p.x+dx*cos+dz*sin,z=p.z-dx*sin+dz*cos;if(!waterDomain(water,x,z)||!wet(water,x,z))return false}return obstacles.every(o=>near(p,o)>((o.radius||1.6)+1.5))}
export function stepBoat(b,input,dt,wet,obstacles=[]){dt=clamp(Number(dt)||0,0,.1);const throttle=clamp(Number(input.throttle)||0,-1,1),steer=clamp(Number(input.steer)||0,-1,1);let speed=Number(b.speed)||0;
 speed=clamp((speed+throttle*(throttle<0&&speed>0?9:5.4)*dt)*Math.exp(-dt*(throttle?.18:.75)),-3.5,16);if(!throttle&&Math.abs(speed)<.06)speed=0;
 let yaw=b.yaw+steer*dt*1.45*clamp(speed/3,-1,1);if(!hullClear(b,yaw,b.water,wet,obstacles))yaw=b.yaw;
 const dx=Math.sin(yaw)*speed*dt,dz=Math.cos(yaw)*speed*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25));let blocked=false;
 for(let i=0;i<n;i++){const p={x:b.x+dx/n,z:b.z+dz/n};if(!hullClear(p,yaw,b.water,wet,obstacles)){blocked=true;speed=0;break}b.x=p.x;b.z=p.z}
 b.yaw=yaw;b.speed=speed;return{blocked,x:b.x,z:b.z,speed}
}
export function beginBoat(save,id,origin){const s=boatState(save),b=s.vessels[id],d=boatDock(origin);if(s.active||!b||!d||b.dock!==origin||d.water!==b.water||near(b,d.berth)>8)return null;s.active={id,origin,phase:'boarding',elapsed:0};b.speed=0;return s.active}
export function finishBoat(save,dock){const s=boatState(save),a=s.active,b=a&&s.vessels[a.id],d=boatDock(dock);if(!b||!d||a.phase!=='piloting'||b.water!==d.water||Math.abs(b.speed)>.8||near(b,d.berth)>7)return false;a.phase='disembarking';a.destination=d.id;a.elapsed=0;b.speed=0;return true}
