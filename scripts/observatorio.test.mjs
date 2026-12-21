// Pruebas del observatorio: contrato v2, reloj, calidad, fórmulas y catálogo. Uso: node --test scripts/observatorio.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

const src = fs.readFileSync(new URL('../src/motor.js', import.meta.url), 'utf8');
const M = vm.runInNewContext(src + '\n({obsSymbol,obsFrontMonth,obsExpiry,obsSession,obsV2,obsSequence,obsAvailable,obsLatency,obsStale,obsBook,obsTrades,obsVwapTrades,obsVwapBars,obsProfile,obsRealizedVol,obsRisk,obsDeltaFlow,obsPivots,obsDeltaRotation,obsCotHL,obsFootprintMixed,obsVal,obsDemo,OBS_STATES,OBS_SPECS})', { Intl, Date, Math });
const J = x => JSON.parse(JSON.stringify(x));
const now = Date.UTC(2026, 11, 15, 15);

test('símbolos: vencimiento, continuo y raíces NQ/MNQ separadas', () => {
  assert.deepEqual(J(M.obsSymbol('NQH7', now)), { root: 'NQ', contractMonth: '2027-03', continuous: false, reason: null });
  assert.equal(M.obsSymbol('MNQH27', now).root, 'MNQ');
  assert.equal(M.obsSymbol('MNQZ2026', now).contractMonth, '2026-12');
  assert.equal(M.obsSymbol('NQ.v.0', now).continuous, true);
  assert.equal(M.obsSymbol('NQ', now).reason, 'SIN_VENCIMIENTO');
  assert.equal(M.obsSymbol('BTC', now).root, null);
});

test('roll: tercer viernes y paso al siguiente 8 días antes', () => {
  assert.equal(new Date(M.obsExpiry(2026, 12)).toISOString().slice(0, 10), '2026-12-18');
  assert.equal(M.obsFrontMonth(Date.UTC(2026, 11, 9, 12)), '2026-12');
  assert.equal(M.obsFrontMonth(Date.UTC(2026, 11, 10, 12)), '2027-03');
  assert.equal(M.obsFrontMonth(now), '2027-03');
});

test('horarios: RTH, ETH, pausa diaria, fin de semana y festivo', () => {
  assert.equal(M.obsSession(Date.UTC(2026, 11, 15, 15)), 'RTH');      // 10:00 NY
  assert.equal(M.obsSession(Date.UTC(2026, 11, 15, 12)), 'ETH');      // 7:00 NY
  assert.equal(M.obsSession(Date.UTC(2026, 11, 15, 22, 30)), 'PAUSA'); // 17:30 NY
  assert.equal(M.obsSession(Date.UTC(2026, 11, 19, 15)), 'CERRADO');   // sábado
  assert.equal(M.obsSession(Date.UTC(2026, 11, 25, 15), { '2026-12-25': { closed: true } }), 'CERRADO');
});

test('contrato v2 desde v1: ticks enteros, nulls con motivo y nada inventado', () => {
  const { ev } = M.obsV2({ type: 'trade', symbol: 'MNQH7', price: 25500.25, size: 3, side: 'B' }, { now });
  assert.equal(ev.schemaVersion, 2); assert.equal(ev.canonicalSymbol, 'MNQ'); assert.equal(ev.pointValue, 2);
  assert.equal(ev.payload.priceTicks, 102001); assert.equal(ev.sourceTimestamp, null);
  assert.equal(ev.reasons.sourceTimestamp, 'SIN_TIMESTAMP_DE_FUENTE'); assert.equal(ev.reasons.sequence, 'SIN_SECUENCIA');
  assert.equal(M.obsV2({ type: 'trade', symbol: 'NQH7', price: 25500.1, size: 1, side: 'B' }).error, 'PRECIO_FUERA_DE_TICK');
  const n = M.obsV2({ type: 'trade', symbol: 'NQH7', price: 25500, size: 1 }, { now }).ev;
  assert.equal(n.payload.side, 'N'); assert.equal(n.reasons.side, 'LADO_NO_INFORMADO');
  const v2 = M.obsV2({ schemaVersion: 2, originalSymbol: 'NQH7', type: 'book', sequence: 5, sourceTimestamp: 1, receivedTimestamp: 2, payload: { bids: [[100, 3]], asks: [[101, 4]] } }, { now }).ev;
  assert.equal(v2.depth, 1); assert.equal(v2.sequence, 5); assert.deepEqual(J(v2.reasons), {});
});

