// Solo Node/Actions: las credenciales nunca se escriben en data/ ni en el HTML.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = fileURLToPath(new URL('../data/', import.meta.url));
const FOREX = 'Forex Trading';
const FEEDS = [
  ['Bookmap · Order Flow Education', 'playlist_id=PLzaGy-3oukoRG8hEJGHdQ8pOUqFmmcqlO'],
  ['Matt Owen · Start Trading with Orderflow', 'playlist_id=PLCjIftChEW1SbuUGTSrMOCB2hFkWcnSB1'],
  ['cbrackn · Order Flow Bootcamp', 'playlist_id=PLNHEB-HFS9xziAOkhH4wsNKKKSQVT2vNa'],
  ['Andrea Cimi · Orderflow Course', 'playlist_id=PLBVwIU37953qr7DBLMJVXqcaVrJAaQy3D'],
  ['Jigsaw Trading · Order Flow', 'playlist_id=PL8VjC6IBQ3896_-Rc-o1thwFBgnaxpu06'],
];
const NEWS_FEEDS = [
  'https://www.federalreserve.gov/feeds/press_monetary.xml',
  'https://www.federalreserve.gov/feeds/speeches_and_testimony.xml',
];
const UA = { 'user-agent': 'nq-academy/1.0 (educational data updater)' };
const videoId = s => typeof s === 'string' && /^[\w-]{11}$/.test(s);
const dateOK = s => typeof s === 'string' && Number.isFinite(Date.parse(s));
const nyDate = now => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

