import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createUpdater, parseAlert } from './update.mjs';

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
  assert.deepEqual(parseAlert('NQ price=26,977.25 side=bid volume=120', 1796043600), { price: 26977.25, side: 'bid', volume: 120, time: new Date(1796043600000).toISOString() });
  assert.equal(parseAlert('NQ precio:26977.25 lado:ask volumen:40 hora:2026-11-30T09:31:00-05:00', 1).time, '2026-11-30T14:31:00.000Z');
  for (const text of ['ES price=20 side=bid volume=2', 'NQ price=26.977,25 side=bid volume=2', 'NQ price=2 side=long volume=1', 'NQ price=2 side=ask volume=-1', 'NQ price=2 side=ask volume=1 time=09:30', 'NQ price=2 volume=1']) assert.equal(parseAlert(text, 1), null);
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
