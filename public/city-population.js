// Fixed, local-only Maverick City population and persistent identity registry.
const words=s=>s.trim().split(/\s+/);
export const FIRST=Object.freeze([...new Set(words(`
Maya DeAndre Tasha Jules Rico Nia Malik Cam Zoe Andre Lex Imani Dre Sasha Jay Kiki Tone Bree Marcus Lala Quan Vee Sky Deja
Aaron Abigail Adam Aisha Aaliyah Adrian Adriana Aiden Alan Alana Alberto Alejandro Alessandra Alex Alexander Alexandra Alexis Alice Alicia
Alina Alison Alma Amara Amelia Amir Amira Ana Andreia Andres Angela Angelica Anita Annabelle Anthony Antonio Aria Ariana Arturo Asher Ashley
Aubrey Audrey Aurora Austin Ava Axel Barbara Beatrice Benjamin Bianca Blake Brandon Brenda Brian Brianna Bruno Bryan Caleb Camille Carlos
Carmen Carolina Cassandra Catherine Cecilia Celeste Cesar Charles Charlotte Chloe Clara Claudia Colin Connor Cristina Damian Daniela Daniel
Danna David Dayana Dean Delilah Dennis Diana Diego Dominique Dylan Eden Edgar Eduardo Elias Elena Eli Elijah Elizabeth Ellen Eloise Emilio
Emma Emmanuel Enrique Eric Erika Ethan Eva Evelyn Ezra Fabian Fatima Felix Fernanda Fiona Frances Francis Franco Gabriel Gabriela Gavin
Genesis George Gia Gianna Gilbert Giselle Gloria Grace Grant Hannah Hector Helena Henry Hugo Ian Ibrahim Isaac Isabel Isabella Ismael
Ivan Ivy Jack Jacob Jade Jaime James Jasmine Javier Jean Jelani Jenna Jeremiah Jessica Joel Jordan Jose Joseph Joshua Juan Julia Julian
Juliana Juliet Justin Kai Karen Katherine Kayla Keith Kelsey Kevin Khadija Kian Laila Lana Laura Leah Leo Leon Leona Leonardo Liam
Lilian Lily Lina Logan Lorenzo Louis Lucia Lucas Lucy Luis Luisa Luna Lydia Maeve Manuel Marc Marco Maria Mariana Marie Mario Marisol
Martha Martin Mateo Matias Matthew Max Maxwell Megan Mia Michael Michelle Miguel Mila Miriam Molly Monica Nadia Naomi Natalia Nathan
Nathalie Nicholas Nico Noah Nora Omar Oscar Owen Pablo Paige Patrick Paul Paula Pedro Penelope Peter Rafael Ramon Ray Rebecca Renata
Rene Ricardo Riley Rita Roberto Rosa Ruby Ryan Sabrina Samuel Sara Sarah Selene Sebastian Sergio Serena Silas Simon Sofia Solomon
Stella Stephanie Talia Teresa Theo Thomas Tiago Tobias Tristan Valentina Valeria Vanessa Victor Violet Vivian Walter Xavier Yara Yasmin
Yusuf Zachary Zahra Zain Zaria
`))]);
export const LAST=Object.freeze([...new Set(words(`
Adams Ahmed Allen Almeida Alvarez Andersen Anderson Andrade Archer Armstrong Arnold Austin Ayala Bailey Baker Baldwin Banks Barnes Barrett
Bates Becker Bell Bennett Berry Bishop Blake Boone Boyd Bradley Brooks Brown Bryant Burke Burns Butler Cabrera Campos Carlson Carr
Carroll Carter Castillo Castro Chang Chapman Chen Cheng Clark Clarke Clayton Cole Coleman Collins Contreras Cook Cooper Cortez Costa Cox
Crawford Cruz Cullen Cunningham Curtis Daniels Davis Delgado Diaz Dixon Dominguez Donovan Duarte Duncan Edwards Ellis Emmanuel Evans
Farmer Fernandez Ferreira Fisher Flores Ford Foster Fowler Fox Franco Freeman Fuentes Fuller Garcia Gardner Garrett George Gilbert Gill
Gomez Gonzalez Gordon Graham Grant Gray Green Greene Griffin Guerra Gutierrez Hall Hamilton Hansen Hanson Harper Harris Hart Harvey
Hassan Hayes Henderson Herrera Hill Hoffman Holland Holmes Holt Howard Hudson Hughes Hunt Ibrahim Jackson James Jean Jenkins Jimenez
Johnson Jones Jordan Joseph Kelly Kennedy Khan Kim King Knight Kowalski Kumar Lane Lara Lawrence Lee Lewis Li Lin Lopez Louis Lowe
Luna Lynch Maldonado Malik Martinez Martin Mason Matthews Medina Mendes Mendoza Meyer Miller Mitchell Molina Moore Morales Moreno Morgan
Morris Murphy Murray Myers Navarro Nelson Nguyen Nichols Norris Norton Nunez Ochoa Oliver Olsen Ortiz Owens Palmer Park Parker Patel
Patterson Perez Perry Peterson Phillips Pierre Porter Powell Price Quinn Ramirez Ramos Reed Reyes Reynolds Richards Richardson Rios Rivera
Roberts Robinson Rocha Rodrigues Rodriguez Rogers Romero Rose Ross Ruiz Russell Salazar Sanchez Sanders Santos Scott Silva Simmons Singh
Smith Soto Spencer Stanley Stevens Stewart Sullivan Taylor Thomas Thompson Torres Tran Tucker Turner Vargas Vasquez Vega Walker Wallace
Walsh Ward Warren Washington Watson Weaver Webb Welch Wells West White Williams Wilson Wood Woods Wright Wu Young Zhang Zhou
`))]);
const LEGACY_DISTRICTS=['Projects','Downtown','Yards','Suburbs','Strip','Westgate'];
const NEW_DISTRICTS=['Maple Heights','Foundry Quarter','Westwood'];
const OUTER_DISTRICTS=['Northeast Lakeside','Cypress Park','Northgate Commons','North Ridge','Sunset Acres','Westhaven','Pinewood Reserve','Grand Market','Seabreeze Beach','Marina Beach'];
export const DISTRICTS=Object.freeze([...LEGACY_DISTRICTS,...NEW_DISTRICTS,...OUTER_DISTRICTS]);
export const COUNTS=Object.freeze({total:400,civilian:350,police:50});
export const DISTRICT_CENTERS=Object.freeze({Projects:[210,-40],Downtown:[0,0],Yards:[0,-110],Suburbs:[210,55],Strip:[100,30],Westgate:[-105,15],'Maple Heights':[-264,-88],'Foundry Quarter':[-264,44],Westwood:[-176,88],'Northeast Lakeside':[220,-352],'Cypress Park':[-176,-396],'Northgate Commons':[0,-396],'North Ridge':[308,-484],'Sunset Acres':[-528,-176],Westhaven:[-484,-352],'Pinewood Reserve':[-484,-484],'Grand Market':[0,-220],'Seabreeze Beach':[-396,136],'Marina Beach':[352,136]});
const JOBS=['cook','student','mechanic','retail worker','warehouse worker','barber','nurse','office worker','driver','teacher','unemployed','artist','clerk','gardener','construction worker','service worker','retired'];
const HERITAGES=['Afro-Caribbean','Latino','African American','Asian American','European American','Middle Eastern','South Asian','Mixed heritage'];
const SIZES=[1,3,2,5,4,2,1,4,3,5];
const rng=(n)=>{const x=Math.sin(n*9301+49297)*233280;return x-Math.floor(x)};
const pick=(a,n)=>a[Math.floor(rng(n)*a.length)];
export function buildPopulation(){
 const result=[],full=new Set();let family=0,remaining=0,hh=null;
 for(let i=0;i<COUNTS.total;i++){
  if(i===150||i===220)remaining=0; // appended households never alter original resident assignments
  if(!remaining){family++;remaining=SIZES[(family-1)%SIZES.length];hh={family,last:pick(LAST,family+391),district:i<150?LEGACY_DISTRICTS[(family*5+2)%6]:i<220?NEW_DISTRICTS[(family-1)%NEW_DISTRICTS.length]:OUTER_DISTRICTS[(family-1)%OUTER_DISTRICTS.length],heritage:pick(HERITAGES,family+244)}}
  const role=i>=100&&i<150?'police':'civilian',first=FIRST[i%FIRST.length];let name=first+' '+hh.last;
  if(full.has(name)){let offset=83;do{name=first+' '+LAST[(i+offset++)%LAST.length]}while(full.has(name))}full.add(name);
  const job=role==='police'?'officer':i>=97&&i<100?'judge':JOBS[(i*11+3)%JOBS.length];
  const district=hh.district,homeSeed=family*39,shift=7+(i%4),center=DISTRICT_CENTERS[district],householdX=center[0]+(homeSeed%7)*7-20,householdZ=center[1]+(Math.floor(homeSeed/7)%7)*7-20;
  result.push(Object.freeze({id:i,role,first,last:name.split(' ').at(-1),name,family:hh.family,household:hh.family,district,heritage:hh.heritage,age:18+(i*7)%55,job,cash:5+Math.floor(rng(i+2400)**2*900),shiftStart:role==='police'?(i%3)*8:shift,shiftEnd:role==='police'?((i%3)*8+8)%24:shift+8,homeSeed,address:Object.freeze({householdId:family,district,x:householdX,z:householdZ,label:district+' · Residence '+family}),traits:{social:rng(i+100),caution:rng(i+400),patience:rng(i+600)}}));
  remaining--;
 }
 return Object.freeze(result);
}
// Baseline identities remain immutable. Save-specific new arrivals append
// stable IDs; deceased residents remain in history and are never overwritten.
const BASE_POP=buildPopulation();export const POP=BASE_POP.slice();
const MAX_ARRIVALS=24;
function arrivalRecord(a){const source=POP[a.replaces]||BASE_POP[a.replaces];if(!source||source.role!=='civilian')return null;const id=a.id,first=String(a.first||'').slice(0,40),last=String(a.last||'').slice(0,40);if(!first||!last)return null;
 return Object.freeze({...source,id,first,last,name:first+' '+last,family:10000+id,age:22+(id*7)%35,job:['retail worker','cook','office worker','service worker','student'][id%5],cash:120,arrived:true,origin:String(a.origin||'Meridian Falls').slice(0,70),traits:{social:rng(id+100),caution:rng(id+400),patience:rng(id+600)}})}
