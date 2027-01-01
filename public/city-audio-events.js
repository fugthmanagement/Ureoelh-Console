// Shared fictional game Foley router. Material tags are cosmetic sound categories,
// not real-world weapon behavior, physics, penetration or damage rules.
import {tileAt,features} from './city-county-terrain-core.js?v=324';
export const SHOT_SOUNDS=Object.freeze({Pistol:'shot-pistol',Revolver:'shot-revolver',Uzi:'shot-compact',SMG:'shot-smg',Shotgun:'shot-shotgun',Carbine:'shot-carbine',Sniper:'shot-precision',LMG:'shot-support'});
export const IMPACT_SOUNDS=Object.freeze({metal:'impact-metal',wood:'impact-wood',stone:'impact-stone',glass:'impact-glass',earth:'impact-earth',soft:'impact-soft',plastic:'impact-plastic'});
const valid=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function materialTag(tag){const s=String(tag||'').toLowerCase();if(!s)return null;if(/glass|mirror|glazing|window pane/.test(s))return 'glass';if(/metal|steel|iron|hydrant|traffic-light|stop-sign|vending|fridge|dumpster|bin|vehicle|\bcar\b|\bcars\b|bike|rail/.test(s))return 'metal';if(/wood|timber|tree|chair|bench|desk|table|frame-door|door|cabinet/.test(s))return 'wood';if(/brick|stone|rock|concrete|masonry|wall|cement|tile|sink|toilet/.test(s))return 'stone';if(/fabric|cloth|cushion|couch|sofa|bed|resident|actor/.test(s))return 'soft';if(/plastic|rubber|vinyl/.test(s))return 'plastic';if(/sand|earth|soil|grass|dirt|gravel|cactus/.test(s))return 'earth';return null}
// Use actual nearby streamed fixture metadata, deterministic natural-feature
// placement and building footprints. Unsupported geometry gets a conservative
// generic stone/earth cue; no mesh query changes the game's collision outcomes.
export function worldMaterial(G,p){if(!valid(p))return 'stone';const f=(G.cityFixtures?.nearby?.(null,p,1.15,{visible:true,floor:false})||[]).find(o=>{const q=o.worldPoint?.();return valid(q)&&dist(q,p)<1.15});if(f){const tagged=materialTag(f.metadata?.material||f.metadata?.model||f.descriptor?.id||f.type);if(tagged)return tagged}
 const b=(G.buildings||[]).find(b=>Math.abs(b.x-p.x)<=b.w/2+.45&&Math.abs(b.z-p.z)<=b.d/2+.45);if(b)return materialTag(b.materialTag||b.surfaceMaterial)||'stone';
 const tile=tileAt(p.x,p.z);if(tile){const f=features(tile).find(q=>q.block&&dist(q,p)<q.block*q.scale+.42);if(f)return materialTag(f.type)||'earth'}
 if(G.interiorContext?.(p))return 'stone';const ground=G.landHeight?.(p.x,p.z);if(Number.isFinite(ground)&&Math.abs((p.y??0)-ground)<.45)return 'earth';return 'stone'}
export function groundSurface(G,p){if(!valid(p))return 'stone';if(G.isWater?.(p.x,p.z)||G.waterDepth?.(p.x,p.z)>.05)return 'water';const indoor=G.interiorContext?.(p),room=G.habitat?.inside?.kind||G.cityLandmarks?.inside;if(indoor)return /home|apartment|hotel|residen/.test(room||'')?'wood':'stone';
 const r=G.traffic?.nearest?.(p);if(r?.q&&dist(r.q,p)<5.4)return 'stone';const biome=G.countyTerrain?.biomeAt?.(p.x,p.z);return biome==='desert'||biome==='coast'?'sand':biome==='mountain'?'gravel':biome==='wetland'?'water':biome==='forest'||biome==='grassland'?'grass':'stone'}
const direct=Object.freeze({tyre:'tyre',horn:'horn','plane-takeoff':'plane-takeoff',splash:'step-water',punch:'swing',hit:'impact-soft',notice:'ui-notice',cash:'ui-cash',ui:'ui-click',camera:'camera-click',water:'fixture-water',flush:'fixture-flush',seat:'fixture-seat',fabric:'fixture-fabric',bin:'fixture-bin',vending:'fixture-vending',meal:'fixture-meal',conversation:'conversation-rustle',burst:'world-burst'});
export function chooseSound(G,kind='ui',detail='',position=null){const p=valid(position)?position:(G.car?.g||G.ride?.g||G.hero)?.position;let file=direct[kind]||'ui-click',fallback=null,range=35,level=.14,rate=1;
 if(kind==='gun'||kind==='shot'){file=SHOT_SOUNDS[detail]||'game-shot';fallback='game-shot';range=96;level=.23}
 else if(kind==='impact'){const material=typeof detail==='string'?detail:detail?.material;file=IMPACT_SOUNDS[material]||IMPACT_SOUNDS[worldMaterial(G,p)]||'impact-stone';range=42;level=clamp(.10+(Number(detail?.force)||0)*.005,.11,.20)}
 else if(kind==='collision'){const force=Number(detail?.force)||0,material=detail?.material||'metal';file=material==='earth'?'collision-earth':material==='stone'?'collision-stone':force<4.5?'collision-light':'collision-crunch';range=70;level=clamp(.08+force*.009,.10,.25);fallback='tyre'}
 else if(kind==='door'){const m=typeof detail==='string'&&detail?materialTag(detail):worldMaterial(G,p);file=m==='metal'?'door-metal':'door-wood';fallback='door';range=26;level=.12}
 else if(kind==='step'){const options=typeof detail==='object'&&detail?detail:{surface:detail},surface=options.surface||groundSurface(G,p),stem=['grass','gravel','wood','water','sand','stone'].includes(surface)?'step-'+surface:'footstep',run=options.sprint&&['stone','sand'].includes(surface)?stem+'-run':stem;file=run+(options.foot===1?'-alt':'');fallback=stem;range=options.npc?7.5:12;level=options.npc?.022:options.sprint?.065:.040;rate=.95+Math.random()*.10}
 else if(kind==='punch'||kind==='conversation'){range=12;level=kind==='conversation'?.055:.09}
 else if(kind==='burst'){range=115;level=.25}
 else if(kind==='horn'){range=60;level=.15}
 else if(kind==='plane-takeoff'){range=175;level=.16}
 else if(kind==='notice'||kind==='cash'||kind==='ui'){range=18;level=.09}
 else if(['water','flush','seat','fabric','bin','vending','meal','camera'].includes(kind)){range=18;level=.12}
 return{file,fallback,range,level,rate,position:valid(position)?position:null}}
export function fixtureSound(event,fixture){if(!event)return null;const type=event.kind||fixture?.type,action=event.action,phase=event.phase;if(phase==='completed'&&(action==='number1'||action==='number2'||type==='toilet'))return 'flush';if(phase!=='started')return null;if(action==='wash'||action==='spray'||action==='service')return 'water';if(action==='sit')return 'seat';if(action==='rest')return 'fabric';if(action==='discard')return 'bin';if(action==='drink'&&type==='vending')return 'vending';if(action==='meal')return 'meal';return null}
