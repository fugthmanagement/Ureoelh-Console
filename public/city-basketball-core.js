/* Shared original recreation mechanics: actual object possession and measured shot arc. */
export const BALL_LIMIT=3, BALL_PRICE=15;
export function basketballInventory(s){s.items??=[];s.basketball??={serial:0,personal:[],records:{}};s.basketball.serial??=0;s.basketball.personal??=[];s.basketball.records??={};return s.basketball}
export function isBasketball(item){return item?.id==='basketball'||item?.name==='Basketball'}
export function deployBall(s,courtId,position){const state=basketballInventory(s),i=s.items.findIndex(isBasketball);if(i<0)return null;const [item]=s.items.splice(i,1),b={id:'personal:'+ ++state.serial,courtId,item,position:{...position}};state.personal.push(b);return b}
export function recoverBall(s,id,capacity){const state=basketballInventory(s),i=state.personal.findIndex(b=>b.id===id);if(i<0||s.items.length>=capacity)return false;const [ball]=state.personal.splice(i,1);s.items.push(ball.item);return true}
export function nearestLoose(balls,position){return balls.filter(b=>b.state==='loose'&&!b.reservedBy).sort((a,b)=>distance(a.position,position)-distance(b.position,position))[0]||null}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function shotVelocity(from,to,timing,random=Math.random){const d=distance(from,to),duration=Math.max(.67,Math.min(1.65,.62+d*.105)),error=Math.abs(timing-.62),miss=error>.105+Math.max(0,7-d)*.005,side=miss?Math.sign(timing-.62||1)*(.34+error*2.0):0,dx=to.x-from.x,dz=to.z-from.z,mag=Math.hypot(dx,dz)||1;
 return {x:(dx+dz/mag*side)/duration,y:(to.y-from.y+4.9*duration*duration)/duration,z:(dz-dx/mag*side+(miss?(random()-.5)*.8:0))/duration,miss}}
export function stepBall(b,dt,floor,rim){const prev={...b.position};b.velocity.y-=9.8*dt;for(const k of ['x','y','z'])b.position[k]+=b.velocity[k]*dt;let scored=false;
 if(!b.scored&&prev.y>=rim.y&&b.position.y<rim.y&&b.velocity.y<0){const t=(prev.y-rim.y)/(prev.y-b.position.y),x=prev.x+(b.position.x-prev.x)*t,z=prev.z+(b.position.z-prev.z)*t;if(Math.hypot(x-rim.x,z-rim.z)<.30){b.scored=true;scored=true;b.velocity.x*=.1;b.velocity.z*=.1}}
 if(b.position.y<=floor+.12){b.position.y=floor+.12;b.velocity.y=Math.abs(b.velocity.y)*.56;b.velocity.x*=.72;b.velocity.z*=.72;if(b.velocity.y<.55&&Math.hypot(b.velocity.x,b.velocity.z)<.55){b.state='loose';b.velocity={x:0,y:0,z:0}}}
 return scored}
