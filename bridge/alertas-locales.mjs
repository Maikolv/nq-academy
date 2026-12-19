import fs from 'node:fs';import path from 'node:path';
const campos=['timestamp_ms','fecha_et','fecha_cst','simbolo','playbook','zona','lado_estructural','sl','entrada','tp1','tp2','be','contratos','rr_neto_tp1','latencia_ms','estado','datos_sinteticos','expira_ms','dedup_key'];
export function limpiarAlerta(p) {
  if(!p||!['NQ','MNQ','ES','MES'].includes(p.simbolo)||!['RECHAZO_BORDE','SUBASTA_FALLIDA','RUPTURA_Y_ACEPTACION','DEFENSA_LVN','TITANIC','BREAKING_ICE','DOUBLE_WHAMMY','DUMB_AND_DUMBER','STOP_HOLD'].includes(p.playbook)||!['ZONA_CONDICIONAL_LARGA','ZONA_CONDICIONAL_CORTA'].includes(p.estado))throw new Error('Alerta inválida');
  for(const k of ['timestamp_ms','zona','sl','entrada','tp1','tp2','be','contratos','rr_neto_tp1','latencia_ms','expira_ms'])if(typeof p[k]!=='number'||!Number.isFinite(p[k]))throw new Error('Campo inválido: '+k);
  if(p.contratos<1||!Number.isInteger(p.contratos)||p.rr_neto_tp1<1.5||p.latencia_ms<0||p.expira_ms<=p.timestamp_ms||typeof p.datos_sinteticos!=='boolean'||!['largo','corto'].includes(p.lado_estructural))throw new Error('Compuerta de alerta inválida');
  const key=p.simbolo+'|'+p.playbook+'|'+(Math.round(p.zona/.25)*.25).toFixed(2)+'|'+p.lado_estructural;
  if(p.dedup_key!==key||!['fecha_et','fecha_cst'].every(k=>typeof p[k]==='string'&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(p[k])))throw new Error('Identidad u hora de alerta inválida');
  return Object.fromEntries(campos.map(k=>[k,p[k]]));
}
export async function guardarAlerta(raiz, payload) {
  const limpio=limpiarAlerta(payload), destino=path.join(path.resolve(raiz),'alertas-escaner.jsonl');
  await fs.promises.appendFile(destino,JSON.stringify(limpio)+'\n','utf8');return limpio;
}
