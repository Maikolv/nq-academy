import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

async function borrarTemporalVigilante(dir) {
 const destino=path.resolve(dir),temporal=fs.realpathSync(os.tmpdir());
 if(path.dirname(destino)!==path.resolve(os.tmpdir())||!/^nqa-vigilante-real-[\w-]+$/.test(path.basename(destino)))throw Error('Limpieza fuera del temporal propio del vigilante');
 if(fs.existsSync(destino)){const stat=fs.lstatSync(destino);if(stat.isSymbolicLink()||!stat.isDirectory()||path.dirname(fs.realpathSync(destino))!==temporal)throw Error('Temporal del vigilante redirigido');}
 await fs.promises.rm(destino,{recursive:true,force:true,maxRetries:30,retryDelay:50});
}

test('Rithmic: sin configuración falla sin emitir eventos ni intentar conectar', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../bridge/rithmic.mjs', import.meta.url))], {
    encoding: 'utf8', env: { ...process.env, RITHMIC_USER: '', RITHMIC_PASSWORD: '', RITHMIC_SYSTEM: '', RITHMIC_GATEWAY: '' },
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /faltan variables de entorno/);
  assert.match(result.stderr, /permiso escrito de Tradeify/);
});

test('NinjaTrader: importa el inicio UTC de la vela Minute Last y rechaza filas inválidas', async () => {
  const { ninjaBar } = await import('../bridge/ninjatrader.mjs');
  assert.deepEqual(ninjaBar('20261130 143100;100.25;101;100;100.75;17', 'ES'), {
    type: 'bar', symbol: 'ES', t: Date.parse('2026-11-30T14:30:00Z'), o: 100.25, h: 101, l: 100, c: 100.75, v: 17,
  });
  for (const line of ['20260230 143100;100;101;99;100;1', '20261130 143100;100;101;99;103;1',
    '20261130 143130;100;101;99;100;1', '20261130 143100;100;1,01;99;100;1']) {
    assert.equal(ninjaBar(line, 'NQ'), null);
  }
  assert.equal(ninjaBar('20261130 143100;100;101;99;100;1', 'CL'), null);
});

test('Telegram: recibe el reenvío real de control anonimizado y lo descarta sin publicar su origen', async t => {
  // Texto de la prueba de conexión reenviada desde Telegram Web. Fechas e identificadores sustituidos.
  const forwarded = {
    update_id: 10,
    message: {
      chat: { id: 42 },
      date: 1796043600,
      forward_origin: { type: 'user', date: 1796040000, sender_user: { id: 7 } },
      text: 'Configuración de recepción de NQ Academy. Prueba de conexión, sin datos de mercado.',
    },
  };
  const f = fixture(t, url => json({ ok: true, result: url.endsWith('/getWebhookInfo') ? { url: '' } : [forwarded] }));
  await f.telegram();
  const output = f.get('alerts.json');
  assert.equal(output.lastPoll.discardedFormat, 1);
  assert.equal(output.lastPoll.discardedUnauthorized, 0);
  assert.deepEqual(output.alerts, []);
  assert.equal(output.nextUpdateId, 11);
  assert.doesNotMatch(f.raw('alerts.json') + f.logs.join(), /Prueba de conexión|forward_origin|sender_user/);
});
import { createUpdater, parseAlert, previousWeekLevels } from './update.mjs';

test('Biblioteca: reintenta apuntes solo a petición y no duplica una solicitud en curso', async () => {
  const s = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  const code = s.slice(s.indexOf('let academyLoadState'), s.indexOf('function biblioteca'));
  let calls = 0;
  const notes = [{ id: 'clase' }];
  const a = vm.runInNewContext(code + '\n({run:loadAcademyNotes, state:()=>academyLoadState, notes:()=>ACADEMY_NOTES})', {
    ACADEMY_NOTES: [], fetch: async () => ++calls < 3 ? { ok: false } : { ok: true, json: async () => notes },
  });
  const first = a.run();
  assert.equal(await a.run(true), false);
  await first;
  assert.equal(a.state(), 'error');
  assert.equal(await a.run(), false);
  await a.run(true);
  assert.equal(a.state(), 'error');
  assert.equal(await a.run(), false);
  await a.run(true);
  assert.equal(a.state(), 'ready');
  assert.equal(a.notes(), notes);
  assert.equal(await a.run(true), false);
  assert.equal(calls, 3);
});

test('Práctica: editar condiciones preserva sus operaciones y escapa los nombres', () => {
  const s = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const names = '{simConditionList,simEditCondition,simByCond,simConditionsHtml,simConditionsEditor}';
  const c = vm.runInNewContext(s.slice(s.indexOf('const SIM_CONDS ='), s.indexOf('// Intervalo de Wilson')) + '\n(' + names + ')', {
    esc: x => x.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
  });
  const initial = c.simConditionList(null), trades = [{ r: 2, cond: ['vwap'] }, { r: -1, cond: [] }];
  const original = c.simByCond(trades, initial)[0];
  const renamed = c.simEditCondition(initial, 'rename', 'vwap', '<b>"Personal"</b>');
  const changed = c.simByCond(trades, renamed)[0];
  assert.deepEqual(changed.on, original.on);
  assert.deepEqual(changed.off, original.off);
  assert.equal(changed.k, original.k);
  assert.match(c.simConditionsHtml(renamed), /&lt;b>&quot;Personal&quot;/);
  assert.match(c.simConditionsEditor(renamed), /&lt;b>&quot;Personal&quot;/);
  const retired = c.simEditCondition(renamed, 'retire', 'vwap');
  assert.equal(c.simByCond(trades, retired)[0].label, '<b>"Personal"</b> (retirada)');
  assert.ok(!c.simConditionsHtml(retired).includes('data-cond="vwap"'));
  assert.ok(!c.simByCond([], retired).some(g => g.k === 'vwap'));
  assert.equal(c.simEditCondition(retired, 'add', 'vwap', 'Otro'), null);
  assert.equal(c.simEditCondition(retired, 'add', 'nuevo', 'x'.repeat(61)), null);
  const ten = Array.from({ length: 10 }, (_, i) => ['cond-' + i, 'Condición ' + i]);
  assert.equal(c.simEditCondition(ten, 'add', 'nuevo', 'Otra'), null);
  assert.equal(c.simConditionList([...ten, ['último', 'Otra']]).length, 10);
  assert.equal(c.simEditCondition(retired, 'add', 'nuevo', 'Otra').at(-1)[0], 'nuevo');
});

const instant = new Date('2026-11-30T15:00:00Z');
const env = { YOUTUBE_API_KEY: 'test-youtube-token', TELEGRAM_BOT_TOKEN: 'test-telegram-token', TELEGRAM_ALLOWED_CHAT_IDS: '42,-100123' };
const json = body => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
function fixture(t, fetchImpl, overrides = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-updater-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const logs = [], calls = [];
  const updater = createUpdater({ dataDir, env, now: () => instant, log: s => logs.push(s),
    fetchImpl: async (url, opts) => { calls.push({ url: String(url), opts }); return fetchImpl(String(url), opts); }, ...overrides });
  return { ...updater, logs, calls, dataDir,
    put: (f, x) => fs.writeFileSync(path.join(dataDir, f), JSON.stringify(x)),
    raw: f => fs.readFileSync(path.join(dataDir, f), 'utf8'),
    get: f => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')) };
}
const vid = (id, state = 'none', extra = {}) => ({ id, snippet: { channelId: 'channel', title: 'NQ & test', publishedAt: '2026-11-29T12:00:00Z', liveBroadcastContent: state }, ...extra });
const channel = { items: [{ id: 'channel', contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }] };

test('alertas: formato explícito bilingüe, UTC y campos ambiguos rechazados', () => {
  assert.deepEqual(parseAlert('NQ price=26,977.25 side=bid volume=120', 1796043600), { symbol: 'NQ', price: 26977.25, side: 'bid', volume: 120, time: new Date(1796043600000).toISOString() });
  assert.equal(parseAlert('NQ precio:26977.25 lado:ask volumen:40 hora:2026-11-30T09:31:00-05:00', 1).time, '2026-11-30T14:31:00.000Z');
  for (const text of ['es price=20 side=bid volume=2', 'QQQ price=20 side=bid volume=2', 'NQ price=26.977,25 side=bid volume=2', 'NQ price=2 side=long volume=1', 'NQ price=2 side=ask volume=-1', 'NQ price=2 side=ask volume=1 time=09:30', 'NQ price=2 volume=1']) assert.equal(parseAlert(text, 1), null);
});

test('sin credenciales o sin chats autorizados: no llama las APIs privadas ni toca archivos', async t => {
  const f = fixture(t, () => { throw Error('No debería llamar'); }, { env: {} });
  f.put('streams.json', { videos: [] }); f.put('alerts.json', { alerts: [] });
  const before = f.raw('alerts.json');
  await f.youtube(); await f.telegram();
  assert.equal(f.calls.length, 0); assert.equal(f.raw('alerts.json'), before);
  const restricted = fixture(t, () => { throw Error('No debería llamar'); }, { env: { TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN } });
  await restricted.telegram(); assert.equal(restricted.calls.length, 0);
});

test('YouTube: descubre live/upcoming fuera de uploads; estados, eliminados y acceso desconocido', async t => {
  const f = fixture(t, url => {
    const u = new URL(url), resource = u.pathname.split('/').at(-1);
    assert.equal(u.searchParams.get('key'), env.YOUTUBE_API_KEY);
    if (resource === 'channels') { assert.equal(u.searchParams.get('forHandle'), '@ForexTrading-2023'); return json(channel); }
    if (resource === 'playlistItems') return json({ items: [{ contentDetails: { videoId: 'upload00001' } }] });
    if (resource === 'search') return json({ items: [{ id: { videoId: u.searchParams.get('eventType') === 'live' ? 'live0000001' : 'future00001' } }] });
    return json({ items: [vid('upload00001'), vid('live0000001', 'live', { liveStreamingDetails: { actualStartTime: '2026-11-20T12:00:00Z' } }), vid('future00001', 'upcoming'), vid('ended000001', 'none', { liveStreamingDetails: { actualEndTime: '2026-11-29T14:00:00Z' } })] });
  });
  f.put('streams.json', { videos: [{ id: 'deleted0001' }, { id: 'ended000001' }] });
  const feed = await f.youtube(), out = f.get('streams.json');
  assert.equal(out.videos.length, 3); assert.equal(out.videos[0].live, true);
  assert.equal(out.videos[1].status, 'upcoming'); assert.equal(out.videos[2].status, 'completed');
  assert.equal(out.videos[0].members, null); assert.equal(feed.length, 4);
  assert.equal(f.calls.filter(c => c.url.includes('/search?')).length, 2);
  assert.ok(!f.raw('streams.json').includes(env.YOUTUBE_API_KEY));
  const count = f.calls.length; await f.youtube(); assert.equal(f.calls.length, count, 'respeta caché de 25 minutos');
});

test('YouTube: HTTP, cuota HTTP 200 y paginación incompleta conservan snapshot byte a byte', async t => {
  for (const mode of ['http', 'quota', 'pagination', 'invalid-json']) {
    const f = fixture(t, url => {
      if (url.includes('/channels?')) return json(channel);
      if (url.includes('/playlistItems?')) return json({ items: [] });
      if (mode === 'http') return new Response('secret', { status: 429 });
      if (mode === 'quota') return json({ error: { message: env.YOUTUBE_API_KEY } });
      if (mode === 'invalid-json') return new Response('<html>no</html>');
      return json({ items: [], nextPageToken: 'next' });
    });
    f.put('streams.json', { date: 'old', videos: [] }); const before = f.raw('streams.json');
    assert.equal(await f.youtube(), null); assert.equal(f.raw('streams.json'), before);
    assert.ok(!f.logs.join().includes(env.YOUTUBE_API_KEY));
  }
});

test('YouTube: videos.list se divide en lotes de 50', async t => {
  const ids = Array.from({ length: 51 }, (_, i) => `id${String(i).padStart(9, '0')}`);
  const f = fixture(t, url => {
    const u = new URL(url);
    if (url.includes('/channels?')) return json(channel);
    if (url.includes('/playlistItems?')) return json({ items: ids.slice(0, 50).map(videoId => ({ contentDetails: { videoId } })) });
    if (url.includes('/search?')) return json({ items: [{ id: { videoId: ids[50] } }] });
    const batch = u.searchParams.get('id').split(','); assert.ok(batch.length <= 50);
    return json({ items: batch.map(id => vid(id)) });
  });
  assert.equal((await f.youtube()).length, 51);
  assert.equal(f.calls.filter(c => c.url.includes('/videos?')).length, 2);
});

test('RSS: fallos preservan feed; éxito de API reemplaza solo videos Forex', async t => {
  const f = fixture(t, () => new Response('limit', { status: 429 }));
  f.put('feed.json', { videos: [{ id: 'oldforex001', src: 'Forex Trading', d: '2026-11-29' }, { id: 'other000001', src: 'Other', d: '2026-11-28' }] });
  const before = f.raw('feed.json'); await f.feeds(null); assert.equal(f.raw('feed.json'), before);
  await f.feeds([{ id: 'newforex001', src: 'Forex Trading', d: '2026-11-30', t: 'New' }]);
  assert.deepEqual(f.get('feed.json').videos.map(v => v.id), ['newforex001', 'other000001']);
  assert.ok(f.calls.every(c => !c.url.includes('/streams') && !c.url.includes('channel_id=')));
});

test('Telegram: allowlist, normalización, cursor confirmado solo en la ejecución siguiente, deduplicación', async t => {
  const updates = [
    { update_id: 10, message: { chat: { id: 42 }, date: 1796043600, text: 'NQ price=26977.25 side=bid volume=120', from: { first_name: 'PRIVATE' } } },
    { update_id: 11, message: { chat: { id: 99 }, date: 1796043600, text: 'NQ price=123 side=ask volume=1' } },
    { update_id: 12, channel_post: { chat: { id: -100123 }, date: 1796043601, caption: 'NQ price=26978 side=ask volume=45' } },
    { update_id: 13, message: { chat: { id: 42 }, date: 1796043602, text: 'PRIVATE unrelated' } },
  ];
  const f = fixture(t, url => json({ ok: true, result: url.endsWith('/getWebhookInfo') ? { url: '' } : updates }));
  await f.telegram(); const out = f.get('alerts.json');
  assert.equal(out.alerts.length, 2); assert.equal(out.nextUpdateId, 14);
  assert.deepEqual(out.lastPoll, { accepted: 2, discardedFormat: 1, discardedUnauthorized: 1, ignoredUpdates: 0 });
  assert.match(f.logs.join(), /2 alertas válidas; 1 mensajes descartados por formato; 1 por chat no autorizado/);
  for (const forbidden of ['PRIVATE', '42', '-100123', env.TELEGRAM_BOT_TOKEN]) assert.ok(!f.logs.join().includes(forbidden));
  assert.equal(f.calls.filter(c => c.url.endsWith('/getUpdates')).length, 1);
  assert.equal(JSON.parse(f.calls[1].opts.body).offset, undefined);
  for (const forbidden of ['PRIVATE', 'chat', env.TELEGRAM_BOT_TOKEN]) assert.ok(!f.raw('alerts.json').includes(forbidden));
  await f.telegram(); assert.equal(JSON.parse(f.calls[3].opts.body).offset, 14);
  assert.equal(f.get('alerts.json').alerts.length, 2);
});

test('Telegram: webhook activo se respeta y no se consume la cola', async t => {
  const f = fixture(t, () => json({ ok: true, result: { url: 'https://existing.example/hook' } }));
  f.put('alerts.json', { alerts: [], nextUpdateId: 3 }); const before = f.raw('alerts.json');
  await f.telegram(); assert.equal(f.calls.length, 1); assert.equal(f.raw('alerts.json'), before);
});

test('Telegram: más de una semana sin updates omite cursor para aceptar IDs reiniciados', async t => {
  const f = fixture(t, url => json({ ok: true, result: url.endsWith('/getWebhookInfo') ? { url: '' } : [] }));
  f.put('alerts.json', { alerts: [], nextUpdateId: 999999, offsetUpdatedAt: '2026-11-01T00:00:00Z' });
  await f.telegram(); assert.equal(JSON.parse(f.calls[1].opts.body).offset, undefined);
});

test('Telegram: timeout, HTTP 200 ok:false y JSON inválido conservan datos y ocultan tokens', async t => {
  for (const mode of ['timeout', 'api', 'json']) {
    const f = fixture(t, url => {
      if (url.endsWith('/getWebhookInfo')) return json({ ok: true, result: { url: '' } });
      if (mode === 'timeout') throw new Error(`timeout ${env.TELEGRAM_BOT_TOKEN}`);
      return mode === 'api' ? json({ ok: false, description: env.TELEGRAM_BOT_TOKEN }) : new Response('invalid');
    });
    f.put('alerts.json', { alerts: [], nextUpdateId: 50, offsetUpdatedAt: instant.toISOString() });
    const before = f.raw('alerts.json'); await f.telegram();
    assert.equal(f.raw('alerts.json'), before); assert.ok(!f.logs.join().includes(env.TELEGRAM_BOT_TOKEN));
  }
});

const rss = (title = 'Policy &amp; rates') => `<rss><channel><item><title><![CDATA[${title}]]></title><link>https://www.federalreserve.gov/newsevents/pressreleases/test.htm</link><pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
test('Noticias: deduplica RSS oficiales, atribuye, limita llamadas con caché horaria', async t => {
  const f = fixture(t, () => new Response(rss()));
  await f.news(); assert.equal(f.get('news.json').articles.length, 1);
  assert.equal(f.get('news.json').articles[0].title, 'Policy & rates');
  assert.equal(f.calls.length, 2); await f.news(); assert.equal(f.calls.length, 2);
  assert.ok(f.calls.every(c => c.url.startsWith('https://www.federalreserve.gov/')));
});

test('Noticias: un fallo parcial o HTML no reemplaza la última descarga completa', async t => {
  for (const status of [200, 503]) {
    let n = 0;
    const f = fixture(t, () => ++n === 1 ? new Response(rss()) : new Response('<html>error</html>', { status }));
    f.put('news.json', { updatedAt: null, articles: [{ title: 'old' }] }); const before = f.raw('news.json');
    await f.news(); assert.equal(f.raw('news.json'), before);
  }
});

test('Mercado: excluye vela en curso y alinea fechas NQ/QQQ', async t => {
  const f = fixture(t, url => {
    const isNq = url.includes('NQ%3DF'), days = isNq ? 30 : 29, base = isNq ? 26000 : 650;
    const timestamp = Array.from({ length: days }, (_, i) => Date.parse(`2026-11-${String(i + 1).padStart(2, '0')}T14:30:00Z`) / 1000);
    const a = Array.from({ length: days }, (_, i) => base + i);
    return json({ chart: { result: [{ timestamp, indicators: { quote: [{ open: a, high: a.map(x => x + 10), low: a.map(x => x - 10), close: a }] } }] } });
  });
  await f.market(); const out = f.get('market.json');
  assert.equal(out.date, '2026-11-29'); assert.equal(out.last, 26028); assert.equal(out.qqq, 678);
  assert.equal(out.realtime, false); assert.equal(out.atr14, 20);
  assert.equal(out.updatedAt, instant.toISOString());
  assert.deepEqual(out.previousWeek, { referenceDate: '2026-11-30', start: '2026-11-23', end: '2026-11-29', datesUsed: ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'], high: 26038, low: 26012 });
});

test('Mercado y calendario: fallos/estructura inválida preservan archivos; calendario vacío válido', async t => {
  const f = fixture(t, () => json({ error: 'not data' }));
  for (const name of ['market.json', 'calendar.json']) f.put(name, { old: true });
  await f.market(); await f.calendar(); assert.deepEqual(f.get('market.json'), { old: true }); assert.deepEqual(f.get('calendar.json'), { old: true });
  const empty = fixture(t, () => json([])); await empty.calendar(); assert.deepEqual(empty.get('calendar.json').events, []);
});

test('Presentación: vacío real no reactiva semillas; dato viejo no afirma EN VIVO; acceso desconocido', () => {
  const source = fs.readFileSync(new URL('../src/ui2.js', import.meta.url), 'utf8');
  const code = source.slice(source.indexOf('function streamsHtml()'), source.indexOf('\nfunction directo()'));
  const render = LIVE => vm.runInNewContext(code + '\nstreamsHtml()', { LIVE, STREAM_SEEDS: [['seed0000001', 'NQ seed']], esc: s => String(s), yt: s => `https://www.youtube.com/watch?v=${s}` });
  assert.ok(!render({ videos: [], updatedAt: new Date().toISOString() }).includes('seed0000001'));
  assert.ok(!render({ videos: [{ id: 'live0000001', t: 'NQ live', live: true }], updatedAt: '2020-01-01T00:00:00Z' }).includes('EN VIVO'));
  const html = render({ videos: [{ id: 'future00001', t: 'NQ next', upcoming: true, members: null }], updatedAt: new Date().toISOString() });
  assert.ok(html.includes('programado')); assert.ok(html.includes('consultar en YouTube')); assert.ok(!html.includes('abierto'));
});

test('Gamma: el panel no reutiliza niveles antiguos sin fuente autorizada', () => {
  const source = fs.readFileSync(new URL('../src/ui2.js', import.meta.url), 'utf8');
  const code = source.slice(source.indexOf('function gexHtml()'), source.indexOf('\nfunction directo()'));
  const html = vm.runInNewContext(code + '\ngexHtml()', { GAMMA: { net: 99, nq: { zero: 27035 } } });
  assert.ok(html.includes('datos autorizados'));
  assert.ok(!html.includes('27035'));
});

test('Telegram: una consulta vacía actualiza su fecha sin perder alertas ni mover el cursor', async t => {
  const f = fixture(t, url => json({ ok: true, result: url.endsWith('/getWebhookInfo') ? { url: '' } : [] }));
  const alerts = [{ id: 3, price: 26000, side: 'bid', volume: 1, time: '2026-11-29T15:00:00Z' }];
  f.put('alerts.json', { updatedAt: '2026-11-29T15:00:00Z', alerts, nextUpdateId: 4, offsetUpdatedAt: '2026-11-29T15:00:00Z' });
  await f.telegram(); const out = f.get('alerts.json');
  assert.equal(out.updatedAt, instant.toISOString()); assert.deepEqual(out.alerts, alerts);
  assert.equal(out.nextUpdateId, 4); assert.equal(out.offsetUpdatedAt, '2026-11-29T15:00:00Z');
  assert.deepEqual(out.lastPoll, { accepted: 0, discardedFormat: 0, discardedUnauthorized: 0, ignoredUpdates: 0 });
});

test('Telegram: descarta por una sola razón y cuenta updates sin mensaje sin revelar contenido', async t => {
  const result = [
    { update_id: 1, message: { chat: { id: 987654 }, date: 1, text: 'PRIVATE MALFORMED' } },
    { update_id: 2, message: { chat: { id: 42 }, date: 1, text: '/start PRIVATE' } },
    { update_id: 3, callback_query: { data: 'PRIVATE' } },
  ];
  const f = fixture(t, url => json({ ok: true, result: url.endsWith('/getWebhookInfo') ? { url: '' } : result }));
  await f.telegram(); const out = f.get('alerts.json');
  assert.deepEqual(out.lastPoll, { accepted: 0, discardedFormat: 1, discardedUnauthorized: 1, ignoredUpdates: 1 });
  assert.equal(out.alerts.length, 0); assert.equal(out.nextUpdateId, 4);
  for (const text of ['PRIVATE', '987654', '/start', '42', env.TELEGRAM_BOT_TOKEN]) assert.ok(!f.logs.join().includes(text));
});

test('Semana anterior: lunes de consulta, festivo, cambio de año y ausencia real de datos', () => {
  const bars = [
    { d: '2026-11-20', h: 99999, l: 1 },
    { d: '2026-11-23', h: 26020, l: 26000 },
    { d: '2026-11-24', h: 26050, l: 26010 },
    { d: '2026-11-25', h: 26040, l: 26020 },
    { d: '2026-11-27', h: 26030, l: 25990 },
    { d: '2026-11-30', h: 99999, l: 1 },
  ];
  const out = previousWeekLevels(bars, '2026-11-30');
  assert.deepEqual(out.datesUsed, ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-27']);
  assert.equal(out.high, 26050); assert.equal(out.low, 25990);
  assert.deepEqual(previousWeekLevels([{ d: '2026-12-31', h: 27000, l: 26000 }], '2027-01-04'), {
    referenceDate: '2027-01-04', start: '2026-12-28', end: '2027-01-03', datesUsed: ['2026-12-31'], high: 27000, low: 26000,
  });
  assert.deepEqual(previousWeekLevels([], '2026-11-30').datesUsed, []);
  assert.equal(previousWeekLevels([], '2026-11-30').high, null);
  assert.equal(previousWeekLevels([], '2026-11-30').low, null);
});

test('Mercado: la semana de NQ conserva la sesión festiva aunque QQQ no tenga esa fecha', async t => {
  const dates = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, i + 1)))
    .filter(d => d.getUTCDay() > 0 && d.getUTCDay() < 6).map(d => d.toISOString().slice(0, 10));
  const f = fixture(t, url => {
    const nq = url.includes('NQ%3DF'), days = dates.filter(d => d !== '2026-11-30' && (nq || d !== '2026-11-26'));
    return json({ chart: { result: [{ timestamp: days.map(d => Date.parse(d + 'T14:30:00Z') / 1000), indicators: { quote: [{
      open: days.map(() => nq ? 26000 : 650), close: days.map(() => nq ? 26000 : 650),
      high: days.map(d => nq ? (d === '2026-11-26' ? 27000 : 26020) : 660),
      low: days.map(d => nq ? (d === '2026-11-26' ? 25000 : 25980) : 640),
    }] } }] } });
  });
  await f.market(); const out = f.get('market.json');
  assert.equal(out.date, '2026-11-27'); assert.equal(out.previousWeek.high, 27000); assert.equal(out.previousWeek.low, 25000);
  assert.deepEqual(out.previousWeek.datesUsed, ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']);
  assert.equal(f.calls.length, 3, 'dos descargas diarias y una de velas de un minuto para fijar el cierre');
});

const holidays = JSON.parse(fs.readFileSync(new URL('../data/holidays.json', import.meta.url)));
function panelFunctions(extra = {}) {
  const source = fs.readFileSync(new URL('../src/panel.js', import.meta.url), 'utf8');
  return vm.runInNewContext(source + '\n({sessionInfo,sourceFreshness,pLevels,pAlerts,pGamma,pChart,pWhen})', {
    HOLIDAYS: holidays, REPLAY: {}, esc: s => String(s), m2: x => Number(x).toFixed(2), store: { get: () => ({}) }, ...extra,
  });
}

test('Sesión CME: horarios normales, pausa, fin de semana y conversión de horario de verano', () => {
  const { sessionInfo } = panelFunctions();
  const at = s => sessionInfo(new Date(s));
  assert.equal(at('2026-12-01T15:00:00Z').rth, true);
  assert.equal(at('2026-12-01T15:00:00Z').mins, 360);
  assert.match(at('2026-12-01T22:30:00Z').state, /Pausa diaria/);
  assert.equal(at('2026-12-01T22:30:00Z').mins, 30);
  assert.match(at('2026-12-05T15:00:00Z').state, /fin de semana/);
  assert.match(at('2026-12-06T23:00:00Z').state, /Globex/);
  assert.equal(at('2026-10-01T13:29:59Z').rth, false);
  assert.equal(at('2026-10-01T13:30:00Z').rth, true);
  assert.equal(at('2026-10-31T22:00:00Z').mins, 1500, 'reapertura del domingo después del cambio DST: 25 horas');
});

test('Sesión CME: Labor Day, Thanksgiving y viernes posterior, incluidos límites exactos de reapertura', () => {
  const { sessionInfo } = panelFunctions(); const at = s => sessionInfo(new Date(s));
  assert.match(at('2026-09-07T16:59:59Z').state, /cierre anticipado 13:00 NY/);
  assert.match(at('2026-09-07T17:00:00Z').state, /Cierre anticipado/);
  assert.equal(at('2026-09-07T17:00:00Z').rth, false);
  assert.match(at('2026-09-07T22:00:00Z').state, /Globex/);
  assert.match(at('2026-11-26T18:00:00Z').state, /Cierre anticipado/);
  assert.match(at('2026-11-26T23:00:00Z').state, /Globex/);
  assert.match(at('2026-11-27T18:14:59Z').state, /cierre anticipado 13:15 NY/);
  assert.match(at('2026-11-27T18:15:00Z').state, /Cierre anticipado/);
  assert.match(at('2026-11-29T22:59:59Z').state, /Cerrado por festivo/);
  assert.match(at('2026-11-29T23:00:00Z').state, /Globex/);
});

test('Sesión CME: Navidad 2026 y Año Nuevo 2027; fuera del calendario no afirma un horario verificado', () => {
  const { sessionInfo } = panelFunctions(); const at = s => sessionInfo(new Date(s));
  assert.match(at('2026-12-24T18:15:00Z').state, /Cierre anticipado/);
  assert.match(at('2026-12-25T15:00:00Z').state, /Cerrado por festivo/);
  assert.match(at('2026-12-27T23:00:00Z').state, /Globex/);
  assert.match(at('2026-12-31T23:30:00Z').state, /Cerrado por festivo/);
  assert.match(at('2027-01-01T15:00:00Z').state, /Cerrado por festivo/);
  assert.match(at('2027-01-03T23:00:00Z').state, /Globex/);
  assert.equal(at('2027-01-04T15:00:00Z').calendarKnown, true);
  assert.equal(at('2028-01-04T15:00:00Z').calendarKnown, false);
  assert.equal(at('2028-01-04T15:00:00Z').mins, 360, 'fuera de cobertura sigue el horario habitual');
  assert.equal(at('2028-01-04T15:00:00Z').rth, true);
  assert.match(at('2028-01-04T15:00:00Z').state, /festivos sin verificar/);
  assert.match(at('2026-08-01T15:00:00Z').state, /sin verificar/);
});

test('Estado de fuentes: umbrales exactos y ninguna fecha de descarga oculta una vela vieja', () => {
  const { sourceFreshness, pWhen } = panelFunctions();
  for (const [kind, hours] of Object.entries({ market: 120, calendar: 192, news: 24, streams: 2, alerts: 24, replay: 120 })) {
    const data = { date: '2026-11-30', updatedAt: '2026-11-30T00:00:00Z' }, stamp = Date.parse('2026-11-30T00:00:00Z');
    assert.equal(sourceFreshness(kind, data, stamp + hours * 3600000).state, 'al día', kind);
    assert.equal(sourceFreshness(kind, data, stamp + hours * 3600000 + 1).state, 'viejo', kind);
    assert.equal(sourceFreshness(kind, {}, stamp).state, 'falta', kind);
    assert.equal(sourceFreshness(kind, data, stamp - 1).state, 'fecha inválida', kind);
  }
  assert.equal(sourceFreshness('market', { date: '2026-11-20', updatedAt: instant.toISOString() }, +instant).state, 'viejo');
  assert.equal(sourceFreshness('calendar', { date: '2026-11-30' }, +instant).state, 'al día');
  assert.equal(pWhen('2026-11-30'), '2026-11-30', 'una fecha sin hora no se desplaza al día anterior en NY');
  assert.equal(pWhen(null), 'sin fecha');
});

test('F8: extremos semanales con fechas, alertas más recientes y widgets pendientes sin niveles inventados', () => {
  const MARKET = { last: 26000, high: 26100, low: 25900, previousWeek: previousWeekLevels([{ d: '2026-11-27', h: 26200, l: 25800 }], '2026-11-30') };
  const ALERTS = { alerts: Array.from({ length: 10 }, (_, i) => ({ price: 26000 + i, volume: 1, side: 'bid', time: `2026-11-${String(i + 1).padStart(2, '0')}T15:00:00Z` })) };
  const f = panelFunctions({ MARKET, ALERTS }); const levels = f.pLevels(), alerts = f.pAlerts();
  assert.match(levels, /Máximo de semana anterior/); assert.match(levels, /26200.00/); assert.match(levels, /2026-11-27/);
  assert.ok(alerts.indexOf('26009.00') < alerts.indexOf('26008.00')); assert.ok(!alerts.includes('26000.00'));
  assert.ok(!f.pGamma().includes('27035')); assert.match(f.pChart(), /Falta una fuente/); assert.ok(!f.pChart().includes('iframe'));
  const g = panelFunctions({ MARKET, ALERTS, store: { get: k => k === 'nq2.gex' ? { zero: 26050, pos: 26100, neg: 25950, day: '2000-01-01' } : { px: 26000 } } }).pGamma();
  assert.match(g, /Por debajo/); assert.match(g, /-50.00 pts/); assert.match(g, /se anotaron el 2000-01-01/);
  delete MARKET.previousWeek; assert.match(f.pLevels(), /Faltan las velas/); assert.ok(!f.pLevels().includes('Máximo de semana anterior'));
});

