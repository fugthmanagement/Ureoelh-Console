// Shared reusable live meet-up scenes. The objective strip is the only mission banner.
import {G} from './city3d.js?v=325';
G.meetScene=(lines,done)=>{
 const p=G.hero.position;
 G.cutscene(lines,p.x,p.z);
 if(G.cine&&typeof done==='function')G.cine.onEnd=done;
};
