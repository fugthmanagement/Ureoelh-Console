// CARDINAL dispatch layer: finite cruisers travel in from district patrol routes; no instant police pop-in.
import {G,say} from './city3d.js?v=14';

const WANT=[0,2,3,4,6,7,9];
const ETA={Downtown:3,Strip:5,Projects:6,Westgate:6,Yards:8,Suburbs:8};
const U=G.units;

if(U){
  let capacity=U.cruisers??9,arrived=0,timer=null,lastStars=0,lastArea='';
  // Other systems may update the city-wide cruiser capacity; expose only units that have arrived.
  Object.defineProperty(U,'cruisers',{
    configurable:true,enumerable:true,
    get:()=>Math.min(capacity,arrived),
    set:value=>{capacity=Math.max(0,Number(value)||0);arrived=Math.min(arrived,capacity)}
  });
  const area=()=>{
    const p=(G.car?G.car.g:G.hero).position;
    return p.x>166?(p.z<-10?'Projects':'Suburbs'):
      p.z<-66?'Yards':p.x>66?'Strip':p.x<-66?'Westgate':'Downtown';
  };
  G.dispatch={get arrived(){return arrived},get capacity(){return capacity},get eta(){return timer},get district(){return area()}};
  G.hooks.push(dt=>{
    const stars=Math.max(0,Math.min(6,Math.ceil(G.wanted||0)));
    if(!stars){arrived=0;timer=null;lastStars=0;lastArea='';return}
    const district=area(),need=Math.min(capacity,WANT[stars]??9);
    if(stars!==lastStars||district!==lastArea){
      lastStars=stars;lastArea=district;
      if(arrived<need&&timer===null)timer=ETA[district]??6;
    }
    if(arrived>=need){timer=null;return}
    if(timer===null){
      timer=ETA[district]??6;
      if(arrived===0)say(`📻 Dispatch: unit en route from ${district}, about ${timer}s.`,3);
    }
    timer-=dt;
    if(timer<=0){
      arrived=Math.min(need,arrived+1);
      say('📻 Dispatch: a cruiser has reached the area.',2);
      timer=arrived<need?Math.max(2,(ETA[district]??6)/2):null;
    }
  });
}
