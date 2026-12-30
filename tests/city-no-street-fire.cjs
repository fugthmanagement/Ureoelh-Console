const fs=require('node:fs'),assert=require('node:assert/strict');
const city=fs.readFileSync('public/city-goap.js','utf8'),emergency=fs.readFileSync('public/city-emergency.js','utf8');
assert.doesNotMatch(city,/const fires\s*=\s*\[|fires\.push|name:'barrel'|for\(const f of fires\)/);
assert.match(city,/name:'rest-in-shelter'/);
assert.match(emergency,/function reportFire\(/);
console.log('PASS no permanent street bonfires or obsolete warming goal; dynamic emergency events retained');