test('secuencia: huecos, duplicados, desorden y reinicio con snapshot', () => {
  const r = M.obsSequence([{ sequence: 1 }, { sequence: 2 }, { sequence: 2 }, { sequence: 5 }, { sequence: 4 }, { sequence: 1, snapshotId: 's', isSnapshot: true }, { sequence: 2 }]);
  assert.deepEqual(J(r.gaps), [[3, 4]]); assert.equal(r.dups, 1); assert.equal(r.outOfOrder, 1); assert.equal(r.resets, 1); assert.equal(r.ok, false);
  assert.equal(M.obsSequence([{ sequence: 7 }, { sequence: 8 }]).ok, true);
});

test('reloj virtual: sin mirar al futuro y con hora de disponibilidad propia', () => {
  const evs = [{ id: 'a', sourceTimestamp: 1, receivedTimestamp: 5 }, { id: 'b', sourceTimestamp: 2, receivedTimestamp: 3 }, { id: 'cot', sourceTimestamp: 0, availableAt: 100 }];
  assert.deepEqual(M.obsAvailable(evs, 4).map(e => e.id), ['b']);
  assert.deepEqual(M.obsAvailable(evs, 99).map(e => e.id), ['b', 'a']);
  assert.equal(M.obsLatency(evs[0]), 4); assert.equal(M.obsLatency({ receivedTimestamp: 1 }), null);
  assert.equal(M.obsStale({ receivedTimestamp: 0 }, 10000, 5000), true);
  // Un pivote se conoce n barras después: QT02 no puede usarlo antes.
  const bars = [1, 2, 5, 2, 1, 0, 1].map((h, i) => ({ h, l: h - 1, delta: i + 1 }));
  const rot = M.obsDeltaRotation(bars, 2);
  assert.deepEqual(J(rot), [null, null, null, null, 3 + 4 + 5, 3 + 4 + 5 + 6, 3 + 4 + 5 + 6 + 7]);
});

test('libro: mid, spread, profundidad, imbalance con pesos y microprice', () => {
  const b = M.obsBook({ bids: [[100, 10], [99, 20]], asks: [[101, 30], [102, 40]] }, 2, [1, 0.5]);
  assert.equal(b.mid, 100.5); assert.equal(b.spread, 1); assert.equal(b.depthBid, 30); assert.equal(b.depthAsk, 70);
  assert.equal(b.imbalance, (20 - 50) / (20 + 50)); assert.equal(b.microprice, (101 * 10 + 100 * 30) / 40);
  assert.equal(M.obsBook({ bids: [[1, 1]], asks: [] }).mid, null);
  assert.equal(M.obsBook({ bids: [[101, 1]], asks: [[101, 1]] }).reason, 'LIBRO_CRUZADO');
});

test('operaciones: delta sin UNKNOWN, CVD con reinicio, footprint por tick y umbral NQ/MNQ', () => {
  const tr = [{ t: 1, priceTicks: 10, size: 5, side: 'B' }, { t: 2, priceTicks: 10, size: 2, side: 'A' }, { t: 3, priceTicks: 11, size: 4, side: 'N' }, { t: 4, priceTicks: 11, size: 25, side: 'B' }];
  const r = M.obsTrades(tr, { resetAt: [4], symbol: 'NQ' });
  assert.equal(r.delta, 28); assert.equal(r.unknown, 4); assert.equal(r.unknownPct, 4 / 36);
  assert.deepEqual(J(r.cvd), [[1, 5], [2, 3], [4, 25]]);
  assert.deepEqual(J(r.footprint), [[11, [0, 25]], [10, [2, 5]]]);
  assert.equal(r.large.length, 1); assert.equal(M.obsTrades(tr, { symbol: 'MNQ' }).large.length, 0);
});

test('VWAP de transacciones frente a VWAP de barras con precio típico', () => {
  assert.equal(M.obsVwapTrades([{ priceTicks: 10, size: 1 }, { priceTicks: 20, size: 3 }]), 17.5);
  assert.equal(M.obsVwapBars([{ h: 12, l: 9, c: 12, v: 2 }, { h: 1, l: 1, c: 1, v: 0 }]), 11);
  assert.equal(M.obsVwapTrades([]), null);
});

test('perfil: POC con desempate determinista y área de valor', () => {
  const p = M.obsProfile([[100, 5], [101, 10], [102, 10], [103, 1], [104, 1]]);
  assert.equal(p.poc, 102); assert.equal(p.vah, 102); assert.equal(p.val, 101); assert.ok(p.coverage >= 0.7);
  assert.equal(M.obsProfile([]), null);
});

