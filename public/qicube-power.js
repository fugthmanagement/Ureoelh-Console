// Jump, sprint, realm-based Qi you can see, and no more falling out of your realm.
export function init(Q,W){
 const {T,hero,folk,EX,scene}=Q,say=(t,s=4)=>Q.say(t,s),realm=a=>(a===hero?Q.state.step:a.rank|0)>>2;
 /* give back the Master realm the old penalty took */
 let fixed=false;EX.tick.push(()=>{const st=Q.state;if(fixed||!st.lore?.flags?.awake)return;fixed=true;if(!st.restored){st.restored=1;if(st.step<12){st.step=12;hero.rank=12;hero.max=hero.hp=100*Q.power(12);say('Your Master realm is restored.')}Q.save()}});
 /* jump and sprint */
 let jt=0,run=false;
 const mk=(t,css)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='position:fixed;left:150px;z-index:4;min-width:78px;min-height:46px;'+css;b.hidden=true;document.body.append(b);return b};
 const bJ=mk('⤴ Jump','bottom:80px'),bR=mk('» Sprint','bottom:26px');
 const jump=()=>{if(jt<=0&&!hero.down)jt=.001},sprint=()=>{run=!run;bR.style.background=run?'#2b6cff':''};
 bJ.onpointerdown=jump;bR.onpointerdown=sprint;addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='f')jump();if(k==='shift'&&!e.repeat)sprint()});
 Q.boost=()=>run?1.8:1;
 EX.after.push(()=>{if(jt>0){jt+=1/55;const u=jt/.75;hero.body.position.y+=Math.sin(Math.PI*Math.min(1,u))*3;if(u>=1)jt=0}});
 /* Qi: looks differ per person and grow with the realm */
 const HUES=['#6fd8ff','#ffd34d','#b06cff','#ff5a3c','#5dff9a','#ff6ad5','#ffffff'],kits=new Map();
 const glow=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending});
 const ball=new T.SphereGeometry(1,8,6),cone=new T.ConeGeometry(1,1,6,1,true);
 function kit(a){const seed=a===hero?2:Math.abs([...String(a.name||'x')].reduce((t,c)=>t*31+c.charCodeAt(0)|0,7)),lv=realm(a),step=a===hero?Q.state.step:a.rank|0,color=a===hero?'#b06cff':HUES[seed%HUES.length],parts=[],add=(parent,geo,x,y,z,sx,sy,sz,o=.5)=>{const m=new T.Mesh(geo,glow(color,o));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);parts.push(m);return m};
  if(step>=3)for(const arm of a.arms)add(arm,ball,0,-.6,0,.18+lv*.04,.18+lv*.04,.18+lv*.04);
  if(lv>=2&&a.sword)add(a.sword,cone,0,.7,0,.14+lv*.03,1.6+lv*.15,.14+lv*.03,.45);
  const flames=[];if(lv>=3){add(a.g,ball,0,1.1,0,.85+lv*.06,1.35+lv*.08,.85+lv*.06,.13);const n=3+(seed%4)+lv;for(let i=0;i<n;i++){const an=i/n*6.283,h=.7+((seed>>i)&3)*.3+(lv-3)*.3,m=add(a.g,seed%3===0?ball:cone,Math.cos(an)*.75,h*.5,Math.sin(an)*.75,.13+(seed%2)*.07,h,.13+(seed%2)*.07,.4);m.userData={an,h,seed,i};flames.push(m)}}
  return{parts,flames,lv}}
 const drop=(a,k)=>{for(const m of k.parts){m.removeFromParent();m.material.dispose()}kits.delete(a)};
 EX.after.push(()=>{const list=[hero,...folk,...Q.raiders,...EX.actors].filter(a=>a===hero?Q.aura&&Q.state.qi>0:a.g.visible&&!(a.down>0)&&(a.foe||Q.life?.mind.has(a))&&(a.mp??=60)>0&&realm(a)>0&&a.pos.distanceTo(hero.pos)<28).slice(0,10),want=new Set(list);
  for(const [a,k] of kits)if(!want.has(a)||k.lv!==realm(a))drop(a,k);
  for(const a of list){let k=kits.get(a);if(!k)kits.set(a,k=kit(a));for(const m of k.flames){const{an,h,seed,i}=m.userData,w=Q.clock*(1+seed%3*.6)+i;m.scale.y=h*(1+Math.sin(w*6)*.35);m.position.x=Math.cos(an+Q.clock*(seed%2?1:-1))*.75;m.position.z=Math.sin(an+Q.clock*(seed%2?1:-1))*.75}}})}
