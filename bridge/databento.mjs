#!/usr/bin/env node
// Historial de NQ en velas de un minuto desde Databento, para repetir sesiones en F10. Sin dependencias: Node 18 o superior.
//
//   node bridge/databento.mjs 2026-11-02 2026-11-30                            solo consulta cuánto costaría; no compra nada
//   node bridge/databento.mjs 2026-11-02 2026-11-30 C:/datos-locales/nq.json   consulta el costo y pide tu autorización escrita
//   node bridge/databento.mjs 2026-12-11 2026-12-11 C:/datos-locales --tipo trades --horas 09:30-10:30
//        flujo real (trades, mbp-10 o mbo) de esa franja; sin la carpeta, solo consulta. Lo ya descargado no se vuelve a pedir ni a pagar.
//
// REGLA: nada que tenga cargo se pide sin que una persona escriba «AUTORIZO» y el importe en el teclado.
// No hay opción para saltárselo, y si la entrada no es un teclado (un programa, una tarea automática) se niega.
// Tope total de 125 USD (el crédito gratis) entre todas las compras hechas con este programa; se anotan en LEDGER.
// Solo pide NQ de 9:30 a 16:00 de Nueva York, día por día: lo que usa F10, sin pagar la noche.
// La clave se lee de la variable DATABENTO_API_KEY o se pide por teclado sin mostrarla: no se guarda.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import zlib from 'node:zlib';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { flowReader, readRaw } from './flujo.mjs';

const API = 'https://hist.databento.com/v0/', ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOPE = 125, LEDGER = path.join(os.homedir(), 'nq-databento-gastos.json');
const NY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const ny = ms => { const p = Object.fromEntries(NY.formatToParts(new Date(ms)).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

// Días de lunes a viernes con su apertura y cierre de Nueva York en UTC (el horario de verano mueve la hora).
export function sessionsBetween(start, end) {
  const out = [];
  for (let d = Date.parse(start); d <= Date.parse(end); d += 864e5) {
    if ([0, 6].includes(new Date(d).getUTCDay())) continue;
    const open = [13.5, 14.5].map(h => d + h * 36e5).find(t => ny(t).min === 570); out.push({ start: new Date(open).toISOString().slice(0, 19), end: new Date(open + 390 * 6e4).toISOString().slice(0, 19) });
  }
  return out;
}

// CSV de Databento (ohlcv-1m) → sesiones de 9:30 a 16:00 de Nueva York con el formato de data/replay.json.
export function sessionsFromCsv(csv) {
  const [head, ...lines] = csv.trim().split(/\r?\n/), cols = head.split(','), at = n => { const i = cols.indexOf(n); if (i < 0) throw new Error(`A la respuesta de Databento le falta la columna ${n}.`); return i; };
  const ix = ['ts_event', 'open', 'high', 'low', 'close', 'volume'].map(at), days = new Map();
  for (const line of lines) {
    const f = line.split(','), [ts, ...nums] = ix.map(i => f[i]), ms = Date.parse(ts), [o, h, l, c, v] = nums.map(Number);
    if (!Number.isFinite(ms) || ![o, h, l, c].every(x => x > 0) || h < l || !(v >= 0)) continue;
    const { day, min } = ny(ms); if (min < 570 || min >= 960) continue;
    if (!days.has(day)) days.set(day, new Map()); days.get(day).set(min, [min, o, h, l, c, v].join(','));
  }
  return [...days].filter(([, b]) => b.size >= 180).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, b]) => ({ date, bars: [...b].sort((x, y) => x[0] - y[0]).map(x => x[1]) }));
}

// Trozos de media hora de la franja pedida, día por día: si algo se corta, como mucho se repite el último trozo.
export const FLOW_TYPES = ['trades', 'mbp-10', 'mbo'];
export function flowPieces(start, end, hours = '09:30-16:00') {
  const h = /^(\d\d):(\d\d)-(\d\d):(\d\d)$/.exec(hours), a = h ? h[1] * 60 + +h[2] : 0, b = h ? h[3] * 60 + +h[4] : 0;
  if (!(a >= 570 && b <= 960 && a < b)) throw new Error('Las horas van así: --horas 09:30-10:30, entre 09:30 y 16:00 de Nueva York.');
  const iso = ms => new Date(ms).toISOString().slice(0, 19), hm = m => String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0');
  return sessionsBetween(start, end).flatMap(s => { const open = Date.parse(s.start + 'Z'), out = [];
    for (let m = a; m < b;) { const n = Math.min(b, (Math.floor(m / 30) + 1) * 30); out.push({ day: ny(open).day, open, from: m, to: n, name: `${hm(m)}-${hm(n)}`, start: iso(open + (m - 570) * 6e4), end: iso(open + (n - 570) * 6e4) }); m = n; }
    return out; });
}
// Une los trozos descargados de un día en flujo-AAAA-MM-DD.json. Si hay varios tipos, manda el más completo: mbo, luego mbp-10, luego trades.
export async function buildFlow(dir, day, simbolo = 'NQ.v.0') {
  const m = {}, open = Date.parse(sessionsBetween(day, day)[0].start + 'Z');
  for (const type of FLOW_TYPES) {
    const files = fs.readdirSync(dir).map(f => ({ f, x: new RegExp(`^${day}_(\\d{4})-(\\d{4})\\.${type}\\.csv\\.zst$`).exec(f) })).filter(q => q.x).sort((p, q) => (p.f < q.f ? -1 : 1)); if (!files.length) continue;
    const r = flowReader(type); let last = ''; for (const { f, x } of files) { r.start(open, last === x[1]); last = x[2]; await readRaw(path.join(dir, f), r); }
    Object.assign(m, r.end());
  }
  fs.writeFileSync(path.join(dir, `flujo-${day}.json`), JSON.stringify({ source: `Databento · GLBX.MDP3 · ${simbolo} · uso personal`, date: day, m })); return Object.keys(m).length;
}

