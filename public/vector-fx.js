// Vector Strike effects and speed helpers: weapon handling, gun detail, sounds, hit feedback, mesh merging.

// Indexed like the model list: sidearm, assault, lmg, sniper, smg, shotgun.
export const HANDLING=[
  {kick:.012,side:.004,hip:.017,ads:.003,bloom:.006,reload:1.1,head:1.6,pellets:1,move:1.06,shot:[.09,900,190,.3]},
  {kick:.007,side:.004,hip:.022,ads:.002,bloom:.004,reload:1.5,head:1.6,pellets:1,move:1,shot:[.11,700,150,.34]},
  {kick:.006,side:.006,hip:.034,ads:.005,bloom:.003,reload:2.8,head:1.5,pellets:1,move:.9,shot:[.13,520,115,.38]},
  {kick:.045,side:.008,hip:.075,ads:0,bloom:0,reload:2.1,head:2.2,pellets:1,move:.93,shot:[.34,420,90,.5]},
  {kick:.005,side:.005,hip:.019,ads:.004,bloom:.003,reload:1.2,head:1.5,pellets:1,move:1.07,shot:[.075,1100,210,.27]},
  {kick:.035,side:.01,hip:.05,ads:.032,bloom:0,reload:2.2,head:1.3,pellets:9,move:.98,shot:[.26,380,80,.55]}
];
// Shotgun model damage is the value for one full blast; each pellet carries this share of it.
export const PELLET_SHARE=.17;

export const falloff=(dist,range)=>1-.45*Math.max(0,Math.min(1,(dist/range-.35)/.65));

export function statBars(w,i){
  const h=HANDLING[i];
  return [['Damage',Math.min(100,w.damage*(i===5?1.4:1.25))],['Fire rate',Math.min(100,9/w.rate+6)],['Range',Math.min(100,w.range/1.8)],['Control',Math.max(8,100-h.kick*1900)],['Mobility',(h.move-.8)*350]];
}

/* Extra furniture so guns read as more than a few blocks. Positions come from the model's own parts. */
export function detailGun(gun,w,i,add){
  const part=n=>w.parts.find(p=>p[0]===n),body=part('receiver')||part('slide'),barrel=part('barrel'),stock=part('stock'),grip=part('grip');
  if(!body)return;
  const [,x,y,z,a,b,d]=body,top=y+b/2;
  add('#15191b',x+a/2+.004,y+.02,z+.05,.008,.045,.11);
  add('#8b9294',x+a/2+.012,y+.035,z+.14,.02,.02,.03);
  add('#15191b',x,y-b/2-.045,z+.06,.022,.012,.11);
  if(i!==0)for(let k=0;k<7;k++)add('#20262a',x,top+.012,z-d/2+.045+k*d/7.5,a*.55,.016,.022);
  if(barrel){const tip=barrel[3]-barrel[6]/2;add('#14181a',x,barrel[2],tip-.02,barrel[4]*1.6,barrel[5]*1.6,.05)}
  const guard=part('guard')||part('wood');
  if(guard)for(let k=0;k<4;k++)for(const s of [-1,1])add('#171b1d',guard[1]+s*(guard[4]/2+.003),guard[2],guard[3]-guard[6]/2+.04+k*guard[6]/4.3,.007,guard[5]*.4,.026);
  if(stock)add('#14181a',stock[1],stock[2],stock[3]+stock[6]/2+.015,stock[4]*1.05,stock[5]*1.1,.035);
  if(grip)for(let k=0;k<3;k++)add('#141819',grip[1],grip[2]-.04+k*.035,grip[3]-grip[6]/2-.002,grip[4]*.8,.008,.008);
}

