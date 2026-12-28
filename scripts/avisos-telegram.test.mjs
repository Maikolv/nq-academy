import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { crearDetector, enVentana, siguienteSesion, enviarTelegram, noticiaCerca, textoEntrada, textoNiveles, textoVoz, hablar, clasificar, motivoDescarte, dosPerdidas, leerDiario } from '../bridge/avisos-telegram.mjs';
const T0 = Date.parse('2026-12-28T14:40:00Z');
// Cada vela: apertura, extremo, cierre, volumen y delta.
const pasar = (velas, nivel = { nombre: 'PDL', precio: 27000 }) => { const d = crearDetector(), sal = []; d.niveles([nivel]); let t = T0;
  for (const [o, x, c, v, delta] of [...velas, [0, 0, 0, 0, 0]]) { const compra = (v + delta) / 2, venta = (v - delta) / 2;
    if (!v) sal.push(...d.operacion({ price: 27050, size: 1, side: 'B', recv: t })); else for (const [price, size, side] of [[o, 1, 'B'], [x, venta || 1, 'A'], [c, compra || 1, 'B']]) sal.push(...d.operacion({ price, size, side, recv: t })); t += 60000; } return sal; };
const calma = Array.from({ length: 14 }, () => [27020, 27015, 27020, 100, 0]);
test('Telegram: barrida con delta y vuelta avisa una vez; sin volumen o sin vuelta, no', () => {
  const s = pasar([...calma, [27010, 26990, 26995, 400, -240], [26995, 26994, 27006, 200, 60], [27006, 27004, 27008, 100, 0]]);
  assert.equal(s.length, 1); assert.equal(s[0].setup, 'Stop run y reclaim'); assert.equal(s[0].dir, 1); assert.equal(s[0].extremo, 26990);
  assert.equal(pasar([...calma, [27010, 26990, 26995, 100, -60], [26995, 26994, 27006, 100, 20]]).length, 0, 'volumen normal');
  assert.equal(pasar([...calma, [27010, 26990, 26995, 400, -240], [26995, 26985, 26988, 200, -60]]).length, 0, 'no vuelve');
  assert.equal(pasar([[27010, 26990, 26995, 400, -240], [26995, 26994, 27006, 200, 60]]).length, 0, 'sin historia suficiente');
});
test('Telegram: el texto lleva los números del panel, avisa del stop corto y dice que no envió nada', () => {
  const a = { setup: 'Stop run y reclaim', dir: 1, nivel: 'PDL', precioNivel: 27000, precio: 27006, extremo: 26980, t: T0 }, x = textoEntrada(a);
  assert.match(x, /POSIBLE COMPRA \(largo\)[\s\S]*Bajó de Mínimo previo \(PDL\) 27000\.00[\s\S]*Stop: 26986\.00/); assert.match(x, /pierdes \$86\nObjetivo: 27046\.00 · ganas \$154\nContratos: 2 MNQ/); assert.match(x, /no se envió ninguna orden/);
  assert.match(textoEntrada(a, { Riesgo: 30 }), /no cabe ni un contrato/);
});
test('Telegram: horario de Nueva York y Asia, festivos y noticia cercana', () => {
  const v = s => enVentana(Date.parse(s))?.nombre ?? null;
  assert.equal(v('2026-12-28T08:00:00Z'), 'Londres'); assert.equal(enVentana(Date.parse('2026-12-28T07:40:20Z')).apertura, Date.parse('2026-12-28T08:00:00Z')); assert.equal(v('2026-12-28T12:31:00Z'), 'Londres'); assert.equal(v('2026-12-28T06:00:00Z'), 'Asia'); assert.equal(enVentana(Date.parse('2026-12-28T06:00:20Z')).apertura, Date.parse('2026-12-27T23:00:00Z')); assert.equal(v('2026-12-28T14:00:00Z'), 'Nueva York'); assert.equal(v('2026-12-27T06:00:00Z'), null, 'domingo de madrugada');
  assert.deepEqual([siguienteSesion(enVentana(Date.parse('2026-12-28T15:00:00Z'))), siguienteSesion(enVentana(Date.parse('2026-12-31T15:00:00Z')))].map(x => new Date(x.t).toISOString()), ['2026-12-28T23:00:00.000Z', '2027-01-03T23:00:00.000Z'], 'el festivo y el fin de semana se saltan'); assert.equal(v('2027-07-06T07:00:00Z'), 'Londres', 'en verano abre una hora antes'); assert.equal(v('2027-01-01T08:00:00Z'), null);
  assert.equal(v('2026-12-28T14:20:00Z'), 'Nueva York'); assert.equal(v('2026-12-27T22:55:00Z'), 'Asia'); assert.equal(enVentana(Date.parse('2026-12-27T22:55:20Z')).apertura, Date.parse('2026-12-27T23:00:00Z'));
  assert.equal(v('2026-12-26T15:00:00Z'), null, 'sábado'); assert.equal(v('2027-01-01T15:00:00Z'), null, 'festivo'); assert.equal(v('2026-12-28T22:00:00Z'), null, 'entre sesiones'); assert.equal(v('2027-03-15T13:20:00Z'), 'Nueva York', 'horario de verano');
  const e = [{ d: '2026-12-28T15:00:00Z', t: 'ISM' }]; assert.equal(noticiaCerca(e, Date.parse('2026-12-28T14:52:00Z')).t, 'ISM'); assert.equal(noticiaCerca(e, Date.parse('2026-12-28T14:40:00Z')), null); assert.equal(noticiaCerca(e, Date.parse('2026-12-28T15:06:00Z')), null);
});
test('Telegram: sin claves o sin red devuelve falso y nunca deja ver el token', async () => {
  let veces = 0; const pausa = async () => {}, env = { FUTUROSLAB_TELEGRAM_TOKEN: 'secreto', FUTUROSLAB_TELEGRAM_CHAT: '1' }; let cuerpo;
  assert.equal(await enviarTelegram('x', { env: {} }), false); assert.equal(await enviarTelegram('x', { env, pausa, pedir: async () => { veces++; throw Error('secreto'); } }), false); assert.equal(veces, 3); veces = 0;
  assert.equal(await enviarTelegram('x', { env, pausa, pedir: async () => ({ ok: ++veces === 2, status: 500 }) }), true, 'se recupera'); veces = 0; assert.equal(await enviarTelegram('x', { env, pausa, pedir: async () => (veces++, { ok: false, status: 401 }) }), false); assert.equal(veces, 1, 'una clave mala no se reintenta');
  assert.equal(await enviarTelegram('hola', { env, pedir: async (u, o) => { cuerpo = JSON.parse(o.body); return { ok: true }; } }), true); assert.deepEqual(cuerpo, { chat_id: '1', text: 'hola' });
  const c = fs.readFileSync(new URL('../bridge/avisos-telegram.mjs', import.meta.url), 'utf8'); assert.doesNotMatch(c, /PlaceOrder|OpenOrder|orders_|trading_|\d{8,}:[\w-]{30,}/); assert.doesNotMatch(c, /console\.\w+\([^)]*(token|chat)/);
});
test('Telegram: la apertura lista los niveles de mayor a menor y marca los parciales', () => {
  assert.equal(textoNiveles([]), ''); assert.equal(textoNiveles([{ nombre: 'PDL', precio: 1 }, { nombre: 'R3', precio: 9 }, { nombre: 'PDH', precio: 2, parcial: true }]), '\n\nNiveles del MNQ:\nMáximo previo (PDH) 2.00 (parcial)\nMínimo previo (PDL) 1.00');
});
test('Voz: lee lo esencial sin símbolos ni niveles y no mete el texto en la orden', async () => {
  const v = textoVoz('🔎 POSIBLE LARGO · MNQ · 08:34\nPrecio 27006.00 · SL 26986.00 · TP 27046.00\n2 MNQ: pierdes $84 o ganas $156\nSin validar y sin mirar el gamma. Revísala tú: no se envió ninguna orden.');
  assert.match(v, /estop 26986/); assert.match(v, /84 dólares/); assert.match(v, /Revísala tú\.$/); assert.doesNotMatch(v, /🔎|\$|validar/); assert.doesNotMatch(textoVoz('Abre\n\nNiveles del MNQ:\nPDH 2.00'), /PDH/);
  let args, env; const lanzar = (e, a, o) => { args = a.join(' '); env = o.env; return { on: (n, f) => n === 'exit' && f(0) }; };
  assert.equal(await hablar('hola; Remove-Item x', { lanzar }), true); assert.doesNotMatch(args, /Remove-Item/); assert.match(env.NQA_VOZ, /hola/);
});
const serie = (n, f) => { let pv = 0, k = 0; return Array.from({ length: n }, (_, i) => { const c = f(i); pv += c; k++; return { t: T0 + i * 60000, h: c + 2, l: c - 2, c, v: 100, delta: c > (pv / k) ? 10 : -10, vwap: pv / k }; }); };
const NIV = [{ nombre: 'PDH', precio: 27100 }, { nombre: 'PDL', precio: 26900 }];
test('Régimen: rango, tendencia, volatilidad y falta de historia', () => {
  assert.equal(clasificar(serie(60, i => 27000 + (i % 6 < 3 ? 8 : -8)), NIV), 'RANGO');
  assert.equal(clasificar(serie(60, i => 27060 + i * 2), NIV), 'TENDENCIA ALCISTA'); assert.equal(clasificar(serie(60, i => 26940 - i * 2), NIV), 'TENDENCIA BAJISTA');
  assert.equal(clasificar(serie(60, i => i < 57 ? 27000 + (i % 2) : 27000 + (i - 56) * 30), NIV), 'NO OPERAR'); assert.equal(clasificar(serie(10, () => 27000), NIV), 'SIN CLASIFICAR');
});
test('Filtros: cada motivo descarta y una lectura completa pasa', () => {
  const a = { setup: 'Stop run y reclaim', dir: 1, nivel: 'PDL', precioNivel: 27000, precio: 27002, extremo: 26990, t: T0, regimen: 'RANGO' }, m = (x = {}, c = {}) => motivoDescarte({ ...a, ...x }, c);
  assert.equal(m(), null); assert.equal(m({}, { edad: 6000 }), 'dato atrasado'); assert.equal(m({}, { sinCorte: 60000 }), 'corte de datos reciente'); assert.equal(m({}, { eventos: null }), 'calendario sin cargar');
  assert.equal(m({}, { eventos: [{ d: new Date(T0 + 60000).toISOString(), t: 'IPC' }] }), 'noticia cerca'); assert.equal(m({ parcial: true }), 'nivel parcial'); assert.match(m({ regimen: 'NO OPERAR' }), /volatilidad/);
  assert.match(m({ regimen: 'TENDENCIA ALCISTA' }), /régimen/); assert.equal(m({ setup: 'Ruptura y retesteo', regimen: 'TENDENCIA ALCISTA' }), null); assert.match(m({ setup: 'Ruptura y retesteo', regimen: 'TENDENCIA BAJISTA' }), /régimen/);
  assert.equal(m({ extremo: 26970 }), null, 'stop, ratio y riesgo son referencia, no bloquean');
  assert.match(textoEntrada({ ...a, extremo: 26970 }, {}, [{ nombre: 'POC', precio: 27020 }]), /Ojo: el extremo está a 32\.00[\s\S]*Ojo: Precio con más volumen \(POC\) 27020\.00 queda antes de 1\.5 veces tu riesgo/); assert.doesNotMatch(textoEntrada(a, {}, [{ nombre: 'POC', precio: 27040 }]), /Ojo/);
});
test('Dos pérdidas seguidas: por cuenta, en orden, y sin contar doble la misma operación en dos cuentas', () => {
  const o = (cuenta, cierre, neto) => ({ cuenta, cierre, neto });
  assert.equal(dosPerdidas([]), false); assert.equal(dosPerdidas([o('A', 1, -5), o('B', 1, -5)]), false, 'copiada en dos cuentas'); assert.equal(dosPerdidas([o('A', 3, -5), o('A', 1, -5), o('A', 2, 9)]), false, 'una ganadora en medio');
  assert.equal(dosPerdidas([o('A', 2, -5), o('A', 1, -5)]), true); assert.equal(dosPerdidas([o('A', 1, -5), o('A', 2, -5), o('A', 3, 50)]), true, 'la pausa dura todo el día');
  assert.deepEqual(leerDiario({ items: [{ accountId: 'A', closeTime: '2026-12-28T15:00:00Z', pnL: -42 }] }), [{ cuenta: 'A', neto: -42, cierre: Date.parse('2026-12-28T15:00:00Z') }]); assert.equal(leerDiario({ items: [{ account: { id: 'B' }, CloseTime: '2026-12-28T15:00:00Z', pnl: { money: 7, ticks: 3 } }] })[0].neto, 7);
  assert.throws(() => leerDiario({ items: [{ accountId: 'A', resultado: 3 }] }), /otra forma/); assert.throws(() => leerDiario({}), /sin lista/);
});