// Semana civil anterior (lunes a domingo), relativa a la fecha NY de la consulta.
// No se usa la última vela como ancla: un lunes esa vela suele ser del viernes.
export function previousWeekLevels(bars, referenceDate) {
  const anchor = new Date(referenceDate + 'T12:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(referenceDate) || !Number.isFinite(+anchor)) throw new Error('Fecha de referencia inválida');
  const monday = new Date(+anchor - ((anchor.getUTCDay() + 6) % 7) * 86400000);
  const start = new Date(+monday - 7 * 86400000).toISOString().slice(0, 10);
  const end = new Date(+monday - 86400000).toISOString().slice(0, 10);
  const used = bars.filter(b => b.d >= start && b.d <= end && [b.h, b.l].every(Number.isFinite)).sort((a, b) => a.d.localeCompare(b.d));
  return { referenceDate, start, end, datesUsed: [...new Set(used.map(b => b.d))],
    high: used.length ? Math.round(Math.max(...used.map(b => b.h)) * 4) / 4 : null,
    low: used.length ? Math.round(Math.min(...used.map(b => b.l)) * 4) / 4 : null };
}
const un = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&(?:amp|quot|apos|lt|gt|#39);/g, e => ({ '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>', '&#39;': "'" })[e]);
const tag = (s, name) => un((s.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`)) || [])[1] || '').trim();

// Formato explícito: no se deduce el lado a partir del precio o del volumen.
export function parseAlert(text, unixTime) {
  if (typeof text !== 'string' || text.length > 4096) return null;
  // Instrumento en mayúsculas (NQ, MNQ, ES, MES, con o sin vencimiento: NQZ6.CME); "nq" suelto también vale. "es" en minúsculas es una palabra, no el contrato.
  const sym = (text.match(/\b(MNQ|NQ|MES|ES)(?:[FGHJKMNQUVXZ]\d{1,2})?(?:\.CME)?\b/) || [])[1] || (/\bnq\b/i.test(text) ? 'NQ' : null);
  if (!sym) return null;
  const field = key => (text.match(new RegExp(`\\b(?:${key})\\s*[:=]\\s*([^\\s;]+)`, 'i')) || [])[1];
  const number = s => typeof s === 'string' && /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s) ? Number(s.replace(/,/g, '')) : NaN;
  const price = number(field('price|precio')), vol = number(field('volume|volumen')), volume = Number.isFinite(vol) ? vol : number(field('delta'));
  const kind = ((text.match(/\bTTW ([A-Z][A-Z -]{2,40}?)(?=\s+(?:TTW|Instrument)\b|\s*$)/m) || [])[1] || '').trim();
  const side = (field('side|lado') || '').toLowerCase(), suppliedTime = field('time|hora');
  if (suppliedTime && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(suppliedTime)) return null;
  const time = suppliedTime ? Date.parse(suppliedTime) : unixTime * 1000;
  if (!(price > 0 && Number.isFinite(price) && Number.isSafeInteger(volume) && volume >= 0 &&
    ['bid', 'ask', 'buy', 'sell'].includes(side) && Number.isFinite(time) && time > 0)) return null;
  return { symbol: sym, price, side, volume, time: new Date(time).toISOString(), ...(kind ? { kind } : {}) };
}

// Inyección para probar fallos y cuotas sin consumir APIs ni modificar data real.
export function createUpdater({ dataDir = DATA, fetchImpl = globalThis.fetch, env = process.env, now = () => new Date(), log = console.log } = {}) {
  const read = (name, fallback) => {
    try { return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8')); }
    catch (e) { if (e.code === 'ENOENT') return fallback; throw new Error(`Archivo inválido: ${name}`); }
  };
  const write = (name, value) => {
    const target = path.join(dataDir, name), tmp = target + '.tmp', json = JSON.stringify(value, null, 1) + '\n';
    if (fs.existsSync(target) && fs.readFileSync(target, 'utf8') === json) return;
    try {
      fs.writeFileSync(tmp, json);
      fs.renameSync(tmp, target); // reemplazo atómico, sin JSON a medias
    } finally {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
  };
  const fresh = (iso, ms) => dateOK(iso) && now().getTime() - Date.parse(iso) >= 0 && now().getTime() - Date.parse(iso) < ms;
  const request = async (url, options = {}) => {
    // Nunca registrar URL, cuerpo de error ni error.message: pueden incluir tokens.
    const r = await fetchImpl(url, { ...options, headers: { ...UA, ...options.headers }, signal: AbortSignal.timeout(20000), redirect: 'error' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r;
  };
  const keep = name => log(`${name}: falló; se conserva el archivo anterior (sin registrar credenciales).`);
  const api = async (resource, params) => {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
    url.search = new URLSearchParams({ ...params, key: env.YOUTUBE_API_KEY });
    const j = await (await request(url)).json();
    if (j.error || !Array.isArray(j.items)) throw new Error('Respuesta de YouTube inválida');
    return j;
  };

  async function youtube() {
    if (!env.YOUTUBE_API_KEY) { log('YouTube: falta YOUTUBE_API_KEY; se conserva el anterior.'); return null; }
    try {
      const old = read('streams.json', { videos: [] });
      if (old.source === 'YouTube Data API v3' && fresh(old.updatedAt, 12 * 60000)) return null;
      const channels = await api('channels', { part: 'contentDetails', forHandle: '@ForexTrading-2023' });
      const channel = channels.items[0], uploads = channel?.contentDetails?.relatedPlaylists?.uploads;
      if (!channel?.id || !uploads) throw new Error('Canal no encontrado');
      const list = await api('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' });
      const ids = new Set(list.items.map(v => v.contentDetails?.videoId).filter(videoId));
      // Descubrir emisiones antiguas todavía vivas y las programadas.
      for (const eventType of ['live', 'upcoming']) {
        const search = await api('search', { part: 'snippet', channelId: channel.id, type: 'video', eventType, maxResults: '50' });
        // No consumir páginas ilimitadas ni afirmar una lista completa truncada.
        if (search.nextPageToken) throw new Error('Más de 50 directos por estado');
        for (const v of search.items) if (videoId(v.id?.videoId)) ids.add(v.id.videoId);
      }
      for (const v of (old.videos || []).slice(0, 24)) if (videoId(v.id)) ids.add(v.id);
      const details = [], allIds = [...ids];
      for (let i = 0; i < allIds.length; i += 50) {
        const batch = await api('videos', { part: 'snippet,liveStreamingDetails', id: allIds.slice(i, i + 50).join(',') });
        details.push(...batch.items);
      }
      for (const v of details) {
        if (!videoId(v.id) || v.snippet?.channelId !== channel.id || typeof v.snippet.title !== 'string' || !dateOK(v.snippet.publishedAt)) throw new Error('Video inválido');
      }
      const timestamp = now().toISOString();
      const videos = details.filter(v => v.liveStreamingDetails || ['live', 'upcoming'].includes(v.snippet.liveBroadcastContent)).map(v => {
        const live = v.snippet.liveBroadcastContent === 'live' && !v.liveStreamingDetails?.actualEndTime;
        const upcoming = v.snippet.liveBroadcastContent === 'upcoming';
        return { id: v.id, t: v.snippet.title.slice(0, 160), live, upcoming, members: null,
          status: live ? 'live' : upcoming ? 'upcoming' : 'completed',
          scheduledStartTime: v.liveStreamingDetails?.scheduledStartTime || null, publishedAt: v.snippet.publishedAt };
      }).sort((a, b) => Number(b.live) - Number(a.live) || Number(b.upcoming) - Number(a.upcoming) || b.publishedAt.localeCompare(a.publishedAt));
      // Omitidos por videos.list (privados/eliminados) no se vuelven a publicar.
      write('streams.json', { source: 'YouTube Data API v3', updatedAt: timestamp,
        date: timestamp.slice(0, 16).replace('T', ' ') + ' UTC', videos });
      log(`YouTube: ${details.length} videos consultados; ${videos.filter(v => v.live).length} en vivo.`);
      return details.map(v => ({ id: v.id, t: v.snippet.title, d: v.snippet.publishedAt.slice(0, 10), src: FOREX }));
    } catch { keep('YouTube'); return null; }
  }

  async function feeds(forexVideos) {
    try {
      const old = read('feed.json', { videos: [] });
      const seen = new Map(old.videos.filter(v => !forexVideos || v.src !== FOREX).map(v => [v.id, v]));
      let changed = forexVideos !== null;
      for (const v of forexVideos || []) seen.set(v.id, v);
      for (const [src, q] of FEEDS) {
        try {
          const xml = await (await request('https://www.youtube.com/feeds/videos.xml?' + q)).text();
          if (!xml.includes('<feed') || !xml.includes('</feed>')) throw new Error('RSS inválido');
          const entries = [];
          for (const e of xml.split('<entry>').slice(1)) {
            const id = tag(e, 'yt:videoId'), t = tag(e, 'title'), d = tag(e, 'published');
            if (!videoId(id) || !t || !dateOK(d)) throw new Error('Entrada inválida');
            entries.push({ id, t, d: d.slice(0, 10), src });
          }
          for (const v of entries) seen.set(v.id, v);
          changed = true;
        } catch { keep(`RSS ${src}`); }
      }
      if (changed) write('feed.json', { updatedAt: now().toISOString(), videos: [...seen.values()].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 400) });
    } catch { keep('feed'); }
  }

  async function telegram() {
    if (!env.TELEGRAM_BOT_TOKEN) { log('Telegram: falta TELEGRAM_BOT_TOKEN; se conserva el anterior.'); return; }
    const allowed = new Set((env.TELEGRAM_ALLOWED_CHAT_IDS || '').split(',').map(s => s.trim()).filter(s => /^-?\d+$/.test(s)));
    if (!allowed.size) { log('Telegram: falta TELEGRAM_ALLOWED_CHAT_IDS; no se publican chats sin autorización.'); return; }
    const call = async (method, body) => {
      const j = await (await request(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      })).json();
      if (j.ok !== true) throw new Error('Respuesta de Telegram inválida');
      return j.result;
    };
    try {
      const old = read('alerts.json', { alerts: [], nextUpdateId: null, offsetUpdatedAt: null });
      const hook = await call('getWebhookInfo', {});
      if (!hook || typeof hook.url !== 'string') throw new Error('Webhook inválido');
      if (hook.url) { log('Telegram: hay un webhook activo; no se modifica. Usa un bot dedicado a getUpdates.'); return; }
      // Una sola página: solo confirma el cursor que YA está guardado en Git.
      // No pedir otra página antes del commit/push del workflow.
      const body = { limit: 100, timeout: 0, allowed_updates: ['message', 'channel_post'] };
      if (Number.isSafeInteger(old.nextUpdateId) && fresh(old.offsetUpdatedAt, 7 * 86400000)) body.offset = old.nextUpdateId;
      const updates = await call('getUpdates', body);
      if (!Array.isArray(updates) || updates.length > 100 || updates.some(u => !Number.isSafeInteger(u.update_id) || u.update_id < 0)) throw new Error('Updates inválidos');
      const alerts = new Map(old.alerts.map(a => [a.id, a]));
      const counts = { accepted: 0, discardedFormat: 0, discardedUnauthorized: 0, ignoredUpdates: 0 };
      for (const u of updates) {
        const m = u.message || u.channel_post;
        if (!m) { counts.ignoredUpdates++; continue; }
        // Comprobar autorización primero: cada mensaje tiene un único motivo de descarte.
        if (!allowed.has(String(m.chat?.id))) { counts.discardedUnauthorized++; continue; }
        const parsed = parseAlert(m.text || m.caption, m.date);
        if (parsed) { alerts.set(u.update_id, { id: u.update_id, ...parsed }); counts.accepted++; }
        else counts.discardedFormat++;
      }
      const timestamp = now().toISOString();
      write('alerts.json', { source: 'Telegram Bot API', updatedAt: timestamp,
        nextUpdateId: updates.length ? Math.max(...updates.map(u => u.update_id)) + 1 : old.nextUpdateId,
        offsetUpdatedAt: updates.length ? timestamp : old.offsetUpdatedAt, lastPoll: counts,
        alerts: [...alerts.values()].sort((a, b) => b.time.localeCompare(a.time) || b.id - a.id).slice(0, 500) });
      log(`Telegram: ${counts.accepted} alertas válidas; ${counts.discardedFormat} mensajes descartados por formato; ${counts.discardedUnauthorized} por chat no autorizado; ${counts.ignoredUpdates} updates sin mensaje; ${updates.length} updates procesados (máximo 100 por ejecución).`);
    } catch { keep('Telegram'); }
  }

  async function news() {
    try {
      const old = read('news.json', {});
      if (fresh(old.updatedAt, 60 * 60000)) return;
      const articles = new Map();
      // Si falla un RSS, conservar íntegro el snapshot anterior.
      for (const url of NEWS_FEEDS) {
        const xml = await (await request(url)).text();
        if (!xml.includes('<rss') || !xml.includes('</rss>')) throw new Error('RSS inválido');
        const items = xml.split(/<item(?:\s[^>]*)?>/).slice(1);
        if (!items.length) throw new Error('RSS vacío inesperado');
        for (const item of items) {
          const title = tag(item, 'title'), link = tag(item, 'link'), published = tag(item, 'pubDate'), target = new URL(link);
          if (!title || !dateOK(published) || target.protocol !== 'https:' || target.hostname !== 'www.federalreserve.gov') throw new Error('Noticia inválida');
          articles.set(link, { title: title.slice(0, 300), url: link, publishedAt: new Date(published).toISOString(), source: 'Federal Reserve Board' });
        }
      }
      write('news.json', { source: 'Federal Reserve Board · RSS oficiales', updatedAt: now().toISOString(),
        coverage: 'Política monetaria, discursos y testimonios; no es un servicio general de titulares bursátiles.',
        articles: [...articles.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 40) });
      log(`Noticias: ${Math.min(articles.size, 40)} titulares oficiales.`);
    } catch { keep('Noticias'); }
  }

  async function daily(sym) {
    const j = await (await request(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2mo&interval=1d`)).json();
    const r = j.chart?.result?.[0], q = r?.indicators?.quote?.[0];
    if (j.chart?.error || !Array.isArray(r?.timestamp) || !q) throw new Error('Serie inválida');
    // La vela de hoy todavía no es un cierre; margen conservador hasta 18:00 NY.
    const ny = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now()).map(p => [p.type, p.value]));
    const todayNY = `${ny.year}-${ny.month}-${ny.day}`;
    // Tras las 18:00 NY la última vela puede ser la cotización en vivo de la sesión nueva: no es el cierre de hoy.
    const liveT = r.meta?.regularMarketTime, nyHour = t => +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t * 1000));
    return r.timestamp.map((t, i) => ({ t, d: new Date(t * 1000).toISOString().slice(0, 10), o: q.open?.[i], h: q.high?.[i], l: q.low?.[i], c: q.close?.[i] }))
      .filter(b => !(b.t === liveT && nyHour(b.t) >= 18) && [b.o, b.h, b.l, b.c].every(Number.isFinite) && b.h >= b.l && (b.d < todayNY || (b.d === todayNY && +ny.hour >= 18)));
  }

  // Velas de un minuto de NQ (5 días): las comparten el cierre diario y la práctica. null si la descarga falla.
  let minuteCache;
  async function minutes() {
    if (minuteCache !== undefined) return minuteCache;
    try {
      const j = await (await request('https://query1.finance.yahoo.com/v8/finance/chart/NQ%3DF?range=5d&interval=1m')).json();
      const r = j.chart?.result?.[0], q = r?.indicators?.quote?.[0];
      if (j.chart?.error || !Array.isArray(r?.timestamp) || !q) throw new Error('Serie inválida');
      minuteCache = { ts: r.timestamp, q };
    } catch { minuteCache = null; }
    return minuteCache;
  }
  // Sesiones de Globex (18:00 del día anterior a 17:00, hora de NY) reconstruidas con las velas de un minuto.
  // Una sesión terminada ya no cambia, a diferencia de la vela diaria del proveedor, que sigue moviéndose de noche.
  function sessionsFromMinutes(mins) {
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const parts = ms => Object.fromEntries(fmt.formatToParts(new Date(ms)).map(p => [p.type, p.value])), next = d => new Date(Date.parse(d + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
    const tradeDate = ms => { const p = parts(ms), m = +p.hour * 60 + +p.minute, d = `${p.year}-${p.month}-${p.day}`; return m >= 1020 && m < 1080 ? null : m >= 1080 ? next(d) : d; };
    const out = new Map(), n = parts(now().getTime()), nowMin = +n.hour * 60 + +n.minute, today = `${n.year}-${n.month}-${n.day}`, current = nowMin >= 1080 ? next(today) : today;
    mins.ts.forEach((t, i) => { const v = [mins.q.open?.[i], mins.q.high?.[i], mins.q.low?.[i], mins.q.close?.[i]]; if (!v.every(Number.isFinite) || v[1] < v[2]) return;
      const d = tradeDate(t * 1000); if (!d) return; const s = out.get(d) || { o: v[0], h: -Infinity, l: Infinity, c: v[3], n: 0 };
      s.h = Math.max(s.h, v[1]); s.l = Math.min(s.l, v[2]); s.c = v[3]; s.n++; out.set(d, s); });
    // Terminada: su fecha ya pasó, o es hoy y estamos en la pausa de las 17:00.
    for (const [d, s] of out) s.done = d < current && !(d === today && nowMin < 1020);
    return { sessions: out, halt: nowMin >= 1020 && nowMin < 1080, next };
  }

  async function market() {
    try {
      const nqAll = await daily('NQ=F'), qqqAll = await daily('QQQ');
      const common = new Set(qqqAll.map(b => b.d)), lastAligned = nqAll.filter(b => common.has(b.d)).at(-1);
      if (!lastAligned) throw new Error('No hay cierres de la misma fecha');
      // La razón usa la misma fecha; el ATR y la vela anterior conservan las sesiones NQ
      // que existan aunque QQQ no haya negociado (p. ej. un festivo de acciones).
      const nq = nqAll.filter(b => b.d <= lastAligned.d);
      const prevFile = read('market.json', {});
      // Un cierre ya publicado no se reescribe: el proveedor sigue moviendo esa vela con la sesión nocturna.
      if (typeof prevFile.date === 'string' && prevFile.date === nq.at(-1)?.d && prevFile.last > 0) { log(`Mercado: el cierre del ${prevFile.date} ya está publicado; no se reescribe.`); return; }
      const mins = await minutes(), ms = mins ? sessionsFromMinutes(mins) : null, ses = ms?.sessions.get(nq.at(-1)?.d);
      let closeBasis = 'vela diaria del proveedor';
      if (ses && ses.done && ses.n >= 600) { // cierre de la sesión terminada; los extremos diarios solo se descartan si la sesión siguiente ya los alcanzó
        const bar = nq.at(-1), after = ms.sessions.get(ms.next(bar.d)), halt = ms.halt && !after;
        bar.c = ses.c;
        if (!halt && after) { if (after.h >= bar.h) bar.h = Math.max(ses.h, bar.c); if (after.l <= bar.l) bar.l = Math.min(ses.l, bar.c); }
        closeBasis = 'último precio de la sesión terminada (velas de 1 minuto, 18:00–17:00 NY)';
      }
      if (nq.length < 15) throw new Error('Historial insuficiente');
      const last = nq.at(-1), prev = nq.at(-2), qqq = qqqAll.find(b => b.d === last.d), r2 = x => Math.round(x * 4) / 4;
      const tail = nq.slice(-15), tr = tail.slice(1).map((b, i) => Math.max(b.h - b.l, Math.abs(b.h - tail[i].c), Math.abs(b.l - tail[i].c)));
      const out = { date: last.d, last: r2(last.c), high: r2(last.h), low: r2(last.l), prevHigh: r2(prev.h), prevLow: r2(prev.l), prevClose: r2(prev.c),
        atr14: Math.round(tr.reduce((a, b) => a + b, 0) / tr.length), qqq: +qqq.c.toFixed(2), ratio: +(last.c / qqq.c).toFixed(3),
        updatedAt: now().toISOString(), previousWeek: previousWeekLevels(nqAll, nyDate(now())),
        source: 'Yahoo Finance · serie diaria NQ=F/QQQ existente', closeBasis, priceType: 'daily_close', realtime: false };
      if (!(out.last > 1000 && out.qqq > 0 && out.atr14 > 0 && Number.isFinite(out.ratio))) throw new Error('Datos fuera de rango');
      // El proveedor a veces deja vacía la vela de ayer durante unas horas: nunca se sustituye un cierre por otro más antiguo.
      const prevDate = read('market.json', {}).date;
      if (typeof prevDate === 'string' && prevDate > out.date) { log(`Mercado: la serie solo llega a ${out.date}; se conserva el cierre del ${prevDate}.`); return; }
      write('market.json', out);
      log(`Mercado: cierre diario ${out.date}; no es tiempo real.`);
    } catch { keep('Mercado'); }
  }

  async function calendar() {
    try {
      const all = await (await request('https://nfs.faireconomy.media/ff_calendar_thisweek.json')).json();
      if (!Array.isArray(all) || all.some(e => !e || !dateOK(e.date) || typeof e.title !== 'string')) throw new Error('Calendario inválido');
      const events = all.filter(e => e.country === 'USD' && e.impact === 'High').map(e => ({ d: e.date, t: e.title.slice(0, 80), f: String(e.forecast || '').slice(0, 12), p: String(e.previous || '').slice(0, 12) }));
      read('calendar.json', { events: [] }); // no sobreescribir un archivo local inválido
      write('calendar.json', { source: 'Forex Factory · Fair Economy', updatedAt: now().toISOString(), date: now().toISOString().slice(0, 10), events });
      log(`Calendario: ${events.length} eventos USD de alto impacto.`);
    } catch { keep('Calendario'); }
  }

  // COT de la CFTC (informe TFF, solo futuros, Nasdaq-100 consolidado: mini + micro). Dato público del gobierno de EE. UU., semanal:
  // la posición es la del martes y se publica el viernes, así que no dice nada del día de hoy.
  async function cot() {
    try {
      const rows = await (await request('https://publicreporting.cftc.gov/resource/gpe5-46if.json?cftc_contract_market_code=20974%2B&$order=report_date_as_yyyy_mm_dd%20DESC&$limit=156')).json();
      if (!Array.isArray(rows) || !rows.length) throw new Error('COT vacío');
      const n = (r, k) => { const v = Number(r[k]); if (!Number.isFinite(v)) throw new Error('COT inválido'); return v; }, net = (r, k, all = '') => n(r, k + '_long' + all) - n(r, k + '_short' + all);
      const weeks = rows.map(r => { if (!dateOK(r.report_date_as_yyyy_mm_dd)) throw new Error('COT inválido'); return { d: r.report_date_as_yyyy_mm_dd.slice(0, 10), oi: n(r, 'open_interest_all'), dealer: net(r, 'dealer_positions', '_all'), asset: net(r, 'asset_mgr_positions'), lev: net(r, 'lev_money_positions'), small: net(r, 'nonrept_positions', '_all') }; }).reverse();
      read('cot.json', {});
      write('cot.json', { source: 'CFTC · Traders in Financial Futures, solo futuros · NASDAQ-100 Consolidated (CME)', note: 'Posición neta (largos − cortos) en contratos. Fecha = martes del informe; se publica el viernes siguiente.', updatedAt: now().toISOString(), weeks });
      log(`COT: ${weeks.length} semanas; la última, ${weeks.at(-1).d}.`);
    } catch { keep('COT'); }
  }

  // Sesiones regulares ya cerradas de NQ y ES en velas de un minuto, para la práctica (F10).
  async function minutesOf(sym) {
    try {
      const j = await (await request(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1m`)).json();
      const r = j.chart?.result?.[0], q = r?.indicators?.quote?.[0];
      if (j.chart?.error || !Array.isArray(r?.timestamp) || !q) throw new Error('Serie inválida');
      return { ts: r.timestamp, q };
    } catch { return null; }
  }
  function rthSessions(mins) {
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const parts = ms => Object.fromEntries(fmt.formatToParts(new Date(ms)).map(p => [p.type, p.value]));
    const n = parts(now().getTime()), today = `${n.year}-${n.month}-${n.day}`, closed = +n.hour * 60 + +n.minute >= 975; // 16:15 NY
    const days = new Map(), r4 = x => Math.round(x * 4) / 4, q = mins.q;
    mins.ts.forEach((t, i) => {
      const v = [q.open?.[i], q.high?.[i], q.low?.[i], q.close?.[i]]; if (!v.every(Number.isFinite) || v[1] < v[2]) return;
      const vol = Number.isFinite(q.volume?.[i]) && q.volume[i] > 0 ? Math.round(q.volume[i]) : 0;
      const p = parts(t * 1000), d = `${p.year}-${p.month}-${p.day}`, m = +p.hour * 60 + +p.minute;
      if (m < 570 || m >= 960 || d > today || (d === today && !closed)) return; // solo 9:30–16:00 NY de sesiones ya cerradas
      if (!days.has(d)) days.set(d, []); days.get(d).push([m, ...v.map(r4), vol].join(','));
    });
    return new Map([...days].filter(([, b]) => b.length >= 180)); // 180 velas: admite las medias sesiones de festivo
  }
  async function replay() {
    try {
      const mins = await minutes(); if (!mins) throw new Error('Serie inválida');
      const prev = read('replay.json', {});
      // Una sesión ya guardada no se reescribe; se conservan las diez más recientes.
      const merge = (oldList, fresh) => { const old = Array.isArray(oldList) ? oldList.filter(x => x && typeof x.date === 'string' && Array.isArray(x.bars) && typeof x.bars[0] === 'string') : [];
        const all = new Map(old.map(x => [x.date, x.bars])); let added = 0; for (const [d, b] of fresh) if (!all.has(d)) { all.set(d, b); added++; }
        return { added, had: old.length, sessions: [...all].sort((x, y) => (x[0] < y[0] ? -1 : 1)).slice(-10).map(([date, bars]) => ({ date, bars })) }; };
      const nq = merge(prev.sessions, rthSessions(mins)); if (!nq.sessions.length) throw new Error('Sin sesión completa');
      const esMins = await minutesOf('ES=F'), es = merge(prev.sessionsES, esMins ? rthSessions(esMins) : new Map()); // si ES falla se conservan las suyas
      if (!nq.added && !es.added && nq.had) return log(`Práctica: sin sesiones nuevas; se conservan ${nq.had} de NQ y ${es.had} de ES.`);
      write('replay.json', { source: 'Yahoo Finance · NQ=F y ES=F en velas de 1 minuto, sesión regular', format: 'minuto de NY,apertura,máximo,mínimo,cierre,volumen', date: nq.sessions.at(-1).date, updatedAt: now().toISOString(), sessions: nq.sessions, sessionsES: es.sessions });
      log(`Práctica: ${nq.sessions.length} sesiones de NQ y ${es.sessions.length} de ES; la última, ${nq.sessions.at(-1).date}.`);
    } catch { keep('Práctica'); }
  }

  async function run() {
    fs.mkdirSync(dataDir, { recursive: true });
    const forexVideos = await youtube();
    await feeds(forexVideos);
    await telegram();
    await news();
    await market();
    await calendar();
    await cot();
    // replay() ya no corre aquí: publicar velas de CME (NQ=F, ES=F) en la página sería redistribuirlas. Se usa solo en local.
  }
  return { run, youtube, feeds, telegram, news, market, calendar, cot, replay };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await createUpdater().run();
