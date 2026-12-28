import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { vigilar } from '../bridge/avisos-telegram.mjs'; import { crearCruces, crearSesion, importante, textoCierre } from '../bridge/tablero.mjs';
const M = 60000;
test('Sesiones: al pasar de Asia a Londres se cierra un tablero, se fija el otro y se suelta el viejo', async () => {
  const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-sesiones-')), llamadas = []; let T = Date.parse('2026-12-28T07:26:00Z'), paso = 3000, id = 100; // 02:26 en Nueva York
  fs.writeFileSync(path.join(datos, 'tablero.json'), JSON.stringify({ clave: 'de ayer', id: 7, fijados: [{ id: 8, hasta: 0 }] }));
  const op = { ahora: () => (T += paso), enviar: async () => true, voz: async () => true, operaciones: async () => [], calendario: async () => ({ events: [] }), puente: '127.0.0.1:9', datos, paso: 1, tg: async (m, c) => { llamadas.push([m, c.message_id, c.text]); return m === 'sendMessage' ? { message_id: ++id } : true; } };
  try {
    assert.equal(await vigilar(op), 'fin de sesión'); const asia = llamadas.splice(0); assert.match(asia.find(x => x[0] === 'sendMessage')[2], /^📋 ASIA/); assert.deepEqual(asia.filter(x => x[0] === 'pinChatMessage').map(x => x[1]), [101]); assert.ok(asia.some(x => x[0] === 'unpinChatMessage' && x[1] === 7), 'suelta el de ayer'); assert.ok(asia.some(x => x[0] === 'unpinChatMessage' && x[1] === 8), 'suelta el aviso caducado');
    assert.match(asia.at(-1)[2], /ASIA TERMINÓ[\s\S]*Sigue Londres/); paso = 60000; assert.equal(await vigilar(op), 'fin de sesión'); assert.match(llamadas.find(x => x[0] === 'sendMessage')[2], /^📋 LONDRES[\s\S]*sigue Nueva York a las 08:30/); assert.deepEqual(llamadas.filter(x => x[0] === 'pinChatMessage').map(x => x[1]), [102]); assert.deepEqual(llamadas.filter(x => x[0] === 'unpinChatMessage').map(x => x[1]), [101]); assert.match(llamadas.at(-1)[2], /LONDRES TERMINÓ/);
  } finally { fs.rmSync(datos, { recursive: true, force: true }); }
});
test('Sesiones: máximo, mínimo y cruces de niveles', () => {
  const s = crearSesion(1000 * M); assert.equal(s.leer(), null); s.velas([{ t: 999 * M, o: 1, h: 999, l: 1 }, { t: 1000 * M, o: 50, h: 60, l: 45, c: 57, v: 10 }]); s.precio(70, 1001 * M, 10); s.precio(5, 999 * M); assert.deepEqual(s.leer(), { abrio: 50, max: 70, min: 45, vwap: 62 });
  const c = crearCruces(), n = [{ nombre: 'Asia High', precio: 100 }, { nombre: 'PDL', precio: 50, parcial: true }]; assert.equal(c(90, n), null); assert.equal(c(101, n), null, 'dentro del margen'); assert.deepEqual(c(103, n), { nivel: 'Asia High', precioNivel: 100, sube: true }); assert.equal(c(90, n), null, 'una vez por nivel'); assert.equal(c(40, n), null, 'un nivel parcial no avisa');
  assert.match(textoCierre({ sesion: 'Asia', rango: { max: 10, min: 4 }, avisos: 2 }), /se movió 6\.00 pts/);
});
test('Sesiones: lo importante va por orden y en tres líneas', () => {
  const b = { t: 100 * M, apertura: 0, precio: 100, niveles: [{ nombre: 'PDL', precio: 95 }], eventos: [{ d: new Date(110 * M).toISOString(), t: 'CPI m/m' }] }; const x = importante({ ...b, pausa: true, cruce: { t: 98 * M, nivel: 'PDH', precioNivel: 90, sube: true }, regimen: 'NO OPERAR' });
  assert.equal(x.length, 3); assert.match(x[0], /parar/); assert.match(x[1], /Inflación.*10 min/); assert.match(x[2], /por encima del Máximo previo/); assert.deepEqual(importante({ ...b, niveles: [], eventos: [] }), ['Nada urgente: paciencia']); assert.match(importante({ ...b, eventos: [], entrada: { t: 95 * M, dir: -1 } })[0], /Posible venta hace 5 min/);
});
test('Sesiones: una petición que nunca responde no detiene al vigilante', async () => {
  const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-colgado-')); let T = Date.parse('2026-12-28T07:28:00Z'); const nunca = () => new Promise(() => {}); // 02:28 en Nueva York
  const guardia = setTimeout(() => {}, 9000); try { const r = await Promise.race([vigilar({ ahora: () => (T += 5000), enviar: nunca, voz: nunca, operaciones: nunca, calendario: nunca, contexto: nunca, tg: nunca, puente: '127.0.0.1:9', datos, paso: 1, espera: 5 }), new Promise(r => setTimeout(r, 8000, 'atascado'))]); assert.equal(r, 'fin de sesión'); } finally { clearTimeout(guardia); fs.rmSync(datos, { recursive: true, force: true }); }
});
test('Telegram: un intento colgado se suelta y el siguiente entrega el aviso', async () => {
  const { telegram } = await import('../bridge/avisos-telegram.mjs'); let n = 0; const pedir = () => ++n === 1 ? new Promise(() => {}) : Promise.resolve({ ok: true, json: async () => ({ result: { message_id: 3 } }) });
  assert.deepEqual(await telegram('sendMessage', { text: 'x' }, { env: { FUTUROSLAB_TELEGRAM_TOKEN: 'a', FUTUROSLAB_TELEGRAM_CHAT: 'b' }, pedir, pausa: async () => {}, tope: 20 }), { message_id: 3 }); assert.equal(n, 2);
});
test('Resultados: cada cambio de saldo sin posición abierta es una operación cerrada', async () => {
  const { resultadosPorSaldo: r, dosPerdidas } = await import('../bridge/avisos-telegram.mjs'), c = (balance, closedPnL = 0) => [{ accountId: 'CUENTA-X', balance, closedPnL }], abierta = [{ accountId: 'CUENTA-X', volume: -2 }], netos = e => e.ops.map(o => o.neto);
  let e = r(null, c(1000), [], 1, 0); assert.deepEqual(netos(e), []); e = r(e, c(980), abierta, 2, 0); assert.deepEqual(netos(e), [], 'un cierre parcial no cuenta'); e = r(e, c(960), [], 3, 0); assert.deepEqual(netos(e), [-40]); e = r(e, c(960), [], 4, 0); assert.equal(dosPerdidas(e.ops), false);
  assert.equal(dosPerdidas(r(e, c(930), [], 5, 0).ops), true); let g = r(e, c(990), [], 5, 0); g = r(g, c(970), [], 6, 0); assert.equal(dosPerdidas(g.ops), false, 'una ganancia en medio rompe la racha');
  assert.deepEqual(netos(r(null, c(960, -40), [], 1, 0)), [-40], 'lo cerrado antes de la primera lectura'); assert.deepEqual(netos(r(r(null, c(1000), [], 1, 0), c(1000, -25), [], 2, 0)), [-25], 'saldo que tarda'); assert.deepEqual(netos(r(e, c(930), [], 9, 7)), [], 'otro día empieza de cero');
  assert.ok(!JSON.stringify(e).includes('CUENTA-X')); for (const x of [[], c(0), undefined]) assert.throws(() => r(e, x, [], 1, 0), 'sin cuentas no es lo mismo que sin pérdidas');
});

