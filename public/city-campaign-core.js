// Stable original follow-up missions independent from the five authored
// set-pieces and numeric legacy story mission/checkpoint fields.
export const CHAPTERS=Object.freeze([
 {id:'ch-home',name:'The Keys Still Fit',missions:[
  {id:'home-mail',name:'A Letter for Mama',type:'parcel',from:'mail',to:'family',item:'Family letter',pay:0,desc:'Collect the letter from the project lobby mailbox and bring it to Mama inside the apartment.'},
  {id:'home-neighbor',name:'Back on the Block',type:'conversation',area:'home',pay:0,desc:'Speak with an actual resident near the projects and ask about their day.'}]},
 {id:'ch-rent',name:'Friday Comes Fast',missions:[
  {id:'rent-shift',name:'An Honest Day',type:'wage',source:'shift',pay:0,desc:'Finish a real paid day shift at Community Court, or an office shift.'},
  {id:'rent-groceries',name:'Something for the Table',type:'parcel',from:'store',to:'family',item:'Grocery parcel',pay:25,desc:'Collect a sealed grocery parcel at Corner Store and deliver it to the family apartment.'}]},
 {id:'ch-choices',name:'Your Own Lane',missions:[
  {id:'lane-handset',name:'Stay in Touch',type:'handset',from:'phone',pay:0,desc:'Visit S.A.E. and check in at its real counter with a working smartphone.'},
  {id:'lane-clinic',name:'A Little Help',type:'parcel',from:'store',to:'hospital',item:'Clinic supply parcel',pay:35,desc:'Pick up a sealed supply parcel at Corner Store and hand it over at the hospital reception.'}]},
 {id:'ch-records',name:'The Weight of a Choice',missions:[
  {id:'records-receipt',name:'A Clean Record of It',type:'parcel',from:'courthouse',to:'family',item:'Household receipt',pay:0,desc:'Collect a fictional household receipt at the courthouse clerk and bring it to Mama.'},
  {id:'records-community',name:'Listen to the Neighborhood',type:'conversation',area:'courthouse',pay:0,desc:'Talk to a real local resident near the civic district about their day or community.'}]},
 {id:'ch-tomorrow',name:'A Different Tomorrow',missions:[
  {id:'future-contract',name:'Work That Lasts',type:'wage',source:'contract',pay:0,desc:'Complete a real paid city delivery contract from Contacts.'},
  {id:'future-family',name:'Tomorrow at Home',type:'family',from:'family',pay:0,desc:'Return to the family apartment for a final conversation about the rent and your choices.'}]}
]);
export const SIDE=Object.freeze(Object.fromEntries(CHAPTERS.flatMap((c,i)=>c.missions.map(m=>[m.id,{...m,chapter:i}]))));
const own=(o,k)=>Object.hasOwn(o,k);
export function campaignState(s){const q=s.campaign??={v:1,active:null,done:{}};q.done=q.done&&typeof q.done==='object'?q.done:{};if(q.active&&!own(SIDE,q.active.id))q.active=null;return q}
export const unlocked=(s,id)=>!!SIDE[id]&&(Number(s.mission)||0)>SIDE[id].chapter;
export function beginCampaign(s,id){const q=campaignState(s);if(!unlocked(s,id)||q.active||q.done[id])return false;const m=SIDE[id];q.active={id,phase:m.type==='parcel'?'collect':'objective',started:Number(s.clock)||0,carry:null};return true}
export function collectCampaign(s,id,verified){const q=campaignState(s),a=q.active,m=SIDE[id];if(!verified||a?.id!==id||m?.type!=='parcel'||a.phase!=='collect'||a.carry)return false;a.phase='deliver';a.carry=m.item;return true}
export function finishCampaign(s,id,evidence,verified){const q=campaignState(s),a=q.active,m=SIDE[id];if(!verified||!m||a?.id!==id||q.done[id]||m.type==='parcel'&&(a.phase!=='deliver'||a.carry!==m.item))return false;
 q.done[id]={at:Number(s.clock)||0,evidence:String(evidence||'confirmed').slice(0,100),pay:m.pay};q.active=null;return{pay:m.pay,rep:1,name:m.name}}
export function chaptersFor(s){const q=campaignState(s),n=Math.min(5,Math.max(0,Number(s.mission)||0));return CHAPTERS.map((c,i)=>({id:c.id,name:c.name,index:i,authored:n>i,unlocked:n>=i,finished:(n>i?1:0)+c.missions.filter(m=>q.done[m.id]).length,missions:c.missions.map(m=>({...m,done:!!q.done[m.id],unlocked:unlocked(s,m.id),active:q.active?.id===m.id}))}))}
