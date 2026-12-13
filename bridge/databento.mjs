#!/usr/bin/env node
// Historial de NQ en velas de un minuto desde Databento, para repetir sesiones en F10. Sin dependencias: Node 18 o superior.
//
//   node bridge/databento.mjs 2026-11-02 2026-11-30                            solo consulta cuánto costaría; no compra nada
//   node bridge/databento.mjs 2026-11-02 2026-11-30 C:/datos-locales/nq.json   consulta el costo y pide tu autorización escrita
//
// REGLA: nada que tenga cargo se pide sin que una persona escriba «AUTORIZO» y el importe en el teclado.
// No hay opción para saltárselo, y si la entrada no es un teclado (un programa, una tarea automática) se niega.
// Tope total de 125 USD (el crédito gratis) entre todas las compras hechas con este programa; se anotan en LEDGER.
// Solo pide NQ de 9:30 a 16:00 de Nueva York, día por día: lo que usa F10, sin pagar la noche.
// La clave se lee de la variable DATABENTO_API_KEY: no se guarda ni se muestra.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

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

async function askKeyboard(text) {
  if (!process.stdin.isTTY) return null;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try { return await rl.question(text); } finally { rl.close(); }
}

export async function run(args, { request = fetch, ask = askKeyboard, env = process.env, now = Date.now(), log = console.log, ledger = LEDGER, wait = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  const [start, end, out] = args, key = env.DATABENTO_API_KEY;
  if (args.length < 2 || args.length > 3 || !isDay(start) || !isDay(end) || start > end) throw new Error('Uso: node bridge/databento.mjs AAAA-MM-DD AAAA-MM-DD [archivo.json]');
  if (end >= ny(now).day) throw new Error('La última fecha debe ser anterior a hoy: el día en curso necesita un plan con datos en vivo.');
  if (!key) throw new Error('Falta la variable DATABENTO_API_KEY. Mira docs/PUENTE_LOCAL.md.');
  // Todo lo que puede fallar por culpa del destino se comprueba antes de gastar.
  const file = out && path.resolve(out), raw = file && file + '.csv';
  if (file) {
    const rel = path.relative(ROOT, file); if (!rel.startsWith('..') && !path.isAbsolute(rel)) throw new Error('Guarda el archivo fuera del repositorio: los datos de CME no se pueden publicar.');
    for (const f of [file, raw]) if (fs.existsSync(f)) throw new Error(`Ya existe ${f}. Elige otro nombre para no volver a pagar lo mismo.`);
    fs.accessSync(path.dirname(file), fs.constants.W_OK);
  }
  // NQ.v.0: el contrato con más volumen de cada día, con sus precios originales (sin ajustar el cambio de contrato).
  const query = { dataset: 'GLBX.MDP3', symbols: 'NQ.v.0', stype_in: 'continuous', schema: 'ohlcv-1m' };
  const bought = fs.existsSync(ledger) ? JSON.parse(fs.readFileSync(ledger, 'utf8')) : [], spent = bought.reduce((a, b) => a + b.usd, 0);
  if (!Number.isFinite(spent)) throw new Error(`No puedo leer lo ya gastado en ${ledger}. No se compró nada.`);
  const headers = { authorization: 'Basic ' + Buffer.from(key + ':').toString('base64') };
  const once = async (url, init) => { const r = await request(url, { ...init, headers, redirect: 'error' }), text = await r.text(); if (!r.ok) throw new Error(`Databento respondió ${r.status}: ${text.slice(0, 300)}`); return text; };
  // Un corte de red se reintenta (2, 4, 8 y 16 s); un rechazo de Databento, no. Repetir un día costaría como mucho lo de ese día otra vez.
  const call = async (url, init) => { for (let n = 1; ; n++) try { return await once(url, init); } catch (e) { if (!(e instanceof TypeError) || n > 4) throw e; await wait(2 ** n * 1000); } };

  let cost = 0; const days = [];
  for (const day of sessionsBetween(start, end)) {
    const answer = (await call(`${API}metadata.get_cost?${new URLSearchParams({ ...query, ...day })}`)).trim(), c = answer === '' ? NaN : Number(answer);
    if (!Number.isFinite(c) || c < 0) throw new Error('Databento no devolvió un costo válido. No se descargó nada.');
    if (c > 0) { cost += c; days.push(day); }
  }
  const price = (Math.ceil(cost * 100) / 100).toFixed(2);
  log(`NQ, velas de 1 minuto, de 9:30 a 16:00, del ${start} al ${end} (${days.length} días): ${price} USD, costo estimado por Databento. Sale de tu crédito o de tu tarjeta.\nComprado antes con este programa: ${spent.toFixed(2)} de ${TOPE} USD.`);
  if (!file) { log('Solo era una consulta: no se compró nada.'); return 'consulta'; }

  if (!days.length) throw new Error('No hay datos en esas fechas. No se compró nada.');
  if (spent + +price > TOPE) throw new Error(`Pasaría el tope de ${TOPE} USD. No se compró nada.`);
  const typed = await ask(`Para comprarlo escribe exactamente: AUTORIZO ${price}\n> `);
  if (typed === null) throw new Error('La autorización solo se acepta escrita en un teclado. No se compró nada.');
  if (typed.trim() !== `AUTORIZO ${price}`) { log('Sin autorización: no se compró nada.'); return 'rechazado'; }

  fs.writeFileSync(ledger, JSON.stringify([...bought, { date: new Date(now).toISOString(), from: start, to: end, usd: +price }], null, 1)); // se anota antes de pedir: si algo falla, cuenta de más y no de menos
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
