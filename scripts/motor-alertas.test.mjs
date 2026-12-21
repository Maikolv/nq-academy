import test from 'node:test';import assert from 'node:assert/strict';import {evaluarEscaner,resolverLado,semaforoLatencia,AVISO_ALERTAS} from './motor-alertas.mjs';
export function caso(){const t=Date.parse('2026-12-21T15:00Z');return {ahora_ms:t,simbolo:'MNQ',contrato_vencimiento:'MNQH7',datos_sinteticos:true,telemetria:{feed:{MNQ:{ultimo_tick_ms:t,latencia_ms:5}}},datos:{tipo_flujo:'REAL_CINTA_L2',precio:100},lista:{id:'A',objetivo:'arriba',nivel:100,reglas:[{id:'precio',m:'precio',op:'>=',v:100}]},diario:{disponible:true,entradas_hoy:0,perdidas_hoy:0,pnl_diario:0},riesgo:{sl_base:90,tp1:120,tp2:130,comision_rt:1,slippage_usd:.5,riesgo_configurado:100,eod_buffer_usd:1000,limite_contratos:10},config:{confirmacion_seg:0}};}
test('Motor: salida canónica con lista propia, niveles, costos netos y objetivo prioritario',()=>{
 const e=caso(),r=evaluarEscaner({...e,sesgo_mtf:'CORTO',playbook_lado:'CORTO'});assert.equal(r.estado,'ALERTA: LARGO');assert.equal(r.aviso,AVISO_ALERTAS);assert.equal(r.contratos,3);assert.equal(r.be_neto,100.75);assert.equal(r.nivel,100);assert.equal(r.sl,90);assert.equal(r.grado,'A');assert.deepEqual(r.reglas_ok,['precio']);
 assert.equal(resolverLado(null,'LARGO','LARGO'),null);assert.equal(resolverLado({id:'x'},'CORTO','LARGO'),'CORTO');assert.equal(resolverLado({id:'x',objetivo:'arriba'},'CORTO','CORTO'),'LARGO');
 const corto={...e,lista:{...e.lista,objetivo:'abajo'},riesgo:{...e.riesgo,sl_base:110,tp1:80,tp2:70}};assert.equal(evaluarEscaner(corto).estado,'ALERTA: CORTO');assert.equal(evaluarEscaner(corto).be_neto,99.25);
});
test('Motor: sin lista, objetivo, vencimiento, dato requerido o diario nunca inventa una entrada',()=>{
 const e=caso();assert.equal(evaluarEscaner({...e,lista:null}).estado,'ESPERAR');assert.equal(evaluarEscaner({...e,lista:{...e.lista,objetivo:null}}).estado,'ESPERAR');assert.equal(evaluarEscaner({...e,contrato_vencimiento:'MNQ'}).estado,'SIN_DATOS_CONTRATO');assert.equal(evaluarEscaner({...e,contrato_vencimiento:'ESH7'}).estado,'SIN_DATOS_CONTRATO');assert.equal(evaluarEscaner({...e,diario:null}).estado,'ESPERAR');
 const r=evaluarEscaner({...e,lista:{...e.lista,reglas:[{id:'delta',m:'delta',op:'>',v:0}]}});assert.equal(r.estado,'ESPERAR');assert.deepEqual(r.reglas_sin_dato,['delta']);assert.deepEqual(r.reglas_faltantes,[]);
 assert.equal(evaluarEscaner({...e,datos:{...e.datos,tipo_flujo:'ESTIMADO_OHLC'}}).estado,'ESPERAR');
});
test('Motor: preparar solo con un gatillo pendiente y distancia estrictamente menor a 10',()=>{
 const e=caso(),r={id:'gatillo',m:'precio',op:'>',v:100,gatillo:true};assert.equal(evaluarEscaner({...e,lista:{...e.lista,reglas:[r]}}).estado,'PREPARAR: LARGO');
 assert.equal(evaluarEscaner({...e,lista:{...e.lista,reglas:[{...r,gatillo:false}]}}).estado,'ESPERAR');assert.equal(evaluarEscaner({...e,datos:{...e.datos,precio:110}}).estado,'ESPERAR');
 assert.equal(evaluarEscaner({...e,config:{confirmacion_seg:3}}).estado,'PREPARAR: LARGO');assert.equal(evaluarEscaner({...e,config:{confirmacion_seg:3},confirmacion_desde_ms:e.ahora_ms-3000}).estado,'ALERTA: LARGO');
});
test('Motor: semáforo, feed ajeno, diario, protección, cero contratos y R:R bloquean explícitamente',()=>{
 const e=caso(),t=e.ahora_ms;assert.equal(evaluarEscaner({...e,telemetria:{feed:{ES:{ultimo_tick_ms:t,latencia_ms:0}}}}).estado,'SIN_DATOS_CONTRATO');
 assert.equal(semaforoLatencia({feed:{MNQ:{ultimo_tick_ms:t,latencia_ms:2000}}},'MNQ',t).color,'AMARILLO');
 assert.equal(evaluarEscaner({...e,telemetria:{feed:{MNQ:{ultimo_tick_ms:t-6000,latencia_ms:0}}}}).estado,'BLOQUEADO_POR_FEED');
 assert.equal(evaluarEscaner({...e,diario:{...e.diario,entradas_hoy:3}}).estado,'BLOQUEADO_POR_REGLA_DIARIA');assert.equal(evaluarEscaner({...e,protecciones:{noticia_bloqueante:true}}).estado,'BLOQUEADO_POR_PROTECCION');
 assert.equal(evaluarEscaner({...e,riesgo:{...e.riesgo,riesgo_configurado:1}}).estado,'NO_OPERABLE_CON_ESTE_SL');assert.equal(evaluarEscaner({...e,riesgo:{...e.riesgo,tp1:110}}).estado,'NO_OPERABLE_RR_MENOR_1_5');
 assert.equal(evaluarEscaner({...e,datos:{...e.datos,precio:120}}).invalidada,true);
});
test('Motor: no confirma con cierre viejo, precio corrido o playbook ignorado',()=>{
 const e=caso();assert.equal(evaluarEscaner({...e,config:{confirmacion_seg:3},vela_confirmada:true,vela_cierre_ms:e.ahora_ms-60000}).estado,'PREPARAR: LARGO');
 assert.equal(evaluarEscaner({...e,datos:{...e.datos,precio:105}}).condicion_pendiente,'RETORNO_AL_NIVEL');
 const q=evaluarEscaner({...e,lista:{...e.lista,playbook:'TITANIC'}});assert.equal(q.estado,'ESPERAR');assert.ok(q.reglas_sin_dato.includes('PLAYBOOK:TITANIC'));
 assert.equal(evaluarEscaner({...e,lista:{...e.lista,playbook:'inventado'}}).estado,'ESPERAR');
});