test('Diario: puntos, dólares y R en largos y cortos; validaciones y estadísticas por setup', () => {
  const source = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  const { tradeCalc, journalStats } = vm.runInNewContext(source + '\n({tradeCalc,journalStats})', {});
  const long = { c: 'MNQ', dir: 'long', entry: 27000, stop: 26980, exit: 27040, qty: 2, setup: 'A', plan: true };
  const short = { c: 'NQ', dir: 'short', entry: 27000, stop: 27010, exit: 27005, qty: 1, setup: 'B', plan: false };
  assert.deepEqual({ ...tradeCalc(long) }, { pts: 40, usd: 160, r: 2, riskUsd: 80 });
  assert.deepEqual({ ...tradeCalc(short) }, { pts: -5, usd: -100, r: -0.5, riskUsd: 200 });
  assert.match(tradeCalc({ ...long, stop: 27010 }).err, /por debajo/); assert.match(tradeCalc({ ...short, stop: 26990 }).err, /por encima/);
  assert.ok(tradeCalc({ ...long, qty: 1.5 }).err); assert.ok(tradeCalc({ ...long, exit: 0 }).err);
  const s = journalStats([long, short, { ...long, qty: 0 }]);
  assert.equal(s.n, 2); assert.equal(s.wins, 1); assert.equal(s.r, 1.5); assert.equal(s.exp, 0.75); assert.equal(s.usd, 60); assert.equal(s.plan, 1);
  assert.equal(s.avgWin, 2); assert.equal(s.avgLoss, -0.5); assert.equal(s.bySetup.map(x => x.setup + x.n + x.r).join('|'), 'A12|B1-0.5');
  assert.equal(journalStats([]).exp, 0);
});

test('Diario: horas opcionales, grupos de dirección e intervalo de aciertos', () => {
  const diary = fs.readFileSync(new URL('../src/diario-import.js', import.meta.url), 'utf8') + ';' + fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8') + ';' + fs.readFileSync(new URL('../src/dia.js', import.meta.url), 'utf8');
  const sim = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const helpers = sim.slice(sim.indexOf('function simWinCI'), sim.indexOf('const SIM_MIN_N'));
  const row = { c: 'MNQ', dir: 'long', entry: 100, stop: 90, exit: 110, qty: 1, setup: 'A' };
  let rows = [row, { ...row, time: '00:15' }, { ...row, time: '24:00', dir: 'short', stop: 110 }];
  const { dStats, journalTime } = vm.runInNewContext(helpers + diary + '\n({ dStats, journalTime })', {
    store: { get: () => rows }, m2: x => x.toFixed(2), esc: String
  });
  assert.equal(journalTime('23:59'), '23:59');
  assert.equal(journalTime('12:60'), '');
  assert.equal(journalTime(undefined), '');
  assert.match(dStats(), /Por hora de entrada · Nueva York.*<td>00:00<\/td><td>1<\/td>/);
  assert.match(dStats(), /Por dirección.*Largos<\/td><td>2<\/td>.*Cortos<\/td><td>1<\/td>/);
  assert.match(dStats(), /Intervalo de Wilson.*Acierto de equilibrio estimado: 50 %|Intervalo de Wilson.*Acierto de equilibrio estimado: 50%/);
  rows = [row];
  assert.doesNotMatch(dStats(), /Por hora de entrada/);
  assert.match(dStats(), /hacen falta ganancias y pérdidas/);
});

test('Diario: la esperanza después de costos usa solo costos anotados y puede cambiar de signo', () => {
  const src = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), sim = src('sim.js');
  let rows = []; const row = { c: 'MNQ', dir: 'long', entry: 100, stop: 90, exit: 110.5, qty: 1, setup: 'A' }, mala = { ...row, exit: 90 };
  const { dStats, journalNet, journalStats } = vm.runInNewContext(sim.slice(sim.indexOf('function simWinCI'), sim.indexOf('const SIM_MIN_N')) + src('diario.js') + '\n({ dStats, journalNet, journalStats })', { store: { get: () => rows }, m2: x => x.toFixed(2), esc: String });
  rows = [row, mala]; assert.equal(journalNet(journalStats(rows).rows), null); assert.match(dStats(), /Después de costos: sin datos/);
  rows = [{ ...row, costos_totales_usd: 2 }, { ...mala, costos_totales_usd: 2 }, row, { ...row, costos_totales_usd: null }];
  const n = journalNet(journalStats(rows).rows); assert.equal(n.n, 2); assert.ok(Math.abs(n.cost - 0.1) < 1e-9); assert.ok(Math.abs(n.exp + 0.075) < 1e-9, 'bruto +0.025R, neto −0.075R');
  assert.match(dStats(), /-0\.07R|-0\.08R/); assert.match(dStats(), /2 de 4 operaciones con costos/); assert.match(dStats(), /Con menos de 30/);
  rows = Array.from({ length: 30 }, (_, i) => ({ ...(i < 28 ? { ...row, exit: 120 } : mala), costos_totales_usd: 0 })); assert.match(dStats(), /por encima del equilibrio neto/);
  const restore = vm.runInNewContext(src('diario.js') + '\n' + src('diario-import.js') + ';journalCsvRestoreFields');
  const original = { ...row, costos_totales_usd: 2, pnl_neto_usd: 999 };
  const restored = restore(original, original);
  assert.equal(restored.costos_totales_usd, 2, 'restaurar una copia conserva los costos');
  assert.equal(restored.pnl_neto_usd, 19, 'el neto se recalcula desde los precios, sin confiar en el JSON');
  assert.equal(restore(row, row).costos_totales_usd, undefined, 'los costos desconocidos siguen desconocidos');
});

test('Reloj: aviso de noticia solo entre 5 minutos después y 30 antes', () => {
  const source = fs.readFileSync(new URL('../src/panel.js', import.meta.url), 'utf8');
  const newsNear = vm.runInNewContext(source + '\n(newsNear)', { HOLIDAYS: holidays });
  const now = Date.parse('2026-12-04T13:00:00Z'), cal = m => ({ events: [{ d: new Date(now + m * 60000).toISOString(), t: 'NFP' }] });
  assert.equal(newsNear(cal(30), now).mins, 30); assert.equal(newsNear(cal(31), now), null);
  assert.equal(newsNear(cal(-4), now).t, 'NFP'); assert.equal(newsNear(cal(-5), now), null); assert.equal(newsNear({}, now), null);
});

test('Workflow: guarda solo data/ y no vuelve a compilar la página en cada actualización', () => {
  const yml = fs.readFileSync(new URL('../.github/workflows/update.yml', import.meta.url), 'utf8');
  assert.match(yml, /git add data\r?\n/); assert.ok(!/run: node scripts\/build\.mjs/.test(yml));
});

test('Sesión CME 2027: festivos de lunes, Viernes Santo, Juneteenth, Thanksgiving y Navidad observada', () => {
  const { sessionInfo } = panelFunctions(); const at = t => sessionInfo(new Date(t));
  for (const [day, utcHalt, utcOpen] of [['2027-01-18', 18, 23], ['2027-02-15', 18, 23], ['2027-05-31', 17, 22], ['2027-07-05', 17, 22], ['2027-09-06', 17, 22], ['2027-11-25', 18, 23]]) {
    const z = h => `${day}T${String(h).padStart(2, '0')}:00:00Z`;
    assert.equal(at(z(15)).rth, false, day + ' no marca franja regular'); assert.match(at(z(15)).state, /cierre anticipado/, day);
    assert.match(at(z(utcHalt)).state, /^Cierre anticipado/, day); assert.match(at(z(utcOpen)).state, /^Globex/, day + ' reabre a las 17:00 CT');
  }
  assert.equal(at('2027-03-25T15:00:00Z').rth, true, 'el jueves previo al Viernes Santo es normal');
  assert.match(at('2027-03-26T15:00:00Z').state, /Cerrado por festivo · Viernes Santo/);
  assert.match(at('2027-03-28T21:59:59Z').state, /Cerrado por festivo/); assert.match(at('2027-03-28T22:00:00Z').state, /^Globex/);
  assert.match(at('2027-06-18T16:59:59Z').state, /cierre anticipado 13:00 NY/); assert.match(at('2027-06-18T17:00:00Z').state, /^Cierre anticipado/);
  assert.match(at('2027-06-20T22:00:00Z').state, /^Globex/);
  assert.match(at('2027-11-26T18:15:00Z').state, /^Cierre anticipado/); assert.match(at('2027-11-28T23:00:00Z').state, /^Globex/);
  assert.match(at('2027-12-24T15:00:00Z').state, /Cerrado por festivo · Navidad/); assert.match(at('2027-12-26T23:00:00Z').state, /^Globex/);
  assert.equal(at('2027-12-31T15:00:00Z').rth, true, '31 de diciembre de 2027 sin horario especial');
});

test('Mercado: no publica la vela en vivo de la sesión nueva como cierre ni retrocede a una fecha anterior', async t => {
  const evening = new Date('2026-11-30T23:40:00Z'); // 18:40 NY: la vela en vivo aún lleva la fecha de hoy
  const series = (isNq, lastClose, withLive) => {
    const days = [24, 25, 27, 30], n = 16, ts = [], c = [];
    for (let i = n; i > 0; i--) { ts.push(Date.parse('2026-11-01T05:00:00Z') / 1000 + (n - i) * 86400); c.push((isNq ? 26000 : 650) + (n - i)); }
    for (const d of days) { ts.push(Date.parse(`2026-11-${d}T05:00:00Z`) / 1000); c.push(isNq ? 26500 + d : 655 + d / 10); }
    c[c.length - 1] = lastClose; const live = evening.getTime() / 1000 - 60;
    if (withLive) { ts.push(live); c.push(27160.5); }
    return json({ chart: { result: [{ meta: { regularMarketTime: withLive ? live : ts.at(-1) }, timestamp: ts, indicators: { quote: [{ open: c, high: c.map(x => x == null ? null : x + 10), low: c.map(x => x == null ? null : x - 10), close: c }] } }] } });
  };
  // 1) La vela del 30 está completa y además llega la vela en vivo: se publica el 30, no el precio en vivo.
  let f = fixture(t, url => url.includes('NQ%3DF') ? series(true, 27085.25, true) : series(false, 658.15, false), { now: () => evening });
  await f.market(); assert.equal(f.get('market.json').date, '2026-11-30'); assert.equal(f.get('market.json').last, 27085.25);
  // 2) El proveedor deja vacía la vela del 30: no se retrocede al 27 si ya estaba publicado el 30.
  f = fixture(t, url => url.includes('NQ%3DF') ? series(true, null, true) : series(false, 658.15, false), { now: () => evening });
  f.put('market.json', { date: '2026-11-30', last: 27085.25 }); const before = f.raw('market.json');
  await f.market(); assert.equal(f.raw('market.json'), before); assert.ok(f.logs.some(l => /se conserva el cierre del 2026-11-30/.test(l)));
});

test('Voz: la comprobación de lo hablado cuenta palabras e ideas clave sin acentos', () => {
  const source = fs.readFileSync(new URL('../src/voz.js', import.meta.url), 'utf8');
  const stub = { addEventListener() {} };
  const { speechScore, vozKeys } = vm.runInNewContext(source + '\n({speechScore,vozKeys})', { document: stub, window: { addEventListener() {} } });
  const ref = 'Un futuro es un contrato estándar que se negocia en una bolsa real. Todos ven el mismo precio y el mismo volumen.';
  assert.deepEqual([...vozKeys(ref)].join(','), 'futuro,contrato,estandar,negocia,bolsa,precio,volumen');
  const good = speechScore('pues un futuro es un contrato que se negocia en la bolsa y todos vemos el mismo precio y volumen real', ref);
  assert.equal(good.ok, true); assert.ok(good.cover > 0.7);
  assert.equal(speechScore('es un contrato', ref).ok, false, 'muy corto');
  assert.equal(speechScore('hoy comi tacos con mi familia y luego fuimos al cine a ver una pelicula larga', ref).ok, false, 'sin ideas clave');
});

test('Lección diaria: la racha sube en días seguidos, sobrevive al fin de semana y se reinicia si falta un día hábil', () => {
  const source = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8');
  const { streakAfter, streakNow } = vm.runInNewContext(source + '\n({streakAfter,streakNow})', { document: { addEventListener() {} }, GEN: { n4: [] } });
  assert.equal(streakAfter(null, '2026-12-01'), 1);
  assert.equal(streakAfter({ last: '2026-12-01', streak: 3 }, '2026-12-02'), 4);
  assert.equal(streakAfter({ last: '2026-12-04', streak: 5 }, '2026-12-07'), 6, 'viernes → lunes');
  assert.equal(streakAfter({ last: '2026-12-01', streak: 3 }, '2026-12-03'), 1, 'faltó el miércoles');
  assert.equal(streakAfter({ last: '2026-12-01', streak: 3 }, '2026-12-01'), 3);
  assert.equal(streakNow({ last: '2026-12-04', streak: 5 }, '2026-12-07'), 5); assert.equal(streakNow({ last: '2026-12-01', streak: 3 }, '2026-12-03'), 0);
});

test('Cálculo automático: movimiento esperado por raíz del tiempo y objetivos en niveles conocidos', () => {
  const source = fs.readFileSync(new URL('../src/auto.js', import.meta.url), 'utf8').replace(/new MutationObserver[^\n]*\n/, '');
  const { expectedMove, targetsFrom } = vm.runInNewContext(source + '\n({expectedMove,targetsFrom})', { document: { addEventListener() {} } });
  assert.equal(expectedMove(1380, 1380), 1380); assert.equal(expectedMove(1000, 5), 60.25); assert.equal(expectedMove(0, 5), 0);
  const lv = [26900, 26950, 27050, 27100, 27200];
  assert.equal(targetsFrom(lv, 27000, 'long', 60).join(), '27100,27200'); assert.equal(targetsFrom(lv, 27000, 'short', 60).join(), '26900,0');
  assert.equal(targetsFrom([], 27000, 'short', 50).join(), '26900,26850');
});

test('Sesión CME: en media sesión de bolsa la mañana cuenta como franja regular; en festivo completo no', () => {
  const { sessionInfo } = panelFunctions(); const at = s => sessionInfo(new Date(s));
  assert.equal(at('2026-12-24T15:00:00Z').rth, true); assert.match(at('2026-12-24T15:00:00Z').state, /^Sesión regular · cierre anticipado 13:15 NY/);
  assert.equal(at('2026-12-24T18:05:00Z').rth, false, 'la bolsa cerró a las 13:00 NY'); assert.equal(at('2027-01-18T15:00:00Z').rth, false, 'MLK: sin sesión de bolsa');
});

test('Examen piso 4: los generadores nuevos dan una sola respuesta correcta y tres distractores distintos', () => {
  const source = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8');
  const GEN = { n4: [] }; vm.runInNewContext(source, { document: { addEventListener() {} }, GEN, pick: a => a[Math.floor(Math.random() * a.length)] });
  assert.equal(GEN.n4.map(g => g.name).join(), 'breakeven,recover,dayLimit');
  for (const g of GEN.n4) for (let i = 0; i < 300; i++) {
    const x = g(), bad = [...new Set(x.bad.map(b => b.t))].filter(t => t !== x.good);
    assert.ok(bad.length >= 3, g.name + ': ' + x.q); assert.ok(x.bad.every(b => b.why && b.why.length > 10)); assert.ok(x.q && x.e && x.good);
  }
  const be = GEN.n4[0]; for (let i = 0; i < 50; i++) { const x = be(), R = +x.q.match(/paga ([\d.]+)R/)[1]; assert.equal(x.good, (100 / (1 + R)).toFixed(1) + '%'); }
});

