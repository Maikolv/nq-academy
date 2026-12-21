// Auditoría retrospectiva local. Solo cruza declaraciones del diario con ticks grabados.
import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline';
import {salidaExterna} from './laboratorio.mjs';import {sesionDia,fechaMexico} from './calendario.mjs';import {revisarContratos,contratosRequeridos} from './revisar-dia.mjs';import {limpiarSnapshot} from './diario-local.mjs';
const finito=Number.isFinite,identidad=/^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/;
const normalizarLado=v=>['LONG','LARGO'].includes(v)?'LONG':['SHORT','CORTO'].includes(v)?'SHORT':null;
function resumen(filas){
 const n=filas.length,ganancias=filas.reduce((s,o)=>s+Math.max(0,o.pnl_neto_usd),0),perdidas=filas.reduce((s,o)=>s-Math.min(0,o.pnl_neto_usd),0),neto=ganancias-perdidas;
 return {operaciones:n,win_rate:n?filas.filter(o=>o.pnl_neto_usd>0).length/n:null,expectancy_neta_usd:n?neto/n:null,profit_factor:perdidas?ganancias/perdidas:null,neto_usd:neto,sin_perdidas:perdidas===0};
}
export function crearAuditoria(alertas,operaciones){
 const señales=new Map(),ciclos=new Map();let rechazadas=0;
 for(const a of alertas){
  if(a?.datos_sinteticos!==false||!identidad.test(a.contrato_vencimiento||'')||typeof a.id_alerta!=='string'||!finito(a.timestamp_ms))continue;
  if(a.estado==='ALERTA_INVALIDADA'){ciclos.set(a.id_alerta,Math.min(ciclos.get(a.id_alerta)??Infinity,a.timestamp_ms));continue;}
  if(!['ALERTA','ALERTA: LARGO','ALERTA: CORTO'].includes(a.estado))continue;
  if(!a.contrato_vencimiento.startsWith(a.simbolo)||!['arriba','abajo'].includes(a.objetivo)){rechazadas++;continue;}
  if(!señales.has(a.id_alerta))señales.set(a.id_alerta,a);
 }
 const filas=[],pendientes=[];
 for(const o of new Map((operaciones||[]).filter(o=>o?.id!=null).map(o=>[String(o.id),o])).values()){
  if(o.cerrada!==true||!finito(o.pnl_neto_usd))continue;const a=señales.get(o.id_alerta);
  if(!a||o.simbolo!==a.simbolo||o.contrato_vencimiento!==a.contrato_vencimiento){pendientes.push({id:o.id,motivo:!a?'SIN_ALERTA_VINCULADA':'SIN_CONTRATO_COINCIDENTE'});continue;}
  const lado=normalizarLado(o.lado);const periodo=finito(o.entry_time_ms)&&finito(o.exit_time_ms)&&o.exit_time_ms>=o.entry_time_ms&&finito(o.entrada)&&o.entrada>0&&lado!==null;
  filas.push({...o,lado,lista:a.lista,grado:a.grado,be_modo:o.be_modo||'SIN_DATO',periodo_valido:periodo,mae_pts:null,mfe_pts:null,ticks:0,primero:null,ultimo:null,hueco_max_ms:0,alerta_invalidada_antes:finito(o.entry_time_ms)&&ciclos.get(a.id_alerta)<=o.entry_time_ms,lado_no_coincide:periodo&&normalizarLado(a.lado)!==null&&lado!==normalizarLado(a.lado)});
 }
 const porContrato=new Map();for(const o of filas){const a=porContrato.get(o.contrato_vencimiento)||[];a.push(o);porContrato.set(o.contrato_vencimiento,a);}
 return {evento(e){
  const t=e?.time??e?.recv,c=e?.contract||e?.contrato_vencimiento;if(e?.type!=='trade'||e.sinHora===true||!finito(t)||!finito(e.price)||e.price<=0)return;
  for(const o of porContrato.get(c)||[]){if(!o.periodo_valido||e.symbol!==o.simbolo||t<o.entry_time_ms||t>o.exit_time_ms)continue;const fav=(o.lado==='LONG'?1:-1)*(e.price-o.entrada);o.mfe_pts=Math.max(o.mfe_pts??0,fav,0);o.mae_pts=Math.max(o.mae_pts??0,-fav,0);if(o.ultimo!=null)o.hueco_max_ms=Math.max(o.hueco_max_ms,t-o.ultimo);o.primero=Math.min(o.primero??t,t);o.ultimo=Math.max(o.ultimo??t,t);o.ticks++;}
 },resultado(){
  const filasFinales=filas.map(o=>({...o,mae_mfe_estado:!o.periodo_valido?'SIN_HORARIOS_O_FILL_DECLARADOS':!o.ticks?'SIN_TICKS_DEL_VENCIMIENTO':o.primero-o.entry_time_ms>60000||o.exit_time_ms-o.ultimo>60000||o.hueco_max_ms>60000?'PARCIAL':'MEDIDO_EN_GRABACION'}));
  const grupos=k=>Object.fromEntries([...new Set(filasFinales.map(o=>o[k]))].map(g=>[g,resumen(filasFinales.filter(o=>o[k]===g))]));
  return {resumen:resumen(filasFinales),por_vencimiento:grupos('contrato_vencimiento'),por_be:grupos('be_modo'),por_lado:Object.fromEntries(['LONG','SHORT',null].map(lado=>[lado??'SIN_DIRECCION',resumen(filasFinales.filter(o=>o.lado===lado))])),filas:filasFinales,pendientes,alertas_sin_operacion:[...señales.keys()].filter(id=>!filasFinales.some(o=>o.id_alerta===id)).length,lineas_rechazadas:rechazadas,nota:'Resultados declarados por el usuario; MAE/MFE usa solo ticks dentro de su período declarado. No acredita fills ni modifica BE.'};
 }};
}
async function* lineas(archivo){for await(const l of readline.createInterface({input:fs.createReadStream(archivo)})){try{yield JSON.parse(l);}catch{/* línea truncada no es evidencia */}}}
export async function planAuditoria({archivos,diario,alertas,salida,ahora=Date.now()}){
 if(!Array.isArray(archivos)||archivos.length!==3)throw Error('Auditoría requiere tres grabaciones completas distintas');
 for(const f of [...archivos,diario,alertas,salida])if(!f||!salidaExterna(path.resolve(f)))throw Error('Grabaciones, diario, alertas e informe deben quedar fuera del repositorio');
 const dias=archivos.map(f=>/\d{4}-\d{2}-\d{2}/.exec(path.basename(f))?.[0]);if(new Set(dias).size!==3||dias.some(d=>!d))throw Error('Tres días distintos requeridos');
 for(let i=0;i<archivos.length;i++){const s=sesionDia(dias[i]);if(s.sin_sesion||s.anticipada||!s.calendario_validado||s.revision_ms>ahora)throw Error('Día regular cerrado y calendario verificado requeridos');if(!(await revisarContratos(archivos[i],contratosRequeridos(archivos[i],['NQ','MNQ','ES','MES']))).completa)throw Error('Algún contrato no tiene el día completo');}
 const snapshot=limpiarSnapshot(JSON.parse(fs.readFileSync(diario,'utf8')));if(snapshot.operaciones.filter(o=>o.cerrada&&finito(o.pnl_neto_usd)).length<30)throw Error('Faltan 30 operaciones cerradas únicas con neto conocido');
 return {dias,snapshot};
}
export async function auditarArchivos({archivos,diario,alertas,salida,ahora=Date.now()}){
 const plan=await planAuditoria({archivos,diario,alertas,salida,ahora}),marcas=[];
 for await(const a of lineas(alertas))if(finito(a?.timestamp_ms)&&plan.dias.includes(fechaMexico(a.timestamp_ms))){marcas.push(a);if(marcas.length>100000)throw Error('Demasiadas alertas: filtra la ventana antes de auditar');}
 const auditor=crearAuditoria(marcas,plan.snapshot.operaciones);for(const f of archivos.slice().sort())for await(const e of lineas(f))auditor.evento(e);const r=auditor.resultado(),n=v=>v==null?'SIN_DATO':Number(v).toFixed(2),celda=v=>String(v??'SIN_DATO').replace(/\|/g,'\\|').replace(/[\r\n]/g,' ');
 const texto=`# Auditoría de alertas · local\n\n${r.nota}\nDías: ${plan.dias.join(', ')}. Tres sesiones y diario suficiente revalidados.\nVinculadas: ${r.resumen.operaciones}; pendientes de vincular/contrato: ${r.pendientes.length}; alertas sin operación declarada: ${r.alertas_sin_operacion}. No se simulan ejecuciones.\n\nWin rate de esta muestra: ${n(r.resumen.win_rate==null?null:r.resumen.win_rate*100)} %. Expectancy neta: ${n(r.resumen.expectancy_neta_usd)} USD. Profit factor: ${n(r.resumen.profit_factor)}${r.resumen.sin_perdidas?' (sin pérdidas observadas; no se calcula infinito)':''}.\n\n## Vencimientos separados\n${Object.entries(r.por_vencimiento).map(([c,v])=>`${c}: ${v.operaciones} operaciones; neto ${n(v.neto_usd)} USD; expectancy ${n(v.expectancy_neta_usd)} USD.`).join('\n')}\n\n## LONG / SHORT / SIN_DIRECCION\n${Object.entries(r.por_lado).map(([lado,v])=>`${lado}: ${v.operaciones} operaciones; neto ${n(v.neto_usd)} USD; expectancy ${n(v.expectancy_neta_usd)} USD; PF ${n(v.profit_factor)}.`).join('\n')}\n\n## BE declarado\n${Object.entries(r.por_be).map(([c,v])=>`${c}: ${v.operaciones}; neto ${n(v.neto_usd)} USD; PF ${n(v.profit_factor)}.`).join('\n')}\n\n## MAE/MFE observado\n| Operación | Vencimiento | Lista | BE declarado | MAE pts | MFE pts | Evidencia |\n|---|---|---|---|---|---|---|\n${r.filas.map(o=>`| ${celda(o.id)} | ${celda(o.contrato_vencimiento)} | ${celda(o.lista)} | ${celda(o.be_modo)} | ${n(o.mae_pts)} | ${n(o.mfe_pts)} | ${o.mae_mfe_estado}${o.alerta_invalidada_antes?' · alerta invalidada antes':''}${o.lado_no_coincide?' · lado diferente al de la alerta':''} |`).join('\n')}\n\nSin garantías ni aplicación de umbrales. El informe no sustituye una conciliación de ejecuciones.\n`;
 const temporal=salida+`.${process.pid}.tmp`;try{await fs.promises.writeFile(temporal,texto,{flag:'wx'});await fs.promises.rename(temporal,salida);}finally{await fs.promises.rm(temporal,{force:true});}return r;
}
export async function mainAuditoria(args,opciones={}){
 const opts=new Set(['--auditar-alertas','--diario','--salida']),valores={},archivos=[];for(let i=0;i<args.length;i++){if(opts.has(args[i])){if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Falta valor de '+args[i]);valores[args[i]]=args[++i];}else if(args[i].startsWith('--'))throw Error('Opción desconocida '+args[i]);else archivos.push(args[i]);}
 const r=await auditarArchivos({archivos,alertas:valores['--auditar-alertas'],diario:valores['--diario'],salida:valores['--salida']||'C:/datos-locales/resultados-alertas.md',...opciones});console.log(`Auditoría local: ${r.resumen.operaciones} operaciones vinculadas; ${r.pendientes.length} pendientes.`);return r;
}
