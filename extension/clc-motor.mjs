// Generado por scripts/build.mjs; editar solo módulos fuente.
const contratos=(()=>{
// Especificaciones; parámetros de estudio por contrato. No aplica umbrales en vivo.
const INSTRUMENTOS = Object.freeze(Object.fromEntries([
  ['NQ', 20, 'QQQ/NDX'], ['MNQ', 2, 'QQQ/NDX'], ['ES', 50, 'SPY/SPX'], ['MES', 5, 'SPY/SPX']
].map(([simbolo, valor_punto, proxy_opciones]) => [simbolo, Object.freeze({ simbolo, valor_punto, tick: .25, valor_tick: valor_punto * .25, proxy_opciones })])));
function claveContrato(tipo, simbolo) {
  if (!INSTRUMENTOS[simbolo] || !/^[a-zA-Z][\w-]{0,24}$/.test(tipo)) throw new Error('Contrato o tipo inválido');
  return `nq2.${tipo}.${simbolo}`;
}
function ajustesContrato(simbolo, ajustes = {}) {
  if (!INSTRUMENTOS[simbolo]) throw new Error('Contrato inválido');
  // Sin configuración aprobada, no se heredan distancias de otro instrumento.
  return { simbolo, rango_barra_ticks: null, naked_poc_max_pts: null, buffer_ticks: null, front_run_ticks: null, ...ajustes[simbolo], simbolo };
}
function estadoContrato(telemetria, simbolo, ahora = Date.now()) {
  if (!INSTRUMENTOS[simbolo]) return { estado: 'SIN_DATOS_CONTRATO', mensaje: 'Contrato desconocido' };
  const f = telemetria?.feed?.[simbolo];
  if (!f || !Number.isFinite(f.ultimo_tick_ms)) return { estado: 'SIN_DATOS_CONTRATO', mensaje: `sin datos de ${simbolo}`, disponible: false };
  return { estado: 'DATOS_RECIBIDOS', mensaje: `${simbolo}: datos recibidos`, disponible: true, tiempo_sin_tick_ms: Math.max(0, ahora - f.ultimo_tick_ms), latencia_ms: f.latencia_ms };
}
function identidadContrato(contrato){
 const m=/^(NQ|MNQ|ES|MES)([FGHJKMNQUVXZ])(\d{1,4})$/.exec(String(contrato||''));
 return m?{simbolo:m[1],contrato_vencimiento:m[0],mes_codigo:m[2],anio_codigo:m[3],...INSTRUMENTOS[m[1]]}:null;
}
function crearArchivoContratos(){
 const datos=new Map();const clave=(contrato,dia,fuente)=>{if(!identidadContrato(contrato)||!/^\d{4}-\d{2}-\d{2}$/.test(dia)||!fuente)throw Error('Falta vencimiento, día o fuente');return JSON.stringify([contrato,dia,fuente]);};
 return {guardar(contrato,dia,fuente,niveles){datos.set(clave(contrato,dia,fuente),structuredClone(niveles));},leer(contrato,dia,fuente){const v=datos.get(clave(contrato,dia,fuente));return v?structuredClone(v):null;}};
}
function avisoRollover({contrato_vencimiento,vencimiento_ms,ahora_ms=Date.now(),contrato_siguiente,volumen_actual,volumen_siguiente,volumen_fuente_real=false}={}){
 if(!identidadContrato(contrato_vencimiento)||![vencimiento_ms,ahora_ms].every(Number.isFinite))return {disponible:false,motivo:'Falta vencimiento verificado; no se calcula una fecha inventada'};
 const dias=(vencimiento_ms-ahora_ms)/86400000,c=identidadContrato(contrato_siguiente),actual=identidadContrato(contrato_vencimiento),medido=volumen_fuente_real===true&&c?.simbolo===actual.simbolo&&contrato_siguiente!==contrato_vencimiento&&[volumen_actual,volumen_siguiente].every(v=>Number.isFinite(v)&&v>=0);
 return {disponible:true,advertencia:dias>=0&&dias<=7?'VENTANA_ROLLOVER':dias<0?'CONTRATO_VENCIDO':null,dias_restantes:dias,migracion_observada:medido?volumen_siguiente>volumen_actual:null,motivo:medido?'Comparación de volumen observado por vencimiento':'Ventana de calendario; migración de volumen sin comprobar'};
}
function exposicionIndices(activos,alerta,entrada={}){
 const presupuesto=entrada.config?.riesgo_max_simultaneo_indices_usd??entrada.riesgo?.riesgo_max_simultaneo_indices_usd;
 const validos=Array.isArray(activos)&&activos.every(a=>identidadContrato(a.contrato_vencimiento)?.simbolo===a.simbolo&&Number.isFinite(a.riesgo_total)&&a.riesgo_total>=0);
 if(!validos||!Number.isFinite(presupuesto)||presupuesto<=0||!Number.isFinite(alerta.riesgo_total)||alerta.riesgo_total<=0)return {permitido:false,motivo:'Falta presupuesto agregado o riesgo verificable de índices'};
 const total=activos.reduce((s,a)=>s+a.riesgo_total,0)+alerta.riesgo_total,familia=s=>['NQ','MNQ'].includes(s)?'NASDAQ':'SP500';
 return {permitido:total<=presupuesto+1e-9,riesgo_total_usd:total,presupuesto_usd:presupuesto,mismo_lado_nasdaq_sp:activos.some(a=>a.lado===alerta.lado&&familia(a.simbolo)!==familia(alerta.simbolo)),motivo:total<=presupuesto?'Riesgo de alertas dentro del presupuesto; no acredita posiciones reales':'Presupuesto agregado de índices excedido'};
}

return {INSTRUMENTOS,claveContrato,ajustesContrato,estadoContrato,identidadContrato,crearArchivoContratos,avisoRollover,exposicionIndices};})();

