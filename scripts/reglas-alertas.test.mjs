import test from 'node:test';import assert from 'node:assert/strict';import {evaluarRegla,evaluarReglas} from './reglas-alertas.mjs';
const r={id:'d',m:'delta',op:'>',v:0};
test('Reglas canónicas: distingue incumplimiento, falta de dato y dato real',()=>{
 assert.equal(evaluarRegla(r,{}).estado,'SIN_DATO');assert.equal(evaluarRegla(r,{metricas:{delta:0},disponibilidad:{cinta:true}}).estado,'NO_CUMPLE');
 assert.equal(evaluarRegla(r,{metricas:{delta:1},disponibilidad:{cinta:true}}).estado,'CUMPLE');assert.equal(evaluarRegla(r,{metricas:{delta:{valor:1,disponible:false}}}).estado,'SIN_DATO');
 const q=evaluarReglas([r,{id:'p',m:'precio',op:'>=',v:100},{id:'g',m:'gamma',op:'>',v:0}],{precio:100,metricas:{delta:0}},{},1);assert.deepEqual(q.reglas_ok,['p']);assert.deepEqual(q.reglas_sin_dato,['d','g']);assert.deepEqual(q.reglas_faltantes,[]);
});
test('Reglas: OHLC estimado, fases sin aprobar, futuros, NaN y operadores ajenos no acreditan gatillos',()=>{
 const d={tipo_flujo:'ESTIMADO_OHLC',metricas:{delta:100},disponibilidad:{cinta:true}};assert.equal(evaluarRegla(r,d).estado,'SIN_DATO');
 const g={id:'g',m:'gamma',op:'>',v:0};assert.equal(evaluarRegla(g,{metricas:{gamma:{valor:1,disponible:true}}},{fase3:true,fase7:false}).estado,'SIN_DATO');
 assert.equal(evaluarRegla(g,{metricas:{gamma:{valor:1,disponible:true}}},{fase3:true,fase7:true}).estado,'CUMPLE');
 for(const dato of [{valor:1,disponible:true,hasta_ms:11},NaN,null])assert.equal(evaluarRegla(r,{metricas:{delta:dato}}, {},10).estado,'SIN_DATO');
 assert.equal(evaluarRegla({...r,op:'eval(alert())'},{metricas:{delta:1},disponibilidad:{cinta:true}}).estado,'SIN_DATO');
});