test('volatilidad realizada y riesgo en ticks, puntos, dólares y R', () => {
  assert.equal(M.obsRealizedVol([100]), null);
  const u = Math.log(1.01), r = [u, -u, u], mu = u / 3, sd = Math.sqrt(r.reduce((s, x) => s + (x - mu) ** 2, 0) / 2);
  assert.ok(Math.abs(M.obsRealizedVol([100, 101, 100, 101], 2) - 2 * sd) < 1e-12);
  assert.deepEqual(J(M.obsRisk(40, 2, 'NQ', 200)), { ticks: 40, points: 10, usd: 400, r: 2 });
  assert.deepEqual(J(M.obsRisk(40, 2, 'MNQ', 200)), { ticks: 40, points: 10, usd: 40, r: 0.2 });
  assert.equal(M.obsRisk(40, 1, 'XX'), null);
});

test('QT01 y QT03', () => {
  assert.equal(M.obsDeltaFlow({ delta: -30, h: 101, l: 100.5 }), -15);
  assert.equal(M.obsDeltaFlow({ delta: 3, h: 1, l: 2 }), null);
  assert.deepEqual(J(M.obsCotHL([{ h: 5, l: 4, delta: 1 }, { h: 4, l: 3, delta: -2 }, { h: 6, l: 5, delta: 3 }])), [{ fromHigh: 0, fromLow: 0 }, { fromHigh: -2, fromLow: 0 }, { fromHigh: 0, fromLow: 3 }]);
});

test('procedencia por celda: real donde hay trades, estimado donde no', () => {
  const f = M.obsFootprintMixed([{ t: 0, h: 11, l: 10, c: 11, v: 4 }, { t: 60, h: 11, l: 10, c: 10, v: 4 }], { 0: [{ t: 0, priceTicks: 10, size: 3, side: 'A' }] });
  assert.deepEqual(f.map(c => c.estado), ['DERIVADO_DE_EVENTOS', 'ESTIMADO_DE_BARRAS']);
});

test('ficha del valor: DEMO siempre SIMULADO y null con motivo', () => {
  const def = { id: 'B01', nombre: 'Mid', estado: 'OBSERVADO', unidad: 'ticks' };
  assert.equal(M.obsVal(def, 5, { feedMode: 'DEMO' }).estado, 'SIMULADO');
  const n = M.obsVal(def, null, { motivo: 'FALTA_UN_LADO_DEL_LIBRO' });
  assert.equal(n.valor, null); assert.equal(n.estado, 'NO_DISPONIBLE'); assert.equal(n.motivo, 'FALTA_UN_LADO_DEL_LIBRO');
  assert.equal(M.obsVal(def, null, { bloqueado: true }).estado, 'BLOQUEADO_POR_DERECHOS');
});

test('demo determinista y con trades sin lado', () => {
  const a = M.obsDemo(), b = M.obsDemo();
  assert.deepEqual(J(a), J(b)); assert.equal(a.bars.length, 60); assert.equal(a.contractMonth, '2027-03');
  assert.ok(a.trades.some(x => x.side === 'N'));
});

test('catálogo: 328 identificadores individuales con estados válidos', () => {
  const cat = JSON.parse(fs.readFileSync(new URL('../data/catalogo.json', import.meta.url), 'utf8')), L = cat.indicadores;
  const counts = { Q: 30, P: 31, T: 30, B: 37, M: 28, A: 24, V: 22, O: 31, C: 24, F: 15, E: 22, R: 31, QT: 3 };
  assert.equal(L.length, 328); assert.equal(new Set(L.map(x => x.id)).size, 328);
  for (const [f, n] of Object.entries(counts)) {
    const ids = L.filter(x => x.familia === f).map(x => x.id);
    assert.equal(ids.length, n, f);
    for (let i = 1; i <= n; i++) assert.ok(ids.includes(f + String(i).padStart(2, '0')), f + i);
  }
  for (const x of L) { assert.ok(M.OBS_STATES.includes(x.estado), x.id); assert.ok(x.definicion && x.limite, x.id); }
  assert.ok(L.filter(x => x.familia === 'O').every(x => x.estado !== 'OBSERVADO'), 'sin cadena de opciones autorizada');
  assert.match(L.find(x => x.id === 'QT03').definicion + L.find(x => x.id === 'QT03').notas, /CFTC/);
});

