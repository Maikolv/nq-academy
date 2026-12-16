// Convierte los CSV de Databento (trades, mbp-10 o mbo) en flujo por minuto para la página: footprint real, delta y libro.
// No descarga ni compra nada: solo lee archivos que ya están en tu equipo.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import zlib from 'node:zlib';

const LEVELS = 10;
// Lector por líneas. Cada minuto queda como:
//   c  [[punto, vendido, comprado], …]   operaciones agresivas por precio exacto (resolución de tick)
//   x  contratos sin lado conocido        (no entran en el delta)
//   g  [precio, tamaño, lado]             la operación más grande
//   b, a  [[precio, contratos, órdenes], …]   10 mejores niveles de compra y de venta al cerrar el minuto (mbp-10 y mbo)
//   o  [[precio, tamaño, lado], …]        las 3 órdenes en reposo más grandes dentro de esos niveles (solo mbo)
export function flowReader(type) {
  const out = {}, orders = new Map(), side = { A: new Map(), B: new Map() };
  let ix = null, header = true, openMs = 0, min = null, lastRow = null;
  const minute = m => out[m] || (out[m] = { cells: new Map(), x: 0, g: null });
  const put = (o, sign) => { const s = side[o.side]; if (!s) return; const l = s.get(o.price) || [0, 0]; l[0] += sign * o.size; l[1] += sign; if (l[1] > 0) s.set(o.price, l); else s.delete(o.price); };
  const clear = () => { orders.clear(); side.A.clear(); side.B.clear(); };
  // Foto del libro al terminar el minuto.
  const snap = () => {
    if (min === null) return; const m = minute(min);
    if (type === 'mbp-10' && lastRow) {
      const f = lastRow.split(','), lv = k => Array.from({ length: LEVELS }, (_, i) => ['px', 'sz', 'ct'].map(n => +f[ix[`${k}_${n}_0${i}`]])).filter(l => l[0] > 0 && l[1] > 0);
      m.b = lv('bid'); m.a = lv('ask');
    } else if (type === 'mbo') {
      const top = (s, dir) => [...s].sort((p, q) => dir * (p[0] - q[0])).slice(0, LEVELS).map(([p, l]) => [p, l[0], l[1]]);
      m.b = top(side.B, -1); m.a = top(side.A, 1);
      const lo = m.b.at(-1)?.[0], hi = m.a.at(-1)?.[0], big = [];
      for (const o of orders.values()) if (o.side === 'B' ? o.price >= lo : o.price <= hi) { if (big.length < 3 || o.size > big[2][1]) { big.push([o.price, o.size, o.side]); big.sort((p, q) => q[1] - p[1]); big.length = Math.min(3, big.length); } }
      m.o = big;
    }
  };
  return {
    // Empieza un tramo nuevo. Si no sigue al anterior, el libro guardado ya no vale.
    start(open, follows) { if (!follows) { snap(); min = null; clear(); } openMs = open; header = true; },
    line(text) {
      if (!text) return;
      if (header) { header = false; ix = Object.fromEntries(text.split(',').map((n, i) => [n, i])); for (const n of ['ts_recv', 'ts_event', 'action', 'side', 'price', 'size', ...(type === 'mbo' ? ['order_id'] : type === 'mbp-10' ? ['bid_px_00', 'ask_ct_09'] : [])]) if (!(n in ix)) throw new Error(`A la respuesta de Databento le falta la columna ${n}.`); return; }
      const f = text.split(',', 16), ev = f[ix.ts_event], ms = +(+ev > 0 ? ev : f[ix.ts_recv]).toString().slice(0, 13), // hora del motor de CME; ts_recv solo si falta
      m = 570 + Math.floor((ms - openMs) / 60000); if (!Number.isFinite(m)) return;
      if (m !== min) { snap(); min = m; minute(m); }
      lastRow = text;
      const action = f[ix.action], s = f[ix.side], price = +f[ix.price], size = +f[ix.size];
      if (action === 'T') {
        if (!(price > 0 && size > 0)) return; const q = out[m];
        if (s !== 'A' && s !== 'B') { q.x += size; return; }
        const k = price, c = q.cells.get(k) || [0, 0]; c[s === 'B' ? 1 : 0] += size; q.cells.set(k, c);
        if (!q.g || size > q.g[1]) q.g = [price, size, s];
      } else if (type === 'mbo') {
        if (action === 'R') return clear();
        if (action !== 'A' && action !== 'M' && action !== 'C') return; // F (ejecución) y N no cambian el libro
        const id = f[ix.order_id], old = orders.get(id);
        if (old) { put(old, -1); orders.delete(id); }
        // Cancelación: «size» es lo que se quita. Alta o cambio: «size» es lo que queda. Un cambio de una orden anterior al tramo la da de alta.
        const next = action === 'C' ? old && old.size > size ? { ...old, size: old.size - size } : null : price > 0 && size > 0 && side[s] ? { side: s, price, size } : null;
        if (next) { orders.set(id, next); put(next, 1); }
      }
    },
    end() { snap(); min = null; return Object.fromEntries(Object.entries(out).map(([m, q]) => [m, { c: [...q.cells].sort((p, r) => r[0] - p[0]).map(([p, v]) => [p, ...v]), x: q.x, g: q.g, ...(q.b ? { b: q.b, a: q.a } : {}), ...(q.o ? { o: q.o } : {}) }])); },
  };
}

// Lee un archivo descargado, comprimido (zstd) o no, sin cargarlo entero en memoria.
export async function readRaw(file, reader) {
  const fd = fs.openSync(file), head = Buffer.alloc(4); fs.readSync(fd, head, 0, 4, 0); fs.closeSync(fd);
  const src = fs.createReadStream(file), input = head.readUInt32LE(0) === 0xfd2fb528 ? src.pipe(zlib.createZstdDecompress()) : src;
  await new Promise((res, rej) => { src.on('error', rej); input.on('error', rej); const rl = readline.createInterface({ input, crlfDelay: Infinity }); rl.on('line', l => { try { reader.line(l); } catch (e) { rl.close(); src.destroy(); rej(e); } }); rl.on('close', res); });
}

// Añade a las sesiones los archivos flujo-AAAA-MM-DD.json que haya en la carpeta. Un archivo roto se ignora y se avisa.
export function addFlow(data, dir, warn = () => {}) {
  for (const f of fs.readdirSync(dir)) {
    const m = /^flujo-(\d{4}-\d\d-\d\d)\.json$/.exec(f); if (!m) continue;
    const s = (data.sessions || []).find(x => x.date === m[1]); if (!s) continue;
    try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (j && j.m && typeof j.m === 'object') s.flow = j.m; else throw new Error('sin minutos'); } catch (e) { warn(`No pude leer ${f}: ${e.message}`); }
  }
  return data;
}
