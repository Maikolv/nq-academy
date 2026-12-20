import test from 'node:test';import assert from 'node:assert/strict';import {identidadContrato,crearArchivoContratos,avisoRollover,exposicionIndices} from './contratos.mjs';
test('Vencimientos: cuatro valores propios y niveles aislados por contrato, día y fuente',()=>{
 for(const [s,v]of Object.entries({NQ:20,MNQ:2,ES:50,MES:5}))assert.equal(identidadContrato(s+'H7').valor_punto,v);
 for(const s of ['MNQ','MNQ.c.0','MNQH7.CME','QQQH7'])assert.equal(identidadContrato(s),null);
 const m=crearArchivoContratos(),v={pdh:100,pdl:90,poc:95,naked_poc:[91]};m.guardar('MNQZ6','2026-12-18','QUANTOWER_LOCAL',v);v.pdh=200;
 assert.equal(m.leer('MNQZ6','2026-12-18','QUANTOWER_LOCAL').pdh,100);assert.equal(m.leer('MNQH7','2026-12-18','QUANTOWER_LOCAL'),null);assert.equal(m.leer('MNQZ6','2026-12-21','QUANTOWER_LOCAL'),null);assert.equal(m.leer('MNQZ6','2026-12-18','REPLAY_LOCAL'),null);
});
test('Rollover: ventana declarada no se confunde con migración observada',()=>{
 const q={contrato_vencimiento:'MNQH7',ahora_ms:1000000000,vencimiento_ms:1000000000+7*86400000};assert.equal(avisoRollover(q).advertencia,'VENTANA_ROLLOVER');assert.equal(avisoRollover(q).migracion_observada,null);assert.equal(avisoRollover({...q,vencimiento_ms:null}).disponible,false);
 assert.equal(avisoRollover({...q,contrato_siguiente:'MNQM7',volumen_actual:5,volumen_siguiente:10,volumen_fuente_real:true}).migracion_observada,true);
});
test('Exposición: presupuesto obligatorio, suma de cuatro índices y aviso mismo lado',()=>{
 const a={simbolo:'MNQ',contrato_vencimiento:'MNQH7',lado:'LARGO',riesgo_total:30},b={simbolo:'ES',contrato_vencimiento:'ESH7',lado:'LARGO',riesgo_total:40};assert.equal(exposicionIndices([],a).permitido,false);
 const q=exposicionIndices([a],b,{config:{riesgo_max_simultaneo_indices_usd:70}});assert.equal(q.permitido,true);assert.equal(q.mismo_lado_nasdaq_sp,true);assert.equal(exposicionIndices([a],b,{config:{riesgo_max_simultaneo_indices_usd:69}}).permitido,false);
});
