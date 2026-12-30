// Execute the actual cloud adapter against fake Firebase SDK calls. No network,
// custom-claim assignment, credentials or real account is involved.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const auth={currentUser:null},root={};
 const ctx={window:root,initializeApp:()=>({}),getAuth:()=>auth,getFirestore:()=>({}),onAuthStateChanged:()=>{}};
 const code=fs.readFileSync(require.resolve('../public/cloud.js'),'utf8').replace(/^import .*\n/gm,'');
 vm.runInNewContext(code,ctx);
 const check=root.UreoelhCloud.checkAdministrator;
 assert.equal(await check(),false);
 auth.currentUser={uid:'test',email:'founder@example.invalid',getIdTokenResult:async fresh=>{assert.equal(fresh,true);return{claims:{admin:'true'}}}};
 assert.equal(await check(),false,'not a boolean');
 auth.currentUser.getIdTokenResult=async()=>({claims:{role:'admin',email:'founder@example.invalid'}});
 assert.equal(await check(),false,'role/email not authority');
 auth.currentUser.getIdTokenResult=async()=>({claims:{admin:true}});
 assert.equal(await check(),true);
 auth.currentUser.getIdTokenResult=async()=>{throw Error('offline')};
 assert.equal(await check(),false,'fail closed');
 let finish;auth.currentUser.getIdTokenResult=()=>new Promise(r=>finish=r);
 const p=check();auth.currentUser={uid:'other'};finish({claims:{admin:true}});assert.equal(await p,false,'account switched while refreshing');
 console.log('PASS strict Firebase custom-claim check: guest, strings, profile spoof, trusted boolean, offline, identity race');
})().catch(e=>{console.error(e);process.exitCode=1});
