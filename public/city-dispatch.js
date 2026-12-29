// Maverick City fictional incident director. Responding units come from persistent city patrols.
import {G,say} from './city3d.js?v=19';
import {cops} from './city-cars.js?v=21';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const at=()=> (G.car?.g||G.ride?.g||G.hero).position;
const active=n=>n?.g?.visible!==false&&n?.g?.parent&&!n.down;
const visible=(a,b,r=30)=>dist(a,b)<r&&G.los(a,b);
const applyConfirmed=G.crime, assigned=new Set(), calls=[];
let lastCharge='',identified=false,last=-Infinity,now=0,search=0,reinforce=0;
function policeNear(p){return [...cops.filter(k=>k.init),...(G.police?.patrols||[]).flatMap(p=>p.men)].some(k=>active(k)&&visible(k.g.position,p,24))}
function allocate(p,count){
 const available=cops.filter(k=>k.init&&!assigned.has(k)).sort((a,b)=>dist(a.g.position,p)-dist(b.g.position,p));
 for(const k of available.slice(0,count))assigned.add(k);
}
function confirmed(i,known){
 identified=identified||known;
 if(known){lastCharge=i.why;applyConfirmed?.(i.stars,i.why,i.violent,i.pos);}
 else G.zone={...i.pos,r:34};
 if(!assigned.size)allocate(i.pos,1);
 search=25;
 if(G.s.record&&known){G.s.record.push({why:i.why,level:i.stars>1?'felony':'misdemeanor',day:Math.floor((G.s.clock||0)/1440)});if(G.s.record.length>40)G.s.record.shift()}
}
G.crime=(stars=1,why='',violent=false,pos)=>{
 const p=pos||at(),i={stars,why,violent,pos:{x:p.x,z:p.z}};
 if(now-last<.8&&why==='Shots fired.')return;last=now;
 if(policeNear(p)||/attacked an officer|shot an officer/i.test(why)){confirmed(i,true);return}
 const witnesses=(G.people||[]).filter(n=>!n.cop&&!n.inVehicle&&!n.angry&&active(n)&&visible(n.g.position,p,28));
 for(const n of witnesses){if(calls.some(c=>c.n===n)||Math.random()>.48)continue;calls.push({n,i,left:3,known:Math.random()<.65});n.calling=true;n.callInterrupted=false;}
};
G.dispatch={assigned,calls,get identified(){return identified},get lastCharge(){return lastCharge},get arrived(){return [...assigned].filter(k=>G.zone&&dist(k.g.position,G.zone)<15).length},get capacity(){return cops.length},get eta(){return null}};
G.hooks.push(dt=>{
 if(!G.playing)return;now+=dt;
 for(let n=calls.length-1;n>=0;n--){const c=calls[n];if(!active(c.n)||c.n.angry||c.n.callInterrupted){c.n.calling=false;calls.splice(n,1);continue}
  if(c.n.g.arms)c.n.g.arms[1].rotation.x=-1.65;
  if((c.left-=dt)<=0){c.n.calling=false;calls.splice(n,1);confirmed(c.i,c.known);say('📻 Dispatch: an incident was reported.',2)}
 }
 if(G.wanted>0&&G.zone){if((reinforce-=dt)<=0){reinforce=8;const need=Math.min(3,Math.ceil(G.wanted));allocate(G.zone,Math.max(0,need-assigned.size))}}
 else if((search-=dt)<=0){assigned.clear();identified=false;G.zone=null}
 if(!G.zone){assigned.clear();identified=false;}
});
