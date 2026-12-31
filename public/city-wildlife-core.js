// Existing, verified local game assets only; optional future content can register here.
export const ANIMALS=Object.freeze({
 rat:{model:'enemies/rat',size:.27,axis:'length',speed:.8,habitats:['city','county-town','grassland','forest','desert','mountain'],color:'#85705a',weight:4,max:3},
 snake:{model:'enemies/snake',size:.85,axis:'length',speed:.50,habitats:['forest','desert','grassland','wetland','mountain'],color:'#657345',weight:.35,max:1},
 frog:{model:'enemies/frog',size:.13,axis:'length',speed:.23,habitats:['wetland','lake-shore','forest'],color:'#548e42',weight:4,max:3},
 spider:{model:'enemies/spider',size:.11,axis:'length',speed:.19,habitats:['city','forest','desert','grassland','mountain','county-town'],color:'#554737',weight:2,max:2},
 wasp:{model:'enemies/wasp',size:.065,axis:'length',speed:.35,habitats:['grassland','forest','wetland','county-town'],color:'#e5bd36',flight:true,weight:.70,max:1},
 worm:{model:'fish/worm',size:.11,axis:'length',speed:.045,habitats:['wetland','grassland','forest'],color:'#aa7259',weight:1,max:2},
 fish:{model:'sea/fish',size:.32,axis:'length',speed:.65,habitats:['coast-water'],color:'#77a8c6',water:true},
 tetra:{model:'fish/tetra',size:.13,axis:'length',speed:.45,habitats:['lake-water','wetland-water'],color:'#73c9ce',water:true},
 lizard:{model:'procedural/lizard',size:.29,axis:'length',speed:.77,habitats:['desert','mountain','grassland'],color:'#917b4b',weight:5,max:4},
 catfish:{model:'fish/armored-catfish',size:.38,axis:'length',speed:.45,habitats:['lake-water','wetland-water'],color:'#6e6457',water:true,weight:2,max:3},
 snapper:{model:'fish/red-snapper',size:.36,axis:'length',speed:.7,habitats:['coast-water'],color:'#a66a55',water:true,weight:1,max:3},
 sheep:{model:'farm/sheep',size:.84,axis:'height',speed:.55,habitats:['farm','grassland','mountain'],color:'#ded5b9',weight:.60,max:2},
 cow:{model:'farm/cow',size:1.4,axis:'height',speed:.65,habitats:['farm'],color:'#d5c4b4'},
 horse:{model:'farm/horse',size:1.7,axis:'height',speed:1.0,habitats:['farm','desert','grassland'],color:'#8c5d44',weight:.28,max:1},
 pig:{model:'farm/pig',size:.65,axis:'height',speed:.55,habitats:['farm'],color:'#d59892'}
});
export const WILDLIFE_CAP=12;
export const BEE_COUNT=8;
export const BEE_LENGTH=.023;
export const chooseSpecies=(keys,counts,roll,registry=ANIMALS)=>{
 const items=keys.filter(k=>(counts[k]||0)<(registry[k].max??3));
 const weight=k=>(registry[k].weight??1)/(1+(counts[k]||0)*1.25);
 let n=items.reduce((v,k)=>v+weight(k),0)*Math.min(.999999,Math.max(0,roll));for(const k of items){n-=weight(k);if(n<0)return k}return items.at(-1)||null
};
export function wildlifeReaction(a,kind){
 if(kind==='respect'){if(a.state!=='charge')a.retreat=Math.max(a.retreat||0,.6);return 'observed'}
 if(kind!=='disturb')return null;
 if(a.key!=='snake'){a.retreat=4;return 'fled'}
 if(a.state==='charge'||a.state==='cooldown')return a.state;
 a.provocation=(a.provocation||0)+1;
 if(a.provocation>=2){a.state='charge';a.charge=3;a.retreat=0;return 'charge'}
 a.state='warning';a.warning=7;a.retreat=0;return 'warning';
}
export function stepWildlifeReaction(a,dt,{distance=Infinity,valid=false}={}){
 if(a.state==='warning'&&(a.warning-=dt)<=0){a.state='calm';a.provocation=0}
 if(a.state==='charge'){
  if(!valid||distance>6||(a.charge-=dt)<=0){a.state='cooldown';a.cooldown=6;a.retreat=4;return 'fled'}
  if(distance<=.7){a.state='cooldown';a.cooldown=8;a.retreat=4;return 'bite'}
  return 'approach';
 }
 if(a.state==='cooldown'&&(a.cooldown-=dt)<=0){a.state='calm';a.provocation=0}
 return a.state;
}
export const wildlifeKinds=(biome,wet=false,registry=ANIMALS)=>Object.keys(registry).filter(k=>registry[k].habitats.includes(biome)&&!!registry[k].water===!!wet);
export const karmaLabel=n=>n>20?'Compassionate':n<-20?'Troublemaker':'Neutral';
export function animalChoice(save,kind,key,clock){
 const value={care:1,respect:1,disturb:-2}[kind];if(!value||typeof key!=='string'||key.length>100||!Number.isFinite(clock))return false;
 const state=save.animalKarma??={score:0,history:[]};if(!Array.isArray(state.history))state.history=[];
 if(state.history.some(r=>r.kind===kind&&r.key===key&&clock-r.at<120&&clock>=r.at))return false;
 state.score=Math.max(-100,Math.min(100,(Number(state.score)||0)+value));state.history.push({kind,key,at:clock,value});if(state.history.length>40)state.history.splice(0,state.history.length-40);return true;
}
export function newStruggle(){return {active:true,taps:0,need:3,remaining:3.4,healthTick:false}}
export function struggleTap(s){if(!s?.active)return false;s.taps++;if(s.taps>=s.need){s.active=false;return true}return false}
export function struggleStep(s,dt,valid=true){if(!s?.active)return 'ended';if(!valid){s.active=false;return 'separated'}s.remaining-=Math.max(0,dt);if(s.remaining<=0){s.active=false;return 'released'}if(!s.healthTick&&s.remaining<1.7){s.healthTick=true;return 'strain'}return 'active'}
