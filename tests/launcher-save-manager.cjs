const assert=require('node:assert/strict');
const saves=require('../public/save-manager.js');
class Storage{
 constructor(pairs={}){this.map=new Map(Object.entries(pairs));this.failKey=null}
 get length(){return this.map.size} key(i){return [...this.map.keys()][i]??null}
 getItem(k){return this.map.get(k)??null} removeItem(k){this.map.delete(k)}
 setItem(k,v){if(this.failKey===k){this.failKey=null;throw Error('quota')}this.map.set(k,v)}
}
const file=entries=>JSON.stringify({format:'ureoelh-saves-v1',version:1,entries});
const initial={'ureoelh-citybreakout3d':'{"hp":100}','qicube-save':'{"step":5}', 'ureoelh-library-v1':'["fps"]', 'ureoelh-native-launcher-v1':'{"owned":["fps"],"favorites":[],"recent":["fps"]}', 'firebase:authUser:y':'private', 'unknown':'untouched','password':'private'};
const store=new Storage(initial),out=saves.collect(store),parsed=JSON.parse(out.json);
assert.equal(out.count,4);assert.equal(parsed.entries.unknown,undefined);assert.equal(parsed.entries['firebase:authUser:y'],undefined);
const input=file({'ureoelh-citybreakout3d':'{"hp":70}','starland-save-v2:1':'{"state":{"name":"test"}}','ureoelh-library-v1':'["citybreakout"]','ureoelh-native-launcher-v1':'{"owned":["murim"],"favorites":["murim"],"recent":["murim"]}',foo:'hidden'});
const old=[...store.map];const preview=saves.preview(input,store);
assert.equal(preview.added,1);assert.equal(preview.conflicts,1);assert.equal(preview.mergeable,2);assert.equal(preview.skipped,1);assert.deepEqual([...store.map],old);
const res=saves.apply(input,store);assert.equal(res.applied,3);assert.equal(res.skippedConflicts,1);assert.equal(store.getItem('ureoelh-citybreakout3d'),initial['ureoelh-citybreakout3d']);assert.deepEqual(JSON.parse(store.getItem('ureoelh-library-v1')),['fps','citybreakout']);assert.deepEqual(JSON.parse(store.getItem('ureoelh-native-launcher-v1')).owned,['fps','murim']);assert.equal(store.getItem('unknown'),'untouched');assert.equal(store.getItem('foo'),null);
saves.apply(input,store,true);assert.equal(store.getItem('ureoelh-citybreakout3d'),'{"hp":70}');
assert.throws(()=>saves.apply(file({'qicube-save':'invalid','ureoelh-citybreakout3d':'{"hp":1}'}),store,true));assert.equal(store.getItem('ureoelh-citybreakout3d'),'{"hp":70}');
assert.throws(()=>saves.parse(file({'ureoelh-library-v1':'["invalid"]'})));assert.throws(()=>saves.parse(file({'qicube-save':'{"__proto__":{"a":1}}'})));assert.throws(()=>saves.parse(file({'qicube-save':'"'+('a'.repeat(6*1024*1024))+'"'})));
const broken=new Storage(initial);broken.failKey='qicube-save';assert.throws(()=>saves.apply(file({'ureoelh-citybreakout3d':'{"hp":2}','qicube-save':'{"step":10}'}),broken,true),/restored/);for(const [k,v] of Object.entries(initial))assert.equal(broken.getItem(k),v);assert.equal(broken.length,Object.keys(initial).length);
console.log('PASS save export allowlist, credential exclusion, strict validation, staged preview, conflicts, merges, rollback');
