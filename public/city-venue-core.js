// Public-venue attendance policies; actual physical actors and paths are supplied by the game.
const PUBLIC=new Set(['electronics','clothing','market','grocery','liquor','cafe','restaurant','hardware','bookstore','gallery','pawn','salon','gym','beach','hotel','repair','pet','guns','office']);
const NAMED={phone:'electronics',clothes:'clothing',store:'grocery',diner:'restaurant',guns:'guns',chop:'repair',pet:'pet'};
export const venueKind=id=>NAMED[id]||null;
export const publicVenue=kind=>PUBLIC.has(kind);
export const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function venueHours(kind,h){return ['hotel','market','liquor'].includes(kind)?h>=6&&h<24:h>=7&&h<21}
const jobs={electronics:['retail worker','electronics','clerk'],restaurant:['cook','service worker'],cafe:['cook','service worker'],repair:['mechanic'],office:['office worker','clerk'],gym:['service worker'],pet:['retail worker','service worker']};
export function staffEligible(r,branch,h,kind){if(!r||r.role!=='civilian')return false;const shift=r.shiftStart<=r.shiftEnd?h>=r.shiftStart&&h<r.shiftEnd:h>=r.shiftStart||h<r.shiftEnd;
 return shift&&(branch?.ownerId===r.id||(jobs[kind]||['retail worker','service worker','clerk']).includes(r.job))}
export function venueScore(n,branch,kind,h,distance,staff=false){
 if(!n||distance>22)return Infinity;
 const scheduled=n.goalTarget?.businessId===branch?.id,work=n.goal==='work',errand=['errands','social','shop','shopping','eat'].includes(n.goal);
 if(staff){if(!staffEligible(n.record,branch,h,kind))return Infinity;return distance-(branch?.ownerId===n.rid?40:0)-(scheduled&&work?18:0)}
 if(work||n.goal==='court'||n.goal==='safety'||n.goal==='recover'||n.goal==='home'&&!scheduled)return Infinity;
 return distance-(scheduled&&errand?20:0)-(errand?4:0);
}
export function venueCapacity(kind){return ['cafe','restaurant','market','grocery','electronics','clothing'].includes(kind)?4:3}
