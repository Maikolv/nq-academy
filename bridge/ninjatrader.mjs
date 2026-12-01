#!/usr/bin/env node
import fs from 'node:fs';
import readline from 'node:readline';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { normalize } from './puente.mjs';

// NinjaTrader exporta el fin de cada minuto en UTC. El puente usa el inicio.
export function ninjaBar(line, symbol) {
  if (symbol !== 'NQ' && symbol !== 'ES') return null;
  const fields = line.trim().split(';');
  if (fields.length !== 6) return null;
  const [stamp, o, h, l, c, v] = fields;
  const match = /^(\d{4})(\d\d)(\d\d) (\d\d)(\d\d)00$/.exec(stamp);
  if (!match || ![o, h, l, c, v].every(x => /^\d+(?:\.\d+)?$/.test(x))) return null;
  const [, year, month, day, hour, minute] = match;
  const iso = `${year}-${month}-${day}T${hour}:${minute}:00.000Z`;
  const end = Date.parse(iso);
  if (!Number.isFinite(end) || new Date(end).toISOString() !== iso) return null;
  if (![o, c].every(n => +n >= +l && +n <= +h) || !Number.isSafeInteger(+v)) return null;
  return normalize({ type: 'bar', symbol, t: end - 60000, o, h, l, c, v });
}

async function main(args) {
  if (!args.length || args.length % 2) throw new Error('Uso: node bridge/ninjatrader.mjs NQ archivo.Last.txt [ES archivo.Last.txt]');
  for (let i = 0; i < args.length; i += 2) {
    const [symbol, file] = args.slice(i, i + 2);
    if (!['NQ', 'ES'].includes(symbol)) throw new Error('El símbolo debe ser NQ o ES.');
    const lines = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity });
    const bars = new Map();
    let rejected = 0;
    for await (const line of lines) {
      if (!line.trim()) continue;
      const bar = ninjaBar(line, symbol);
      if (!bar) { rejected++; continue; }
      bars.set(bar.t, bar);
      if (bars.size > 720) {
        let oldest = Infinity;
        for (const time of bars.keys()) oldest = Math.min(oldest, time);
        bars.delete(oldest);
      }
    }
    if (!bars.size) throw new Error(`${symbol}: el archivo no tiene velas de un minuto válidas.`);
    for (const bar of [...bars.values()].sort((a, b) => a.t - b.t)) {
      if (!process.stdout.write(JSON.stringify(bar) + '\n')) await once(process.stdout, 'drain');
    }
    console.error(`NinjaTrader ${symbol}: ${bars.size} velas históricas. Filas descartadas: ${rejected}.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await main(process.argv.slice(2)); }
  catch (error) {
    console.error(error.code ? 'NinjaTrader: no se pudo leer la exportación local.' : error.message);
    process.exitCode = 1;
  }
}
