// Shared reusable live meet-up scenes. The objective strip is the only mission banner.
import {G} from './city3d.js?v=303';
G.meetScene=(lines,done)=>{
 const p=G.hero.position;
 G.cutscene(lines,p.x,p.z);
 const duration=Math.max(3,(lines?.length||1)*3.1);
 if(typeof done==='function')setTimeout(done,duration*1000);
};
