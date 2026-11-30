// Actualización automática (GitHub Actions, días hábiles). Sin dependencias.
// 1) Videos nuevos de los canales/listas vía RSS de YouTube.  2) Datos diarios de NQ y QQQ (Yahoo) para la calculadora y los exámenes.
import fs from 'node:fs';
const FEEDS = [
  ['Forex Trading', 'channel_id=UCVMenfD6c0BbTZCQ0AcRiGg'],
  ['Bookmap · Order Flow Education', 'playlist_id=PLzaGy-3oukoRG8hEJGHdQ8pOUqFmmcqlO'],
  ['Matt Owen · Start Trading with Orderflow', 'playlist_id=PLCjIftChEW1SbuUGTSrMOCB2hFkWcnSB1'],
  ['cbrackn · Order Flow Bootcamp', 'playlist_id=PLNHEB-HFS9xziAOkhH4wsNKKKSQVT2vNa'],
  ['Andrea Cimi · Orderflow Course', 'playlist_id=PLBVwIU37953qr7DBLMJVXqcaVrJAaQy3D'],
  ['Jigsaw Trading · Order Flow', 'playlist_id=PL8VjC6IBQ3896_-Rc-o1thwFBgnaxpu06'],
];
const UA = { 'user-agent': 'Mozilla/5.0 (study-guide-updater)' };
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const un = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

async function feeds() {
  const old = read('data/feed.json', { videos: [] });
  const seen = new Map(old.videos.map(v => [v.id, v]));
  for (const [src, q] of FEEDS) {
    try {
      const xml = await (await fetch('https://www.youtube.com/feeds/videos.xml?' + q, { headers: UA })).text();
      for (const e of xml.split('<entry>').slice(1)) {
        const id = (e.match(/<yt:videoId>([\w-]{11})</) || [])[1], t = (e.match(/<title>([^<]*)</) || [])[1], d = (e.match(/<published>([^<]*)</) || [])[1];
        if (id && t && !seen.has(id)) seen.set(id, { id, t: un(t), d: d.slice(0, 10), src });
      }
    } catch (e) { console.log('feed falló', src, e.message); }
  }
  const videos = [...seen.values()].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 400);
  fs.writeFileSync('data/feed.json', JSON.stringify({ videos }, null, 1));
  console.log('videos', videos.length);
}

