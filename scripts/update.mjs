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
  return r.timestamp.map((t, i) => ({ d: new Date(t * 1000).toISOString().slice(0, 10), o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(b => b.c != null);
}
async function market() {
  try {
    const nq = await daily('NQ=F'), qqq = await daily('QQQ');
    const last = nq.at(-1), prev = nq.at(-2), r2 = x => Math.round(x * 4) / 4;
    const tr = nq.slice(-15).map((b, i, a) => i ? Math.max(b.h - b.l, Math.abs(b.h - a[i - 1].c), Math.abs(b.l - a[i - 1].c)) : null).filter(Boolean);
    const out = { date: last.d, last: r2(last.c), high: r2(last.h), low: r2(last.l), prevHigh: r2(prev.h), prevLow: r2(prev.l), prevClose: r2(prev.c),
      atr14: Math.round(tr.reduce((a, b) => a + b, 0) / tr.length), qqq: +qqq.at(-1).c.toFixed(2), ratio: +(last.c / qqq.at(-1).c).toFixed(3) };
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
await feeds(); await market(); await streams(); await calendar();
