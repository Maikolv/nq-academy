// Generado por scripts/build.mjs; editar solo scripts/registro-alertas.mjs.
// Únicamente auditoría de las listas, a loopback. Nunca envía snapshots ni perfiles.
const campos='timestamp_ms simbolo contrato_vencimiento lista objetivo lado nivel sl tp1 tp2 be_neto be_modo contratos grado rr_neto_tp1 latencia_ms estado motivo datos_sinteticos solo_lectura expira_ms dedup_key id_alerta fuente reglas_ok reglas_faltantes reglas_sin_dato salida_anticipada_flujo invalidacion_motivo entrada entrada_exacta zona_min zona_max sl_base sl_efectivo buffer_pts factor_regimen rr_neto_tp2 tp_max_diario riesgo_usd_neto riesgo_por_contrato pct_dll dll_diaria dll_restante riesgo_op_max'.split(' ');
export function crearRegistroAlertas({url='http://127.0.0.1:8765/alertas',enviar=(...a)=>fetch(...a)}={}){
 const u=new URL(url);if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.username||u.password||u.pathname!=='/alertas'||u.search||u.hash)throw Error('La auditoría exige loopback /alertas');
 return async p=>{
  if(p?.datos_sinteticos!==false||!['QUANTOWER_LOCAL','RITHMIC_TEST'].includes(p.fuente))throw Error('Repeticiones/pruebas no se registran como mercado real');
  const limpio=Object.fromEntries(campos.filter(k=>p[k]!=null).map(k=>[k,p[k]]));
  const r=await enviar(u.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(limpio),signal:AbortSignal.timeout(3000)});
  if(!r.ok||(await r.json()).registrada!==true)throw Error('El puente no confirmó la auditoría de la alerta');return limpio;
 };
}
