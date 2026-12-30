// No network or actual media requests: exercise the service worker with stubs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../public/sw.js'),'utf8');
function harness(host){
  const handlers={},calls={open:0,put:0,delete:[],fetch:[],skip:0,claim:0};
  const origin='https://'+host,cache={put:async()=>{calls.put++},match:async()=>null};
  const self={location:{hostname:host,origin},addEventListener:(name,fn)=>{handlers[name]=fn;},skipWaiting:async()=>{calls.skip++},clients:{claim:async()=>{calls.claim++}}};
  const caches={open:async()=>{calls.open++;return cache},keys:async()=>['ureoelh-v290','ureoelh-v100','maverick-city-radio-v1','other-cache'],delete:async k=>{calls.delete.push(k)},match:async()=>null};
  const fetch=async req=>{calls.fetch.push(typeof req==='string'?req:req.url||String(req));return {ok:true,clone(){return this}}};
  vm.runInNewContext(source,{self,caches,fetch,URL,Request:class {constructor(url){this.url=url}},Response:{error:()=>({ok:false})},Promise});
  const settle=name=>{let result;handlers[name]({waitUntil:p=>{result=p}});return result};
  const request=url=>{let result;handlers.fetch({request:{method:'GET',url},respondWith:p=>{result=p}});return result};
  const message=()=>{const messages=[];let job;handlers.message({data:{type:'CACHE_CITY_ART'},ports:[{postMessage:p=>messages.push(p)}],waitUntil:p=>{job=p}});return {messages,job}};
  return {calls,settle,request,message};
}
(async()=>{
  const native=harness('ureoelh.local');
  await native.settle('install');
  assert.equal(native.calls.open,0,'native APK must not duplicate bundled content into a service-worker cache');
  assert.equal(native.calls.fetch.length,0,'native first launch must not precache all shipped files');
  assert.equal(native.calls.skip,1);
  await native.settle('activate');
  assert.deepEqual(native.calls.delete,['ureoelh-v290','ureoelh-v100'],'only old console service-worker caches are removed, never saves or other audio cache');
  assert.equal(native.request('https://ureoelh.local/city.html'),undefined,'native requests pass through to the local SiteResolver');
  await native.request('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js');
  assert.ok(native.calls.fetch.some(x=>x==='https://ureoelh.local/vendor/three.module.js'),'native Three.js fallback uses packaged local module');

  const browser=harness('ureoelh-console.vercel.app');
  await browser.settle('install');
  assert.ok(browser.calls.open>0&&browser.calls.put>0,'web application retains real PWA precache behavior');
  assert.ok(browser.calls.fetch.includes('./save-manager.html'),'offline save manager is included in web precache');
  assert.ok(browser.calls.fetch.includes('./launcher-info.json'),'offline launcher details are included in web precache');
  assert.ok(!browser.calls.fetch.some(x=>x.includes('/assets/models/city-kit/')||x.endsWith('creature-comforts.mp3')),'first install must not eagerly fetch heavy City art or soundtrack');
  const artURL='https://ureoelh-console.vercel.app/assets/models/city-kit/skyscraper-1.glb';
  await browser.request(artURL);
  assert.ok(browser.calls.fetch.includes(artURL),'City art loads and caches on demand');
  const explicit=browser.message();await explicit.job;
  assert.ok(explicit.messages.some(m=>m.type==='done'&&m.failed===0&&m.total>30),'explicit offline art preparation still downloads all assets');
  assert.ok(browser.calls.fetch.some(x=>x.includes('creature-comforts.mp3')),'opt-in download includes optional media');
  await browser.settle('activate');
  assert.equal(browser.calls.claim,1);
  assert.ok(await browser.request('https://ureoelh-console.vercel.app/index.html'));
  console.log('PASS native no-duplicate-cache; web core cache; City art lazy fetch and explicit offline preparation.');
})().catch(e=>{console.error(e);process.exit(1)});
