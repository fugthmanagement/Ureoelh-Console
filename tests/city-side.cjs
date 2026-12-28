const fs=require('node:fs'),assert=require('node:assert/strict'),read=f=>fs.readFileSync('public/'+f,'utf8');
const side=read('city-side.js');
assert.ok(!/G\.objective\s*=|s\.way\s*=/i.test(side),'side hustles must not move the main objective or waypoint');
for(const f of ['city-more.js','city-missions.js','city-handset.js','city-extras.js'])assert.ok(!/G\.objective\s*=\s*\{text:(`Lick|'Free roam')/.test(read(f)),f);
assert.ok(read('city.html').includes('city-side.js')&&read('sw.js').includes('city-side.js'));
console.log('PASS Maverick City side hustles keep the main mission');
