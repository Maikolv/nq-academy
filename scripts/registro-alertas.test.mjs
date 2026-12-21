import test from 'node:test';import assert from 'node:assert/strict';import {crearRegistroAlertas} from './registro-alertas.mjs';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {guardarAlerta,limpiarAlerta} from '../bridge/alertas-locales.mjs';
function canonica(corto=false){const c=corto?'MESH7':'MNQH7',lado=corto?'CORTO':'LARGO',key=c+'|Propia|100.00|'+lado;return {timestamp_ms:1000,simbolo:corto?'MES':'MNQ',contrato_vencimiento:c,lista:'Propia',objetivo:corto?'abajo':'arriba',lado,nivel:100,sl:corto?110:90,sl_base:corto?110:90,tp1:corto?80:120,tp2:corto?70:130,be_neto:corto?99.25:100.75,contratos:1,grado:'A',rr_neto_tp1:1.8,latencia_ms:5,estado:'ALERTA: '+lado,motivo:'Condiciones confirmadas',datos_sinteticos:false,solo_lectura:true,expira_ms:61000,dedup_key:key,id_alerta:key+'|1000',fuente:'QUANTOWER_LOCAL',reglas_ok:['precio'],reglas_faltantes:[],reglas_sin_dato:[],entrada_exacta:100,zona_min:100,zona_max:100,sl_efectivo:corto?110:90};}
test('Registro local: conserva ID y niveles; normaliza LONG/SHORT sin claves ni flujo adjunto',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-registro-lado-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const registrar=crearRegistroAlertas({enviar:async(u,o)=>{await guardarAlerta(dir,JSON.parse(o.body));return {ok:true,json:async()=>({registrada:true})};}});
 for(const corto of [false,true])await registrar({...canonica(corto),snapshot:{privado:'omitir'},token:'omitir'});
 const filas=fs.readFileSync(path.join(dir,'alertas-escaner.jsonl'),'utf8').trim().split('\n').map(JSON.parse);assert.deepEqual(filas.map(f=>f.lado),['LONG','SHORT']);assert.ok(filas.every(f=>f.estado==='ALERTA'&&f.entrada===100&&f.sl_efectivo===f.sl));assert.equal(filas[0].id_alerta,canonica().id_alerta);assert.doesNotMatch(JSON.stringify(filas),/snapshot|token|omitir/);
 const moderna={...canonica(),estado:'ALERTA',lado:'LONG'};assert.equal(limpiarAlerta(moderna).lado,'LONG');
 for(const cambiar of [p=>p.lado='SHORT',p=>p.contratos=4,p=>p.sl_efectivo=80,p=>p.riesgo_usd_neto=NaN]){const p=canonica();cambiar(p);assert.throws(()=>limpiarAlerta(p));}
});
test('Registro: solo loopback, excluye secretos y exige confirmación explícita',async()=>{
 for(const url of ['https://ejemplo.invalid/alertas','http://127.0.0.1:12/push','http://u:p@localhost:12/alertas'])assert.throws(()=>crearRegistroAlertas({url}),/loopback/);
 let body;const registrar=crearRegistroAlertas({url:'http://127.0.0.1:12345/alertas',enviar:async(u,o)=>{body=JSON.parse(o.body);return {ok:true,json:async()=>({registrada:true})};}});
 await registrar({datos_sinteticos:false,fuente:'QUANTOWER_LOCAL',lista:'A',secreto:'excluir',snapshot:{precio:100}});assert.deepEqual(body,{datos_sinteticos:false,fuente:'QUANTOWER_LOCAL',lista:'A'});
 await assert.rejects(registrar({datos_sinteticos:true,fuente:'QUANTOWER_LOCAL'}),/pruebas/);await assert.rejects(registrar({datos_sinteticos:false,fuente:'REPLAY_LOCAL'}),/pruebas/);
 await assert.rejects(crearRegistroAlertas({enviar:async()=>({ok:true,json:async()=>({})})})({datos_sinteticos:false,fuente:'QUANTOWER_LOCAL'}),/no confirmó/);
});