async function daily(sym) {
  const j = await (await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2mo&interval=1d`, { headers: UA })).json();
  const r = j.chart.result[0], q = r.indicators.quote[0];
  const bars = r.timestamp.map((t, i) => ({ d: new Date(t * 1000).toISOString().slice(0, 10), o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(b => b.c != null);
  bars.time = r.meta.regularMarketTime || 0; return bars;
}
async function market() {
  try {
    const nq = await daily('NQ=F'), qqq = await daily('QQQ');
    const last = nq.at(-1), prev = nq.at(-2), r2 = x => Math.round(x * 4) / 4;
    const tr = nq.slice(-15).map((b, i, a) => i ? Math.max(b.h - b.l, Math.abs(b.h - a[i - 1].c), Math.abs(b.l - a[i - 1].c)) : null).filter(Boolean);
    const out = { date: last.d, last: r2(last.c), high: r2(last.h), low: r2(last.l), prevHigh: r2(prev.h), prevLow: r2(prev.l), prevClose: r2(prev.c),
      atr14: Math.round(tr.reduce((a, b) => a + b, 0) / tr.length), qqq: +qqq.at(-1).c.toFixed(2), ratio: +(last.c / qqq.at(-1).c).toFixed(3), at: nq.time };
    if (!(out.last > 1000 && out.atr14 > 0)) throw new Error('datos fuera de rango');
    fs.writeFileSync('data/market.json', JSON.stringify(out, null, 1));
    console.log('market', out);
  } catch (e) { console.log('market falló, se conserva el archivo anterior:', e.message); }
}
// Directos del canal: se leen de la pestaña de directos; si YouTube no la sirve, se conserva la lista anterior.
async function streams() {
  try {
    const html = await (await fetch('https://www.youtube.com/@ForexTrading-2023/streams?hl=en', { headers: { ...UA, 'accept-language': 'en', cookie: 'CONSENT=YES+1' } })).text();
    const videos = [];
    for (const c of html.split('"lockupViewModel":{').slice(1, 25)) {
      const id = (c.match(/\/vi\/([\w-]{11})\//) || [])[1], t = (c.match(/"lockupMetadataViewModel":\{"title":\{"content":"((?:[^"\\]|\\.)*)"/) || [])[1];
      if (!id || !t) continue;
      const head = c.slice(0, c.indexOf('"lockupMetadataViewModel"') + 4000);
      videos.push({ id, t: JSON.parse('"' + t + '"').slice(0, 110), live: /BADGE_STYLE_LIVE/.test(head), members: /MEMBERS_ONLY|Members only/.test(head) });
    }
    if (videos.length < 3) throw new Error('página sin videos');
    const sig = v => v.map(x => x.id + (x.live ? 1 : 0)).join(); if (sig(read('data/streams.json', { videos: [] }).videos) === sig(videos)) return console.log('streams sin cambios');
    fs.writeFileSync('data/streams.json', JSON.stringify({ date: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', videos }, null, 1));
    console.log('streams', videos.length, 'en vivo', videos.filter(v => v.live).length);
  } catch (e) { console.log('streams falló, se conserva la lista anterior:', e.message); }
}
// Calendario económico: solo noticias de alto impacto en dólares de la semana.
async function calendar() {
  try {
    const all = await (await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', { headers: UA })).json();
    const events = all.filter(e => e.country === 'USD' && e.impact === 'High').map(e => ({ d: e.date, t: String(e.title).slice(0, 80), f: String(e.forecast || '').slice(0, 12), p: String(e.previous || '').slice(0, 12) }));
    const old = read('data/calendar.json', { events: [] });
    if (JSON.stringify(old.events) === JSON.stringify(events)) return console.log('calendar sin cambios');
    fs.writeFileSync('data/calendar.json', JSON.stringify({ date: new Date().toISOString().slice(0, 10), events }, null, 1));
    console.log('calendar', events.length);
  } catch (e) { console.log('calendar falló, se conserva el anterior:', e.message); }
}
// Gamma estimada de QQQ con datos gratuitos y retrasados de Yahoo (interés abierto del día anterior y volatilidad implícita).
// Supuesto habitual: el creador de mercado está largo de calls y corto de puts. Es una estimación, no el GEX de un proveedor de pago.
const bsGamma = (S, K, T, v) => { const d1 = (Math.log(S / K) + v * v * T / 2) / (v * Math.sqrt(T)); return Math.exp(-d1 * d1 / 2) / Math.sqrt(2 * Math.PI) / (S * v * Math.sqrt(T)); };
if (Math.abs(bsGamma(100, 100, 1, 0.2) - 0.019848) > 1e-5) throw new Error('bsGamma mal');
async function gamma() {
  try {
    const H = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' };
    const ck = ((await fetch('https://fc.yahoo.com', { headers: H, redirect: 'manual' })).headers.getSetCookie?.() || []).map(c => c.split(';')[0]).join('; ');
    const crumb = await (await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', { headers: { ...H, cookie: ck } })).text();
    const get = async d => (await (await fetch('https://query2.finance.yahoo.com/v7/finance/options/QQQ?crumb=' + encodeURIComponent(crumb) + (d ? '&date=' + d : ''), { headers: { ...H, cookie: ck } })).json()).optionChain.result[0];
    const first = await get(), S = first.quote.regularMarketPrice, now = Date.now() / 1000, rows = [];
    for (const [i, exp] of first.expirationDates.slice(0, 4).entries()) {
      const o = (i ? await get(exp) : first).options[0], T = Math.max((exp - now) / 86400 + 1, 1) / 365; // mínimo un día: la volatilidad del 0DTE cerca del cierre no es fiable
      for (const [list, sign] of [[o.calls, 1], [o.puts, -1]]) for (const c of list) if (c.openInterest > 0 && c.impliedVolatility > 0.01) rows.push([c.strike, T, c.impliedVolatility, c.openInterest * sign]);
    }
    if (rows.length < 100 || !(S > 50)) throw new Error('cadena incompleta');
    const gex = (s, r) => bsGamma(s, r[0], r[1], r[2]) * r[3] * 100 * s * s * 0.01, total = s => rows.reduce((a, r) => a + gex(s, r), 0);
    const by = new Map(); for (const r of rows) by.set(r[0], (by.get(r[0]) || 0) + gex(S, r));
    const near = [...by].filter(([k]) => Math.abs(k / S - 1) < 0.08).sort((a, b) => b[1] - a[1]);
    let zero = null; for (let p = -0.08; p < 0.08; p += 0.0025) { const a = S * (1 + p), b = S * (1 + p + 0.0025), ta = total(a), tb = total(b); if (ta * tb < 0) { const z = a + (b - a) * ta / (ta - tb); if (zero == null || Math.abs(z - S) < Math.abs(zero - S)) zero = z; } }
    const ratio = read('data/market.json', {}).ratio, nq = x => x && ratio ? Math.round(x * ratio / 5) * 5 : null;
    const out = { at: Math.round(now), qqq: +S.toFixed(2), ratio, net: +(total(S) / 1e9).toFixed(2), zero: zero && +zero.toFixed(2), callWall: near[0][0], putWall: near.at(-1)[0],
      nq: { zero: nq(zero), callWall: nq(near[0][0]), putWall: nq(near.at(-1)[0]) }, contracts: rows.length };
    fs.writeFileSync('data/gamma.json', JSON.stringify(out, null, 1)); console.log('gamma', out);
  } catch (e) { console.log('gamma falló, se conserva la anterior:', e.message); }
}
await feeds(); await market(); await streams(); await calendar(); await gamma();
