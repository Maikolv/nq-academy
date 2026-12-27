import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { crearPaper, estadistica, leerPaper, resumenPaper } from '../bridge/paper.mjs';
const L = { setup: 'Stop run y reclaim', dir: 1, nivel: 'PDL', regimen: 'RANGO' }, reglas = { StopPts: 20, R: 2, Costo: 1, DeslizTicks: 1 };
const uno = (a, precios, motivo) => { const g = [], p = crearPaper({ reglas, guardar: o => g.push(JSON.stringify(o)) }); p.precio(27000, 0); p.abrir(a, 27000, 0, motivo); precios.forEach(([x, t]) => p.precio(x, t)); return { p, g }; };
test('Paper: SL y TP con deslizamiento y costo, en largo y en corto', () => {
  const tp = uno(L, [[27040.25, 1000], [27040.5, 2000]]).p.cerradas; assert.equal(tp.length, 1); assert.equal(tp[0].cierre, 2000, 'tocar el objetivo no basta'); assert.equal(tp[0].neto, 79);
  const sl = uno(L, [[26980.25, 1000]]).p.cerradas[0]; assert.equal(sl.resultado, 'SL'); assert.equal(sl.neto, -41.5);
  assert.equal(uno(L, [[26970, 1000]]).p.cerradas[0].salida, 26969.75, 'un salto sale al peor precio');
  const c = { ...L, dir: -1 }; assert.equal(uno(c, [[26959.5, 1000]]).p.cerradas[0].neto, 79); assert.equal(uno(c, [[27019.75, 1000]]).p.cerradas[0].neto, -41.5);
});
test('Paper: un corte la vuelve dudosa y no entra en la estadística; al terminar se cierra', () => {
  const { p } = uno(L, [[27010, 90000], [27041, 91000]]); assert.equal(p.cerradas[0].dudosa, true); assert.equal(estadistica(p.cerradas).n, 0);
  const f = uno(L, [[27010, 1000]]).p; f.terminar(2000); assert.equal(f.cerradas[0].resultado, 'FIN'); assert.equal(f.abiertas.length, 0); assert.equal(f.cerradas[0].neto, 18);
});
test('Paper: el archivo se lee aunque se corte, y separa avisadas de descartadas', () => {
  const a = uno(L, [[27041, 1000]]).g, b = uno({ ...L, nivel: 'PDH' }, [[26970, 1000]], 'nivel parcial').g, ops = leerPaper([...a, ...b, '{"id":"x","ev":"abre"}', '{"id":'].join('\n')); assert.equal(ops.length, 3);
  const r = resumenPaper(ops); assert.match(r, /AVISADAS: 1 ops · aciertos 100%/); assert.match(r, /DESCARTADAS por los filtros: 1 ops · aciertos 0%/); assert.match(r, /nivel parcial/); assert.match(r, /1 sin cerrar/); assert.match(r, /no se concluye nada/);
  const e = estadistica([{ ev: 'cierra', cierre: 1, neto: 80 }, { ev: 'cierra', cierre: 2, neto: -40 }, { ev: 'cierra', cierre: 3, neto: -40 }]); assert.equal(e.pf, 1); assert.equal(e.esperanza, 0); assert.equal(e.caida, 80);
});
test('Paper: ni red, ni plataformas, ni órdenes', () => { assert.doesNotMatch(fs.readFileSync(new URL('../bridge/paper.mjs', import.meta.url), 'utf8'), /fetch|WebSocket|http|spawn|child_process|PlaceOrder|orders_|trading_|atas-ia/i); });