test('Identidad: la página compilada lleva título, icono, manifiesto y metadatos sociales', () => {
  const build = fs.readFileSync(new URL('./build.mjs', import.meta.url), 'utf8'), shell = fs.readFileSync(new URL('../src/shell.html', import.meta.url), 'utf8');
  for (const k of ['rel="icon"', 'rel="manifest"', 'og:image', 'name="description"']) assert.ok(build.includes(k), k);
  assert.match(shell, /<title>NQ Academy/); assert.ok(shell.includes('class="brand"'));
  for (const f of ['logo.svg', 'banner.svg', 'og.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) assert.ok(fs.existsSync(new URL('../assets/' + f, import.meta.url)), f);
  const m = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8')); assert.equal(m.name, 'NQ Academy'); assert.ok(m.icons.length >= 2);
});

test('Diseño: cambiar de vista no borra las clases del contenedor principal', () => {
  const engine = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  assert.ok(!/\$\("#app"\)\.className\s*=/.test(engine), 'usar classList para no perder la clase wrap');
  assert.match(fs.readFileSync(new URL('../src/shell.html', import.meta.url), 'utf8'), /<main[^>]*class="[^"]*wrap[^"]*"[^>]*id="app"|<main[^>]*id="app"[^>]*class="[^"]*wrap/);
});

test('Sesión: cada versículo trae texto, cita y reflexión, y no hay promesas de ganancia', () => {
  const source = fs.readFileSync(new URL('../src/sesion.js', import.meta.url), 'utf8');
  const cut = source.slice(source.indexOf('const VERSOS'), source.indexOf('function versoShow'));
  const { VERSOS, RUNAS } = vm.runInNewContext(cut + '\n({VERSOS,RUNAS})', {});
  assert.ok(VERSOS.length >= 10); for (const v of VERSOS) { assert.equal(v.length, 3); assert.ok(v[0].length > 20 && /\d+:\d+/.test(v[1]) && v[2].length > 15); }
  assert.equal(RUNAS.length, 5); assert.ok(!/garantiz|ganar[áa]s|te har[áa] rico/i.test(source));
});

test('Auditoría: la práctica y la lección diaria conservan su estado; el versículo se retira al navegar', () => {
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  assert.match(rd('sim.js'), /nq2\.simstate/); assert.match(rd('diaria.js'), /nq2\.dyprog/);
  assert.match(rd('sesion.js'), /hashchange[^\n]*once: true/); assert.match(rd('sesion.js'), /stale/);
  assert.ok(fs.readFileSync(new URL('../docs/DATA_SOURCES.md', import.meta.url), 'utf8').includes('data/replay.json'));
});

const simFns = () => { const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  return vm.runInNewContext(source + '\n({simExit,simPendingFill,simAgg,simVwap,simMetrics,simNet,simClock,simSessions,simSynth})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } }); };

test('Práctica: el stop manda si la vela toca stop y objetivo; largos y cortos', () => {
  const { simExit, simClock } = simFns();
  const long = { dir: 'long', entry: 100, stop: 95, target: 110 }, short = { dir: 'short', entry: 100, stop: 105, target: 90 };
  assert.equal(simExit(long, [570, 100, 104, 96, 101, 5]), null);
  assert.deepEqual({ ...simExit(long, [570, 100, 111, 96, 101, 5]) }, { exit: 110, why: 'objetivo' });
  assert.deepEqual({ ...simExit(long, [570, 100, 111, 94, 101, 5]) }, { exit: 95, why: 'stop' });
  assert.deepEqual({ ...simExit(short, [570, 100, 106, 99, 101, 5]) }, { exit: 105, why: 'stop' });
  assert.deepEqual({ ...simExit(short, [570, 100, 101, 89, 95, 5]) }, { exit: 90, why: 'objetivo' });
  assert.equal(simExit({ ...long, target: 0 }, [570, 100, 500, 96, 101, 5]), null); assert.equal(simClock(570), '09:30');
});

test('Práctica: órdenes límite y stop solo se ejecutan cuando la vela llega a su precio', () => {
  const { simPendingFill } = simFns(), bar = [600, 100, 104, 97, 101, 9];
  assert.equal(simPendingFill({ dir: 'long', type: 'limit', price: 98 }, bar), 98); assert.equal(simPendingFill({ dir: 'long', type: 'limit', price: 96 }, bar), null);
  assert.equal(simPendingFill({ dir: 'short', type: 'limit', price: 103 }, bar), 103); assert.equal(simPendingFill({ dir: 'short', type: 'limit', price: 105 }, bar), null);
  assert.equal(simPendingFill({ dir: 'long', type: 'stop', price: 104 }, bar), 104); assert.equal(simPendingFill({ dir: 'long', type: 'stop', price: 104.25 }, bar), null);
  assert.equal(simPendingFill({ dir: 'short', type: 'stop', price: 97 }, bar), 97); assert.equal(simPendingFill({ dir: 'short', type: 'stop', price: 96.75 }, bar), null);
});

test('Práctica: velas de 5 minutos, VWAP, resultado neto y métricas', () => {
  const { simAgg, simVwap, simMetrics, simNet, simSessions } = simFns();
  const bars = [[570, 10, 12, 9, 11, 100], [571, 11, 15, 10, 14, 300], [574, 14, 14, 8, 9, 100], [575, 9, 10, 9, 10, 50]];
  const a = simAgg(bars, 5); assert.equal(a.length, 2); assert.deepEqual([...a[0]], [570, 10, 15, 8, 9, 500]); assert.deepEqual([...a[1]], [575, 9, 10, 9, 10, 50]); assert.equal(simAgg(bars, 1), bars);
  const v = simVwap(bars.slice(0, 2)); assert.ok(Math.abs(v[0] - 32 / 3) < 1e-9); assert.ok(Math.abs(v[1] - ((32 / 3) * 100 + 13 * 300) / 400) < 1e-9);
  const m = simMetrics([1, -1, -1, 2, -0.5]); assert.equal(m.total, 0.5); assert.equal(m.maxDD, 2); assert.equal(m.pf, 3 / 2.5); assert.deepEqual([...m.curve], [1, 0, -1, 1, 0.5]);
  assert.equal(simMetrics([]).pf, 0); assert.equal(simMetrics([1]).pf, Infinity);
  const n = simNet({ dir: 'long', c: 'MNQ', entry: 27000, stop: 26980, exit: 27040, qty: 2, fee: 1.5 }); assert.equal(n.pts, 40); assert.equal(n.usd, 157); assert.equal(n.r, 157 / 80);
  assert.equal(simNet({ dir: 'short', c: 'NQ', entry: 27000, stop: 27010, exit: 27010, qty: 1, fee: 0 }).r, -1);
  const S = simSessions({ sessions: [{ date: '2026-11-30', bars: Array(60).fill('570,1,2,0.5,1.5,7') }, { date: '2026-11-25', bars: Array(60).fill([570, 1, 2, 0, 1, 3]) }, { date: 'x', bars: [] }] });
  assert.equal(S.map(s => s.date).join(), '2026-11-25,2026-11-30'); assert.deepEqual([...S[1].bars[0]], [570, 1, 2, 0.5, 1.5, 7]);
  assert.equal(simSessions({ date: '2026-11-30', bars: Array(60).fill([570, 1, 2, 0, 1]) }).length, 1, 'formato antiguo');
});

test('Práctica: el actualizador acumula sesiones cerradas con volumen y no reescribe las ya guardadas', async t => {
  const mk = (day, n) => Array.from({ length: n }, (_, i) => Date.parse(day + 'T14:30:00Z') / 1000 + i * 60); // 9:30 NY en horario de invierno
  const ts = [...mk('2026-11-25', 390), ...mk('2026-11-27', 211), ...mk('2026-11-30', 31)], c = ts.map((_, i) => 27000 + (i % 7));
  const f = fixture(t, () => json({ chart: { result: [{ timestamp: ts, indicators: { quote: [{ open: c, high: c.map(x => x + 2), low: c.map(x => x - 2), close: c, volume: c.map(() => 10) }] } }] } }));
  await f.replay(); const out = f.get('replay.json'); // "ahora" es el 30 a las 10:00 NY: la sesión de hoy no está cerrada
  assert.equal(out.sessions.map(s => s.date + ':' + s.bars.length).join(), '2026-11-25:390,2026-11-27:211'); assert.equal(out.date, '2026-11-27');
  assert.equal(out.sessions[0].bars[0], '570,27000,27002,26998,27000,10'); assert.match(out.sessions[0].bars.at(-1), /^959,/);
  const before = f.raw('replay.json'); await f.replay(); assert.equal(f.raw('replay.json'), before, 'sin sesiones nuevas no se toca');
  f.put('replay.json', { sessions: [{ date: '2026-11-20', bars: ['570,1,2,0,1,5'] }, { date: '2026-11-25', bars: ['570,9,9,9,9,9'] }] }); await f.replay();
  const merged = f.get('replay.json'); assert.equal(merged.sessions.map(s => s.date).join(), '2026-11-20,2026-11-25,2026-11-27'); assert.equal(merged.sessions[1].bars[0], '570,9,9,9,9,9', 'la sesión guardada se respeta');
  const g = fixture(t, () => json({ error: 'x' })); g.put('replay.json', { sessions: [] }); const b2 = g.raw('replay.json'); await g.replay(); assert.equal(g.raw('replay.json'), b2);
});

test('Práctica: una línea arrastrada solo se acepta del lado correcto del precio', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  const { simDragOk } = vm.runInNewContext(source + '\n({simDragOk})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } });
  assert.equal(simDragOk('stop', 99, 100, 'long'), true); assert.equal(simDragOk('stop', 101, 100, 'long'), false); assert.equal(simDragOk('stop', 101, 100, 'short'), true);
  assert.equal(simDragOk('target', 101, 100, 'long'), true); assert.equal(simDragOk('target', 99, 100, 'long'), false); assert.equal(simDragOk('target', 99, 100, 'short'), true);
  assert.equal(simDragOk('entry', 99, 100, 'long', 'limit'), true); assert.equal(simDragOk('entry', 101, 100, 'long', 'limit'), false, 'una límite de compra no cruza el precio');
  assert.equal(simDragOk('entry', 101, 100, 'long', 'stop'), true); assert.equal(simDragOk('entry', 99, 100, 'short', 'stop'), true); assert.equal(simDragOk('entry', 101, 100, 'short', 'stop'), false);
  assert.equal(simDragOk('stop', 100, 100, 'long'), false); assert.equal(simDragOk('stop', 0, 100, 'long'), false);
});

test('Mercado: el cierre sale de la sesión terminada, los extremos contaminados se descartan y un cierre publicado no se reescribe', async t => {
  const evening = new Date('2026-12-01T02:00:00Z'); // 21:00 NY del 30: ya corre la sesión del 1 de diciembre
  const days = Array.from({ length: 20 }, (_, i) => Date.parse('2026-11-01T05:00:00Z') / 1000 + i * 86400).concat(Date.parse('2026-11-30T05:00:00Z') / 1000);
  const dc = days.map((_, i) => 26000 + i), daily = isNq => { const c = isNq ? [...dc.slice(0, -1), 27100.5] : dc.map(x => x / 40), h = c.map(x => x + 10), l = c.map(x => x - 10);
    if (isNq) { h[h.length - 1] = 27300; l[l.length - 1] = 26768.25; } // el máximo 27300 lo hizo la sesión nocturna; el mínimo es legítimo
    return json({ chart: { result: [{ meta: {}, timestamp: days, indicators: { quote: [{ open: c, high: h, low: l, close: c }] } }] } }); };
  const s0 = Date.parse('2026-11-29T23:00:00Z') / 1000, sess = Array.from({ length: 700 }, (_, i) => s0 + i * 60), night = Array.from({ length: 60 }, (_, i) => Date.parse('2026-11-30T23:00:00Z') / 1000 + i * 60);
  const mts = [...sess, ...night], mc = [...sess.map((_, i) => 27000 + (i % 50)), ...night.map(() => 27290)]; mc[699] = 27085.25;
  const minute = json({ chart: { result: [{ timestamp: mts, indicators: { quote: [{ open: mc, high: mc.map((x, i) => (i < 700 ? x + 5 : 27300)), low: mc.map(x => x - 5), close: mc, volume: mc.map(() => 1) }] } }] } });
  const f = fixture(t, url => url.includes('interval=1m') ? minute.clone() : daily(url.includes('NQ%3DF')), { now: () => evening });
  await f.market(); const out = f.get('market.json');
  assert.equal(out.date, '2026-11-30'); assert.equal(out.last, 27085.25, 'cierre de la sesión, no el precio nocturno'); assert.match(out.closeBasis, /sesión terminada/);
  assert.equal(out.high, 27090.25, 'el máximo nocturno se descarta'); assert.equal(out.low, 26768.25, 'el mínimo legítimo se conserva');
  const before = f.raw('market.json'); await f.market(); assert.equal(f.raw('market.json'), before); assert.ok(f.logs.some(l => /ya está publicado/.test(l)));
});

test('Workflow: hay ejecuciones dentro de la pausa de 17:00 a 18:00 de Nueva York en invierno y en verano', () => {
  assert.match(fs.readFileSync(new URL('../.github/workflows/update.yml', import.meta.url), 'utf8'), /cron: "20 21,22 \* \* 1-5"/);
});

test('alertas: formato de los bots de Bookmap para NQ y ES, con volumen o delta', () => {
  const nq = parseAlert('TTW SWEEP Instrument: NQZ6.CME Side: BID Volume: 130 Active Volume: 77 Passive Volume: 53 Price: 27080 Price Change: 37', 1796043600);
  assert.deepEqual(nq, { symbol: 'NQ', price: 27080, side: 'bid', volume: 130, time: new Date(1796043600000).toISOString(), kind: 'SWEEP' });
  const es = parseAlert('TTW MARKET VOLUME STOP TTW VOLUME STOP Instrument: ESZ6.CME Side: SELL Delta: 260 Price: 7357.25', 1796043600);
  assert.equal(es.symbol, 'ES'); assert.equal(es.price, 7357.25); assert.equal(es.side, 'sell'); assert.equal(es.volume, 260); assert.equal(es.kind, 'MARKET VOLUME STOP');
  assert.equal(parseAlert('MNQ price=27000 side=ask volume=3', 1).symbol, 'MNQ');
  assert.equal(parseAlert('TTW V-DELTA Instrument: GCG7.COMEX Side: ASK Delta: 102 Price: 3624.7', 1), null, 'el oro no es NQ ni ES');
  assert.equal(parseAlert('esto es un mensaje con price=1 side=bid volume=1', 1), null, '«es» en minúsculas no es el contrato');
});

test('Práctica en vivo: cada precio actualiza la vela del minuto o abre una nueva', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  const { simLiveTick } = vm.runInNewContext(source + '\n({simLiveTick})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } });
  const bars = [], t0 = Date.parse('2026-12-01T15:00:05Z');
  simLiveTick(bars, 27100, t0, 600); simLiveTick(bars, 27110, t0 + 20000, 600); simLiveTick(bars, 27095, t0 + 40000, 600);
  assert.equal(bars.length, 1); assert.deepEqual([...bars[0]], [600, 27100, 27110, 27095, 27095, 0]);
  simLiveTick(bars, 27120, t0 + 60000, 601); assert.equal(bars.length, 2); assert.deepEqual([...bars[1]], [601, 27120, 27120, 27120, 27120, 0]);
  simLiveTick(bars, 26000, t0 - 120000, 598); assert.equal(bars.length, 2, 'un precio atrasado no crea velas');
  for (let i = 2; i < 700; i++) simLiveTick(bars, 27000, t0 + i * 60000, 600 + i); assert.equal(bars.length, 600, 'se conservan como mucho 600 velas');
});

test('Lección diaria: todas las preguntas tratan de la lección del día, en las 55 lecciones de estos archivos', () => {
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  const stub = { addEventListener() {} }, notes = JSON.parse(fs.readFileSync(new URL('../data/notes.json', import.meta.url), 'utf8'));
  const src = 'var MARKET={};function lecciones(){};var $=()=>null;var cur={};var store={get:(k,d)=>d,set(){}};\n' + ['content1.js', 'content2.js', 'quiz.js'].map(rd).join('\n') +
    '\nfor (const x of ' + JSON.stringify(notes.facts) + ') { if (!FACTS[x.lv]) continue; if (x.v) FACTS[x.lv].V.push(x.v); else if (x.f && x.fix) FACTS[x.lv].F.push([x.f, x.fix]); }\n' +
    ['extras.js', 'content3.js', 'extras2.js', 'content4.js', 'conceptos.js', 'glosario.js', 'voz.js'].map(rd).join('\n') + '\nconst ALL = LEVELS.flatMap(l => l.lessons.map(x => ({ ...x, lv: l.id })));\n' + rd('diaria.js') + '\n({ ALL, lessonQuiz, DY_GEN, GEN, FACTS })';
  const { ALL, lessonQuiz, DY_GEN, GEN, FACTS } = vm.runInNewContext(src, { document: stub, window: stub, console });
  assert.equal(ALL.length, 55);
  for (const [id, names] of Object.entries(DY_GEN)) { const L = ALL.find(x => x.id === id); assert.ok(L, 'lección ' + id); for (const n of names) assert.ok(GEN[L.lv].some(g => g.name === n), id + ' → ' + n); }
  const counts = [];
  for (const L of ALL) for (let rep = 0; rep < 5; rep++) {
    const qs = lessonQuiz(L); counts.push(qs.length);
    assert.ok(qs.length >= 5 && qs.length <= 8, L.id + ': ' + qs.length + ' preguntas');
    assert.ok(qs[0].q.includes(L.t) && qs[1].q.includes(L.t), L.id + ': empieza por la idea y el error de la lección');
    const allowed = new Set((DY_GEN[L.id] || []).map(n => L.lv + '.' + n).concat([L.lv + '.leccion', L.lv + '.facts']));
    for (const q of qs) { assert.ok(allowed.has(q.key), L.id + ': pregunta ajena ' + q.key); assert.equal(q.o.length, 4, L.id); assert.equal(q.o.filter(o => o.good).length, 1, L.id);
      assert.equal(new Set(q.o.map(o => o.t)).size, 4, L.id + ': opciones repetidas'); assert.ok(q.key.endsWith('.leccion') || q.key.endsWith('.facts') ? q.q.includes(L.t) : true, L.id + ': la pregunta nombra la lección'); }
    assert.equal(new Set(qs.map(q => q.o.find(o => o.good).t)).size, qs.length, L.id + ': respuestas repetidas');
  }
  assert.ok(counts.reduce((a, b) => a + b, 0) / counts.length >= 6, 'media de preguntas por lección');
  // Una afirmación de verdadero o falso solo entra si nombra una palabra propia del título de la lección
  const vwap = ALL.find(x => x.id === 'vwap'); for (let i = 0; i < 30; i++) for (const q of lessonQuiz(vwap).filter(q => q.key.endsWith('.facts'))) assert.match(q.o.find(o => o.good).t, /vwap|banda|anclad/i);
});

test('Práctica: valor del punto de micros y minis de NQ y ES, y sesiones por índice', () => {
  const { simNet, simSessions } = simFns();
  const t = c => simNet({ dir: 'long', c, entry: 100, stop: 90, exit: 110, qty: 1, fee: 0 });
  assert.equal(t('MNQ').usd, 20); assert.equal(t('NQ').usd, 200); assert.equal(t('MES').usd, 50); assert.equal(t('ES').usd, 500);
  for (const c of ['MNQ', 'NQ', 'MES', 'ES']) assert.equal(t(c).r, 1, c + ': el R no depende del contrato');
  const R = { sessions: [{ date: '2026-11-30', bars: Array(60).fill('570,27000,27001,26999,27000,5') }], sessionsES: [{ date: '2026-11-30', bars: Array(60).fill('570,7350,7351,7349,7350,5') }] };
  assert.equal(simSessions(R)[0].bars[0][1], 27000); assert.equal(simSessions(R, 'ES')[0].bars[0][1], 7350); assert.equal(simSessions({ sessions: R.sessions }, 'ES').length, 0);
});

test('Práctica: el actualizador guarda también las sesiones de ES y las conserva si su descarga falla', async t => {
  const mk = (day, n) => Array.from({ length: n }, (_, i) => Date.parse(day + 'T14:30:00Z') / 1000 + i * 60), ts = mk('2026-11-25', 390);
  const chart = base => json({ chart: { result: [{ timestamp: ts, indicators: { quote: [{ open: ts.map(() => base), high: ts.map(() => base + 2), low: ts.map(() => base - 2), close: ts.map(() => base), volume: ts.map(() => 7) }] } }] } });
  const f = fixture(t, url => chart(url.includes('ES%3DF') ? 7350 : 27000));
  await f.replay(); const out = f.get('replay.json');
  assert.equal(out.sessions[0].bars[0], '570,27000,27002,26998,27000,7'); assert.equal(out.sessionsES[0].bars[0], '570,7350,7352,7348,7350,7'); assert.equal(out.sessionsES[0].date, '2026-11-25');
  const g = fixture(t, url => url.includes('ES%3DF') ? json({ error: 'x' }) : chart(27000));
  g.put('replay.json', { sessionsES: [{ date: '2026-11-20', bars: ['570,7300,7301,7299,7300,1'] }] }); await g.replay();
  assert.equal(g.get('replay.json').sessionsES[0].date, '2026-11-20', 'las sesiones de ES guardadas se conservan'); assert.equal(g.get('replay.json').sessions.length, 1);
});

test('Práctica: el gráfico se puede desplazar y acercar, y muestra sesiones anteriores', () => {
  const src = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  for (const k of ['addEventListener("wheel"', 'sim-zin', 'sim-now', 'SIM.off', 'c.prev = s.date', 'Viendo el pasado']) assert.ok(src.includes(k), k);
});

test('Práctica: la cuenta suma lo realizado y la posición abierta al precio actual', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  const { simAccount } = vm.runInNewContext(source + '\n({simAccount})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } });
  const trades = [{ run: 1, dir: 'long', c: 'MNQ', entry: 100, stop: 90, exit: 110, qty: 1, fee: 1.5 }, { run: 2, dir: 'short', c: 'ES', entry: 100, stop: 102, exit: 102, qty: 1, fee: 0 }];
  const pos = { dir: 'long', c: 'NQ', qty: 2, entry: 27000, stop: 27000, stop0: 26980 };
  const a = simAccount(50000, trades, pos, 26990, 2);
  assert.equal(a.realized, 18.5 - 100); assert.equal(a.today, -100); assert.equal(a.open.usd, -400); assert.equal(a.open.r, -0.5, 'el R abierto usa el stop inicial'); assert.equal(a.equity, 50000 - 81.5 - 400);
  const flat = simAccount(50000, [], null, 27000, 1); assert.equal(flat.open, null); assert.equal(flat.equity, 50000);
});

test('Mi estrategia: contratos, objetivo, esperanza y avisos salen de las reglas del trader', () => {
  const src = fs.readFileSync(new URL('../src/estrategia.js', import.meta.url), 'utf8');
  const { strategyPlan, stratBlock } = vm.runInNewContext(src + '\n({strategyPlan,stratBlock})', { store: { get: (k, d) => (k === 'nq2.strategyOn' ? true : d) }, m2: x => Number(x).toFixed(2), simClock: m => String(m) });
  const base = { goal: 600, maxLoss: 300, c: 'MNQ', risk: 100, stopMode: 'fijo', stopPts: 20, rr: 2, win: 45, maxTrades: 5, stopAtGoal: 'si', from: '09:30', to: '11:30' };
  const r = strategyPlan(base, 2, 60, 50000);
  assert.equal(r.qty, 2); assert.equal(r.riskUsd, 80); assert.equal(r.target, 40); assert.ok(Math.abs(r.exp - 28) < 1e-9, '80 × (0.45×2 − 0.55)');
  assert.equal(r.tradesToGoal, 22); assert.equal(r.winsToGoal, 4); assert.equal(r.lossesToLimit, 3); assert.ok(r.warn.some(w => /22 operaciones/.test(w)));
  assert.equal(strategyPlan({ ...base, stopMode: 'auto' }, 2, 60, 50000).qty, 0, 'con stop de 60 puntos no cabe un MNQ en $100'); assert.ok(strategyPlan({ ...base, stopMode: 'auto' }, 2, 60, 50000).warn[0].includes('no cabe'));
  const neg = strategyPlan({ ...base, win: 30 }, 2, 60, 50000); assert.ok(neg.exp < 0); assert.equal(neg.tradesToGoal, Infinity); assert.ok(neg.warn.some(w => /33\.3%/.test(w)));
  assert.ok(strategyPlan(base, 2, 60, 10000).warn.some(w => /6\.0% del saldo/.test(w)));
  assert.match(stratBlock(600, 1, 600), /meta diaria/); assert.match(stratBlock(-300, 1, 600), /pérdida máxima/); assert.match(stratBlock(0, 2, 600), /2 operaciones/); assert.match(stratBlock(350, 1, 600), /meta diaria/); assert.match(stratBlock(-200, 1, 600), /pérdida máxima/);
  assert.match(stratBlock(0, 1, 800), /horario/); assert.equal(stratBlock(100, 1, 600), '');
});

test('Práctica en vivo: el flujo acumula CVD, delta del minuto y cinta; el libro resume su desequilibrio', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  const { simFlowAdd, simBookStats, simLiveTick } = vm.runInNewContext(source + '\n({simFlowAdd,simBookStats,simLiveTick})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } });
  const t0 = Date.parse('2026-12-01T15:00:10Z'), f = { coin: 'X', cvd: 0, mTs: 0, mDelta: 0, tape: [], hist: [], since: t0 };
  const r = simFlowAdd(f, [{ coin: 'X', side: 'B', px: '100', sz: '2', time: t0 + 1000 }, { coin: 'X', side: 'A', px: '99', sz: '0.5', time: t0 + 2000 }, { coin: 'Y', side: 'B', px: '5', sz: '9', time: t0 + 2000 }, { coin: 'X', side: 'B', px: '98', sz: '7', time: t0 - 5000 }], 'X');
  assert.equal(f.cvd, 1.5); assert.equal(f.mDelta, 1.5); assert.equal(f.tape.length, 2); assert.equal(r.last, 99); assert.equal(r.vol, 2.5);
  simFlowAdd(f, [{ coin: 'X', side: 'A', px: '99', sz: '1', time: t0 + 60000 }], 'X'); assert.equal(f.cvd, 0.5); assert.equal(f.mDelta, -1, 'el delta del minuto se reinicia');
  const k = simBookStats([{ px: '99', sz: '3' }, { px: '98', sz: '1' }], [{ px: '100', sz: '1' }]); assert.equal(k.bid, 99); assert.equal(k.ask, 100); assert.equal(k.imb, 0.6);
  const bars = []; simLiveTick(bars, 100, t0, 600, 2); simLiveTick(bars, 101, t0 + 1000, 600, 0.5); assert.equal(bars[0][5], 2.5, 'el volumen de la vela suma las operaciones');
});

test('Lección diaria: las diapositivas solo dejan avanzar hasta la primera sin resolver', () => {
  const src = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8');
  const fn = new Function(src.match(/function dyReach[^\n]*/)[0] + '; return dyReach;')();
  assert.equal(fn(false, [null, null]), 0); assert.equal(fn(true, [null, null]), 1); assert.equal(fn(true, [2, null]), 2); assert.equal(fn(true, [2, 0]), 3);
  assert.ok(!/DY\.qs\.map\(\(q, i\) => \(i === 0/.test(src), 'las preguntas ya no se apilan una debajo de otra');
});

test('Práctica en vivo: arrastrar no corta el precio y el día nuevo reinicia la cuenta diaria', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  assert.match(source, /drag = k; if \(!SIM\.live\) simPause\(\)/);
  const simNewDay = new Function(source.match(/const simNewDay = [^\n]*/)[0] + ' return simNewDay;')();
  assert.equal(simNewDay(Date.parse('2026-12-01T15:00:00Z'), Date.parse('2026-12-01T20:00:00Z')), false);
  assert.equal(simNewDay(Date.parse('2026-12-01T15:00:00Z'), Date.parse('2026-12-02T15:00:00Z')), true);
  assert.equal(simNewDay(Date.parse('2026-12-02T03:00:00Z'), Date.parse('2026-12-02T04:30:00Z')), false, 'las 22:00 y las 23:30 de Nueva York son el mismo día');
});

test('La página abre de verdad la conexión con el puente (ningún comentario // se la come)', async () => {
  const fs = await import('node:fs'), linea = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').split('\n').find(l => l.includes('new WebSocket(simBridgeUrl'));
  assert.ok(linea, 'la conexión existe'); assert.ok(!/\/\/ .*new WebSocket\(simBridgeUrl/.test(linea), 'la conexión no queda detrás de un comentario de línea');
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.js'))) for (const l of fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').split('\n')) assert.ok(!/[;,] \/\/ [^"'`]*\b(try|const|let|return|if) [^"'`]*[;{]\s*$/.test(l) || /https?:\/\//.test(l), f + ': código detrás de un comentario //: ' + l.slice(0, 90));
});
test('Puente local: valida eventos, construye velas y habla WebSocket', async () => {
  const { normalize, apply, newState, frame, parseFrames, track, motivo } = await import('../bridge/puente.mjs');
  { const q = newState(), ok = { type: 'trade', symbol: 'MNQ', price: 5, size: 1, side: 'B', time: 60000 };
    assert.equal(track(q, ok).seq, 1); assert.equal(track(q, { ...ok, time: undefined }).seq, 2); assert.equal(track(q, { ...ok, symbol: 'NQ' }).seq, 1, 'la secuencia es por símbolo');
    assert.equal(track(q, { ...ok, side: 'N' }), null); assert.equal(track(q, { ...ok, symbol: 'CL' }), null); assert.equal(track(q, { ...ok, price: 0 }), null); assert.equal(track(q, { type: 'book', symbol: 'ES' }), null);
    assert.deepEqual(q.rechazos, { LADO_NO_INFORMADO: 1, SIMBOLO_NO_ADMITIDO: 1, PRECIO_O_TAMANO_INVALIDO: 1, LIBRO_VACIO: 1 }); assert.equal(q.sinHora, 1); assert.equal(q.bars.get('MNQ').length >= 1, true); assert.equal(motivo(null), 'NO_ES_OBJETO');
    assert.equal(track(q, { type: 'book', symbol: 'ES', bids: [[1, 1]], time: 5 }).time, 5); }
  assert.equal(normalize({ type: 'trade', symbol: 'CL', price: 70, size: 1, side: 'B' }), null, 'solo NQ y ES');
  assert.equal(normalize({ type: 'trade', symbol: 'NQ', price: 'x', size: 1, side: 'B' }), null); assert.equal(normalize({ type: 'trade', symbol: 'NQ', price: 1, size: 1, side: 'C' }), null);
  assert.equal(normalize({ type: 'trade', symbol: 'mnq', price: 27100, size: 2, side: 'A', time: 60000 }).symbol, 'MNQ', 'el micro va aparte: no se mezcla con NQ');
  { const a = normalize({ type: 'trade', symbol: 'MNQ', contract: 'mnqh7"<', price: 1, size: 1, side: 'B', time: 60000 }), b = normalize({ type: 'trade', symbol: 'MNQ', price: 1, size: 1, side: 'B' }); assert.equal(a.contract, 'MNQH7'); assert.equal(a.sinHora, undefined); assert.ok(a.recv > 60000); assert.equal(b.sinHora, true, 'sin hora de la fuente se dice, no se inventa en silencio'); assert.equal(b.contract, undefined); assert.equal(normalize({ type: 'bar', symbol: 'ES', contract: 'ESH7', t: 60000, o: 1, h: 2, l: 1, c: 2 }).contract, 'ESH7'); }
  const st = newState(), t0 = Date.parse('2026-12-01T15:00:00Z');
  for (const [p, s, dt] of [[27100, 2, 1000], [27104, 1, 20000], [27098, 3, 40000], [27110, 1, 61000]]) apply(st, normalize({ type: 'trade', symbol: 'NQ', price: p, size: s, side: 'B', time: t0 + dt }));
  assert.deepEqual(st.bars.get('NQ'), [{ t: t0, o: 27100, h: 27104, l: 27098, c: 27098, v: 6 }, { t: t0 + 60000, o: 27110, h: 27110, l: 27110, c: 27110, v: 1 }]);
  apply(st, normalize({ type: 'bar', symbol: 'NQ', t: t0 - 60000, o: 1, h: 2, l: 1, c: 2, v: 5 })); assert.equal(st.bars.get('NQ')[0].t, t0 - 60000, 'el historial se ordena');
  assert.equal(normalize({ type: 'bar', symbol: 'ES', t: t0, o: 5, h: 4, l: 6, c: 5 }), null, 'máximo menor que mínimo');
  assert.deepEqual(normalize({ type: 'book', symbol: 'ES', bids: [[7300, 5], ['x', 1]], asks: [] }).bids, [[7300, 5]]);
  const f = frame('hola'); assert.deepEqual([...f], [0x81, 4, 104, 111, 108, 97]); assert.equal(frame('x'.repeat(300)).readUInt16BE(2), 300);
  const mask = Buffer.from([1, 2, 3, 4]), body = Buffer.from('{"a":1}'), masked = Buffer.from(body.map((b, i) => b ^ mask[i & 3])), client = Buffer.concat([Buffer.from([0x81, 0x80 | body.length]), mask, masked]);
  const r = parseFrames(Buffer.concat([client, client.subarray(0, 3)])); assert.equal(r.out.length, 1); assert.equal(r.out[0].data.toString(), '{"a":1}'); assert.equal(r.rest.length, 3, 'la trama incompleta espera');
  assert.equal(parseFrames(Buffer.from([0x81, 2, 104, 105])).bad, true, 'un cliente sin máscara se rechaza');
  const src = fs.readFileSync(new URL('../bridge/puente.mjs', import.meta.url), 'utf8'); assert.match(src, /HOST = '127\.0\.0\.1'/); assert.ok(!/password|token|apikey/i.test(src), 'el puente no maneja credenciales');
});

test('Práctica: la fuente local solo acepta direcciones del propio equipo y sus velas se limpian', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  const { simBridgeUrl, simBridgeBars } = vm.runInNewContext(source + '\n({simBridgeUrl,simBridgeBars})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } });
  assert.equal(simBridgeUrl('ws://127.0.0.1:9000'), 'ws://127.0.0.1:9000'); assert.equal(simBridgeUrl('ws://localhost:8765/'), 'ws://localhost:8765/');
  for (const bad of ['wss://evil.example/ws', 'ws://192.168.1.5:8765', 'ws://127.0.0.1.evil.com:8765', 'http://127.0.0.1:8765', '']) assert.equal(simBridgeUrl(bad), 'ws://127.0.0.1:8765', bad);
  const t = Date.parse('2026-12-01T15:01:30Z'), bars = simBridgeBars([{ t, o: 2, h: 3, l: 1, c: 2, v: 9 }, { t: t - 60000, o: 1, h: 2, l: 1, c: 2 }, { t, o: 1, h: 0, l: 2, c: 1 }, { t: 'x', o: 1, h: 1, l: 1, c: 1 }]);
  assert.equal(bars.length, 2); assert.ok(bars[0].ts < bars[1].ts); assert.equal(bars[1].ts % 60000, 0); assert.equal(bars[1][5], 9);
});

test('Databento: consulta el costo y nunca compra sin autorización escrita', async () => {
  const { run, sessionsFromCsv, sessionsBetween } = await import('../bridge/databento.mjs'), os = await import('node:os'), path = await import('node:path');
  const bar = i => `${new Date(Date.parse('2026-12-01T14:30:00Z') + i * 60000).toISOString().replace('000Z', '000000000Z')},33,1,9,27000.250000000,27010,26990.5,27005,${100 + i}`;
  const csv = 'ts_event,rtype,publisher_id,instrument_id,open,high,low,close,volume\n' + [-1, ...Array(390).keys(), 390].map(bar).join('\n') + '\n';
  const s = sessionsFromCsv(csv); assert.equal(s.length, 1); assert.equal(s[0].date, '2026-12-01'); assert.equal(s[0].bars.length, 390, 'solo de 9:30 a 16:00'); assert.equal(s[0].bars[0], '570,27000.25,27010,26990.5,27005,100');
  assert.equal(sessionsFromCsv(csv.split('\n').slice(0, 60).join('\n')).length, 0, 'una sesión incompleta no entra'); assert.throws(() => sessionsFromCsv('a,b\n1,2'), /columna/);
  assert.deepEqual(sessionsBetween('2026-10-30', '2026-11-02'), [{ start: '2026-10-30T13:30:00', end: '2026-10-30T20:00:00' }, { start: '2026-11-02T14:30:00', end: '2026-11-02T21:00:00' }], 'sin fin de semana ni noche, con cambio de horario');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-db-')), ledger = path.join(dir, 'gastos.json'), file = path.join(dir, 'nq.json'), key = 'db-secreta'; let calls = [], said = [];
  const go = (args, typed, cost = '1.231') => { calls = []; said = []; return run(args, { ledger, env: { DATABENTO_API_KEY: key }, now: Date.parse('2026-12-12T18:00:00Z'), log: t => said.push(t), ask: async () => typed, request: async (url, init) => { calls.push(String(url).match(/v0\/([\w.]+)/)[1]); return { ok: true, status: 200, text: async () => (String(url).includes('get_cost') ? cost : csv) }; } }); };
  try {
    const days = ['2026-12-01', '2026-12-01'];
    assert.equal(await go(days, 'AUTORIZO 1.24'), 'consulta'); assert.deepEqual(calls, ['metadata.get_cost'], 'sin archivo solo consulta'); assert.match(said[0], /1\.24 USD/);
    for (const no of ['', 'si', 'AUTORIZO', 'AUTORIZO 1.23', 'AUTORIZO 9.99', 'autorizo 1.24']) { assert.equal(await go([...days, file], no), 'rechazado', no); assert.deepEqual(calls, ['metadata.get_cost'], no); }
    await assert.rejects(go([...days, file], null), /teclado/); assert.deepEqual(calls, ['metadata.get_cost'], 'un programa no puede autorizar');
    for (const bad of ['', 'null', '-1', '{}']) { await assert.rejects(go([...days, file], 'AUTORIZO 0.00', bad), /costo válido/); assert.deepEqual(calls, ['metadata.get_cost']); }
    await assert.rejects(go([...days, fileURLToPath(new URL('../data/x.json', import.meta.url))], 'AUTORIZO 1.24'), /fuera del repositorio/); assert.equal(calls.length, 0);
    await assert.rejects(go(['2026-12-01', '2026-12-12'], ''), /anterior a hoy/); await assert.rejects(go(['2026-02-30', '2026-03-01'], ''), /Uso/);
    assert.equal(fs.readdirSync(dir).length, 0, 'sin autorización no se escribe nada');
    await assert.rejects(go([...days, file], 'AUTORIZO 125.01', '125.01'), /tope de 125/); assert.deepEqual(calls, ['metadata.get_cost'], 'el tope manda aunque se autorice');
    assert.equal(await go([...days, file], 'AUTORIZO 1.24'), 'descargado'); assert.deepEqual(calls, ['metadata.get_cost', 'timeseries.get_range']); assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).sessions[0].bars.length, 390); assert.ok(fs.existsSync(file + '.csv')); assert.ok(!said.join().includes(key));
    await assert.rejects(go([...days, file], 'AUTORIZO 1.24'), /Ya existe/); assert.equal(calls.length, 0, 'no se paga dos veces');
    await assert.rejects(go([...days, path.join(dir, 'b.json')], 'AUTORIZO 124.00', '124'), /tope de 125/, 'el tope suma las compras anteriores');
    assert.equal(await go(['2026-12-01', '2026-12-02', path.join(dir, 'c.json')], 'AUTORIZO 2.47'), 'descargado'); assert.equal(calls.length, 4); assert.equal(fs.readFileSync(path.join(dir, 'c.json.csv'), 'utf8').match(/ts_event/g).length, 1, 'una sola cabecera');
    let tries = 0; const waits = [], net = fail => run(days, { ledger, env: { DATABENTO_API_KEY: key }, now: Date.parse('2026-12-12T18:00:00Z'), log() {}, wait: async ms => { waits.push(ms); }, request: async () => { tries++; return fail(); } });
    assert.equal(await net(() => { if (tries < 3) throw new TypeError('fetch failed'); return { ok: true, text: async () => '1' }; }), 'consulta'); assert.deepEqual(waits, [2000, 4000], 'un corte de red se reintenta');
    tries = 0; await assert.rejects(net(() => { throw new TypeError('fetch failed'); }), /fetch failed/); assert.equal(tries, 5, 'no insiste sin fin');
    tries = 0; await assert.rejects(net(() => ({ ok: false, status: 402, text: async () => 'limite' })), /402/); assert.equal(tries, 1, 'un rechazo no se reintenta');
    fs.writeFileSync(ledger, '[{}]'); await assert.rejects(go(days, ''), /ya gastado/); assert.equal(calls.length, 0);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('Flujo real: operaciones, libro de 10 niveles y libro completo por minuto', async () => {
  const { flowReader, addFlow } = await import('../bridge/flujo.mjs'), open = Date.parse('2026-12-11T14:30:00Z'), ts = s => String(open + s * 1000) + '000000';
  const feed = (type, head, rows) => { const r = flowReader(type); r.start(open, false); r.line(head); rows.forEach(x => r.line(x)); return JSON.parse(JSON.stringify(r.end())); };
  const th = 'ts_recv,ts_event,rtype,publisher_id,instrument_id,action,side,depth,price,size,flags,ts_in_delta,sequence', t = (s, side, px, sz, a = 'T') => `${ts(s)},0,0,1,9,${a},${side},0,${px},${sz},0,0,1`;
  const tr = feed('trades', th, [t(1, 'B', '100.750000000', 3), t(2, 'A', '100.250000000', 5), t(59, 'N', '100', 7), t(60, 'A', '99.75', 2)]);
  assert.deepEqual(tr['570'], { c: [[100.75, 0, 3], [100.25, 5, 0]], x: 7, g: [100.25, 5, 'A'] }, 'lo que no trae lado no entra en el delta'); assert.deepEqual(tr['571'].c, [[99.75, 2, 0]]);
  assert.throws(() => feed('trades', 'a,b', ['1,2']), /columna/);
  const lv = Array.from({ length: 10 }, (_, i) => ['bid_px', 'ask_px', 'bid_sz', 'ask_sz', 'bid_ct', 'ask_ct'].map(n => `${n}_0${i}`)).flat().join(), row = (b, a) => Array.from({ length: 10 }, (_, i) => [b - i, a + i, i + 1, i + 2, 1, 2]).flat().join();
  const mb = feed('mbp-10', th + ',' + lv, [t(1, 'B', 101, 4) + ',' + row(100, 101), t(30, 'A', 101, 1, 'A') + ',' + row(99, 100), t(61, 'A', 101, 1, 'C') + ',' + row(98, 99)]);
  assert.equal(mb['570'].b.length, 10); assert.deepEqual(mb['570'].b[0], [99, 1, 1], 'la foto es la última del minuto'); assert.deepEqual(mb['571'].a[0], [99, 2, 2]); assert.deepEqual(mb['570'].c, [[101, 0, 4]]);
  const mh = 'ts_recv,ts_event,rtype,publisher_id,instrument_id,action,side,price,size,channel_id,order_id,flags,ts_in_delta,sequence', o = (s, a, side, px, sz, id) => `${ts(s)},0,160,1,9,${a},${side},${px},${sz},0,${id},0,0,1`;
  const book = feed('mbo', mh, [o(1, 'A', 'B', 100, 5, 1), o(2, 'A', 'B', 100, 2, 2), o(3, 'A', 'A', 101, 9, 3), o(4, 'C', 'B', 100, 3, 1), o(5, 'M', 'A', 102, 4, 3), o(6, 'M', 'B', 99, 8, 77), o(7, 'C', 'B', 98, 1, 999), o(8, 'T', 'A', 100, 2, 0), o(9, 'F', 'B', 100, 2, 2), o(10, 'C', 'B', 100, 2, 2), o(61, 'R', 'N', '', 0, 0)]);
  assert.deepEqual(book['570'].b, [[100, 2, 1], [99, 8, 1]], 'cancelación parcial, orden previa al tramo y ejecución'); assert.deepEqual(book['570'].a, [[102, 4, 1]]); assert.deepEqual(book['570'].o[0], [99, 8, 'B']); assert.deepEqual(book['570'].c, [[100, 2, 0]]); assert.deepEqual(book['571'].b, [], 'vaciar el libro');
  const os = await import('node:os'), path = await import('node:path'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-fl-')), bad = [];
  try { fs.writeFileSync(path.join(dir, 'flujo-2026-12-11.json'), JSON.stringify({ m: tr })); fs.writeFileSync(path.join(dir, 'flujo-2026-12-10.json'), '{roto');
    const d = addFlow({ sessions: [{ date: '2026-12-10' }, { date: '2026-12-11' }] }, dir, m => bad.push(m)); assert.equal(d.sessions[0].flow, undefined); assert.equal(d.sessions[1].flow['570'].x, 7); assert.equal(bad.length, 1);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('Databento: el flujo se pide por trozos y nunca se paga dos veces lo ya descargado', async () => {
  const { run, flowPieces } = await import('../bridge/databento.mjs'), os = await import('node:os'), path = await import('node:path');
  assert.deepEqual(flowPieces('2026-12-11', '2026-12-12', '09:45-10:30').map(p => [p.name, p.start, p.end]), [['0945-1000', '2026-12-11T14:45:00', '2026-12-11T15:00:00'], ['1000-1030', '2026-12-11T15:00:00', '2026-12-11T15:30:00']]);
  for (const bad of ['09:00-10:00', '10:00-09:30', '10-11', '15:00-16:30']) assert.throws(() => flowPieces('2026-12-11', '2026-12-11', bad), /horas/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nq-dbf-')), ledger = path.join(dir, 'gastos.json'); let calls = [], said = [], cut = 0;
  const csv = start => 'ts_recv,ts_event,rtype,publisher_id,instrument_id,action,side,depth,price,size,flags,ts_in_delta,sequence\n' + Date.parse(start + 'Z') + '000000,0,0,1,9,T,B,0,27000.25,3,0,0,1\n';
  const request = async (url, init) => { const cost = String(url).includes('get_cost'), q = cost ? new URL(url).searchParams : init.body; calls.push((cost ? 'costo ' : 'compra ') + q.get('start').slice(11, 16)); assert.equal(q.get('schema'), 'trades');
    if (!cost && q.get('start').includes('15:00') && cut-- > 0) return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('ts')); }, pull(c) { c.error(new TypeError('terminated')); } }));
    return new Response(cost ? '0.1' : csv(q.get('start'))); };
  const go = (typed, args = ['2026-12-11', '2026-12-11', dir, '--tipo', 'trades', '--horas', '09:30-10:30']) => { calls = []; said = []; return run(args, { ledger, env: {}, key: async () => 'db-secreta', now: Date.parse('2026-12-12T18:00:00Z'), log: x => said.push(x), ask: async () => typed, request, wait: async () => {} }); };
  try {
    assert.equal(await go('', ['2026-12-11', '2026-12-11', '--tipo', 'trades', '--horas', '09:30-10:30']), 'consulta'); assert.match(said[0], /0\.20 USD/); assert.deepEqual(fs.readdirSync(dir), []);
    assert.equal(await go('no'), 'rechazado'); assert.ok(!calls.some(c => c.startsWith('compra'))); await assert.rejects(go('', ['2026-12-11', '2026-12-11', '--tipo', 'otro']), /--tipo/);
    cut = 1; await assert.rejects(go('AUTORIZO 0.20'), /solo pedirá y cobrará lo que falta/); assert.deepEqual(calls.filter(c => c.startsWith('compra')), ['compra 14:30', 'compra 15:00'], 'a mitad de descarga no se reintenta');
    assert.equal(await go('AUTORIZO 0.10'), 'descargado'); assert.deepEqual(calls, ['costo 15:00', 'compra 15:00'], 'solo lo que falta');
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'flujo-2026-12-11.json'), 'utf8')); assert.deepEqual(Object.keys(j.m), ['570', '600']); assert.deepEqual(j.m['600'].c, [[27000.25, 0, 3]]);
    assert.equal(await go('AUTORIZO 0.10'), 'reutilizado'); assert.deepEqual(calls, []); assert.ok(!said.join().includes('secreta'));
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('Flujo real en la página: footprint, delta y límite de pérdida antes de entrar', () => {
  const src = fs.readFileSync(new URL('../src/flujo.js', import.meta.url), 'utf8'), sim = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const f = vm.runInNewContext(src.slice(0, src.indexOf('// Filas extra de la escalera')) + ';({flowDelta,flowFootprint})'), bars = [[570, 100, 104, 100, 104, 50], [571, 104, 105, 101, 101, 50]], flow = { 570: { c: [[103, 40, 5], [100, 5, 0]] } };
  const d = f.flowDelta(bars, 30, flow)[0]; assert.equal(d.delta, -40 - 50, 'real en un minuto y estimado en el otro'); assert.equal(d.real, 1); assert.equal(d.n, 2);
  assert.equal(f.flowFootprint(bars, 570, 30, 5, 24, flow).real, false, 'un tramo a medias no se llama real');
  { const b2 = [[570, 100, 104, 100, 104, 50], [575, 104, 105, 101, 101, 60]], m = f.flowFootprint(b2, 570, 30, 5, 24, { 570: { c: [[103, 40, 5], [100, 5, 0]] } }); assert.equal(m.mixed, true); assert.equal(m.cols.map(c => c.prov).join(), 'real,estimado'); assert.equal(m.cols[0].sell, 45); assert.equal(m.cols[0].buy, 5); assert.ok(Math.abs(m.cols[1].buy + m.cols[1].sell - 60) < 1e-9, 'la columna estimada conserva su volumen'); assert.equal(f.flowFootprint(b2, 570).mixed, false); } const fp = f.flowFootprint(bars, 570, 30, 5, 24, { ...flow, 571: { c: [[102, 1, 2]] } }); assert.equal(fp.real, true); assert.equal(fp.step, 1); assert.equal(fp.cols[0].sell, 46); assert.equal(fp.cols[0].buy, 7);
  const g = vm.runInNewContext(sim.slice(0, sim.indexOf('let SIM = null')) + ';({simOverLimit,simSessions})', {});
  assert.equal(g.simOverLimit(0, 0, 500, 5), null); assert.equal(g.simOverLimit(200, 0, 190, 5), null); assert.equal(g.simOverLimit(200, 0, 200, 5).total, 205); assert.equal(g.simOverLimit(200, 120, 100, 5).left, 80); assert.equal(g.simOverLimit(200, -50, 200, 5), null, 'lo ganado amplía el margen');
  const bs = Array.from({ length: 60 }, (_, i) => `${570 + i},1,2,1,2,3`); assert.ok(g.simSessions({ sessions: [{ date: 'a', bars: bs, flow }] })[0].flow); assert.ok(!('flow' in g.simSessions({ sessions: [{ date: 'a', bars: bs }] })[0]));
});

test('Panel en vivo: niveles, footprint, noticias y riesgo describen sin dar señales', async () => {
  const read = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), fl = read('flujo.js'), vi = read('vivo.js'), sim = read('sim.js');
  const v = vm.runInNewContext(fl.slice(0, fl.indexOf('// Filas extra de la escalera')) + fl.match(/const flowK = .*/)[0] + vi.slice(0, vi.indexOf('const vivoCfg')) + sim.slice(sim.indexOf('function simFlowAdd'), sim.indexOf('// Transmisión por WebSocket')) + ';({vivoBars,vivoAuction,vivoNear,vivoAt,vivoFootprint,vivoNews,vivoRoom,vivoPlan,vivoOffset,vivoShift,vivoN,simFlowAdd})'), J = x => JSON.parse(JSON.stringify(x));
  const T = 1796000100000 - 1796000100000 % 300000, bar = (m, p) => Object.assign([m, p, p + 2, p - 2, p, 10], { ts: T + (m - 570) * 60000 }), day = [bar(560, 50), ...Array.from({ length: 70 }, (_, i) => bar(570 + i, 100 + i % 3))];
  const a = v.vivoAuction(day); assert.equal(a.rth, true); assert.equal(a.lo, 98, 'lo anterior a las 9:30 no entra'); assert.ok(a.val < a.poc && a.poc < a.vah); assert.equal(v.vivoAuction(day.slice(0, 3)).rth, false); assert.equal(v.vivoAuction([]), null);
  assert.deepEqual(J(v.vivoNear([{ name: 'a', price: 110 }, { name: 'b', price: 110 }, { name: 'c', price: 90 }, { name: 'd', price: 80 }, { name: 'e', price: 120 }], 100, 1)), [{ name: 'a · b', price: 110, dist: 10 }, { name: 'c', price: 90, dist: -10 }]);
  const f = { since: 0, cvd: 0, mTs: 0, mDelta: 0, tape: [], hist: [] }, tr = (t, px, sz, side) => ({ coin: 'NQ', time: T + t * 1000, px, sz, side });
  v.simFlowAdd(f, [tr(-1860, 90, 9, 'B'), tr(1, 100.25, 3, 'A'), tr(2, 100.75, 4, 'B'), tr(70, 103, 5, 'B')], 'NQ'); assert.equal(Object.keys(f.fp).length, 2, 'se olvida lo de hace más de media hora'); assert.deepEqual(J(v.vivoAt(f.fp, 100.5, 1, T + 80000)), { sell: 3, buy: 4 });
  const p = v.vivoFootprint(f.fp, T + 80000); assert.equal(p.step, 1); assert.equal(p.cols.length, 1); assert.deepEqual(J(p.cols[0].cells.at(-1)), [3, 4]); assert.equal(p.cols[0].buy, 9); assert.equal(v.vivoFootprint({}, T), null);
  const cal = { updatedAt: new Date(T).toISOString(), events: [{ d: new Date(T + 20 * 60000).toISOString(), t: 'CPI' }] }, at = m => v.vivoNews(cal, T + m * 60000, 15, 10);
  assert.equal(at(0).state, 'libre'); assert.equal(at(0).next.mins, 20); assert.equal(at(6).state, 'pausa'); assert.equal(at(29).left, 1); assert.equal(at(31).state, 'libre'); assert.equal(at(60 * 40).state, 'viejo', 'un calendario viejo no dice «sin noticias»'); assert.equal(v.vivoNews({}, T, 15, 10).state, 'viejo');
  const r = v.vivoRoom(200, 0, 3, 2, 2.5); assert.deepEqual(J(r.rows.map(x => x.pts)), [32, 15.25, 9.75]); assert.equal(v.vivoRoom(200, 209.5, 2, 2, 2.5).rows[0].pts, 0); 
  assert.equal(v.vivoPlan(100, 90, 120, 2, 2, 2.5).risk, 45); assert.equal(v.vivoPlan(100, 110, 80, 1, 2, 2.5).gain, 37.5); assert.equal(v.vivoPlan(100, 110, 120, 1, 2, 2.5), null);
  assert.equal(v.vivoOffset(26322.5, 26402), -79.5); assert.equal(v.vivoOffset(263, 26402), null, 'a medio escribir'); assert.equal(v.vivoOffset(NaN, 26402), null); const sh = v.vivoShift([bar(570, 100)], { 5: { 100: [1, 2] } }, -10); assert.equal(sh.bars[0][4], 90); assert.equal(sh.bars[0].ts, T); assert.deepEqual(J(sh.fp), { 5: { 90: [1, 2] } });
  assert.deepEqual([0, 0.0021, 3, 12.4, 1500].map(v.vivoN), ['0', '0.0021', '3', '12', '1.5k']);
  const { addLater } = await import('../bridge/puente.mjs'), own = { sessions: [{ date: '2026-12-10' }] }; assert.equal(addLater(own, { sessions: [{ date: '2026-12-09' }, { date: '2026-12-11' }], sessionsES: [] }), 1); assert.equal(own.sessions.length, 2);
});

test('Complemento de Quantower: solo lee el mercado y solo envía a este equipo', () => {
  const src = ['Envio.cs', 'PuenteNQ.cs'].map(f => fs.readFileSync(new URL('../bridge/quantower/' + f, import.meta.url), 'utf8')).join('\n');
  // Core solo se permite para volver a pedir el símbolo tras reiniciar Quantower; cualquier otro uso (cuentas, órdenes) falla.
  assert.equal((src.match(/\bCore\b/g) || []).length, 1); assert.match(src, /Core\.Instance\.GetSymbol\(Instrumento\.CreateInfo\(\)\)/);
  assert.doesNotMatch(src.replace("Core.Instance.GetSymbol(Instrumento.CreateInfo())", ""), /PlaceOrder|ModifyOrder|CancelOrder|ClosePosition|\bAccount\b|\bCore\b|\.Positions|\.Orders/); assert.deepEqual([...src.matchAll(/https?:\/\/[^"\s]*/g)].map(m => m[0]), ['http://127.0.0.1:']);
});

test('Complemento de Quantower: una llamada que no vuelve no deja el envío parado', () => {
  const env = fs.readFileSync(new URL('../bridge/quantower/Envio.cs', import.meta.url), 'utf8');
  // El arnés ejecuta consultas bloqueadas mientras las cuatro colas siguen saliendo.
  assert.match(env, /hilo\.IsBackground = true; hilo\.Start\(\)/);assert.match(env,/Interlocked\.CompareExchange\(ref ocupado, 1, 0\)/);assert.doesNotMatch(env,/cola\.Clear\(\)/);assert.match(env,/X-NQA-Lote/);
});

test('Puente local: sirve solo los archivos de la página', async () => {
  const { staticFile } = await import('../bridge/puente.mjs');
  assert.ok(staticFile('/').file.endsWith('index.html')); assert.equal(staticFile('/data/market.json?x=1').type, 'application/json'); assert.ok(staticFile('/assets/logo.svg'));
  for (const bad of ['/../secreto.json', '/data/../../x.json', '/scripts/update.mjs', '/.git/config', '/data/%2e%2e/x.json', '/bridge/puente.mjs', '/data/x.exe', '/%E0%A4%A']) assert.equal(staticFile(bad), null, bad);
});

test('Auditoría: el progreso diario guarda su lección y el glosario queda ordenado', () => {
  const d = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8'); assert.match(d, /id: DY\.L\.id/); assert.match(d, /saved\.id === L\.id/);
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), stub = { addEventListener() {} };
  const { GLOSS } = vm.runInNewContext('var MARKET={};function lecciones(){};var $=()=>null;var cur={};var store={get:(k,d)=>d,set(){}};\n' + ['content1.js', 'content2.js', 'quiz.js', 'extras.js', 'content3.js', 'extras2.js', 'content4.js'].map(rd).join('\n') + '\n({ GLOSS })', { document: stub, window: stub, console });
  const names = GLOSS.map(g => g[0]); assert.equal(names.join('|'), [...names].sort((a, b) => a.localeCompare(b, 'es')).join('|')); assert.equal(new Set(names.map(n => n.toLowerCase())).size, names.length, 'sin términos repetidos');
  assert.ok(names.includes('VIX') && names.includes('Dark pool'));
});

test('F0: migra el contador y conserva la lección pendiente al insertar una en medio', () => {
  const source = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8');
  const { dyReconcile, dyComplete, DY_LEGACY_ORDER } = vm.runInNewContext(
    source + '\n({ dyReconcile, dyComplete, DY_LEGACY_ORDER })',
    { document: { addEventListener() {} }, GEN: { n4: [] } },
  );
  const ids = Array.from(DY_LEGACY_ORDER), expanded = [...ids.slice(0, 1), 'nueva', ...ids.slice(1)];
  const legacy = { n: 2, streak: 2, best: 4, last: '2026-11-27', days: ['2026-11-26', '2026-11-27'] };
  const migrated = dyReconcile(legacy, expanded);
  assert.deepEqual(Array.from(migrated.completed), ids.slice(0, 2));
  assert.deepEqual(Array.from(migrated.pending), [...ids.slice(2), 'nueva']);
  assert.equal(migrated.lastLesson, 'contrato');
  const drafted = dyReconcile(legacy, expanded, { id: 'datos', day: '2026-11-30', n: 2 }, '2026-11-30');
  assert.equal(drafted.pending[0], 'datos');
  assert.ok(drafted.pending.includes('ordenes'), 'anclar el borrador no descarta la lección antes pendiente');
  let state = dyReconcile(dyReconcile(legacy, ids), expanded);
  const completed = [];
  for (let i = 0; i < expanded.length - 2; i++) {
    const day = new Date(Date.UTC(2026, 10, 30 + i)).toISOString().slice(0, 10);
    const id = state.pending[0];
    completed.push(id);
    state = dyComplete(state, expanded, id, day);
    assert.equal(dyComplete(state, expanded, id, day), state, 'completar dos veces el mismo día no avanza');
  }
  assert.deepEqual(completed, [...ids.slice(2), 'nueva']);
  assert.equal(state.n, expanded.length);
  assert.equal(state.lastLesson, 'nueva');
  assert.deepEqual(Array.from(state.pending), expanded);
});

test('Práctica: el eje de precios se desplaza y se estira sin perder el centro', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8').replace(/\nfetch\("data\/replay\.json"\)[^\n]*\n?$/, '\n');
  const { simYView } = vm.runInNewContext(source + '\n({simYView})', { window: { addEventListener() {} }, document: {}, store: { get: (k, d) => d } });
  let v = simYView(110, 90, 0, 1); assert.equal(v.hi, 110); assert.equal(v.lo, 90);
  v = simYView(110, 90, 25, 1); assert.equal(v.hi, 135); assert.equal(v.lo, 115);
  v = simYView(110, 90, 0, 2); assert.equal(v.hi, 120); assert.equal(v.lo, 80);
  v = simYView(110, 90, -5, 100); assert.equal(v.hi - v.lo, 160, 'el estirado tiene tope');
  assert.match(source, /touchAction = "none"/); assert.match(source, /SIM\.yoff = pan\.yoff \+ dy \* pan\.unit/);
});

test('Datos guardados: un valor de otro tipo que el esperado se sustituye por el valor por defecto', () => {
  const source = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8'), line = source.split('\n').find(l => l.startsWith('const store ='));
  const mem = {}, store = vm.runInNewContext(line + '\nstore', { localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } } });
  mem.a = '42'; mem.b = '[1]'; mem.c = '{"x":1}'; mem.d = '{mal'; mem.e = '"texto"';
  assert.equal(JSON.stringify(store.get('a', [])), '[]'); assert.equal(JSON.stringify(store.get('b', {})), '{}');
  assert.equal(store.get('c', {}).x, 1); assert.equal(store.get('c', null).x, 1); assert.equal(store.get('d', 7), 7);
  assert.equal(store.get('e', {}).length, undefined); assert.equal(store.get('e', ''), 'texto'); assert.equal(store.get('nada', false), false);
  mem.f = '[1,null,"x",{"id":7},[2]]'; assert.equal(JSON.stringify(store.get('f', [])), '[{"id":7},[2]]', 'de una lista solo quedan los registros');
});

test('Diario: una operación con precio infinito o contratos desmedidos se rechaza', () => {
  const source = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  const tradeCalc = vm.runInNewContext(source.slice(source.indexOf('function tradeCalc'), source.indexOf('// Estadísticas del diario')) + ';tradeCalc');
  const t = { dir: 'long', c: 'MNQ', entry: 27000, stop: 26980, exit: 27040, qty: 1 };
  assert.equal(tradeCalc(t).r, 2); assert.ok(tradeCalc({ ...t, entry: '1e999', exit: '1e999' }).err); assert.ok(tradeCalc({ ...t, qty: 1e15 }).err); assert.equal(tradeCalc({ ...t, qty: 1000 }).err, undefined);
  assert.match(source, /isNaN\(Date\.parse\(t\.day\)\)/); assert.match(source, /have\.add\(String\(t\.id\)\)/);
});

test('Repaso espaciado: fallar programa para mañana y cada acierto en fecha lo aleja a 3 y 7 días', () => {
  const source = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  const cut = source.slice(source.indexOf('const SRS_DAYS'), source.indexOf('// Quien ya tenía fallos'));
  const { srsNext, srsDue } = vm.runInNewContext(cut + '\n({ srsNext, srsDue })');
  let e = srsNext(undefined, false, '2026-12-01'); assert.equal(e.due, '2026-12-02'); assert.equal(e.step, 0);
  assert.equal(srsNext(e, true, '2026-12-01').due, '2026-12-02', 'acertar antes de la fecha no cambia nada');
  e = srsNext(e, true, '2026-12-02'); assert.equal(e.due, '2026-12-05'); assert.equal(e.step, 1);
  e = srsNext(e, true, '2026-12-06'); assert.equal(e.due, '2026-12-13'); assert.equal(e.step, 2);
  assert.equal(srsNext(e, false, '2026-12-13').due, '2026-12-14', 'un fallo lo devuelve al principio');
  assert.equal(srsNext(e, true, '2026-12-13'), null, 'al tercer acierto en fecha sale de la lista');
  assert.equal(srsNext(undefined, true, '2026-12-01'), null, 'acertar algo que no estaba pendiente no lo apunta');
  assert.equal(srsDue({ a: { step: 0, due: '2026-12-03' }, b: { step: 1, due: '2026-12-01' }, c: { step: 0, due: '2026-12-09' }, d: 'roto' }, '2026-12-03').join(), 'b,a');
  assert.equal(srsNext({ step: 0, due: '2026-12-31' }, true, '2027-01-02').due, '2027-01-05', 'cruza el cambio de año');
});

test('Práctica: el resumen por grupo cuenta, promedia y suma bien', () => {
  const source = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const cut = source.slice(source.indexOf('function simGroups'), source.indexOf('const SIM_MIN_N'));
  const simGroups = vm.runInNewContext(cut + '\nsimGroups');
  const rows = [{ s: 'A', r: 2, t0: 575 }, { s: 'A', r: -1, t0: 610 }, { s: 'B', r: -1, t0: 615 }, { s: 'A', r: 0.5 }];
  const g = simGroups(rows, t => t.s), a = g.find(x => x.k === 'A'), b = g.find(x => x.k === 'B');
  assert.equal(a.n, 3); assert.equal(a.total, 1.5); assert.equal(a.exp, 0.5); assert.equal(Math.round(a.win * 100), 67);
  assert.equal(b.n, 1); assert.equal(b.win, 0); assert.equal(b.exp, -1);
  const h = simGroups(rows, t => (t.t0 ? Math.floor(t.t0 / 60) : null));
  assert.equal(h.length, 2, 'la operación sin hora queda fuera'); assert.equal(h.find(x => x.k === 10).n, 2); assert.equal(h.find(x => x.k === 9).total, 2);
  assert.equal(simGroups([], t => t.s).length, 0);
});

test('Copia completa: guarda solo las claves de la página y al leerla descarta lo ajeno', () => {
  const source = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  const cut = source.slice(source.indexOf('const BK_APP'), source.indexOf('// Resultado de una operación'));
  const { backupMake, backupRead } = vm.runInNewContext(cut + '\n({ backupMake, backupRead })');
  const mem = { 'nq2.daily': '{"n":3}', 'nq.done': '{"futuro":1}', 'otra.cosa': '"x"', 'nq2.rota': '{mal', 'token': '"secreto"' }, keys = Object.keys(mem);
  const bk = backupMake({ length: keys.length, key: i => keys[i], getItem: k => mem[k] }, '2026-12-01T00:00:00Z');
  assert.equal(Object.keys(bk.data).sort().join(), 'nq.done,nq2.daily');
  const withCode = { ...mem, 'nq2.sync': '{"code":"ABCDEFGH23456789"}' }, kc = Object.keys(withCode);
  assert.equal('nq2.sync' in backupMake({ length: kc.length, key: i => kc[i], getItem: k => withCode[k] }, '').data, false, 'el código personal no sale en la copia');
  assert.equal('nq2.sync' in backupRead({ app: 'nq-academy', data: { 'nq2.daily': { n: 1 }, 'nq2.sync': { code: 'X' } } }), false, 'ni entra desde un archivo'); assert.equal(bk.data['nq2.daily'].n, 3); assert.equal(bk.app, 'nq-academy'); assert.equal(backupRead({ app: 'nq-' + 'flow-academy', data: { 'nq2.daily': { n: 7 } } })['nq2.daily'].n, 7, 'las copias con el nombre anterior siguen sirviendo');
  const back = backupRead(JSON.parse(JSON.stringify({ ...bk, data: { ...bk.data, 'evil': 1, '__proto__x': 2, 'nq2.nulo': null, 'nq2.srs': { a: 1 } } })));
  assert.equal(Object.keys(back).sort().join(), 'nq.done,nq2.daily,nq2.srs');
  assert.throws(() => backupRead({ app: 'otro', data: { 'nq2.daily': 1 } })); assert.throws(() => backupRead({ app: 'nq-academy', data: [] })); assert.throws(() => backupRead({ app: 'nq-academy', data: { ajeno: 1 } })); assert.throws(() => backupRead(null));
});

test('Diario: exportar la copia completa, cancelarla y restaurarla en un almacenamiento aislado', async () => {
  const diary = fs.readFileSync(new URL('../src/diario-import.js', import.meta.url), 'utf8') + ';' + fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8') + ';' + fs.readFileSync(new URL('../src/dia.js', import.meta.url), 'utf8');
  const sim = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const helpers = sim.slice(sim.indexOf('function simWinCI'), sim.indexOf('const SIM_MIN_N'));
  function profile(initial) {
    const localStorage = Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
    Object.defineProperties(localStorage, {
      length: { get: () => Object.keys(localStorage).length },
      key: { value: i => Object.keys(localStorage)[i] },
      getItem: { value: k => localStorage[k] ?? null },
      setItem: { value: (k, v) => { localStorage[k] = v; } },
      removeItem: { value: k => { delete localStorage[k]; } }
    });
    const handlers = new Map();
    const nodes = new Map();
    const state = { confirmed: false, reloads: 0, download: null };
    const $ = selector => {
      if (!nodes.has(selector)) {
        nodes.set(selector, {
          addEventListener: (type, callback) => handlers.set(selector + type, callback),
          querySelectorAll: () => []
        });
      }
      return nodes.get(selector);
    };
    vm.runInNewContext(helpers + diary + '\ndiario()', {
      $, localStorage, CAL: {}, m2: n => n.toFixed(2), esc: String, Blob,
      store: { get: (k, defaultValue) => JSON.parse(localStorage.getItem(k)) ?? defaultValue },
      document: { createElement: () => ({ click() {} }) },
      URL: { createObjectURL: blob => { state.download = blob; return 'blob:prueba'; } },
      setTimeout() {},
      confirm: () => state.confirmed,
      location: { reload: () => { state.reloads++; } }
    });
    return {
      state,
      snapshot: () => Object.fromEntries(Object.entries(localStorage).map(([k, v]) => [k, JSON.parse(v)])),
      export: () => { handlers.get('#j-allclick')(); return state.download; },
      restore: async file => {
        handlers.get('#j-impchange')({ target: { files: [file] } });
        await new Promise(setImmediate);
      }
    };
  }
  const sample = {
    'nq.done': { futuro: true },
    'nq2.daily': { n: 1, streak: 1 },
    'nq2.srs': { pregunta: { step: 0, due: '2026-12-02' } },
    'nq2.strategy': { c: 'MNQ', goal: 125 },
    'nq2.journal': [{ id: 1, day: '2026-12-01', time: '09:40', c: 'MNQ', dir: 'long', setup: 'Otro', entry: 100, stop: 90, exit: 110, qty: 1 }],
    'nq2.paper': [{ id: 2, c: 'MNQ', dir: 'long', entry: 100, stop: 90, exit: 110, qty: 1, cond: ['vwap', 'nivel'], note: 'cierre manual' }]
  };
  const source = profile(sample);
  const previous = { 'nq2.check': { day: '', items: {} }, externo: 'se conserva' };
  const target = profile(previous);
  const file = source.export();
  await target.restore(file);
  assert.deepEqual(target.snapshot(), previous);
  assert.equal(target.state.reloads, 0);
  target.state.confirmed = true;
  await target.restore(file);
  assert.deepEqual(target.snapshot(), { ...sample, externo: 'se conserva' });
  assert.equal(target.state.reloads, 1);
  assert.deepEqual(source.snapshot(), sample);
});

test('Sin conexión: red primero, copia guardada si falla, y lo ajeno no se intercepta', async () => {
  const store = new Map(), handlers = {};
  const cache = { put: async (k, v) => { store.set(typeof k === 'string' ? k : k.url, v); }, add: async () => {} };
  const caches = { open: async () => cache, match: async k => store.get(typeof k === 'string' ? k : k.url), keys: async () => [] };
  let online = true;
  const res = body => ({ ok: true, type: 'basic', body, clone() { return res(body); } });
  const ctx = { self: { location: new URL('https://maikolv.github.io/nq-academy/sw.js'), addEventListener: (n, f) => { handlers[n] = f; }, skipWaiting() {}, clients: { claim() {} } }, caches, URL, Response: { error: () => ({ ok: false, error: true }) }, Promise,
    fetch: async r => { if (!online) throw new Error('sin red'); return res('red:' + r.url); } };
  vm.runInNewContext(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), ctx);
  const ask = async (url, extra = {}) => { let out; handlers.fetch({ request: { method: 'GET', url, mode: 'cors', ...extra }, respondWith: p => { out = p; } }); return out && (await out); };
  const page = 'https://maikolv.github.io/nq-academy/data/market.json';
  assert.equal((await ask(page + '?t=1')).body, 'red:' + page + '?t=1'); await new Promise(r => setTimeout(r, 5));
  online = false;
  assert.equal((await ask(page + '?t=2')).body, 'red:' + page + '?t=1', 'sin red sirve la copia, sin importar el parámetro');
  assert.equal((await ask('https://maikolv.github.io/nq-academy/data/nunca.json')).error, true);
  assert.equal(await ask('https://api.hyperliquid.xyz/info'), undefined, 'los precios en vivo no pasan por el servicio');
  assert.equal(await ask(page, { method: 'POST' }), undefined);
});

test('Mi estrategia: la comisión y el deslizamiento bajan la esperanza y suben el acierto mínimo', () => {
  const src = fs.readFileSync(new URL('../src/estrategia.js', import.meta.url), 'utf8');
  const strategyPlan = vm.runInNewContext(src.slice(src.indexOf('function strategyPlan'), src.indexOf('function stratContext')) + ';strategyPlan');
  const s = { goal: 600, maxLoss: 300, c: 'MNQ', risk: 100, stopMode: 'fijo', stopPts: 20, rr: 2, win: 45, maxTrades: 5 };
  const free = strategyPlan(s, 2, 60, 50000), paid = strategyPlan(s, 2, 60, 50000, 2);
  assert.equal(free.qty, 2); assert.equal(free.riskUsd, 80); assert.equal(Math.round(free.exp), 28); assert.equal(free.beWin.toFixed(1), '33.3');
  assert.equal(paid.costUsd, 4); assert.equal(Math.round(paid.exp), 24); assert.equal(paid.beWin.toFixed(1), '35.0'); assert.equal(paid.tradesToGoal, 25); assert.equal(free.tradesToGoal, 22);
  assert.equal(paid.winsToGoal, 4); assert.equal(strategyPlan({ ...s, win: 34 }, 2, 60, 50000, 2).tradesToGoal, Infinity, 'con 34 % ya no compensa los costes');
});
test('Práctica: el intervalo de aciertos y el veredicto frente al mínimo para no perder', () => {
  const src = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const { simWinCI, simEdge } = vm.runInNewContext(src.slice(src.indexOf('function simWinCI'), src.indexOf('// Agrupa operaciones')) + '\n({ simWinCI, simEdge })');
  const ci = simWinCI(5, 10); assert.equal(ci.p, 0.5); assert.equal(ci.lo.toFixed(3), '0.237'); assert.equal(ci.hi.toFixed(3), '0.763'); assert.equal(simWinCI(0, 0), null);
  const few = simEdge([2, -1, 2, -1, -1, 2]); assert.equal(few.be.toFixed(3), '0.333'); assert.equal(few.state, 'duda'); assert.ok(few.need > 6);
  const many = simEdge([...Array(70).fill(2), ...Array(30).fill(-1)]); assert.equal(many.state, 'sobre');
  const bad = simEdge([...Array(20).fill(1), ...Array(80).fill(-1)]); assert.equal(bad.state, 'bajo'); assert.equal(bad.be, 0.5);
  assert.equal(simEdge([1, 2, 3]), null, 'sin pérdidas no hay mínimo que calcular'); assert.equal(simEdge([]), null);
});

test('Práctica: resultados con y sin cada condición marcada al entrar', () => {
  const src = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
  const simByCond = vm.runInNewContext(src.slice(src.indexOf('function simByCond'), src.indexOf('// Intervalo de Wilson')) + ';simByCond');
  const rows = [{ r: 2, cond: ['vwap', 'nivel'] }, { r: -1, cond: ['vwap'] }, { r: 2, cond: ['vwap'] }, { r: -1, cond: [] }, { r: -1, cond: ['nivel'] }, { r: 5 }];
  const g = simByCond(rows, [['vwap', 'VWAP'], ['nivel', 'Nivel'], ['x', 'Nunca']]), v = g[0], n = g[1], x = g[2];
  assert.equal(v.on.n, 3); assert.equal(v.on.exp, 1); assert.equal(Math.round(v.on.win * 100), 67); assert.equal(v.off.n, 2); assert.equal(v.off.exp, -1); assert.equal(v.off.win, 0);
  assert.equal(n.on.n, 2); assert.equal(n.on.exp, 0.5); assert.equal(n.off.n, 3);
  assert.equal(x.on.n, 0); assert.equal(x.on.exp, 0); assert.equal(x.off.n, 5, 'la operación antigua sin casillas no cuenta en ningún lado');
});

test('Agenda del taller: 20 sesiones de lunes a viernes, del 4 al 29 de enero', () => {
  const src = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  const { agendaDate, AGENDA } = vm.runInNewContext(src.slice(src.indexOf('const AGENDA'), src.indexOf('function agendaHtml')) + '\n({ agendaDate, AGENDA })');
  assert.equal(agendaDate(1), '2027-01-04'); assert.equal(agendaDate(5), '2027-01-08'); assert.equal(agendaDate(6), '2027-01-11'); assert.equal(agendaDate(7), '2027-01-12');
  assert.equal(agendaDate(11), '2027-01-18'); assert.equal(agendaDate(15), '2027-01-22'); assert.equal(agendaDate(20), '2027-01-29');
  for (let i = 1; i <= 20; i++) { const wd = new Date(agendaDate(i) + 'T12:00:00Z').getUTCDay(); assert.ok(wd >= 1 && wd <= 5, 'sesión ' + i + ' cae en día hábil'); }
  assert.equal(AGENDA.weeks.length, 4); assert.equal(Object.keys(AGENDA.due).join(), '7,11,15,20');
});

test('Código personal: se genera con 16 caracteres sin ambiguos y se reconoce aunque se escriba con guiones o minúsculas', () => {
  const src = fs.readFileSync(new URL('../src/sync.js', import.meta.url), 'utf8');
  const { syncNewCode, syncParse, syncShow } = vm.runInNewContext(src.slice(src.indexOf('const SYNC_ABC'), src.indexOf('const syncState')) + '\n({ syncNewCode, syncParse, syncShow })');
  const code = syncNewCode(Uint8Array.from({ length: 16 }, (_, i) => i * 17 + 3));
  assert.match(code, /^[A-HJ-NP-Z2-9]{16}$/); assert.equal(syncParse(code), code);
  assert.equal(syncShow('ABCDEFGH23456789'), 'ABCD-EFGH-2345-6789'); assert.equal(syncParse(' abcd-efgh 2345-6789 '), 'ABCDEFGH23456789');
  assert.equal(syncParse('ABCD'), ''); assert.equal(syncParse('ABCDEFGH2345678901'), ''); assert.equal(syncParse('ABCDEFGH2345678!0'), '', 'el 0 no forma parte del alfabeto'); assert.equal(syncParse(null), '');
  assert.notEqual(syncNewCode(new Uint8Array(16).fill(1)), syncNewCode(new Uint8Array(16).fill(2)));
  assert.doesNotMatch(src, /service_role|sb_secret_/, 'en la página solo va la clave publicable');
});

test('Directos: cuando el cargado termina, se elige su relevo; si sigue vivo, no se toca', () => {
  const src = fs.readFileSync(new URL('../src/sesion.js', import.meta.url), 'utf8');
  const monNext = vm.runInNewContext(src.slice(src.indexOf('function monNext'), src.indexOf('// La lista de directos cambió')) + ';monNext');
  const v = (id, t, live) => ({ id, t, live }), G = 'NQ/NDX Live | Gamma (GEX) + Order Flow', H = 'NQ & ES BOOKMAP LIVE | Heatmap', X = 'XAUUSD BOOKMAP LIVE | Heatmap';
  const prev = [v('aaaaaaaaaaa', G, true), v('bbbbbbbbbbb', H, true)];
  assert.equal(monNext('aaaaaaaaaaa', prev, prev), null, 'sigue en vivo');
  assert.equal(monNext('aaaaaaaaaaa', prev, [v('aaaaaaaaaaa', G, false), v('ccccccccccc', G, true), v('bbbbbbbbbbb', H, true)]), 'ccccccccccc', 'mismo título relanzado');
  assert.equal(monNext('bbbbbbbbbbb', prev, [v('ddddddddddd', X, true), v('eeeeeeeeeee', 'NQ BOOKMAP | heatmap nuevo', true)]), 'eeeeeeeeeee', 'mismo tipo y mismo índice antes que oro');
  assert.equal(monNext('bbbbbbbbbbb', prev, [v('ddddddddddd', X, true)]), 'ddddddddddd', 'a falta de NQ, el mismo tipo');
  assert.equal(monNext('aaaaaaaaaaa', prev, [v('ddddddddddd', X, true)]), null, 'no hay relevo de gamma: no se cambia');
  assert.equal(monNext('zzzzzzzzzzz', prev, [v('ccccccccccc', G, true)]), null, 'un directo desconocido no se sustituye a ciegas');
  assert.equal(monNext('aaaaaaaaaaa', prev, [v('mal', G, true), null]), null);
});

test('Tamaño rápido: contratos por riesgo, recorte por condiciones y por límite diario, y reparto por partes', () => {
  const src = fs.readFileSync(new URL('../src/ui2.js', import.meta.url), 'utf8');
  const quickSize = vm.runInNewContext(src.slice(src.indexOf('function quickSize'), src.indexOf('const QUICK_VAL')) + ';quickSize');
  let r = quickSize({ budget: 100, stopPts: 20, val: 2, cost: 2, mult: 1, parts: 1, left: null });
  assert.equal(r.per, 42); assert.equal(r.n, 2); assert.equal(r.risk, 84); assert.equal(r.split.join(), '2'); assert.equal(r.capped, false);
  r = quickSize({ budget: 300, stopPts: 20, val: 2, cost: 0, mult: 1, parts: 3, left: null }); assert.equal(r.n, 7); assert.equal(r.split.join('+'), '3+2+2'); assert.ok(r.risk <= 300);
  r = quickSize({ budget: 300, stopPts: 20, val: 2, cost: 0, mult: 0.5, parts: 2, left: null }); assert.equal(r.base, 7); assert.equal(r.n, 3); assert.equal(r.split.join('+'), '2+1');
  r = quickSize({ budget: 100, stopPts: 20, val: 2, cost: 0, mult: 1, parts: 1, left: 45 }); assert.equal(r.n, 1); assert.equal(r.capped, true); assert.equal(r.eff, 45);
  assert.equal(quickSize({ budget: 100, stopPts: 20, val: 2, cost: 0, mult: 1, parts: 1, left: -230 }).n, 0, 'pasado el límite diario no cabe nada');
  assert.equal(quickSize({ budget: 100, stopPts: 20, val: 20, cost: 0, mult: 1, parts: 2, left: null }).split.length, 0, 'un NQ con stop de 20 puntos no cabe en $100');
  assert.equal(quickSize({ budget: 100, stopPts: 20, val: 2, cost: 0, mult: 0, parts: 1, left: null }).n, 0);
  assert.ok(quickSize({ budget: 0, stopPts: 20, val: 2, mult: 1 }).err); assert.ok(quickSize({ budget: 100, stopPts: 0, val: 2, mult: 1 }).err);
  assert.equal(quickSize({ budget: 1000, stopPts: 10, val: 2, cost: 0, mult: 1, parts: 9, left: null }).split.length, 3, 'como mucho tres partes');
});

test('Actualizador: se repite dentro de la sesión y no pierde datos si otro empuja a la vez', () => {
  const y = fs.readFileSync(new URL('../.github/workflows/update.yml', import.meta.url), 'utf8');
  assert.match(y, /while :; do/); assert.match(y, /sleep 840/); assert.match(y, /timeout-minutes: 345/); assert.match(y, /git pull -q --rebase/);
  assert.match(y, /\[ "\$hora" -lt 13 \] \|\| \[ "\$hora" -ge 20 \]/); assert.doesNotMatch(y, /sb_secret_|service_role/);
  assert.doesNotMatch(fs.readFileSync(new URL('../src/sesion.js', import.meta.url), 'utf8'), /live_stream\?channel/, 'el reproductor que no cargaba no se publica');
});

test('Calendario al payout en cuenta fondeada: metas, límite proporcional, precaución y prioridad', () => {
  const src = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  const { payoutPlan, payoutLoss, payoutMarks } = vm.runInNewContext(src.slice(src.indexOf('const PAYOUT_DEF'), src.indexOf('function payoutHtml')) + ';({payoutPlan,payoutLoss,payoutMarks})');
  const cfg = { start: '2026-12-23', recover: 0, pass: 0, payout: 2000, payDaily: 400, payMax: 2000, warn: [1, 5], prioFrom: '2027-01-04', prioTo: '2027-01-08' };
  const p = payoutPlan(cfg, { '2026-12-23': -126 }, '2026-12-23'), left = p.days.filter(d => d.target != null);
  assert.equal(p.funded, true); assert.equal(left.map(d => d.date.slice(5) + ':' + d.phase + ':' + d.target).join(), '12-24:2:400,12-28:2:400,12-29:2:400,12-30:2:400,12-31:2:400,01-04:2:126');
  assert.equal(payoutPlan(cfg, { '2026-12-23': -126, '2026-12-24': 110 }, '2026-12-24').eff, 1, 'un día de $100 cuenta aunque el saldo siga bajo el inicial');
  assert.equal(payoutLoss(left[0], p.c, 200, 874), 200); assert.equal(payoutLoss(left[5], p.c, 200, 874), 63); assert.equal(payoutLoss(left[0], p.c, 200, 90), 90, 'nunca más que el colchón'); assert.equal(payoutLoss(left[0], p.c, 200, -5), 0);
  const m = d => { const k = payoutMarks(d, p.c); return (k.warn ? 'w' : '') + (k.prio ? 'p' : ''); };
  assert.equal(['2026-12-28', '2026-12-30', '2027-01-01', '2027-01-04', '2027-01-06', '2027-01-08', '2027-01-11'].map(m).join(), 'w,,,wp,p,wp,w');
  assert.equal(payoutPlan({}, {}, '2026-12-04').funded, false);
  const low = payoutPlan({ ...cfg, lowDaily: 100 }, { '2026-12-23': -126 }, '2026-12-23'), meta = low.days.filter(d => d.target != null);
  assert.equal(meta.map(d => d.date.slice(5) + ':' + d.target).join(), '12-24:100,12-28:100,12-29:100,12-30:100,12-31:100,01-04:400,01-05:400,01-06:400,01-07:400,01-08:26', 'poco antes de la prioridad y la meta normal dentro de ella');
  assert.equal(payoutLoss(meta[0], low.c, 200, 874), 50); assert.equal(payoutLoss(meta[5], low.c, 200, 874), 200);
});
test('Calendario al payout: tres tramos, días hábiles, días efectivos, ritmo propio del payout y semanas', () => {
  const src = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  const { payoutPlan, payoutNextDay, payoutWeeks, payoutCushion, payoutChoices } = vm.runInNewContext(src.slice(src.indexOf('const PAYOUT_DEF'), src.indexOf('function payoutHtml')) + ';({payoutPlan,payoutNextDay,payoutWeeks,payoutCushion,payoutChoices})');
  assert.equal(JSON.stringify(payoutChoices({ recover: 573.5 }, { '2026-12-07': 685, '2026-12-14': -428.5 }, '2026-12-14')), JSON.stringify([{ daily: 200, days: 8, end: '2026-12-24' }, { daily: 350, days: 5, end: '2026-12-21' }, { daily: 500, days: 4, end: '2026-12-18' }]));
  assert.equal(payoutChoices({}, { '2026-12-07': 1750 }, '2026-12-08')[0].days, 0, 'evaluación ya completa');
  assert.equal(payoutCushion({ recover: 573.5 }, 843, 200), null, 'sin piso no hay colchón');
  { const k = payoutCushion({ size: 25000, recover: 573.5, floor: 24270 }, 843, 200); assert.equal(k.bal, 25269.5); assert.equal(k.room, 999.5); assert.equal(k.cls, 'up');
    assert.equal(payoutCushion({ recover: 573.5, floor: 24270 }, 220, 200).cls, 'am', 'caben menos de dos pérdidas diarias'); assert.equal(payoutCushion({ recover: 573.5, floor: 24270 }, 0, 200).cls, 'down'); }
  assert.equal(payoutNextDay('2026-12-04'), '2026-12-07', 'salta el fin de semana'); assert.equal(payoutNextDay('2026-12-24'), '2026-12-28', 'salta Navidad y el fin de semana');
  let p = payoutPlan({}, {}, '2026-12-04');
  assert.equal(p.days.map(d => d.target).join(), '350,350,350,350,350,350,350,350,350,350,250'); assert.equal(p.days[0].date, '2026-12-07'); assert.equal(p.end, '2026-12-21');
  assert.equal(p.days.map(d => d.phase).join(''), '00111' + '2'.repeat(6)); assert.equal(p.days[1].cross, true); assert.equal(p.days[0].cross, false); assert.equal(p.left, 3750); assert.equal(p.c.payout * p.c.share, 1000); assert.equal(p.c.payMax, 350); assert.equal(payoutPlan({ payDaily: 400, payMax: 350 }, {}, '2026-12-04').c.payMax, 400, 'el tope nunca queda por debajo del mínimo');
  const w = payoutWeeks(p.days); assert.equal(w.length, 3); assert.equal(w[0][0].date, '2026-12-07'); assert.equal(w[2][4].date, '2026-12-25'); assert.equal(w[2][4].day, null, 'Navidad queda vacía'); assert.equal(w[2][0].day.target, 250); assert.equal(w[2][1].day, null);
  { const cal = JSON.parse(fs.readFileSync(new URL('../data/holidays.json', import.meta.url), 'utf8')), work = vm.runInNewContext(src.slice(src.indexOf('const PAYOUT_DEF'), src.indexOf('function payoutHtml')) + ';payoutWork');
    assert.equal(work('2026-12-24', cal), true, 'cierre anticipado: hay sesión por la mañana'); assert.equal(work('2026-12-25', cal), false); assert.equal(work('2027-01-01', cal), false);
    assert.equal(work('2027-03-26', cal), false, 'Viernes Santo'); assert.equal(work('2027-12-24', cal), false, 'Navidad observada en viernes'); assert.equal(work('2027-03-25', cal), true); assert.equal(work('2026-12-26', cal), false, 'sábado');
    assert.equal(work('2030-12-25', cal), false, 'fuera de la cobertura siguen Navidad y Año Nuevo'); assert.equal(work('2030-12-24', cal), true); }
  { const q = payoutPlan({}, { '2026-12-07': 350, '2026-12-08': 120, '2026-12-09': -203 }, '2026-12-05'); assert.equal(q.days.filter(d => d.target != null)[0].date, '2026-12-10', 'un día con resultado no se repite como meta'); assert.equal(new Set(q.days.map(d => d.date)).size, q.days.length); }
  assert.equal(payoutWeeks([]).length, 0); assert.equal(payoutWeeks([{ date: '2026-12-09' }])[0][0].date, '2026-12-07', 'la semana empieza en lunes');
  assert.equal(payoutPlan({ payDaily: 100 }, {}, '2026-12-04').projected, 25, 'al mínimo de $100 el payout son 20 días');
  assert.equal(payoutPlan({ recover: 500, daily: 300 }, {}, '2026-12-04').days[1].cross, true, 'el día que cruza de recuperar a evaluación se marca');
  p = payoutPlan({}, { '2026-12-04': -415, '2026-12-07': 350, '2026-12-08': -200 }, '2026-12-08');
  assert.equal(p.cum, 150, 'lo anterior al primer día no cuenta'); assert.equal(p.phases[0].left, 350); assert.equal(p.days[2].date, '2026-12-09'); assert.equal(p.days.filter(d => d.actual != null).length, 2);
  assert.equal(p.days.filter(d => d.target != null).reduce((s, d) => s + d.target, 0), 3600, 'lo proyectado cubre justo lo que falta');
  p = payoutPlan({}, { '2026-12-07': 1750, '2026-12-08': 120, '2026-12-09': 60, '2026-12-10': 400 }, '2026-12-10');
  assert.equal(p.eff, 2, 'solo cuentan los días de $100 o más dentro del tramo del payout'); assert.equal(p.phases[2].done, 580); assert.equal(p.projected, 5); assert.equal(p.days.filter(d => d.target != null).map(d => d.target).join(), '350,350,350,350,20', 'los días que quedan suman justo lo que falta'); assert.equal(payoutPlan({ recover: 0, pass: 0, payout: 400 }, {}, '2026-12-04').days.map(d => d.target).join(), '100,100,100,100,100', 'si con la meta exacta no salen los 5 días efectivos, reparte');
  p = payoutPlan({}, { '2026-12-07': 1750, '2026-12-08': 2000 }, '2026-12-08');
  assert.equal(p.left, 0); assert.equal(p.projected, 4, 'con el dinero hecho aún faltan días efectivos'); assert.ok(p.days.filter(d => d.target != null).every(d => d.target === 100));
  p = payoutPlan({ start: 'x', daily: 0, payDaily: 0, recover: -5 }, { '2026-12-07': -300 }, '2026-12-07');
  assert.equal(p.c.start, '2026-12-07'); assert.equal(p.c.payDaily, 350); assert.equal(p.phases[0].left, 300); assert.ok(p.projected > 0 && p.projected < 500);
  assert.match(src, /id="d-pay"/); assert.match(src, /id="py-cal"/); assert.match(src, /py-paymax/); assert.match(src, /al llegar al tope, el día se cierra/); assert.match(src, /no dice si operar ni garantiza/);
});

test('Sincronización: la carga automática espera a que exista el almacén', () => {
  const src = fs.readFileSync(new URL('../src/sync.js', import.meta.url), 'utf8');
  assert.match(src, /setTimeout\(async \(\) => \{\s+const s = syncState\(\)/); assert.doesNotMatch(src, /\n\(async \(\) => \{\s+const s = syncState\(\)/);
});

test('Terminal: escalera de niveles con pivotes, semana anterior y números redondos, ordenada y con distancias', () => {
  const src = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  const { dayLevels, levelsHtml } = vm.runInNewContext(src.slice(src.indexOf('function dayLevels'), src.indexOf('function tpsl() {')) + ';({dayLevels,levelsHtml})', { m2: x => Number(x).toFixed(2) });
  const m = { date: '2026-12-04', last: 26925, high: 27737, low: 26818.75, prevHigh: 27792.75, prevLow: 27012, prevClose: 27655.75, atr14: 995, previousWeek: { start: '2026-11-23', end: '2026-11-29', high: 27137, low: 25027.5 } };
  const L = dayLevels(m), by = n => L.find(l => l.name === n);
  assert.equal(by('Pivote').price, 27160.25); assert.equal(by('Resistencia 1').price, 27501.75); assert.equal(by('Soporte 1').price, 26583.5); assert.equal(by('Punto medio del día').price, 27278);
  assert.equal(by('Número redondo de arriba').price, 27000); assert.equal(by('Número redondo de abajo').price, 26500); assert.equal(by('Mínimo del día').dist, -106.25); assert.equal(by('Cierre').dist, 0);
  assert.ok(L.every((l, i) => !i || L[i - 1].price >= l.price), 'de arriba abajo'); assert.equal(L.length, 16);
  assert.equal(dayLevels({ ...m, last: 27000 }).find(l => l.name === 'Número redondo de arriba').price, 27500, 'en un número redondo exacto, los vecinos son los siguientes');
  assert.equal(dayLevels({ ...m, last: 27000 }).find(l => l.name === 'Número redondo de abajo').price, 26500);
  assert.equal(dayLevels({ ...m, previousWeek: null, prevHigh: 0 }).length, 13, 'sin dato no hay fila'); assert.equal(dayLevels({}).length, 0); assert.equal(dayLevels(null).length, 0); assert.equal(levelsHtml({}), '');
  { const far = levelsHtml({ ...m, atr14: 300 }), none = levelsHtml({ ...m, atr14: 0 }); assert.match(far, /Del rango medio/); assert.match(far, /data-far/, 'lo que queda a más de un rango medio se atenúa'); assert.match(far, /[0-9]+ %/); assert.doesNotMatch(none, /<th>Del rango medio|data-far/, 'sin rango medio no hay columna'); }
  const h = levelsHtml(m); assert.match(h, /27160\.25/); assert.match(h, /No son órdenes ni señales/); assert.match(h, /−106\.25 pts/); assert.match(h, /\$212\.50/);
});

test('Sesión por dentro: perfil de volumen, subasta, delta y footprint estimados, y niveles de gamma propios', () => {
  const src = fs.readFileSync(new URL('../src/flujo.js', import.meta.url), 'utf8');
  const f = vm.runInNewContext(src.slice(0, src.indexOf('// Filas extra de la escalera')) + ';({flowNiceStep,volProfile,flowAuction,flowBuyFrac,flowDelta,flowFootprint,gammaLevels})');
  assert.equal(f.flowNiceStep(918), 25); assert.equal(f.flowNiceStep(300), 10); assert.equal(f.flowNiceStep(30, 24), 2); assert.equal(f.flowNiceStep(0), 0.25);
  // minuto, apertura, máximo, mínimo, cierre, volumen
  const bars = [[570, 100, 109, 100, 108, 100], [571, 108, 119, 110, 118, 300], [572, 118, 119, 110, 111, 600], [573, 111, 129, 120, 128, 100]];
  const p = f.volProfile(bars, 10);
  assert.equal(p.total, 1100); assert.equal(p.rows.map(r => r.price).join(), '120,110,100'); assert.equal(p.rows.map(r => r.vol).join(), '100,900,100');
  assert.equal(p.poc, 115); assert.equal(p.vah, 120); assert.equal(p.val, 110, 'el POC solo ya reúne más del 70 %');
  const wide = f.volProfile([[570, 0, 9, 0, 5, 100], [571, 0, 19, 10, 15, 100], [572, 0, 29, 20, 25, 300], [573, 0, 39, 30, 35, 100], [574, 0, 49, 40, 45, 100]], 10);
  assert.equal(wide.poc, 25); assert.equal(wide.vah - wide.val, 30, 'el área de valor crece desde el POC hasta el 70 %'); assert.equal(f.volProfile([[570, 1, 2, 1, 2, 0]], 1), null);
  assert.equal(f.volProfile([[570, 100, 129, 100, 120, 300]], 10).rows.every(r => r.vol === 100), true, 'el volumen de una vela se reparte por igual entre los escalones que tocó');
  assert.equal(f.flowBuyFrac([0, 0, 110, 100, 110, 1]), 1); assert.equal(f.flowBuyFrac([0, 0, 110, 100, 100, 1]), 0); assert.equal(f.flowBuyFrac([0, 5, 5, 5, 5, 1]), 0.5);
  const day = []; for (let m = 570; m < 960; m++) { const base = 1000 + (m - 570) * 0.5; day.push([m, base, base + 1, base - 1, base + 0.5, 10]); }
  const a = f.flowAuction(day, { vah: 990, val: 900 });
  assert.equal(a.type, 'Tendencia'); assert.equal(a.ibL, 999); assert.equal(a.ibH, 1030.5); assert.equal(a.extDn, 0); assert.ok(a.extUp > 150); assert.equal(a.openVs, 'por encima del valor previo'); assert.ok(a.vwap > a.open && a.vwap < a.close);
  const flat = day.map(b => [b[0], 1000, 1002, 998, 1000, 10]); assert.equal(f.flowAuction(flat, null).type, 'Normal · sin extensión'); assert.equal(f.flowAuction(flat, null).openVs, '');
  const both = flat.map((b, i) => i === 100 ? [b[0], 1000, 1010, 998, 1000, 10] : i === 200 ? [b[0], 1000, 1002, 990, 1000, 10] : b); assert.equal(f.flowAuction(both, null).type, 'Neutral'); assert.equal(f.flowAuction([], null), null);
  const d = f.flowDelta(day, 30); assert.equal(d.length, 13); assert.equal(d[0].start, 570); assert.equal(d[0].vol, 300); assert.ok(d.every(x => x.delta > 0 && !x.diverge)); assert.ok(Math.abs(d[12].cum - d.reduce((s, x) => s + x.delta, 0)) < 1e-9);
  assert.equal(f.flowDelta([[570, 100, 110, 100, 101, 100]], 30)[0].diverge, true, 'sube el precio pero el volumen se estima vendedor');
  const fp = f.flowFootprint(bars, 570, 30, 2, 24);
  assert.equal(fp.cols.length, 2); assert.equal(fp.cols[0].start, 570); assert.ok(Math.abs(fp.cols[0].buy + fp.cols[0].sell - 400) < 1e-9); assert.equal(fp.prices[0] >= fp.prices[fp.prices.length - 1], true);
  assert.ok(Math.abs(fp.cols.reduce((s, c) => s + c.cells.reduce((t, x) => t + (x ? x[0] + x[1] : 0), 0), 0) - 1100) < 1e-6, 'el footprint conserva el volumen'); assert.equal(f.flowFootprint(bars, 900), null);
  const g = f.gammaLevels({ unit: 'QQQ', zero: 655, call: 660, put: 0 }, 41.144); assert.equal(g.length, 2); assert.equal(g[0].price, 26949.25); assert.equal(g[0].kind, 'g');
  assert.equal(f.gammaLevels({ unit: 'NQ', zero: 27000 }, 41).map(x => x.price).join(), '27000'); assert.equal(f.gammaLevels({ unit: 'QQQ', zero: 655 }, 0).length, 0); assert.equal(f.gammaLevels(null, 41).length, 0);
  assert.match(src, /una <b>estimación<\/b>/); assert.match(src, /enseña la forma, no el dato exacto/);
  const eng = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  const { dayLevels } = vm.runInNewContext(eng.slice(eng.indexOf('function dayLevels'), eng.indexOf('function levelsHtml')) + ';({dayLevels})');
  const L = dayLevels({ last: 100, high: 110, low: 90 }, [{ name: 'POC', price: 104, kind: 'v' }, { name: 'x', price: 0 }, null]); assert.equal(L.find(l => l.name === 'POC').dist, 4); assert.ok(!L.some(l => l.name === 'x'));
});

test('Trades malos: los 7 pecados, días malos y recuento', () => {
  const src = fs.readFileSync(new URL('../src/dia.js', import.meta.url), 'utf8');
  const { SINS, sinDays, sinCount } = vm.runInNewContext(src.slice(0, src.indexOf('/* ---- Capturas')) + ';({SINS,sinDays,sinCount})');
  assert.equal(SINS.length, 7); assert.equal(new Set(SINS.map(s => s[0])).size, 7);
  const v = { '2026-12-07': { color: 'r', ok: true }, '2026-12-08': { color: 'g', ok: true }, '2026-12-09': { color: 'g', ok: false } }, days = sinDays(v, d => v[d]);
  assert.equal(days.join(), '2026-12-09,2026-12-07', 'pérdida o regla rota, del más reciente al más antiguo');
  const c = sinCount({ '2026-12-07': ['fomo', 'venganza'], '2026-12-08': ['fomo'], '2026-12-09': 'fomo' }, days); assert.equal(c.fomo, 1, 'ni los días buenos ni lo mal guardado cuentan'); assert.equal(c.venganza, 1); assert.equal(c.duda, 0);
  assert.equal(sinCount(null, days).fomo, 0);
  for (const f of ['engine.js', 'diaria.js']) assert.match(fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), /sinBanner\(\)/);
});

test('Resultado del día: lectura de capturas, registro por día y color con reglas', () => {
  const src = fs.readFileSync(new URL('../src/dia.js', import.meta.url), 'utf8');
  const { shotNum, shotRead, dayRecords, dayVerdict } = vm.runInNewContext(src.slice(0, src.indexOf('/* ---- Capturas')) + ';({shotNum,shotRead,dayRecords,dayVerdict})');
  assert.equal(shotNum('-$416.5'), -416.5); assert.equal(shotNum('$24,513.50'), 24513.5); assert.equal(shotNum('(416.50)'), -416.5); assert.equal(shotNum('−203'), -203); assert.equal(shotNum('1,250'), 1250); assert.equal(shotNum('abc'), null); assert.equal(shotNum(null), null);
  let r = shotRead('Balance $24,513.50 | RP&L -$486.50  UP&L $0.00');
  assert.equal(r.rpl, -486.5); assert.equal(r.upl, 0); assert.equal(r.balance, 24513.5);
  r = shotRead('RP8L: $207.00\nUP&L -12.5'); assert.equal(r.rpl, 207, 'el lector confunde & con 8'); assert.equal(r.upl, -12.5);
  assert.equal(shotRead('nada que leer').rpl, null); assert.equal(shotRead(null).balance, null);
  const rows = [{ day: '2026-12-04', usd: -100, qty: 2 }, { day: '2026-12-04', usd: 207, qty: 3 }, { day: '2026-12-07', usd: 50, qty: 1 }];
  const recs = dayRecords({ '2026-12-07': { usd: 350, trades: 2, qty: 3, stop: 'si', note: 'x' }, '2026-12-08': { usd: '' }, 'mal': { usd: 5 }, '2026-12-09': null, '2026-12-10': { usd: -200, trades: null } }, rows);
  assert.equal(recs['2026-12-04'].usd, 107); assert.equal(recs['2026-12-04'].trades, 2); assert.equal(recs['2026-12-04'].qty, 3); assert.equal(recs['2026-12-04'].src, 'diario');
  assert.equal(recs['2026-12-07'].usd, 350, 'el resultado del día manda sobre la suma del diario'); assert.equal(recs['2026-12-07'].src, 'día'); assert.equal(recs['2026-12-08'], undefined); assert.equal(recs.mal, undefined); assert.equal(recs['2026-12-10'].trades, 0);
  assert.equal(Object.keys(dayRecords(null, null)).length, 0); assert.equal(Object.keys(dayRecords('x', [])).length, 0);
  const rules = { maxLoss: 200, maxTrades: 2, maxQty: 3, min: 200, max: 600 };
  let v = dayVerdict({ usd: 350, trades: 2, qty: 3 }, rules); assert.equal(v.color, 'g'); assert.equal(v.ok, true);
  v = dayVerdict({ usd: 120, trades: 1, qty: 1 }, rules); assert.equal(v.color, 'y'); assert.equal(v.ok, true);
  v = dayVerdict({ usd: -80, trades: 1, qty: 1 }, rules); assert.equal(v.color, 'r'); assert.equal(v.ok, true, 'perder dentro del límite no rompe ninguna regla');
  v = dayVerdict({ usd: -203, trades: 4, qty: 5, stop: 'no' }, rules); assert.equal(v.color, 'r'); assert.equal(v.ok, false); assert.equal(v.issues.length, 4);
  v = dayVerdict({ usd: 700, trades: 1, qty: 1 }, rules); assert.equal(v.color, 'g'); assert.equal(v.notes.length, 1, 'pasar el tope se avisa, no es rojo');
  assert.equal(dayVerdict({ usd: 0, trades: 0, qty: 0 }, rules).color, 'y');
  v = dayVerdict({ usd: 350, trades: 1, qty: 1, chop: 'si' }, rules); assert.equal(v.color, 'g'); assert.equal(v.ok, false, 'entrar con el precio choppy rompe la regla aunque el día sea verde'); assert.match(v.issues[0], /choppy/); assert.equal(dayVerdict({ usd: 350, trades: 1, qty: 1, chop: 'no' }, rules).ok, true);
  { const r80 = { ...rules, maxPts: 80 }; let w = dayVerdict({ usd: 100, trades: 1, qty: 1, pts: 78 }, r80); assert.equal(w.ok, true, '78 puntos está dentro de la regla'); w = dayVerdict({ usd: 100, trades: 1, qty: 1, pts: 80 }, r80); assert.equal(w.ok, true);
    w = dayVerdict({ usd: 100, trades: 1, qty: 1, pts: 95 }, r80); assert.equal(w.ok, false); assert.match(w.issues[0], /1 a 80/); w = dayVerdict({ usd: 100, trades: 1, qty: 1, pts: 95, strong: 'si' }, r80); assert.equal(w.ok, true, 'con caída muy fuerte se permite'); assert.equal(w.notes.length, 1);
    const rr = dayRecords({ '2026-12-08': { usd: 5, pts: '78', strong: 'si', ses: 'asia' }, '2026-12-09': { usd: 5, ses: 'marte' } }, []); assert.equal(rr['2026-12-08'].pts, 78); assert.equal(rr['2026-12-08'].ses, 'asia'); assert.equal(rr['2026-12-09'].ses, ''); assert.equal(rr['2026-12-09'].pts, 0); }
  assert.equal(dayRecords({ '2026-12-07': { usd: -209.5, chop: 'si' } }, [])['2026-12-07'].chop, 'si'); assert.equal(dayRecords({ '2026-12-07': { usd: 1, chop: 'x' } }, [])['2026-12-07'].chop, '');
  const d = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8');
  assert.match(d, /dayRecords\(store\.get\("nq2\.days"/); assert.match(d, /id="d-day"/);
  assert.doesNotMatch(src, /compra ahora|vende ahora|señal de/i);
});

test('Accesos directos: el logotipo va en todos los tamaños de teléfono y PC, y el manifiesto los declara', async () => {
  const { png, ico, logoAt, ICONS } = await import('./icons.mjs');
  const m = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8')), build = fs.readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8'), sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.equal(m.short_name, 'NQ Academy'); assert.ok(m.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512')); assert.ok(m.icons.some(i => i.purpose === 'any' && i.sizes === '192x192')); assert.equal(m.shortcuts.length, 4);
  for (const i of [...m.icons, ...m.shortcuts.flatMap(s => s.icons)]) assert.ok(fs.existsSync(new URL('../' + i.src, import.meta.url)), i.src);
  for (const [name, [size, opts]] of Object.entries(ICONS)) { const b = fs.readFileSync(new URL('../assets/' + name, import.meta.url)); assert.equal(b.readUInt32BE(16), size, name); assert.equal(b.readUInt32BE(20), size, name); assert.ok(b.equals(png(size, opts)), name + ' es el que dibuja scripts/icons.mjs'); assert.ok(sw.includes('assets/' + name) || /favicon-48/.test(name), name + ' se guarda sin conexión'); }
  const f = fs.readFileSync(new URL('../assets/favicon.ico', import.meta.url)); assert.ok(f.equals(ico([16, 32, 48]))); assert.equal(f.readUInt16LE(4), 3);
  assert.equal(logoAt(0.5, 0.5), null, 'esquina fuera de la tecla'); assert.equal(logoAt(50, 32).join(), '255,158,27', 'flecha ámbar'); assert.equal(logoAt(15, 16).join(), '255,75,69'); assert.equal(logoAt(15, 46).join(), '53,224,111');
  const mask = png(64, { scale: 0.72, full: true }); assert.ok(mask.length > 100);
  for (const k of ['apple-touch-icon', 'favicon.ico', 'favicon-32.png', 'apple-mobile-web-app-title', 'application-name', 'msapplication-TileImage']) assert.ok(build.includes(k), k);
});

test('Terminal: la calculadora se rellena con Mi estrategia y la página pública no lleva las velas dentro', () => {
  const eng = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  const calcFromRules = vm.runInNewContext(eng.slice(eng.indexOf('function calcFromRules'), eng.indexOf('function tpsl() {')) + ';calcFromRules');
  const f = { c: 'NQ', dir: 'long', entry: 27000, inv: 26990, buf: 8, tp1: 27020, tp2: 27040, acct: 2000, riskPct: 10 };
  let o = calcFromRules(f, { c: 'MNQ', stopPts: 50, rr: 1.75, risk: 200 });
  assert.equal(o.c, 'MNQ'); assert.equal(o.inv, 26952, 'invalidación + colchón de 8 ticks = 50 puntos'); assert.equal(o.buf, 8); assert.equal(o.tp1, 27087.5); assert.equal(o.tp2, 0); assert.equal(o.riskPct, 10); assert.equal(o.entry, 27000); assert.equal(o.dir, 'long');
  o = calcFromRules({ ...f, dir: 'short', acct: 1000 }, { c: 'MNQ', stopPts: 33, rr: 1.75, risk: 200 });
  assert.equal(o.inv, 27031, 'en corto la invalidación queda arriba'); assert.equal(o.tp1, 26942.25); assert.equal(o.riskPct, 20);
  o = calcFromRules({ ...f, buf: 40 }, { stopPts: 2, rr: 2, risk: 100 }); assert.equal(o.buf, 7, 'el colchón nunca se come todo el stop'); assert.equal(o.inv, 26999.75);
  assert.equal(calcFromRules(f, { stopPts: 0, rr: 2, risk: 100 }), null); assert.equal(calcFromRules({ ...f, entry: 0 }, { stopPts: 20 }), null);
  assert.match(eng, /id="c-rules"/); assert.match(eng, /no dice si entrar ni hacia dónde/);
  const build = fs.readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8'), page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(build.includes("'let REPLAY = /*REPLAY*/{};'")); assert.ok(page.includes('let REPLAY = /*REPLAY*/{};'), 'la página pública pide las velas al abrir'); assert.ok(sw.includes('data/replay.json'), 'y quedan guardadas sin conexión');
  assert.ok(page.length < 950000, 'la página pública pesa menos de 950 KB');
  const d = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8'); assert.match(d, /el resultado del día guardado manda sobre la suma de operaciones/);
});

test('Práctica: sin velas publicadas se usan sesiones simuladas, iguales en cada carga y marcadas como tales', () => {
  const { simSynth, simSessions } = simFns(), a = simSynth(), b = simSynth();
  assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(a.synthetic, true); assert.match(a.source, /no es el mercado/);
  for (const fam of ['NQ', 'ES']) { const S = simSessions(a, fam); assert.equal(S.length, 10); for (const s of S) { assert.equal(s.bars.length, 390); assert.match(s.date, /^simulada-/); for (const [m, o, h, l, c, v] of s.bars) assert.ok(m >= 570 && m < 960 && h >= Math.max(o, c) && l <= Math.min(o, c) && l > 0 && v > 0 && (o * 4) % 1 === 0); } }
});

test('La página compilada no tiene errores de sintaxis', () => {
  for (const m of fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
});

test('Repetición con reloj virtual: historial previo, nada adelantado, pausa y velocidad; y la calidad cuenta saltos, retrocesos y libro cruzado', async () => {
  const { crearRepeticion, horaNY } = await import('../bridge/puente.mjs'), { calidad } = await import('../bridge/calidad.mjs');
  const L = [
    { type: 'trade', symbol: 'MNQ', price: 100, size: 1, side: 'B', time: 1000, recv: 1010, seq: 1 },
    { type: 'book', symbol: 'MNQ', bids: [[100, 5]], asks: [[99.75, 5]], time: 3000, recv: 3005, seq: 2 },
    { type: 'trade', symbol: 'MNQ', price: 101, size: 2, side: 'A', time: 900, recv: 3020, seq: 4 },
    { type: 'trade', symbol: 'MNQ', price: 102, size: 1, side: 'B', time: 950, recv: 3000, seq: 3 },
    { type: 'bar', symbol: 'MNQ', t: 60000, o: 1, h: 1, l: 1, c: 1 },
  ].map(e => JSON.stringify(e)).concat('basura');
  const o = crearRepeticion(L, 0); const todo = [...o.calentar(), ...o.avanzar(1e9)]; assert.deepEqual(todo.map(e => e.price ?? 'libro'), [100, 'libro', 101, 102]); assert.equal(todo[0].seq, undefined); assert.equal(todo[0].recv, undefined); // orden de llegada
  const T = recv => ({ type: 'trade', symbol: 'MNQ', price: recv, size: 1, side: 'B', time: recv - 5, recv });
  const r = crearRepeticion([1, 400000, 401000, 402000].map(T), 1000000, { velocidad: 2 }), pre = r.calentar();
  assert.equal(pre.length, 1); assert.equal(pre[0].time, -4 + 720000); // 5 min de historial; horas trasladadas en minutos enteros
  assert.equal(r.avanzar(49990).length, 0); assert.equal(r.avanzar(10).length, 1); // a ×2: 50 s reales = 100 s de mercado, ni uno antes
  r.control({ accion: 'pausa' }); assert.equal(r.avanzar(10000).length, 0); assert.equal(r.estado().pausa, true);
  r.control({ accion: 'sigue' }); r.control({ accion: 'velocidad', valor: 1 }); r.control({ accion: 'velocidad', valor: 3 }); assert.equal(r.estado().velocidad, 1);
  assert.equal(r.avanzar(999).length, 1); assert.equal(r.avanzar(500).length, 0); assert.equal(r.avanzar(500).length, 1); assert.equal(r.estado().fin, true);
  const g = crearRepeticion([{ type: 'trade', symbol: 'MNQ', price: 1, size: 1, side: 'B', time: 0, recv: 1 }, { type: 'trade', symbol: 'MNQ', price: 2, size: 1, side: 'B', time: 0, recv: 3600000 }, { type: 'trade', symbol: 'MNQ', price: 3, size: 1, side: 'B', time: 0, recv: 7200000 }], 0, { desde: 1 });
  assert.equal(g.calentar().length, 1); assert.equal(g.avanzar(10).length, 0); assert.equal(g.avanzar(1000).length, 1); assert.equal(g.avanzar(10).length, 0); // arranca con 5 min de historial y salta el hueco de una hora, sin adelantar el último
  assert.equal(horaNY('09:30', Date.parse('2026-12-16T15:00:00Z')), Date.parse('2026-12-16T14:30:00Z')); assert.equal(horaNY('9h', 1), 0);
  const q = calidad(L).MNQ;
  assert.equal(q.operaciones, 3); assert.equal(q.libros, 1); assert.equal(q.saltosDeSecuencia, 1); assert.equal(q.desordenEnDisco, 1); assert.equal(q.horasQueRetroceden, 2); assert.equal(q.libroCruzado, 1); assert.equal(q.latenciaMs.max, 2120);
  // Tras reiniciar el puente (seq vuelve a 1) los eventos siguientes no cuentan como desorden.
  const re = calidad([1, 2, 3, 1, 2, 3].map((seq, i) => JSON.stringify({ type: 'trade', symbol: 'MNQ', price: 1, size: 1, side: 'B', time: i, recv: i, seq }))).MNQ;
  assert.equal(re.reinicios, 1); assert.equal(re.desordenEnDisco, 0); assert.equal(re.saltosDeSecuencia, 0);
});

test('COT: guarda el neto por categoría en orden de fecha y conserva el archivo si la respuesta no vale', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cot-')), row = (d, l) => ({ report_date_as_yyyy_mm_dd: d + 'T00:00:00.000', open_interest_all: '10', dealer_positions_long_all: '1', dealer_positions_short_all: '4', asset_mgr_positions_long: '5', asset_mgr_positions_short: '2', lev_money_positions_long: l, lev_money_positions_short: '3', nonrept_positions_long_all: '1', nonrept_positions_short_all: '1' });
  let body = [row('2026-12-08', '9'), row('2026-12-01', '2')];
  const u = createUpdater({ dataDir: dir, fetchImpl: async () => ({ ok: true, json: async () => body }), log: () => {} });
  await u.cot(); const c = JSON.parse(fs.readFileSync(path.join(dir, 'cot.json'), 'utf8'));
  assert.deepEqual(c.weeks.map(w => [w.d, w.lev, w.dealer, w.asset, w.small]), [['2026-12-01', -1, -3, 3, 0], ['2026-12-08', 6, -3, 3, 0]]);
  body = [{ report_date_as_yyyy_mm_dd: '2026-12-15T00:00:00.000' }]; await u.cot();
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'cot.json'), 'utf8')).weeks.length, 2);
});

test('Glosario: cada término tiene tipo y cada tipo apunta a un término que existe', () => {
  const r = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  const c2 = r('content2.js'), i = c2.indexOf('const GLOSS = [');
  // Solo las sentencias del glosario: el resto de esos archivos necesita la página entera.
  const pushes = ['content4.js', 'volumen.js', 'subasta.js', 'conceptos.js'].flatMap(f => r(f).match(/GLOSS\.push\([\s\S]*?\);/g));
  const src = c2.slice(i, c2.indexOf('\n];', i) + 3) + '\n' + pushes.join('\n') + '\n' + r('glosario.js');
  const g = vm.runInNewContext(src + '\n({GLOSS,GL_TIPOS,glTipo})', {});
  const sinTipo = g.GLOSS.map(x => x[0]).filter(t => g.glTipo(t) === 'Otros');
  assert.equal(sinTipo.join(', '), '');
  const nombres = new Set(g.GLOSS.map(x => x[0]));
  assert.equal(g.GL_TIPOS.flatMap(x => x[1]).filter(t => !nombres.has(t)).join(', '), '');
  assert.equal(nombres.size, g.GLOSS.length, 'sin términos repetidos'); assert.equal(new Set(g.GLOSS.map(x => x[0].toLowerCase())).size, g.GLOSS.length);
  const enTipos = g.GL_TIPOS.flatMap(x => x[1]); assert.equal(new Set(enTipos).size, enTipos.length, 'cada término en un solo tipo');
  for (const [t, d] of g.GLOSS) assert.ok(d.length >= 20 && d.length <= 260, t + ': ' + d.length);
  for (const t of g.GLOSS.filter(x => x[1].startsWith('Lo mismo que'))) assert.ok(nombres.has(t[1].match(/«([^»]+)»/)[1]), t[0]);
  assert.ok(g.GL_TIPOS.some(x => x[0] === 'Indicadores' && x[1].length >= 10));
});

test('Sincronización: al unir un equipo se combinan las lecciones, notas, rachas y registros sin perder nada', () => {
  const src = fs.readFileSync(new URL('../src/sync.js', import.meta.url), 'utf8');
  const syncMerge = vm.runInNewContext(src.slice(src.indexOf('function syncMerge'), src.indexOf('// Trae lo que hay en el servidor')) + ';syncMerge');
  const m = syncMerge(
    { 'nq.done': { futuro: true, vp: true }, 'nq2.scores': { n0: 90, n1: 40 }, 'nq2.daily': { n: 3 }, 'nq2.journal': [{ id: 1 }, { id: 2 }], 'nq2.solo': 'aquí' },
    { 'nq.done': { contrato: true, futuro: true }, 'nq2.scores': { n0: 70, n2: 80 }, 'nq2.daily': { n: 1 }, 'nq2.journal': [{ id: 2 }, { id: 3 }], 'nq2.risk': { max: 200 } });
  assert.equal(Object.keys(m['nq.done']).sort().join(), 'contrato,futuro,vp');
  assert.equal(JSON.stringify(m['nq2.scores']), JSON.stringify({ n0: 90, n2: 80, n1: 40 }));
  assert.equal(m['nq2.daily'].n, 3); assert.equal(m['nq2.journal'].map(x => x.id).join(), '2,3,1');
  assert.equal(m['nq2.solo'], 'aquí'); assert.equal(m['nq2.risk'].max, 200);
});

test('Profundidad: retirada solo si un nivel grande encoge sin que el precio llegue; posible iceberg si se negocia el doble de lo mostrado', () => {
  const src = fs.readFileSync(new URL('../src/reglas.js', import.meta.url), 'utf8');
  const { libNuevo, libTrade, libBook, libMedidas } = vm.runInNewContext(src + '\n({ libNuevo, libTrade, libBook, libMedidas })');
  const bids = n => [[100, 2], [99.75, 2], [99.5, n], [99.25, 2]], asks = n => [[100.25, n], [100.5, 2], [100.75, 2], [101, 2]];
  let L = libNuevo(); assert.equal(libBook(L, bids(40), asks(2), 1000).length, 0, 'la primera foto no compara');
  const r = libBook(L, bids(3), asks(2), 2000); assert.equal(r.length, 1); assert.equal(`${r[0].k} ${r[0].lado} ${r[0].px} ${r[0].sz}`, 'retirada compra 99.5 37');
  assert.equal(libMedidas(L, 2500).retC, 37); assert.equal(libMedidas(L, 2500).retV, 0); assert.equal(libMedidas(L, 70000).retC, 0, 'pasado un minuto ya no cuenta');
  L = libNuevo(); libBook(L, bids(40), asks(2), 1000); assert.equal(libBook(L, [[99.25, 2], [99, 2]], [[99.5, 5], [99.75, 2]], 2000).length, 0, 'el precio atravesó el nivel: se negoció, no se retiró');
  L = libNuevo(); libBook(L, bids(2), asks(2), 1000); assert.equal(libBook(L, bids(1), asks(2), 2000).length, 0, 'un nivel pequeño no cuenta');
  L = libNuevo(); libBook(L, bids(2), asks(6), 1000); for (let i = 0; i < 4; i++) libTrade(L, 100.25, 5, 'B', 1100 + i);
  const ic = libBook(L, bids(2), asks(6), 2000); assert.equal(`${ic[0].k} ${ic[0].lado} ${ic[0].px} ${ic[0].sz}`, 'iceberg venta 100.25 20'); assert.equal(libMedidas(L, 2000).ice, 1);
  assert.equal(libBook(L, bids(2), asks(6), 3000).length, 0, 'el mismo iceberg no se repite'); assert.equal(L.fotos.length, 3);
});

test('Sincronización: un perfil sustituye lo del navegador y solo se suma si tú lo pides; el avance propio se reconoce', () => {
  const src = fs.readFileSync(new URL('../src/sync.js', import.meta.url), 'utf8');
  const mem = { 'nq.done': '{"vp":true}', 'nq2.journal': '[{"id":1}]', 'otra.cosa': '"x"', 'nq2.sync': '{"code":"ABCDEFGH23456789"}' };
  const localStorage = new Proxy(mem, { get: (o, k) => k === 'getItem' ? x => o[x] ?? null : k === 'setItem' ? (x, v) => { o[x] = String(v); } : k === 'removeItem' ? x => { delete o[x]; } : o[k] });
  const ctx = { localStorage, BK_KEY: /^nq2?\.[\w.-]{1,40}$/, BK_APP: 'nq-academy', backupRead: x => x.data, syncSet: v => { mem['nq2.sync'] = JSON.stringify(v); } };
  const { syncApply, syncHayAvance } = vm.runInNewContext(src.slice(src.indexOf('function syncMerge'), src.indexOf('// Cada cambio guardado se sube solo')) + ';({ syncApply, syncHayAvance })', ctx);
  assert.equal(syncHayAvance({}), false); assert.equal(syncHayAvance({ 'nq.done': { a: false } }), false); assert.equal(syncHayAvance({ 'nq.done': { a: true } }), true); assert.equal(syncHayAvance({ 'nq2.daily': { n: 2 } }), true);
  syncApply('ABCDEFGH23456789', { data: { 'nq.done': { futuro: true } }, updated_at: 'T1' }, true);
  assert.equal(mem['nq.done'], '{"futuro":true,"vp":true}'); assert.equal(JSON.parse(mem['nq2.sync']).dirty, true, 'lo sumado se vuelve a subir');
  syncApply('ABCDEFGH23456789', { data: { 'nq.done': { contrato: true } }, updated_at: 'T2' });
  assert.equal(mem['nq.done'], '{"contrato":true}', 'sin sumar, queda solo el perfil'); assert.equal(mem['nq2.journal'], undefined); assert.equal(mem['otra.cosa'], '"x"', 'lo que no es de la academia no se toca'); assert.equal(JSON.parse(mem['nq2.sync']).dirty, false);
});

test('Profundidad con tamaños fraccionarios (página pública) y distancia al extremo de la sesión', () => {
  const src = fs.readFileSync(new URL('../src/reglas.js', import.meta.url), 'utf8');
  const { libNuevo, libBook, regMedidas } = vm.runInNewContext(src + '\n({ libNuevo, libBook, regMedidas })');
  const bids = n => [[100, 0.02], [99.75, 0.02], [99.5, n], [99.25, 0.02]], asks = [[100.25, 0.02], [100.5, 0.02], [100.75, 0.02], [101, 0.02]];
  let L = libNuevo(0); libBook(L, bids(0.4), asks, 1000); const ev = libBook(L, bids(0.02), asks, 2000);
  assert.equal(ev.length, 1); assert.equal(ev[0].k, 'retirada'); assert.equal(ev[0].lado, 'compra');
  L = libNuevo(); libBook(L, bids(0.4), asks, 1000); assert.equal(libBook(L, bids(0.02), asks, 2000).length, 0, 'con contratos enteros el mínimo absoluto sigue en pie');
  const m = regMedidas([[600, 10, 12, 9, 11, 5], [601, 11, 15, 10, 14, 5]], null, null);
  assert.equal(m.dMin, 5); assert.equal(m.dMax, 1); assert.ok(Number.isNaN(regMedidas([], null, null).dMin));
});

test('Escáner: SL y TP por lista con niveles exactos, plantillas de ejemplo y restablecer a 25', () => {
  const src = fs.readFileSync(new URL('../src/reglas.js', import.meta.url), 'utf8');
  const { regEval, regResultHtml, regConPlantillas, regCfgPlantillas, regCfg, regNiveles } = vm.runInNewContext(src + '\n({ regEval, regResultHtml, regConPlantillas, regCfgPlantillas, regCfg, regNiveles })');
  const pl = regConPlantillas([]); assert.equal(pl.length, 9); assert.deepEqual([...new Set(pl.map(r => r.lista))], ['Reversión en mínimo', 'Continuación VWAP', 'Agotamiento']);
  assert.equal(regConPlantillas(pl).length, 9, 'no duplica');
  const cfg = regCfgPlantillas({ Agotamiento: { sl: 8, tp: 16, dir: -1 } });
  assert.deepEqual({ ...regCfg(cfg, 'Reversión en mínimo') }, { sl: 15, tp: 40, dir: 1 }); assert.deepEqual({ ...regCfg(cfg, 'Agotamiento') }, { sl: 8, tp: 16, dir: -1 }, 'lo tuyo manda sobre el ejemplo');
  assert.deepEqual({ ...regCfg({}, 'Otra') }, { sl: 25, tp: 25, dir: 1 }); assert.deepEqual({ ...regCfg({ X: { sl: 'abc', tp: -3 } }, 'X') }, { sl: 25, tp: 25, dir: 1 }, 'valores inválidos vuelven a 25');
  assert.deepEqual({ ...regNiveles(100, { sl: 12, tp: 30, dir: -1 }) }, { sl: 112, tp: 70 });
  const med = { precio: 100, ice: 5, delta: 5, dMin: 2, vwap: -1, cvd: 0, rvol: 1, libro: 0 }, html = regResultHtml(regEval(pl, med, cfg));
  assert.equal(html.includes('role="alert"'),false,'el checklist legado no evita las compuertas del motor canónico');
  assert.ok(html.includes('Reversión en mínimo'));assert.doesNotMatch(html,/· entrada 100 · SL/);
  assert.ok(html.includes('data-reg-reset="Agotamiento"') && html.includes('data-reg-cfg="sl" data-lista="Agotamiento" inputmode="decimal" value="8"'));
  assert.ok(!regResultHtml(regEval(pl, { ...med, ice: NaN }, cfg)).includes('role="alert"'), 'sin dato no avisa');
});
test('Laboratorio: entrada, SL, TP y máximos a favor y en contra a 1, 5 y 15 minutos, sin mirar al futuro', async () => {
  const { cargaReglas, labNuevo, labEvento, labInforme } = await import('../bridge/laboratorio.mjs');
  const R = cargaReglas(), B = 1797500000000, tr = (ms, price) => ({ type: 'trade', symbol: 'MNQ', price, size: 1, side: 'B', time: B + ms });
  const reglas = [{ id: 'a', lista: 'L', m: 'precio', op: '>', v: 90 }];
  const S = labNuevo(R, reglas, { L: { sl: 5, tp: 10, dir: 1 } });
  labEvento(S, tr(0, 89)); assert.equal(S.filas.length, 0, 'aún no se cumple');
  labEvento(S, tr(2000, 101)); assert.equal(S.filas.length, 1); const f = S.filas[0];
  assert.deepEqual([f.entrada, f.sl, f.tp, f.t], [101, 96, 111, B + 2000]); assert.deepEqual([f.fav[15], f.con[15]], [0, 0], 'al marcar no conoce lo que viene');
  for (const [ms, px] of [[32000, 103], [122000, 98], [602000, 110], [1022000, 130], [1023000, 50]]) labEvento(S, tr(ms, px));
  assert.deepEqual({ ...f.fav }, { 1: 2, 5: 2, 15: 9 }); assert.deepEqual({ ...f.con }, { 1: 0, 5: 3, 15: 3 }); assert.equal(f.primero, '', 'ni SL ni TP en 15 minutos');
  assert.equal(S.filas.length, 1, 'mientras siga cumplida no vuelve a contar');
  const S2 = labNuevo(R, reglas, { L: { sl: 5, tp: 10, dir: -1 } }); for (const [ms, px] of [[0, 89], [2000, 101], [5000, 107], [9000, 80]]) labEvento(S2, tr(ms, px));
  assert.deepEqual([S2.filas[0].sl, S2.filas[0].tp, S2.filas[0].primero], [106, 91, 'SL'], 'objetivo abajo: el SL queda arriba y se tocó antes');
  labEvento(S2, { type: 'trade', symbol: 'NQ', price: 1, size: 1, side: 'S', time: B + 9500 }); assert.equal(S2.filas[0].fav[1], 21, 'otro contrato no cuenta');
  assert.ok(labInforme(S.filas, ['x.jsonl'], 'MNQ').includes('| L | 1 | 0 | 0 | 1 |'));
});

const escaner = () => vm.runInNewContext(['reglas', 'cobertura'].map(f => fs.readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n') + '\n({ regNorm, regEval, regResultHtml, regConPlantillas, regMerge, regSync, regSegNuevo, regSeguir, regAvisosUnir, regSegSuma, regFirma, cobTiempo, cobAuto, cobHora, cobMov, cobNuevo, cobPaso, cobQue, cobDiag, cobPropuesta, cobParse, cobResumen, cobHtml })', { Intl });
test('Escáner: «mayor o igual» y «menor o igual» son comparaciones reales y la plantilla vieja «icebergs > 4» se migra sola a «≥ 5»', () => {
  const R = escaner(), r = (op, v) => R.regEval([{ id: 'a', lista: 'L', m: 'ice', op, v }], { ice: 5 }).rows[0].ok;
  assert.deepEqual([r('>=', 5), r('>', 5), r('<=', 5), r('<', 5), r('>=', 6), r('<=', 4)], [true, false, true, false, false, false]);
  assert.equal(R.regNorm([{ id: 'a', lista: 'L', m: 'ice', op: '=>', v: 5 }]).length, 0, 'comparación desconocida no pasa');
  const vieja = R.regNorm([{ id: 'pl0', lista: 'Reversión en mínimo', m: 'ice', op: '>', v: 4 }, { id: 'x', lista: 'Mía', m: 'ice', op: '>', v: 4 }]);
  assert.deepEqual(vieja.map(x => x.op + x.v), ['>=5', '>4'], 'solo la plantilla, no tus reglas');
  assert.equal(R.regConPlantillas([])[0].op, '>='); assert.ok(R.regResultHtml(R.regEval(vieja, { ice: 5 })).includes('Posibles icebergs en 5 minutos ≥ 5'));
});
test('Sincronización de reglas: por lista gana el cambio más reciente, el borrado viaja y no se sube si nada cambió', async () => {
  const R = escaner(), J = x => JSON.parse(JSON.stringify(x)), r = (id, lista, v) => ({ id, lista, nombre: '', m: 'precio', op: '>', v });
  const aqui = { reglas: [r('a1', 'A', 1), r('b1', 'B', 1), r('s1', 'Solo aquí', 1)], cfg: { A: { sl: 10, tp: 20, dir: 1, t: 200 }, B: { sl: 5, tp: 5, dir: 1, t: 100 }, 'Borrada aquí': { sl: 25, tp: 25, dir: 1, t: 300 } } };
  const perfil = { reglas: [r('a0', 'A', 0), r('b2', 'B', 2), r('x1', 'Borrada aquí', 1), r('p1', 'Solo perfil', 1)], cfg: { A: { sl: 1, tp: 1, dir: 1, t: 150 }, B: { sl: 7, tp: 9, dir: -1, t: 400 }, 'Borrada aquí': { sl: 25, tp: 25, dir: 1, t: 250 } } };
  const m = J(R.regMerge(aqui, perfil));
  assert.deepEqual(m.reglas.map(x => x.id).sort(), ['a1', 'b2', 'p1', 's1'], 'A de aquí (más nueva), B del perfil, la borrada no vuelve, las que solo existen en un lado se conservan');
  assert.deepEqual([m.cfg.A.sl, m.cfg.B.tp, m.cfg.B.dir, m.cfg['Borrada aquí'].t], [10, 9, -1, 300]);
  assert.deepEqual(J(R.regMerge(perfil, aqui)).reglas.map(x => x.id).sort(), ['a1', 'b2', 'p1', 's1'], 'da igual quién combine');
  const llamadas = [], nube = { data: { 'nq.done': { vp: true }, 'nq2.reglas': perfil.reglas, 'nq2.reglasCfg': perfil.cfg } };
  const call = async (fn, b) => { llamadas.push(fn); if (fn === 'save_progress') nube.data = J(b.p_data); return fn === 'load_progress' ? J(nube) : 'T'; };
  const uno = J(await R.regSync(call, 'ABCDEFGH23456789', aqui)); assert.deepEqual(llamadas, ['load_progress', 'save_progress']);
  assert.deepEqual(nube.data['nq.done'], { vp: true }, 'el resto del perfil no se toca'); assert.equal(nube.data['nq2.reglas'].length, 4);
  await R.regSync(call, 'ABCDEFGH23456789', uno); assert.equal(llamadas.length, 3, 'segundo equipo ya al día: solo lee');
  await assert.rejects(R.regSync(async () => null, 'ABCDEFGH23456789', aqui), /perfil/, 'un código sin perfil no crea nada');
});
test('Seguimiento legado: conserva cálculos históricos pero no emite tarjetas alternativas', () => {
 const R=escaner(),reglas=[{id:'a',lista:'L',m:'delta',op:'>',v:0}],cfg={L:{sl:5,tp:10,dir:1}},G=R.regSegNuevo();
 const paso=(precio,delta,t)=>{const res=R.regEval(reglas,{precio,delta},cfg),nuevo=R.regSeguir(G,res,t);assert.doesNotMatch(R.regResultHtml(res,G),/role="alert"/);return nuevo;};
 assert.equal(paso(100,-1,0),false);assert.equal(paso(100,5,1000),true);assert.deepEqual([G.ab.L.entrada,G.ab.L.sl,G.ab.L.tp],[100,95,110]);
 assert.equal(paso(104.5,-3,2000),false);assert.equal(G.ab.L.pts,4.5);paso(97,5,3000);assert.equal(G.ab.L.pts,-3);assert.equal(G.hist.length,1);paso(111,5,4000);assert.equal(G.hist[0].fin,'TP');assert.equal(G.hist[0].pts,11);paso(111,-1,70000);assert.equal(paso(120,5,80000),true);assert.deepEqual([...G.hist.map(a=>a.fin)],['TP','']);
 const B=R.regSegNuevo(),abajo=p=>R.regSeguir(B,R.regEval(reglas,{precio:p,delta:1},{L:{sl:5,tp:10,dir:-1}}),0);abajo(100);abajo(106);assert.equal(B.hist[0].fin,'SL');
});

test('Sin cobertura: detecta el movimiento de más de 30 puntos en 5 minutos solo si ninguna lista se cumplió, y lo diagnostica condición por condición', () => {
  const R = escaner(), T = 1797500000000, vela = (i, o, c) => { const b = [i, o, Math.max(o, c), Math.min(o, c), c, 10]; b.ts = T + i * 60000; return b; };
  const quieto = [0, 1, 2, 3, 4, 5].map(i => vela(i, 100, 100)), caida = [...quieto, vela(6, 100, 90), vela(7, 90, 80), vela(8, 80, 69)];
  assert.equal(R.cobMov(quieto), 0); assert.equal(R.cobMov(caida), -31); assert.ok(Number.isNaN(R.cobMov([]))); assert.equal(R.cobMov([vela(0, 100, 100), vela(30, 100, 140)]), 40, 'un hueco de media hora no cuenta como 5 minutos');
  assert.equal(R.cobMov([[0, 100, 0, 0, 100, 1], [1, 100, 0, 0, 100, 1], [2, 100, 0, 0, 100, 1], [3, 100, 0, 0, 100, 1], [4, 100, 0, 0, 100, 1], [5, 100, 0, 0, 100, 1], [6, 100, 0, 0, 60, 1]]), -40, 'velas sin hora: las 5 últimas');
  const reglas = [{ id: 'a', lista: 'Reversión', m: 'ice', op: '>=', v: 5 }, { id: 'b', lista: 'Reversión', m: 'delta', op: '>', v: 0 }, { id: 'c', lista: 'Reversión', m: 'dMin', op: '<', v: 10 }];
  const med = { precio: 69, ice: 1, delta: 12, dMin: 27, cvd: -300, libro: -12.4, retC: 20, retV: 3, rvol: 1.83, vwap: -40 }, res = R.regEval(reglas, med), C = R.cobNuevo(), t = T + 9 * 60000;
  assert.equal(R.cobPaso(C, res, quieto, t), null); assert.equal(C.sin, 0);
  const mov = R.cobPaso(C, res, caida, t); assert.ok(mov); assert.equal(C.sin, -31); assert.equal(R.cobPaso(C, res, caida, t + 1000), null, 'el mismo tramo no se cuenta dos veces'); assert.equal(C.movs.length, 1);
  R.cobPaso(C, res, caida, t + 301000); assert.equal(C.movs.length, 2, 'si sigue cinco minutos después, es otro');
  assert.equal(mov.que, 'caída de 31 pts en 5 min · delta del minuto +12 · CVD −300 · libro −12 % · retiradas en compra 20 · retiradas en venta 3 · posibles icebergs 1 · volumen relativo 1.83');
  assert.equal(R.cobDiag(res)[0].texto, 'Posibles icebergs en 5 minutos: 1, tu regla pide ≥ 5 ✗; Delta del minuto: 12, tu regla pide > 0 ✓; Precio − mínimo de la sesión (puntos): 27, tu regla pide < 10 ✗');
  const D = R.cobNuevo(), llena = R.regEval([{ id: 'z', lista: 'Z', m: 'delta', op: '>', v: 0 }], med);
  R.cobPaso(D, llena, caida, t); assert.equal(D.movs.length, 0, 'con una lista cumplida hay cobertura'); R.cobPaso(D, res, caida, t + 60000); assert.equal(D.movs.length, 0, 'y sigue habiéndola durante esos 5 minutos'); R.cobPaso(D, res, caida, t + 301000); assert.equal(D.movs.length, 1);
  const h = R.cobHtml(C, res, R.regSegNuevo()); assert.ok(h.includes('<b>Sin cobertura</b>') && h.includes('data-cob-proponer') && h.includes('<b>Reversión</b>: Posibles icebergs'));
  assert.doesNotMatch(h + mov.que, /compra ya|vende|deberías|entra |sal /i, 'solo describe');
});
test('Sin cobertura: la regla propuesta usa los nombres del escáner, se puede leer de vuelta y el resumen cuenta avisos y movimientos', () => {
  const R = escaner(), J = x => JSON.parse(JSON.stringify(x)), med = { precio: 69, ice: 1, delta: -52, cvd: -300, libro: -12.4, retC: 15, retV: 0, rvol: 1.83, vwap: -40 };
  const p = R.cobPropuesta(-31, med);
  assert.equal(p, 'Delta del minuto <= -52 AND CVD desde que conectaste < 0 AND Desequilibrio del libro (%) <= -12 AND Volumen relativo (minuto ÷ media de 20) >= 1.83 AND Retiradas en compra, último minuto (contratos) >= 15 AND Posibles icebergs en 5 minutos >= 1 AND Precio − VWAP (puntos) < 0');
  assert.deepEqual(J(R.cobParse(p, 'Propuesta')).map(r => [r.lista, r.m, r.op, r.v]), [['Propuesta', 'delta', '<=', -52], ['Propuesta', 'cvd', '<', 0], ['Propuesta', 'libro', '<=', -12], ['Propuesta', 'rvol', '>=', 1.83], ['Propuesta', 'retC', '>=', 15], ['Propuesta', 'ice', '>=', 1], ['Propuesta', 'vwap', '<', 0]]);
  assert.deepEqual(J(R.cobParse('Posibles icebergs en 5 minutos > 4 and delta del minuto ≥ 0 Y Retiradas en compra, último minuto > 1,500', 'X')).map(r => r.m + r.op + r.v), ['ice>4', 'delta>=0', 'retC>1500'], 'acepta el nombre sin paréntesis, minúsculas y comas de millar');
  assert.equal(R.cobParse('Algo raro > 3', 'X'), null); assert.equal(R.cobParse('Delta del minuto > mucho', 'X'), null); assert.equal(R.cobParse('', 'X'), null);
  assert.equal(R.cobPropuesta(40, { precio: 100 }), 'Precio > 100', 'sin flujo ni libro solo queda el precio');
  const G = { hist: [{ lista: 'A', fin: 'TP' }, { lista: 'A', fin: 'SL' }, { lista: 'A', fin: '' }, { lista: 'B', fin: '' }] }, C = { movs: [{ t: 1797500000000, que: 'caída de 31 pts en 5 min', regla: p }, { t: 1797500600000, que: 'subida de 40 pts en 5 min', regla: '' }] };
  const s = R.cobResumen(G, C).split('\n');
  assert.deepEqual(s.slice(0, 4), ['Avisos por lista:', '- A: 3 veces · TP 1 · SL 1 · en curso 1', '- B: 1 vez · TP 0 · SL 0 · en curso 1', 'Movimientos de más de 30 pts en 5 min sin cobertura: 2']);
  assert.ok(s[4].endsWith('regla propuesta: ' + p) && s[5].endsWith('regla propuesta: ninguna')); assert.ok(R.cobResumen(R.regSegNuevo(), R.cobNuevo()).includes('ninguna lista se cumplió'));
});
test('Laboratorio: cuenta por día los movimientos sin cobertura y los lleva al informe con su regla propuesta', async () => {
  const { cargaReglas, labNuevo, labEvento, labInforme } = await import('../bridge/laboratorio.mjs');
  const R = cargaReglas(), B = 1797500000000, S = labNuevo(R, [{ id: 'a', lista: 'Nunca', m: 'precio', op: '<', v: 1 }], {});
  for (let i = 0; i < 9; i++) for (const s of [0, 30]) labEvento(S, { type: 'trade', symbol: 'MNQ', price: i < 6 ? 100 : 100 - (i - 5) * 11, size: 1, side: 'A', time: B + i * 60000 + s * 1000 });
  assert.equal(S.cob.movs.length, 1); assert.ok(S.cob.movs[0].pts < -30); assert.match(S.cob.movs[0].regla, /^Delta del minuto <= -\d+ AND CVD desde que conectaste < 0/);
  const inf = labInforme([], ['eventos-2026-12-17.jsonl'], 'MNQ', S.cob.movs.map(m => ({ ...m, dia: 'eventos-2026-12-17.jsonl' })));
  assert.ok(inf.includes('| eventos-2026-12-17.jsonl | 1 |') && inf.includes('caída de ') && inf.includes('Delta del minuto <= -'));
});
test('Indicador puente de Quantower: arranca con el gráfico, solo lee y comparte turno con la estrategia para no enviar doble', () => {
  const rd = f => fs.readFileSync(new URL('../bridge/quantower/' + f, import.meta.url), 'utf8'), ind = rd('PuenteInd.cs'), env = rd('Envio.cs');
  assert.match(ind, /class NqaPuente : Indicator/); assert.match(ind, /new Envio\(Puerto, simbolo, ContratoActual\(sym\), Historial, LibroActual/);
  for (const src of [ind, rd('PuenteNQ.cs')]) {
    assert.match(src, /Envio\.ContratoReal\(simbolo, s\.Name, s\.Id, s\.Description\)/, 'El código de contrato procede exclusivamente de metadatos explícitos');
    assert.match(src, /e\.Operacion\(x\.Time, x\.Price, x\.Size, 'B', ContratoActual\(s\)\)/, 'Cada operación conserva el contrato de su símbolo, también tras cambiar de vencimiento');
  }
  assert.doesNotMatch(ind, /PlaceOrder|ModifyOrder|CancelOrder|ClosePosition|\bAccount\b|\bCore\b|\.Positions|\.Orders|https?:/);
  assert.match(env, /new Semaphore\(1, 1, "NqAcademyPuente-"/); assert.match(env, /if \(!dueno && !\(dueno = turno\.WaitOne\(0\)\)\) return;/); assert.match(env, /turno\.Release\(\)/);
  assert.match(rd('instalar.ps1'), /Indicadores\.cs" "\$PSScriptRoot\\Envio\.cs" "\$PSScriptRoot\\PuenteInd\.cs"/);
});
test('Historial de avisos: sobrevive al cierre, se une sin repetir entre equipos y al abrir vuelven solo los de hoy', async () => {
  const R = escaner(), J = x => JSON.parse(JSON.stringify(x)), hoy = new Date(2026, 11, 17, 10, 0).getTime(), ayer = hoy - 86400000;
  const a = (lista, t, fin, pts = 0) => ({ lista, t, entrada: 100, sl: 95, tp: 110, dir: 1, slPts: 5, tpPts: 10, pts, fin, tFin: fin ? t + 60000 : 0 });
  const u = J(R.regAvisosUnir([a('A', hoy, ''), a('B', ayer, 'SL', -5), { lista: 'Rota', t: 'x' }, { lista: '<b>x</b>', t: hoy + 5, entrada: 1, fin: '<img>' }], [a('A', hoy, 'TP', 11), a('C', hoy + 1000, '')]));
  assert.deepEqual(u.map(x => [x.lista, x.fin]), [['B', 'SL'], ['A', 'TP'], ['<b>x</b>', ''], ['C', '']], 'el mismo aviso una vez, con su resultado; lo roto fuera; un resultado raro se descarta');
  assert.equal(R.regAvisosUnir(Array.from({ length: 260 }, (_, i) => a('L', hoy + i, '')), []).length, 200);
  const G = R.regSegSuma(R.regSegNuevo(), [a('B', ayer, 'SL'), a('A', hoy - 3600000, ''), a('C', hoy - 60000, ''), a('D', hoy - 120000, 'TP', 10)], hoy);
  assert.deepEqual([...G.hist.map(x => x.lista)], ['A', 'D', 'C'], 'solo los de hoy'); assert.deepEqual(Object.keys(G.ab), ['C'], 'el abierto hace un minuto se sigue midiendo; el de hace una hora no');
  R.regSegSuma(G, [a('C', hoy - 60000, '')], hoy); assert.equal(G.hist.length, 3, 'no duplica');
  const res = R.regEval([{ id: 'r', lista: 'C', m: 'delta', op: '>', v: 0 }], { precio: 111, delta: 1 }, {}); R.regSeguir(G, res, hoy); assert.equal(G.ab.C.fin, 'TP'); assert.notEqual(R.regFirma(G), '3|1');
  const nube = { data: { 'nq2.avisos': [a('X', hoy - 5000, 'SL', -5)] } }, call = async (fn, b) => { if (fn === 'save_progress') nube.data = J(b.p_data); return fn === 'load_progress' ? J(nube) : 'T'; };
  const m = J(await R.regSync(call, 'ABCDEFGH23456789', { reglas: [], cfg: {}, avisos: G.hist }));
  assert.deepEqual(m.avisos.map(x => x.lista), ['A', 'D', 'C', 'X']); assert.equal(nube.data['nq2.avisos'].length,1,'el historial no provoca escrituras de precios al perfil');
  assert.ok(R.cobHtml(R.cobNuevo(), res, G).includes('Avisos de hoy (3)'));
});
test('Resumen automático a las 15:05 de este equipo, una vez al día y solo si hubo datos; en repetición la hora sale de la sesión grabada', () => {
  const R = escaner(), C = R.cobNuevo(), h = (hh, mm, d = 17) => new Date(2026, 11, d, hh, mm).getTime();
  assert.equal(R.cobAuto(C, h(15, 4), true), false); assert.equal(R.cobAuto(C, h(15, 5), false), false, 'sin datos no hay resumen'); assert.equal(C.ver, false);
  assert.equal(R.cobAuto(C, h(15, 5), true), true); assert.equal(C.ver, true); assert.equal(R.cobAuto(C, h(16, 0), true), false, 'una vez al día'); assert.equal(R.cobAuto(C, h(15, 6, 18), true), true, 'al día siguiente, otra vez');
  const velas = [570, 571, 572].map(m => [m, 100, 101, 99, 100, 10]);
  assert.equal(R.cobHora(R.cobTiempo('2026-12-16', velas)), '09:32'); assert.equal(R.cobHora(R.cobTiempo('2026-07-01', velas)), '09:32', 'también en horario de verano');
  assert.equal(R.cobHora(R.cobTiempo('2026-12-16', [[1080, 1, 1, 1, 1, 1], [1081, 1, 1, 1, 1, 1]])), '18:01'); assert.equal(R.cobTiempo('2026-12-16', velas) - R.cobTiempo('2026-12-16', velas.slice(0, 1)), 120000, 'un minuto por vela, siempre hacia delante');
  const conHora = [...velas]; conHora[2] = Object.assign([...velas[2]], { ts: 1797500000000 }); assert.equal(R.cobTiempo('2026-12-16', conHora), 1797500000000, 'si la vela trae su hora, manda');
  assert.equal(R.cobTiempo('', velas), 180000, 'sin fecha: reloj de la propia repetición');
});
test('Sincronización: la página guarda con una sola llamada y solo repite cuando otro equipo guardó antes', async () => {
  const src = fs.readFileSync(new URL('../src/sync.js', import.meta.url), 'utf8'), reglas = fs.readFileSync(new URL('../src/reglas.js', import.meta.url), 'utf8');
  const mem = { 'nq2.sync': '{"code":"ABCDEFGH23456789","at":"T1","dirty":true}', 'nq2.reglas': '[{"id":"a","lista":"A","m":"precio","op":">","v":1}]', 'nq2.reglasCfg': '{"A":{"sl":9,"tp":9,"dir":1,"t":500}}' }, llamadas = [];
  let otro = null;
  const ctx = { BK_KEY: /^nq2?\.[\w.-]{1,40}$/, localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } }, store: { get: (k, d) => (mem[k] ? JSON.parse(mem[k]) : d) }, backupMake: () => ({ data: Object.fromEntries(Object.entries(mem).filter(([k]) => k !== 'nq2.sync').map(([k, v]) => [k, JSON.parse(v)])) }),
    syncParse: c => c, syncCall: async (fn, b) => { llamadas.push([fn, b.p_at, JSON.parse(JSON.stringify(b.p_data))]); if (otro) { const r = { conflicto: true, data: otro, updated_at: 'T9' }; otro = null; return r; } return { updated_at: 'T' + (llamadas.length + 1) }; } };
  const { syncPush } = vm.runInNewContext(reglas + '\n' + src.slice(src.indexOf('const syncState'), src.indexOf('// Combina lo del servidor')) + ';({ syncPush })', ctx);
  assert.equal(await syncPush(), true); assert.deepEqual(llamadas.map(l => [l[0], l[1]]), [['save_progress_si', 'T1']], 'una sola llamada, con el sello de la última vez');
  assert.deepEqual(JSON.parse(mem['nq2.sync']), { code: 'ABCDEFGH23456789', at: 'T2', dirty: false });
  otro = { 'nq2.reglas': [{ id: 'b', lista: 'B', m: 'cvd', op: '>=', v: 0 }, { id: 'a0', lista: 'A', m: 'precio', op: '>', v: 0 }], 'nq2.reglasCfg': { A: { sl: 1, tp: 1, dir: 1, t: 100 }, B: { sl: 7, tp: 7, dir: 1, t: 900 } }, 'nq2.avisos': [{ lista: 'B', t: 5, entrada: 1 }] };
  assert.equal(await syncPush(), true); assert.equal(llamadas.length, 3, 'otro equipo guardó: se combina y se reintenta una vez'); assert.equal(llamadas[2][1], 'T9');
  assert.deepEqual(llamadas[2][2]['nq2.reglas'].map(r => r.id).sort(), ['a', 'b'], 'sube mi lista A (más nueva) y la B del otro equipo'); assert.equal(llamadas[2][2]['nq2.avisos'],undefined,'se excluyen los avisos con precios del RPC');
  assert.doesNotMatch(src.slice(src.indexOf('async function syncPush'), src.indexOf('function syncReglas')), /syncPull|load_progress/);
});
test('NotebookLM: un resumen por unidad con todas las lecciones, sus cuatro apartados y tres preguntas, sin tocar las lecciones', async () => {
  const { cargar, unidad, leccion, recursos } = await import('./notebooklm.mjs'), { LEVELS, FACTS, GLOSS } = cargar(), rd = f => fs.readFileSync(new URL('../docs/notebooklm/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const archivos = fs.readdirSync(new URL('../docs/notebooklm/', import.meta.url)).filter(f => /^unidad-/.test(f)).sort(); assert.equal(archivos.length, LEVELS.length+1);
  LEVELS.forEach((lv, i) => { const md = unidad(lv, FACTS[lv.id]); assert.equal(rd(archivos[i]), md, archivos[i] + ' está al día (node scripts/notebooklm.mjs)');
    for (const t of ['### Puntos clave', '### Reglas y patrones que enseña', '### Ejemplo con números', '### Autoevaluación']) assert.equal(md.split(t).length - 1, lv.lessons.length, t);
    for (const L of lv.lessons) { const s = leccion(L, 1, lv.id), n = s.split('### Puntos clave')[1].split('###')[0].trim().split('\n').length; assert.ok(n >= 5 && n <= 8, L.id + ': ' + n + ' puntos'); assert.match(s, /\n1\. .*\n2\. .*\n3\. Ejercicio: /); assert.doesNotMatch(s, /<\/?[a-z]+>|&[a-z]+;/); assert.match(s.split('### Ejemplo con números')[1].split('###')[0], /\d/, L.id + ': ejemplo con cifras'); } });
  const extra=recursos();assert.equal(rd('unidad-5-recursos.md'),extra,'la sexta fuente se regenera sin cambios manuales');
  for(const [termino,definicion]of GLOSS){assert.ok(extra.includes(termino),termino);assert.ok(extra.includes(definicion.replace(/<[^>]+>/g,'')),termino+' conserva la definición de la página');}
  for(const t of ['### Puntos clave','### Reglas y patrones que enseña','### Ejemplo con números','### Autoevaluación'])assert.equal(extra.split(t).length-1,4,t+' en los cuatro recursos');
  assert.match(extra,/Glosario completo/);assert.match(extra,/Dónde poner el TP y el SL/);assert.match(extra,/Biblioteca/);assert.match(extra,/Simulador/);assert.doesNotMatch(extra,/\$\{|<\/?[a-z]+>|cuaderno-[a-z0-9]/);
  assert.match(rd('README.md'), /5 unidades y 68 lecciones/); assert.doesNotMatch(archivos.map(rd).join(''), /datos-locales|eventos-20/);
});

test('NotebookLM: los chats pegados se guardan limpios y entran en el perfil', () => {
  const eng = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8'), ctx = {}; vm.createContext(ctx);
  vm.runInContext(eng.slice(eng.indexOf('function nblmAdd'), eng.indexOf('const NBLM_SRC')) + '; this.nblmAdd = nblmAdd;', ctx);
  const l = ctx.nblmAdd([], '', '  Hola\nmundo ', 5); assert.equal(l[0].ti, 'Hola'); assert.equal(l[0].tx, 'Hola\nmundo'); assert.equal(l[0].t, 5);
  assert.equal(ctx.nblmAdd(l, 'x', '   ', 6), l, 'vacío no guarda'); assert.equal(ctx.nblmAdd(l, 'T', 'a'.repeat(30000), 7)[0].tx.length, 20000);
  assert.equal(ctx.nblmAdd(Array.from({ length: 100 }, () => ({ t: 1, ti: 'a', tx: 'b' })), 'n', 'n', 8).length, 100);
  assert.match(fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8'), /BK_KEY = \/\^nq2\?\\\./, 'nq2.nblm viaja con el perfil');
  assert.match(eng, /esc\(c\.tx\)/, 'el texto pegado se escapa');
});

async function comprobarVigilanteUnico(t) {
  const script = fileURLToPath(new URL('../bridge/siempre.ps1', import.meta.url)), src = fs.readFileSync(script, 'utf8');
  assert.match(src, /NombreMutex\s*=\s*'Global\\NqAcademy-Puente-Vigilante'/);
  assert.match(src, /Invoke-VigilanteUnico -Nombre \$NombreMutex -Accion/);
  if (process.platform !== 'win32') return; // la prueba de procesos usa el PowerShell de Windows; no toca la tarea real
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-mutex-')), hijos = [], nombre = 'Global\\NqaPrueba-' + path.basename(dir);
  const driver = path.join(dir, 'mutex.ps1'), salir = path.join(dir, 'salir');
  fs.writeFileSync(driver, `param($Fuente, $Nombre, $Marca, $Salir, $Retener, $Permitir)
$ErrorActionPreference = 'Stop'
$tokens = $null; $errores = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($Fuente, [ref]$tokens, [ref]$errores)
if ($errores.Count) { throw 'Script PowerShell invalido' }
$funcion = $ast.Find({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Invoke-VigilanteUnico' }, $true)
Invoke-Expression $funcion.Extent.Text
$observador = $null
try {
  if ($Retener) {
    $observador = [System.Threading.Mutex]::OpenExisting($Nombre)
    [System.IO.File]::WriteAllText($Retener, 'listo')
    while (-not [System.IO.File]::Exists($Permitir)) { Start-Sleep -Milliseconds 30 }
  }
  Invoke-VigilanteUnico -Nombre $Nombre -Accion {
    [System.IO.File]::WriteAllText($Marca, $PID.ToString())
    while (-not [System.IO.File]::Exists($Salir)) { Start-Sleep -Milliseconds 30 }
  }
}
finally { if ($observador) { $observador.Dispose() } }
`);
  const lanzar = (marca, fin = salir, retener = '', permitir = '') => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', driver, script, nombre, marca, fin, ...(retener ? [retener, permitir] : [])], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let error = ''; child.stderr.on('data', b => { error += b; });
    const done = new Promise((resolve, reject) => { child.on('error', reject); child.on('exit', (code, signal) => resolve({ code, signal, error })); });
    done.catch(() => {}); const h = { child, done }; hijos.push(h); return h;
  };
  t.after(async () => { for (const h of hijos) if (h.child.exitCode == null && h.child.signalCode == null) h.child.kill(); await Promise.allSettled(hijos.map(h => h.done)); fs.rmSync(dir, { recursive: true, force: true }); });
  const limite = async p => {
    let timer;
    try { return await Promise.race([p, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('El proceso de prueba no termino')), 15000); })]); }
    finally { clearTimeout(timer); }
  };
  const esperarMarca = async marca => {
    const fin = Date.now() + 15000;
    while (!fs.existsSync(marca)) { if (Date.now() > fin) throw new Error('El mutex no admitio al vigilante de prueba'); await new Promise(r => setTimeout(r, 30)); }
  };
  const primera = path.join(dir, 'primera'), duplicada = path.join(dir, 'duplicada'), tercera = path.join(dir, 'tercera');
  const uno = lanzar(primera); await esperarMarca(primera);
  const dos = await limite(lanzar(duplicada).done); assert.equal(dos.code, 0, dos.error); assert.equal(fs.existsSync(duplicada), false, 'el duplicado no ejecuta ni el arranque del puente');
  fs.writeFileSync(salir, ''); const salida = await limite(uno.done); assert.equal(salida.code, 0, salida.error);
  const tres = await limite(lanzar(tercera).done); assert.equal(tres.code, 0, tres.error); assert.equal(fs.existsSync(tercera), true, 'el finally libera el mutex');
  const abandonada = path.join(dir, 'abandonada'), recuperada = path.join(dir, 'recuperada');
  const cuatro = lanzar(abandonada, path.join(dir, 'no-salir')); await esperarMarca(abandonada);
  const esperando = path.join(dir, 'observador-listo'), permitir = path.join(dir, 'permitir');
  const recuperacion = lanzar(recuperada, salir, esperando, permitir); await esperarMarca(esperando);
  cuatro.child.kill(); await limite(cuatro.done); fs.writeFileSync(permitir, '');
  const cinco = await limite(recuperacion.done); assert.equal(cinco.code, 0, cinco.error); assert.equal(fs.existsSync(recuperada), true, 'se recupera un mutex abandonado que otro proceso mantuvo abierto');
}

test('Puente: aviso solo sonoro y vigilante único con recuperación del mutex', async contexto => {
  const { avisoCorte } = await import('../bridge/puente.mjs'), t = (d, h, m) => Date.UTC(2026, 11, d, h + 6, m); // 21-dic-2026 es lunes
  assert.equal(avisoCorte(t(21, 9, 0), t(21, 8, 57), false), true); assert.equal(avisoCorte(t(21, 9, 0), t(21, 8, 59), false), false, 'menos de 2 minutos');
  assert.equal(avisoCorte(t(21, 9, 0), t(21, 8, 0), true), false, 'ya avisó'); assert.equal(avisoCorte(t(21, 8, 25), t(21, 6, 0), false), false, 'no avisa antes de RTH');
  assert.equal(avisoCorte(t(21, 8, 24), t(21, 6, 0), false), false); assert.equal(avisoCorte(t(21, 15, 0), t(21, 12, 0), false), false, 'a las 15:00 ya no');
  assert.equal(avisoCorte(t(19, 10, 0), t(19, 8, 0), false), false, 'sábado'); assert.equal(avisoCorte(t(20, 10, 0), t(20, 8, 0), false), false, 'domingo');
  assert.match(fs.readFileSync(new URL('../bridge/siempre.ps1', import.meta.url), 'utf8'), /puente-registro\.log/);
  assert.doesNotMatch(fs.readFileSync(new URL('../bridge/puente.mjs', import.meta.url), 'utf8'), /Popup|MessageBox/, 'el aviso es solo sonido: nada de ventanas en horario de mercado');
  await comprobarVigilanteUnico(contexto);
});

test('Vigilante completo Windows: muerte abrupta y arranque nuevo recuperan log y servidor aislado', {skip:process.platform!=='win32',timeout:60000}, async t=>{
 const fuente=fileURLToPath(new URL('../bridge/siempre.ps1',import.meta.url)),src=fs.readFileSync(fuente,'utf8');
 assert.match(src,/GetActiveTcpListeners/,'el arranque no depende de autoload CIM');assert.doesNotMatch(src,/Get-NetTCPConnection/);assert.match(src,/antes del mutex/);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-vigilante-real-')),nombre='Local\\NqaRecuperacion-'+path.basename(dir),hijos=[],nodos=[],detenidos=new Set();
 const fixture=path.join(dir,'servidor.mjs'),observador=path.join(dir,'observador.ps1'),listo=path.join(dir,'observador-listo'),fin=path.join(dir,'fin-observador');
 fs.writeFileSync(fixture,`import http from 'node:http';import fs from 'node:fs';import path from 'node:path';const a=process.argv;const raiz=path.dirname(a[a.indexOf('--grabar')+1]);const s=http.createServer((q,r)=>r.end(JSON.stringify({fixture:true,pid:process.pid})));s.listen(0,'127.0.0.1',()=>{const f=path.join(raiz,'hijo-'+process.pid+'.json'),texto=JSON.stringify({pid:process.pid,port:s.address().port});fs.writeFileSync(f+'.tmp',texto.slice(0,4));setTimeout(()=>{fs.writeFileSync(f+'.tmp',texto);fs.renameSync(f+'.tmp',f);},40);});`);
 fs.writeFileSync(observador,`param($Nombre,$Listo,$Fin)\n$m=[Threading.Mutex]::OpenExisting($Nombre);try{[IO.File]::WriteAllText($Listo,'listo');while(-not [IO.File]::Exists($Fin)){Start-Sleep -Milliseconds 20}}finally{$m.Dispose()}`);
 function lanzar(archivo,args){const h=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',archivo,...args],{windowsHide:true,stdio:['ignore','ignore','pipe']});let error='';h.stderr.on('data',b=>error+=b);const cierre=new Promise(r=>h.once('close',r));const salida=new Promise((r,j)=>{h.once('error',j);h.once('exit',code=>r({code,error}));});salida.catch(()=>{});const p={h,salida,cierre};hijos.push(p);return p;}
 const esperar=async f=>{const limite=Date.now()+15000;while(!f()){if(Date.now()>limite)throw Error('No arrancó el vigilante aislado: '+(fs.existsSync(path.join(dir,'puente-registro.log'))?fs.readFileSync(path.join(dir,'puente-registro.log'),'utf8'):''));await new Promise(r=>setTimeout(r,30));}};
 const datos=()=>fs.readdirSync(dir).filter(f=>/^hijo-\d+\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
 const iniciar=()=>lanzar(fuente,['-RaizDatos',dir,'-Puerto','0','-NombreMutex',nombre,'-ArchivoPuente',fixture]);
 t.after(async()=>{
  for(const {h}of hijos)if(h.exitCode===null&&h.signalCode===null)h.kill();
  for(const p of new Map([...nodos,...datos()].map(p=>[p.pid,p])).values())if(!detenidos.has(p.pid)){try{process.kill(p.pid);}catch{}detenidos.add(p.pid);}
  let reloj;try{await Promise.race([Promise.allSettled(hijos.map(p=>p.cierre)),new Promise(r=>{reloj=setTimeout(r,5000);})]);}finally{clearTimeout(reloj);}
  await borrarTemporalVigilante(dir);
 });
 const primero=iniciar();await esperar(()=>datos().length===1);const a=datos()[0];nodos.push(a);assert.doesNotMatch(fs.readFileSync(path.join(dir,'puente-registro.log'),'utf8'),/testigo visual arrancado/,'A10 arranca sin icono visual, sin flags adicionales');
 lanzar(observador,[nombre,listo,fin]);await esperar(()=>fs.existsSync(listo));
 primero.h.kill();await primero.salida;process.kill(a.pid);detenidos.add(a.pid);
 const log=path.join(dir,'puente-registro.log');assert.doesNotMatch(fs.readFileSync(log,'utf8'),/puente cerrado/,'el dueño murió sin ejecutar finally ni registrar cierre');
 const segundo=iniciar();await esperar(()=>datos().length===2);const b=datos().find(x=>x.pid!==a.pid);nodos.push(b);
 assert.deepEqual(await(await fetch('http://127.0.0.1:'+b.port+'/estado')).json(),{fixture:true,pid:b.pid});assert.match(fs.readFileSync(log,'utf8'),/mutex abandonado recuperado/);
 const repetido=iniciar();const r=await repetido.salida;assert.equal(r.code,0,r.error);assert.equal(datos().length,2,'no arranca un tercer servidor');assert.equal(segundo.h.exitCode,null);
 fs.writeFileSync(fin,'');
});

test('Temporal del vigilante Windows: reintenta EPERM real sin bloquear el event loop', {skip:process.platform!=='win32',timeout:45000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-vigilante-real-')),archivo=path.join(dir,'abierto.txt'),liberar=dir+'-liberar';fs.writeFileSync(archivo,'fixture');
 const q=s=>"'"+s.replace(/'/g,"''")+"'",script=`$ErrorActionPreference='Stop';$h=[IO.File]::Open(${q(archivo)},[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None);try{[Console]::WriteLine('NQA_BLOQUEADO');while(-not [IO.File]::Exists(${q(liberar)})){Start-Sleep -Milliseconds 20}}finally{$h.Dispose()}`;
 const h=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['ignore','pipe','pipe']}),cerrado=new Promise(r=>h.once('close',r));let stdout='',stderr='',reloj;
 h.stderr.on('data',b=>stderr+=b);
 const listo=new Promise((r,j)=>{reloj=setTimeout(()=>j(Error('No se confirmó el bloqueo: '+stderr)),15000);h.stdout.on('data',b=>{stdout+=b;if(stdout.includes('NQA_BLOQUEADO')){clearTimeout(reloj);r();}});h.once('error',j);h.once('close',()=>j(Error('Auxiliar terminó antes del bloqueo')));});
 t.after(async()=>{clearTimeout(reloj);if(h.exitCode===null&&h.signalCode===null)h.kill();await cerrado;if(fs.existsSync(liberar))fs.unlinkSync(liberar);await borrarTemporalVigilante(dir);});
 await listo;assert.throws(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:0}),e=>['EPERM','EBUSY','EACCES'].includes(e.code));
 const soltar=setTimeout(()=>fs.writeFileSync(liberar,'fin'),250);try{await borrarTemporalVigilante(dir);}finally{clearTimeout(soltar);}
 assert.equal(fs.existsSync(dir),false);assert.equal(await cerrado,0);
});

test('Fase 5: el día solo es completo de 8:30 a 15:00 sin cortes de más de 60 s', async contexto => {
  const { revisarDia, ventana } = await import('../bridge/revisar-dia.mjs'), [ini, fin] = ventana('eventos-2026-12-21.jsonl');
  assert.equal(new Date(ini).toISOString(), '2026-12-21T14:30:00.000Z'); assert.equal(fin - ini, 6.5 * 3600000); assert.equal(ventana('otro.jsonl'), null);
  const cada = (a, b, paso, type = 'trade', symbol = 'MNQ') => { const o = []; for (let x = a; x < b; x += paso) o.push({ type, recv: x, symbol }); return o; };
  const lleno = revisarDia([...cada(ini - 600000, fin + 600000, 30000), { type: 'book', recv: ini + 5, symbol: 'MNQ' }, { type: 'inicio', recv: ini + 6 }].sort((x, y) => x.recv - y.recv), ini, fin); // el archivo viene en orden de llegada
  assert.equal(lleno.completa, true); assert.equal(lleno.libros, 1); assert.equal(lleno.operaciones, 780); assert.equal(lleno.primero, ini);
  const tarde = revisarDia(cada(ini + 90000, fin, 30000), ini, fin); assert.equal(tarde.completa, false); assert.equal(tarde.cortes[0].minutos, 1.5);
  const pronto = revisarDia(cada(ini, fin - 120000, 30000), ini, fin); assert.equal(pronto.cortes.length, 1); assert.equal(pronto.cortes[0].hasta, fin);
  const hueco = revisarDia([...cada(ini, ini + 3600000, 30000), ...cada(ini + 3600000 + 300000, fin, 30000)], ini, fin); assert.equal(hueco.cortes.length, 1); assert.equal(hueco.cortes[0].minutos, 5.5);
  assert.equal(revisarDia(cada(ini, fin, 60000), ini, fin).completa, true, '60 s justos no es corte'); assert.equal(revisarDia([], ini, fin).cortes[0].minutos, 390);
  assert.equal(revisarDia(cada(ini, fin, 30000, 'trade', 'ES'), ini, fin, 'MNQ').completa, false, 'otro símbolo no cuenta');
  const { ejecutarRevision } = await import('../bridge/supervision.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-revision-')), grabar = path.join(dir, 'eventos'); fs.mkdirSync(grabar);
  contexto.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const archivo = path.join(grabar, 'eventos-2026-12-21.jsonl');
  fs.writeFileSync(archivo, cada(ini, fin, 30000).map(e => JSON.stringify(e)).join('\n'));
  const completa = await ejecutarRevision(grabar, '2026-12-21'); assert.equal(completa.codigo, 0); assert.match(completa.texto, /^COMPLETA:/);
  fs.writeFileSync(archivo, JSON.stringify({ type: 'trade', symbol: 'MNQ', recv: ini + 90000 }) + '\n');
  const incompleta = await ejecutarRevision(grabar, '2026-12-21'); assert.equal(incompleta.codigo, 2); assert.match(incompleta.texto, /^INCOMPLETA:/); assert.match(incompleta.texto, /Cortes de más de 60 s/);
  const ausente = await ejecutarRevision(grabar, '2026-12-22'); assert.equal(ausente.codigo, 2); assert.match(ausente.texto, /No existe el archivo/);
});

async function comprobarSupervision(contexto) {
  const { crearSupervision, revisionPendiente, fechaLocal } = await import('../bridge/supervision.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-supervision-')), grabar = path.join(dir, 'eventos'); fs.mkdirSync(grabar);
  contexto.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const t = (d, h, m, s = 0) => Date.UTC(2026, 11, d, h + 6, m, s);
  fs.writeFileSync(path.join(grabar, 'eventos-2026-12-18.jsonl'), '');
  assert.equal(revisionPendiente(t(18, 16, 30), grabar), '2026-12-18', 'recupera el viernes después de las 15:59');
  assert.equal(revisionPendiente(t(19, 10, 0), grabar), '2026-12-18', 'el sábado recupera el viernes');
  assert.equal(revisionPendiente(t(21, 8, 15), grabar), '2026-12-18', 'antes del cierre no revisa el lunes');
  fs.writeFileSync(path.join(dir, 'fase5-2026-12-18.txt'), 'INCOMPLETA: prueba\n');
  assert.equal(revisionPendiente(t(21, 15, 0), grabar), '', 'la sesión en curso no se da por terminada');
  fs.writeFileSync(path.join(grabar, 'eventos-2026-12-21.jsonl'), '');
  assert.equal(revisionPendiente(t(21, 15, 1), grabar), '2026-12-21');
  let ahora = t(21, 8, 33), llamadas = 0, sonidos = 0, terminar;
  const s = crearSupervision({ grabar, activo: true, ahora: () => ahora, revisar: async () => { llamadas++; await new Promise(r => { terminar = r; }); return { codigo: 0, texto: 'COMPLETA: prueba sintética\n' }; }, sonido: async () => { sonidos++; return { ok: true, detalle: 'prueba, no se reproduce audio' }; }, registrar: () => {} });
  assert.match(s.texto(), /Última revisión \(este arranque\): ninguna/);
  ahora = t(21, 8, 36);
  for (const symbol of ['NQ', 'ES', 'MES']) s.recibido({ symbol, type: 'trade' });
  await s.pulso(); await new Promise(r => setImmediate(r));
  assert.equal(sonidos, 1); assert.equal(s.estado.ultimoCorte.desde, t(21, 8, 33)); assert.equal(s.estado.ultimoCorte.detectado, ahora);
  assert.match(s.texto(), /comando completado: prueba/);
  await s.pulso(); assert.equal(sonidos, 1, 'un sonido por corte');
  s.recibido({ symbol: 'MNQ', type: 'trade' }); assert.equal(s.estado.ultimoCorte.hasta, ahora, 'se muestra cuándo volvió el dato del contrato');
  ahora = t(21, 15, 1); const a = s.pulso(), b = s.pulso(); await new Promise(r => setImmediate(r));
  assert.equal(llamadas, 1, 'dos pulsos no duplican la revisión'); assert.equal(s.estado.revisionEnCurso, '2026-12-21');
  terminar(); await Promise.all([a, b]); assert.equal(s.estado.ultimaRevision.resultado, 'COMPLETA'); assert.equal(s.estado.ultimaRevision.hora, ahora);
  assert.match(s.texto(), /día 2026-12-21 · COMPLETA/); assert.equal(s.estado.revisionEnCurso, '');
  await s.pulso(); assert.equal(llamadas, 1, 'no vuelve a revisar un informe guardado');
  let intentos = 0;
  ahora = t(22, 16, 0);
  const error = crearSupervision({ grabar, activo: true, ahora: () => ahora, revisar: async () => { intentos++; if (intentos === 1) throw new Error('fallo de prueba'); return { codigo: 2, texto: 'INCOMPLETA: prueba\n' }; }, registrar: () => {} });
  await error.pulso(); assert.equal(error.estado.ultimaRevision.resultado, 'ERROR'); assert.match(error.texto(), /fallo de prueba/);
  assert.equal(fs.existsSync(path.join(dir, 'fase5-2026-12-22.txt')), false, 'el error no se disfraza de informe terminado');
  await error.pulso(); assert.equal(intentos, 1, 'espera antes de reintentar'); ahora += 60000; await error.pulso(); assert.equal(intentos, 2); assert.equal(error.estado.ultimaRevision.resultado, 'INCOMPLETA');
  fs.writeFileSync(path.join(dir, 'fase5-2026-12-22.txt'), ''); assert.equal(revisionPendiente(ahora, grabar), '2026-12-22', 'recupera un informe vacío dejado por una caída');
  fs.writeFileSync(path.join(dir, 'fase5-2026-12-22.txt'), 'Uso: revisar-dia.mjs'); assert.equal(revisionPendiente(ahora, grabar), '2026-12-22', 'un mensaje de error antiguo tampoco se da por informe válido');
  const apagado = crearSupervision({ grabar, activo: false, ahora: () => ahora, revisar: () => { throw new Error('no debe revisar'); }, sonido: () => { throw new Error('no debe avisar'); } });
  ahora += 180000; await apagado.pulso(); assert.match(apagado.texto(), /inactiva/); assert.equal(apagado.estado.ultimaRevision, null); assert.equal(apagado.estado.ultimoCorte, null);
  const tz = spawnSync(process.execPath, ['--input-type=module', '-e', `import {fechaLocal,tocaRevisar} from ${JSON.stringify(new URL('../bridge/supervision.mjs', import.meta.url).href)};const t=new Date('2026-12-22T00:30:00Z');console.log(JSON.stringify([fechaLocal(t),tocaRevisar(t,''),t.toISOString().slice(0,10)]));`], { encoding: 'utf8', env: { ...process.env, TZ: 'America/Adak' } });
  assert.equal(tz.status, 0, tz.stderr); assert.deepEqual(JSON.parse(tz.stdout), ['2026-12-21', '2026-12-21', '2026-12-22'], 'el nombre de la grabación y la revisión usan el día local, también al oeste de UTC');
  assert.equal(fechaLocal(t(21, 15, 1)), '2026-12-21');
}

async function comprobarEstadoHTTP(contexto) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-estado-'));
  contexto.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // Copia aislada: CI no tiene data/replay.json (está ignorado). No leer datos privados
  // ni escribir en la copia de trabajo para preparar el modo demo de esta prueba.
  const programa = path.join(dir, 'programa'); fs.mkdirSync(path.join(programa, 'bridge'), { recursive: true }); fs.mkdirSync(path.join(programa, 'data'));
  for (const f of ['puente.mjs', 'supervision.mjs', 'laboratorio-auto.mjs', 'calendario.mjs', 'flujo.mjs', 'revisar-dia.mjs']) fs.copyFileSync(new URL('../bridge/' + f, import.meta.url), path.join(programa, 'bridge', f));
  const barras = Array.from({ length: 60 }, (_, i) => `${i},100,101,99,100,1`);
  fs.writeFileSync(path.join(programa, 'data', 'replay.json'), JSON.stringify({ sessions: [{ bars: barras }], sessionsES: [{ bars: barras }] }));
  for (const modo of ['vivo', 'demo', 'repetir']) {
    const carpeta = path.join(dir, modo), grabar = path.join(carpeta, 'eventos'); fs.mkdirSync(grabar, { recursive: true });
    let port = 0;
    const args = [path.join(programa, 'bridge', 'puente.mjs'), '--port', '0', '--grabar', grabar];
    if (modo === 'demo') args.push('--demo');
    if (modo === 'repetir') { const f = path.join(carpeta, 'prueba.jsonl'); fs.writeFileSync(f, JSON.stringify({ type: 'trade', symbol: 'MNQ', price: 100, size: 1, side: 'B', recv: 1000000, time: 1000000 }) + '\n'); args.push('--repetir', f); }
    const child = spawn(process.execPath, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); let error = '';
    child.stderr.on('data', b => { error += b; port = Number(/Abre la página en http:\/\/127\.0\.0\.1:(\d+)/.exec(error)?.[1] || 0); });
    const done = new Promise((resolve, reject) => { child.on('error', reject); child.on('exit', resolve); }); done.catch(() => {});
    let terminado = false; done.then(() => { terminado = true; }, () => { terminado = true; });
    const parar = async () => { if (!terminado) child.kill(); await done; };
    contexto.after(parar);
    try {
      let texto = '', intentos = 0;
      while (++intentos <= 100) {
        if (terminado) throw new Error('El puente de prueba terminó: ' + error);
        if (!port) { await new Promise(r => setTimeout(r, 30)); continue; }
        try { const r = await fetch(`http://127.0.0.1:${port}/estado`, { signal: AbortSignal.timeout(500) }); assert.equal(r.status, 200); texto = await r.text(); if (modo !== 'vivo' || texto.includes('· INCOMPLETA ·')) break; } catch (e) { if (intentos === 100) throw e; }
        await new Promise(r => setTimeout(r, 30));
      }
      assert.ok(texto, error);
      if (modo === 'vivo') { assert.match(texto, /Grabación local: activa/); assert.match(texto, /America\/New_York/); assert.match(texto, /solo sonido, sin ventana/); assert.match(texto, /Última revisión \(este arranque\): .*INCOMPLETA/); assert.equal(fs.readdirSync(carpeta).filter(f => /^fase5-.*\.txt$/.test(f)).length, 1, 'el arranque recupera el último día cerrado sin informe'); }
      else { assert.match(texto, /Supervisión de grabación: inactiva/); assert.doesNotMatch(texto, /Revisión automática:|Aviso de corte:/); await new Promise(r => setTimeout(r, modo === 'demo' ? 650 : 100)); assert.equal(fs.readdirSync(carpeta).filter(f => /^fase5-/.test(f)).length, 0); assert.deepEqual(fs.readdirSync(grabar), [], 'demo y repetición no se mezclan con las grabaciones reales'); }
    } finally { await parar(); }
  }
}

test('Fase 5: revisión tras el cierre, recuperación al arrancar y estado real por HTTP', async contexto => {
  const { tocaRevisar } = await import('../bridge/puente.mjs'), t = (d, h, m) => Date.UTC(2026, 11, d, h + 6, m);
  const dia = tocaRevisar(t(21, 15, 1), ''); assert.match(dia, /^2026-12-2[12]$/); assert.equal(tocaRevisar(t(21, 15, 30), dia), '', 'una vez por día');
  assert.equal(tocaRevisar(t(21, 15, 0), ''), ''); assert.equal(tocaRevisar(t(21, 14, 59), ''), ''); assert.equal(tocaRevisar(t(21, 16, 0), ''), '2026-12-21'); assert.equal(tocaRevisar(t(19, 15, 5), ''), '', 'sábado');
  await comprobarSupervision(contexto);
  await comprobarEstadoHTTP(contexto);
});

test('Configurar mis reglas: abrir no escribe nada, solo se guarda lo que cambió y lo personal no se toca', () => {
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), mem = new Map(), escritos = [];
  const store = { get(k, d) { return mem.has(k) ? JSON.parse(mem.get(k)) : d; }, set(k, v) { escritos.push(k); mem.set(k, JSON.stringify(v)); } };
  const dia = rd('dia.js'), est = rd('estrategia.js'), pay = rd('diario.js'), corte = (t, a, b) => t.slice(t.indexOf(a), t.indexOf(b, t.indexOf(a)));
  const ctx = { store, esc: String }; vm.createContext(ctx);
  vm.runInContext(corte(dia, 'const DAY_DEF', '// Número tal') + corte(est, 'const STRAT_DEF', 'const stratGet') + corte(pay, 'const PAYOUT_DEF', 'const PAYOUT_NAMES') + rd('misreglas.js') + ';globalThis.x={DAY_RULES,mrNow,mrDiff,mrHtml,mrIsNew:sinPerfil,MR_FIELDS};', ctx);
  const { DAY_RULES, mrNow, mrDiff, mrHtml, mrIsNew, MR_FIELDS } = ctx.x, plano = v => JSON.parse(JSON.stringify(v));
  assert.equal(mrIsNew(), true); assert.match(mrHtml(), /sin configurar/); assert.equal(DAY_RULES.maxQty, 0); assert.equal(DAY_RULES.maxPts, 0); assert.doesNotMatch(mrHtml(), /value="[^"]*(350|200|25000|2026)/, 'sin datos, el formulario sale en blanco');
  { const enBlanco = Object.fromEntries(MR_FIELDS.map(([k, f, , , , kind]) => [k + '|' + f, kind === 'dias' ? [] : kind === 'contrato' ? 'MNQ' : kind === 'time' ? '09:30' : ''])), con = o => plano(mrDiff(mrNow(), { ...enBlanco, ...o }, true));
    assert.ok(con({}).error); assert.ok(con({ 'nq2.payout|start': '2027-01-04' }).error); assert.ok(con({ 'nq2.payout|start': '2027-01-04', 'nq2.payout|payout': '1000' }).error);
    const { cambios: c } = con({ 'nq2.payout|start': '2027-01-04', 'nq2.payout|payout': '1000', 'nq2.payout|payDaily': '150' });
    assert.deepEqual([c['nq2.payout'].payMax, c['nq2.payout'].minDay, c['nq2.payout'].size, c['nq2.misreglas'], c['nq2.strategy'].maxLoss, 'stopPts' in c['nq2.strategy']], [150, 0, 0, { maxQty: 0, maxPts: 0, minGoal: 0, maxGoal: 0 }, 0, false], 'nada de la página se guarda como si fuera del usuario'); }
  mem.set('nq2.strategy', '{"maxLoss":200,"rr":1.75,"setup":"X"}'); mem.set('nq2.payout', '{"warn":[1,5],"payDaily":400,"payMax":2000,"pass":0}'); const antes = JSON.stringify([...mem]);
  assert.equal(mrIsNew(), false); assert.match(mrHtml(), /personalizadas/); assert.equal(escritos.length, 0); assert.equal(JSON.stringify([...mem]), antes);
  const form = () => Object.fromEntries(MR_FIELDS.map(([k, f, , , , kind]) => { const v = mrNow()[k + '|' + f]; return [k + '|' + f, kind === 'dias' ? v || [] : kind === 'pct' ? String(v * 100) : String(v ?? '')]; }));
  assert.deepEqual(plano(mrDiff(mrNow(), form())), { cambios: {} }, 'sin cambios no se guarda nada');
  assert.deepEqual(plano(mrDiff(mrNow(), { ...form(), 'nq2.strategy|maxLoss': '$1,500', 'nq2.misreglas|maxQty': '5', 'nq2.payout|share': '80' })), { cambios: { 'nq2.strategy': { maxLoss: 1500 }, 'nq2.misreglas': { maxQty: 5 }, 'nq2.payout': { share: 0.8 } } });
  for (const [k, v] of [['nq2.strategy|maxLoss', ''], ['nq2.strategy|maxLoss', '-5'], ['nq2.strategy|maxLoss', 'abc'], ['nq2.payout|payMax', '10'], ['nq2.payout|start', ''], ['nq2.misreglas|minGoal', '700']]) assert.ok(mrDiff(mrNow(), { ...form(), [k]: v }).error, k + '=' + v);
  mem.set('nq2.misreglas', '{"maxQty":5,"maxPts":"x"}'); assert.equal(DAY_RULES.maxQty, 5); assert.equal(DAY_RULES.maxPts, 87.5, 'un valor roto no anula la regla');
});

test('Perfil: un equipo con datos viejos no pisa lo que guardó otro, y cargar no descarta lo pendiente', async () => {
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), nube = { data: null, at: 0 }, copia = v => JSON.parse(JSON.stringify(v));
  const equipo = () => {
    const m = new Map(), localStorage = new Proxy({ getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null }, { get: (t, p) => p === 'length' ? m.size : t[p], ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
    const antesDeGuardar = {}, fetch = async (u, o) => { const b = JSON.parse(o.body), si = v => ({ ok: true, json: async () => copia(v) }); if (antesDeGuardar.f) { const f = antesDeGuardar.f; antesDeGuardar.f = null; f(); }
      if (/load_progress/.test(u)) return si({ data: nube.data, updated_at: 'T' + nube.at });
      if (nube.data && b.p_at !== 'T' + nube.at) return si({ conflicto: true, data: nube.data, updated_at: 'T' + nube.at });
      nube.data = b.p_data; nube.at++; return si({ updated_at: 'T' + nube.at }); };
    const pag = { recargas: 0 }, ctx = { localStorage, fetch, setTimeout: (g, ms) => { if (ms === 0) pag.abrir = g; return 1; }, addEventListener() {}, sessionStorage: { getItem: () => '1' }, location: { reload() { pag.recargas++; } } }; vm.createContext(ctx);
    const dia = rd('diario.js'), eng = rd('engine.js');
    vm.runInContext(rd('reglas.js') + ';' + dia.slice(dia.indexOf('const BK_APP'), dia.indexOf('// Convierte exclusivamente')) + rd('sync.js') + ';' + eng.slice(eng.indexOf('const store'), eng.indexOf('\n', eng.indexOf('const store'))) + ';globalThis.x={store,syncPush,syncSet,syncState,syncCargar,syncSoon};', ctx);
    ctx.x.syncSet({ code: 'ABCDEFGH23456789', at: nube.data ? 'T' + nube.at : '' }); if (nube.data) for (const k in nube.data) m.set(k, JSON.stringify(nube.data[k]));
    return { ...ctx.x, antesDeGuardar, pag };
  };
  // La lección cumplida en un equipo aparece en otro atrasado al recargar, tenga o no cambios sin subir, y no se recarga sin fin.
  const tic = () => new Promise(q => setTimeout(q, 5));
  for (const pendiente of [false, true]) {
    nube.data = { 'nq2.daily': { n: 1, last: 'ayer' }, 'nq.last': 'futuro' }; nube.at++; const movil = equipo(), mesa = equipo();
    mesa.store.set('nq2.daily', { n: 2, last: 'hoy' }); await mesa.syncPush(); if (pendiente) movil.store.set('nq.last', 'contrato');
    await movil.pag.abrir(); await tic(); assert.equal(movil.store.get('nq2.daily').n, 2, 'el móvil ve la lección cumplida'); assert.equal(movil.pag.recargas, 1);
    await movil.pag.abrir(); await tic(); assert.equal(movil.pag.recargas, 1, 'sin bucle de recargas'); assert.equal(nube.data['nq2.daily'].n, 2);
  }
  nube.data = null; nube.at = 0;
  const pc = equipo(); pc.store.set('nq2.payout', { floor: 24270, daily: 350 }); pc.store.set('nq2.days', { a: { usd: 1 }, b: { usd: 2 } }); pc.store.set('nq2.journal', [{ id: 1, n: 'x' }, { id: 2, n: 'y' }]); await pc.syncPush();
  const movil = equipo();
  pc.store.set('nq2.payout', { floor: 24000, daily: 350, warn: [1, 5] }); pc.store.set('nq2.days', { a: { usd: 1 }, b: { usd: 2 }, c: { usd: -126 } }); await pc.syncPush();
  movil.store.set('nq2.check', { limit: 200 }); movil.store.set('nq2.days', { b: { usd: 2 } }); movil.store.set('nq2.journal', [{ id: 1, n: 'editada' }, { id: 3, n: 'z' }]); await movil.syncPush();
  assert.deepEqual(copia(nube.data['nq2.payout']), { floor: 24000, daily: 350, warn: [1, 5] }, 'el calendario del otro equipo sobrevive');
  assert.deepEqual(copia(nube.data['nq2.days']), { b: { usd: 2 }, c: { usd: -126 } }, 'se conserva el día nuevo y se respeta el borrado');
  assert.deepEqual(copia(nube.data['nq2.journal']), [{ id: 1, n: 'editada' }, { id: 3, n: 'z' }]); assert.deepEqual(copia(nube.data['nq2.check']), { limit: 200 });
  assert.deepEqual(copia(movil.store.get('nq2.payout')), copia(nube.data['nq2.payout'])); assert.equal(movil.syncState().dirty, false);
  assert.equal(await pc.syncCargar(), true); assert.deepEqual(copia(pc.store.get('nq2.check')), { limit: 200 }); assert.equal(await pc.syncCargar(), false, 'ya tenía lo último');
  movil.store.set('nq2.voz', { v: 1 }); await movil.syncPush(); pc.store.set('nq2.avg', { p1: 9 }); assert.equal(await pc.syncCargar(), true); assert.deepEqual(copia(nube.data['nq2.avg']), { p1: 9 }, 'cargar sube antes lo pendiente'); assert.deepEqual(copia(pc.store.get('nq2.voz')), { v: 1 });
  pc.store.set('nq2.avg', { p1: 10 }); pc.antesDeGuardar.f = () => pc.store.set('nq2.avg', { p1: 11 }); await pc.syncPush(); assert.equal(pc.syncState().dirty, true, 'lo cambiado durante la subida sigue pendiente'); await pc.syncPush(); assert.deepEqual(copia(nube.data['nq2.avg']), { p1: 11 });
  movil.syncSet({ code: 'ABCDEFGH23456789', at: 'T1', dirty: true }); movil.store.set('nq2.payout', { floor: 1 }); await movil.syncPush(); assert.equal(nube.data['nq2.payout'].floor, 24000, 'pendiente de una versión anterior: manda el servidor');
  await pc.syncCargar(); pc.syncSoon(); movil.store.set('nq2.voz', { v: 2 }); await movil.syncPush(); await pc.syncPush(); assert.equal(nube.data['nq2.voz'].v, 1, 'una copia restaurada sustituye todo');
});

test('Arranque: el orden real de carga no lee el almacén antes de que exista', () => {
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  const x = vm.runInNewContext(rd('diario.js') + ';' + rd('dia.js') + ';' + rd('misreglas.js') + ';const store = { get: () => ({ maxQty: 5 }) };({ SINS, DAY_RULES })', { document: undefined, localStorage: {} });
  assert.match(x.SINS.find(s => s[0] === 'apalancar')[4], /^De 1 a 5 contratos\. El tamaño/);
});

test('Voz: la barra, los saltos y la pausa reanudan en una palabra y no se salen del texto', () => {
  const src = fs.readFileSync(new URL('../src/voz.js', import.meta.url), 'utf8'), dichas = [], oye = {}; let ahora = 0;
  const ctx = { esc: String, setInterval: () => 1, clearInterval() {}, setTimeout() {}, performance: { now: () => ahora }, store: { get: () => ({ rate: 1 }), set() {} }, document: { addEventListener: (k, f) => (oye[k] ||= []).push(f), querySelector: () => null, querySelectorAll: () => [] }, SpeechSynthesisUtterance: function (t) { this.text = t; }, speechSynthesis: { cancel() { dichas.length = 0; }, speak: u => dichas.push(u), getVoices: () => [] }, addEventListener() {} };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src + ';globalThis.x={VOZ,vozSay,vozSalto,vozTrozos,vozStop,vozBar};', ctx);
  const { VOZ, vozSay, vozSalto, vozTrozos, vozStop, vozBar } = ctx.x, texto = Array.from({ length: 30 }, (_, k) => 'Frase número ' + (k + 10) + ' con varias palabras más.').join(' ');
  for (const { i, p } of vozTrozos(texto, 57)) assert.equal(texto.slice(i, i + p.length), p);
  const va = () => dichas.map(u => u.text).join(' '), desde = () => texto.length - va().length;
  const suelta = v => oye.change.forEach(f => f({ target: { value: String(v), matches: q => q === '[data-voz-pos]' } }));
  assert.match(vozBar('hoy', texto), /type="range" data-voz-pos min="0" max="\d+" step="any" value="0"/);
  vozSay(); assert.equal(dichas.length, 30); dichas[0].onstart(); ahora = 1000;
  vozSalto(10); const pos = desde(); assert.ok(texto.endsWith(va())); assert.ok(pos > 14 * 9 && pos < 14 * 12, 'avanza unos 10 s: ' + pos); assert.equal(texto[pos - 1], ' ', 'empieza en una palabra');
  vozSalto(-5); assert.ok(desde() < pos); vozSalto(-10); assert.equal(va(), texto, 'nunca antes del principio');
  suelta(700.4); assert.ok(desde() <= 700 && desde() > 680, 'la barra lleva al punto elegido: ' + desde()); assert.equal(texto[desde() - 1], ' ');
  const punto = desde(); vozStop(); assert.equal(dichas.length, 0); assert.equal(VOZ.at, punto, 'la pausa conserva el punto');
  assert.ok(vozBar('hoy', texto).includes('value="' + punto + '"'), 'volver a pintar conserva el punto');
  suelta(300); assert.equal(dichas.length, 0, 'en pausa solo mueve el punto'); vozSay(); assert.ok(desde() <= 300 && desde() > 280);
  const vieja = dichas[0]; vozSalto(5); const at = VOZ.at; vieja.onstart(); vieja.onend(); vieja.onerror(); assert.equal(VOZ.at, at, 'los avisos de la lectura anterior no cuentan'); assert.equal(VOZ.on, true);
  suelta(texto.length); assert.equal(VOZ.on, false, 'llegar al final la termina'); assert.equal(VOZ.at, 0); assert.equal(dichas.length, 0);
  suelta(300); vozBar('hoy', 'Otra lección.'); assert.equal(VOZ.at, 0, 'otra lección empieza de cero');
});

test('HOY: «Práctica completa» guarda avance y racha una sola vez, con perfil y sin él', async () => {
  const src = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8');
  for (const code of ['', 'x']) for (const falla of [false, true]) {
    const datos = {}, aviso = { scrollIntoView() {} }; let subidas = 0;
    const ctx = { GEN: { n4: [] }, ALL: [{ id: 'futuro' }, { id: 'contrato' }], store: { get: (k, d) => datos[k] ?? d, set: (k, v) => { datos[k] = v; } }, nav() {}, saveStatus() {}, syncPerfil: () => '', syncState: () => ({ code }), syncPush: async () => { subidas++; if (falla) throw Error('sin red'); },
      document: { addEventListener() {}, querySelector: q => q === '[data-dy-guardado]' ? aviso : null } };
    vm.createContext(ctx);
    const pon = (heard, picked) => vm.runInContext('hoy = () => {}; DY = { day: dyDay(), L: ALL[0], qs: [1, 2].map(() => ({ o: [{ good: true }, {}] })), picked: ' + JSON.stringify(picked) + ', heard: ' + heard + ', spoke: false }; dyFin();', ctx);
    vm.runInContext(src, ctx);
    pon(true, [0, null]); assert.equal(datos['nq2.daily']?.n || 0, 0, 'sin terminar las preguntas no cuenta');
    pon(true, [0, 1]); assert.equal(datos['nq2.daily']?.n || 0, 0, 'contestar sin aprobar no cuenta');
    pon(true, [0, 0]); await new Promise(r => setImmediate(r));
    assert.equal(datos['nq2.daily'].n, 1); assert.equal(datos['nq2.daily'].streak, 1); assert.equal(subidas, code ? 1 : 0);
    assert.match(aviso.textContent, code && !falla ? /en tu perfil ✓/ : /en este navegador ✓/);
    pon(true, [0, 0]); assert.equal(datos['nq2.daily'].n, 1, 'no se cuenta dos veces el mismo día'); assert.equal(datos['nq2.daily'].streak, 1);
  }
});

test('HOY: la lección ya cumplida se abre como cumplida y repasarla no toca el avance', () => {
  const src = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8'), app = {}, clic = [];
  const L = id => ({ id, t: 'T-' + id, s: 's', err: 'e', lv: 'n0' }), datos = {};
  const ctx = { GEN: { n4: [] }, ALL: ['futuro', 'contrato', 'ordenes'].map(L), MNEMO: {}, srs: {}, srsDue: () => [], esc: String, lvName: () => 'Piso', sinBanner: () => '', vozPlain: String, vozBar: () => '', vozStop() {}, hablaBox: () => '', qHtml: () => 'PREGUNTA', record() {}, $: () => app,
    store: { get: (k, d) => datos[k] ?? d, set: (k, v) => { datos[k] = JSON.parse(JSON.stringify(v)); } }, document: { addEventListener: (k, f) => { if (k === 'click') clic.push(f); }, querySelector: q => q === '.hoy' ? {} : null } };
  vm.createContext(ctx); vm.runInContext(src + ';shuffle = a => a; lessonQuiz = () => [{ o: [{ good: true }] }, { o: [{ good: true }] }];globalThis.x={hoy,dyDay};', ctx);
  const day = ctx.x.dyDay(), pulsa = (sel, dataset) => clic.forEach(f => f({ target: { closest: s => s === sel ? { dataset, closest: () => ({ dataset: { dyq: '0' } }) } : null } }));
  datos['nq2.daily'] = { n: 2, streak: 1, best: 1, last: day, days: [day], v: 3, completed: ['futuro', 'contrato'], pending: ['ordenes'], lastLesson: 'contrato' };
  datos['nq2.dyprog'] = { v: 2, id: 'contrato', day, n: 1, qs: [1, 2], picked: [0, 0], heard: true };
  const antes = JSON.stringify(datos); ctx.x.hoy();
  assert.match(app.innerHTML, /✓ Lección de hoy cumplida: «T-contrato»/); assert.match(app.innerHTML, /Mañana toca: T-ordenes/); assert.doesNotMatch(app.innerHTML, /PREGUNTA|Pendiente|0\/2/); assert.match(app.innerHTML, /data-lesson="ordenes"/);
  pulsa('[data-dy]', { dy: 'repaso' }); assert.match(app.innerHTML, /1 · Escucha o lee el concepto/);
  pulsa('[data-dyo]', { dyo: '0' }); assert.equal(JSON.stringify(datos), antes, 'repasar no guarda nada en el avance del día');
  datos['nq2.daily'] = { ...datos['nq2.daily'], last: '2026-01-05' }; ctx.x.hoy();
  assert.doesNotMatch(app.innerHTML, /cumplida/); assert.match(app.innerHTML, /T-ordenes/, 'al día siguiente toca la que sigue');
});

test('HOY: adelantar lecciones no cuenta el día siguiente, pero sí cambia la que toca', () => {
  const src = fs.readFileSync(new URL('../src/diaria.js', import.meta.url), 'utf8'), datos = {}; let hoy = '2026-12-23';
  const ctx = { GEN: { n4: [] }, ALL: ['futuro', 'contrato', 'ordenes', 'datos', 'esnq'].map(id => ({ id })), store: { get: (k, d) => datos[k] ?? d, set: (k, v) => { datos[k] = JSON.parse(JSON.stringify(v)); } }, document: { addEventListener() {} } };
  vm.createContext(ctx); vm.runInContext(src + ';globalThis.x={dyState,dyCola,dyComplete,streakNow};', ctx);
  const { dyState, dyCola, dyComplete, streakNow } = ctx.x, ids = ctx.ALL.map(L => L.id), dia = d => { hoy = d; ctx.d = d; vm.runInContext('Date.prototype.toLocaleDateString = () => d', ctx); };
  dia('2026-12-23'); datos['nq.done'] = { futuro: true, contrato: true };
  datos['nq2.daily'] = { n: 2, streak: 1, best: 1, last: hoy, days: [hoy], v: 3, completed: ['futuro', 'contrato'], pending: ['ordenes', 'datos', 'esnq'], lastLesson: 'contrato' };
  assert.equal(dyCola(dyState())[0], 'ordenes');
  datos['nq.done'].ordenes = true; // adelanta la siguiente
  let d = dyState(); assert.equal(dyCola(d)[0], 'datos', 'mañana toca la primera sin hacer'); assert.equal(d.n, 2); assert.equal(d.streak, 1);
  dia('2026-12-24'); d = dyState(); assert.equal(d.hoy.id, 'datos'); assert.equal(d.n, 2, 'lo adelantado no cuenta como lección del día'); assert.notEqual(d.last, hoy, 'el día sigue pendiente');
  datos['nq.done'].datos = true; datos['nq.done'].esnq = true; assert.equal(dyState().hoy.id, 'datos', 'la de hoy no cambia a mitad del día');
  d = dyComplete(dyState(), ids, 'datos', hoy); assert.equal(d.n, 3); assert.equal(d.streak, 2); assert.equal(d.pending.join(), 'ordenes,esnq'); datos['nq2.daily'] = d;
  dia('2026-12-26'); assert.equal(streakNow(dyState(), hoy), 0, 'adelantar no salva la racha de un día hábil saltado');
  assert.equal(dyState().hoy.id, 'ordenes', 'con todo hecho, vuelven las adelantadas como repaso');
  delete datos['nq.done'].esnq; dia('2026-12-28'); assert.equal(dyState().hoy.id, 'esnq', 'si la desmarcas vuelve a tocar');
  datos['nq2.dyprog'] = { day: '2026-12-29', id: 'ordenes' }; dia('2026-12-29'); assert.equal(dyState().hoy.id, 'ordenes', 'un borrador de hoy a medias se respeta');
});

test('Lecciones: solo aprobar su examen la completa; la de hoy cierra además el día', () => {
  const rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), eng = rd('engine.js'), datos = {}, clic = [], caja = {};
  const ctx = { GEN: { n4: [] }, ALL: ['negocio', 'futuro', 'contrato'].map(id => ({ id, lv: 'n0' })), store: { get: (k, d) => datos[k] ?? d, set: (k, v) => { datos[k] = JSON.parse(JSON.stringify(v)); } }, nav() {}, record() {}, qHtml: () => 'PREGUNTA', shuffle: a => a, $: () => caja,
    document: { addEventListener: (k, f) => { if (k === 'click') clic.push(f); }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null } };
  vm.createContext(ctx);
  const ini = eng.indexOf('document.addEventListener("click"'), fin = eng.indexOf('window.addEventListener("hashchange"');
  vm.runInContext(rd('diaria.js') + ';let done = {}, cur = { check: null };' + eng.slice(eng.indexOf('const markDone'), eng.indexOf('const VIEWS')) + eng.slice(eng.indexOf('function nuevoExamen'), eng.indexOf('function lecciones()')) + eng.slice(ini, fin) + ';dyGuardar = () => { globalThis.g = (globalThis.g || 0) + 1; }; lessonQuiz = () => Array.from({ length: 10 }, () => ({ o: [{ good: true }, {}] }));globalThis.x={nuevoExamen,lecBoton,dyState,cur,examMin};', ctx);
  const { nuevoExamen, lecBoton, dyState, cur, examMin } = ctx.x, pulsa = dataset => clic.forEach(f => f({ target: { closest: s => s.startsWith('[data-go]') ? { dataset } : null } }));
  const hacer = (id, fallos) => { cur.lesson = id; nuevoExamen({ id }); const n = cur.check.qs.length; for (let k = 0; k < n; k++) { pulsa({ cpick: k < fallos ? '1' : '0' }); pulsa({ cpick: '0' }); pulsa({ cnext: '1' }); } return n; };
  assert.equal([5, 6, 7, 8].map(examMin).join(), '4,5,6,7');
  assert.equal(dyState().hoy.id, 'negocio'); assert.match(lecBoton('negocio'), /examen de la lección de hoy/);
  pulsa({ done: 'contrato' }); assert.equal(datos['nq.done'], undefined, 'el botón solo lleva al examen');
  assert.equal(hacer('contrato', 2), 8); assert.equal(datos['nq.done'], undefined, '6 de 8 no aprueba, y volver a pulsar no corrige'); assert.match(caja.innerHTML, /Aún no: 6\/8/);
  hacer('contrato', 1); assert.equal(datos['nq.done'].contrato, true); assert.match(caja.innerHTML, /Aprobado: 7\/8/); assert.equal(dyState().n, 0, 'adelantar no cierra el día'); assert.match(lecBoton('contrato'), /completada/);
  hacer('negocio', 0); assert.equal(dyState().n, 1); assert.equal(dyState().streak, 1); assert.equal(datos['nq.done'].negocio, true);
  hacer('contrato', 8); assert.equal(datos['nq.done'].contrato, true, 'repetir y suspender no la desmarca'); assert.equal(dyState().n, 1); assert.equal(ctx.g, 2, 'cada aprobado se guarda');
});

test('Compilación: las líneas de comentario que se quitan de la página nunca son texto de una lección', () => {
  const dir = new URL('../src/', import.meta.url); let vistas = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
    const L = fs.readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n').split('\n');
    // Un «@» en su lugar rompe el código, pero no rompería un texto entre comillas invertidas.
    L.forEach((l, i) => { if (!/^[ \t]*\/\/ /.test(l)) return; vistas++; assert.throws(() => new vm.Script([...L.slice(0, i), '@', ...L.slice(i + 1)].join('\n')), SyntaxError, f + ':' + (i + 1)); });
  }
  assert.ok(vistas > 200);
});

