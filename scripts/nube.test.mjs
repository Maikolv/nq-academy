import test from 'node:test'; import assert from 'node:assert/strict';
import { estadoEquipo, respaldar, textoRespaldo } from './avisos-nube.mjs'; import { nivelesVelas, filasMacro, leerMacro } from '../bridge/mercado.mjs'; import { crearPulso, filasWidgets, lecturaConjunta } from '../bridge/tablero.mjs'; import { textoObservacion } from '../bridge/avisos-telegram.mjs';
const M = 60000, T = Date.parse('2026-12-28T15:00:00Z'), s = T / 1000, velas = []; for (let t = Date.parse('2026-12-27T23:00:00Z'); t < T; t += 5 * M) velas.push({ t, h: 101, l: 99, c: 100 });
const previa = { t: Date.parse('2026-12-24T15:00:00Z'), h: 120, l: 80, c: 110 };
test('Nube: distingue equipo encendido, apagado, respaldo y chat ajeno', () => {
  assert.equal(estadoEquipo({ text: '📋 ASIA', date: s - 9000, edit_date: s - 60 }, T), 'encendido'); assert.equal(estadoEquipo({ text: '📋 ASIA', date: s - 9000, edit_date: s - 900 }, T), 'apagado'); assert.equal(estadoEquipo({ text: '✅ NY TERMINÓ', date: s - 9000 }, T), 'apagado');
  assert.equal(estadoEquipo({ text: '📴 EQUIPO APAGADO', date: s }, T), 'respaldo'); assert.equal(estadoEquipo(undefined, T), 'ajeno'); assert.equal(estadoEquipo({ text: 'hola', date: s }, T), 'ajeno');
});
test('Nube: manda uno, lo edita y lo suelta cuando vuelve el equipo; en chat ajeno calla', async () => {
  let t = T, fijado = { text: '📋 NY', date: s - 9000, message_id: 5 }, vuelta = 0; const l = [], dormir = async () => { t += 5 * M; if (++vuelta === 2) fijado = { text: '📋 NY', date: t / 1000, message_id: 9 }; };
  const tg = async (m, c) => { if (m === 'getChat') return { pinned_message: fijado }; l.push([m, c.message_id, c.text]); if (m === 'sendMessage') return { message_id: 70 }; if (m === 'pinChatMessage') fijado = { text: '📴', message_id: 70 }; return true; };
  const op = { tg, ahora: () => t, dormir, hasta: T + 11 * M, leer: async () => ({ velas: [previa, ...velas], eventos: [], macro: {} }) }; await respaldar(op); assert.deepEqual(l.map(x => x.slice(0, 2)), [['sendMessage', undefined], ['pinChatMessage', 70], ['editMessageText', 70], ['unpinChatMessage', 70]]);
  l.length = 0; t = T; fijado = { text: 'otra cosa', message_id: 1 }; await respaldar(op); assert.deepEqual(l, []);
});
test('Nube: el texto dice que hay retraso y nunca propone stop ni contratos', () => {
  const x = textoRespaldo({ t: T, sesion: { nombre: 'Nueva York', apertura: T - 30 * M }, velas: [previa, ...velas], eventos: null, macro: {} }); assert.match(x, /^📴 EQUIPO APAGADO · Nueva York/); assert.match(x, /NO para entrar/); assert.match(x, /Máximo previo \(PDH\) 120\.00|Máximo de/); assert.match(x, /Calendario no disponible/); assert.doesNotMatch(x, /stop|contratos|COMPRA|VENTA/);
  const n = Object.fromEntries(nivelesVelas([previa, ...velas], T - 30 * M).map(v => [v.nombre, v.precio])); assert.deepEqual([n.PDH, n.PDL, n.PDC, n['Asia High'], n['Londres Low']], [120, 80, 110, 101, 99]);
});
test('Mercado: un fallo de Yahoo no rompe y un dato viejo lleva su fecha', async () => {
  assert.deepEqual(filasMacro(await leerMacro(async () => { throw Error('red'); }), T), ['Sin datos de mercado ahora']); assert.match(filasMacro({ vix: { v: 14.8, cambio: 0, t: T - 4 * 864e5 } }, T)[0], /14\.8, tranquilo \(dato del 24 dic\)/);
});
test('Lectura conjunta: cuenta señales, frena por noticia y llega a las ventanas de ATAS', () => {
  const p = crearPulso(); for (let i = 70; i >= 0; i--) for (const y of ['MNQ', 'ES', 'NQ']) { p.operacion({ symbol: y, time: T - i * M, size: 80, side: 'B' }); p.operacion({ symbol: y, time: T - i * M, size: 9, side: 'A' }); }
  const d = { t: T, precio: 110, rango: { abrio: 100, vwap: 105, max: 111, min: 99 }, pulso: p, regimen: 'TENDENCIA ALCISTA', eventos: [] }, L = lecturaConjunta(d); assert.equal(L.lado, 1); assert.match(L.texto, /SUBIDA \(7 de 7\)/);
  assert.match(lecturaConjunta({ ...d, eventos: [{ d: new Date(T + 5 * M).toISOString(), t: 'CPI' }] }).texto, /ESPERAR: noticia/); assert.match(lecturaConjunta({ ...d, eventos: null }).texto, /ESPERAR/); assert.match(lecturaConjunta({ ...d, pausa: true }).texto, /dos pérdidas/); assert.match(lecturaConjunta({ ...d, pulso: crearPulso() }).texto, /faltan datos/);
  const w = filasWidgets({ ...d, macro: ['VIX | 14'] }).split('\n'); assert.equal(+w[0], T); assert.ok(w.slice(1).every(x => x.split('|').length === 4)); assert.ok(w.some(x => /^PRESION\|v\|90\|/.test(x)));
});
test('Observación: se distingue de una entrada y no trae stop ni contratos', () => { const x = textoObservacion({ dir: 1, setup: 'Ruptura y retesteo', nivel: 'PDC', precio: 100, precioNivel: 99 }, 'régimen no adecuado: rango'); assert.match(x, /no es entrada/); assert.doesNotMatch(x, /[Ss]top|[Cc]ontratos|🟢|🔴/); });
test('Estrategia: dice cuál, por qué y de dónde salen los datos; sin dirección no propone ninguna', async () => {
  const { textoEstrategia } = await import('../bridge/tablero.mjs'), b = { t: T, precio: 100, niveles: [{ nombre: 'PDH', precio: 110 }, { nombre: 'PDL', precio: 99, parcial: true }] };
  assert.match(textoEstrategia({ ...b, regimen: 'TENDENCIA ALCISTA' }).join('\n'), /VEREDICTO ACTUAL: Ruptura y retesteo, solo compra[\s\S]*Máximo previo \(PDH\) 110\.00[\s\S]*Lucid/); assert.match(textoEstrategia({ ...b, regimen: 'RANGO' })[0], /absorción/); for (const r of ['SIN CLASIFICAR', 'NO OPERAR', undefined]) assert.match(textoEstrategia({ ...b, regimen: r })[0], /ESPERAR/);
  assert.match(textoEstrategia({ ...b, regimen: 'RANGO', entrada: { t: T - M, setup: 'Absorción en un nivel', dir: -1, nivel: 'PDH' } }).join('\n'), /^VEREDICTO ACTUAL: Barrida[^\n]*\n[\s\S]*ÚLTIMO AVISO \(hace 1 min\): venta en Máximo previo[\s\S]*el precio no pasó/); const v = textoEstrategia({ ...b, entrada: { t: T - 20 * M, setup: 'x', dir: 1, nivel: 'PDH' } }); assert.match(v[0], /ESPERAR/); assert.match(v[2], /ÚLTIMO AVISO \(VENCIDO · hace 20 min\): compra/);
});
test('la estrategia no contradice a la lectura: con señales mezcladas, en contra o con freno dice esperar', async () => {
  const { textoEstrategia } = await import('../bridge/tablero.mjs'), b = { t: T, precio: 100, niveles: [{ nombre: 'PDH', precio: 110 }], regimen: 'TENDENCIA BAJISTA' }, e = { t: T - M, setup: 'Absorción en un nivel', dir: -1, nivel: 'PDH' };
  assert.match(textoEstrategia({ ...b, lectura: { lado: -1 } })[0], /solo venta/);
  assert.match(textoEstrategia({ ...b, lectura: { lado: 0 } }).join('\n'), /ESPERAR[\s\S]*mezcladas/); assert.match(textoEstrategia({ ...b, lectura: { lado: 1 } }).join('\n'), /ESPERAR[\s\S]*otro lado/);
  assert.match(textoEstrategia({ ...b, entrada: e, lectura: { lado: 0, freno: 'noticia fuerte cerca' } }).join('\n'), /ESPERAR[\s\S]*noticia/); const x = textoEstrategia({ ...b, entrada: e, lectura: { lado: 0 } }); assert.match(x[0], /^VEREDICTO ACTUAL: ESPERAR$/); assert.doesNotMatch(x.join('\n'), /Cuidado|Ninguna/); assert.equal(x.filter(l => l.startsWith('ÚLTIMO AVISO')).length, 1);
  assert.match(textoEstrategia({ ...b, regimen: 'RANGO', lectura: { lado: 0 } })[0], /absorción/);
  const p = crearPulso(); for (const [s, side] of [['MNQ', 'B'], ['ES', 'A']]) for (let i = 30; i >= 0; i--) p.operacion({ symbol: s, side, size: 50, time: T - i * M });
  const f = filasWidgets({ t: T, precio: 100, niveles: b.niveles, regimen: 'TENDENCIA BAJISTA', pulso: p, eventos: [], rango: { abrio: 101, vwap: 99, max: 102, min: 98 } }); assert.match(f, /VEREDICTO ACTUAL: ESPERAR/); assert.equal(f.match(/VEREDICTO/g).length, 1); assert.doesNotMatch(f, /Estrategia:|Ninguna/);
  const { nivelesPanel } = await import('../bridge/tablero.mjs'), l = ['PDH', 'PDL', 'PDC', 'POC', 'VWAP'].map((nombre, i) => ({ nombre, precio: 100 + i })), q = m => nivelesPanel({ t: T, renovado: { MNQ: T - m * M }, niveles: { MNQ: l } }, 'MNQ', T); assert.equal(q(1), l); assert.equal(q(9)[0].viejo, 9);
});
