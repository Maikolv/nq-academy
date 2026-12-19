// Despachador puro con canales inyectados. No usa red, cuentas ni órdenes.
import { INSTRUMENTOS } from './contratos.mjs';
import { partesZona, sesionDia, fechaMexico, ZONA_NY } from '../bridge/calendario.mjs';
const finito = x => typeof x === 'number' && Number.isFinite(x);
export function dedupKey(simbolo, playbook, nivel, lado) {
  const s = INSTRUMENTOS[simbolo]; if (!s || !finito(nivel)) throw new Error('Nivel o contrato inválido');
  return `${simbolo}|${playbook}|${(Math.round(nivel / s.tick) * s.tick).toFixed(2)}|${lado}`;
}
const configValida = c => ['cooldown_seg', 'ttl_seg', 'distancia_max_ticks'].every(k => finito(c[k]) && c[k] >= (k === 'cooldown_seg' ? 0 : 1));
export function evaluarAlerta(e, ahora, config = {}) {
  const c = { cooldown_seg: 180, ttl_seg: 60, distancia_max_ticks: 8, ...config }, q = e?.clc, r = e?.riesgo, d = e?.diario;
  const rechazar = motivo => ({ apta: false, estado: q?.estado || 'ESPERAR', motivo });
  if (!configValida(c) || !finito(ahora)) return rechazar('Configuración o reloj inválidos');
  if (!q?.clc_completo || !['ZONA_CONDICIONAL_LARGA', 'ZONA_CONDICIONAL_CORTA'].includes(q.estado) || !q.playbooks?.[e.playbook]?.completo || !q.candidatos?.includes(e.playbook)) return rechazar('CLC/playbook incompleto');
  if (r?.estado !== 'ESCENARIO_CALCULADO' || r.bloqueado || !Number.isInteger(r.contratos) || r.contratos < 1 || !finito(r.rr_neto_tp1) || r.rr_neto_tp1 < 1.5) return rechazar('Riesgo o R:R no operable');
  if (!INSTRUMENTOS[q.simbolo] || r.simbolo !== q.simbolo || (r.direccion === 'largo' ? 1 : -1) !== q.direccion_escenario) return rechazar('Contrato o lado contradictorio');
  if (![q.ahora_ms, e.precio, q.zona?.precio, r.sl_efectivo, r.entrada, r.tp1?.precio, r.tp2?.precio, r.be?.be_neto].every(finito) || q.ahora_ms > ahora || ahora - q.ahora_ms > 5000) return rechazar('Escenario viejo o niveles inválidos');
  const f = e.telemetria?.feed?.[q.simbolo];
  if (![f?.ultimo_tick_ms, f?.latencia_ms].every(finito) || f.latencia_ms < 0 || f.latencia_ms > 5000 || f.ultimo_tick_ms > ahora || ahora - f.ultimo_tick_ms > 5000 || e.telemetria.corte_activo) return rechazar('BLOQUEADO_POR_FEED');
  if (d?.disponible !== true || !['entradas_hoy', 'perdidas_hoy'].every(k => Number.isInteger(d[k]) && d[k] >= 0) || d.entradas_hoy >= (c.max_entradas ?? 3) || d.perdidas_hoy >= (c.max_perdidas ?? 3) || d.dll_tocado) return rechazar('BLOQUEADO_POR_REGLA_DIARIA');
  const s = sesionDia(fechaMexico(ahora)), p = partesZona(ahora, ZONA_NY), minuto = +p.hour * 60 + +p.minute, ventana = c.ventana_minutos || [570, 960];
  if (!Array.isArray(ventana) || ventana.length !== 2 || !ventana.every(finito) || ventana[0] < 570 || ventana[1] > 960 || ventana[0] >= ventana[1] || s.sin_sesion || s.anticipada || !s.calendario_validado || minuto < ventana[0] || minuto >= ventana[1] || e.noticia_bloqueante !== false) return rechazar('Ventana NY, calendario o noticia sin confirmar');
  const dir = q.direccion_escenario, tick = INSTRUMENTOS[q.simbolo].tick;
  if (Math.abs(e.precio - q.zona.precio) > c.distancia_max_ticks * tick || dir * (e.precio - r.sl_efectivo) <= 0) return rechazar('Zona expirada o invalidada');
  const fecha = zona => new Intl.DateTimeFormat('sv-SE', { timeZone: zona, dateStyle: 'short', timeStyle: 'medium' }).format(new Date(ahora));
  const payload = { timestamp_ms: ahora, fecha_et: fecha(ZONA_NY), fecha_cst: fecha('America/Mexico_City'), simbolo: q.simbolo, playbook: e.playbook, zona: q.zona.precio, lado_estructural: r.direccion, sl: r.sl_efectivo, entrada: r.entrada, tp1: r.tp1.precio, tp2: r.tp2.precio, be: r.be.be_neto, contratos: r.contratos, rr_neto_tp1: r.rr_neto_tp1, latencia_ms: f.latencia_ms, estado: q.estado, datos_sinteticos: q.solo_simulacion === true, expira_ms: ahora + c.ttl_seg * 1000 };
  payload.dedup_key = dedupKey(q.simbolo, e.playbook, q.zona.precio, r.direccion);
  return { apta: true, payload, config: c };
}
export function crearDespachador({ ahora = Date.now, registrar, visual = () => {}, sonido = () => {}, sistema = () => {}, config = {} }) {
  if (typeof registrar !== 'function') throw new Error('Falta registro de auditoría');
  const activos = new Map(), ultimos = new Map(), pendientes = new Set();
  async function despachar(e) {
    const t = ahora(), c = { cooldown_seg: 180, ttl_seg: 60, distancia_max_ticks: 8, sonido: true, visual: true, sistema: false, ...config };
    for (const [key, p] of activos) if (t >= p.expira_ms || (p.simbolo === e?.clc?.simbolo && finito(e.precio) && (Math.abs(e.precio - p.zona) > c.distancia_max_ticks * INSTRUMENTOS[p.simbolo].tick || (p.lado_estructural === 'largo' ? 1 : -1) * (e.precio - p.sl) <= 0))) activos.delete(key);
    const a = evaluarAlerta(e, t, c); if (!a.apta) return { emitida: false, motivo: a.motivo, estado: a.estado };
    const p = a.payload, key = p.dedup_key;
    if (pendientes.has(key) || activos.has(key)) return { emitida: false, motivo: 'Duplicada', estado: p.estado };
    if (ultimos.has(key) && t - ultimos.get(key) < c.cooldown_seg * 1000) return { emitida: false, motivo: 'Cooldown', estado: p.estado };
    pendientes.add(key);
    try { await registrar(p); }
    catch (error) { return { emitida: false, motivo: 'Error de registro: ' + error.message, estado: 'ESPERAR' }; }
    finally { pendientes.delete(key); }
    activos.set(key, p); ultimos.set(key, t);
    const errores = [];
    for (const [habilitado, canal] of [[c.visual, visual], [c.sonido, sonido], [c.sistema, sistema]]) if (habilitado) try { await canal(p); } catch (error) { errores.push(error.message); }
    for (const [k, ultimo] of ultimos) if (!activos.has(k) && t - ultimo >= c.cooldown_seg * 1000) ultimos.delete(k);
    return { emitida: true, estado: p.estado, payload: p, errores_canales: errores };
  }
  return { despachar, activos };
}