const calendario=(()=>{
// NY define RTH/IB; México define el día del archivo. Nunca el huso del equipo.
// Fuente: https://www.cmegroup.com/trading-hours (consulta 19-dic-2026).
// Confirmado NQ (146) y MNQ (8668), 19-dic-2026, servicio público de la tabla CME:
// https://www.cmegroup.com/services/trading-hours-by-product?id=146,8668&pageNumber=1&pageSize=2&fromEventDate=2027-01-01&toEventDate=2027-12-31
// Tiempos del servicio: Chicago. Aquí se expresan en NY y se limita la sesión regular.
// CME puede actualizar el calendario: véase docs/CALENDARIO_CME_2027.md.
const ZONA_NY = 'America/New_York', ZONA_ARCHIVOS = 'America/Mexico_City';
const formatos = new Map();
function partesZona(t, zona = ZONA_ARCHIVOS) {
  if (!formatos.has(zona)) formatos.set(zona, new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  return Object.fromEntries(formatos.get(zona).formatToParts(new Date(t)).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
}
function fechaMexico(t) { const p = partesZona(t); return `${p.year}-${p.month}-${p.day}`; }
function diaAnterior(dia) { return new Date(Date.parse(dia + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10); }
function instanteNY(dia, minutos) {
  const [y, m, d] = dia.split('-').map(Number), base = Date.UTC(y, m - 1, d, Math.floor(minutos / 60), minutos % 60);
  let t = base;
  for (let i = 0; i < 3; i++) { const p = partesZona(t, ZONA_NY); t += base - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute); }
  return t;
}
const anticipado = (motivo, cierre_ny_minutos = 780) => Object.freeze({ motivo, cierre_ny_minutos });
const EXCEPCIONES_SESION = Object.freeze({
  '2026-12-24': Object.freeze({ cierre_ny_minutos: 795, motivo: 'Cierre anticipado de Navidad' }),
  '2026-12-25': Object.freeze({ sin_sesion: true, motivo: 'Navidad' }),
  '2027-01-01': Object.freeze({ sin_sesion: true, motivo: 'Año Nuevo' }),
  '2027-01-18': anticipado('Martin Luther King Jr.'),
  '2027-02-15': anticipado('Presidents Day'),
  '2027-03-26': Object.freeze({ sin_sesion: true, motivo: 'Viernes Santo' }),
  '2027-05-31': anticipado('Memorial Day'),
  '2027-06-18': anticipado('Juneteenth observado'),
  '2027-07-05': anticipado('Independencia observada'),
  '2027-09-06': anticipado('Labor Day'),
  '2027-11-25': anticipado('Thanksgiving'),
  '2027-11-26': anticipado('Día posterior a Thanksgiving', 795),
  '2027-12-23': Object.freeze({ motivo:'Víspera de Navidad observada: sesión regular confirmada' }),
  '2027-12-24': Object.freeze({ sin_sesion: true, motivo: 'Navidad observada' })
});
function sesionDia(dia) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia))) return null;
  const d = new Date(dia + 'T12:00:00Z');
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== dia) return null;
  const e = EXCEPCIONES_SESION[dia], sin_sesion = [0, 6].includes(d.getUTCDay()) || Boolean(e?.sin_sesion);
  const inicio_ms = instanteNY(dia, 570), cierre_ms = instanteNY(dia, e?.cierre_ny_minutos ?? 960);
  const minutosMx = t => { const p = partesZona(t); return +p.hour * 60 + +p.minute; };
  const pendiente_validacion = Boolean(e?.pendiente_validacion), cobertura_calendario = dia >= '2026-12-01' && dia <= '2027-12-31';
  return { dia, sin_sesion, inicio_ms, cierre_ms, revision_ms: cierre_ms + 60000, ib_fin_ms: instanteNY(dia, 630), inicio_minutos: minutosMx(inicio_ms), cierre_minutos: minutosMx(cierre_ms),
    motivo: e?.motivo || (sin_sesion ? 'Fin de semana' : 'Sesión regular'), anticipada: Boolean(e?.cierre_ny_minutos), pendiente_validacion, cobertura_calendario,
    calendario_validado: cobertura_calendario && !pendiente_validacion, advertencia: pendiente_validacion ? 'pendiente de validar contra calendario oficial CME' : cobertura_calendario ? '' : 'Fuera de cobertura del calendario CME' };
}

