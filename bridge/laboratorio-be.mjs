// Comparativa explícita, apagada por defecto. No aplica reglas en vivo.
import { compararCiclos } from './laboratorio-ciclos.mjs';
import { MODOS_BE } from '../scripts/riesgo.mjs';
import { sesionDia } from './calendario.mjs';
export function compararModosBE(entrada = {}) {
  const base = compararCiclos({ ...entrada, sesiones: [] });
  const sesiones = (entrada.sesiones || []).filter(s => { const c = sesionDia(s.dia); return s.completa === true && c && !c.sin_sesion && !c.anticipada && c.calendario_validado; });
  const dias = new Set(sesiones.map(s => s.dia));
  const r = { meta: { ...base.meta, dias_completos: dias.size }, modos: {}, veredicto: { estado: 'DATOS_INSUFICIENTES', compuertas_fallidas: [], requiere_si_del_usuario: true }, modo_activo: 'SIN_BE' };
  if (dias.size !== sesiones.length) throw new Error('Días repetidos');
  if (dias.size < 3) r.veredicto.compuertas_fallidas.push('Faltan 3 días COMPLETA regulares, no festivos ni anticipados');
  if (base.meta.n_ops_diario < 30) r.veredicto.compuertas_fallidas.push('Faltan 30 operaciones cerradas únicas');
  if (r.veredicto.compuertas_fallidas.length) return r;
  for (const modo of MODOS_BE) r.modos[modo] = compararCiclos({ ...entrada, sesiones, configuracion: { ...entrada.configuracion, be_modo: modo } });
  r.meta.datos_sinteticos = sesiones.some(s => s.datos_sinteticos === true);
  r.veredicto.estado = 'COMPARACION_OFFLINE_SIN_APLICAR';
  return r;
}
