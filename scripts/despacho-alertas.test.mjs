import test from 'node:test';import assert from 'node:assert/strict';import {crearMotorAlertas,claveAlerta} from './despacho-alertas.mjs';
function fixture(){let t=Date.parse('2026-12-21T15:00Z');const registros=[],sonidos=[];const entrada=()=>({ahora_ms:t,simbolo:'MNQ',contrato_vencimiento:'MNQH7',datos_sinteticos:false,fuente:{tipo:'QUANTOWER_LOCAL'},config:{riesgo_max_simultaneo_indices_usd:1000},telemetria:{feed:{MNQ:{ultimo_tick_ms:t,latencia_ms:0}}},datos:{tipo_flujo:'REAL_CINTA_L2',precio:100},lista:{id:'A',objetivo:'arriba',nivel:100,reglas:[{id:'p',m:'precio',op:'>=',v:100}]},diario:{disponible:true,entradas_hoy:0,perdidas_hoy:0,pnl_diario:0},riesgo:{sl_base:90,tp1:120,tp2:130,comision_rt:1,slippage_usd:.5,riesgo_configurado:100,eod_buffer_usd:1000,limite_contratos:10}});return {entrada,registros,sonidos,avanzar:ms=>t+=ms,ahora:()=>t,registrar:async p=>registros.push(p),sonido:async p=>sonidos.push(p)};}
test('Despacho: confirma permanencia, deduplica llamadas concurrentes y registra antes de sonar',async()=>{
 const x=fixture(),m=crearMotorAlertas({...x,config:{confirmacion_seg:1}});assert.equal((await m.paso(x.entrada())).estado,'PREPARAR: LARGO');x.avanzar(1000);
 const r=await Promise.all([m.paso(x.entrada()),m.paso(x.entrada())]);assert.equal(r.filter(q=>q.emitida).length,1);assert.equal(x.sonidos.length,1);assert.deepEqual(x.registros.map(p=>p.estado),['PREPARAR: LARGO','ALERTA: LARGO']);assert.equal(x.registros[0].id_alerta,x.registros[1].id_alerta);
 assert.equal(claveAlerta('MNQH7','A|B',100,'LARGO','MNQ'),'MNQH7|A%7CB|100.00|LARGO');
});
test('Despacho: SL antes de reacción invalida, cooldown y TTL impiden reemisiones',async()=>{
 const x=fixture(),m=crearMotorAlertas({...x,config:{confirmacion_seg:1}});await m.paso(x.entrada());x.avanzar(100);let e=x.entrada();e.datos.precio=90;assert.equal((await m.paso(e)).estado,'ALERTA_INVALIDADA');assert.equal(m.candidatos.size,0);assert.equal(x.registros.at(-1).invalidacion_motivo,'SL');
 assert.equal((await m.paso(x.entrada())).estado,'ESPERAR');x.avanzar(180000);assert.equal((await m.paso(x.entrada())).estado,'PREPARAR: LARGO');x.avanzar(1000);assert.equal((await m.paso(x.entrada())).emitida,true);x.avanzar(61000);const r=await m.paso(x.entrada());assert.equal(r.estado,'ALERTA_INVALIDADA');assert.equal(x.registros.at(-1).invalidacion_motivo,'TTL');assert.equal(m.activos.size,0);
});
test('Despacho: feed cortado reinicia confirmación y sostén ausente no se inventa como pérdida',async()=>{
 const x=fixture(),m=crearMotorAlertas({...x,config:{confirmacion_seg:1}});await m.paso(x.entrada());x.avanzar(1000);let e=x.entrada();e.telemetria.corte_activo=true;assert.equal((await m.paso(e)).estado,'BLOQUEADO_POR_FEED');assert.equal((await m.paso(x.entrada())).estado,'PREPARAR: LARGO');x.avanzar(1000);e=x.entrada();e.datos.sosten={id:'nivel-100',disponible:true,presente:true};await m.paso(e);
 // El sostén solo se asocia si se observó al crear la oportunidad, no se deduce después.
 const y=fixture(),n=crearMotorAlertas({...y,config:{confirmacion_seg:0}}),a=y.entrada();a.datos.sosten={id:'nivel',disponible:true,presente:true};await n.paso(a);y.avanzar(100);await n.paso(y.entrada());assert.equal(y.registros.length,1);
 const b=y.entrada();b.datos.sosten={id:'nivel',disponible:true,presente:false};const aviso=await n.paso(b);assert.equal(aviso.salida_anticipada_flujo,true);assert.equal(aviso.estado,'ESPERAR');assert.equal(aviso.emitida,false);assert.match(aviso.motivo,/Desapareció/);assert.equal(aviso.id_alerta,y.registros[0].id_alerta);await n.paso(b);assert.equal(y.registros.filter(r=>r.salida_anticipada_flujo).length,1);assert.equal(y.sonidos.filter(r=>r.salida_anticipada_flujo).length,1);
});
test('Despacho: fallo de auditoría, exposición y repetición no producen avisos reales',async()=>{
 const x=fixture(),m=crearMotorAlertas({...x,config:{confirmacion_seg:0},registrar:async()=>{throw Error('fixture');}});assert.equal((await m.paso(x.entrada())).estado,'ESPERAR');assert.equal(x.sonidos.length,0);assert.equal(m.activos.size,0);
 const n=crearMotorAlertas({...x,config:{confirmacion_seg:0},comprobarExposicion:()=>({permitido:false,motivo:'Presupuesto agotado'})});assert.equal((await n.paso(x.entrada())).estado,'BLOQUEADO_POR_REGLA_DIARIA');
 const z=crearMotorAlertas({...x,config:{confirmacion_seg:0}}),e=x.entrada();e.datos_sinteticos=true;await z.paso(e);assert.equal(x.sonidos.length,0);
});
test('Despacho: editar una alerta activa la invalida sin duplicarla ni reutilizar riesgo',async()=>{
 const x=fixture(),m=crearMotorAlertas({...x,config:{confirmacion_seg:0}});assert.equal((await m.paso(x.entrada())).emitida,true);const e=x.entrada();e.riesgo.sl_base=89;const q=await m.paso(e);assert.equal(q.estado,'ALERTA_INVALIDADA');assert.equal(q.invalidacion_motivo,'REGLAS_EDITADAS');assert.equal(m.activos.size,0);
 const y=fixture(),n=crearMotorAlertas({...y,config:{confirmacion_seg:0}}),a=y.entrada();delete a.config;assert.equal((await n.paso(a)).estado,'BLOQUEADO_POR_REGLA_DIARIA');
});
