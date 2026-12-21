import fs from 'node:fs';import path from 'node:path';
const campos=['timestamp_ms','fecha_et','fecha_cst','simbolo','playbook','zona','lado_estructural','sl','entrada','tp1','tp2','be','contratos','rr_neto_tp1','latencia_ms','estado','datos_sinteticos','expira_ms','dedup_key'];
function limpiarCanonica(p){
 const texto=(v,max=128)=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\r\n\u0000]/.test(v),numero=v=>typeof v==='number'&&Number.isFinite(v);
 const estados=['ALERTA','PREPARAR','ALERTA: LARGO','ALERTA: CORTO','PREPARAR: LARGO','PREPARAR: CORTO','ALERTA_INVALIDADA','ESPERAR'];
 const lado=['LONG','LARGO'].includes(p.lado)?'LONG':['SHORT','CORTO'].includes(p.lado)?'SHORT':null,anterior=lado==='LONG'?'LARGO':'CORTO';
 const m=/^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(p.contrato_vencimiento||'');
 if(!m||m[1]!==p.simbolo||!estados.includes(p.estado)||!['arriba','abajo'].includes(p.objetivo)||lado!==(p.objetivo==='arriba'?'LONG':'SHORT')||!['A+','A','B'].includes(p.grado)||!['QUANTOWER_LOCAL','RITHMIC_TEST'].includes(p.fuente))throw Error('Identidad canónica inválida');
 if(!texto(p.lista,80)||!texto(p.id_alerta,512)||!texto(p.motivo,1024)||typeof p.datos_sinteticos!=='boolean'||p.solo_lectura!==true)throw Error('Auditoría canónica inválida');
 for(const k of ['timestamp_ms','nivel','sl','tp1','tp2','be_neto','contratos','rr_neto_tp1','latencia_ms','expira_ms'])if(!numero(p[k]))throw Error('Campo canónico inválido: '+k);
 const dir=lado==='LONG'?1:-1,base=`${p.contrato_vencimiento}|${encodeURIComponent(p.lista)}|${(Math.round(p.nivel/.25)*.25).toFixed(2)}|`,key=p.dedup_key;
 if(![base+lado,base+anterior].includes(key)||!p.id_alerta.startsWith(key+'|')||!Number.isInteger(p.contratos)||p.contratos<1||p.contratos>3||p.rr_neto_tp1<1.5||p.latencia_ms<0||p.timestamp_ms<=0||p.expira_ms<=0||p.estado!=='ALERTA_INVALIDADA'&&p.expira_ms<=p.timestamp_ms||dir*(p.nivel-p.sl)<=0||dir*(p.tp1-p.nivel)<=0||dir*(p.tp2-p.tp1)<0||['nivel','sl','tp1','tp2','be_neto'].some(k=>p[k]<=0||Math.abs(p[k]*4-Math.round(p[k]*4))>1e-7))throw Error('Compuerta canónica inválida');
 if(p.estado==='ESPERAR'&&p.salida_anticipada_flujo!==true||/^(ALERTA|PREPARAR):/.test(p.estado)&&!p.estado.endsWith(anterior))throw Error('Transición canónica inválida');
 for(const k of ['reglas_ok','reglas_faltantes','reglas_sin_dato'])if(!Array.isArray(p[k])||p[k].length>64||p[k].some(x=>!texto(x)))throw Error('Reglas de auditoría inválidas');
 const permitidos=['timestamp_ms','simbolo','contrato_vencimiento','lista','objetivo','lado','nivel','sl','tp1','tp2','be_neto','be_modo','contratos','grado','rr_neto_tp1','latencia_ms','estado','motivo','datos_sinteticos','solo_lectura','expira_ms','dedup_key','id_alerta','fuente','reglas_ok','reglas_faltantes','reglas_sin_dato','salida_anticipada_flujo','invalidacion_motivo'];
 const extras='entrada entrada_exacta zona_min zona_max sl_base sl_efectivo buffer_pts factor_regimen rr_neto_tp2 tp_max_diario riesgo_usd_neto riesgo_por_contrato pct_dll dll_diaria dll_restante riesgo_op_max'.split(' ');
 for(const k of extras)if(p[k]!=null&&!numero(p[k]))throw Error('Campo canónico inválido: '+k);
 if(p.entrada!=null&&p.entrada!==p.nivel||p.entrada_exacta!=null&&p.entrada_exacta!==p.nivel||p.sl_efectivo!=null&&p.sl_efectivo!==p.sl)throw Error('Niveles de auditoría incoherentes');
 return {...Object.fromEntries([...permitidos,...extras].filter(k=>p[k]!=null).map(k=>[k,p[k]])),lado,estado:p.estado.split(':')[0],entrada:p.nivel,entrada_exacta:p.nivel,sl_efectivo:p.sl};
}
export function limpiarAlerta(p) {
  if(p&&Object.hasOwn(p,'contrato_vencimiento'))return limpiarCanonica(p);
  if(!p||!['NQ','MNQ','ES','MES'].includes(p.simbolo)||!['RECHAZO_BORDE','SUBASTA_FALLIDA','RUPTURA_Y_ACEPTACION','DEFENSA_LVN','TITANIC','BREAKING_ICE','DOUBLE_WHAMMY','DUMB_AND_DUMBER','STOP_HOLD'].includes(p.playbook)||!['ZONA_CONDICIONAL_LARGA','ZONA_CONDICIONAL_CORTA'].includes(p.estado))throw new Error('Alerta inválida');
  for(const k of ['timestamp_ms','zona','sl','entrada','tp1','tp2','be','contratos','rr_neto_tp1','latencia_ms','expira_ms'])if(typeof p[k]!=='number'||!Number.isFinite(p[k]))throw new Error('Campo inválido: '+k);
  if(p.contratos<1||!Number.isInteger(p.contratos)||p.rr_neto_tp1<1.5||p.latencia_ms<0||p.expira_ms<=p.timestamp_ms||typeof p.datos_sinteticos!=='boolean'||!['largo','corto'].includes(p.lado_estructural))throw new Error('Compuerta de alerta inválida');
  const key=p.simbolo+'|'+p.playbook+'|'+(Math.round(p.zona/.25)*.25).toFixed(2)+'|'+p.lado_estructural;
  if(p.dedup_key!==key||!['fecha_et','fecha_cst'].every(k=>typeof p[k]==='string'&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(p[k])))throw new Error('Identidad u hora de alerta inválida');
  return {...Object.fromEntries(campos.map(k=>[k,p[k]])),lado:null};
}
export async function guardarAlerta(raiz, payload) {
  const limpio=limpiarAlerta(payload), destino=path.join(path.resolve(raiz),'alertas-escaner.jsonl');
  await fs.promises.appendFile(destino,JSON.stringify(limpio)+'\n','utf8');return limpio;
}
