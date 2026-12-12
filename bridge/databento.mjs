#!/usr/bin/env node
// Historial de NQ en velas de un minuto desde Databento, para repetir sesiones en F10. Sin dependencias: Node 18 o superior.
//
//   node bridge/databento.mjs 2026-11-02 2026-11-30                            solo consulta cuánto costaría; no compra nada
//   node bridge/databento.mjs 2026-11-02 2026-11-30 C:/datos-locales/nq.json   consulta el costo y pide tu autorización escrita
//
// REGLA: nada que tenga cargo se pide sin que una persona escriba «AUTORIZO» y el importe en el teclado.
// No hay opción para saltárselo, y si la entrada no es un teclado (un programa, una tarea automática) se niega.
// La clave se lee de la variable DATABENTO_API_KEY: no se guarda ni se muestra.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const API = 'https://hist.databento.com/v0/', ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const ny = ms => { const p = Object.fromEntries(NY.formatToParts(new Date(ms)).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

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

export async function run(args, { request = fetch, ask = askKeyboard, env = process.env, now = Date.now(), log = console.log } = {}) {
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
  const query = { dataset: 'GLBX.MDP3', symbols: 'NQ.v.0', stype_in: 'continuous', schema: 'ohlcv-1m', start: `${start}T13:30`, end: `${end}T21:00` };
  const headers = { authorization: 'Basic ' + Buffer.from(key + ':').toString('base64') };
  const call = async (url, init) => { const r = await request(url, { ...init, headers, redirect: 'error' }), text = await r.text(); if (!r.ok) throw new Error(`Databento respondió ${r.status}: ${text.slice(0, 300)}`); return text; };

  const answer = (await call(`${API}metadata.get_cost?${new URLSearchParams(query)}`)).trim(), cost = answer === '' ? NaN : Number(answer);
  if (!Number.isFinite(cost) || cost < 0) throw new Error('Databento no devolvió un costo válido. No se descargó nada.');
  const price = (Math.ceil(cost * 100) / 100).toFixed(2);
  log(`NQ, velas de 1 minuto, del ${start} al ${end}: ${price} USD, costo estimado por Databento. Sale de tu crédito o de tu tarjeta.`);
  if (!file) { log('Solo era una consulta: no se compró nada.'); return 'consulta'; }

  const typed = await ask(`Para comprarlo escribe exactamente: AUTORIZO ${price}\n> `);
  if (typed === null) throw new Error('La autorización solo se acepta escrita en un teclado. No se compró nada.');
  if (typed.trim() !== `AUTORIZO ${price}`) { log('Sin autorización: no se compró nada.'); return 'rechazado'; }

  const csv = await call(`${API}timeseries.get_range`, { method: 'POST', body: new URLSearchParams({ ...query, encoding: 'csv', pretty_px: 'true', pretty_ts: 'true' }) });
  fs.writeFileSync(raw, csv, { flag: 'wx' }); // lo pagado se guarda tal cual antes de convertirlo
  const sessions = sessionsFromCsv(csv); if (!sessions.length) throw new Error(`No hay sesiones completas en esas fechas. Lo descargado quedó en ${raw}.`);
  fs.writeFileSync(file, JSON.stringify({ source: 'Databento · GLBX.MDP3 · NQ.v.0 en velas de 1 minuto, sesión regular · uso personal', date: sessions.at(-1).date, sessions }), { flag: 'wx' });
  log(`${sessions.length} sesiones guardadas en ${file}.\nÁbrelas con: node bridge/puente.mjs --sesiones "${file}"`); return 'descargado';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) run(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
