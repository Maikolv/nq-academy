import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const src=fs.readFileSync(new URL('../src/sync.js',import.meta.url),'utf8'),push=src.slice(src.indexOf('async function syncPush()'),src.indexOf('// Lo que otro equipo guardó'));
function entorno(copia){const llamadas=[],estado={code:'PERFIL_SINTETICO',at:'T1'},datos={'nq2.journal':[]},ctx={window:copia?{nqaGuardarDiarioLocal:copia}:{},syncState:()=>estado,syncData:()=>datos,syncSet:v=>Object.assign(estado,v),syncCall:async(fn,b)=>{llamadas.push({fn,b});return {updated_at:'T2'};}};return {llamadas,estado,guardar:vm.runInNewContext(push+';syncPush',ctx)};}
test('Perfil y snapshot: un RPC normal, copia opcional sin código ni datos del perfil',async()=>{
 let args,terminar;const espera=new Promise(r=>{terminar=r;}),e=entorno((...a)=>{args=a;return espera;});
 assert.equal(await e.guardar(),true,'no espera al disco local');assert.deepEqual(args,[]);assert.equal(e.llamadas.length,1);assert.equal(e.llamadas[0].fn,'save_progress_si');assert.equal(e.estado.dirty,false);terminar();
 const sin=entorno();assert.equal(await sin.guardar(),true);assert.equal(sin.llamadas.length,1,'no añade load_progress ni otro transporte');
});
test('Perfil y snapshot: fallo local no repite RPC ni convierte el guardado en error',async()=>{
 for(const copia of [()=>{throw Error('fixture sin puente');},()=>Promise.reject(Error('fixture sin disco'))]){const e=entorno(copia);assert.equal(await e.guardar(),true);await new Promise(r=>setImmediate(r));assert.equal(e.estado.dirty,false);assert.equal(e.llamadas.length,1);}
});
