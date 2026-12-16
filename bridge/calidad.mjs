#!/usr/bin/env node
// Calidad de un día grabado por el puente (--grabar): huecos de secuencia, horas que retroceden, latencia y libro cruzado.
// Solo lee un archivo de tu equipo. No descarga ni compra nada.
//   node bridge/calidad.mjs C:\datos-locales\eventos\eventos-AAAA-MM-DD.jsonl
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// La secuencia es la del puente por símbolo (no la de CME): un salto significa que se perdió un evento entre el puente y el disco, o que el puente se reinició.
export function calidad(lines) {
  const out = {}, pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
  let inicio = false;
  for (const l of lines) {
    let e; try { e = JSON.parse(l); } catch { continue; }
    if (e && e.type === 'inicio') { inicio = true; for (const s of Object.values(out)) s.nuevo = true; continue; } // el puente arrancó otra vez (marca que escribe --grabar)
    if (!e || !e.symbol || (e.type !== 'trade' && e.type !== 'book')) continue;
    const s = out[e.symbol] || (out[e.symbol] = { operaciones: 0, libros: 0, saltosDeSecuencia: 0, desordenEnDisco: 0, reinicios: 0, horasQueRetroceden: 0, sinHora: 0, libroCruzado: 0, libroDeUnLado: 0, lat: [], seq: 0, t: 0 });
    if (s.seq && (e.seq === 1 || s.nuevo || (!inicio && e.seq < s.seq && e.recv - s.recv > 60000))) { s.reinicios++; s.seq = e.seq; } // reinicio: la secuencia vuelve a empezar (archivos viejos sin marca: salto atrás tras más de un minuto sin eventos)
    else { if (s.seq && e.seq < s.seq) s.desordenEnDisco++; else if (s.seq && e.seq !== s.seq + 1) s.saltosDeSecuencia++; s.seq = Math.max(s.seq, e.seq); }
    s.nuevo = false; s.recv = e.recv;
    if (e.type === 'trade') { s.operaciones++; if (e.sinHora) s.sinHora++; else { if (e.time < s.t) s.horasQueRetroceden++; s.t = Math.max(s.t, e.time); s.lat.push(e.recv - e.time); } } // solo entre operaciones: el libro lleva la hora del equipo, no la de la bolsa
    else { s.libros++; const b = e.bids?.[0]?.[0], a = e.asks?.[0]?.[0]; if (b == null || a == null) s.libroDeUnLado++; else if (b >= a) s.libroCruzado++; }
  }
  for (const s of Object.values(out)) { s.lat.sort((x, y) => x - y); s.latenciaMs = { mediana: pct(s.lat, 0.5), p95: pct(s.lat, 0.95), max: s.lat.at(-1) ?? null }; delete s.lat; delete s.seq; delete s.t; delete s.nuevo; delete s.recv; }
  return out;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const f = process.argv[2]; if (!f || !fs.existsSync(f)) { console.error('Uso: node bridge/calidad.mjs <eventos-AAAA-MM-DD.jsonl>'); process.exit(1); }
  console.log(JSON.stringify(calidad(fs.readFileSync(f, 'utf8').split('\n')), null, 1)); // shortcut: archivo entero en memoria, igual que --repetir
}
