import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {comprobarListo,comprobarEscritura} from '../bridge/listo.mjs';
test('LISTO: comprueba escritura propia y rechaza duplicados, prioridad y calendario incierto',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-listo-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));assert.equal(await comprobarEscritura(dir),true);assert.deepEqual(fs.readdirSync(dir),[]);
 const base={dia:'2026-12-21',eventos:dir,url:'http://127.0.0.1:0/estado',consultarWindows:async()=>({vigilantes:1,prioridad:4,habilitada:true}),request:async()=>({status:200,json:async()=>({supervision:{activa:true}})}),sonidoSinVentanas:true};
 assert.equal((await comprobarListo(base)).estado,'LISTO');for(const c of [{consultarWindows:async()=>({vigilantes:2,prioridad:4,habilitada:true})},{consultarWindows:async()=>({vigilantes:1,prioridad:7,habilitada:true})},{request:async()=>{throw Error('fixture');}},{sonidoSinVentanas:false},{dia:'2028-01-04'},{escribir:async()=>false}])assert.equal((await comprobarListo({...base,...c})).estado,'NO LISTO');
});
