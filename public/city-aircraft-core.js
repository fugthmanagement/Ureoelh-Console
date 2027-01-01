// Fictional arcade aircraft dynamics. These are game-tuned controls, not real aviation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const planeKinds=Object.freeze({light:{label:'Light aircraft',max:30,launch:12,accel:6.2,turn:1.3,radius:1.4},passenger:{label:'Passenger aircraft',max:39,launch:18,accel:5.1,turn:.85,radius:2.1}});
export function makeArcadeFlight(p,yaw,kind='light',ground=0){kind=planeKinds[kind]?kind:'light';return {x:p.x,y:Math.max(ground,p.y||0),z:p.z,yaw: yaw||0,pitch:0,bank:0,speed:0,airborne:false,kind,phase:'parked',lastLand:{x:p.x,y:ground,z:p.z}}}
export function stepArcadeFlight(q,input={},dt,world={}){
 dt=clamp(Number(dt)||0,0,.1);if(!dt)return q;const k=planeKinds[q.kind]||planeKinds.light,ground=(x,z)=>Math.max(Number(world.surface?.(x,z))||0, -.5),throttle=!!input.throttle,brake=!!input.brake,turn=clamp(Number(input.turn)||0,-1,1),pitch=clamp(Number(input.pitch)||0,-1,1);
 const g=ground(q.x,q.z),before=q.airborne;let speed=clamp(q.speed+dt*(brake?-(before?6.5:12):throttle?k.accel:-(before?.55:4)),0,k.max);
 if(!q.airborne&&speed<.25)speed=0;
 const steer=before?k.turn*.65:k.turn*Math.min(1,speed/5),yaw=q.yaw+turn*steer*dt;
 let p=mix(q.pitch,before?pitch*.47: Math.max(0,pitch)*.18*Math.min(1,speed/k.launch),1-Math.exp(-dt*5));
 let vy=0;if(before)vy=(speed/k.launch)*p*7-(speed<k.launch*.68?4.8:0)-.16;
 const takeoff=!before&&speed>=k.launch&&pitch>.35;let airborne=before||takeoff;if(takeoff){p=Math.max(p,.20);vy=3.8}
 let x=q.x+Math.sin(yaw)*speed*dt,z=q.z+Math.cos(yaw)*speed*dt,y=q.y+(airborne?vy:0)*dt;
 const bounds=world.bounds||{minX:-1700,maxX:460,minZ:-1500,maxZ:680},off=x<bounds.minX-40||x>Math.min(495,bounds.maxX+40)||z<bounds.minZ-40||z>bounds.maxZ+40;
 if(off){x=q.x;z=q.z;speed*=.93;const cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;q.yaw=yaw+clamp(angle(Math.atan2(cx-x,cz-z),yaw),-.8,.8)*dt*2}else q.yaw=yaw;
 const nextG=ground(x,z),solid=(world.blocked?.(x,z,k.radius)||false),water=world.water?.(x,z)||false;
 if(!airborne&&(solid||water)){x=q.x;z=q.z;y=g;speed=0;p=0;q.phase='obstructed'}
 else if(airborne&&y<nextG+.18){
  if(solid||water){y=nextG+.7;speed=Math.max(speed,k.launch*.8);p=Math.max(0,p);q.phase='clearance'}
  else {airborne=false;y=nextG;p=0;speed*=.77;q.phase='landing'}
 }else if(!airborne)y=nextG;
 if(airborne&&solid&&y<nextG+(Number(world.obstacleHeight?.(x,z))||8)){x=q.x;z=q.z;y=Math.max(q.y,nextG+.7);speed*=.91;q.phase='clearance'}
 y=clamp(y,-.5,Math.max(90,nextG+75));
 if(!airborne&&!water&&!solid)q.lastLand={x,y,z};
 if(!airborne&&q.phase!=='obstructed')q.phase=before?'landing':speed>.1?'taxi':'parked';
 else if(airborne&&q.phase!=='clearance')q.phase=takeoff?'takeoff':pitch<-.16?'descending':'airborne';
 if(airborne&&q.phase==='clearance'&&!solid&&!water)q.phase='airborne';
 if(!airborne&&q.phase==='obstructed'&&!solid&&!water)q.phase=speed>.1?'taxi':'parked';
 Object.assign(q,{x,y,z,speed,pitch:p,bank:mix(q.bank,airborne?-turn*.42:0,1-Math.exp(-dt*4)),airborne});return q;
}
