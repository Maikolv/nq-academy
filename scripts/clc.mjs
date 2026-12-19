// Núcleo puro. Fuentes: docs/notebooklm/unidad-{1,2,3,4}-*.md y contrato del usuario.
import { INSTRUMENTOS, ajustesContrato } from './contratos.mjs';
import { sesionDia, fechaMexico, partesZona, ZONA_NY } from '../bridge/calendario.mjs';
const finito = x => typeof x === 'number' && Number.isFinite(x);
const positivo = x => finito(x) && x > 0;
export const PLAYBOOKS = Object.freeze({
  RECHAZO_BORDE: Object.freeze(['balance', 'absorcion', 'giro_flujo', 'referencia_previa', 'retesteo_debil']),
  SUBASTA_FALLIDA: Object.freeze(['balance', 'salida_sin_aceptacion', 'cvd_debil', 'reingreso', 'volumen_regreso']),
  RUPTURA_Y_ACEPTACION: Object.freeze(['desbalance', 'cierre_fuera', 'rvol_activo', 'tiempo_fuera', 'retesteo_defendido']),
  DEFENSA_LVN: Object.freeze(['desbalance', 'impulso_lvn', 'valor_nuevo', 'recarga_pasiva', 'recarga_agresiva']),
  TITANIC: Object.freeze(['impacto', 'iceberg_sostenido', 'rechazo', 'retesteo', 'agresion_nueva']),
  BREAKING_ICE: Object.freeze(['iceberg_roto', 'vuelta_zona', 'defensa_falla', 'aceptacion_fuera', 'retesteo']),
  DOUBLE_WHAMMY: Object.freeze(['stop_run_grande', 'iceberg_contrario', 'iceberg_sostenido', 'sin_continuacion', 'rechazo']),
  DUMB_AND_DUMBER: Object.freeze(['stop_run', 'barrido_falla', 'agresion_contraria', 'reingreso', 'sin_aceptacion_origen']),
  STOP_HOLD: Object.freeze(['stop_run', 'aceptacion_fuera', 'retesteo', 'agresion_a_favor', 'sin_absorcion_contraria'])
});
const icebergPlaybooks = new Set(Object.keys(PLAYBOOKS).slice(4));
export function rvolMismaFranja(participacion, dia, ahora) {
  const a = participacion?.actual;
  if (!participacion?.disponible || !a || !/^\d{2}:\d{2}$/.test(a.franja_ny) || !positivo(a.duracion_seg) || !finito(a.volumen) || a.volumen < 0 || !finito(a.hasta_ms) || a.hasta_ms > ahora) return { disponible: false, valor: null };
  const muestras = (participacion.historico || []).filter(h => h.dia < dia && h.franja_ny === a.franja_ny && h.duracion_seg === a.duracion_seg && positivo(h.volumen) && finito(h.hasta_ms) && h.hasta_ms < ahora);
  if (!muestras.length) return { disponible: false, valor: null };
  const valor = a.volumen / (muestras.reduce((s, h) => s + h.volumen, 0) / muestras.length);
  return { disponible: true, valor, muestras: muestras.length, actividad: valor > 1.5 ? 'ACTIVA' : valor < .7 ? 'BAJA' : 'NORMAL', franja_ny: a.franja_ny };
}
export function aperturaRespectoValor(c) {
  if (!c?.disponible || !['apertura', 'val_previo', 'vah_previo', 'pdl', 'pdh'].every(k => positivo(c[k])) || !(c.pdl <= c.val_previo && c.val_previo <= c.vah_previo && c.vah_previo <= c.pdh)) return { disponible: false, valor: null };
  return { disponible: true, valor: c.apertura < c.pdl || c.apertura > c.pdh ? 'FUERA_RANGO' : c.apertura >= c.val_previo && c.apertura <= c.vah_previo ? 'DENTRO_VA' : 'FUERA_VA' };
}
export function evaluarCLC(e = {}) {
  const spec = INSTRUMENTOS[e.simbolo], ahora = e.ahora_ms, f = e.feed, cfg = ajustesContrato(spec ? e.simbolo : 'MNQ', e.ajustes);
  const base = { simbolo: e.simbolo, ahora_ms: ahora, solo_lectura: true, solo_simulacion: e.datos_sinteticos === true, clc_completo: false, pasos: [], playbooks: {}, secundarios: { habilitados: false, aptos_gatillo: false }, faltantes: [] };
  const salir = (estado, motivo) => ({ ...base, estado, motivo });
  if (!spec || !f?.disponible) return salir('SIN_DATOS_CONTRATO', 'sin datos de ' + (e.simbolo || 'contrato'));
  const maxLag = e.config?.latencia_max_ms ?? 5000, maxSilencio = e.config?.silencio_max_ms ?? 5000;
  if (![ahora, f.ultimo_tick_ms, f.latencia_ms, maxLag, maxSilencio].every(finito) || maxLag <= 0 || maxSilencio <= 0 || f.latencia_ms < 0 || f.ultimo_tick_ms > ahora || ahora - f.ultimo_tick_ms > maxSilencio || f.latencia_ms > maxLag || f.corte_activo || f.degradado) return salir('BLOQUEADO_POR_FEED', 'Silencio, latencia o reloj no válidos');
  const dia = fechaMexico(ahora), sesion = sesionDia(dia), horaNY = partesZona(ahora, ZONA_NY);
  base.horario = { disponible: true, dia, ventana: +horaNY.hour < 11 ? 'APERTURA' : +horaNY.hour < 14 ? 'MEDIODIA' : 'CIERRE', en_rth: ahora >= sesion.inicio_ms && ahora < sesion.cierre_ms };
  if (sesion.sin_sesion || !sesion.calendario_validado || sesion.anticipada || !base.horario.en_rth || e.protecciones?.noticia_bloqueante || e.protecciones?.movimiento_acelerado) return salir('BLOQUEADO_POR_PROTECCION', sesion.advertencia || 'Calendario, ventana NY o protección activa');
  const limite = e.config?.max_entradas ?? 3, perdidas = e.config?.max_perdidas ?? 3;
  if ((e.diario?.entradas_hoy ?? 0) >= limite || (e.diario?.perdidas_hoy ?? 0) >= perdidas || e.diario?.dll_tocado) return salir('BLOQUEADO_POR_REGLA_DIARIA', 'Límite diario alcanzado');
  const c = e.contexto, apertura = aperturaRespectoValor(c), tipo = c?.tipo_dia;
  base.contexto = { disponible: Boolean(c?.disponible), apertura, tipo_dia: tipo || null, hipotesis_hasta_cierre: true, ib: { ...c?.ib, disponible: Boolean(c?.ib?.disponible), completo: ahora >= sesion.ib_fin_ms },
    gamma: e.aprobaciones?.fase3 && e.aprobaciones?.fase7 && c?.gamma?.disponible ? { ...c.gamma, proxy: spec.proxy_opciones } : { disponible: false },
    vix: c?.vix || { disponible: false }, vix9d: c?.vix9d || { disponible: false }, vxn: c?.vxn || { disponible: false }, bono10y: c?.bono10y || { disponible: false } };
  base.sesgo = tipo === 'BALANCE' ? 'LATERAL' : tipo === 'DESCUBRIMIENTO' ? 'DESCUBRIMIENTO' : c?.sesgo === 1 ? 'SESGO_ALCISTA' : c?.sesgo === -1 ? 'SESGO_BAJISTA' : 'LATERAL';
  const rvol = base.participacion = rvolMismaFranja(e.participacion, dia, ahora);
  const tiposBorde = new Set(['VAH', 'VAL', 'LVN', 'NAKED_POC', 'PDH', 'PDL', 'ONH', 'ONL', 'IBH', 'IBL', 'VWAP_2', 'VWAP_-2', 'VWAP_3', 'VWAP_-3']);
  const mapa = e.mapa, tolerancia = cfg.borde_max_ticks, precio = e.precio;
  const niveles = (mapa?.niveles || []).filter(n => n.disponible === true && positivo(n.precio) && (!n.hasta_ms || n.hasta_ms <= ahora));
  const bordes = niveles.filter(n => tiposBorde.has(n.tipo) && finito(tolerancia) && tolerancia >= 0 && Math.abs(n.precio - precio) <= tolerancia * spec.tick && (n.tipo !== 'NAKED_POC' || (finito(cfg.naked_poc_max_pts) && Math.abs(n.precio - precio) <= cfg.naked_poc_max_pts)));
  base.mapa = { disponible: Boolean(mapa?.disponible), niveles, bordes, forma: mapa?.forma || { disponible: false } };
  const flujo = e.flujo || {}, real = flujo.disponible === true && flujo.tipo_flujo === 'REAL_CINTA_L2' && flujo.lado_agresor_disponible === true;
  const estimado = flujo.tipo_flujo === 'ESTIMADO_OHLC', apto = real ? 'APTO_CONTEXTO' : 'NO_APTO_GATILLO';
  const absorcion = real && flujo.absorcion?.disponible === true && flujo.absorcion.bloque_precios >= 2 && flujo.absorcion.esfuerzo_sin_resultado === true;
  const stack = flujo.imbalance_apilado, imbalance = real && stack?.disponible === true && finito(stack.ratio_pct) && stack.ratio_pct >= 300 && stack.niveles >= 3 && positivo(cfg.volumen_min_celda) && stack.volumen_min >= cfg.volumen_min_celda;
  base.flujo = { disponible: Boolean(flujo.disponible), tipo_flujo: real ? 'REAL_CINTA_L2' : estimado ? 'ESTIMADO_OHLC' : 'NO_DISPONIBLE',
    absorcion: { disponible: real, confirmado: absorcion, aptitud: apto }, imbalance_apilado: { disponible: real, confirmado: imbalance, aptitud: apto },
    iceberg: { disponible: real && e.aprobaciones?.fase6 === true, aptitud: real && e.aprobaciones?.fase6 ? apto : 'NO_APTO_GATILLO' }, stop_run: { disponible: real, aptitud: apto }, divergencia_cvd: { disponible: real, aptitud: apto },
    iniciativa: { disponible: real && finito(flujo.delta_pct), confirmado: real && Math.abs(flujo.delta_pct) >= 10 }, tick_nyse: flujo.tick_nyse || { disponible: false } };
  const reaccion = flujo.reaccion, reacciones = ['reclaim', 'quiebre_estructural_menor', 'retesteo_debil'];
  const reaccionOk = real && reaccion?.disponible === true && reacciones.includes(reaccion.tipo) && reaccion.vela_ruptura !== true && finito(reaccion.hora_ms) && finito(flujo.accion_hora_ms) && reaccion.hora_ms > flujo.accion_hora_ms && reaccion.hora_ms <= ahora && ['largo', 'corto'].includes(reaccion.lado);
  const lado = reaccion?.lado, contradiccion = [c, e.participacion, mapa, flujo].some(x => x?.contradiccion === true) || (tipo === 'DESBALANCE' && ((c?.sesgo === 1 && lado === 'corto') || (c?.sesgo === -1 && lado === 'largo')));
  const contextoOk = apertura.disponible && ['BALANCE', 'DESBALANCE'].includes(tipo);
  const horaOk = rvol.disponible && e.participacion?.calendario_disponible === true;
  const lugarOk = mapa?.disponible === true && positivo(precio) && bordes.length > 0 && mapa.en_medio_valor !== true;
  for (const [nombre, condiciones] of Object.entries(PLAYBOOKS)) {
    const obs = e.playbooks?.[nombre], evidencia = obs?.disponible === true ? obs : {};
    const comprobadas = { ...evidencia, balance: tipo === 'BALANCE', desbalance: tipo === 'DESBALANCE', rvol_activo: rvol.disponible && rvol.valor > 1.5, absorcion };
    const checklist = condiciones.map(id => ({ id, cumple: comprobadas[id] === true }));
    const aprobado = !icebergPlaybooks.has(nombre) || e.aprobaciones?.fase6 === true;
    const completas = checklist.every(p => p.cumple), evidenciaTemporal = finito(obs?.hasta_ms) && obs.hasta_ms <= ahora;
    base.playbooks[nombre] = { checklist, cumplidas: checklist.filter(p => p.cumple).length, total: checklist.length, disponible: real && aprobado && evidenciaTemporal,
      completo: contextoOk && horaOk && lugarOk && real && reaccionOk && aprobado && completas && evidenciaTemporal && !contradiccion,
      reaccion: reaccionOk ? reaccion.tipo : null, motivo: !aprobado ? 'Pendiente Fase 6 y umbrales aprobados' : !real ? 'NO_APTO_GATILLO' : completas ? '' : 'Faltan precondiciones' };
  }
  const candidatos = Object.entries(base.playbooks).filter(([, p]) => p.completo).map(([id]) => id);
  base.pasos = [
    { id: 'CONTEXTO', cumple: contextoOk }, { id: 'HORA_PARTICIPACION', cumple: horaOk }, { id: 'UBICACION', cumple: lugarOk },
    { id: 'FLUJO_REAL_REACCION', cumple: real && reaccionOk }, { id: 'PLAYBOOK', cumple: candidatos.length > 0 },
    { id: 'SECUNDARIOS_OFFLINE', cumple: true, opcional: true }
  ];
  base.secundarios = { habilitados: e.modo === 'laboratorio' && e.secundarios?.habilitados === true, aptos_gatillo: false };
  base.faltantes = base.pasos.filter(p => !p.cumple).map(p => p.id); if (contradiccion) base.faltantes.push('HERRAMIENTAS_CONTRADICTORIAS');
  base.clc_completo = base.faltantes.length === 0;
  return { ...base, estado: base.clc_completo ? lado === 'largo' ? 'ZONA_CONDICIONAL_LARGA' : 'ZONA_CONDICIONAL_CORTA' : 'ESPERAR', candidatos, direccion_escenario: lado === 'largo' ? 1 : lado === 'corto' ? -1 : 0, zona: bordes[0] || null, motivo: base.faltantes.join(', ') };
}