test('Voz: siempre cuatro, dos hombres y dos mujeres, y se conserva la que ya usabas', () => {
  const src = fs.readFileSync(new URL('../src/voz.js', import.meta.url), 'utf8'); let voces = [], voz = {};
  const ctx = { esc: String, store: { get: () => voz }, document: { addEventListener() {} }, SpeechSynthesisUtterance: function () {}, speechSynthesis: { getVoices: () => voces, cancel() {} }, addEventListener() {} };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src + ';globalThis.x={vozCuatro,vozElegida,vozOpciones};', ctx);
  const { vozCuatro, vozElegida, vozOpciones } = ctx.x, pon = (...n) => { voces = n.map(([name, lang, localService = true]) => ({ name, lang, localService })); }, ids = () => vozCuatro().map(o => o.id).join(), nombres = () => vozCuatro().map(o => o.n).join(' | ');
  pon(['Microsoft Helena - Spanish (Spain)', 'es-ES'], ['Microsoft Laura - Spanish (Spain)', 'es-ES'], ['Microsoft Pablo - Spanish (Spain)', 'es-ES'], ['Microsoft Raul - Spanish (Mexico)', 'es-MX'], ['Microsoft Sabina - Spanish (Mexico)', 'es-MX'], ['Google español', 'es-ES', false], ['Google español de Estados Unidos', 'es-US', false], ['Microsoft Zira', 'en-US']);
  assert.equal(nombres(), 'Voz masculina 1 | Voz masculina 2 | Voz femenina 1 | Voz femenina 2'); assert.equal(vozCuatro().map(o => o.v.name.replace('Microsoft ', '').split(' ')[0]).join(), 'Raul,Pablo,Sabina,Google'); assert.ok(vozCuatro().every(o => o.pitch === 1));
  voz = { voice: 'Microsoft Sabina - Spanish (Mexico)', rate: 0.85 }; assert.equal(vozElegida().id, 'm1', 'la que ya usaba'); voz = { voice: 'Microsoft Helena - Spanish (Spain)' }; assert.equal(vozElegida().id, 'm1'); voz = { voice: 'h2' }; assert.equal(vozElegida().v.name, 'Microsoft Pablo - Spanish (Spain)');
  assert.equal((vozOpciones().match(/<option/g) || []).length, 4); assert.match(vozOpciones(), /value="h2" selected/);
  pon(['Paulina', 'es-MX'], ['Mónica', 'es-ES'], ['Mónica (mejorada)', 'es-ES'], ['Eddy (Español (México))', 'es-MX'], ['Reed (Español (México))', 'es-MX']);
  assert.equal(vozCuatro().map(o => o.v.name.split(' ')[0]).join(), 'Eddy,Reed,Mónica,Paulina', 'iPhone');
  pon(['Paulina', 'es-MX']); assert.equal(ids(), 'h1,h2,m1,m2'); assert.equal(new Set(vozCuatro().map(o => o.pitch)).size, 4, 'con una sola voz, cuatro tonos distintos'); assert.equal(nombres(), 'Voz masculina 1 | Voz masculina 2 | Voz femenina 1 | Voz femenina 2');
  pon(); assert.equal(ids(), ''); assert.match(vozOpciones(), /Voz del sistema/); assert.equal(vozElegida(), undefined);
});

test("Lecciones de conceptos: tienen todo lo de las demás, citan su fuente y no prometen aciertos", () => {
  const rd = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), src = rd("src/conceptos.js"), fig = rd("src/figuras.js"), page = rd("index.html").replace(/\r\n/g, "\n");
  const ids = [...src.matchAll(/addLesson\("n\d", "\w+", \{id:"(\w+)"/g)].map(m => m[1]); assert.deepEqual(ids, ["fvg", "ciclo", "velasvol", "sfp", "cisd", "modelo"]);
  for (const id of ids) { assert.ok(src.includes("MNEMO." + id + " = "), id); assert.ok(fig.includes("figPon(\"" + id + "\""), id); assert.ok(page.includes("{id:\"" + id + "\""), id); }
  assert.equal((src.match(/\$\{CON_F\("@/g) || []).length, 6, "todas citan al autor de los apuntes"); assert.match(src, /sin estadística publicada/);
  assert.ok(!/^\/\* =====/m.test(page.slice(page.indexOf("<script>"))), "los comentarios de cabecera no viajan");
});
