/* One body of Qi, four ways of using it. Each discipline is learned and practised separately,
   so mastering one does not give mastery of another. State: s.energy. */
(function(root){
 'use strict';
 const D={
  ki:{name:'Ki',how:'Internal reinforcement: close-range strikes hit up to 25% harder.'},
  magic:{name:'Magic',how:'Shaped spells: ranged and elemental arts hit up to 30% harder, close strikes 10% weaker.'},
  chakra:{name:'Chakra',how:'Circulation: recover up to 2% of max Qi every few seconds.'},
  nen:{name:'Nen',how:'A vow: up to 50% harder while below half health, 10% weaker otherwise.'}
 };
 function init(s){const e=s.energy||(s.energy={version:1,active:null,skill:{ki:0,magic:0,chakra:0,nen:0},t:0});return e}
 function choose(s,id){if(!D[id])return {ok:false,reason:'Unknown discipline'};init(s).active=id;return {ok:true}}
 /** Damage multiplier for one art. No discipline chosen means exactly 1, so old play is unchanged. */
 function mult(s,art){
  const e=s?.energy;if(!e?.active)return 1;
  const p=e.skill[e.active]/100,far=art&&((art.range||0)>5||(art.element&&art.element!=='neutral'));
  if(e.active==='ki')return far?1:1+.25*p;
  if(e.active==='magic')return far?1+.3*p:.9;
  if(e.active==='nen')return s.hp<s.maxHp/2?1+.5*p:.9;
  return 1;
 }
 /** Practice: each successful technique trains the active discipline, slower as it rises. */
 function practise(s){const e=s?.energy;if(!e?.active)return;e.skill[e.active]=Math.min(100,+(e.skill[e.active]+Math.max(.1,1-e.skill[e.active]/110)).toFixed(2))}
 function tick(s,dt){
  const e=s?.energy;if(e?.active!=='chakra')return;e.t+=dt;if(e.t<3)return;e.t=0;
  if(s.qi<s.maxQi){s.qi=Math.min(s.maxQi,s.qi+s.maxQi*.02*e.skill.chakra/100);practise(s);}
 }
 /** NPCs lean to a discipline by temperament. */
 function specialty(traits){return traits.aggression>60?'nen':traits.courage>55?'ki':traits.ambition>55?'magic':'chakra'}
 function render(c,s,env){
  const e=init(s),line=(t,tag='p')=>{const x=document.createElement(tag);x.textContent=t;c.append(x)};
  line('ENERGY DISCIPLINES','b');line('All four draw on your own Qi. Each keeps its own skill.');
  for(const [id,d] of Object.entries(D)){line(d.name+' · skill '+Math.floor(e.skill[id])+'/100'+(e.active===id?' · ACTIVE':''),'b');line(d.how);
   const b=document.createElement('button');b.textContent=e.active===id?'Practising '+d.name:'Practise '+d.name;b.disabled=e.active===id;b.onclick=()=>{choose(s,id);if(env){env.save();env.redraw()}};c.append(b)}
  const people=Object.values(s.lives?.people||{}).filter(p=>!p.dead),n={};for(const p of people){const k=specialty(p.traits);n[k]=(n[k]||0)+1}
  if(people.length)line('Villager aptitudes: '+Object.entries(n).map(([k,v])=>D[k].name+' '+v).join(' · '));
 }
 root.MurimEnergy={D,init,choose,mult,practise,tick,specialty,render};
})(typeof window!=='undefined'?window:globalThis);