/* One noise buffer shared by every shot, shaped per weapon with a filter and a low thump. */
let noiseBuf=null;
export function shotSound(audio,i,volume=1){
  if(!audio||audio.state!=='running'||volume<=0)return;
  const [len,cut,thump,vol]=HANDLING[i].shot,t=audio.currentTime;
  if(!noiseBuf||noiseBuf.sampleRate!==audio.sampleRate){noiseBuf=audio.createBuffer(1,audio.sampleRate*.5,audio.sampleRate);const d=noiseBuf.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1}
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();
  s.buffer=noiseBuf;f.type='lowpass';f.frequency.setValueAtTime(cut*7,t);f.frequency.exponentialRampToValueAtTime(cut,t+len);
  g.gain.setValueAtTime(vol*volume,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  s.connect(f).connect(g).connect(audio.destination);s.start(t);s.stop(t+len);
  const o=audio.createOscillator(),og=audio.createGain();
  o.frequency.setValueAtTime(thump,t);o.frequency.exponentialRampToValueAtTime(40,t+len*.7);
  og.gain.setValueAtTime(vol*.7*volume,t);og.gain.exponentialRampToValueAtTime(.001,t+len*.8);
  o.connect(og).connect(audio.destination);o.start(t);o.stop(t+len);
}

export function createFeedback(){
  const layer=document.createElement('div');layer.id='fx';
  layer.innerHTML='<div id="hitMark"><i></i><i></i><i></i><i></i></div><div id="killBanner"></div><div id="hurtArrow"></div>';
  document.body.append(layer);
  const mark=layer.querySelector('#hitMark'),banner=layer.querySelector('#killBanner'),arrow=layer.querySelector('#hurtArrow');
  const replay=(el,cls)=>{el.className='';void el.offsetWidth;el.className=cls};
  return {
    hit(damage,crit,kill){
      replay(mark,'on'+(kill?' kill':crit?' crit':''));
      const n=document.createElement('b');n.className='dmgNum'+(crit?' crit':'');n.textContent=Math.round(damage);
      n.style.marginLeft=(Math.random()*50+14)+'px';n.style.marginTop=(Math.random()*30-34)+'px';
      layer.append(n);setTimeout(()=>n.remove(),650);
    },
    kill(name,crit,streak){
      banner.innerHTML='';const a=document.createElement('strong'),b=document.createElement('span');
      a.textContent=streak>=5?'RAMPAGE ×'+streak:streak>=3?'TRIPLE THREAT ×'+streak:streak===2?'DOUBLE DOWN':crit?'HEADSHOT':'ENEMY DOWN';
      b.textContent=name;banner.append(a,b);replay(banner,'on');
    },
    hurt(angle){arrow.style.setProperty('--a',angle+'rad');replay(arrow,'on')},
    clear(){mark.className=banner.className=arrow.className=''}
  };
}

/* Join boxes that share a material into one mesh per map cell. Returns how many meshes were saved. */
export function mergeStatic(T,root,keep,cell=60){
  root.updateMatrixWorld(true);
  const groups=new Map(),inverse=new T.Matrix4().copy(root.matrixWorld).invert(),m4=new T.Matrix4(),p=new T.Vector3();
  const visit=o=>{
    if(keep.has(o)||o.isLOD||o.isInstancedMesh||!o.visible)return;
    if(o.isMesh&&!o.children.length&&!o.material.transparent&&!o.userData.keep){
      p.setFromMatrixPosition(o.matrixWorld);
      const key=o.material.uuid+':'+Math.floor(p.x/cell)+':'+Math.floor(p.z/cell);
      (groups.get(key)||groups.set(key,[]).get(key)).push(o);
      return;
    }
    for(const child of o.children)visit(child);
  };
  for(const child of root.children)visit(child);
  let saved=0;
  for(const list of groups.values()){
    if(list.length<2)continue;
    const parts=list.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(m4.multiplyMatrices(inverse,o.matrixWorld));return g});
    const out=new T.BufferGeometry();
    for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
      const data=new Float32Array(parts.reduce((n,g)=>n+g.attributes[name].count*size,0));
      let at=0;for(const g of parts){data.set(g.attributes[name].array,at);at+=g.attributes[name].count*size}
      out.setAttribute(name,new T.BufferAttribute(data,size));
    }
    parts.forEach(g=>g.dispose());
    const mesh=new T.Mesh(out,list[0].material);mesh.userData.merged=true;
    list.forEach(o=>o.removeFromParent());
    root.add(mesh);saved+=list.length-1;
  }
  return saved;
}

/* Lower or raise render resolution to hold a smooth frame rate. */
export function createScaler(renderer,maxRatio){
  let sum=0,n=0,ratio=null;
  return {
    reset(){ratio=maxRatio();renderer.setPixelRatio(ratio);sum=n=0},
    sample(dt){
      if(ratio===null||dt<=0||dt>.25)return;
      sum+=dt;if(++n<90)return;
      const avg=sum/n;sum=n=0;
      const next=avg>1/42?Math.max(.6,ratio-.15):avg<1/57?Math.min(maxRatio(),ratio+.1):ratio;
      if(next!==ratio){ratio=next;renderer.setPixelRatio(ratio)}
    }
  };
}
