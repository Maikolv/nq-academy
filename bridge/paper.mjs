// Registro paper: simula cada lectura de los avisos con el precio que llega por el puente. No conoce cuentas ni plataformas.
// Uso: node bridge/paper.mjs   → resumen de C:\datos-locales\paper.jsonl. No cuenta para las 30 operaciones reales de la fase 8.
import fs from 'node:fs'; import path from 'node:path'; import readline from 'node:readline'; import { pathToFileURL } from 'node:url';
import { fechaMexico, partesZona, ZONA_NY } from './calendario.mjs';
const TICK = .25, tick = v => Math.round(v / TICK) * TICK, HUECO = 60000;

// Siempre 1 MNQ. Entra y sale por stop con deslizamiento en contra; el objetivo exige que el precio lo rebase un tick.
export function crearPaper({ guardar = () => {}, reglas = {} } = {}) {
  const { StopPts = 20, R = 2, Costo = 2, DeslizTicks = 1 } = reglas, desliz = DeslizTicks * TICK, abiertas = [], cerradas = []; let ultimo = null;
  const cerrar = (o, salida, resultado, t) => { abiertas.splice(abiertas.indexOf(o), 1); const f = { ...o, ev: 'cierra', salida, resultado, cierre: t, neto: Math.round((o.dir * (salida - o.entrada) * 2 - Costo) * 100) / 100 }; cerradas.push(f); guardar(f); };
  return {
    abiertas, cerradas,
    abrir(a, precio, t, motivo = null) {
      const entrada = precio + a.dir * desliz, o = { ev: 'abre', id: `${t}-${a.nivel}-${a.dir}`, t, setup: a.setup, dir: a.dir, nivel: a.nivel, regimen: a.regimen || 'SIN CLASIFICAR', motivo, entrada, sl: tick(entrada - a.dir * StopPts), tp: tick(entrada + a.dir * StopPts * R), dudosa: false };
      abiertas.push(o); guardar(o);
    },
    precio(p, t) {
      if (ultimo && t - ultimo.t > HUECO) for (const o of abiertas) o.dudosa = true; // sin datos no se sabe qué tocó antes
      ultimo = { p, t };
      for (const o of [...abiertas]) if (o.dir * (p - o.sl) <= 0) cerrar(o, (o.dir * (p - o.sl) < 0 ? p : o.sl) - o.dir * desliz, 'SL', t); else if (o.dir * (p - o.tp) >= TICK) cerrar(o, o.tp, 'TP', t);
    },
    terminar(t) { for (const o of [...abiertas]) { if (ultimo && t - ultimo.t > HUECO) o.dudosa = true; cerrar(o, (ultimo?.p ?? o.entrada) - o.dir * desliz, 'FIN', t); } },
  };
}

// Registro sombra: toda lectura, avisada o descartada, tal como se conocía en su momento. Archivo aparte (sombra.jsonl); no cuenta para la fase 8.
// El día es el de la sesión: el domingo a las 17:00 de México ya es lunes. Lunes y viernes solo se etiquetan.
export function lecturaSombra(a, { precio, t, contrato = null, motivo = null, entregado = null }) {
  const p = partesZona(t, ZONA_NY), d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + (+p.hour >= 18 ? 1 : 0))), dia = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getUTCDay()];
  return { ev: 'lectura', id: `${t}-${a.nivel}-${a.dir}`, t, dia, precaucion: dia === 'lunes' || dia === 'viernes', setup: a.setup, dir: a.dir, nivel: a.nivel, precioNivel: a.precioNivel ?? null, regimen: a.regimen || 'SIN CLASIFICAR', precio, contrato, motivo, entregado };
}
// MFE y MAE en puntos, con la grabación. Sin mirar el futuro al decidir: la lectura ya está escrita y solo se usan operaciones posteriores a ella, hasta el final de cada plazo.
export function crearMedidor(lecturas, plazos = [15, 60]) {
  const filas = lecturas.map(l => ({ ...l, medida: Object.fromEntries(plazos.map(k => [k, { mfe: 0, mae: 0, n: 0, completa: null }])) })), previo = new Map(filas.map(f => [f, f.t]));
  return {
    evento(e) {
      const t = e.time ?? e.recv; if (e.type !== 'trade' || e.symbol !== 'MNQ' || !(e.price > 0) || !Number.isFinite(t)) return;
      for (const f of filas) {
        if (t <= f.t || f.contrato && e.contract !== f.contrato || plazos.every(k => f.medida[k].completa !== null)) continue; const corte = t - previo.get(f) > HUECO, v = f.dir * (e.price - f.precio); previo.set(f, Math.max(previo.get(f), t));
        for (const k of plazos) { const m = f.medida[k]; if (m.completa !== null) continue; if (corte) { m.completa = false; continue; } if (t > f.t + k * 60000) { m.completa = true; continue; } m.n++; m.mfe = Math.max(m.mfe, v); m.mae = Math.min(m.mae, v); }
      }
    },
    resultado: () => filas.map(f => ({ ...f, medida: Object.fromEntries(plazos.map(k => [k, { ...f.medida[k], completa: f.medida[k].completa === true }])) })),
  };
}
export function resumenSombra(filas, k = 60) {
  const med = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, linea = (n, l) => { const v = l.filter(f => f.medida[k].completa); return `${n}: ${l.length} lecturas · ${v.length} medidas${v.length ? ` · mediana a favor ${med(v.map(f => f.medida[k].mfe)).toFixed(2)} pts, en contra ${med(v.map(f => -f.medida[k].mae)).toFixed(2)} pts` : ''}`; };
  const grupos = f => [...new Set(filas.map(f))].sort().map(g => '  ' + linea(g, filas.filter(x => f(x) === g)));
  return [`SOMBRA · qué hizo el precio en los ${k} min siguientes. Sin validar; no cuenta para la fase 8.`, ...grupos(f => f.motivo ? 'Descartada: ' + f.motivo : 'Pasó los filtros'), 'Por setup', ...grupos(f => f.setup), 'Por día', ...grupos(f => f.dia + (f.precaucion ? ' (precaución)' : '')), 'Con menos de 30 lecturas por grupo no se concluye nada.'].join('\n');
}
export async function medirSombra(datos) {
  const f = path.join(datos, 'sombra.jsonl'), filas = fs.existsSync(f) ? [...new Map(fs.readFileSync(f, 'utf8').split('\n').flatMap(l => { try { const o = JSON.parse(l); return o?.ev === 'lectura' ? [[o.id, o]] : []; } catch { return []; } })).values()] : [], m = crearMedidor(filas);
  for (const d of [...new Set(filas.flatMap(x => [fechaMexico(x.t), fechaMexico(x.t + 61 * 60000)]))].sort()) { const g = path.join(datos, 'eventos', `eventos-${d}.jsonl`); if (!fs.existsSync(g)) continue; for await (const l of readline.createInterface({ input: fs.createReadStream(g) })) if (l.includes('"trade"') && l.includes('"MNQ"')) try { m.evento(JSON.parse(l)); } catch { /* línea cortada */ } }
  const r = m.resultado(); if (r.length) fs.writeFileSync(path.join(datos, 'sombra-medida.jsonl'), r.map(x => JSON.stringify(x)).join('\n') + '\n'); return r;
}

