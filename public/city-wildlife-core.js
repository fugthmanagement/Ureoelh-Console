// Existing, verified local game assets only; optional future content can register here.
export const ANIMALS=Object.freeze({
 rat:{model:'enemies/rat',size:.34,axis:'length',speed:.8,habitats:['city','county-town','grassland','forest'],color:'#85705a'},
 snake:{model:'enemies/snake',size:.85,axis:'length',speed:.50,habitats:['forest','desert','grassland','wetland','mountain'],color:'#657345'},
 frog:{model:'enemies/frog',size:.13,axis:'length',speed:.23,habitats:['wetland','lake-shore','forest'],color:'#548e42'},
 spider:{model:'enemies/spider',size:.11,axis:'length',speed:.19,habitats:['city','forest','desert','grassland','mountain','county-town'],color:'#554737'},
 wasp:{model:'enemies/wasp',size:.065,axis:'length',speed:.35,habitats:['grassland','forest','wetland','county-town'],color:'#e5bd36',flight:true},
 worm:{model:'fish/worm',size:.11,axis:'length',speed:.045,habitats:['wetland','grassland','forest'],color:'#aa7259'},
 fish:{model:'sea/fish',size:.32,axis:'length',speed:.65,habitats:['coast-water'],color:'#77a8c6',water:true},
 tetra:{model:'fish/tetra',size:.13,axis:'length',speed:.45,habitats:['lake-water','wetland-water'],color:'#73c9ce',water:true},
 cow:{model:'farm/cow',size:1.4,axis:'height',speed:.65,habitats:['farm'],color:'#d5c4b4'},
 horse:{model:'farm/horse',size:1.7,axis:'height',speed:1.0,habitats:['farm'],color:'#8c5d44'},
 pig:{model:'farm/pig',size:.65,axis:'height',speed:.55,habitats:['farm'],color:'#d59892'}
});
export const WILDLIFE_CAP=12;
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
