import test from 'node:test';import assert from 'node:assert/strict';import {evaluarEscaner,resolverLado,semaforoLatencia,AVISO_ALERTAS,direccionObjetivo,presentarAlerta,normalizarLado,vencimientoRecibido} from './motor-alertas.mjs';
export function caso(){const t=Date.parse('2026-12-21T15:00Z');return {ahora_ms:t,simbolo:'MNQ',contrato_vencimiento:'MNQH7',datos_sinteticos:true,telemetria:{feed:{MNQ:{ultimo_tick_ms:t,latencia_ms:5}}},datos:{tipo_flujo:'REAL_CINTA_L2',precio:100},lista:{id:'A',objetivo:'arriba',nivel:100,reglas:[{id:'precio',m:'precio',op:'>=',v:100}]},diario:{disponible:true,entradas_hoy:0,perdidas_hoy:0,pnl_diario:0},riesgo:{sl_base:90,tp1:120,tp2:130,comision_rt:1,slippage_usd:.5,riesgo_configurado:100,eod_buffer_usd:1000,limite_contratos:10},config:{confirmacion_seg:0}};}
test('Vencimiento recibido: cuatro raíces, sin alias, calendario, dato viejo ni provisional',()=>{
 const t=caso().ahora_ms;for(const s of ['NQ','MNQ','ES','MES']){const f={ultimo_tick_ms:t,contrato_vencimiento:s+'H7',vencimiento_recibido_ms:t,latencia_ms:8000},estado={feed:{[s]:f}};assert.equal(vencimientoRecibido(estado,s,t).contrato_vencimiento,s+'H7');
 for(const cambio of [{contrato_vencimiento:s},{contrato_vencimiento:'OTROH7'},{vencimiento_recibido_ms:t-5001},{vencimiento_recibido_ms:t+1},{provisional:true}])assert.equal(vencimientoRecibido({feed:{[s]:{...f,...cambio}}},s,t),null);
 }
 assert.equal(vencimientoRecibido({feed:{}},'MNQ',t),null);
});
test('Vencimiento: sin confirmar o tras rollover no alerta con el precio del contrato anterior',()=>{
 const e=caso(),f={...e.telemetria.feed.MNQ,contrato_vencimiento:'MNQH7',vencimiento_recibido_ms:e.ahora_ms};const con=extra=>({...e,...extra,telemetria:{feed:{MNQ:f}}});assert.equal(evaluarEscaner(con({contrato_confirmado:false})).estado,'SIN_DATOS_CONTRATO');assert.equal(evaluarEscaner(con({contrato_confirmado:true})).estado,'ALERTA: LARGO');
 for(const code of ['MNQM7',null])assert.equal(evaluarEscaner({...e,telemetria:{feed:{MNQ:{...f,contrato_vencimiento:code}}}}).estado,'SIN_DATOS_CONTRATO');
});
test('Canónica: LONG/SHORT solo desde objetivo; sin dirección o vencimiento no anuncia',()=>{
 const e=caso(),q=evaluarEscaner(e);assert.equal(direccionObjetivo('arriba'),'LONG');assert.equal(direccionObjetivo('abajo'),'SHORT');assert.equal(direccionObjetivo(null),null);
 const p=presentarAlerta(q);assert.match(p.titulo,/^ALERTA · LONG ↑ · lista A · MNQH7$/);assert.equal(p.lado,'LONG');assert.equal(p.entrada,100);assert.equal(p.sl_efectivo,90);assert.equal(p.riesgo_usd_neto,p.contratos*p.riesgo_por_contrato);assert.equal(p.ttl_seg,60);
 const short=presentarAlerta({...q,objetivo:'abajo',lado:'LARGO'});assert.equal(short.lado,'SHORT');assert.match(short.titulo,/SHORT ↓/);
 assert.equal(presentarAlerta({...q,objetivo:null}).estado,'ESPERAR');assert.match(presentarAlerta({...q,objetivo:null}).titulo,/SIN DIRECCIÓN/);
 for(const contrato of [null,'MNQ','NQH7']){const p=presentarAlerta({...q,contrato_vencimiento:contrato});assert.equal(p.estado,'SIN_DATOS_CONTRATO');assert.equal(p.contratos,0);assert.match(p.titulo,/MNQ \(sin vencimiento\)/);}
 assert.equal(normalizarLado(undefined),null);assert.equal(normalizarLado('CORTO'),'SHORT');assert.equal(presentarAlerta({...q,provisional:true}).estado,'SIN_DATOS_CONTRATO');
});
test('Canónica: conserva zona, tabla, protección y costos sin EOD supuesto ni PnL desconocido',()=>{
 const e=caso();delete e.riesgo.eod_buffer_usd;const q=evaluarEscaner({...e,lista:{...e.lista,zona_min:99.75,zona_max:100.25},riesgo:{...e.riesgo,noticia_macro_fuerte:true}}),p=presentarAlerta(q);
 assert.equal(p.factor_regimen,.5);assert.equal(p.riesgo_op_max,100);assert.equal(p.riesgo_max_efectivo,50);assert.equal(p.contratos,2);assert.equal(p.zona_min,99.75);assert.equal(p.zona_max,100.25);assert.equal(p.tabla_contratos.length,3);assert.ok(p.rr_neto_tp2>p.rr_neto_tp1);
 assert.equal(evaluarEscaner({...e,diario:{...e.diario,pnl_diario:null}}).estado,'ESPERAR');
 const amarillo=presentarAlerta(evaluarEscaner({...e,telemetria:{feed:{MNQ:{ultimo_tick_ms:e.ahora_ms,latencia_ms:2000}}}}));assert.match(amarillo.advertencia_be,/PRECAUCION_LATENCIA/);
 assert.equal(evaluarEscaner({...e,diario:{...e.diario,pnl_diario:-200}}).estado,'BLOQUEADO_POR_REGLA_DIARIA');
});
test('Canónica: cuatro contratos, ambos objetivos y PnL diario respetan DLL y máximo tres',()=>{
 for(const simbolo of ['NQ','MNQ','ES','MES'])for(const objetivo of ['arriba','abajo'])for(const pnl_diario of [0,-120,-200]){const e=caso(),dir=objetivo==='arriba'?1:-1,t=e.ahora_ms;
 const q=evaluarEscaner({...e,simbolo,contrato_vencimiento:simbolo+'H7',telemetria:{feed:{[simbolo]:{ultimo_tick_ms:t,latencia_ms:0}}},lista:{...e.lista,objetivo},diario:{...e.diario,pnl_diario},riesgo:{...e.riesgo,sl_base:100-dir*4,tp1:100+dir*15,tp2:100+dir*20}}),p=presentarAlerta(q);
 assert.equal(p.lado,objetivo==='arriba'?'LONG':'SHORT');assert.ok(p.contratos>=0&&p.contratos<=3);assert.ok((p.riesgo_usd_neto??0)<=Math.max(0,200+Math.min(0,pnl_diario)));if(pnl_diario===-200)assert.equal(p.estado,'BLOQUEADO_POR_REGLA_DIARIA');
 }
});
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