export function leerPaper(texto) {
  const m = new Map(); for (const l of texto.split('\n')) { try { const o = JSON.parse(l); if (o?.id && (o.ev === 'cierra' || !m.has(o.id))) m.set(o.id, o); } catch { /* línea cortada */ } }
  return [...m.values()];
}
export function estadistica(ops) {
  const v = ops.filter(o => o.ev === 'cierra' && !o.dudosa).sort((a, b) => a.cierre - b.cierre), n = v.length, gana = v.filter(o => o.neto > 0), s = l => l.reduce((x, o) => x + o.neto, 0), pierde = -s(v.filter(o => o.neto <= 0)); let eq = 0, pico = 0, caida = 0; for (const o of v) { eq += o.neto; pico = Math.max(pico, eq); caida = Math.max(caida, pico - eq); }
  const p = n ? gana.length / n : 0, z = 1.96, c = n ? (p + z * z / (2 * n)) / (1 + z * z / n) : 0, h = n ? z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n) : 0;
  return { n, aciertos: p, desde: Math.max(0, c - h), hasta: Math.min(1, c + h), pf: pierde > 0 ? s(gana) / pierde : null, esperanza: n ? eq / n : 0, neto: eq, caida };
}
export function resumenPaper(ops) {
  const fila = (k, l) => { const e = estadistica(l); return e.n ? `${k}: ${e.n} ops · aciertos ${Math.round(e.aciertos * 100)}% (entre ${Math.round(e.desde * 100)} y ${Math.round(e.hasta * 100)}%) · PF ${e.pf == null ? 'sin pérdidas' : e.pf.toFixed(2)} · esperanza $${e.esperanza.toFixed(2)} · caída $${e.caida.toFixed(2)}` : `${k}: sin operaciones válidas`; };
  const avisadas = ops.filter(o => !o.motivo), desc = ops.filter(o => o.motivo), grupos = (l, f) => [...new Set(l.map(f))].sort().map(k => '  ' + fila(k, l.filter(o => f(o) === k))), abiertas = ops.filter(o => o.ev === 'abre').length, dudosas = ops.filter(o => o.ev === 'cierra' && o.dudosa).length;
  return ['PAPER · 1 MNQ simulado, sin dinero. No cuenta para la fase 8.', fila('AVISADAS', avisadas), ...grupos(avisadas, o => o.regimen), ...grupos(avisadas, o => o.setup), fila('DESCARTADAS por los filtros', desc), ...grupos(desc, o => o.motivo.split(':')[0]), `Fuera del cálculo: ${dudosas} con corte de datos y ${abiertas} sin cerrar.`, 'Con menos de 30 operaciones por grupo no se concluye nada. Lecturas cercanas pueden ser el mismo movimiento.'].join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) if (process.argv[2] === '--sombra') {
  const p = partesZona(Date.now()), m = +p.hour * 60 + +p.minute; // leer la grabación compite con ATAS por disco y memoria
  if (m >= 495 && m <= 901 && ![0, 6].includes(new Date(fechaMexico(Date.now()) + 'T12:00Z').getUTCDay())) console.log('Espera a que cierre Nueva York (después de las 15:01).');
  else { const r = await medirSombra('C:/datos-locales'); console.log(r.length ? resumenSombra(r) : 'Aún no hay lecturas en la sombra.'); }
} else { const f = 'C:/datos-locales/paper.jsonl'; console.log(fs.existsSync(f) ? resumenPaper(leerPaper(fs.readFileSync(f, 'utf8'))) : 'Aún no hay operaciones paper.'); }
