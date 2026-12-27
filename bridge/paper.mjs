// Registro paper: simula cada lectura de los avisos con el precio que llega por el puente. No conoce cuentas ni plataformas.
// Uso: node bridge/paper.mjs   → resumen de C:\datos-locales\paper.jsonl. No cuenta para las 30 operaciones reales de la fase 8.
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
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
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const f = 'C:/datos-locales/paper.jsonl'; console.log(fs.existsSync(f) ? resumenPaper(leerPaper(fs.readFileSync(f, 'utf8'))) : 'Aún no hay operaciones paper.'); }