test('Escáner de reglas: cuenta tus reglas, sin dato no cuenta como cumplida y el VWAP arranca a las 18:00', () => {
  const src = fs.readFileSync(new URL('../src/reglas.js', import.meta.url), 'utf8');
  const { regEval, regMedidas, regNorm } = vm.runInNewContext(src + '\n({regEval,regMedidas,regNorm})', {});
  const reglas = [{ id: 'a', lista: 'A', m: 'cvd', op: '>', v: 0 }, { id: 'b', lista: 'A', m: 'precio', op: '<', v: 100 }, { id: 'c', lista: 'A', m: 'libro', op: '>', v: 20 }, { id: 'x', m: 'nada', op: '>', v: 1 }, { id: 'y', m: 'cvd', op: '=', v: 1 }, { id: 'z', m: 'cvd', op: '>', v: '' }];
  assert.equal(regNorm(reglas).length, 3);
  const r = regEval(reglas, { cvd: 5, precio: 101, libro: NaN });
  assert.deepEqual(r.rows.map(x => x.ok), [true, false, null]);
  assert.deepEqual({ ...r.listas.A }, { si: 1, total: 3, sinDato: 1 });
  // dos velas antes de las 18:00 y dos después: el VWAP solo usa las dos últimas
  const bars = [[1070, 10, 10, 10, 10, 100], [1079, 10, 10, 10, 10, 100], [1080, 20, 20, 20, 20, 1], [1081, 30, 30, 30, 30, 1]];
  const m = regMedidas(bars, { cvd: -3, mDelta: 2 }, { imb: 0.25 });
  assert.equal(m.precio, 30); assert.equal(m.vwap, 5); assert.equal(m.cvd, -3); assert.equal(m.delta, 2); assert.equal(m.libro, 25);
  assert.ok(Number.isNaN(regMedidas([], null, null).cvd));
  const vols = Array.from({ length: 21 }, (_, i) => [600 + i, 1, 1, 1, 1, i < 20 ? 100 : 250]);
  assert.equal(regMedidas(vols, null, null).rvol, 2.5); assert.ok(Number.isNaN(regMedidas(vols.slice(1), null, null).rvol));
  assert.doesNotMatch(src, /\b(order|placeOrder|buy|sell|account)\b/i);
});

test('Extensión de Chrome: usa el mismo escáner, solo lee el puente local y el puente solo acepta su id', () => {
  const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.equal(rd('extension/reglas.js'), rd('src/reglas.js').replace(/\r\n/g, '\n'));
  const man = JSON.parse(rd('extension/manifest.json'));
  assert.deepEqual(man.permissions, ['sidePanel', 'storage','scripting']);assert.deepEqual(man.host_permissions,['http://127.0.0.1:8765/*','https://app.tradesea.ai/*']);assert.deepEqual(man.content_scripts.map(s=>s.matches),[['https://app.tradesea.ai/*']]);
  const id = [...crypto.createHash('sha256').update(Buffer.from(man.key, 'base64')).digest('hex').slice(0, 32)].map(h => String.fromCharCode(97 + parseInt(h, 16))).join('');
  assert.match(rd('bridge/puente.mjs'), new RegExp(`'chrome-extension://${id}'`));
  const panel = rd('extension/panel.js') + rd('extension/background.js');
  assert.deepEqual([...panel.matchAll(/(?:wss?|https?):\/\/[^"'\s`]*/g)].map(m => m[0]), ['ws://127.0.0.1:8765','https://app.tradesea.ai','http://127.0.0.1:8765/niveles-sesion']);
  assert.doesNotMatch(rd('extension/panel.js'), /fetch\(|XMLHttpRequest|order|account/i);assert.doesNotMatch(panel,/XMLHttpRequest|PlaceOrder|ModifyOrder|CancelOrder|saveChartToServer/i);assert.match(rd('extension/background.js'),/world:'MAIN'/);
  // Lo único que sale del equipo son tus reglas hacia tu perfil, con la misma dirección y clave publicable que usa la página.
  assert.equal(rd('extension/cobertura.js'), rd('src/cobertura.js').replace(/\r\n/g, '\n')); const base = rd('extension/sync-base.js');
  assert.ok(rd('src/sync.js').replace(/\r\n/g, '\n').includes(base.slice(base.indexOf('const SYNC_URL')))); assert.deepEqual([...base.matchAll(/(?:wss?|https?):\/\/[^"\s`]*/g)].map(m => new URL(m[0]).host), ['lndfsdcndjfyywchiztw.supabase.co']);
  assert.doesNotMatch(base + rd('extension/cobertura.js'), /service_role|sb_secret_|XMLHttpRequest|PlaceOrder|account/i); assert.match(rd('extension/panel.html'), /id="perfil" type="password"/);
});
