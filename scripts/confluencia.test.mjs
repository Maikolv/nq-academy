import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rsi,rsiSerie,bollinger,adxDmi,stochRsi,divergencia,velasCerradas} from './indicadores.mjs';
import {PESOS,evaluarConfluencia,compuertaFeed} from './confluencia.mjs';
const ahora=Date.UTC(2026,11,21,16),f=(d=1,q=1)=>({disponible:true,estado_dir:d,calidad:q});
const escenario=()=>({datos_sinteticos:true,ahora_ms:ahora,componentes:Object.fromEntries(PESOS.map(p=>[p.id,f()])),sesgo:{disponible:true,m15:1,h1:1},feed:{disponible:true,latencia_ms:10,tiempo_sin_tick_ms:100,simulacion:true}});
test('Matriz: 100 puntos, cinco familias y renormalización sin iceberg/gamma/delta',()=>{
  assert.equal(PESOS.reduce((s,p)=>s+p.peso,0),100);assert.equal(new Set(PESOS.map(p=>p.familia)).size,5);
  assert.deepEqual(PESOS.map(p=>p.peso),[15,10,12,8,9,6,9,6,8,7,5,5]);
  assert.throws(()=>{PESOS[0].peso=0;},TypeError);
  const e=escenario();e.componentes.divergencia_delta.disponible=false;const r=evaluarConfluencia(e);
  assert.equal(r.cobertura_datos,84);assert.equal(r.score_direccional,100);assert.equal(r.estado,'ESCENARIO_CONFLUENTE');
  assert.ok(Math.abs(r.factores.reduce((s,x)=>s+x.peso_efectivo,0)-100)<1e-9);assert.equal(r.factores.find(x=>x.id==='icebergs').peso_efectivo,0);
  assert.equal(r.factores.find(x=>x.id==='gamma').disponible,false);
});
test('Cobertura <60 nunca confluente y un indicador no dispara solo',()=>{
  const e=escenario();for(const p of PESOS)e.componentes[p.id].disponible=['alineacion_mtf','adx_dmi','rsi','divergencia_oscilador'].includes(p.id);
  const r=evaluarConfluencia(e);assert.equal(r.cobertura_datos,45);assert.equal(r.estado,'ESCENARIO_EN_VIGILANCIA');
  for(const p of PESOS)e.componentes[p.id].disponible=p.id==='alineacion_mtf';assert.notEqual(evaluarConfluencia(e).estado,'ESCENARIO_CONFLUENTE');
});
test('Confirmación exige tres familias con calidad >=0.5 y MTF no contradictorio',()=>{
  const e=escenario();for(const p of PESOS)if(!['sesgo_estructura','tendencia_volatilidad'].includes(p.familia))e.componentes[p.id]=f(0,0);
  assert.equal(evaluarConfluencia(e).familias_alineadas,2);assert.notEqual(evaluarConfluencia(e).estado,'ESCENARIO_CONFLUENTE');
  const x=escenario();x.sesgo.h1=-1;assert.equal(evaluarConfluencia(x).estado,'ESPERAR');x.sesgo={disponible:false};assert.equal(evaluarConfluencia(x).estado,'ESCENARIO_EN_VIGILANCIA');
});
test('Umbrales inclusivos 45 y 70, dirección negativa y calidad inválida',()=>{
  for(const [q,estado]of[[.449,'ESPERAR'],[.45,'ESCENARIO_EN_VIGILANCIA'],[.7,'ESCENARIO_CONFLUENTE']]){const e=escenario();for(const p of PESOS)e.componentes[p.id]=f(1,q);assert.equal(evaluarConfluencia(e).estado,estado);}
  const e=escenario();for(const p of PESOS)e.componentes[p.id]=f(-1);e.sesgo.m15=-1;e.sesgo.h1=-1;assert.equal(evaluarConfluencia(e).score_direccional,-100);e.componentes.rsi.calidad=1.01;assert.throws(()=>evaluarConfluencia(e),/inválido/);
});
test('Feed pisa cualquier puntaje y tiene prioridad sobre protección',()=>{
  const e=escenario();e.feed.tiempo_sin_tick_ms=6000;e.protecciones={noticia:true};const r=evaluarConfluencia(e);assert.equal(r.estado,'BLOQUEADO_POR_FEED');assert.equal(r.accion,'ESPERAR');
  assert.equal(compuertaFeed({disponible:true,latencia_ms:null,tiempo_sin_tick_ms:1}).bloqueado,true);assert.equal(compuertaFeed({disponible:false}).bloqueado,true);
});
test('Feed: límites inválidos fallan cerrados y DEGRADADO no se oculta elevando el umbral',()=>{const f={disponible:true,latencia_ms:0,tiempo_sin_tick_ms:0};for(const v of[NaN,-1,Infinity])assert.equal(compuertaFeed(f,{latencia_max_ms:v}).bloqueado,true);assert.equal(compuertaFeed({...f,degradado:true},{latencia_max_ms:1000000}).bloqueado,true);});
test('Noticias, aceleración, extremos y festivos son vetos duros',()=>{
  for(const protecciones of [{noticia:true},{sin_sesion:true},{cierre_anticipado:true},{agotamiento_extremo:true},{calendario_desconocido:true},{noticias:[{hora_ms:ahora+60000,antes_min:2,despues_min:1}]}])assert.equal(evaluarConfluencia({...escenario(),protecciones}).estado,'BLOQUEADO_POR_PROTECCION');
  assert.equal(evaluarConfluencia({...escenario(),regimen:'movimiento_acelerado'}).estado,'BLOQUEADO_POR_PROTECCION');
});
test('RSI multiperíodo: alzas, bajas, plano y calentamiento',()=>{
  const a=Array.from({length:60},(_,i)=>100+i);for(const p of[7,14,21]){assert.equal(rsi(a,p),100);assert.equal(rsi([...a].reverse(),p),0);assert.equal(rsi(a.map(()=>100),p),50);}assert.equal(rsi([1,2,3]),null);
  const v=[100];for(let i=0;i<14;i++)v.push(v.at(-1)+(i%2?-1:2));assert.ok(Math.abs(rsi(v)-100*2/3)<1e-10);
});
test('Bollinger: %B, población, contracción y expansión sin datos fabricados',()=>{
  const plano=Array(50).fill(100),b=bollinger(plano);assert.equal(b.porcentaje_b,.5);assert.equal(b.ancho,0);
  const oscilante=Array.from({length:60},(_,i)=>100+(i%2?5:-5)),contra=bollinger([...oscilante,...Array(20).fill(100)]),exp=bollinger([...plano,...Array.from({length:10},(_,i)=>100+i*3)]);assert.equal(contra.contraccion,true);assert.equal(exp.expansion,true);
});
test('ADX/DMI Wilder: tendencia, plano, ATR y falta de datos',()=>{
  const a=Array.from({length:60},(_,i)=>({h:102+i,l:99+i,c:101+i}));const r=adxDmi(a);assert.ok(r.adx>90);assert.ok(r.di_mas>r.di_menos);assert.ok(r.atr>0);
  assert.equal(adxDmi(a.slice(0,10)),null);assert.equal(adxDmi(a.map(()=>({h:100,l:100,c:100}))).adx,0);
});
test('Stoch RSI: cálculos finitos y calentamiento explícito',()=>{
  assert.equal(stochRsi([1,2,3]),null);const a=Array.from({length:100},(_,i)=>100+Math.sin(i/3)*5+i/10),r=stochRsi(a);assert.ok(r.k>=0&&r.k<=100);assert.ok(r.d>=0&&r.d<=100);assert.ok([-1,0,1].includes(r.direccion));
  assert.deepEqual(stochRsi(Array(100).fill(100)),{k:50,d:50,direccion:0});
});
test('Divergencias: pivote confirmado y sin usar una vela futura',()=>{
  const lows=[10,9,6,9,10,9,5,9,10],osc=[50,45,20,40,50,45,30,45,50],b=lows.map((l,i)=>({t:i+1,l,h:l+2,o:l+1,c:l+1}));const r=divergencia(b,osc);assert.equal(r.direccion,1);assert.equal(r.confirmado_en,9);
  assert.equal(divergencia(b.slice(0,8),osc.slice(0,8)).direccion,0);
  assert.equal(velasCerradas([...b,{...b.at(-1),t:100}],9).length,9);assert.equal(rsiSerie(Array(30).fill(100)).at(-1),50);
});
