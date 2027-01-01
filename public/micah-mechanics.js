(() => {
  "use strict";
  const ABC="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const WORDS=["apple","ball","cat","dog","elephant","fish","grapes","hat","ice cream","juice","kite","lion","moon","nest","orange","pig","queen","rainbow","sun","tree","umbrella","van","whale","xylophone","yo-yo","zebra"];
  const ICONS=["🍎","⚽","🐱","🐶","🐘","🐟","🍇","🎩","🍦","🧃","🪁","🦁","🌙","🪺","🍊","🐷","👑","🌈","☀️","🌳","☂️","🚐","🐋","🎵","🪀","🦓"];
  const PALETTE=["#f58eac","#75bdf4","#ffd373","#a3d57b","#b99cee"];
  const el=(tag,cls="",text)=>{const e=document.createElement(tag);e.className=cls;if(text!==undefined)e.textContent=text;return e};
  const button=(text,action,cls="mg-piece",label)=>{const b=el("button",cls,text);b.type="button";b.onclick=()=>action(b);if(label)b.setAttribute("aria-label",label);return b};
  function play(id,stage,api){
    if(!api)return false;
    const n=(api.letter||0)%26,L=ABC[n],letters=[L,ABC[(n+1)%26],ABC[(n+2)%26]],say=api.say,sound=api.sound,hop=api.hop;
    stage.classList.add("mg-stage","mg-game-"+id);
    const prompt=el("h2","mg-title"),scene=el("div","mg-scene"),tray=el("div","mg-tray"),status=el("p","mg-status","");status.setAttribute("role","status");
    const describe=(str)=>{prompt.textContent=str;status.textContent="Tap to play!"};
    const success=str=>{status.textContent=str;api.happy(str)};
    const feedback=(b,word,pitch=580)=>{hop?.(b);sound(pitch);if(word)say(word)};
    const make=(host,txt,action,cls,label)=>{const b=button(txt,action,cls,label);b.style.setProperty("--tile",PALETTE[host.children.length%PALETTE.length]);host.append(b);return b};
    const decorate=(text,cls="mg-bigart")=>{const e=el("div",cls,text);scene.append(e);return e};
    const tally=(num,max)=>status.textContent="★".repeat(num)+"☆".repeat(max-num);
    stage.append(prompt,scene,tray,status);
    if(id==="train"){
      describe("Tap letters to connect the train");const track=el("div","mg-track");const engine=el("span","mg-engine","🚂");track.append(engine);scene.append(track);
      const cards=letters.map((l,i)=>make(tray,l,b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");const cart=el("span","mg-cart",l);cart.style.setProperty("--tile",PALETTE[i]);track.append(cart);feedback(cart,l,520+i*100);tally(track.children.length-1,3);if(track.children.length===4){track.classList.add("mg-running");success("Choo choo! Train ready!")}},"mg-letter",l));
      return true;
    }
    if(id==="plane"){
      describe("Tap the bags to load the airplane");const plane=decorate("✈️","mg-plane"),cargo=el("div","mg-cargo");scene.append(cargo);let loaded=0;
      [0,1,2].forEach(i=>{const j=(n+i)%26;make(tray,"🧳 "+ICONS[j],b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");cargo.append(el("span","",ICONS[j]));loaded++;feedback(plane,WORDS[j]);if(loaded===3){plane.classList.add("mg-fly");success("Ready for takeoff!")}},"mg-cargobag","Load "+WORDS[j])});return true;
    }
    if(id==="garage"){
      describe("Tap cars to park them in the garages");const garages=el("div","mg-garages");scene.append(garages);let count=0;
      letters.forEach((l,i)=>{const g=el("div","mg-garage");g.style.setProperty("--tile",PALETTE[i]);g.append(el("b","",l));garages.append(g);make(tray,"🚗 "+l,b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");g.append(el("span","mg-parked",["🚙","🚗","🚕"][i]));count++;feedback(g,l);if(count===3)success("All the cars are home!") },"mg-car","Park "+l)});return true;
    }
    if(id==="case"||id==="sort"){
      describe(id==="case"?"Tap big and little letters to pack them":"Tap letters to put them in baskets");
      const bins=letters.slice(0,2).map((l,i)=>{const b=el("div","mg-bin",id==="case"?"🎒 "+l:"🧺 "+l);b.style.setProperty("--tile",PALETTE[i]);scene.append(b);return b});let packed=0;
      letters.slice(0,2).forEach((l,i)=>[l,l.toLowerCase()].forEach(v=>make(tray,v,b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");bins[i].append(el("span","mg-bin-item",v));feedback(bins[i],v.toUpperCase());if(++packed===4)success(id==="case"?"All packed!":"Lovely sorting!") },"mg-letter",v)));return true;
    }
    if(id==="balloon"){
      describe("Pop the balloons and hear the letters");const cloud=el("div","mg-floatfield");scene.append(cloud);let popped=0;
      [...letters,...letters].forEach((l,i)=>{const b=make(cloud,l,b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-popped");b.textContent="✦";feedback(b,l,630+i*40);if(++popped===6)success("Pop pop hooray!") },"mg-balloon","Pop "+l+" balloon "+(i+1));b.style.setProperty("--tile",PALETTE[i%5])});return true;
    }
    if(id==="animal"){
      describe("Help the hungry little animals");let count=0;["🐰","🐻","🐱"].forEach((a,i)=>{const card=el("div","mg-animal-card");const animal=el("span","mg-animal",a);card.append(animal,el("span","mg-animal-food",["🥕","🍯","🐟"][i]));scene.append(card);make(tray,["🥕","🍯","🐟"][i],b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");card.classList.add("mg-fed");card.lastChild.textContent="💛";feedback(animal,["Bunny","Bear","Kitten"][i]);if(++count===3)success("Happy little friends!") },"mg-food",["Feed bunny","Feed bear","Feed kitten"][i])});return true;
    }
    if(id==="door"){
      describe("Tap each door to meet a friend");let opened=0;const doors=el("div","mg-doors");scene.append(doors);
      [0,1,2].forEach(i=>{const j=(n+i)%26;make(doors,"🚪",b=>{if(!b.dataset.used){b.dataset.used="1";b.classList.add("mg-open-door");b.replaceChildren(el("span","",ICONS[j]),el("b","",ABC[j]));opened++}feedback(b,WORDS[j]);say(ABC[j]);if(opened===3)success("Hello, friends!") },"mg-door","Open door "+(i+1))});return true;
    }
    if(id==="puzzle"||id==="shape"){
      describe(id==="puzzle"?"Tap pieces to build "+L:"Tap shapes to fill the picture");
      const board=el("div",id==="puzzle"?"mg-puzzleboard":"mg-shape-board");scene.append(board);let filled=0;
      const symbols=id==="puzzle"?["◤","◥","◣","◢"]:["●","▲","■","★"];
      const slots=symbols.map((v,i)=>{const q=el("div","mg-slot",v);q.style.setProperty("--tile",PALETTE[i]);board.append(q);return q});
      symbols.forEach((v,i)=>make(tray,v,b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");slots[i].classList.add("mg-filled");feedback(slots[i],id==="puzzle"?L:["Circle","Triangle","Square","Star"][i]);if(++filled===4){if(id==="puzzle"){board.classList.add("mg-completed-letter");board.textContent=L}success("Beautiful work!")} },"mg-shapepiece",id==="puzzle"?"Place piece "+(i+1):["Circle","Triangle","Square","Star"][i]));return true;
    }
    if(id==="fish"){
      describe("Tap the fish to swim with them");scene.classList.add("mg-water");let caught=0;const reef=el("div","mg-reef");scene.append(reef);letters.forEach((l,i)=>{const f=make(reef,"🐟 "+l,b=>{if(!b.dataset.used){b.dataset.used="1";caught++;b.classList.add("mg-fish-found")}feedback(b,l,450+i*100);if(caught===3)success("All the fish say hello!") },"mg-fish","Fish "+l);const swim=el("span","mg-fish-swim","🐟 "+l);f.replaceChildren(swim);swim.style.animationDelay=(-i*.8)+"s"});return true;
    }
    if(id==="count"){
      describe("Tap apples to fill the basket");const tree=el("div","mg-tree");scene.append(tree);const basket=el("div","mg-basket","🧺");tray.append(basket);let num=0,max=3+n%3;
      for(let i=0;i<max;i++)make(tree,"🍎",b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-picked");basket.append(el("span","", "🍎"));feedback(basket,String(++num),440+num*85);tally(num,max);if(num===max)success("A basket full of apples!") },"mg-fruit","Pick apple "+(i+1));return true;
    }
    if(id==="colors"){
      describe("Paint the flowers with rainbow colors");const garden=el("div","mg-color-garden");scene.append(garden);let count=0;
      const flowers=PALETTE.map(c=>{const x=el("span","mg-color-flower","✿");x.style.setProperty("--tile",c);garden.append(x);return x});
      PALETTE.forEach((c,i)=>{const b=make(tray,"●",b=>{const f=flowers[i];if(!f.classList.contains("mg-filled")){count++;f.classList.add("mg-filled")}feedback(f,["Pink","Blue","Yellow","Green","Purple"][i]);if(count===5)success("Rainbow flowers!") },"mg-color",["Pink","Blue","Yellow","Green","Purple"][i]);b.style.setProperty("--tile",c)});return true;
    }
    if(id==="sequence"){
      describe("Tap the stepping stones along the letter path");const path=el("div","mg-path");scene.append(path);let steps=0;letters.forEach((l,i)=>{const b=make(path,l,b=>{if(b.dataset.used)return;b.dataset.used="1";b.classList.add("mg-stepped");feedback(b,l);if(++steps===3)success("You walked the letter path!") },"mg-step",l);b.style.setProperty("--tile",PALETTE[i])});return true;
    }
    if(id==="trampoline"){
      describe("Tap Leo to jump and touch the stars");const stars=el("div","mg-stars","☆ ☆ ☆");scene.append(stars);const pad=el("div","mg-trampoline-pad");scene.append(pad);
      const leo=button("",b=>{hop?.(b,"mg-leo-jump");sound(580+Math.min(3,Number(b.dataset.jumps||0))*100);let x=Number(b.dataset.jumps||0)+1;b.dataset.jumps=x;stars.textContent="★ ".repeat(Math.min(3,x))+"☆ ".repeat(Math.max(0,3-x));say("Bounce!");if(x===3)success("Leo touched all the stars!") },"mg-leo","Make Leo jump");const img=el("img");img.src="micah-art/leo.svg";img.alt="Leo";img.draggable=false;leo.append(img);scene.append(leo);return true;
    }
    if(id==="bingo"){
      describe("Tap the tiles to hear their letters");const board=el("div","mg-bingo");scene.append(board);let found=0;
      const order=[0,1,2,1,0,2,2,1,0];order.forEach(i=>make(board,letters[i],b=>{if(!b.dataset.used){b.dataset.used="1";found++;b.classList.add("mg-filled")}feedback(b,letters[i]);if(found===9)success("Every tile is awake!") },"mg-bingotile",letters[i]));return true;
    }
    if(id==="phonics"){
      describe("Tap a picture or letter and listen");const letter=make(scene,L,b=>feedback(b,L,740),"mg-big-letter",L);const picture=make(scene,ICONS[n],b=>{feedback(b,WORDS[n],650);status.textContent=L+" is for "+WORDS[n]},"mg-phonics-icon",WORDS[n]);make(tray,"🔊 Listen again",()=>{say(L);sound(660)},"mg-listen","Listen again");return true;
    }
    if(id==="trace"||id==="paint"){
      describe(id==="trace"?"Draw over the big letter "+L:"Draw anything you like");const c=el("canvas","mg-canvas");c.width=640;c.height=300;c.setAttribute("aria-label",id==="trace"?"Trace letter "+L:"Drawing canvas");scene.append(c);const ctx=c.getContext("2d");let color=PALETTE[0],drawing=false;
      function clear(){ctx.clearRect(0,0,c.width,c.height);if(id==="trace"){ctx.font="bold 240px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.strokeStyle="#a0bdd5";ctx.lineWidth=4;ctx.setLineDash([8,10]);ctx.strokeText(L,320,160);ctx.setLineDash([])}}clear();
      const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
      c.onpointerdown=e=>{drawing=true;c.setPointerCapture(e.pointerId);ctx.beginPath();const [x,y]=point(e);ctx.fillStyle=color;ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(x,y);sound(540)};
      c.onpointermove=e=>{if(!drawing)return;ctx.strokeStyle=color;ctx.lineWidth=18;ctx.lineCap="round";ctx.lineJoin="round";ctx.lineTo(...point(e));ctx.stroke()};
      c.onpointerup=c.onpointercancel=()=>drawing=false;
      PALETTE.forEach((x,i)=>{const b=make(tray,"●",b=>{color=x;feedback(b,["Pink","Blue","Yellow","Green","Purple"][i])},"mg-color",["Pink","Blue","Yellow","Green","Purple"][i]);b.style.setProperty("--tile",x)});
      make(tray,"Clear",clear,"mg-listen");make(tray,"⭐ Done",()=>success("Your lovely picture!"),"mg-listen");return true;
    }
    if(id==="match"){
      describe("Find two friends that look alike");const board=el("div","mg-memory");scene.append(board);let first=null,found=0;const a=["🐶","🍎","⭐","🍎","🐶","⭐"];
      a.forEach((pic,i)=>{const b=make(board,"?",b=>{if(b.classList.contains("mg-matched"))return;if(first===b){return}b.textContent=pic;b.classList.add("mg-face-up");sound(550);if(!first){first=b;return}
        if(first.dataset.pic===pic){first.classList.add("mg-matched");b.classList.add("mg-matched");first=null;found++;if(found===3)success("You found all the pairs!")}else{first.textContent="?";first.classList.remove("mg-face-up");first=b;say("Let's look for another friend")}
      },"mg-memory-card","Flip card "+(i+1));b.dataset.pic=pic});return true;
    }
    return false;
  }
  window.MicahMechanics={play};
})();