// Pide la clave sin mostrarla en pantalla: así no queda en capturas ni en el historial de la terminal.
async function askKey() {
  if (!process.stdin.isTTY) return '';
  process.stdout.write('Pega tu clave de Databento y pulsa Enter (no se verá): ');
  const rl = readline.createInterface({ input: process.stdin, output: new Writable({ write(c, e, cb) { cb(); } }), terminal: true });
  try { return (await rl.question('')).trim(); } finally { rl.close(); process.stdout.write('\n'); }
}
async function askKeyboard(text) {
  if (!process.stdin.isTTY) return null;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try { return await rl.question(text); } finally { rl.close(); }
}

export async function run(argv, { cotizacion = () => {}, etiqueta = null, request = fetch, ask = askKeyboard, key: getKey = askKey, env = process.env, now = Date.now(), log = console.log, ledger = LEDGER, wait = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  const args = [...argv], flag = n => { const i = args.indexOf(n); return i < 0 ? '' : args.splice(i, 2)[1] || '?'; };
  const type = flag('--tipo'), hours = flag('--horas'), simbolo = flag('--simbolo') || 'NQ.v.0', [start, end, out] = args;
  if (!['NQ.v.0','MNQ.c.0'].includes(simbolo) || (simbolo !== 'NQ.v.0' && !type)) throw Error('Símbolo no admitido para este esquema.');
  if ((type && !FLOW_TYPES.includes(type)) || (hours && !type)) throw new Error('Uso: --tipo trades, mbp-10 o mbo, con --horas 09:30-10:30 si quieres solo una franja.');
  if (args.length < 2 || args.length > 3 || !isDay(start) || !isDay(end) || start > end) throw new Error('Uso: node bridge/databento.mjs AAAA-MM-DD AAAA-MM-DD [archivo.json]');
  if (end >= ny(now).day) throw new Error('La última fecha debe ser anterior a hoy: el día en curso necesita un plan con datos en vivo.');
  const pieces = type && flowPieces(start, end, hours || undefined);
  // Todo lo que puede fallar por culpa del destino se comprueba antes de gastar.
  const file = out && path.resolve(out), raw = file && file + '.csv', rawOf = p => path.join(file, `${p.day}_${p.name}.${type}.csv.zst`);
  if (file) {
    const rel = path.relative(ROOT, file); if (!rel.startsWith('..') && !path.isAbsolute(rel)) throw new Error('Guarda el archivo fuera del repositorio: los datos de CME no se pueden publicar.');
    if (type) { if (!fs.existsSync(file) || !fs.statSync(file).isDirectory()) throw new Error('Con --tipo, el destino es una carpeta que ya exista, por ejemplo C:/datos-locales.'); }
    else for (const f of [file, raw]) if (fs.existsSync(f)) throw new Error(`Ya existe ${f}. Elige otro nombre para no volver a pagar lo mismo.`);
    fs.accessSync(type ? file : path.dirname(file), fs.constants.W_OK);
  }
  // NQ.v.0: el contrato con más volumen de cada día, con sus precios originales (sin ajustar el cambio de contrato).
  const query = { dataset: 'GLBX.MDP3', symbols: simbolo, stype_in: 'continuous', schema: type || 'ohlcv-1m' };
  const bought = fs.existsSync(ledger) ? JSON.parse(fs.readFileSync(ledger, 'utf8')) : [], spent = bought.reduce((a, b) => a + b.usd, 0);
  if (!Number.isFinite(spent)) throw new Error(`No puedo leer lo ya gastado en ${ledger}. No se compró nada.`);
  const key = env.DATABENTO_API_KEY || await getKey(); if (!key) throw new Error('Falta la clave de Databento. Mira docs/PUENTE_LOCAL.md.');
  const headers = { authorization: 'Basic ' + Buffer.from(key + ':').toString('base64') };
  const once = async (url, init) => { const r = await request(url, { ...init, headers, redirect: 'error' }); if (!r.ok) throw new Error(`Databento respondió ${r.status}: ${(await r.text()).slice(0, 300)}`); return init?.stream ? r : r.text(); };
  // Un corte de red se reintenta (2, 4, 8 y 16 s); un rechazo de Databento, no. Repetir un día costaría como mucho lo de ese día otra vez.
  const call = async (url, init) => { for (let n = 1; ; n++) try { return await once(url, init); } catch (e) { if (!(e instanceof TypeError) || n > 4) throw e; await wait(2 ** n * 1000); } };

  let cost = 0; const days = [];
  for (const day of type ? pieces.filter(p => !file || !fs.existsSync(rawOf(p))) : sessionsBetween(start, end)) {
    const answer = (await call(`${API}metadata.get_cost?${new URLSearchParams({ ...query, start: day.start, end: day.end })}`)).trim(), c = answer === '' ? NaN : Number(answer);
    if (!Number.isFinite(c) || c < 0) throw new Error('Databento no devolvió un costo válido. No se descargó nada.');
    if (c > 0) { cost += c; days.push(day); }
  }
  const price = (Math.ceil(cost * 100) / 100).toFixed(2);
  const what = type ? `${simbolo}, ${type}, de ${hours || '09:30-16:00'}, del ${start} al ${end} (${days.length} trozos de media hora por pagar)` : `NQ, velas de 1 minuto, de 9:30 a 16:00, del ${start} al ${end} (${days.length} días)`;
  cotizacion({usd:+price,esquema:type||'ohlcv-1m',simbolo});
  log(`${what}: ${price} USD, costo estimado por Databento. Sale de tu crédito o de tu tarjeta.\nComprado antes con este programa: ${spent.toFixed(2)} de ${TOPE} USD.`);
  if (!file) { log('Solo era una consulta: no se compró nada.'); return 'consulta'; }

  const build = async () => { for (const day of new Set(pieces.filter(p => fs.existsSync(rawOf(p))).map(p => p.day))) log(`${day}: ${await buildFlow(file, day, simbolo)} minutos con flujo real en flujo-${day}.json`); };
  if (type && !days.length && pieces.some(p => fs.existsSync(rawOf(p)))) { await build(); log('Ya tenías todo descargado: no se compró nada.'); return 'reutilizado'; }
  if (!days.length) throw new Error('No hay datos en esas fechas. No se compró nada.');
  if (spent + +price > TOPE) throw new Error(`Pasaría el tope de ${TOPE} USD. No se compró nada.`);
  const typed = await ask(`Para comprarlo escribe exactamente: AUTORIZO ${price}\n> `);
  if (typed === null) throw new Error('La autorización solo se acepta escrita en un teclado. No se compró nada.');
  if (typed.trim() !== `AUTORIZO ${price}`) { log('Sin autorización: no se compró nada.'); return 'rechazado'; }

  fs.writeFileSync(ledger, JSON.stringify([...bought, { date: new Date(now).toISOString(), from: start, to: end, usd: +price, simbolo, esquema:type||'ohlcv-1m', ...(etiqueta?{etiqueta}:{}) }], null, 1)); // se anota antes de pedir: si algo falla, cuenta de más y no de menos
  if (type) {
    for (const p of days) {
      const to = rawOf(p), part = to + '.parte';
      // Aquí no se reintenta a mitad de descarga: Databento cobra los bytes enviados. Al repetir el comando solo se piden los trozos que faltan.
      try { const r = await call(`${API}timeseries.get_range`, { method: 'POST', stream: true, body: new URLSearchParams({ ...query, start: p.start, end: p.end, encoding: 'csv', pretty_px: 'true', compression: zlib.createZstdDecompress ? 'zstd' : 'none' }) }); await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(part)); fs.renameSync(part, to); }
      catch (e) { throw new Error(`Se cortó en ${p.day} ${p.name}; los trozos anteriores están guardados. Repite el mismo comando: solo pedirá y cobrará lo que falta. ${e.message}`); }
      log(`${p.day} ${p.name} descargado`);
    }
    await build(); log(`Para verlo: node bridge/puente.mjs --sesiones "${path.join(file, 'nq-completo.json')}"  (o tu archivo de sesiones de esa carpeta)`); return 'descargado';
  }
  let csv = '';
  for (const day of days) {
    let part; try { part = await call(`${API}timeseries.get_range`, { method: 'POST', body: new URLSearchParams({ ...query, ...day, encoding: 'csv', pretty_px: 'true', pretty_ts: 'true' }) }); } catch (e) { throw new Error(`Se cortó en ${day.start.slice(0, 10)}; lo anterior quedó en ${raw}. ${e.message}`); }
    part = part.trim() + '\n'; if (csv) part = part.slice(part.indexOf('\n') + 1);
    fs.appendFileSync(raw, part); csv += part; // lo pagado se guarda día por día, antes de convertirlo
  }
  const sessions = sessionsFromCsv(csv); if (!sessions.length) throw new Error(`No hay sesiones completas en esas fechas. Lo descargado quedó en ${raw}.`);
  fs.writeFileSync(file, JSON.stringify({ source: 'Databento · GLBX.MDP3 · NQ.v.0 en velas de 1 minuto, sesión regular · uso personal', date: sessions.at(-1).date, sessions }), { flag: 'wx' });
  log(`${sessions.length} sesiones guardadas en ${file}.\nÁbrelas con: node bridge/puente.mjs --sesiones "${file}"`); return 'descargado';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) run(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