test('Dos pérdidas: por cuenta, parciales juntos hasta quedar en cero y una comisión suelta no cuenta', async () => {
  const { resultadosPorSaldo: r, dosPerdidas: d } = await import('../bridge/avisos-telegram.mjs'), c = b => [{ accountId: 'X', balance: b, closedPnL: 0 }], abierta = [{ accountId: 'X', volume: 1 }];
  let e = r(null, c(1000), [], 1, 0); for (const [b, p] of [[1050, []], [1048.5, []], [1008.5, abierta], [978.5, []]]) e = r(e, c(b), p, 2, 0);
  assert.deepEqual(e.ops.map(o => o.neto), [50, -1.5, -70], 'el parcial de -40 espera al de -30'); assert.equal(d(e.ops, 2), false, 'una sola pérdida'); assert.equal(d(e.ops, 0), true, 'sin umbral, la comisión contaría como pérdida');
  e = r(e, c(928.5), [], 3, 0); assert.equal(d(e.ops, 2), true); assert.equal(d([{ cuenta: 'A', neto: -50, cierre: 1 }, { cuenta: 'A', neto: -1.5, cierre: 2 }, { cuenta: 'A', neto: -50, cierre: 3 }], 2), true, 'la comisión no rompe la racha');
  let v = r(null, [...c(1000), { accountId: 'Y', balance: 500, closedPnL: 0 }], [], 1, 0); v = r(v, [...c(950), { accountId: 'Y', balance: 450, closedPnL: 0 }], [], 2, 0); assert.equal(d(v.ops, 2), false, 'una pérdida en cada cuenta'); assert.doesNotMatch(JSON.stringify(v), /"[XY]"/);
});

test('Resultados: una sola conexión para muchas lecturas; si se corta, la siguiente la rehace', async t => {
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'), { lineaAtas, conAtas } = await import('../bridge/abrir-sesion.mjs');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-linea-')), antes = process.env.USERPROFILE; fs.mkdirSync(path.join(d, '.claude')); process.env.USERPROFILE = d;
  fs.writeFileSync(path.join(d, '.claude', 'atas-ia.mjs'), "import rl from 'node:readline'; rl.createInterface({ input: process.stdin }).on('line', l => { const m = JSON.parse(l); if (!m.id) return; if (m.params?.name === 'corta') process.exit(1); const result = m.method === 'initialize' ? {} : m.params.name === 'mal' ? { isError: true, content: [{ text: 'ATAS ocupado' }] } : { content: [{ text: JSON.stringify({ pid: process.pid }) }] }; console.log(JSON.stringify({ jsonrpc: '2.0', id: m.id, result })); });");
  const l = lineaAtas(), pid = async () => (await l.leer(usar => usar('positions_list'))).pid; t.after(() => { l.cerrar(); if (antes === undefined) delete process.env.USERPROFILE; else process.env.USERPROFILE = antes; fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  const a = await pid(); assert.equal(await pid(), a, 'se reutiliza'); await assert.rejects(l.leer(usar => usar('corta')), /cortada/); const b = await pid(); assert.notEqual(b, a, 'se rehace');
  await assert.rejects(l.leer(usar => usar('mal')), /ocupado/); assert.notEqual(await pid(), b); const c = await conAtas(usar => usar('positions_list')); assert.ok(c.pid, 'la lectura suelta sigue igual');
});
