#!/usr/bin/env node
// Fase 5: dice si la grabación de un día cubre la sesión de Nueva York (8:30 a 15:00 hora local de este equipo) sin cortes de más de 60 segundos.
// Solo lee un archivo de tu equipo. No descarga ni compra nada.
//   node bridge/revisar-dia.mjs C:\\datos-locales\\eventos\\eventos-AAAA-MM-DD.jsonl [--simbolo MNQ]
import fs from 'node:fs';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const CORTE = 60000;
// eventos: líneas ya leídas como objeto. ini y fin en milisegundos. El silencio antes del primer evento y después del último también cuenta como corte.
export function revisarDia(eventos, ini, fin, simbolo) {
  const r = { operaciones: 0, libros: 0, primero: null, ultimo: null, cortes: [] }; let p = ini;
  const corte = (a, b) => { if (b - a > CORTE) r.cortes.push({ desde: a, hasta: b, minutos: Math.round((b - a) / 6000) / 10 }); };
  for (const e of eventos) {
    if (!e || (e.type !== 'trade' && e.type !== 'book') || !(e.recv >= ini && e.recv < fin) || (simbolo && e.symbol !== simbolo)) continue;
    if (e.type === 'trade') r.operaciones++; else r.libros++;
    if (r.primero == null) r.primero = e.recv; r.ultimo = e.recv; corte(p, e.recv); p = e.recv;
  }
  corte(p, fin); r.completa = r.cortes.length === 0;
  return r;
}
// 8:30 a 15:00 hora local del día que nombra el archivo (eventos-AAAA-MM-DD.jsonl).
export function ventana(nombre) {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(nombre); if (!m) return null;
  return [new Date(+m[1], m[2] - 1, +m[3], 8, 30).getTime(), new Date(+m[1], m[2] - 1, +m[3], 15, 0).getTime()];
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const f = process.argv[2], i = process.argv.indexOf('--simbolo'), sim = i > 0 ? process.argv[i + 1] : '', v = f && ventana(f.split(/[\\/]/).pop());
  if (!f || !fs.existsSync(f) || !v) { console.error('Uso: node bridge/revisar-dia.mjs <eventos-AAAA-MM-DD.jsonl> [--simbolo MNQ]'); process.exit(1); }
  const ev = []; // solo se guarda lo mínimo de cada línea: un día entero de libro no cabe en memoria como texto
  for await (const l of readline.createInterface({ input: fs.createReadStream(f) })) { try { const e = JSON.parse(l); ev.push({ type: e.type, recv: e.recv, symbol: e.symbol }); } catch { /* línea cortada */ } }
  const r = revisarDia(ev, v[0], v[1], sim), h = t => t == null ? 'ninguno' : new Date(t).toLocaleTimeString('es', { hour12: false });
  console.log((r.completa ? 'COMPLETA' : 'INCOMPLETA') + ': sesión de 8:30 a 15:00' + (sim ? ' · ' + sim : ''));
  console.log('Operaciones: ' + r.operaciones + ' · Libros: ' + r.libros + ' · Primer evento: ' + h(r.primero) + ' · Último: ' + h(r.ultimo));
  console.log(r.cortes.length ? 'Cortes de más de 60 s:\n' + r.cortes.map(c => '  ' + h(c.desde) + ' a ' + h(c.hasta) + ' (' + c.minutos + ' min)').join('\n') : 'Sin cortes de más de 60 s.');
  process.exitCode = r.completa ? 0 : 2;
}
