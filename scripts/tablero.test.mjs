import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { crearPulso, nivelesPanel, ordenPreparada, textoOpciones, textoTablero, noticiaClara } from '../bridge/tablero.mjs';
const T = Date.parse('2026-12-28T15:00:00Z'), M = 60000, NIV = [{ nombre: 'PDL', precio: 27000 }, { nombre: 'PDH', precio: 27100, parcial: true }, { nombre: 'R1', precio: 27151 }];
const llenar = (p, s, desde, n, b, a) => { for (let i = 0; i < n; i++) { p.operacion({ symbol: s, time: T + (desde + i) * M, size: b, side: 'B' }); p.operacion({ symbol: s, time: T + (desde + i) * M, size: a, side: 'A' }); } };
test('Tablero: la presión avisa solo cuando cambia de lado, y con pausa', () => {
  const p = crearPulso(), en = i => T + i * M; llenar(p, 'MNQ', 0, 10, 80, 20); assert.equal(p.presion('MNQ', 5, en(9)).compra, 80); assert.equal(p.cambio(en(9)), null, 'el primero no es un cambio');
  llenar(p, 'MNQ', 10, 5, 20, 80); const c = p.cambio(en(14)); assert.equal(c.lado, -1); assert.equal(c.compra, 20); assert.equal(p.cambio(en(14)), null); llenar(p, 'MNQ', 15, 5, 80, 20); assert.equal(p.cambio(en(19)), null, 'antes de 20 minutos no repite');
  llenar(p, 'MNQ', 20, 16, 80, 20); assert.equal(p.cambio(en(35)).lado, 1); assert.equal(crearPulso().cambio(T), null); p.operacion({ symbol: 'MNQ', time: en(36), size: 5, side: null }); assert.equal(p.presion('MNQ', 1, en(36)), null, 'sin lado conocido no se inventa');
});
test('Tablero: la orden es la misma que la del panel', () => {
  assert.deepEqual(ordenPreparada(true, 27040, NIV, { Costo: 1 }), { largo: true, nivel: 'PDL', parcial: false, contratos: 2, entrada: 27000, sl: 26980, tp: 27040, pierde: 82, gana: 158 });
  const c = ordenPreparada(false, 27040, NIV, { Costo: 1 }); assert.equal(c.entrada, 27100); assert.equal(c.sl, 27120); assert.equal(c.tp, 27060); assert.equal(c.parcial, true); assert.match(ordenPreparada(true, 27040, NIV, { Riesgo: 30 }).motivo, /arriesga \$42/); assert.match(ordenPreparada(true, 26000, NIV).motivo, /no hay un nivel/);
});
test('Tablero: calls y puts con datos, viejos o vacíos', () => {
  const o = { t: T, vence: '2026-12-28', callVol: 30, putVol: 70, callOI: 60, putOI: 40, muroCall: 28400, muroCallOI: 9, muroPut: 0, muroPutOI: 0 }, x = textoOpciones(o, T); assert.match(x, /30% calls · 70% puts/); assert.match(x, /60% calls · 40% puts/); assert.match(x, /Más calls en 28,400/); assert.doesNotMatch(x, /Más puts en/);
  assert.match(textoOpciones(o, T + 31 * M), /Sin datos/); assert.match(textoOpciones(null, T), /Sin datos/); assert.match(textoOpciones({ ...o, callVol: 0, putVol: 0, callOI: 0, putOI: 0 }, T), /Sin datos/);
});
test('Tablero: texto completo, sin precio, tras dos pérdidas y sin calendario', () => {
  const pulso = crearPulso(); llenar(pulso, 'MNQ', -10, 11, 80, 20); llenar(pulso, 'ES', -10, 11, 20, 80); const b = { t: T, sesion: 'Nueva York', precio: 27040, niveles: NIV, pulso, regimen: 'RANGO', ajustes: { Costo: 1 }, eventos: [{ d: '2026-12-30T19:00:00Z', t: 'FOMC Meeting Minutes' }] }, x = textoTablero(b);
  assert.match(x, /mandan los COMPRADORES \(80% compras, 20% ventas\)/); assert.match(x, /S&P \(ES\): mandan los VENDEDORES · va al revés/); assert.match(x, /Minutas de la Fed/); assert.match(x, /🟢 COMPRA · solo si aguanta Mínimo previo \(PDL\)/); assert.match(x, /🔴 VENTA[^\n]*dato incompleto/); assert.ok(x.length < 4000); assert.doesNotMatch(x, /NaN|undefined|null/);
  assert.match(textoTablero({ ...b, vivo: false }), /Sin precio en vivo/); assert.doesNotMatch(textoTablero({ ...b, vivo: false }), /COMPRA/); assert.doesNotMatch(textoTablero({ ...b, pausa: true }), /🟢 COMPRA/); assert.match(textoTablero({ ...b, eventos: null }), /Calendario no disponible/); assert.equal(noticiaClara('Otra cosa'), 'Otra cosa');
});
test('Tablero: los niveles del panel valen solo si son recientes y completos', () => { const l = ['PDH', 'PDL', 'PDC', 'POC', 'VWAP'].map((nombre, i) => ({ nombre, precio: 27000 + i, parcial: false })), p = { t: T, niveles: { MNQ: l } }; assert.equal(nivelesPanel(p, 'MNQ', T + M), l); assert.equal(nivelesPanel(p, 'MNQ', T + 3 * M), null); assert.equal(nivelesPanel(p, 'ES', T), null); assert.equal(nivelesPanel({ t: T, niveles: { MNQ: [...l.slice(1), { nombre: 'PDH', precio: null }] } }, 'MNQ', T), null); assert.equal(nivelesPanel(null, 'MNQ', T), null); });
test('Tablero: no conoce red, cuentas ni órdenes', () => assert.doesNotMatch(fs.readFileSync(new URL('../bridge/tablero.mjs', import.meta.url), 'utf8'), /fetch\(|WebSocket|https?:|spawn|PlaceOrder|orders_|trading_/));
test('Tablero: una orden grande partida en trozos cuenta una sola vez', async () => {
  const { crearPulso } = await import('../bridge/tablero.mjs'), p = crearPulso(), t = 1798426349000; for (let i = 0; i < 13; i++) p.operacion({ symbol: 'NQ', time: t, size: 1, side: 'A' }); for (let i = 0; i < 9; i++) p.operacion({ symbol: 'NQ', time: t + 1, size: 1, side: 'B' }); p.operacion({ symbol: 'NQ', time: t + 2, size: 9, side: 'A' });
  assert.deepEqual(p.grandes(t + 3), { compras: 0, ventas: 1 });
});
test('Tablero: el día grande exige tendencia, señales, espacio y metas privadas', async () => {
  const { recorrido, filasRecorrido, textoRecorrido, filasWidgets } = await import('../bridge/tablero.mjs'), { rangoDia } = await import('../bridge/mercado.mjs');
  const p = crearPulso(); for (const s of ['MNQ', 'ES']) llenar(p, s, -60, 61, 80, 20);
  const dias = Array.from({ length: 15 }, (_, i) => ({ t: T - (20 - i) * 864e5, h: 27700, l: 27000 })), dia = rangoDia([...dias, { t: T, h: 27060, l: 26980 }], T - 1), b = { t: T, precio: 27040, niveles: NIV, pulso: p, regimen: 'TENDENCIA ALCISTA', eventos: [], dia, rango: { abrio: 27000, max: 27060, min: 26980, vwap: 27010 }, ajustes: { Costo: 1, Metas: [900, 50, 150] } }, x = recorrido(b);
  assert.deepEqual(dia, { normal: 700, max: 27060, min: 26980 }); assert.equal(rangoDia(dias.slice(0, 5), T), null);
  assert.equal(x.si, true); assert.equal(x.lado, 1); assert.deepEqual(x.metas.map(m => m.pts), [13, 38, 226]); assert.equal(x.arriba, 640); assert.equal(x.abajo, 680); assert.match(textoRecorrido(x, 27040), /POSIBLE DÍA GRANDE[^]*Hoy lleva \d+ de \d+ pts \(mediana de 20 días\)[^]*11 veces tu stop[^]*No es una entrada/);
  assert.match(filasRecorrido(recorrido({ ...b, regimen: 'RANGO' }))[0], /NO, falta tendencia/); assert.equal(recorrido({ ...b, regimen: 'TENDENCIA BAJISTA' }).si, false); assert.match(filasRecorrido(recorrido({ ...b, dia: { ...dia, normal: 200 } }))[0], /espacio/); assert.equal(recorrido({ ...b, dia: null }).si, false); assert.equal(recorrido({ ...b, pausa: true }).si, false); assert.equal(recorrido({ ...b, eventos: null }).si, false);
  assert.equal(recorrido({ ...b, ajustes: { Costo: 1 } }), null, 'sin metas privadas no dice nada'); assert.match(filasWidgets(b), /LECTURA\|v\|\|Día grande/); const y = textoTablero({ ...b, sesion: 'Nueva York' }); assert.match(y, /HASTA DÓNDE DA EL DÍA/); assert.ok(y.length < 4000); assert.doesNotMatch(y, /NaN|undefined|Infinity/);
});
