// Loading reel only: actual in-engine cinematic screenshots. The opaque main menu is separate.
// A bounded wait prevents slow devices or an unavailable model asset from blocking play.
(()=>{const box=document.createElement('div');box.id='loading';box.setAttribute('role','status');box.setAttribute('aria-label','Loading Maverick City');
const scenes=[
 {src:'city-load/1.jpg?v=2',name:'THE GETAWAY',hint:'Keep moving. Police reports and responses can follow you across the city.'},
 {src:'city-load/2.jpg?v=2',name:'UNDER THE STREETLIGHTS',hint:'Tap a person to select them. A weapon or a punch changes the encounter.'},
 {src:'city-load/3.jpg?v=2',name:'OUT OF TOWN',hint:'Tap the map to set waypoints. Vehicles can follow a route.'},
 {src:'city-load/4.jpg?v=2',name:'WHO LET THE DOG OUT?',hint:'Explore the neighborhoods and see who you run into.'}
];
const images=scenes.map(s=>{const image=new Image();image.src=s.src;return image});
box.innerHTML=`<style>
#loading{position:fixed;inset:0;z-index:100;background:#0f1721;overflow:hidden;touch-action:none;color:#f8f8f2;font-family:Arial,sans-serif}
#loading .shot{position:absolute;inset:0;background-position:center;background-size:cover;background-repeat:no-repeat;transition:background-image .2s linear}
#loading .shade{position:absolute;inset:0;background:linear-gradient(180deg,#080c11b8 0%,transparent 30%,transparent 60%,#080c11e8 100%)}
#loading .title{position:absolute;left:clamp(16px,4vw,42px);top:clamp(16px,4vh,40px);font:1000 clamp(24px,5vw,55px)/.85 Impact,'Arial Black',Arial,sans-serif;letter-spacing:-.03em;color:#111;text-shadow:2px 2px #f6f6ed,-2px -2px #f6f6ed,3px 4px #222a;line-height:.9}
#loading .title small{display:block;color:#d0dfb4;font:900 clamp(8px,1.2vw,14px) Arial;letter-spacing:.19em;margin-top:10px;text-shadow:1px 1px #000}
#loading .caption{position:absolute;left:clamp(16px,4vw,42px);right:100px;bottom:clamp(32px,7vh,55px)}
#loading .caption strong{display:block;font-size:clamp(16px,2.4vw,28px);letter-spacing:.05em}
#loading .caption span{display:block;color:#c7d8ad;font-size:clamp(12px,1.4vw,16px);margin-top:6px;line-height:1.3}
#loading .meter{position:absolute;bottom:clamp(14px,3vh,24px);left:clamp(16px,4vw,42px);right:clamp(16px,4vw,42px);height:3px;background:#859a7870;overflow:hidden}
#loading .meter i{display:block;height:100%;width:100%;transform-origin:left center;transform:scaleX(0);background:#d0dfb4;transition:transform .18s}
#loading .spinner{position:absolute;right:clamp(20px,5vw,56px);bottom:clamp(35px,7vh,55px);width:32px;height:32px;border-radius:50%;border:4px solid #ffffff31;border-top-color:#d0dfb4;animation:mvspin .9s linear infinite}
@keyframes mvspin{to{transform:rotate(360deg)}}
@media(max-width:550px) and (orientation:portrait){#loading .shot{background-position:50% center}#loading .shade{background:linear-gradient(180deg,#0a1017b8 0%,transparent 40%,#080c11bf 78%,#080c11 100%)}#loading .caption{right:68px}#loading .spinner{width:24px;height:24px;right:22px}}
</style><div class="shot"></div><div class="shade"></div><div class="title">MAVERICK<br>CITY<small>THE OPEN CITY EXPERIENCE</small></div><div class="caption"><strong></strong><span></span></div><div class="spinner"></div><div class="meter"><i></i></div>`;
document.body.append(box);let i=0;const show=()=>{const item=scenes[i%scenes.length];box.querySelector('.shot').style.backgroundImage=`url("${item.src}")`;box.querySelector('.caption strong').textContent=item.name;box.querySelector('.caption span').textContent=item.hint;i++};show();const timer=setInterval(show,2400);
const t0=performance.now();let ready=false;const done=()=>{if(!box.isConnected)return;clearInterval(timer);box.remove()};
addEventListener('load',async()=>{try{const m=await import('./city-models.js?v=4');await m.preloadCityModels?.()}catch{}ready=true});
const check=setInterval(()=>{const t=performance.now()-t0;box.querySelector('.meter i').style.transform='scaleX('+Math.min(.99,t/10000)+')';if(t>10000||(ready&&t>6000)){clearInterval(check);done()}},200)})();
