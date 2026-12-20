import test from 'node:test';import assert from 'node:assert/strict';import {crearRegistroAlertas} from './registro-alertas.mjs';
test('Registro: solo loopback, excluye secretos y exige confirmación explícita',async()=>{
 for(const url of ['https://ejemplo.invalid/alertas','http://127.0.0.1:12/push','http://u:p@localhost:12/alertas'])assert.throws(()=>crearRegistroAlertas({url}),/loopback/);
 let body;const registrar=crearRegistroAlertas({url:'http://127.0.0.1:12345/alertas',enviar:async(u,o)=>{body=JSON.parse(o.body);return {ok:true,json:async()=>({registrada:true})};}});
 await registrar({datos_sinteticos:false,fuente:'QUANTOWER_LOCAL',lista:'A',secreto:'excluir',snapshot:{precio:100}});assert.deepEqual(body,{datos_sinteticos:false,fuente:'QUANTOWER_LOCAL',lista:'A'});
 await assert.rejects(registrar({datos_sinteticos:true,fuente:'QUANTOWER_LOCAL'}),/pruebas/);await assert.rejects(registrar({datos_sinteticos:false,fuente:'REPLAY_LOCAL'}),/pruebas/);
 await assert.rejects(crearRegistroAlertas({enviar:async()=>({ok:true,json:async()=>({})})})({datos_sinteticos:false,fuente:'QUANTOWER_LOCAL'}),/no confirmó/);
});
