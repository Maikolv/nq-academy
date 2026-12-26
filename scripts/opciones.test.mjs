import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const s=fs.readFileSync(new URL('../src/extras2.js',import.meta.url),'utf8'),codigo=s.slice(s.indexOf('const _phi'),s.indexOf('addLesson("n3"'));
const {optPrice,impliedVol}=vm.runInNewContext(codigo+'\n({optPrice,impliedVol})',{console});
test('Prima: valor conocido, paridad y volatilidad implícita de ida y vuelta',()=>{
 assert.ok(Math.abs(optPrice(100,100,365,20,'call')-7.9656)<1e-3); // S=K=100, un año, 20 %, tipos en cero
 for(const [S,K,d,iv]of [[28250,28300,1,18],[28250,27000,30,25],[650,655,1,22],[100,130,60,60]])for(const t of ['call','put']){
  assert.ok(Math.abs(optPrice(S,K,d,iv,'call')-optPrice(S,K,d,iv,'put')-(S-K))<1e-6);
  assert.ok(Math.abs(impliedVol(optPrice(S,K,d,iv,t),S,K,d,t)-iv)<0.05,[S,K,d,iv,t].join());}
});
test('Volatilidad implícita: precio imposible o vacío no inventa un número',()=>{
 assert.equal(impliedVol(5,100,90,30,'call'),null);assert.equal(impliedVol(NaN,100,100,30,'call'),null);assert.equal(impliedVol(0,100,100,30,'put'),null);assert.equal(impliedVol(200,100,100,30,'call'),null);
});
