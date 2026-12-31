// Pure vehicle feedback from real displacement, steering and ground state.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function tireSurface({biome='city',roadDistance=Infinity,wetness=0,water=false}={}){
 if(water)return 'water';if(roadDistance<=6.4||biome==='airport')return wetness>.38?'wet-asphalt':'asphalt';
 if(biome==='desert'||biome==='coast')return wetness>.6?'mud':'sand';if(wetness>.38||biome==='wetland')return 'mud';if(biome==='forest'||biome==='grassland')return 'grass';return 'gravel';
}
export function tireMotion(previous,p,dt,{yaw=0,steer=null,vehicleSpeed=0}={}){
 dt=Math.max(.016,Math.min(.5,Number(dt)||.016));const dx=p.x-(previous?.x??p.x),dz=p.z-(previous?.z??p.z),distance=Math.hypot(dx,dz),teleported=distance>Math.max(5,dt*65);
 const speed=teleported?0:distance/dt,forward=Math.sin(yaw)*dx+Math.cos(yaw)*dz,lateral=Math.cos(yaw)*dx-Math.sin(yaw)*dz;
 const signed=teleported?0:forward/dt,prevSpeed=previous?.speed||0,yawRate=previous?angle(yaw,previous.yaw||0)/dt:0,braking=teleported?0:Math.max(0,(prevSpeed-speed)/dt),slip=speed>.3?Math.abs(lateral/dt):0;
 const requested=Number.isFinite(steer)?clamp(steer,-1,1):clamp(yawRate*.55*(signed<-.4?-1:1),-1,1),alpha=1-Math.exp(-dt*8),wheel=(previous?.wheel||0)+(requested*.92-(previous?.wheel||0))*alpha;
 const reverseTarget=signed<-.8||Math.abs(signed)<.4&&vehicleSpeed<-.8?1:0,reverse=(previous?.reverse||0)+(reverseTarget-(previous?.reverse||0))*(1-Math.exp(-dt*4));
 return {x:p.x,z:p.z,yaw,signed,speed,distance,teleported,braking,slip,wheel,reverse,steering:requested};
}
export function tirePlan(surface,m){
 if(!m||m.teleported||m.speed<.65)return {kind:null,rate:0,marks:0};const hard=m.speed>3.5&&(m.braking>7||m.slip>2.1||Math.abs(m.steering)*m.speed>8.3),wet=surface==='wet-asphalt'||surface==='mud'||surface==='water';
 if(surface==='water')return {kind:'spray',rate:clamp(m.speed/14,.15,.9),marks:0};
 if(surface==='asphalt'||surface==='wet-asphalt')return {kind:hard?(wet?'spray':'smoke'):wet?'spray':null,rate:hard?clamp(.15+m.slip*.12+m.braking*.035,.2,1):wet?clamp(m.speed/30,.1,.45):0,marks:hard?1:0};
 return{kind:surface==='mud'?'mud':surface==='grass'?'grass':'dust',rate:clamp(.13+m.speed*.045+(hard?.26:0),.15,1),marks:hard||m.speed>3?1:0};
}
