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
export function identidadContrato(contrato){
 const m=/^(NQ|MNQ|ES|MES)([FGHJKMNQUVXZ])(\d{1,4})$/.exec(String(contrato||''));
 return m?{simbolo:m[1],contrato_vencimiento:m[0],mes_codigo:m[2],anio_codigo:m[3],...INSTRUMENTOS[m[1]]}:null;
}
export function crearArchivoContratos(){
 const datos=new Map();const clave=(contrato,dia,fuente)=>{if(!identidadContrato(contrato)||!/^\d{4}-\d{2}-\d{2}$/.test(dia)||!fuente)throw Error('Falta vencimiento, día o fuente');return JSON.stringify([contrato,dia,fuente]);};
 return {guardar(contrato,dia,fuente,niveles){datos.set(clave(contrato,dia,fuente),structuredClone(niveles));},leer(contrato,dia,fuente){const v=datos.get(clave(contrato,dia,fuente));return v?structuredClone(v):null;}};
}
export function avisoRollover({contrato_vencimiento,vencimiento_ms,ahora_ms=Date.now(),contrato_siguiente,volumen_actual,volumen_siguiente,volumen_fuente_real=false}={}){
 if(!identidadContrato(contrato_vencimiento)||![vencimiento_ms,ahora_ms].every(Number.isFinite))return {disponible:false,motivo:'Falta vencimiento verificado; no se calcula una fecha inventada'};
 const dias=(vencimiento_ms-ahora_ms)/86400000,c=identidadContrato(contrato_siguiente),actual=identidadContrato(contrato_vencimiento),medido=volumen_fuente_real===true&&c?.simbolo===actual.simbolo&&contrato_siguiente!==contrato_vencimiento&&[volumen_actual,volumen_siguiente].every(v=>Number.isFinite(v)&&v>=0);
 return {disponible:true,advertencia:dias>=0&&dias<=7?'VENTANA_ROLLOVER':dias<0?'CONTRATO_VENCIDO':null,dias_restantes:dias,migracion_observada:medido?volumen_siguiente>volumen_actual:null,motivo:medido?'Comparación de volumen observado por vencimiento':'Ventana de calendario; migración de volumen sin comprobar'};
}
export function exposicionIndices(activos,alerta,entrada={}){
 const presupuesto=entrada.config?.riesgo_max_simultaneo_indices_usd??entrada.riesgo?.riesgo_max_simultaneo_indices_usd;
 const validos=Array.isArray(activos)&&activos.every(a=>identidadContrato(a.contrato_vencimiento)?.simbolo===a.simbolo&&Number.isFinite(a.riesgo_total)&&a.riesgo_total>=0);
 if(!validos||!Number.isFinite(presupuesto)||presupuesto<=0||!Number.isFinite(alerta.riesgo_total)||alerta.riesgo_total<=0)return {permitido:false,motivo:'Falta presupuesto agregado o riesgo verificable de índices'};
 const total=activos.reduce((s,a)=>s+a.riesgo_total,0)+alerta.riesgo_total,familia=s=>['NQ','MNQ'].includes(s)?'NASDAQ':'SP500';
 return {permitido:total<=presupuesto+1e-9,riesgo_total_usd:total,presupuesto_usd:presupuesto,mismo_lado_nasdaq_sp:activos.some(a=>a.lado===alerta.lado&&familia(a.simbolo)!==familia(alerta.simbolo)),motivo:total<=presupuesto?'Riesgo de alertas dentro del presupuesto; no acredita posiciones reales':'Presupuesto agregado de índices excedido'};
}