return {ZONA_NY,ZONA_ARCHIVOS,partesZona,fechaMexico,diaAnterior,instanteNY,EXCEPCIONES_SESION,sesionDia};})();

const clc=(()=>{const {INSTRUMENTOS,ajustesContrato}=contratos;const {sesionDia,fechaMexico,partesZona,ZONA_NY}=calendario;
// Núcleo puro. Fuentes: docs/notebooklm/unidad-{1,2,3,4}-*.md y contrato del usuario.
const finito = x => typeof x === 'number' && Number.isFinite(x);
const positivo = x => finito(x) && x > 0;
const PLAYBOOKS = Object.freeze({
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
function rvolMismaFranja(participacion, dia, ahora) {
  const a = participacion?.actual;
  if (!participacion?.disponible || !a || !/^\d{2}:\d{2}$/.test(a.franja_ny) || !positivo(a.duracion_seg) || !finito(a.volumen) || a.volumen < 0 || !finito(a.hasta_ms) || a.hasta_ms > ahora) return { disponible: false, valor: null };
  const muestras = (participacion.historico || []).filter(h => h.dia < dia && h.franja_ny === a.franja_ny && h.duracion_seg === a.duracion_seg && positivo(h.volumen) && finito(h.hasta_ms) && h.hasta_ms < ahora);
  if (!muestras.length) return { disponible: false, valor: null };
  const valor = a.volumen / (muestras.reduce((s, h) => s + h.volumen, 0) / muestras.length);
  return { disponible: true, valor, muestras: muestras.length, actividad: valor > 1.5 ? 'ACTIVA' : valor < .7 ? 'BAJA' : 'NORMAL', franja_ny: a.franja_ny };
}
function aperturaRespectoValor(c) {
  if (!c?.disponible || !['apertura', 'val_previo', 'vah_previo', 'pdl', 'pdh'].every(k => positivo(c[k])) || !(c.pdl <= c.val_previo && c.val_previo <= c.vah_previo && c.vah_previo <= c.pdh)) return { disponible: false, valor: null };
  return { disponible: true, valor: c.apertura < c.pdl || c.apertura > c.pdh ? 'FUERA_RANGO' : c.apertura >= c.val_previo && c.apertura <= c.vah_previo ? 'DENTRO_VA' : 'FUERA_VA' };
}
function evaluarCLC(e = {}) {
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

return {PLAYBOOKS,rvolMismaFranja,aperturaRespectoValor,evaluarCLC};})();

const riesgo=(()=>{const {INSTRUMENTOS}=contratos;
// Cálculo determinista de hipótesis del usuario. Nunca opera ni recomienda entradas.
const PERFILES=Object.freeze({
  Usuario:{nombre:'Mi riesgo · DLL 200 editable',objetivo:0,consistencia:null,dll_activo:true,dll_limite:200,limites:{MNQ:3,NQ:3,MES:3,ES:3}},
  Tradeify25k:{nombre:'Tradeify 25k · plantilla editable',objetivo:1500,consistencia:.4,dll_activo:true,dll_limite:200,eod_drawdown:1000,limites:{MNQ:3,NQ:3,MES:3,ES:3}},
  LucidFlex25K:{nombre:'LucidFlex 25K · plantilla editable',objetivo:1500,consistencia:null,dll_activo:true,dll_limite:200,eod_drawdown:1000,limites:{MNQ:3,NQ:3,MES:3,ES:3}}
});
for(const i of Object.values(INSTRUMENTOS))Object.freeze(i);
for(const p of Object.values(PERFILES)){Object.freeze(p.limites);Object.freeze(p);}
const numero=x=>typeof x==='number'&&Number.isFinite(x),noNeg=(x,n)=>{if(!numero(x)||x<0)throw new Error(n+' debe ser un número >=0.');return x;};
const tickValido=(p,t)=>Math.abs(p/t-Math.round(p/t))<1e-7;
const MODOS_BE=Object.freeze(['SIN_BE','1R_NETO','TP1_TOCA','QUIEBRE_ESTRUCTURAL_VELA_CERRADA']);
const AVISO_ANTI_LAG='Anti-lag: el BE calculado no acredita ejecución ni protección; requiere feed sano. Antecedente de BE fallido: $505.64.';
function calcularBE(e) {
  const s=INSTRUMENTOS[e.simbolo],dir=e.direccion==='largo'?1:e.direccion==='corto'?-1:0;
  if(!s||!dir||!numero(e.entrada)||e.entrada<=0)throw new Error('BE: contrato, dirección o entrada inválidos');
  const modo=e.be_modo==='QUIEBRE_ESTRUCTURAL'?'QUIEBRE_ESTRUCTURAL_VELA_CERRADA':e.be_modo||'SIN_BE';if(!MODOS_BE.includes(modo))throw new Error('Modo BE inválido');
  const costo=noNeg(e.comision_rt??0,'Comisión RT')+noNeg(e.slippage_usd??0,'Slippage USD');
  const pts_be=Math.ceil((costo/s.valor_punto)/s.tick-1e-9)*s.tick, be_neto=e.entrada+dir*pts_be;
  const evidencia=e.evento_hora_ms!=null&&numero(e.evento_hora_ms)&&numero(e.ahora_ms)&&e.evento_hora_ms<=e.ahora_ms;
  const unoR=numero(e.precio_actual)&&numero(e.riesgo_por_contrato)&&e.riesgo_por_contrato>0&&dir*(e.precio_actual-e.entrada)*s.valor_punto-costo>=e.riesgo_por_contrato;
  const activado=e.feed_sano===true&&evidencia&&(modo==='1R_NETO'?unoR:modo==='TP1_TOCA'?e.tp1_tocado===true:modo==='QUIEBRE_ESTRUCTURAL_VELA_CERRADA'?e.quiebre_estructural===true&&e.vela_cerrada===true:false);
  return {modo,pts_be,be_neto,activado,solo_lectura:true,advertencia:AVISO_ANTI_LAG};
}
function progresoDiario(operaciones=[],sesiones=[]) {
  const unicas=[...new Map(operaciones.filter(o=>o&&o.id!=null&&o.cerrada===true).map(o=>[String(o.id),o])).values()],por_setup={};
  for(const o of unicas)if(o.setup)por_setup[o.setup]=(por_setup[o.setup]||0)+1;
  const etiquetadas=unicas.filter(o=>typeof o.en_plan==='boolean'),n_plan=etiquetadas.filter(o=>o.en_plan).length;
  const repMapa=new Map();for(const s of sesiones)if(s?.id!=null&&String(s.id).trim()&&s.modo==='repeticion'&&s.completa===true){const anterior=repMapa.get(String(s.id));if(!anterior||(s.t??0)>=(anterior.t??0))repMapa.set(String(s.id),s);}
  const rep=[...repMapa.values()],repEtiquetadas=rep.filter(s=>typeof s.en_plan==='boolean'),repPlan=repEtiquetadas.filter(s=>s.en_plan).length;
  return {operaciones:unicas.length,meta20:unicas.length>=20,meta30:unicas.length>=30,por_setup,setup20:Object.keys(por_setup).filter(k=>por_setup[k]>=20),sesiones_repeticion:rep.length,dentro_plan_pct:etiquetadas.length?100*n_plan/etiquetadas.length:null,meta_plan90:etiquetadas.length>0&&n_plan/etiquetadas.length>=.9,repeticiones_dentro_plan_pct:repEtiquetadas.length?100*repPlan/repEtiquetadas.length:null,meta_repeticion90:repEtiquetadas.length>0&&repPlan/repEtiquetadas.length>=.9};
}
function calcularRiesgo(e={}) {
  let c=e.confluencia;
  if(e.clc){
    const q=e.clc,d=e.diario;
    if(!q.clc_completo||!['ZONA_CONDICIONAL_LARGA','ZONA_CONDICIONAL_CORTA'].includes(q.estado))return {estado:q.estado||'ESPERAR',contratos:0,bloqueado:true,motivo:q.motivo||'CLC incompleto'};
    const f=e.telemetria?.feed?.[e.simbolo],t=e.ahora_ms;
    if(![t,q.ahora_ms,f?.ultimo_tick_ms,f?.latencia_ms].every(numero)||t<q.ahora_ms||t-q.ahora_ms>5000||t<f.ultimo_tick_ms||t-f.ultimo_tick_ms>5000||f.latencia_ms<0||f.latencia_ms>5000||e.telemetria.corte_activo)return {estado:'BLOQUEADO_POR_FEED',contratos:0,bloqueado:true,motivo:'Anti-lag: /estado ausente, viejo o con corte',advertencia:AVISO_ANTI_LAG};
    if(d?.disponible!==true||!['entradas_hoy','perdidas_hoy'].every(k=>Number.isInteger(d[k])&&d[k]>=0))return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:'Falta diario de hoy'};
    c={estado:'ESCENARIO_CONFLUENTE',direccion_escenario:q.direccion_escenario,solo_simulacion:q.solo_simulacion};
  }
  if(!c||c.estado!=='ESCENARIO_CONFLUENTE'||c.veto)return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:c?.veto||'Confluencia insuficiente o no evaluada.',solo_simulacion:Boolean(c?.solo_simulacion)};
  const s=INSTRUMENTOS[e.simbolo];if(!s)throw new Error('Símbolo inválido.');
  if(!PERFILES[e.perfil||'Tradeify25k'])throw new Error('Perfil desconocido.');
  const personal=e.dll_diaria!==undefined||e.perfil_config?.dll_diaria!==undefined;
  const perfil={...PERFILES[e.perfil||'Tradeify25k'],...e.perfil_config,dll_activo:true,dll_limite:e.dll_diaria??e.perfil_config?.dll_diaria??200},dir=e.direccion==='largo'?1:e.direccion==='corto'?-1:0;
  const diario=e.diario||{},maxEntradas=e.max_entradas??3,maxPerdidas=e.max_perdidas??3;
  const pnl=e.pnl_diario_cerrado??e.pnl_diario??diario.pnl_diario??0;if(!numero(pnl))throw new Error('PnL diario inválido.');
  const dll_diaria=noNeg(perfil.dll_limite,'DLL diaria'),dll_restante=Math.max(0,dll_diaria+Math.min(0,pnl));
  if(!Number.isInteger(maxEntradas)||maxEntradas<1||!Number.isInteger(maxPerdidas)||maxPerdidas<1)throw new Error('Límites diarios inválidos');
  if((diario.entradas_hoy??0)>=maxEntradas||(diario.perdidas_hoy??0)>=maxPerdidas||diario.dll_tocado||dll_restante<=0)return {estado:'BLOQUEADO_POR_REGLA_DIARIA',contratos:0,bloqueado:true,dll_diaria,dll_restante,motivo:'Límite diario alcanzado'};
  const presupuesto=e.riesgo_por_op_configurado??e.riesgo_configurado;
  if(!numero(presupuesto))return {estado:'ESPERAR',contratos:0,bloqueado:true,dll_diaria,dll_restante,motivo:'Selecciona riesgo por operación: 65, 100 o 200 USD; no se asume un presupuesto'};
  if(!dir)throw new Error('Dirección de hipótesis inválida.');
  if(c.direccion_escenario!=null&&c.direccion_escenario!==dir)return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:'Hipótesis contraria al escenario evaluado.'};
  for(const k of ['entrada','sl_base','tp1','tp2'])if(!numero(e[k])||e[k]<=0)throw new Error('Precio inválido: '+k);
  for(const k of ['entrada','tp1','tp2'])if(!tickValido(e[k],s.tick))throw new Error(k+' debe coincidir con el tick 0.25.');
  const comision=noNeg(e.comision_rt??0,'Comisión RT'),desliz=noNeg(e.slippage_ticks??0,'Slippage')*s.valor_tick;
  const gammaNeg=e.regimen_gamma==='NEGATIVA',factor_regimen=(gammaNeg||e.noticia_macro_fuerte===true)?0.5:1;
  const buffer=(e.buffer_modo==='atr'?noNeg(e.atr,'ATR')*noNeg(e.mult_atr??1,'Multiplicador ATR'):e.buffer_modo==='ticks'||!e.buffer_modo?noNeg(e.buffer_ticks??0,'Buffer ticks')*s.tick:NaN)*(gammaNeg?2:1);
  if(!numero(buffer))throw new Error('Modo de buffer inválido.');
  const bruto=e.sl_base-dir*buffer,sl=(dir>0?Math.floor(bruto/s.tick+1e-9):Math.ceil(bruto/s.tick-1e-9))*s.tick;
  const fr=noNeg(e.front_run_ticks??0,'Front-run ticks');if(!Number.isInteger(fr))throw new Error('Front-run ticks debe ser entero');
  const tp1=e.tp1-dir*fr*s.tick,tp2=e.tp2-dir*fr*s.tick;
  if(dir*(e.entrada-e.sl_base)<=0||dir*(e.entrada-sl)<=0||dir*(tp1-e.entrada)<=0||dir*(tp2-tp1)<0||sl<=0)throw new Error('Geometría inválida: SL < Entrada < TP1 <= TP2 para largo, inversa para corto.');
  const sl_pts=Math.abs(e.entrada-sl),riesgo_por_contrato=sl_pts*s.valor_punto+comision+desliz;
  const dll_seguro=Math.max(0,dll_restante-noNeg(e.reserva_dll_usd??0,'Reserva DLL'));
  const eod_seguro=personal&&e.eod_buffer_usd==null?Infinity:Math.max(0,noNeg(e.eod_buffer_usd,'Buffer EOD real')-noNeg(e.reserva_eod_usd??0,'Reserva EOD'));
  const indices=e.riesgo_restante_indices!==undefined?noNeg(e.riesgo_restante_indices,'Riesgo restante índices'):Math.max(0,noNeg(e.riesgo_max_simultaneo_indices_usd??dll_diaria,'Límite índices')-noNeg(e.riesgo_indices_activo_usd??0,'Riesgo activo índices'));
  // Política personal: mínimo exacto de los tres presupuestos; EOD/regímenes quedan en el analizador histórico.
  const riesgo_op_max=Math.min(noNeg(presupuesto,'Riesgo configurado'),dll_restante,indices);
  const maximo=personal?riesgo_op_max*factor_regimen:Math.min(noNeg(presupuesto,'Riesgo configurado')*factor_regimen,dll_seguro,eod_seguro,indices);
  const limite=e.limite_contratos??perfil.limites?.[e.simbolo];if(!Number.isInteger(limite)||limite<0)throw new Error('Límite de contratos inválido.');
  let contratos=Math.min(3,limite,Math.max(0,Math.floor(maximo/riesgo_por_contrato+1e-12)));
  const rr_neto_tp1=(dir*(tp1-e.entrada)*s.valor_punto-comision-desliz)/riesgo_por_contrato,rr_bloqueado=rr_neto_tp1<1.5-1e-12;
  if(rr_bloqueado)contratos=0;
  if(perfil.consistencia!=null&&(!numero(perfil.consistencia)||perfil.consistencia<0||perfil.consistencia>1))throw new Error('Consistencia debe estar entre 0 y 1.');
  const tope=e.tope_diario_consistencia??(perfil.consistencia!=null?noNeg(perfil.objetivo,'Objetivo')*noNeg(perfil.consistencia,'Consistencia'):null);
  const margen=tope==null?null:Math.max(0,noNeg(tope,'Tope de consistencia')-Math.max(0,pnl));
  const pts_max=contratos>0&&margen!=null?Math.floor(((margen/contratos)+comision)/s.valor_punto/s.tick+1e-9)*s.tick:null;
  const tp_max_diario=pts_max==null?null:e.entrada+dir*pts_max;
  const costos=(comision+desliz)*contratos;
  const objetivo=precio=>{const puntos=dir*(precio-e.entrada),bruto=puntos*s.valor_punto*contratos,neto=bruto-costos;return {precio,puntos,ticks:puntos/s.tick,usd_brutos:bruto,costos_totales:costos,usd_netos:neto,rr_neto:contratos?neto/(riesgo_por_contrato*contratos):null,rebasa_consistencia:tp_max_diario!=null&&dir*(precio-tp_max_diario)>1e-9};};
  const be=calcularBE({...e,slippage_usd:desliz,riesgo_por_contrato,feed_sano:e.clc?true:e.feed_sano===true});
  const tabla_contratos=[1,2,3].map(n=>({contratos:n,sl_max_pts:Math.max(0,Math.floor((maximo/n-comision-desliz)/s.valor_punto/s.tick+1e-9)*s.tick),riesgo_usd_neto:n*riesgo_por_contrato,pct_dll:dll_diaria>0?100*n*riesgo_por_contrato/dll_diaria:null,cabe:n<=limite&&n*riesgo_por_contrato<=maximo+1e-9}));
  const micro=e.simbolo==='NQ'?'MNQ':e.simbolo==='ES'?'MES':null,mc=micro&&e.costos_micro?.[micro];
  let micro_equivalente=micro&&contratos===0?{simbolo:micro,disponible:false,solo_matematica:true,motivo:'Declara comisión RT y slippage del micro; no se heredan los del grande'}:null;
  if(micro_equivalente&&mc&&numero(mc.comision_rt)&&mc.comision_rt>=0&&numero(mc.slippage_ticks)&&mc.slippage_ticks>=0){const rpc=sl_pts*INSTRUMENTOS[micro].valor_punto+mc.comision_rt+mc.slippage_ticks*INSTRUMENTOS[micro].valor_tick,n=Math.min(3,Math.max(0,Math.floor(maximo/rpc+1e-12)));micro_equivalente={simbolo:micro,disponible:true,solo_matematica:true,contratos:n,sl_pts,riesgo_por_contrato:rpc,riesgo_usd_neto:n*rpc};}
  return {estado:rr_bloqueado?'NO_OPERABLE_RR_MENOR_1_5':contratos?'ESCENARIO_CALCULADO':'NO_OPERABLE_CON_ESTE_SL',bloqueado:rr_bloqueado,solo_simulacion:Boolean(c.solo_simulacion),simbolo:e.simbolo,direccion:e.direccion,entrada:e.entrada,sl_base:e.sl_base,sl_efectivo:sl,buffer_pts:buffer,sl_pts,sl_ticks:sl_pts/s.tick,valor_punto:s.valor_punto,valor_tick:s.valor_tick,comision_rt:comision,slippage_usd:desliz,riesgo_por_contrato,dll_activo:true,dll_diaria,dll_restante,riesgo_restante_indices:indices,riesgo_op_max,tabla_contratos,micro_equivalente,pct_dll:dll_diaria>0?100*contratos*riesgo_por_contrato/dll_diaria:null,eod_buffer_seguro:numero(eod_seguro)?eod_seguro:null,riesgo_max_efectivo:maximo,factor_regimen,contratos,riesgo_total:contratos*riesgo_por_contrato,tp1:objetivo(tp1),tp2:objetivo(tp2),rr_neto_tp1,be,salida_anticipada_flujo:e.muro_roto===true||e.iceberg_sosten_roto===true,advertencia:AVISO_ANTI_LAG,tope_diario_consistencia:tope,margen_consistencia:margen,tp_max_diario,nota_tp_max:'Tope conservador tras comisión RT; el slippage reduce el neto estimado. No se añade dos veces.',perfil:perfil.nombre,promediar_en_perdida_habilitado:false};
}

return {PERFILES,MODOS_BE,AVISO_ANTI_LAG,calcularBE,progresoDiario,calcularRiesgo};})();

