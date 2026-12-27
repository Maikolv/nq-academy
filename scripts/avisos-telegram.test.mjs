import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { crearDetector, enVentana, enviarTelegram, noticiaCerca, textoEntrada, textoNiveles, textoVoz, hablar } from '../bridge/avisos-telegram.mjs';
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
  assert.match(x, /SL 26986\.00 · TP 27046\.00/); assert.match(x, /2 MNQ: pierdes \$84 o ganas \$156/); assert.match(x, /stop queda corto/); assert.match(x, /no se envió ninguna orden/);
  assert.match(textoEntrada(a, { Riesgo: 30 }), /no cabe ni un contrato/);
});
test('Telegram: horario de Nueva York y Asia, festivos y noticia cercana', () => {
  const v = s => enVentana(Date.parse(s))?.nombre ?? null;
  assert.equal(v('2026-12-28T14:20:00Z'), 'Nueva York'); assert.equal(v('2026-12-27T22:55:00Z'), 'Asia'); assert.equal(enVentana(Date.parse('2026-12-27T22:55:20Z')).apertura, Date.parse('2026-12-27T23:00:00Z'));
  assert.equal(v('2026-12-26T15:00:00Z'), null, 'sábado'); assert.equal(v('2027-01-01T15:00:00Z'), null, 'festivo'); assert.equal(v('2026-12-28T22:00:00Z'), null, 'entre sesiones'); assert.equal(v('2027-03-15T13:20:00Z'), 'Nueva York', 'horario de verano');
  const e = [{ d: '2026-12-28T15:00:00Z', t: 'ISM' }]; assert.equal(noticiaCerca(e, Date.parse('2026-12-28T14:52:00Z')).t, 'ISM'); assert.equal(noticiaCerca(e, Date.parse('2026-12-28T14:40:00Z')), null); assert.equal(noticiaCerca(e, Date.parse('2026-12-28T15:06:00Z')), null);
});
test('Telegram: sin claves o sin red devuelve falso y nunca deja ver el token', async () => {
  const env = { FUTUROSLAB_TELEGRAM_TOKEN: 'secreto', FUTUROSLAB_TELEGRAM_CHAT: '1' }; let cuerpo;
  assert.equal(await enviarTelegram('x', { env: {} }), false); assert.equal(await enviarTelegram('x', { env, pedir: async () => { throw Error('secreto'); } }), false);
  assert.equal(await enviarTelegram('hola', { env, pedir: async (u, o) => { cuerpo = JSON.parse(o.body); return { ok: true }; } }), true); assert.deepEqual(cuerpo, { chat_id: '1', text: 'hola' });
  const c = fs.readFileSync(new URL('../bridge/avisos-telegram.mjs', import.meta.url), 'utf8'); assert.doesNotMatch(c, /PlaceOrder|OpenOrder|orders_|trading_|\d{8,}:[\w-]{30,}/); assert.doesNotMatch(c, /console\.\w+\([^)]*(token|chat)/);
});
test('Telegram: la apertura lista los niveles de mayor a menor y marca los parciales', () => {
  assert.equal(textoNiveles([]), ''); assert.equal(textoNiveles([{ nombre: 'PDL', precio: 1 }, { nombre: 'R3', precio: 9 }, { nombre: 'PDH', precio: 2, parcial: true }]), '\n\nNiveles del MNQ:\nPDH 2.00 (parcial)\nPDL 1.00');
});
test('Voz: lee lo esencial sin símbolos ni niveles y no mete el texto en la orden', async () => {
  const v = textoVoz('🔎 POSIBLE LARGO · MNQ · 08:34\nPrecio 27006.00 · SL 26986.00 · TP 27046.00\n2 MNQ: pierdes $84 o ganas $156\nSin validar y sin mirar el gamma. Revísala tú: no se envió ninguna orden.');
  assert.match(v, /estop 26986/); assert.match(v, /84 dólares/); assert.match(v, /Revísala tú\.$/); assert.doesNotMatch(v, /🔎|\$|validar/); assert.doesNotMatch(textoVoz('Abre\n\nNiveles del MNQ:\nPDH 2.00'), /PDH/);
  let args, env; const lanzar = (e, a, o) => { args = a.join(' '); env = o.env; return { on: (n, f) => n === 'exit' && f(0) }; };
  assert.equal(await hablar('hola; Remove-Item x', { lanzar }), true); assert.doesNotMatch(args, /Remove-Item/); assert.match(env.NQA_VOZ, /hola/);
});
