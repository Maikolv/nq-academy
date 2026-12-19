// Especificaciones; parámetros de estudio por contrato. No aplica umbrales en vivo.
export const INSTRUMENTOS = Object.freeze(Object.fromEntries([
  ['NQ', 20, 'QQQ/NDX'], ['MNQ', 2, 'QQQ/NDX'], ['ES', 50, 'SPY/SPX'], ['MES', 5, 'SPY/SPX']
].map(([simbolo, valor_punto, proxy_opciones]) => [simbolo, Object.freeze({ simbolo, valor_punto, tick: .25, valor_tick: valor_punto * .25, proxy_opciones })])));
export function claveContrato(tipo, simbolo) {
  if (!INSTRUMENTOS[simbolo] || !/^[a-zA-Z][\w-]{0,24}$/.test(tipo)) throw new Error('Contrato o tipo inválido');
  return `nq2.${tipo}.${simbolo}`;
}
export function ajustesContrato(simbolo, ajustes = {}) {
  if (!INSTRUMENTOS[simbolo]) throw new Error('Contrato inválido');
  // Sin configuración aprobada, no se heredan distancias de otro instrumento.
  return { simbolo, rango_barra_ticks: null, naked_poc_max_pts: null, buffer_ticks: null, front_run_ticks: null, ...ajustes[simbolo], simbolo };
}
export function estadoContrato(telemetria, simbolo, ahora = Date.now()) {
  if (!INSTRUMENTOS[simbolo]) return { estado: 'SIN_DATOS_CONTRATO', mensaje: 'Contrato desconocido' };
  const f = telemetria?.feed?.[simbolo];
  if (!f || !Number.isFinite(f.ultimo_tick_ms)) return { estado: 'SIN_DATOS_CONTRATO', mensaje: `sin datos de ${simbolo}`, disponible: false };
  return { estado: 'DATOS_RECIBIDOS', mensaje: `${simbolo}: datos recibidos`, disponible: true, tiempo_sin_tick_ms: Math.max(0, ahora - f.ultimo_tick_ms), latencia_ms: f.latencia_ms };
}