const alertas=(()=>{const {INSTRUMENTOS}=contratos;const {partesZona,sesionDia,fechaMexico,ZONA_NY}=calendario;
// Despachador puro con canales inyectados. No usa red, cuentas ni órdenes.
const finito = x => typeof x === 'number' && Number.isFinite(x);
function dedupKey(simbolo, playbook, nivel, lado) {
  const s = INSTRUMENTOS[simbolo]; if (!s || !finito(nivel)) throw new Error('Nivel o contrato inválido');
  return `${simbolo}|${playbook}|${(Math.round(nivel / s.tick) * s.tick).toFixed(2)}|${lado}`;
}
const configValida = c => ['cooldown_seg', 'ttl_seg', 'distancia_max_ticks'].every(k => finito(c[k]) && c[k] >= (k === 'cooldown_seg' ? 0 : 1));
function evaluarAlerta(e, ahora, config = {}) {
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
function crearDespachador({ ahora = Date.now, registrar, visual = () => {}, sonido = () => {}, sistema = () => {}, config = {} }) {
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

return {dedupKey,evaluarAlerta,crearDespachador};})();
export const {INSTRUMENTOS,claveContrato,ajustesContrato,estadoContrato,identidadContrato,crearArchivoContratos,avisoRollover,exposicionIndices}=contratos;
export const {ZONA_NY,ZONA_ARCHIVOS,partesZona,fechaMexico,diaAnterior,instanteNY,EXCEPCIONES_SESION,sesionDia}=calendario;
export const {PLAYBOOKS,rvolMismaFranja,aperturaRespectoValor,evaluarCLC}=clc;
export const {PERFILES,MODOS_BE,AVISO_ANTI_LAG,calcularBE,progresoDiario,calcularRiesgo}=riesgo;
export const {dedupKey,evaluarAlerta,crearDespachador}=alertas;