export function syncArrivalPopulation(save){POP.splice(BASE_POP.length);const entries=Array.isArray(save?.airportResidents)?save.airportResidents:[];for(const a of entries.slice(0,MAX_ARRIVALS)){if(!a||a.id!==POP.length||!Number.isInteger(a.replaces)||a.replaces>=a.id)break;const r=arrivalRecord(a);if(!r)break;POP.push(r)}return POP.length}
export function addAirportResident(save,arrivalId,origin){if(!save||!arrivalId)return null;syncArrivalPopulation(save);const entries=save.airportResidents??=[];if(entries.length>=MAX_ARRIVALS||entries.some(x=>x.arrivalId===arrivalId))return null;const used=new Set(entries.map(x=>x.replaces)),victim=POP.find(r=>r.role==='civilian'&&r.job!=='judge'&&save.population?.[r.id]?.deceased===true&&!used.has(r.id));if(!victim)return null;const id=POP.length,existing=new Set(POP.map(r=>r.name));let first=FIRST[id%FIRST.length],last=LAST[(id*29+41)%LAST.length],i=0;while(existing.has(first+' '+last)&&i<LAST.length)last=LAST[(id*29+42+i++)%LAST.length];const a={id,replaces:victim.id,arrivalId:String(arrivalId).slice(0,80),origin:String(origin||'Meridian Falls').slice(0,70),first,last};entries.push(a);const r=arrivalRecord(a);if(r)POP.push(r);return r}
export function createRegistry(getSave){
 const active=new Map(),byMesh=new WeakMap();const keys=()=>getSave().populationBindings??={};
 const state=()=>getSave().population??={};
 const blank=()=>({trust:0,encounters:0,events:[],q:{},citations:0});
 const memory=id=>POP[id]?(state()[id]??=blank()):blank();
 function release(mesh){const id=byMesh.get(mesh);if(id===undefined)return;if(active.get(id)===mesh)active.delete(id);byMesh.delete(mesh);if(mesh.userData)delete mesh.userData.residentId}
 function inScene(mesh){if(!mesh?.parent)return false;if(!mesh.isObject3D)return true;let root=mesh;while(root.parent)root=root.parent;return root.isScene===true}
 function sweep(){for(const [id,mesh] of active)if(!inScene(mesh))release(mesh)}
 function claim(mesh,{role='civilian',preferredId,name,job,key,strictPreferred=false}={}){
  if(!mesh||!inScene(mesh))return null;const bound=byMesh.get(mesh);key??=mesh.userData?.populationKey;if(bound!==undefined){if(POP[bound].role!==role)return null;if(key)keys()[key]=bound;return POP[bound]}
  sweep();const bindings=keys(),saved=state(),available=p=>p&&p.role===role&&!active.has(p.id)&&!saved[p.id]?.deceased&&!(saved[p.id]?.prison?.releaseAt>(Number(getSave().clock)||0))&&(bindings['desert-mystery']!==p.id||key==='desert-mystery')&&(bindings['resident-'+p.id]!==p.id||key==='resident-'+p.id);const requested=Number.isInteger(preferredId)?preferredId:key===undefined?undefined:bindings[key];let r=POP[requested];
  if(!available(r)){
   if(strictPreferred)return null;
   r=POP.find(p=>available(p)&&(p.job!=='judge'||job==='judge')&&name&&(p.name===name||p.first.toLowerCase()===String(name).toLowerCase()))
     ||POP.find(p=>available(p)&&p.job===job)
     ||POP.find(p=>available(p)&&(p.job!=='judge'||job==='judge'));
  }
  if(!r)return null;
  active.set(r.id,mesh);byMesh.set(mesh,r.id);mesh.userData??={};mesh.userData.residentId=r.id;if(key){mesh.userData.populationKey=key;keys()[key]=r.id;}return r;
 }
 function bind(n,opts={}){const r=claim(n.g,{role:n.cop||n.officer?'police':'civilian',name:n.name,...opts});if(!r)return null;n.rid=r.id;n.id='resident-'+r.id;n.name=r.name;n.job=r.job;n.profileId=r.id;n.record=r;n.persona=n.persona||r.job;return r}
 function remember(id,event,delta=0){if(!POP[id])return null;const m=memory(id);m.trust=Math.max(-100,Math.min(100,(m.trust||0)+delta));m.encounters=(m.encounters||0)+1;m.events.push({kind:event,at:Number(getSave().clock)||0});m.events.splice(0,Math.max(0,m.events.length-12));return m}
 function interact(a,b,kind){if(a===b||!POP[a]||!POP[b])return;for(const [id,other] of [[a,b],[b,a]]){const m=memory(id),relations=m.relations??={},r=relations[other]??={talks:0,conflicts:0,games:0,affinity:0};if(kind==='conversation')r.talks++;else if(kind==='conflict')r.conflicts++;else if(kind==='game')r.games++;r.affinity=Math.max(-100,Math.min(100,r.affinity+(kind==='conflict'?-8:2)));r.lastAt=Number(getSave().clock)||0;const list=Object.entries(relations);if(list.length>24)delete relations[list.filter(([k])=>+k!==other).sort((a,b)=>a[1].lastAt-b[1].lastAt)[0][0]];}}
 return {records:POP,active,claim,bind,release,sweep,inScene,memory,remember,interact,forMesh:g=>POP[byMesh.get(g)],syncArrivals:()=>syncArrivalPopulation(getSave()),addArrival:(arrivalId,origin)=>addAirportResident(getSave(),arrivalId,origin),stats:()=>({...COUNTS,total:POP.length,civilian:POP.filter(r=>r.role==='civilian').length,living:POP.filter(r=>!state()[r.id]?.deceased).length,active:active.size,offscreen:Math.max(0,POP.filter(r=>!state()[r.id]?.deceased).length-active.size)}),};
}
