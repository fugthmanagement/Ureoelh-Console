// Startup uses an original live gate, never a captured gameplay screenshot or recorded HUD.
// The only opening scene itself is staged from the current world and H7 characters.
(()=>{
 const box=document.createElement('div');box.id='loading';box.setAttribute('role','status');box.setAttribute('aria-label','Loading Maverick City');
 box.innerHTML=`<style>
 #loading{position:fixed;inset:0;z-index:100;display:grid;align-content:center;justify-items:center;background:radial-gradient(ellipse at 50% 65%,#233748 0%,#101d2b 35%,#080f17 84%);overflow:hidden;touch-action:none;color:#e2ead1;font-family:system-ui}
 #loading .frame{position:absolute;inset:12px;border:1px solid #bccb9a45;pointer-events:none}
 #loading .mark{font:900 clamp(40px,9vw,100px)/.87 Impact,'Arial Black',sans-serif;letter-spacing:-.03em;text-align:center;color:#e0e5cd;text-shadow:0 5px #0a0f15}
 #loading .mark small{display:block;font:800 clamp(10px,1.8vw,18px)/1.2 system-ui;letter-spacing:.18em;margin-top:24px;color:#a6b58b}
 #loading .state{font:600 13px system-ui;letter-spacing:.16em;text-transform:uppercase;margin-top:24px;color:#e2ead1;text-align:center}
 #loading .pulse{height:3px;width:min(270px,62vw);margin-top:14px;overflow:hidden;background:#75896a55}
 #loading .pulse i{display:block;width:38%;height:100%;background:#c0d399;animation:mvpulse 1.3s ease-in-out infinite alternate}
 @keyframes mvpulse{from{transform:translateX(-10%)}to{transform:translateX(175%)}}
 #loading .hint{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));font:600 11px system-ui;color:#a8b6a2;padding:0 24px;text-align:center}
 </style><div class="frame"></div><div class="mark">MAVERICK<br>CITY<small>UREOELH · ORIGINAL WORLD</small></div><div class="state">Building the city…</div><div class="pulse"><i></i></div><div class="hint">Procedural H7 characters · Local world simulation</div>`;
 document.body.append(box);let painted=false,loaded=false,done=false;
 const finish=()=>{if(done)return;done=true;clearTimeout(limit);box.remove()};
 const check=()=>{if(done)return;if(painted&&loaded)finish();else box.querySelector('.state').textContent=painted?'Preparing game systems…':'Building the city…'};
 addEventListener('city:ready',()=>{painted=true;check()},{once:true});
 addEventListener('load',()=>{loaded=true;check()},{once:true});
 // Do not wait indefinitely for unrelated remote services or optional decoration assets.
 const limit=setTimeout(finish,12000);
})();
