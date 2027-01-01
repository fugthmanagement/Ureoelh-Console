(() => {
  "use strict";
  const FRIENDS = [
    {id:"milo",name:"Milo",animal:"mouse",color:"#ef9dbd"},
    {id:"dino",name:"Dino",animal:"dinosaur",color:"#9edb7a"},
    {id:"ellie",name:"Ellie",animal:"elephant",color:"#9cccef"},
    {id:"leo",name:"Leo",animal:"lion",color:"#ffd36f"}
  ];
  const ROOMS=[
    ["yard","🌻","Garden"],["pond","🐸","Pond"],["room","🧸","Toy house"],["sky","🌈","Rainbow hill"],["games","🎲","Play games"]
  ];
  const GAMES=[
    ["train","🚂","Letter Train"],["plane","✈️","Letter Cargo"],["garage","🚗","Letter Garage"],
    ["case","🎒","Big & Little"],["balloon","🎈","Balloon Pop"],["animal","🐶","Animal Letters"],
    ["door","🚪","Surprise Doors"],["puzzle","🧩","Letter Builder"],["fish","🐟","Fishing Letters"],
    ["trace","✏️","Trace Letters"],["count","🍎","Count the Fruit"],["match","⭐","Memory Match"],
    ["colors","🎨","Color Match"],["shape","🔷","Shape Match"],["sequence","🔤","Missing Letter"],
    ["paint","🖌️","Coloring Pad"],["trampoline","🦁","Trampoline"],["sort","🧺","Letter Sorting"],
    ["bingo","🎯","Letter Bingo"],["phonics","🔊","First Sounds"]
  ];
  const SAVE="ureoelh-micah-world-v2",PALETTE=["#ef7da5","#75b9f6","#ffd36f","#9edb7a","#bb9de8"];
  let root,api,room="yard",game="",gameRound=0,unlocked=new Set(),selectedFriend=null;
  const el=(tag,cls="",txt)=>{const e=document.createElement(tag);e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
  const btn=(txt,fn,cls="",label)=>{const b=el("button",cls,txt);b.type="button";b.onclick=fn;if(label)b.setAttribute("aria-label",label);return b};
  const say=s=>api.speak(String(s)),sound=n=>api.tone(n),fx=k=>api.fx(k);
  function hop(b,kind="mw-happy"){b.classList.remove(kind);void b.offsetWidth;b.classList.add(kind)}
  function load(){try{const d=JSON.parse(localStorage.getItem(SAVE)||"{}");unlocked=new Set(Array.isArray(d?.stickers)?d.stickers.filter(s=>typeof s==="string"&&/^[a-z0-9-]{1,40}$/.test(s)).slice(0,80):[])}catch{unlocked=new Set()}}
  function save(){try{localStorage.setItem(SAVE,JSON.stringify({stickers:[...unlocked].slice(0,80)}))}catch{}}
  function unlock(key,stage,phrase="Lovely!"){const fresh=!unlocked.has(key);unlocked.add(key);save();sound(880);fx("score");say(phrase);if(fresh){const chip=stage.querySelector(".mw-sticker");if(chip)chip.textContent="⭐ "+unlocked.size;const cheer=el("span","mw-cheer","✦");stage.append(cheer);cheer.addEventListener("animationend",()=>cheer.remove(),{once:true});}}
  const worlds={yard:"Grow a happy garden",pond:"Splash with pond friends",room:"Find little surprises",sky:"Paint the rainbow",games:"Choose a game"};
  function go(r){selectedFriend=null;room=r;game="";render();}
  function back(){if(game){game="";room="games";render()}else if(room!=="yard")go("yard");else api.back()}
  function header(title){const bar=el("div","mw-bar");bar.append(btn("‹",back,"mw-back","Back"),el("strong","",title),btn("⚙",api.parent,"mw-back","Parent settings"));root.append(bar)}
  function imageFriend(f){const img=el("img");img.src="micah-art/"+f.id+".svg";img.alt=f.name+" the "+f.animal;img.draggable=false;return img}
  function friend(f,stage){const b=btn("",()=>{
    selectedFriend=b;stage.querySelectorAll(".mw-friend").forEach(x=>x.classList.toggle("mw-chosen",x===b));
    hop(b);say(f.name+" the "+f.animal);sound(500+FRIENDS.indexOf(f)*110);
  },"mw-friend",f.name+" the "+f.animal);b.dataset.friend=f.id;b.append(imageFriend(f),el("span","",f.name));return b}
  // A clickable prop is always safe; no missed taps, penalties, or timers.
  function item(icon,label,onTap,cls=""){const b=btn(icon,()=>{hop(b);onTap(b)},"mw-item "+cls,label);return b}
  function subPanel(stage,icon,msg){const p=el("div","mw-prompt");p.append(el("span","",icon),el("b","",msg),el("span","mw-sticker","⭐ "+unlocked.size));stage.append(p);return p}
  function taskDone(stage,condition,key,msg){if(condition&&!stage.dataset.complete){stage.dataset.complete="yes";unlock(key,stage,msg);stage.querySelector(".mw-prompt b").textContent=msg}}
  function scenic(stage){const cloud=el("div","mw-clouds");cloud.append(el("i"),el("i"),el("i"));stage.append(cloud);const sun=btn("☀",()=>{hop(sun);sound(660);say("Hello sunshine!")},"mw-sun","Sunshine");stage.append(sun);const f=el("div","mw-friends");FRIENDS.forEach(x=>f.append(friend(x,stage)));stage.append(f)}
  function garden(stage){
    subPanel(stage,"🌱","Tap the buds to grow flowers");
    const bed=el("div","mw-gardenbed");let flowers=0;["🌷","🌻","🌸","🌼","🪻"].forEach((bloom,i)=>{
      const plant=item("🌱","Grow flower "+(i+1),b=>{if(!b.dataset.bloom){b.dataset.bloom="yes";b.textContent=bloom;flowers++;sound(660+i*50);say(["Tulip","Sunflower","Pink flower","Daisy","Lavender"][i])}else{say("A happy flower");sound(500)}taskDone(stage,flowers===5,"garden","Your garden is blooming!")},"mw-plant");bed.append(plant)
    });stage.append(bed);const can=item("🪴","Water the garden",()=>{const next=bed.querySelector("button:not([data-bloom])");if(next)next.click();else {say("The flowers are happy!");sound(650)}},"mw-can");stage.append(can);
    const bee=item("🐝","Buzzy bee",()=>{say("Buzz buzz!");sound(520)},"mw-bee");stage.append(bee)
  }
  function pond(stage){
    subPanel(stage,"💧","Tap lily pads to help frogs hop");
    const pool=el("div","mw-pool"),frogLane=el("div","mw-lilies");let visited=new Set();
    ["🐸","🐸","🐸","🐸"].forEach((emoji,i)=>{
      const b=item("🍃","Lily pad "+(i+1),x=>{visited.add(i);x.textContent=emoji;sound(420+i*100);say("Hop!");taskDone(stage,visited.size===4,"pond","The frogs are together!") },"mw-lily");frogLane.append(b)
    });pool.append(frogLane);const ducks=el("div","mw-ducks");let ducksFound=0;
    ["🦆","🐤","🐤"].forEach((e,i)=>ducks.append(item(e,i?"Duckling "+i:"Mother duck",b=>{if(!b.dataset.seen){ducksFound++;b.dataset.seen="yes";b.classList.add("mw-follow")};say("Quack quack!");sound(480+i*45);if(ducksFound===3)unlock("duck-family",stage,"All the ducks are swimming!") },"mw-duck")));
    pool.append(ducks);stage.append(pool);const bubbles=el("div","mw-bubble-row");for(let i=0;i<3;i++)bubbles.append(item("○","Pop water bubble "+(i+1),b=>{hop(b,"mw-puff");sound(660+i*100)},"mw-bubble"));stage.append(bubbles)
  }
  function roomPlay(stage){
    subPanel(stage,"🎁","Open the toy boxes");
    const shelves=el("div","mw-shelves");let opened=0;
    [["🧸","Teddy bear"],["🥁","Drum"],["🚂","Train"],["🪇","Rattle"]].forEach(([toy,label],i)=>{
      const b=item("🎁","Open toy box "+(i+1),b=>{if(!b.dataset.open){b.dataset.open="yes";b.textContent=toy;b.setAttribute("aria-label",label);opened++}say(label);sound(500+i*100);taskDone(stage,opened===4,"toy-house","Look at all your toys!") },"mw-surprise");shelves.append(b)
    });stage.append(shelves);
    const music=el("div","mw-music-strip");["Do","Re","Mi","Fa","Sol"].forEach((note,i)=>{const b=item("♪","Play "+note,()=>{say(note);sound([523,587,659,698,784][i])},"mw-note");b.style.setProperty("--note",PALETTE[i]);music.append(b)});stage.append(music);
    const wagon=item("🚂","Make the toy train roll",b=>{hop(b,"mw-roll");say("Choo choo!");sound(440)},"mw-train");stage.append(wagon)
  }
  function skyPlay(stage){
    subPanel(stage,"🌈","Tap the colors to make a rainbow");
    const art=el("div","mw-rainbow"),keys=el("div","mw-rainbow-buttons");let count=0;
    const colors=[["#f47e8e","Red"],["#ffb562","Orange"],["#ffe27a","Yellow"],["#94d284","Green"],["#86c9f1","Blue"],["#b598e8","Purple"]];
    colors.forEach(([c,name],i)=>{const arc=el("span","mw-arc");arc.style.cssText="--arc:"+c+";--step:"+i;art.append(arc);const b=item("●",name,()=>{if(!arc.classList.contains("mw-colored")){arc.classList.add("mw-colored");count++;}say(name);sound(480+i*75);taskDone(stage,count===colors.length,"rainbow","A beautiful rainbow!") },"mw-color");b.style.setProperty("--color",c);keys.append(b)});
    stage.append(art,keys);const balloons=el("div","mw-balloonstrip");PALETTE.slice(0,3).forEach((c,i)=>{const b=item("✦","Balloon "+(i+1),b=>{hop(b,"mw-puff");sound(700+i*40);say("Pop!") },"mw-balloon");b.style.setProperty("--color",c);balloons.append(b)});stage.append(balloons)
  }
  function render(){
    root.replaceChildren();root.className="mw-world mw-"+room;if(game){renderGame();return}header("Micah & Friends");
    const nav=el("nav","mw-nav");ROOMS.forEach(([id,icon,label])=>{const b=btn("",()=>go(id),room===id?"mw-selected":"",label);b.append(el("span","",icon),el("b","",label));b.setAttribute("aria-pressed",String(room===id));nav.append(b)});root.append(nav);
    if(room==="games"){const wrap=el("div","mw-game-list");wrap.append(el("h2","","Pick something fun!"));const grid=el("div","mw-grid");GAMES.forEach(([id,icon,title],i)=>{
      const b=btn("",()=>{game=id;gameRound=0;render()},"mw-card",title);b.style.setProperty("--tile",PALETTE[i%5]);const img=el("img");img.src="micah-art/tile-"+id+".svg";img.alt="";img.draggable=false;b.append(img,el("b","",title));grid.append(b)
    });grid.append(btn("📚 Storybooks",()=>api.open("stories"),"mw-card mw-stories"));wrap.append(grid);root.append(wrap);return}
    const stage=el("div","mw-scene");stage.setAttribute("aria-label",worlds[room]);scenic(stage);({yard:garden,pond,room:roomPlay,sky:skyPlay}[room])(stage);root.append(stage);
    const footer=el("div","mw-footer");footer.append(el("span","","Tap a friend to make them bounce!"),btn("▶ Play a game",()=>go("games"),"mw-more"));root.append(footer)
  }
  function renderGame(){const [id,icon,title]=GAMES.find(x=>x[0]===game);header(title);const stage=el("div","mw-stage");root.append(stage);
    const footer=el("div","mw-game-footer");const again=btn("↻ Play again",()=>{gameRound++;render()},"mw-more","Play again");footer.append(btn("🎲 All games",()=>go("games"),"mw-more"),again);root.append(footer);
    function happy(phrase="Lovely!"){if(!stage.dataset.complete){stage.dataset.complete="yes";unlock("activity-"+id,stage,phrase)}else sound(740)}
    window.MicahMechanics.play(id,stage,{letter:gameRound,say,sound,fx,hop,happy});
  }
  window.MicahWorld={mount(main,callbacks){root=main;api=callbacks;load();go("yard")}};
})();
