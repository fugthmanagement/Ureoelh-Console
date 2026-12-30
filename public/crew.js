// Engine-level squad orders, usable by any game: follow / hold / flank / attack.
// Game passes: leader() -> position, facing(), enemies() -> [{pos,down,hit(dmg)}], move(pos,dx,dz), los(a,b), pose(member,moving,t)
export function createCrew({leader,facing,enemies,move,los,pose,missionRoute}){
 const members=[];let order='follow',missionTarget=null;
 return {members,get order(){return order},
  add(m){members.push(m)},clear(){members.length=0},
  set(o,target){if(!['follow','hold','flank','attack','mission'].includes(o)||o==='mission'&&typeof target!=='function')return false;order=o;missionTarget=o==='mission'?target:null;if(o==='hold')for(const m of members)m.post={x:m.g.position.x,z:m.g.position.z};return true},
  update(dt,t){const L=leader(),f=facing();members.forEach((m,i)=>{if(m.n&&(m.n.down||m.n.hp<=0))return;const p=m.g.position,side=i%2?1:-1,row=1+(i>>1);let tx,tz;
    const foe=enemies().filter(e=>!e.down&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<22&&los(p,e.pos))[0];
    if(order==='hold'){tx=m.post?.x??p.x;tz=m.post?.z??p.z}
    else if(order==='flank'){tx=L.x+Math.cos(f)*side*9+Math.sin(f)*7;tz=L.z-Math.sin(f)*side*9+Math.cos(f)*7}
    else if(order==='attack'&&foe){tx=foe.pos.x;tz=foe.pos.z}
    else if(order==='mission'){const goal=missionTarget?.();if(!goal||!Number.isFinite(goal.x)||!Number.isFinite(goal.z)||(goal.x>=500)!==(p.x>=500)){tx=p.x;tz=p.z}else{const q=missionRoute?.(m,p,goal,t)||goal;tx=q.x;tz=q.z}}
    else{tx=L.x-Math.sin(f)*row*1.8+Math.cos(f)*side*1.4;tz=L.z-Math.cos(f)*row*1.8-Math.sin(f)*side*1.4}
    const d=Math.hypot(tx-p.x,tz-p.z),stop=order==='mission'?1.5:order==='attack'&&foe?6:.8,moving=d>stop;if(d>45&&order!=='mission'){p.x=L.x;p.z=L.z}else if(moving){const v=Math.min(d,(d>6?7:4.5)*dt);move(p,(tx-p.x)/d*v,(tz-p.z)/d*v)}
    m.g.rotation.y=foe?Math.atan2(foe.pos.x-p.x,foe.pos.z-p.z):moving?Math.atan2(tx-p.x,tz-p.z):f;pose(m,moving,t);
    if(foe&&(order==='attack'||order==='hold'||order==='flank'||order==='mission')&&(m.cool=(m.cool||0)-dt)<=0){m.cool=1.2;m.g.arms&&(m.g.arms[1].rotation.x=-1.6);if(Math.random()<.5)foe.hit(25)}})}}}
