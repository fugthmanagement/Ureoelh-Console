// Competitive-shooter dressing for every arena: lanes, lettered sites, mid doors, arches, trim, lamps, stacks and a town skyline.
// Original layouts and art. Only low stacks and door leaves block movement; everything else is scenery.
export function dressMap(name,c,limit){
 const {scene,box,obstacle,T}=c,L=limit-2,night=name==='Neon District';
 const P={Nuketown:['#cdb98a','#8f7d5a','#d8cdb0'],Crash:['#cfb47e','#9a7f52','#e0cfa4'],'Green Valley':['#b7a882','#7c6e50','#cfc6a6'],Pinewood:['#9a8768','#665640','#b6a98a'],'Iron District':['#8d908c','#585d5c','#b9bcb6'],'Coastal Port':['#aaa28e','#6e6a5d','#d5cdb8'],'Neon District':['#3a3d52','#22243a','#5a5e80']}[name]||['#b3a284','#776a52','#cfc4a8'],[stone,dark,light]=P;
 const flat=(x,z,w,d,col,y=.03)=>box(scene,col,x,y,z,w,.02,d);
 /* Urban districts use boulevard asphalt, curb lines, and visible crossing geometry. */
 if(['Mid-City','Downtown','Subway','Neighborhood'].includes(name)){
  const asphalt=name==='Subway'?'#252d32':'#343b40',curb='#8c918e';
  flat(0,0,L*1.9,18,asphalt,.025);flat(0,-L*.48,L*1.9,8,asphalt,.03);flat(0,L*.48,L*1.9,8,asphalt,.03);
  for(const z of[-L*.48,L*.48])for(const side of[-1,1])flat(0,z+side*5,L*1.9,.22,curb,.09);
  for(const x of[-L*.43,L*.43])for(let k=-4;k<=4;k++)flat(x+k*1.2,0,.65,4.5,light,.11);
  for(let z=-L*.82;z<L*.82;z+=12){flat(-L*.22,z,.12,3,'#e5bd55',.1);flat(L*.22,z,.12,3,'#e5bd55',.1)}
  for(const x of[-L*.48,L*.48])for(const z of[-L*.48,L*.48]){box(scene,'#7d8587',x,0,z,1.4,.25,1.4);box(scene,'#d8cbb1',x,1.7,z,.12,3.4,.12);box(scene,'#e8d6a7',x,3.5,z,.65,.22,.65)}
 }else{
  /* three lanes and a crossing, so routes read at a glance */
  for(const x of [-L*.68,0,L*.68]){const lane=flat(x,0,7,L*1.7,stone);c.styleSurface?.(lane,name==='Crash'||name==='Nuketown'?'sand':name==='Pinewood'?'forest':'concrete',7,L*1.7);}
  for(const z of [-L*.52,L*.52]){const lane=flat(0,z,L*1.45,5,stone,.045);c.styleSurface?.(lane,name==='Pinewood'?'forest':'concrete',L*1.45,5);}
  flat(0,0,L*1.45,5,light,.06);
  for(let z=-L*.8;z<L*.8;z+=6){flat(0,z,.25,2,light,.07)}
 }

 /* bomb sites, placed where Search and Destroy puts them */
 const letter={A:[[-1,0,.3,3],[1,0,.3,3],[0,-1.4,2.3,.3],[0,.1,2.3,.3]],B:[[-1,0,.3,3.2],[0,-1.5,2,.3],[0,0,2,.3],[0,1.5,2,.3],[1,-.75,.3,1.3],[1,.75,.3,1.3]],C:[[-1,0,.3,3],[0,-1.4,2.3,.3],[0,1.4,2.3,.3]]};
 for(const [id,fx,fz] of [['A',.2,-.52],['B',.42,0],['C',.2,.52]]){const x=L*fx,z=L*fz;for(const s of [-1,1]){flat(x,z+s*4.6,9.5,.3,'#e0a526',.09);flat(x+s*4.6,z,.3,9.5,'#e0a526',.09)}for(const [a,b,w,d] of letter[id])flat(x+a,z+b,w,d,'#e8442e',.1)}
 /* mid doors: two leaves with a gap, a lintel over them */
 for(const z of [-L*.28,L*.28]){for(const s of [-1,1]){box(scene,'#6b4a2c',s*3.4,1.7,z,3.4,3.4,.35);obstacle(s*3.4,z,3.4,.35);for(const y of [.5,1.7,2.9])box(scene,'#2e2118',s*3.4,y,z,3.5,.16,.42);box(scene,stone,s*5.6,2.4,z,1,4.8,1);obstacle(s*5.6,z,1,1)}box(scene,stone,0,4.7,z,12.2,.7,1)}
 /* arches over the side lanes */
 for(const x of [-L*.68,L*.68])for(const z of [-L*.36,L*.36]){for(const s of [-1,1]){box(scene,stone,x+s*4.1,2.3,z,.9,4.6,1.2);obstacle(x+s*4.1,z,.9,1.2)}box(scene,stone,x,4.95,z,9.1,.7,1.2);box(scene,dark,x,5.4,z,9.6,.22,1.5)}
 /* stacked cover at the lane ends, mirrored so both teams get the same */
 for(const m of [-1,1])for(const [x,z] of [[L*.68+2.4,L*.14],[-L*.68-2.4,L*.6],[4.6,L*.66]]){const X=x*m,Z=z*m;box(scene,'#8a6f45',X,.7,Z,1.4,1.4,1.4);box(scene,'#9b7d4e',X+1.5,.55,Z,1.2,1.1,1.2);box(scene,'#7b623d',X+.2,1.9,Z,1,1,1);obstacle(X,Z,1.4,1.4);obstacle(X+1.5,Z,1.2,1.2);box(scene,'#44573f',X-1.3,.6,Z,.9,1.2,.9);obstacle(X-1.3,Z,.9,.9)}
 /* lamps */
 for(const x of [-L*.84,L*.84])for(let z=-L*.75;z<=L*.75;z+=L*.5){box(scene,'#2b2f31',x,2.4,z,.18,4.8,.18);box(scene,night?'#2ef2ff':'#ffe6a0',x,4.9,z,.7,.3,.7)}
 /* wall trim and the town beyond the wall */
 for(const s of [-1,1]){box(scene,dark,0,5.15,s*(limit+.2),limit*2,.4,1.4);box(scene,dark,s*(limit+.2),5.15,0,1.4,.4,limit*2)}
 if(!T)for(let i=0;i<40;i++){const side=i%4,t=-limit+((i/4|0)+.5)*(limit/5),h=8+(i*7)%9,w=6+(i*5)%5,out=limit+6+(i%3)*2,x=side<2?t:(side===2?-out:out),z=side<2?(side?out:-out):t,col=[stone,light,dark][i%3];
  box(scene,col,x,h/2,z,w,h,w);box(scene,dark,x,h+.3,z,w+.6,.6,w+.6);const front=side<2?[x,z+(side?-w/2-.05:w/2+.05),1.1,.08]:[x+(side===2?w/2+.05:-w/2-.05),z,.08,1.1];
  for(let y=3;y<h-1;y+=3)box(scene,night&&(i+y)%2?'#ffdf6e':'#2c3940',front[0],y,front[1],front[2],1.3,front[3]);if(i%5===0){box(scene,light,x,h+2,z,w*.5,3,w*.5);box(scene,dark,x,h+4,z,w*.3,1,w*.3)}}
 /* Distant city is a single front-facing atlas on each horizon edge, not dozens of live buildings. */
 if(T&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const x=canvas.getContext('2d');
  const scenic=name==='Green Valley'||name==='Pinewood'||name==='Crash',port=name==='Coastal Port',desert=name==='Crash'||name==='Nuketown';
  // Two layers of painted horizon silhouettes instead of hundreds of facade
  // meshes. Transparent sky means the map's atmosphere also shows through.
  let seed=71;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  if(scenic){
    for(let layer=0;layer<2;layer++){
      x.fillStyle=desert?(layer?'#a08e76':'#b3a58d'):(layer?'#5e756b':'#849b92');x.beginPath();x.moveTo(0,192);
      for(let px=0;px<=768;px+=24)x.lineTo(px,layer?122+Math.sin(px*.027)*12-rnd()*38:78+Math.sin(px*.014)*33-rnd()*35);
      x.lineTo(768,192);x.closePath();x.fill();
    }
    if(!desert)for(let px=0;px<=768;px+=7+rnd()*12){const h=13+rnd()*36;x.fillStyle='#466658';x.beginPath();x.moveTo(px-5,162);x.lineTo(px,162-h);x.lineTo(px+5,162);x.fill()}
  }else{
    for(let layer=0;layer<2;layer++)for(let px=0;px<768;){
      const w=18+rnd()*34,h=layer?(name==='Nuketown'?20:37)+rnd()*(name==='Nuketown'?27:88):23+rnd()*90;
      x.fillStyle=layer?(night?['#293346','#303c50','#404958'][Math.floor(rnd()*3)]:desert?['#9c8b71','#aa9c85','#867e70'][Math.floor(rnd()*3)]:['#596970','#718087','#858b87'][Math.floor(rnd()*3)]):(night?'#495368':'#a2aeb0');x.fillRect(px,192-h,w,h);
      if(layer){x.fillStyle=night?'#1d2934':'#67767a';x.fillRect(px,192-h,w,2);for(let wy=199-h;wy<187;wy+=12)for(let wx=px+5;wx<px+w-4;wx+=9){x.fillStyle=night?(rnd()>.68?'#d8bc7f':'#536b83'):rnd()>.33?'#a7bcc0':'#74878a';x.fillRect(wx,wy,4,6)}}
      px+=w+3;
    }
    if(port){x.strokeStyle='#51696d';x.lineWidth=3;for(const px of[110,380,650]){x.beginPath();x.moveTo(px,191);x.lineTo(px,37);x.lineTo(px+67,45);x.moveTo(px,37);x.lineTo(px-24,55);x.moveTo(px+60,45);x.lineTo(px+60,96);x.stroke();}}
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=1;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,transparent:true,alphaTest:.14,depthWrite:false,fog:true});
  for(const [px,pz,rot] of [[0,-limit-25,0],[0,limit+25,Math.PI],[-limit-25,0,Math.PI/2],[limit+25,0,-Math.PI/2]]){
   const plane=new T.Mesh(new T.PlaneGeometry(limit*3.1,42),mat);plane.position.set(px,20,pz);plane.rotation.y=rot;plane.userData.noCull=true;plane.userData.keep=true;plane.userData.vectorHorizon=true;scene.add(plane)
  }
 }

}
